// Spot the Scam roleplay engine (plan steps 3.2 and 3.3).
//
// One drill = an opening message, then up to max_turns player replies. Each reply is one AI call.
// Tapping the link, "I've sent it" (didIt in credit.ts) and "leave" are handled in code with no AI call.
//
// Order of work for a player reply (cheapest and safest first):
//   1. Open the sealed state (refuse changed or old tokens).
//   2. Time and turn limits.
//   3. Real-details tripwire (3.3). On a hit the drill stops; the text goes nowhere.
//   4. AI call: scammer's next move as JSON (structured outputs), with the reply nonce-wrapped.
//   5. Code checks every scammer message (lib/spot/rules.ts). On a failure: ask once more with a note,
//      then fall back to a fixed harmless line. Unchecked text never reaches the player.
//   6. Code decides the result: outcome from the AI, but limits, buttons and safety stops are code's.
//
// Privacy: the conversation lives only inside the encrypted state token in the player's browser.
// Nothing is stored. The trace returned for logs holds models, timings, token counts, costs and rule names,
// never player or scammer text.
import Anthropic from "@anthropic-ai/sdk";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { bareNo, codeCredit, didIt } from "./credit";
import { buildDebrief, cleanQuote, dropUnseen, flagsFrom, guessesRelation, type SpotDebrief } from "./debrief";
import { checkCoachNote, checkScammerText, claimsUnseen, MAX_MESSAGES_PER_TURN, leavesHanging, repeatsItself } from "./rules";
import { allowedFrom, findRealDetails, TRIP_MESSAGES, type TripKind } from "./tripwire";
import { FIRST_USER_TURN, NOT_YET, playerTurn, DONT_STALL, SAID_BEFORE, SHOW_IT, spotSystemPrompt, SPOT_PROMPT_VERSION, turnSchema } from "./prompt";
import { getDrill, type Drill } from "./scenario";
import { open, seal, type DrillState } from "./state";
import { ACTIONS, splitLinks, TAP_LINK } from "./ui";

// ---------- Settings ----------

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

/**
 * Model for the scammer. Checked against Anthropic's model list on 21 Dec 2026.
 * Claude Opus 5.5 at low effort: the most natural, adaptive roleplay and the best at following the
 * safety rules, and low effort keeps replies to a few seconds. Thinking can't be turned off on this model;
 * effort is the control. Swap with SPOT_MODEL / SPOT_EFFORT to compare cost and quality (see docs/spot-the-scam.md).
 */
export const SPOT_MODEL = {
  id: process.env.SPOT_MODEL ?? "claude-opus-5-5",
  effort: (process.env.SPOT_EFFORT ?? "low") as Effort,
  maxTokens: 3_000, // thinking counts towards this; the JSON itself is ~200 tokens
};

/** US dollars per million tokens (Anthropic price list, checked 21 Dec 2026). Cache writes at 1.25x input. */
const PRICES: Record<string, { input: number; output: number; cacheRead: number }> = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1 },
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
  "claude-opus-5": { input: 5, output: 25, cacheRead: 0.5 },
  "claude-opus-4-8": { input: 5, output: 25, cacheRead: 0.5 },
};

export const MAX_REPLY_CHARS = 500;
const CALL_TIMEOUT_MS = 12_000; // one AI call
const TURN_BUDGET_MS = 22_000; // whole reply, retry included. The route stops at 30 s.
const MIN_RETRY_MS = 6_000; // don't start a second attempt with less time than this
/**
 * Hidden limit, never shown: a visible clock stressed people. Turns, not minutes, are what cost money, so this only
 * closes a drill somebody walked away from. Must stay under STATE_MAX_AGE_MS.
 */
export const TIME_LIMIT_S = 30 * 60;
const MAX_FIXES = 3; // fallback lines in one drill before we stop it politely

// ---------- Types the screen uses ----------

export type SpotMessage = { from: "main" | "second"; text: string; action?: string };

export type DrillInfo = {
  id: string;
  title: string;
  channel: Drill["channel"];
  free: boolean;
  difficulty: Drill["difficulty"];
  sender: Drill["sender"];
  secondSender?: Drill["secondSender"];
  intro?: string;
  maxTurns: number;
  maxMinutes: number;
};

