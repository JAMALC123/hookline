// The logic behind /api/spot-the-scam (plan step 3.2). app/api/spot-the-scam/route.ts is a thin wrapper,
// so this file can be tested without a server (npm run check:spot).
//
// GET  -> the drill list for the menu (static, cacheable, no AI).
// POST -> JSON { op, ... }:
//   { op: "start", drill: "parcel-fee", }   -> opening message + state
//   { op: "reply", state, text }                                        -> scammer's next move (one AI call)
//   { op: "press", state, action: "Tap link" }                         -> button pressed: loss, no AI
//   { op: "leave", state }                                              -> blocked / hung up: win, no AI
//   reply also takes to?: "main" | "second", the conversation it was typed in (the parcel drill has two)
//   press and leave also take unseen?: 0-3, the last messages the screen hadn't shown yet (debrief only)
//
// Order of work, cheapest first: same-site check, size, shape, rate limits, paid lock, then the engine.
//
// Security notes (for review):
// - Player text is untrusted. It is never logged, stored, put in a header or an error, and only reaches the
//   AI after the real-details tripwire, wrapped in a nonce tag (lib/spot/prompt.ts).
// - Two rate limits: every request counts against "spot" (cheap ops), and replies (the only AI calls) also
//   count against "spot-ai", which has a daily cap for the whole service. That cap is the cost ceiling.
// - Paid drills: only for people with a plan, their own or their family's. deps.canPlayPaid decides (lib/spot/access.ts).
//   Today only the dashboard can give someone a plan. The free drill can be finished once (lib/spot/free-play.ts).
// - Logs: one JSON line per request with op, drill id, outcome, timings, cost and rule names. No text.
// - Errors to the browser are fixed sentences. No model names, costs or stack traces.
import { randomUUID } from "node:crypto";
import { readCapped, sameOrigin, TooLarge } from "../check-api";
import { PLANS_LAUNCH } from "../plans";
import { clientAddress, personKey, type Limiter } from "../ratelimit";
import { drillList, leaveDrill, playerReply, pressButton, startDrill, type DrillView, type EngineError, type EngineResult, type SpotCreateFn, type Trace } from "./engine";
import { allDrills, getDrill } from "./scenario";
import { freePlayCookie, playedFree, usesFreePlay } from "./free-play";
import { MAX_MESSAGES_PER_TURN } from "./rules";
import { hasStateKey } from "./state";

export const SPOT_PER_PERSON_PER_HOUR = 120; // all requests: starts, replies, buttons
export const SPOT_AI_PER_PERSON_PER_HOUR = 40; // replies only: about 6 full drills an hour
export const SPOT_AI_DAILY_CAP = 1_000; // replies a day, whole service. Env SPOT_DAILY_CAP overrides.
const MAX_BODY_BYTES = 160 * 1024; // the state token is up to ~120 KB in the worst case
export const SPOT_TIMEOUT_MS = 25_000;

export type SpotErrorCode =
  | "bad_origin"
  | "too_large"
  | "bad_request"
  | "unsupported_type"
  | "not_found"
  | "locked"
  | "played"
  | "rate_limited"
  | "busy"
  | "expired"
  | "too_long"
  | "timeout"
  | "error";

const MESSAGES: Record<SpotErrorCode, string> = {
  bad_origin: "Please use the Hookline website to play.",
  too_large: "That's too much to send. Please try again.",
  bad_request: "Something didn't look right. Please start the drill again.",
  unsupported_type: "Please use the Hookline website to play.",
  not_found: "We couldn't find that drill.",
  locked: `This drill is part of the paid plans, which launch on ${PLANS_LAUNCH}.`,
  played: `You've finished your free drill. The paid plans open every drill. They launch on ${PLANS_LAUNCH}.`,
  rate_limited: "You've played a lot this hour. Please take a break and come back later.",
  busy: "Hookline is very busy right now. Please try again in a few minutes.",
  expired: "This drill timed out. Please start it again.",
  too_long: "That's a long reply. Please keep it under 500 characters, as you would in a real text.",
  timeout: "That took too long. Please send your reply again.",
  error: "Something went wrong on our side. Please try again.",
};

