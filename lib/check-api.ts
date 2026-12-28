// The logic behind POST /api/check (plan step 2.6). app/api/check/route.ts is a thin wrapper,
// so this file can be tested without a server (npm run check:route).
//
// Order of work, cheapest first, so junk is turned away before it costs anything:
//   1. Same-site check (Origin header)        -> 403
//   2. Size limit, before and while reading     -> 413
//   3. Shape check (JSON text or one image)     -> 400 / 415
//   4. Free checks left this month? (step 4.2)  -> 402, with what to do right now, then sign-up or the plans
//   5. Rate limit                               -> 429 (person) / 503 (service cap or limiter down)
//   6. The check itself (steps 2.3 to 2.5), raced against a 10-second clock -> 504 "try again"
//
// Security notes (for review):
// - The message is untrusted data. It is never logged, never stored here, never put in a header
//   or an error. It goes to checkMessage(), which wraps it for the AI (see docs/check.md).
// - Logs: one JSON line per request with outcome, timings, cost, verdict level and scam type.
//   No message text, no transcript, no red-flag quotes, no IP. Error logs give the error's class only,
//   because some error messages echo the input.
// - Saving (step 2.9): a finished check is handed to deps.save, which the route runs after the
//   response is sent. The raw message goes to the `checks` table (deleted after 30 days) and
//   anonymised signs to `patterns`. See lib/store.ts. Errors, timeouts and refused requests are not saved.
// - The check's random id goes back with the verdict, so the person can say if it was right (lib/feedback-api.ts).
//   Not when nothing is saved (previews, local dev): there would be nothing to vote on, so the page doesn't ask.
// - Errors to the browser are fixed, friendly sentences. No stack traces, model names or costs.
import { randomUUID } from "node:crypto";
import { CHANNELS, type Channel, type CheckInput } from "./prompt";
import type { CheckResult } from "./check";
import type { ScreenshotCheck } from "./screenshot";
import type { Verdict } from "./verdict";
import { clientAddress, personKey, type Limiter } from "./ratelimit";
import type { Allowance } from "./free-limit";
import { buildRecords, type StoredCheck } from "./store";

// ---------- Limits ----------

export const MAX_TEXT_CHARS = 5_000; // plan 2.6
export const MAX_SENDER_CHARS = 200;
const MAX_JSON_BYTES = 64 * 1024; // 5,000 characters is at most ~30 KB once JSON-escaped
/**
 * Plan 2.6 says 5 MB per image, but Vercel refuses request bodies over 4.5 MB on our plan
 * (the 20 MiB beta is Pro-only). So 4 MB here; the result screen (2.8) should shrink big
 * screenshots in the browser before sending.
 */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_FORM_BYTES = MAX_IMAGE_BYTES + 64 * 1024; // room for the multipart wrapping
export const TIMEOUT_MS = 10_000; // plan 2.6: give up at 10 s with a friendly "try again"

// ---------- Responses ----------

export type ErrorCode =
  | "bad_origin"
  | "too_large"
  | "bad_request"
  | "unsupported_type"
  | "rate_limited"
  | "sign_up"
  | "free_limit"
  | "busy"
  | "unreadable"
  | "timeout"
  | "error";

export type CheckApiResponse =
  | { ok: true; id?: string; kind: "text" | "screenshot"; verdict: Verdict; transcript?: string; checksLeftThisHour: number; free?: FreeLeft }
  | { ok: false; error: ErrorCode; message: string; free?: FreeLeft };

/**
 * The monthly allowance, for the screen. resetsOn is a date in words: "1 January".
 * withAccount: only for someone signed out, when signing up would give them this many a month.
 */
export type FreeLeft = { limit: number; left: number; resetsOn: string; withAccount?: number };

const SAFETY = "If you're worried, don't click links, call numbers or reply. Contact the company through a route you already trust.";

