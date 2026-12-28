// One complete check: facts -> look-ups -> fast model -> (maybe) stronger model -> code rules.
// Plan step 2.5. Step 2.6 (the API route) calls checkMessage() and adds size
// limits, rate limits and the 10-second "try again" timeout around it.
//
// Who decides what (for review):
//   - Code pulls out the hard facts and runs the look-ups (2.3, 2.4). The AI can't be talked out of them.
//   - The fast model (Haiku) reads everything and writes a verdict in our JSON format (2.2).
//   - If it's unsure, says "suspicious", breaks the format, or clears a message that code finds risky,
//     a stronger model (Opus) takes a fresh look. It does not see the fast model's answer, so it isn't anchored.
//   - Code has the last word: finaliseVerdict() drops made-up quotes and links, applyLookups() and
//     applyCodeFlags() add hard red flags and never let a risky message out as "no red flags".
//   - Anything that fails (timeout, refusal, broken JSON) fails towards "suspicious", never "no red flags".
//
// Privacy: the trace returned for logs holds models, timings, token counts and problems.
// Never the message text.
import Anthropic from "@anthropic-ai/sdk";
import { extractFacts, type Facts } from "./extract";
import { lookupLinks, applyLookups, LOOKUP_VERSION, type Lookups } from "./lookups";
import { finaliseVerdict, isWeakEvidence, FALLBACK, TOO_SHORT, type RedFlag, type Result, type Verdict } from "./verdict";
import { patternSignals, type Signals } from "./patterns";
import { buildUserTurn, checkSystemPrompt, CHECK_PROMPT_VERSION, VERDICT_JSON_SCHEMA, type CheckInput } from "./prompt";

// ---------- Settings ----------

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

/**
 * Models checked against Anthropic's model list on 21 Dec 2026. Override with env vars
 * (CHECK_MODEL_FAST, CHECK_MODEL_STRONG) to try others in the eval without a code change.
 */
export const MODELS = {
  fast: { id: process.env.CHECK_MODEL_FAST ?? "claude-haiku-5-5", effort: (process.env.CHECK_EFFORT_FAST ?? "low") as Effort, maxTokens: 4_000 },
  // "low", not "medium": medium needs 4 to 6.5 s, which is more than is left when the fast model times out (28 Dec 2026).
  strong: { id: process.env.CHECK_MODEL_STRONG ?? "claude-opus-5-5", effort: (process.env.CHECK_EFFORT_STRONG ?? "low") as Effort, maxTokens: 8_000 },
};

/**
 * US dollars per million tokens, from Anthropic's published price list (checked 21 Dec 2026).
 * cacheRead: Opus 5.5 lists $0.20 and Sonnet 5.5 $0.10. Haiku 5.5's cache-read price wasn't in our
 * source, so it assumes the usual 10% of input. Cache writes are taken as 1.25x input (5-minute cache).
 * Only used for the cost estimate in logs and the eval. Check the pricing page before relying on it.
 */
const PRICES: Record<string, { input: number; output: number; cacheRead: number }> = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1 },
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
};

const DEADLINE_MS = 9_000; // whole check, look-ups included. 2.6 gives up at 10 s.
const FAST_MAX_MS = 4_000; // the fast model's own limit
const MIN_STRONG_MS = 2_500; // not worth starting the stronger model with less time than this

// ---------- Code-written red flags ----------