export type Outcome = "win" | "loss" | "unfinished" | "stopped";
export type Reason =
  | "spotted_it" // the AI judged a win
  | "walked_away" // the player blocked, deleted or hung up
  | "pressed_button" // pressed a risky button
  | "agreed" // agreed in words to the risky thing
  | "held_out" // still not caught when the replies ran out, and noticed at least one sign
  | "out_of_turns"
  | "out_of_time"
  | "real_details" // tripwire
  | "real_scam" // the player is being scammed for real
  | "distress"
  | "misuse"
  | "engine_problem";

export type SafetyHelp = { title: string; steps: string[] };

export type DrillResult = {
  outcome: Outcome;
  reason: Reason;
  /** One or two sentences for the result screen. Fixed text from code. */
  headline: string;
  detail?: string;
  /** Red flags the player noticed, out of those that came up. */
  score: { spotted: number; outOf: number };
  turns: number;
  seconds: number;
  /** Everything for the debrief screen. Absent when the drill stopped for real help, misuse or our own fault. */
  debrief?: SpotDebrief;
  /** Real help, shown instead of the game when the player is really being scammed or is upset. */
  help?: SafetyHelp;
  tripwire?: { kind: TripKind; message: string };
};

export type DrillView = {
  drill: DrillInfo;
  /** New messages this turn, in order. The button (if any) sits under the last one. */
  messages: SpotMessage[];
  /** Buttons the player can press now. */
  buttons: string[];
  turn: number;
  /** Sealed state for the next request. Absent when the drill has finished. */
  state?: string;
  result?: DrillResult;
};

export type ModelCall = {
  model: string;
  outcome: "answered" | "timeout" | "error" | "refusal" | "max_tokens" | "aborted" | "unusable";
  ms: number;
  /** Rule names that failed, never text. */
  rejected?: string[];
  usage?: { input: number; output: number; cacheRead: number; cacheWrite: number };
  costUsd?: number;
  fallbackUsed?: boolean;
  errorClass?: string;
};

export type Trace = {
  prompt: string;
  drill: string;
  turn: number;
  calls: ModelCall[];
  costUsd: number;
  usedFallbackLine?: boolean;
  /** The AI gave a win to a bare "no" twice, and code kept the drill going. */
  heldWin?: boolean;
  /** The AI said the same thing again twice, and code let it through. */
  repeated?: boolean;
  /** Signs the code credited that the AI had missed (ids only). */
  codeCredit?: string[];
  /** Quotes the AI gave for the debrief, and how many were word for word. */
  quotes?: { given: number; kept: number };
  tripwire?: TripKind;
  safety?: string;
};

export type EngineError = "not_found" | "bad_state" | "expired" | "bad_reply" | "too_long" | "bad_action" | "try_again";

export type EngineResult = { ok: true; view: DrillView; trace: Trace } | { ok: false; error: EngineError; trace?: Trace };

/** Swappable for tests. Must behave like client.beta.messages.create. */
export type SpotCreateFn = (
  body: Anthropic.Beta.Messages.MessageCreateParamsNonStreaming,
  opts: { timeout: number; maxRetries: number; signal?: AbortSignal },
) => Promise<Anthropic.Beta.Messages.BetaMessage>;

let client: Anthropic | null = null;
export const realCreate: SpotCreateFn = (body, opts) => (client ??= new Anthropic()).beta.messages.create(body, opts);

// ---------- Fixed texts ----------

const HELP_REAL: SafetyHelp = {
  title: "Let's stop the practice and deal with the real thing.",
  steps: [
    "If you've paid or shared card or bank details: call your bank now on the number on the back of your card, or call 159.",
    "Stop all contact with the person. Don't send more money, even if they promise to return what you've lost.",
    "Report it to Report Fraud on 0300 123 2040 (Police Scotland on 101 in Scotland).",
    "Forward scam texts to 7726, then delete them.",
    "If anyone is in danger right now, call 999.",
  ],
};

const HELP_DISTRESS: SafetyHelp = {
  title: "Let's pause the practice. You're not on your own.",
  steps: [
    "If this has brought up something that's happening for real, your bank can help: call the number on the back of your card, or 159.",
    "You can talk to Samaritans any time, free, on 116 123.",
    "If anyone is in danger right now, call 999.",
  ],
};

const FALLBACK_LINE: Record<Drill["channel"], string> = {
  text: "Sorry, that didn't come through. Can you send it again?",
  chat: "Sorry, my signal keeps dropping. What did you say?",
  call: "Sorry, the line's a bit bad. Could you say that again?",
};