const MESSAGES: Record<ErrorCode, string> = {
  bad_origin: "Please use the Hookline website to check a message.",
  too_large: `That's too big to check. Paste up to ${MAX_TEXT_CHARS.toLocaleString("en-GB")} characters, or a screenshot under 4 MB.`,
  bad_request: "Please paste a message or add a screenshot to check.",
  unsupported_type: "Please add a screenshot as a PNG, JPEG, WebP or GIF image.",
  rate_limited: `You've done a lot of checks this hour. Please try again later. ${SAFETY}`,
  sign_up: `Sign up free to check more messages. ${SAFETY}`,
  free_limit: `You've used your free checks for this month. ${SAFETY}`,
  busy: `Hookline is very busy right now. Please try again in a few minutes. ${SAFETY}`,
  unreadable: "We couldn't read the text in that screenshot. Please paste the message text instead.",
  timeout: `That took too long. Please try again. ${SAFETY}`,
  error: `Something went wrong on our side. Please try again. ${SAFETY}`,
};

const STATUS: Record<ErrorCode, number> = {
  bad_origin: 403,
  too_large: 413,
  bad_request: 400,
  unsupported_type: 415,
  rate_limited: 429,
  sign_up: 402,
  free_limit: 402,
  busy: 503,
  unreadable: 422,
  timeout: 504,
  error: 500,
};

const BASE_HEADERS = {
  "Cache-Control": "no-store", // verdicts quote the message: never cache them anywhere
  "X-Content-Type-Options": "nosniff",
};

function json(body: CheckApiResponse, status: number, extra: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { ...BASE_HEADERS, ...extra } });
}

function fail(code: ErrorCode, extra: Record<string, string> = {}, free?: FreeLeft): Response {
  return json({ ok: false, error: code, message: MESSAGES[code], ...(free && { free }) }, STATUS[code], extra);
}

// ---------- Reading the body safely ----------

export class TooLarge extends Error {}

/**
 * Read at most `max` bytes. Content-Length can be missing (chunked upload) or lie,
 * so we count while reading and stop as soon as it's over, instead of trusting the header
 * or calling request.formData() on an unbounded body.
 */
export async function readCapped(req: Request, max: number): Promise<Uint8Array<ArrayBuffer>> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > max) throw new TooLarge();
  if (!req.body) return new Uint8Array(0);
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      throw new TooLarge();
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.byteLength;
  }
  return out;
}

/** Only our own pages may call this from a browser. Non-browser callers send no Origin; the rate limit covers them. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const forwarded = req.headers.get("x-forwarded-host");
  const host = req.headers.get("host");
  const ours = [forwarded ?? host];
  if (process.env.NODE_ENV !== "production") {
    // GitHub Codespaces' proxy rewrites Origin and Host to localhost:3000 but puts the public github.dev address in
    // X-Forwarded-Host, so the strict check refuses our own page. While developing, accept either of the two,
    // and this Codespace's own address. Vercel (live and preview) always runs as "production": strict check only.
    ours.push(host);
    const { CODESPACE_NAME: name, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: domain } = process.env;
    if (name && domain) ours.push(`${name}-${process.env.PORT ?? "3000"}.${domain}`);
  }
  try {
    return ours.includes(new URL(origin).host);
  } catch {
    return false;
  }
}

type Parsed = { kind: "text"; input: CheckInput } | { kind: "screenshot"; image: Buffer } | { error: ErrorCode };

async function parseRequest(req: Request): Promise<Parsed> {
  const rawType = req.headers.get("content-type") ?? "";
  const type = rawType.toLowerCase(); // for matching only: the multipart boundary is case-sensitive

  if (type.startsWith("application/json")) {
    const bytes = await readCapped(req, MAX_JSON_BYTES);
    let body: unknown;
    try {
      body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch {
      return { error: "bad_request" };
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "bad_request" };
    const { text, channel, sender, ...extra } = body as Record<string, unknown>;
    if (Object.keys(extra).length) return { error: "bad_request" }; // unknown fields: refuse, don't ignore
    if (typeof text !== "string" || !text.trim()) return { error: "bad_request" };
    // Count characters as people see them (an emoji is one), not UTF-16 units.
    if ([...text].length > MAX_TEXT_CHARS) return { error: "too_large" };
    if (channel !== undefined && !(typeof channel === "string" && (CHANNELS as readonly string[]).includes(channel))) return { error: "bad_request" };
    if (sender !== undefined && (typeof sender !== "string" || [...sender].length > MAX_SENDER_CHARS)) return { error: "bad_request" };
    const s = typeof sender === "string" ? sender.trim() : "";
    return { kind: "text", input: { text, ...(channel ? { channel: channel as Channel } : {}), ...(s && { sender: s }) } };
  }

  if (type.startsWith("multipart/form-data")) {
    const bytes = await readCapped(req, MAX_FORM_BYTES);
    let form: FormData;
    try {
      // Re-wrap the bytes we've already size-checked, so formData() can't read more than that.
      form = await new Response(bytes, { headers: { "content-type": rawType } }).formData();
    } catch {
      return { error: "bad_request" };
    }
    const names = [...new Set(form.keys())];
    const files = form.getAll("image");
    if (names.length !== 1 || names[0] !== "image" || files.length !== 1) return { error: "bad_request" };
    const file = files[0];
    if (typeof file === "string") return { error: "bad_request" };
    if (file.size === 0) return { error: "bad_request" };
    if (file.size > MAX_IMAGE_BYTES) return { error: "too_large" };
    // The real type is checked from the file's first bytes in lib/screenshot.ts, not from its name or label.
    return { kind: "screenshot", image: Buffer.from(await file.arrayBuffer()) };
  }

  return { error: "unsupported_type" };
}

// ---------- The handler ----------

export type CheckApiDeps = {
  limiter: Limiter;
  /** Free checks this month (step 4.2). Left out: no monthly limit. */
  allowance?: Allowance;
  checkText: (input: CheckInput, opts: { startedAt: number; signal: AbortSignal }) => Promise<CheckResult>;
  checkImage: (image: Buffer, opts: { startedAt: number; signal: AbortSignal }) => Promise<ScreenshotCheck>;
  log?: (line: Record<string, unknown>) => void;
  timeoutMs?: number;
  /** Save a finished check (step 2.9). Must not throw or wait: the route schedules it with after(). */
  save?: (rec: StoredCheck) => void;
};

