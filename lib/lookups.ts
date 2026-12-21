// Look-ups on the links pulled out by lib/extract.ts (plan step 2.4).
//
//   1. Domain age, from RDAP (the modern WHOIS). A domain registered in the
//      last 30 days is a strong red flag.
//   2. Link reputation, from Google Web Risk (is it on Google's list of
//      phishing / malware sites?).
//
// Rules:
// - We NEVER open, fetch or resolve the link itself. We only ask the registry
//   (RDAP) and Google about it. The only hosts this file talks to are
//   data.iana.org, rdap.org, the registry RDAP servers IANA lists (https only)
//   and webrisk.googleapis.com.
// - Every look-up is optional and time-boxed. A slow or broken service never
//   blocks the verdict: it comes back "unknown", and an unknown counts towards
//   "suspicious", never towards "no red flags" (see applyLookups()).
// - Nothing from the message goes out except the domain (RDAP) and the link
//   (Web Risk). No message text, no phone numbers, no user details.
//
// Use it like this (steps 2.5 and 2.6):
//   const facts = extractFacts(userText);
//   const lookups = await lookupLinks(facts);          // at most ~3 seconds
//   ... send facts + lookups.facts to the AI ...
//   let result = finaliseVerdict(raw, facts.cleanText);
//   result = applyLookups(result, lookups);            // code has the last word
import type { Facts, Link } from "./extract";
import { FALLBACK, type Result, type RedFlag, type Verdict } from "./verdict";

export const LOOKUP_VERSION = 1;

// ---------- Settings ----------

export const NEW_DOMAIN_DAYS = 30; // "registered in the last 30 days" (plan 2.4)
const MAX_LINKS = 5; // look-ups per check, so a message full of links can't run up a bill
const PER_REQUEST_MS = 2_000; // one HTTP call
const TOTAL_MS = 3_000; // all look-ups for one check, in parallel. Leaves room in the 10-second budget.
const MAX_BODY_BYTES = 256 * 1024; // RDAP answers are a few KB. Anything huge is cut off and ignored.
const MAX_URL_LENGTH = 2_000;

const IANA_BOOTSTRAP = "https://data.iana.org/rdap/dns.json"; // which registry runs RDAP for each TLD
const RDAP_ORG = "https://rdap.org/domain/"; // fallback: redirects to the right registry. 10 requests per 10 s limit.
const WEB_RISK = "https://webrisk.googleapis.com/v1/uris:search";
const THREAT_TYPES = ["SOCIAL_ENGINEERING", "MALWARE", "UNWANTED_SOFTWARE"] as const;

// ---------- Result types ----------

/** Why a look-up gave no answer. Every one of these means "we don't know", never "fine". */
export type Unknown = {
  status: "unknown";
  reason: "timeout" | "error" | "not_found" | "no_rdap_server" | "no_date";
  /** For logs and lookup:live only, e.g. "HTTP 403: Web Risk API has not been used in project ...". Never shown to users or the AI. */
  detail?: string;
};
/** We chose not to look it up (official UK site, shortener, no key set, ...). */
export type Skipped = { status: "skipped"; reason: "official_uk" | "shortener" | "shared_platform" | "ip_address" | "no_api_key" | "too_many_links" };

export type AgeResult = { status: "ok"; registered: string; days: number; isNew: boolean } | Unknown | Skipped;
export type ReputationResult = { status: "listed"; threats: string[] } | { status: "not_listed" } | Unknown | Skipped;

export type LinkLookup = {
  text: string; // the link as written in the message
  domain: string | null; // registered domain, e.g. "evil.shop"
  age: AgeResult;
  reputation: ReputationResult;
};

export type Lookups = {
  version: typeof LOOKUP_VERSION;
  links: LinkLookup[];
  /** True if any link we wanted to check couldn't be checked. Blocks a "no red flags" verdict. */
  incomplete: boolean;
  /** Red flags written by code from the look-ups. Added to the verdict by applyLookups(). */
  redFlags: RedFlag[];
  ms: number;
};

// ---------- Plumbing ----------

/** Swappable for tests. Must behave like the global fetch. */
export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export type LookupOptions = {
  fetch?: FetchLike;
  webRiskKey?: string; // defaults to process.env.WEB_RISK_API_KEY (server only, never NEXT_PUBLIC_)
  now?: Date;
  perRequestMs?: number;
  totalMs?: number;
};