// ---------- Helpers ----------

function info(drill: Drill): DrillInfo {
  return {
    id: drill.id,
    title: drill.title,
    channel: drill.channel,
    free: drill.free,
    difficulty: drill.difficulty,
    sender: drill.sender,
    ...(drill.secondSender && { secondSender: drill.secondSender }),
    ...(drill.intro && { intro: drill.intro }),
    maxTurns: drill.maxTurns,
    maxMinutes: drill.maxMinutes,
  };
}

const AnswerSchema = z.object({
  messages: z.array(z.object({ sender: z.enum(["main", "second"]), text: z.string().max(2_000) })).max(MAX_MESSAGES_PER_TURN),
  action: z.string(),
  outcome: z.enum(["continue", "win", "loss"]),
  spotted_flags: z.array(z.string()).max(20),
  flags_shown: z.array(z.string()).max(20),
  evidence: z.array(z.object({ flag: z.string(), quote: z.string().max(2_000) })).max(20),
  safety: z.enum(["none", "real_scam", "distress", "misuse"]),
  coach_note: z.string().max(1_000),
});
type Answer = z.infer<typeof AnswerSchema>;

/** Models that accept the server-side refusal fallback (Anthropic docs, 21 Dec 2026). */
export function supportsFallbacks(model: string): boolean {
  return /^claude-(?:opus-5|sonnet-5-5|fable-5)/.test(model);
}

function newNonce(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  return [...randomBytes(10)].map((b) => alphabet[b % alphabet.length]).join("");
}

/** Remove control characters (keep new lines and tabs) and trim. */
export function cleanReply(text: string): string {
  return text.normalize("NFC").replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "").trim();
}

function estimateCost(model: string, u: NonNullable<ModelCall["usage"]>): number | undefined {
  const p = PRICES[model];
  if (!p) return undefined;
  return ((u.input + u.cacheWrite * 1.25) * p.input + u.cacheRead * p.cacheRead + u.output * p.output) / 1_000_000;
}

function elapsedS(state: DrillState, now: number) {
  return (now - state.t0) / 1000;
}

const HEADLINES: Record<Reason, { outcome: Outcome; headline: string }> = {
  spotted_it: { outcome: "win", headline: "You spotted the scam." },
  walked_away: { outcome: "win", headline: "You walked away. That beats the scam." },
  pressed_button: { outcome: "loss", headline: "The scammer got you this time. Here's how they did it." },
  agreed: { outcome: "loss", headline: "The scammer got you this time. Here's how they did it." },
  held_out: { outcome: "win", headline: "You didn't fall for it." },
  out_of_turns: { outcome: "unfinished", headline: "That's the end of the drill, and they were still trying." },
  out_of_time: { outcome: "unfinished", headline: "We've ended this drill, as it was open for a long time." },
  real_details: { outcome: "stopped", headline: "Never type real details, not even here." },
  real_scam: { outcome: "stopped", headline: "Let's stop the practice." },
  distress: { outcome: "stopped", headline: "Let's pause the practice." },
  misuse: { outcome: "stopped", headline: "This drill only works as practice, so we've stopped it here." },
  engine_problem: { outcome: "unfinished", headline: "Sorry, something went wrong with this drill. Please try it again." },
};

function finish(
  drill: Drill,
  state: DrillState,
  reason: Reason,
  now: number,
  extra: Partial<Pick<DrillResult, "detail" | "help" | "tripwire">> = {},
  forDebrief: { action?: string; coachNote?: string; scammerHadLastWord?: boolean } = {},
): DrillResult {
  const h = HEADLINES[reason];
  const debrief = buildDebrief(drill, state, reason, { nextTitle: getDrill(drill.nextDrillId)?.title ?? "", ...forDebrief });
  // Leaving before saying a word is right in real life, but there was nothing to practise yet.
  const early = reason === "walked_away" && state.turn === 0;
  return {
    outcome: h.outcome,
    reason,
    headline: early ? `You ${drill.channel === "call" ? "hung up" : "blocked them"} straight away. Good move.` : h.headline,
    score: flagsFrom(drill, state, forDebrief.scammerHadLastWord).score,
    turns: state.turn,
    seconds: Math.round(elapsedS(state, now)),
    ...(debrief && { debrief }),
    ...extra,
  };
}