const defaultLog = (line: Record<string, unknown>) => console.info(JSON.stringify(line));

export async function handleCheck(req: Request, deps: CheckApiDeps): Promise<Response> {
  const startedAt = Date.now();
  const id = randomUUID();
  const log = deps.log ?? defaultLog;
  const base = { evt: "check", id };
  const done = (res: Response, extra: Record<string, unknown> = {}) => {
    log({ ...base, status: res.status, ms: Date.now() - startedAt, ...extra });
    return res;
  };

  // Takes one free check before the work starts, so two checks at once can't share the last one.
  // Given back unless the person gets a real verdict: we never charge for our own failures.
  let giveBack: (() => Promise<void>) | undefined;

  try {
    if (!sameOrigin(req)) return done(fail("bad_origin"));

    let parsed: Parsed;
    try {
      parsed = await parseRequest(req);
    } catch (e) {
      if (e instanceof TooLarge) return done(fail("too_large"));
      throw e;
    }
    if ("error" in parsed) return done(fail(parsed.error));

    const key = personKey(clientAddress(req.headers));
    if (!key) return done(fail("busy"), { why: "RATE_LIMIT_SECRET missing" });

    // Before the rate limit, so people who have run out don't use up the whole service's daily total.
    const free = await deps.allowance?.(req);
    if (free && !free.ok) {
      return done(free.reason === "unavailable" ? fail("busy", { "Retry-After": "60" }) : fail(free.reason === "sign_up" ? "sign_up" : "free_limit", {}, free.free), { kind: parsed.kind, limit: `free_${free.reason}` });
    }
    giveBack = free?.giveBack;

    const limit = await deps.limiter.check(key);
    if (!limit.ok) {
      const code = limit.reason === "person" ? "rate_limited" : "busy";
      return done(fail(code, { "Retry-After": String(limit.retryAfterS) }), { kind: parsed.kind, limit: limit.reason });
    }

    // The check. checkMessage() keeps itself under ~9 s; this clock is the safety net.
    // If it fires, the person gets "try again" and the abort signal stops the model call in flight,
    // so a check nobody will see stops spending (step 2.7).
    let timer: ReturnType<typeof setTimeout> | undefined;
    const abort = new AbortController();
    const clock = new Promise<"timeout">((resolve) => (timer = setTimeout(() => resolve("timeout"), deps.timeoutMs ?? TIMEOUT_MS)));
    const opts = { startedAt, signal: abort.signal };
    const work =
      parsed.kind === "text"
        ? deps.checkText(parsed.input, opts).then((check) => ({ kind: "text" as const, check }))
        : deps.checkImage(parsed.image, opts).then((shot) => ({ kind: "screenshot" as const, shot }));
    const outcome = await Promise.race([work, clock]).finally(() => clearTimeout(timer));
    const left: Record<string, string> = { "X-RateLimit-Remaining": String(limit.remaining) };
    /** Count this check, unless code wrote the verdict: both AI models failed, or the message was too short to judge. */
    const charge = (check: CheckResult): { free?: FreeLeft } => {
      if (!free) return {};
      if (check.trace.decidedBy === "code") return { free: { ...free.free, left: free.free.left + 1 } };
      giveBack = undefined;
      left["Set-Cookie"] = free.cookie;
      return { free: free.free };
    };

    if (outcome === "timeout") {
      abort.abort();
      work.catch(() => {}); // it will reject or finish quietly; nobody is waiting for it now
      return done(fail("timeout"), { kind: parsed.kind });
    }

    if (outcome.kind === "screenshot") {
      const shot = outcome.shot;
      if (!shot.ok) {
        // Never guess a verdict from an image we couldn't read: ask for the text instead.
        const code: ErrorCode = shot.reason === "bad_image" ? "unsupported_type" : shot.reason === "timeout" ? "timeout" : "unreadable";
        return done(fail(code), { kind: "screenshot", read: shot.reason, readMs: shot.readMs });
      }
      queueSave(deps, id, "screenshot", { text: shot.transcript, channel: shot.channel, sender: shot.sender }, shot.check, log);
      const counted = charge(shot.check);
      return done(
        json({ ok: true, ...(deps.save && { id }), kind: "screenshot", verdict: shot.check.verdict, transcript: shot.transcript, checksLeftThisHour: limit.remaining, ...counted }, 200, left),
        { kind: "screenshot", readMs: shot.readMs, readCostUsd: shot.readCostUsd, ...summary(shot.check) },
      );
    }

    if (parsed.kind === "text") queueSave(deps, id, "text", parsed.input, outcome.check, log);
    const counted = charge(outcome.check);
    return done(json({ ok: true, ...(deps.save && { id }), kind: "text", verdict: outcome.check.verdict, checksLeftThisHour: limit.remaining, ...counted }, 200, left), {
      kind: "text",
      ...summary(outcome.check),
    });
  } catch (e) {
    // Class name only: an error message could contain part of the user's message.
    return done(fail("error"), { errorClass: e instanceof Error ? e.constructor.name : typeof e });
  } finally {
    await giveBack?.();
  }
}