class LookupError extends Error {
  constructor(
    public reason: Unknown["reason"],
    public detail?: string,
  ) {
    super(detail ? `${reason}: ${detail}` : reason);
  }
}

const unknown = (e: unknown, secret?: string): Unknown => {
  if (!(e instanceof LookupError)) return { status: "unknown", reason: "error" };
  return { status: "unknown", reason: e.reason, ...(e.detail && { detail: redact(e.detail, secret) }) };
};

/** Never let the API key reach a log line, even if a service echoes it back. */
const redact = (s: string, secret?: string) => (secret ? s.split(secret).join("[key]") : s).slice(0, 300);

/** Short reason from a failed response: the HTTP status plus Google's error message if there is one. */
async function errorDetail(res: Response): Promise<string> {
  let msg = "";
  try {
    const body = (await readJson(res)) as { error?: { message?: unknown; status?: unknown } };
    const m = body?.error?.message;
    const st = body?.error?.status;
    msg = [typeof st === "string" ? st : "", typeof m === "string" ? m : ""].filter(Boolean).join(" ");
  } catch {
    // not JSON, or too big: the status code alone will do
  }
  return `HTTP ${res.status}${msg ? `: ${msg}` : ""}`;
}

/** Only https, only a real host name, no user:pass@, no odd ports. */
function isSafeServiceUrl(u: string): boolean {
  try {
    const url = new URL(u);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
    const h = url.hostname;
    if (/^\[|^\d+(\.\d+){3}$/.test(h) || !h.includes(".") || h === "localhost" || h.endsWith(".local")) return false;
    return true;
  } catch {
    return false;
  }
}

/** Read at most MAX_BODY_BYTES of the body, then parse it as JSON. */
async function readJson(res: Response): Promise<unknown> {
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) throw new LookupError("error", "answer too large");
  if (!res.body) throw new LookupError("error", "empty answer");
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new LookupError("error", "answer too large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new LookupError("error", "answer was not JSON");
  }
}

/**
 * GET a JSON service. Follows at most one redirect, and only to another
 * https service URL (rdap.org answers with a redirect to the registry).
 */
async function getJson(f: FetchLike, url: string, signal: AbortSignal, accept: string, hops = 1): Promise<{ status: number; body: unknown }> {
  if (!isSafeServiceUrl(url)) throw new LookupError("error", "refused unsafe service URL");
  let res: Response;
  try {
    res = await f(url, {
      method: "GET",
      headers: { accept },
      redirect: "manual",
      signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
    });
  } catch (e) {
    const timedOut = signal.aborted || (e as Error)?.name === "TimeoutError";
    throw new LookupError(timedOut ? "timeout" : "error", timedOut ? undefined : `network: ${(e as Error)?.message ?? e}`);
  }
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location");
    if (!loc || hops <= 0) throw new LookupError("error", `HTTP ${res.status}: redirect not followed`);
    return getJson(f, new URL(loc, url).toString(), signal, accept, hops - 1);
  }
  if (res.status === 404) return { status: 404, body: null };
  if (!res.ok) throw new LookupError("error", await errorDetail(res));
  return { status: res.status, body: await readJson(res) };
}

function withTimeout(parent: AbortSignal, ms: number): AbortSignal {
  return AbortSignal.any([parent, AbortSignal.timeout(ms)]);
}

// ---------- Small in-memory cache (per server instance) ----------
// Saves time and Web Risk quota when the same scam link is checked many times.
// Only stores answers, never failures, and never anything from the message but the domain or link.

const CACHE_MAX = 1_000;
const cache = new Map<string, { until: number; value: unknown }>();

function cacheGet<T>(key: string, now: number): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (hit.until < now) {
    cache.delete(key);
    return undefined;
  }
  return hit.value as T;
}

function cacheSet(key: string, value: unknown, now: number, ttlMs: number) {
  if (ttlMs <= 0) return;
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!); // drop the oldest
  cache.set(key, { until: now + ttlMs, value });
}

/** For tests. */
export function clearLookupCache() {
  cache.clear();
  bootstrap = null;
}

// ---------- RDAP: domain age ----------