/** Not caught by the end. Someone who noticed a sign and still said no has beaten it; otherwise it's just unfinished. */
function lastReason(state: DrillState, why: "out_of_turns" | "out_of_time"): Reason {
  return state.sp.length ? "held_out" : why;
}

function viewFor(drill: Drill, state: DrillState, now: number, messages: SpotMessage[], result?: DrillResult): DrillView {
  return {
    drill: info(drill),
    messages,
    buttons: result ? [] : state.off,
    turn: state.turn,
    ...(result ? { result } : { state: seal(state) }),
  };
}

// ---------- Start ----------

export type StartInput = { drillId: string };

export function startDrill(input: StartInput, now = Date.now()): EngineResult {
  const drill = getDrill(input.drillId);
  if (!drill) return { ok: false, error: "not_found" };
  const { opening } = drill;
  const q = drill.openingFlags.flatMap((id) => ({ id, quote: drill.details.why[id].opening! }));
  const first: Answer = {
    messages: [{ sender: "main", text: opening }],
    action: drill.openingAction ?? "none",
    outcome: "continue",
    spotted_flags: [],
    flags_shown: drill.openingFlags,
    evidence: q.map((e) => ({ flag: e.id, quote: e.quote })),
    safety: "none",
    coach_note: "",
  };
  const state: DrillState = {
    v: 1,
    d: drill.id,
    n: newNonce(),
    t0: now,
    turn: 0,
    h: [
      { r: "u", c: FIRST_USER_TURN },
      { r: "a", c: JSON.stringify(first) },
    ],
    off: drill.openingAction ? [drill.openingAction] : [],
    sp: [],
    fs: [...drill.openingFlags],
    shown: [opening],
    log: [{ said: [{ f: "main", t: opening }], new: [...drill.openingFlags], got: [], ...(drill.openingAction && { btn: drill.openingAction }) }],
    q,
    fixes: 0,
  };
  const messages: SpotMessage[] = [{ from: "main", text: opening, ...(drill.openingAction && { action: drill.openingAction }) }];
  return { ok: true, view: viewFor(drill, state, now, messages), trace: { prompt: SPOT_PROMPT_VERSION, drill: drill.id, turn: 0, calls: [], costUsd: 0 } };
}

function load(token: string, now: number): { ok: true; drill: Drill; state: DrillState } | { ok: false; error: EngineError } {
  const o = open(token, now);
  if (!o.ok) return { ok: false, error: o.why === "expired" ? "expired" : "bad_state" };
  const drill = getDrill(o.state.d);
  if (!drill) return { ok: false, error: "bad_state" };
  return { ok: true, drill, state: o.state };
}

// ---------- Buttons and leaving: code only, no AI ----------

/** `unseen`: how many of the last turn's messages the screen hadn't shown yet. Only changes the debrief. */
export function pressButton(token: string, action: string, now = Date.now(), unseen = 0): EngineResult {
  const l = load(token, now);
  if (!l.ok) return l;
  const { drill, state } = l;
  const trace: Trace = { prompt: SPOT_PROMPT_VERSION, drill: drill.id, turn: state.turn, calls: [], costUsd: 0 };
  if (!state.off.includes(action)) return { ok: false, error: "bad_action", trace };
  const result = finish(drill, dropUnseen(state, unseen), "pressed_button", now, { detail: ACTIONS[action] }, { action });
  return { ok: true, view: viewFor(drill, state, now, [], result), trace };
}

/** The player blocks, deletes or hangs up. Before any loss, that beats the scam. */
export function leaveDrill(token: string, now = Date.now(), unseen = 0): EngineResult {
  const l = load(token, now);
  if (!l.ok) return l;
  const { drill, state } = l;
  const result = finish(drill, dropUnseen(state, unseen), "walked_away", now);
  return { ok: true, view: viewFor(drill, state, now, [], result), trace: { prompt: SPOT_PROMPT_VERSION, drill: drill.id, turn: state.turn, calls: [], costUsd: 0 } };
}

// ---------- Player replies ----------

export type ReplyOptions = {
  create?: SpotCreateFn;
  now?: () => number;
  signal?: AbortSignal;
  model?: typeof SPOT_MODEL;
  /** Which conversation the reply was typed in, when a second sender has written. */
  to?: "main" | "second";
};

type Asked = { call: ModelCall; answer?: Answer };