const STATUS: Record<SpotErrorCode, number> = {
  bad_origin: 403,
  too_large: 413,
  bad_request: 400,
  unsupported_type: 415,
  not_found: 404,
  locked: 403,
  played: 403,
  rate_limited: 429,
  busy: 503,
  expired: 410,
  too_long: 413,
  timeout: 504,
  error: 500,
};

const ENGINE_ERRORS: Record<EngineError, SpotErrorCode> = {
  not_found: "not_found",
  bad_state: "bad_request",
  expired: "expired",
  bad_reply: "bad_request",
  too_long: "too_long",
  bad_action: "bad_request",
  try_again: "timeout",
};

const HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export type SpotApiResponse = ({ ok: true } & DrillView) | { ok: false; error: SpotErrorCode; message: string };

function fail(code: SpotErrorCode, extra: Record<string, string> = {}): Response {
  return Response.json({ ok: false, error: code, message: MESSAGES[code] } satisfies SpotApiResponse, { status: STATUS[code], headers: { ...HEADERS, ...extra } });
}

export type SpotDeps = {
  /** Every request. */
  limiter: Limiter;
  /** Replies only (AI calls). Has the service-wide daily cap. */
  aiLimiter: Limiter;
  /** Can this request open paid drills? */
  canPlayPaid: (req: Request) => boolean | Promise<boolean>;
  create?: SpotCreateFn;
  log?: (line: Record<string, unknown>) => void;
  timeoutMs?: number;
  now?: () => number;
};

const defaultLog = (line: Record<string, unknown>) => console.info(JSON.stringify(line));

type Parsed =
  | { op: "start"; drill: string }
  | { op: "reply"; state: string; text: string; to: "main" | "second" }
  | { op: "press"; state: string; action: string; unseen: number }
  | { op: "leave"; state: string; unseen: number };

function parse(body: unknown): Parsed | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  const keys = Object.keys(b).sort().join(",");
  // How many of the scammer's last messages the screen hadn't shown yet (0 to 3). Optional.
  const unseen = b.unseen === undefined ? 0 : (b.unseen as number);
  const unseenOk = Number.isInteger(unseen) && unseen >= 0 && unseen <= MAX_MESSAGES_PER_TURN;
  const str = (v: unknown, max: number) => typeof v === "string" && v.length > 0 && v.length <= max;
  switch (b.op) {
    case "start":
      return keys === "drill,op" && str(b.drill, 64) ? { op: "start", drill: b.drill as string } : null;
    case "reply":
      // The text's length is checked by the engine (500 characters, counted as people see them).
      if (keys !== "op,state,text" && keys !== "op,state,text,to") return null;
      if (b.to !== undefined && b.to !== "main" && b.to !== "second") return null;
      return str(b.state, 120_000) && typeof b.text === "string" && b.text.length <= 4_000 ? { op: "reply", state: b.state as string, text: b.text, to: b.to ?? "main" } : null;
    case "press":
      return (keys === "action,op,state" || keys === "action,op,state,unseen") && unseenOk && str(b.state, 120_000) && str(b.action, 40) ? { op: "press", state: b.state as string, action: b.action as string, unseen } : null;
    case "leave":
      return (keys === "op,state" || keys === "op,state,unseen") && unseenOk && str(b.state, 120_000) ? { op: "leave", state: b.state as string, unseen } : null;
    default:
      return null;
  }
}

/** GET: the drill menu. Static data, so it's cacheable and needs no rate limit. */
export async function handleSpotList(canPlayPaid: boolean): Promise<Response> {
  return Response.json(
    { ok: true, drills: drillList(canPlayPaid, allDrills().values()) },
    { headers: { "Cache-Control": canPlayPaid ? "private, max-age=300" : "public, max-age=300", "X-Content-Type-Options": "nosniff" } },
  );
}