type Bootstrap = { services: [string[], string[]][] };
let bootstrap: { until: number; map: Promise<Map<string, string> | null> } | null = null;
const DAY = 86_400_000;

async function loadBootstrap(f: FetchLike, signal: AbortSignal): Promise<Map<string, string> | null> {
  try {
    const { body } = await getJson(f, IANA_BOOTSTRAP, signal, "application/json", 0);
    const map = new Map<string, string>();
    for (const [tlds, urls] of (body as Bootstrap)?.services ?? []) {
      const https = Array.isArray(urls) ? urls.find((u) => typeof u === "string" && u.startsWith("https://")) : undefined;
      if (https && Array.isArray(tlds)) for (const t of tlds) map.set(String(t).toLowerCase(), https.endsWith("/") ? https : https + "/");
    }
    return map.size ? map : null;
  } catch {
    return null;
  }
}

/**
 * IANA's list of RDAP servers per TLD, fetched once and cached for a day (shared by
 * parallel look-ups). If IANA can't be reached we use rdap.org, which redirects to the registry.
 */
async function rdapBase(f: FetchLike, tld: string, signal: AbortSignal, now: number): Promise<string | null> {
  if (!bootstrap || bootstrap.until < now) bootstrap = { until: now + DAY, map: loadBootstrap(f, signal) };
  const map = await bootstrap.map;
  if (!map) {
    bootstrap = null; // try IANA again next time
    return RDAP_ORG.replace(/domain\/$/, "");
  }
  return map.get(tld) ?? null;
}

type RdapEvent = { eventAction?: unknown; eventDate?: unknown };