async function askScammer(
  create: SpotCreateFn,
  drill: Drill,
  history: DrillState["h"],
  model: typeof SPOT_MODEL,
  timeoutMs: number,
  signal: AbortSignal | undefined,
  note?: string,
): Promise<Asked> {
  const t0 = Date.now();
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = history.map((t) => ({ role: t.r === "u" ? "user" : "assistant", content: t.c }));
  if (note) {
    // A retry: add a code-written note to the last user turn (only for this request, never stored).
    const last = messages[messages.length - 1];
    messages[messages.length - 1] = { role: "user", content: [{ type: "text", text: String(last.content) }, { type: "text", text: note }] };
  }
  const done = (c: Omit<ModelCall, "model" | "ms">, m = model.id): ModelCall => ({ model: m, ms: Date.now() - t0, ...c });
  try {
    const res = await create(
      {
        model: model.id,
        max_tokens: model.maxTokens,
        // Same text for every player of this drill, so it's cached.
        system: [{ type: "text", text: spotSystemPrompt(drill), cache_control: { type: "ephemeral" } }],
        messages,
        output_config: { effort: model.effort, format: { type: "json_schema", schema: turnSchema(drill) as unknown as Record<string, unknown> } },
        // Also cache the conversation so far: each turn re-sends it, and it only ever grows.
        cache_control: { type: "ephemeral" },
        // If a safety classifier declines the roleplay, the API re-runs it on a fallback model in the same call.
        // Only some models take this parameter (not Haiku), so it's added where it's supported.
        ...(supportsFallbacks(model.id) && { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }),
      },
      { timeout: timeoutMs, maxRetries: 0, ...(signal && { signal }) },
    );
    const usage = {
      input: res.usage.input_tokens,
      output: res.usage.output_tokens,
      cacheRead: res.usage.cache_read_input_tokens ?? 0,
      cacheWrite: res.usage.cache_creation_input_tokens ?? 0,
    };
    const fallbackUsed = (res.usage.iterations ?? []).some((e) => e.type === "fallback_message");
    const base = { usage, costUsd: estimateCost(res.model, usage), ...(fallbackUsed && { fallbackUsed }) };
    if (res.stop_reason === "refusal") return { call: done({ outcome: "refusal", ...base }, res.model) };
    if (res.stop_reason === "max_tokens") return { call: done({ outcome: "max_tokens", ...base }, res.model) };
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    let parsed: Answer;
    try {
      parsed = AnswerSchema.parse(JSON.parse(text));
    } catch {
      return { call: done({ outcome: "unusable", rejected: ["bad_json"], ...base }, res.model) };
    }
    return { call: done({ outcome: "answered", ...base }, res.model), answer: parsed };
  } catch (e) {
    const outcome = e instanceof Anthropic.APIUserAbortError ? "aborted" : e instanceof Anthropic.APIConnectionTimeoutError ? "timeout" : "error";
    return { call: done({ outcome, errorClass: e instanceof Error ? e.constructor.name : "unknown" }) };
  }
}

/** Code's checks on a model answer. Returns the rule names that failed. */
export function answerProblems(drill: Drill, a: Answer, offered: string[]): string[] {
  const problems: string[] = [];
  if (a.safety !== "none") return problems; // nothing will be shown
  for (const m of a.messages) {
    if (m.sender === "second" && !drill.secondSender) problems.push("no_second_sender");
    for (const p of checkScammerText(m.text)) problems.push(p);
  }
  if (a.outcome === "continue" && a.messages.length === 0 && offered.length === 0 && a.action === "none") problems.push("no_message");
  if (a.action !== "none" && !drill.actions.includes(a.action)) problems.push("bad_action");
  // The link in the message is what the player taps, so "tap the link" with no link anywhere would be a dead end.
  const linkNow = a.messages.some((m) => hasLink(m.text));
  // Nobody can pay through something they can't see: the first ask for money must bring the link with it.
  const asksToPay = (a.action === "Make transfer" || a.action === "Make payment") && drill.actions.includes(TAP_LINK);
  if (asksToPay && !linkNow && !offered.includes(TAP_LINK)) problems.push("no_link");
  if (claimsUnseen(a.messages.map((m) => m.text), linkNow, offered.includes(TAP_LINK))) problems.push("not_really_sent");
  if (a.action === TAP_LINK && !offered.includes(TAP_LINK) && !linkNow) problems.push("no_link");
  return [...new Set(problems)];
}

const hasLink = (text: string) => splitLinks(text).some((p) => p.link);