export async function handleSpot(req: Request, deps: SpotDeps): Promise<Response> {
  const startedAt = Date.now();
  const id = randomUUID();
  const log = deps.log ?? defaultLog;
  const base: Record<string, unknown> = { evt: "spot", id };
  const done = (res: Response, extra: Record<string, unknown> = {}) => {
    log({ ...base, status: res.status, ms: Date.now() - startedAt, ...extra });
    return res;
  };

  try {
    if (!sameOrigin(req)) return done(fail("bad_origin"));
    if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return done(fail("unsupported_type"));

    let body: unknown;
    try {
      const bytes = await readCapped(req, MAX_BODY_BYTES);
      body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch (e) {
      if (e instanceof TooLarge) return done(fail("too_large"));
      return done(fail("bad_request"));
    }
    const p = parse(body);
    if (!p) return done(fail("bad_request"));
    base.op = p.op;
    if (p.op === "start" && getDrill(p.drill)) base.drill = p.drill; // only known ids: never log free text

    if (!hasStateKey()) return done(fail("busy"), { why: "state secret missing" });
    const key = personKey(clientAddress(req.headers));
    if (!key) return done(fail("busy"), { why: "RATE_LIMIT_SECRET missing" });
    const lim = await deps.limiter.check(key);
    if (!lim.ok) return done(fail(lim.reason === "person" ? "rate_limited" : "busy", { "Retry-After": String(lim.retryAfterS) }), { limit: lim.reason });
    if (p.op === "reply") {
      const ai = await deps.aiLimiter.check(key);
      if (!ai.ok) return done(fail(ai.reason === "person" ? "rate_limited" : "busy", { "Retry-After": String(ai.retryAfterS) }), { limit: `ai_${ai.reason}` });
    }

    const now = deps.now ?? (() => Date.now());
    let result: EngineResult;
    if (p.op === "start") {
      const drill = getDrill(p.drill);
      if (!drill) return done(fail("not_found"));
      // Only starting is refused: a game already open in another tab can still be finished.
      if (!drill.free || playedFree(req.headers.get("cookie"))) {
        if (!(await deps.canPlayPaid(req))) return done(fail(drill.free ? "played" : "locked"));
      }
      result = startDrill({ drillId: p.drill }, now());
    } else if (p.op === "press") {
      result = pressButton(p.state, p.action, now(), p.unseen);
    } else if (p.op === "leave") {
      result = leaveDrill(p.state, now(), p.unseen);
    } else {
      // The only AI call. Raced against a clock; if it fires, the abort stops the call so it stops spending.
      const abort = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const clock = new Promise<"timeout">((r) => (timer = setTimeout(() => r("timeout"), deps.timeoutMs ?? SPOT_TIMEOUT_MS)));
      const work = playerReply(p.state, p.text, { to: p.to, ...(deps.create && { create: deps.create }), now, signal: abort.signal });
      const out = await Promise.race([work, clock]).finally(() => clearTimeout(timer));
      if (out === "timeout") {
        abort.abort();
        work.catch(() => {});
        return done(fail("timeout"));
      }
      result = out;
    }

    if (!result.ok) return done(fail(ENGINE_ERRORS[result.error]), { engineError: result.error, ...traceLog(result.trace) });
    const v = result.view;
    const used = v.drill.free && v.result && usesFreePlay(v.result);
    return done(Response.json({ ok: true, ...v } satisfies SpotApiResponse, { headers: { ...HEADERS, ...(used && { "Set-Cookie": freePlayCookie() }) } }), {
      drill: v.drill.id,
      turn: v.turn,
      ...(v.result && { outcome: v.result.outcome, reason: v.result.reason, spotted: v.result.score.spotted, missed: v.result.score.outOf - v.result.score.spotted, seconds: v.result.seconds }),
      ...traceLog(result.trace),
    });
  } catch (e) {
    return done(fail("error"), { errorClass: e instanceof Error ? e.constructor.name : typeof e });
  }
}

/** What we log from the engine's trace. Rule names, categories and numbers only: never text. */
function traceLog(t?: Trace) {
  if (!t) return {};
  return {
    prompt: t.prompt,
    ...(t.tripwire && { tripwire: t.tripwire }),
    ...(t.safety && { safety: t.safety }),
    ...(t.usedFallbackLine && { fallbackLine: true }),
    ...(t.heldWin && { heldWin: true }),
    ...(t.repeated && { repeated: true }),
    ...(t.codeCredit && { codeCredit: t.codeCredit }),
    ...(t.quotes && { quotes: t.quotes }),
    ...(t.calls.length && {
      costUsd: Math.round(t.costUsd * 1e5) / 1e5,
      calls: t.calls.map((c) => ({ model: c.model, outcome: c.outcome, ms: c.ms, rejected: c.rejected, fallbackUsed: c.fallbackUsed, errorClass: c.errorClass, cacheRead: c.usage?.cacheRead, output: c.usage?.output })),
    }),
  };
}