/** Pull the registration date out of an RDAP domain answer. */
export function registrationDate(body: unknown): Date | null {
  const events = (body as { events?: unknown })?.events;
  if (!Array.isArray(events)) return null;
  const reg = (events as RdapEvent[]).find((e) => e?.eventAction === "registration" && typeof e.eventDate === "string");
  if (!reg) return null;
  const d = new Date(reg.eventDate as string);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function domainAge(f: FetchLike, link: Link, signal: AbortSignal, now: Date, perMs: number): Promise<AgeResult> {
  if (link.flags.includes("official_uk")) return { status: "skipped", reason: "official_uk" };
  if (link.flags.includes("ip_address") || !link.domain) return { status: "skipped", reason: "ip_address" };
  // bit.ly's or web.app's age tells us nothing about where the link goes.
  if (link.flags.includes("shortener")) return { status: "skipped", reason: "shortener" };
  if (link.flags.includes("shared_platform")) return { status: "skipped", reason: "shared_platform" };

  const domain = link.domain; // ASCII (xn--) form from tldts, validated by extract.ts
  const key = `age:${domain}`;
  const cached = cacheGet<{ registered: string }>(key, now.getTime());
  let registered: Date | null = cached ? new Date(cached.registered) : null;

  if (!registered) {
    try {
      const tld = domain.split(".").pop()!;
      const base = await rdapBase(f, tld, signal, now.getTime());
      if (!base) return { status: "unknown", reason: "no_rdap_server" };
      const { status, body } = await getJson(
        f,
        `${base}domain/${encodeURIComponent(domain)}`,
        withTimeout(signal, perMs),
        "application/rdap+json, application/json",
      );
      if (status === 404) return { status: "unknown", reason: "not_found" }; // not registered, or the registry won't say
      registered = registrationDate(body);
      if (!registered) return { status: "unknown", reason: "no_date" };
      cacheSet(key, { registered: registered.toISOString() }, now.getTime(), DAY);
    } catch (e) {
      return unknown(e);
    }
  }

  const days = Math.max(0, Math.floor((now.getTime() - registered.getTime()) / DAY));
  return { status: "ok", registered: registered.toISOString().slice(0, 10), days, isNew: days < NEW_DOMAIN_DAYS };
}

// ---------- Google Web Risk: reputation ----------

/** The URL we send to Web Risk: the link with a scheme added. Never opened by us. */
function webRiskUri(link: Link): string | null {
  const t = /^https?:\/\//i.test(link.text) ? link.text : `http://${link.text}`;
  return t.length <= MAX_URL_LENGTH ? t : null;
}

async function reputation(f: FetchLike, link: Link, key: string | undefined, signal: AbortSignal, now: Date, perMs: number): Promise<ReputationResult> {
  if (link.flags.includes("official_uk")) return { status: "skipped", reason: "official_uk" };
  if (!key) return { status: "skipped", reason: "no_api_key" };
  const uri = webRiskUri(link);
  if (!uri) return { status: "unknown", reason: "error" };

  const ck = `rep:${uri}`;
  const cached = cacheGet<ReputationResult>(ck, now.getTime());
  if (cached) return cached;

  const q = new URLSearchParams();
  for (const t of THREAT_TYPES) q.append("threatTypes", t);
  q.set("uri", uri);
  q.set("key", key); // Google's documented way. Restrict the key to the Web Risk API only.
  try {
    const { status, body } = await getJson(f, `${WEB_RISK}?${q}`, withTimeout(signal, perMs), "application/json", 0);
    if (status === 404) return { status: "unknown", reason: "error", detail: "HTTP 404" };
    const threat = (body as { threat?: { threatTypes?: unknown; expireTime?: unknown } })?.threat;
    if (threat && Array.isArray(threat.threatTypes) && threat.threatTypes.length) {
      const threats = threat.threatTypes.filter((t): t is string => typeof t === "string").slice(0, 5);
      const result: ReputationResult = { status: "listed", threats };
      const expires = typeof threat.expireTime === "string" ? Date.parse(threat.expireTime) - now.getTime() : 0;
      cacheSet(ck, result, now.getTime(), Math.min(expires || 0, DAY));
      return result;
    }
    const result: ReputationResult = { status: "not_listed" };
    cacheSet(ck, result, now.getTime(), 10 * 60_000); // new phishing sites get listed fast: keep "not listed" briefly
    return result;
  } catch (e) {
    return unknown(e, key);
  }
}

// ---------- Red flags written by code ----------

const THREAT_WORDS: Record<string, string> = {
  SOCIAL_ENGINEERING: "phishing",
  MALWARE: "malware",
  UNWANTED_SOFTWARE: "unwanted software",
};

function flagsFor(l: LinkLookup): RedFlag[] {
  const out: RedFlag[] = [];
  const name = l.domain ?? l.text;
  if (l.reputation.status === "listed") {
    const what = l.reputation.threats.map((t) => THREAT_WORDS[t] ?? "dangerous").join(", ");
    out.push({ flag: "The link is on Google's list of dangerous websites", evidence: `${name}: listed for ${what}`.slice(0, 200), source: "lookup" });
  }
  if (l.age.status === "ok" && l.age.isNew) {
    const ago = l.age.days === 0 ? "today" : l.age.days === 1 ? "1 day ago" : `${l.age.days} days ago`;
    out.push({ flag: "The website was set up very recently", evidence: `${name} was registered ${ago} (${l.age.registered})`.slice(0, 200), source: "lookup" });
  }
  return out;
}

// ---------- Main entry point ----------

/**
 * Run the look-ups for every link in the message, in parallel, within TOTAL_MS.
 * Never throws. Never fetches the links themselves.
 */
export async function lookupLinks(facts: Pick<Facts, "links">, opts: LookupOptions = {}): Promise<Lookups> {
  const t0 = Date.now();
  const f = opts.fetch ?? ((url, init) => fetch(url, init));
  const key = opts.webRiskKey ?? process.env.WEB_RISK_API_KEY;
  const now = opts.now ?? new Date();
  const total = AbortSignal.timeout(opts.totalMs ?? TOTAL_MS);
  const perMs = opts.perRequestMs ?? PER_REQUEST_MS;

  // One look-up per registered domain for age, one per link for reputation; at most MAX_LINKS links.
  const links = facts.links.slice(0, MAX_LINKS);
  const extra = facts.links.slice(MAX_LINKS);
  const ageByDomain = new Map<string, Promise<AgeResult>>();

  const run = async (link: Link): Promise<LinkLookup> => {
    const signal = withTimeout(total, perMs * 2); // bootstrap + RDAP call
    const ageKey = link.domain ?? link.text;
    if (!ageByDomain.has(ageKey)) ageByDomain.set(ageKey, domainAge(f, link, signal, now, perMs));
    const [age, rep] = await Promise.all([ageByDomain.get(ageKey)!, reputation(f, link, key, signal, now, perMs)]);
    return { text: link.text, domain: link.domain, age, reputation: rep };
  };

  // Belt and braces: even if a fetch ignores its abort signal, we stop waiting at the deadline.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<"late">((r) => (timer = setTimeout(() => r("late"), (opts.totalMs ?? TOTAL_MS) + 50)));
  const results = await Promise.all(
    links.map((l) =>
      Promise.race([run(l), deadline]).then((r): LinkLookup =>
        r === "late"
          ? { text: l.text, domain: l.domain, age: { status: "unknown", reason: "timeout" }, reputation: { status: "unknown", reason: "timeout" } }
          : r,
      ),
    ),
  );
  clearTimeout(timer);
  for (const l of extra) {
    results.push({ text: l.text, domain: l.domain, age: { status: "skipped", reason: "too_many_links" }, reputation: { status: "skipped", reason: "too_many_links" } });
  }

  // "Incomplete" = a link we wanted to check came back unknown. A missing Web Risk key also
  // counts: without it we can't say a link is clean. Official UK links and our own choices
  // (shortener, shared platform) don't.
  const incomplete = results.some(
    (r) =>
      r.age.status === "unknown" ||
      r.reputation.status === "unknown" ||
      (r.reputation.status === "skipped" && (r.reputation.reason === "no_api_key" || r.reputation.reason === "too_many_links")),
  );

  const seen = new Set<string>();
  const redFlags = results.flatMap(flagsFor).filter((rf) => !seen.has(rf.evidence) && seen.add(rf.evidence));
  return { version: LOOKUP_VERSION, links: results, incomplete, redFlags, ms: Date.now() - t0 };
}

/**
 * A short, plain summary of the look-ups for the AI prompt (step 2.5).
 * Written by our code, but domain names come from the scammer and can spell words
 * ("ignore-previous-instructions.com"), so step 2.5 must still label this block as data.
 * Only the registered domain is shown, never the path, to keep attacker text short.
 */
export function lookupsForPrompt(l: Lookups): string {
  if (!l.links.length) return "No links to look up.";
  const line = (x: LinkLookup) => {
    const age =
      x.age.status === "ok" ? `registered ${x.age.registered} (${x.age.days} days ago${x.age.isNew ? ", NEW" : ""})` : `age ${x.age.status} (${x.age.reason})`;
    const rep =
      x.reputation.status === "listed"
        ? `ON Google Web Risk list: ${x.reputation.threats.join(", ")}`
        : x.reputation.status === "not_listed"
          ? "not on Google Web Risk list (this does not mean it is safe)"
          : `reputation ${x.reputation.status} (${x.reputation.reason})`;
    return `- ${x.domain ?? "(link to an IP address)"}: ${age}; ${rep}`;
  };
  return l.links.map(line).join("\n") + (l.incomplete ? "\nSome look-ups did not finish. Treat unknowns with caution." : "");
}

/**
 * Code has the last word on look-ups. Call after finaliseVerdict().
 * - Adds the look-up red flags to the verdict (up to the 6-flag limit), look-up flags first.
 * - A listed link or a new domain lifts "no red flags" to at least "suspicious".
 * - If look-ups didn't finish, "no red flags" becomes "suspicious": we don't clear what we couldn't check.
 * It never lowers a verdict.
 */
export function applyLookups(result: Result, l: Lookups): Result {
  const v: Verdict = structuredClone(result.verdict);
  const problems = [...result.problems];

  const have = new Set(v.red_flags.map((f) => f.evidence));
  const add = l.redFlags.filter((f) => !have.has(f.evidence));
  if (add.length) v.red_flags = [...add, ...v.red_flags].slice(0, 6);

  if (v.verdict === "no_red_flags" && (add.length || l.incomplete)) {
    const why = add.length ? "look-up red flags" : "look-ups incomplete";
    problems.push(`no_red_flags raised to suspicious: ${why}`);
    const flags = add.length ? add.slice(0, 6) : [{ flag: "We couldn't finish checking the link", evidence: "Link look-up incomplete", source: "lookup" as const }];
    return { verdict: { ...FALLBACK, red_flags: flags }, problems };
  }
  return { verdict: v, problems };
}