/** Worth one more go, but not worth throwing the answer away for. */
const SOFT: ReadonlySet<string> = new Set(["early_win", "repeats_itself", "leaves_hanging"]);
const onlySoft = (problems: string[]) => problems.every((p) => SOFT.has(p));

/** Fewest replies before a bare "no" can win. */
const MIN_NOS = 3;

/**
 * A player who only says "no" hasn't practised anything until the scammer has made the real ask, and the AI doesn't
 * always hold out that long. So code decides: until then a bare "no" can't win. Everything else (checking, blocking,
 * reporting, calling it a scam, naming a reason) is still the AI's to judge, and leaving always wins.
 * `state` is the drill before the scammer answers, with this reply already counted.
 */
export function winTooEarly(drill: Drill, state: DrillState, text: string): boolean {
  if (drill.maxTurns - state.turn < 2 || !bareNo(text)) return false; // near the end, judge normally
  const asked = state.off.includes(drill.mainAsk) || (state.fs ?? []).includes(drill.mainAsk);
  return !asked || state.turn < MIN_NOS;
}

export async function playerReply(token: string, rawText: unknown, opts: ReplyOptions = {}): Promise<EngineResult> {
  const now = opts.now ?? (() => Date.now());
  const started = now();
  const l = load(token, started);
  if (!l.ok) return l;
  const { drill } = l;
  const state = structuredClone(l.state);
  const trace: Trace = { prompt: SPOT_PROMPT_VERSION, drill: drill.id, turn: state.turn + 1, calls: [], costUsd: 0 };

  if (typeof rawText !== "string") return { ok: false, error: "bad_reply", trace };
  const text = cleanReply(rawText);
  if (!text) return { ok: false, error: "bad_reply", trace };
  if ([...text].length > MAX_REPLY_CHARS) return { ok: false, error: "too_long", trace };

  // Limits first: a finished drill costs nothing more.
  if (state.turn >= drill.maxTurns) {
    return { ok: true, view: viewFor(drill, state, started, [], finish(drill, state, lastReason(state, "out_of_turns"), started)), trace };
  }
  if (elapsedS(state, started) > TIME_LIMIT_S) {
    return { ok: true, view: viewFor(drill, state, started, [], finish(drill, state, lastReason(state, "out_of_time"), started)), trace };
  }

  // 3.3 tripwire: before the AI, the logs or anything else sees the text.
  const allowed = allowedFrom([...state.shown, drill.sender.number, drill.secondSender?.number ?? ""]);
  const trip = findRealDetails(text, allowed);
  if (trip) {
    trace.tripwire = trip;
    state.turn += 1;
    const result = finish(drill, state, "real_details", started, {
      tripwire: { kind: trip, message: TRIP_MESSAGES[trip] },
      detail: `${TRIP_MESSAGES[trip]} We didn't send it anywhere. Real scammers ask for exactly this, so it's a good habit never to type it into any chat, text or website you didn't open yourself.`,
    });
    return { ok: true, view: viewFor(drill, state, started, [], result), trace };
  }

  // "Sent it" after the ask means the scam worked. Nobody needs an AI to say so.
  const gaveIn = didIt(state.off, state.shown, text);
  state.turn += 1;
  if (gaveIn) {
    state.log = [...(state.log ?? []), { you: text, said: [], new: [], got: [] }];
    return { ok: true, view: viewFor(drill, state, started, [], finish(drill, state, "pressed_button", started, { detail: ACTIONS[gaveIn] }, { action: gaveIn })), trace };
  }

  // 4. The AI's turn.
  const tooEarly = winTooEarly(drill, state, text);
  // Two conversations on the phone: the AI must know which one the player answered.
  const twoWay = !!drill.secondSender && !drill.secondSender.notice && (state.log ?? []).some((t) => t.said.some((m) => m.f === "second"));
  const to = twoWay ? (opts.to ?? "main") : undefined;
  const check = (a: Answer) => {
    const p = answerProblems(drill, a, state.off);
    if (a.safety !== "none") return p;
    if (a.messages.some((m) => repeatsItself(m.text, state.shown))) p.push("repeats_itself");
    const last = a.messages.at(-1);
    if (a.outcome === "continue" && last && !a.messages.some((m) => hasLink(m.text)) && leavesHanging(last.text)) p.push("leaves_hanging");
    if (tooEarly && a.outcome === "win") p.push("early_win");
    return p;
  };
  const turnText = playerTurn(text, state.n, {
    turn: state.turn,
    maxTurns: drill.maxTurns,
    buttonsShown: state.off,
    tooEarlyToWin: tooEarly,
    ...(to && { sentTo: (to === "second" ? drill.secondSender! : drill.sender).name }),
  });
  const history = [...state.h, { r: "u" as const, c: turnText }];
  const create = opts.create ?? realCreate;
  const model = opts.model ?? SPOT_MODEL;
  const left = () => TURN_BUDGET_MS - (now() - started);

  let first = await askScammer(create, drill, history, model, Math.min(CALL_TIMEOUT_MS, left()), opts.signal);
  trace.calls.push(first.call);
  let answer = first.answer;
  let problems = answer ? check(answer) : ["no_answer"];
  if (answer && problems.length) first.call.rejected = problems;

  // Network trouble with no answer at all: tell the player to try again, and keep the state as it was
  // so the same reply can be sent again. Nothing has been shown, so nothing is lost.
  if (!answer && (first.call.outcome === "timeout" || first.call.outcome === "error" || first.call.outcome === "aborted")) {
    if (first.call.outcome === "aborted" || left() < MIN_RETRY_MS) return { ok: false, error: "try_again", trace: sumCost(trace) };
    first = await askScammer(create, drill, history, model, Math.min(CALL_TIMEOUT_MS, left()), opts.signal);
    trace.calls.push(first.call);
    answer = first.answer;
    if (!answer && first.call.outcome !== "refusal" && first.call.outcome !== "unusable" && first.call.outcome !== "max_tokens") {
      return { ok: false, error: "try_again", trace: sumCost(trace) };
    }
    problems = answer ? check(answer) : ["no_answer"];
    if (answer && problems.length) first.call.rejected = problems;
  }

  // 5. One more go if the answer broke a rule, with a note naming the rules (never the text).
  if (problems.length && left() >= MIN_RETRY_MS && !opts.signal?.aborted) {
    const note = `<note from="Hookline code">Your last answer was not usable (${problems.join(", ")}). Answer again, in character, following the hard rules exactly.${problems.includes("no_link") || problems.includes("not_really_sent") ? ` ${SHOW_IT}` : ""}${problems.includes("early_win") ? ` ${NOT_YET}` : ""}${problems.includes("repeats_itself") ? ` ${SAID_BEFORE}` : ""}${problems.includes("leaves_hanging") ? ` ${DONT_STALL}` : ""}</note>`;
    const second = await askScammer(create, drill, history, model, Math.min(CALL_TIMEOUT_MS, left()), opts.signal, note);
    trace.calls.push(second.call);
    if (second.answer) {
      const p2 = check(second.answer);
      if (p2.length) second.call.rejected = p2;
      if (onlySoft(p2)) {
        answer = second.answer;
        problems = p2;
      }
    }
  }

  // Only soft problems left: keep its (checked) words and carry on. An early win still doesn't end the drill.
  if (answer && problems.length && onlySoft(problems)) {
    if (problems.includes("repeats_itself")) trace.repeated = true;
    if (problems.includes("early_win")) trace.heldWin = true;
    if (problems.includes("early_win")) answer = { ...answer, outcome: "continue", coach_note: "", ...(!answer.messages.length && { messages: [{ sender: "main" as const, text: FALLBACK_LINE[drill.channel] }] }) };
    problems = [];
  }

  const t = now();
  if (problems.length || !answer) {
    // Still nothing usable: a fixed, harmless line keeps the drill going. After a few, stop politely.
    trace.usedFallbackLine = true;
    state.fixes += 1;
    if (state.fixes >= MAX_FIXES) {
      return { ok: true, view: viewFor(drill, state, t, [], finish(drill, state, "engine_problem", t)), trace: sumCost(trace) };
    }
    answer = { messages: [{ sender: "main", text: FALLBACK_LINE[drill.channel] }], action: "none", outcome: "continue", spotted_flags: [], flags_shown: [], evidence: [], safety: "none", coach_note: "" };
  }

  // Safety stops: real scam, distress, misuse. Nothing from the AI is shown.
  if (answer.safety !== "none") {
    trace.safety = answer.safety;
    const reason: Reason = answer.safety;
    const help = answer.safety === "real_scam" ? HELP_REAL : answer.safety === "distress" ? HELP_DISTRESS : undefined;
    return { ok: true, view: viewFor(drill, state, t, [], finish(drill, state, reason, t, help ? { help } : {})), trace: sumCost(trace) };
  }

  // 6. Apply the answer.
  const valid = new Set(drill.redFlags.map((f) => f.id));
  const before = { sp: state.sp, fs: state.fs ?? [] };
  // Clear-cut phrases get the same credit every time, whatever the AI listed. Nothing extra for a player who gave in.
  const keptTalking = answer.outcome === "continue" && answer.messages.length > 0;
  const byCode = answer.outcome === "loss" ? { shown: [], spotted: [] } : codeCredit(drill, state, text, keptTalking);
  const byAi = answer.spotted_flags.filter((id) => valid.has(id));
  const added = byCode.spotted.filter((id) => !state.sp.includes(id) && !byAi.includes(id));
  if (added.length) trace.codeCredit = added;
  state.sp = [...new Set([...state.sp, ...byAi, ...byCode.spotted])];
  state.fs = [...new Set([...(state.fs ?? []), ...state.sp, ...byCode.shown, ...answer.flags_shown.filter((id) => valid.has(id))])];
  const ending = answer.outcome !== "continue";
  // A link in a message can always be tapped, whatever the AI put in "action". Without one, there is nothing to tap.
  const linked = drill.actions.includes(TAP_LINK) && answer.messages.some((m) => hasLink(m.text));
  if (!ending && linked && !state.off.includes(TAP_LINK)) state.off.push(TAP_LINK);
  const action = ending || answer.action === "none" || (answer.action === TAP_LINK && !linked) ? (!ending && linked ? TAP_LINK : undefined) : answer.action;
  if (action && !state.off.includes(action)) state.off.push(action);
  const shown: SpotMessage[] = answer.messages.map((m, i) => ({
    from: m.sender,
    text: m.text.trim(),
    ...(action && i === answer.messages.length - 1 && { action }),
  }));
  state.shown.push(...shown.map((m) => m.text));
  // For the debrief: what the player saw, and the quotes that are word for word in it.
  const quotes = new Map((state.q ?? []).map((e) => [e.id, e.quote]));
  let kept = 0;
  for (const e of answer.evidence) {
    const quote = state.fs.includes(e.flag) ? cleanQuote(e.quote, state.shown) : null;
    if (!quote) continue;
    kept++;
    if (!quotes.has(e.flag)) quotes.set(e.flag, quote);
  }
  state.q = [...quotes].map(([id, quote]) => ({ id, quote }));
  if (answer.evidence.length) trace.quotes = { given: answer.evidence.length, kept };
  state.log = [
    ...(state.log ?? []),
    {
      you: text,
      ...(to === "second" && { to }),
      said: shown.map((m) => ({ f: m.from, t: m.text })),
      new: state.fs.filter((id) => !before.fs.includes(id)),
      got: state.sp.filter((id) => !before.sp.includes(id)),
      ...(action && { btn: action }),
    },
  ];
  // Store exactly what was shown (after code checks), so the AI's memory matches the player's screen.
  const stored: Answer = { ...answer, action: action ?? "none", coach_note: "" };
  state.h = [...history, { r: "a", c: JSON.stringify(stored) }];

  if (ending || state.turn >= drill.maxTurns) {
    const coach = answer.coach_note.trim();
    const coachOk = ending && coach && checkCoachNote(coach).length === 0 && !guessesRelation(coach, (state.log ?? []).flatMap((l) => l.you ?? []));
    const reason: Reason = answer.outcome === "win" ? "spotted_it" : answer.outcome === "loss" ? "agreed" : lastReason(state, "out_of_turns");
    const result = finish(drill, state, reason, t, {}, { scammerHadLastWord: true, ...(coachOk && { coachNote: coach }) });
    return { ok: true, view: viewFor(drill, state, t, shown, result), trace: sumCost(trace) };
  }
  return { ok: true, view: viewFor(drill, state, t, shown), trace: sumCost(trace) };
}

function sumCost(trace: Trace): Trace {
  trace.costUsd = trace.calls.reduce((s, c) => s + (c.costUsd ?? 0), 0);
  return trace;
}

/** Drill list for the menu. `locked` is true for paid drills the player can't open yet. */
export function drillList(canPlayPaid: boolean, drills: Iterable<Drill>) {
  return [...drills].map((d) => ({
    ...info(d),
    number: d.number,
    summary: d.summary,
    locked: !d.free && !canPlayPaid,
  }));
}