/** Hand a finished check to the saver. A failure here must never cost the person their verdict. */
function queueSave(deps: CheckApiDeps, id: string, kind: "text" | "screenshot", input: CheckInput, check: CheckResult, log: (l: Record<string, unknown>) => void) {
  if (!deps.save) return;
  try {
    deps.save(buildRecords(id, kind, input, check));
  } catch (e) {
    log({ evt: "store", id, ok: false, errorClass: e instanceof Error ? e.constructor.name : typeof e });
  }
}

/** What we log about a finished check. Anonymised: no text, no quotes, no IP. */
function summary(c: CheckResult) {
  return {
    verdict: c.verdict.verdict,
    scamType: c.verdict.scam_type,
    confidence: c.verdict.confidence,
    flags: c.verdict.red_flags.length,
    decidedBy: c.trace.decidedBy,
    escalated: c.trace.escalated,
    escalationReason: c.trace.escalationReason,
    fastVerdict: c.trace.fastVerdict,
    prompt: c.trace.prompt,
    lookupMs: c.trace.lookupMs,
    checkMs: c.trace.totalMs,
    costUsd: Math.round(c.trace.costUsd * 1e5) / 1e5,
    // verdict/confidence are categories; rejected holds rule names only (never message text).
    calls: c.trace.calls.map((k) => ({ model: k.model, outcome: k.outcome, ms: k.ms, verdict: k.verdict, confidence: k.confidence, rejected: k.rejected, errorClass: k.errorClass })),
    problems: c.problems.length,
  };
}