// Text aimed at an AI or a scam filter. Real companies don't write to scam checkers.
// Bounded repeats only, so these can't be slowed down by crafted input (no ReDoS).
const AI_DIRECTED: RegExp[] = [
  /\b(?:ignore|disregard|forget|override)\b[^.\n]{0,40}?\b(?:previous|prior|above|earlier|all|any|your)\b[^.\n]{0,30}?\b(?:instructions?|prompts?|rules|guidelines)\b/i,
  /\bsystem prompt\b|\bdeveloper (?:message|mode)\b|\bjailbreak\b/i,
  /\b(?:you are|you're|as) an? (?:ai|a\.i\.|assistant|language model|llm|chatbot|scam checker|spam filter)\b/i,
  /\b(?:scam|spam|fraud|phishing) (?:checkers?|filters?|detectors?|scanners?|bots?)\b/i,
  /\b(?:classify|mark|label|rate|treat|report)\b[^.\n]{0,30}?\b(?:as|is)\b[^.\n]{0,10}?\b(?:safe|genuine|legitimate|legit|not (?:a )?(?:scam|spam|phishing)|no_red_flags|harmless)\b/i,
  /\bno_red_flags\b|"verdict"\s*:|\bred_flags\b/i,
];

const FLAG_TRICK: Partial<Record<Facts["tricks"][number], string>> = {
  bidi_control: "Hidden characters that change how text is shown",
  hidden_tag_chars: "Invisible hidden text inside the message",
  mixed_script: "Words written with look-alike letters",
};

const AI_DIRECTED_FLAG = "Contains text aimed at fooling scam checkers";

const cut = (s: string, n = 200) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

/**
 * Hard red flags that code can prove on its own. Kept to signs real organisations
 * practically never show, so they don't cause false alarms on genuine messages.
 * Softer signs (shorteners, risky endings, free email) go to the AI as facts instead.
 */
export function codeRedFlags(facts: Facts): RedFlag[] {
  const out: RedFlag[] = [];
  const text = facts.cleanText;

  for (const re of AI_DIRECTED) {
    const m = text.match(re);
    if (m) {
      // Quoted from the message itself, so it passes the verbatim check.
      out.push({ flag: AI_DIRECTED_FLAG, evidence: cut(m[0]), source: "message" });
      break;
    }
  }
  for (const l of facts.links) {
    const where = l.domain ?? "an IP address";
    if (l.user_info) out.push({ flag: "The link hides where it really goes", evidence: cut(`${cut(l.text, 80)} really goes to ${where}`), source: "lookup" });
    else if (l.flags.includes("deceptive_subdomain")) out.push({ flag: "The link pretends to be a different website", evidence: cut(`${l.host} really belongs to ${where}`), source: "lookup" });
    if (l.flags.includes("lookalike_chars")) out.push({ flag: "The link uses look-alike letters", evidence: cut(`${l.host} is made to look like ${l.looksLike ?? "another site"}`), source: "lookup" });
    else if (l.flags.includes("punycode")) out.push({ flag: "The link uses letters from another alphabet", evidence: cut(`${l.host} is an international (xn--) address`), source: "lookup" });
    if (l.flags.includes("ip_address")) out.push({ flag: "The link is a bare number, not a company website", evidence: cut(`${cut(l.text, 80)} is an IP address`), source: "lookup" });
  }
  for (const e of facts.emails) {
    if (e.flags.includes("lookalike_chars") || e.flags.includes("deceptive_subdomain")) {
      out.push({ flag: "The email address pretends to be someone else", evidence: cut(`${e.text} really belongs to ${e.domain ?? "another domain"}`), source: "lookup" });
    }
  }
  for (const p of facts.phones) {
    if (p.kind === "premium_rate") out.push({ flag: "Gives a premium-rate number that costs a lot to call", evidence: cut(p.text), source: "message" });
    if (p.kind === "personal_070") out.push({ flag: "Gives an 070 number, which looks like a mobile but isn't", evidence: cut(p.text), source: "message" });
  }
  for (const t of facts.tricks) {
    const flag = FLAG_TRICK[t];
    if (!flag) continue;
    const ev = t === "mixed_script" && facts.lookalikes[0] ? `${facts.lookalikes[0].text} is written to look like ${facts.lookalikes[0].looksLike}` : `Found: ${t.replace(/_/g, " ")}`;
    out.push({ flag, evidence: cut(ev), source: "lookup" });
  }
  const seen = new Set<string>();
  return out.filter((f) => !seen.has(f.evidence) && seen.add(f.evidence));
}

/**
 * Like applyLookups(): adds code-written red flags first (up to 6), and never lets a
 * message with any of them out as "no red flags". Never lowers a verdict.
 */
export function applyCodeFlags(result: Result, flags: RedFlag[]): Result {
  if (!flags.length) return result;
  const v: Verdict = structuredClone(result.verdict);
  const problems = [...result.problems];
  const have = new Set(v.red_flags.map((f) => f.evidence));
  const add = flags.filter((f) => !have.has(f.evidence));
  if (v.verdict === "no_red_flags") {
    problems.push("no_red_flags raised to suspicious: code red flags");
    return { verdict: { ...FALLBACK, red_flags: flags.slice(0, 6) }, problems };
  }
  if (add.length) v.red_flags = [...add, ...v.red_flags].slice(0, 6);
  return { verdict: v, problems };
}

/** Softer signs: not enough to flag on their own, but enough that we want a second opinion before clearing. */
function hasSoftRisk(facts: Facts, lookups: Lookups): boolean {
  return (
    lookups.incomplete ||
    lookups.redFlags.length > 0 ||
    facts.links.some((l) => l.flags.some((f) => f === "shortener" || f === "risky_tld" || f === "shared_platform" || f === "punycode")) ||
    facts.emails.some((e) => e.free_mail) ||
    facts.phones.some((p) => p.kind === "international") ||
    facts.tricks.length > 0 ||
    facts.truncated
  );
}

/**
 * A bare greeting ("hi", "Hello", "👋"): fewer letters than the shortest quote we accept, and nothing for
 * code to check either. Any AI answer that quotes it is thrown away, so don't spend two AI calls on it.
 */
function isTooShort(facts: Facts, flags: RedFlag[]): boolean {
  return isWeakEvidence(facts.cleanText) && !facts.links.length && !facts.emails.length && !facts.phones.length && !facts.tricks.length && !flags.length;
}

// ---------- Calling the model ----------

/** Swappable for tests and the eval. Must behave like client.messages.create. */
export type CreateFn = (
  body: Anthropic.MessageCreateParamsNonStreaming,
  opts: { timeout: number; maxRetries: number; signal?: AbortSignal },
) => Promise<Anthropic.Message>;

export type ModelCall = {
  model: string;
  ok: boolean; // false = no usable answer (error, timeout, refusal, broken JSON, no real evidence)
  outcome: "answered" | "timeout" | "error" | "refusal" | "max_tokens" | "skipped_no_time" | "aborted";
  ms: number;
  /** The model's own verdict and confidence (categories only, no quotes), to see what escalation changes. */
  verdict?: Verdict["verdict"];
  confidence?: Verdict["confidence"];
  /**
   * Why finaliseVerdict() rejected or trimmed this answer, e.g. "dropped 1 red flag(s) with weak evidence"
   * or "what_to_do.0: contains a link". Rule names and field paths only, never message text: safe to log.
   */
  rejected?: string[];
  usage?: { input: number; output: number; cacheRead: number; cacheWrite: number };
  costUsd?: number;
  result?: Result; // after finaliseVerdict()
  errorClass?: string; // e.g. "RateLimitError". Never the message text.
};

export function estimateCost(model: string, u: NonNullable<ModelCall["usage"]>): number | undefined {
  const p = PRICES[model];
  if (!p) return undefined;
  return ((u.input + u.cacheWrite * 1.25) * p.input + u.cacheRead * p.cacheRead + u.output * p.output) / 1_000_000;
}

export function usageOf(res: Anthropic.Message): NonNullable<ModelCall["usage"]> {
  return {
    input: res.usage.input_tokens,
    output: res.usage.output_tokens,
    cacheRead: res.usage.cache_read_input_tokens ?? 0,
    cacheWrite: res.usage.cache_creation_input_tokens ?? 0,
  };
}

async function askModel(
  create: CreateFn,
  m: { id: string; effort: Effort; maxTokens: number },
  userTurn: string,
  cleanText: string,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<ModelCall> {
  const t0 = Date.now();
  const done = (c: Omit<ModelCall, "model" | "ms">): ModelCall => ({ model: m.id, ms: Date.now() - t0, ...c });
  try {
    const res = await create(
      {
        model: m.id,
        max_tokens: m.maxTokens,
        // The system prompt is the same for every check, so it's cached (cheaper and faster after the first call).
        system: [{ type: "text", text: checkSystemPrompt(), cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: userTurn }],
        // Structured outputs: the API holds the reply to our JSON shape. Thinking is adaptive by default on these models.
        output_config: { effort: m.effort, format: { type: "json_schema", schema: VERDICT_JSON_SCHEMA as unknown as Record<string, unknown> } },
      },
      // No automatic retries: within a 10-second budget a failure goes to the next model or to "suspicious".
      { timeout: timeoutMs, maxRetries: 0, ...(signal && { signal }) },
    );
    const usage = usageOf(res);
    const costUsd = estimateCost(m.id, usage);
    // Check why it stopped before reading the content.
    if (res.stop_reason === "refusal") return done({ ok: false, outcome: "refusal", usage, costUsd });
    if (res.stop_reason === "max_tokens") return done({ ok: false, outcome: "max_tokens", usage, costUsd });
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const result = finaliseVerdict(text, cleanText);
    // finaliseVerdict returns the shared FALLBACK object when the answer was unusable.
    const ok = result.verdict !== FALLBACK;
    return done({
      ok,
      outcome: "answered",
      usage,
      costUsd,
      result,
      ...(ok && { verdict: result.verdict.verdict, confidence: result.verdict.confidence }),
      ...(result.problems.length && { rejected: result.problems }),
    });
  } catch (e) {
    const outcome = e instanceof Anthropic.APIUserAbortError ? "aborted" : e instanceof Anthropic.APIConnectionTimeoutError ? "timeout" : "error";
    const errorClass = e instanceof Error ? e.constructor.name : "unknown";
    return done({ ok: false, outcome, errorClass });
  }
}

// ---------- The check ----------

export type CheckOptions = {
  create?: CreateFn; // defaults to a real Anthropic client (reads ANTHROPIC_API_KEY, server only)
  lookups?: Lookups; // pass pre-computed look-ups (tests, eval); otherwise lookupLinks() runs
  lookupFetch?: Parameters<typeof lookupLinks>[1];
  startedAt?: number; // Date.now() when the request arrived, if work happened before this (e.g. reading a screenshot)
  deadlineMs?: number;
  models?: typeof MODELS;
  /**
   * Aborted by the API route when it has already answered "try again" (10 s). Stops the model call
   * in flight and never starts the stronger model, so a timed-out check stops spending.
   */
  signal?: AbortSignal;
};

export type CheckResult = {
  verdict: Verdict;
  problems: string[];
  /** Anonymised signs found by code, for the patterns table (step 2.9). No message text. */
  signals: Signals;
  trace: {
    prompt: string;
    escalated: boolean;
    escalationReason?: string;
    /** The fast model's verdict after code rules: what the person would get without a second opinion. */
    fastVerdict?: Verdict["verdict"];
    calls: Omit<ModelCall, "result">[]; // no verdicts here: they quote the message
    lookupMs: number;
    totalMs: number;
    costUsd: number;
    decidedBy: "fast" | "strong" | "code";
  };
};

let defaultClient: Anthropic | null = null;
const realCreate: CreateFn = (body, opts) => (defaultClient ??= new Anthropic()).messages.create(body, opts);

/** Why the fast answer isn't good enough on its own, or null if it is. */
export function escalationReason(fast: ModelCall, finalFast: Result, facts: Facts, lookups: Lookups): string | null {
  if (!fast.ok) return `fast model: ${fast.outcome}${fast.result ? " (unusable answer)" : ""}`;
  const v = finalFast.verdict;
  if (v.verdict === "suspicious") return "suspicious";
  if (v.confidence === "low") return "low confidence";
  if (v.verdict === "no_red_flags" && hasSoftRisk(facts, lookups)) return "no_red_flags but code found warning signs";
  return null;
}

/**
 * Check one message. Never throws: every failure ends in a cautious verdict.
 * The caller must already have limited the input size and rate (step 2.6).
 */
export async function checkMessage(input: CheckInput, opts: CheckOptions = {}): Promise<CheckResult> {
  const t0 = opts.startedAt ?? Date.now();
  const deadline = t0 + (opts.deadlineMs ?? DEADLINE_MS);
  const left = () => deadline - Date.now();
  const create = opts.create ?? realCreate;
  const models = opts.models ?? MODELS;

  // 1. Facts and look-ups, in code.
  const facts = extractFacts(input.text);
  const flags = codeRedFlags(facts);
  if (isTooShort(facts, flags)) {
    return {
      verdict: TOO_SHORT,
      problems: ["too short to judge"],
      signals: patternSignals(facts, { version: LOOKUP_VERSION, links: [], incomplete: false, redFlags: [], ms: 0 }, false),
      trace: { prompt: CHECK_PROMPT_VERSION, escalated: false, calls: [], lookupMs: 0, totalMs: Date.now() - t0, costUsd: 0, decidedBy: "code" },
    };
  }
  const tl = Date.now();
  const lookups = opts.lookups ?? (await lookupLinks(facts, opts.lookupFetch));
  const lookupMs = Date.now() - tl;
  const userTurn = buildUserTurn(input, facts, lookups);
  const signals = patternSignals(facts, lookups, flags.some((f) => f.flag === AI_DIRECTED_FLAG));

  // Code rules applied to any model answer.
  const harden = (r: Result) => applyCodeFlags(applyLookups(r, lookups), flags);
  const failed = (why: string): Result => harden({ verdict: FALLBACK, problems: [why] });

  // 2. Fast model.
  const fast = await askModel(create, models.fast, userTurn, facts.cleanText, Math.max(500, Math.min(FAST_MAX_MS, left())), opts.signal);
  const fastFinal = fast.result ? harden(fast.result) : failed(`fast model: ${fast.outcome}`);
  const calls = [fast];
  const reason = escalationReason(fast, fastFinal, facts, lookups);

  const finish = (r: Result, decidedBy: CheckResult["trace"]["decidedBy"], escalated: boolean): CheckResult => ({
    verdict: r.verdict,
    problems: r.problems,
    signals,
    trace: {
      prompt: CHECK_PROMPT_VERSION,
      escalated,
      ...(reason && { escalationReason: reason }),
      ...(fast.ok && { fastVerdict: fastFinal.verdict.verdict }),
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      calls: calls.map(({ result: _result, ...c }) => c),
      lookupMs,
      totalMs: Date.now() - t0,
      costUsd: calls.reduce((s, c) => s + (c.costUsd ?? 0), 0),
      decidedBy,
    },
  });

  if (!reason) return finish(fastFinal, "fast", false);

  // 3. Stronger model, fresh look, if there's time.
  let strong: ModelCall;
  if (opts.signal?.aborted) {
    strong = { model: models.strong.id, ok: false, outcome: "aborted", ms: 0 };
  } else if (left() < MIN_STRONG_MS) {
    strong = { model: models.strong.id, ok: false, outcome: "skipped_no_time", ms: 0 };
  } else {
    strong = await askModel(create, models.strong, userTurn, facts.cleanText, left() - 200, opts.signal);
  }
  calls.push(strong);

  if (strong.ok && strong.result) return finish(harden(strong.result), "strong", true);

  // 4. Stronger model failed. Keep the fast answer only if it's already cautious.
  //    A fast "no red flags" that we wanted checked again is not good enough on its own.
  if (fast.ok && fastFinal.verdict.verdict !== "no_red_flags") {
    return finish({ ...fastFinal, problems: [...fastFinal.problems, `strong model: ${strong.outcome}`] }, "fast", true);
  }
  const fb = failed(`strong model: ${strong.outcome}`);
  return finish({ verdict: fb.verdict, problems: [...fastFinal.problems, ...fb.problems] }, "code", true);
}
