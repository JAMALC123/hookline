// The logic behind POST /api/feedback: "Was this right?" on a verdict (plan step 4.6), and whether we may keep a cleaned copy.
// app/api/feedback/route.ts is a thin wrapper, so this is tested without a server (npm run check:admin).
//
//   { id, right } -> { ok: true }     the vote
//   { id, keep }  -> { ok: true }     may we keep a cleaned copy to test with?
//                                     id is the check's random id, which came back with the verdict
//
// Security notes (for review):
// - No account needed, so the id is the only pass. It is a random UUID that only the person who made the
//   check was given, and all it lets anyone do is answer these two questions for that one check. Nothing can be read back.
// - The database refuses votes on checks that don't exist, and holds at most one of each answer.
// - Written with the secret key, which can only insert answers. It can't read them, or the checks.
// - Logs: status, the answer and an error code. Not the id, so an answer can't be tied to a request.
import { readCapped, sameOrigin, TooLarge } from "./check-api";
import { clientAddress, personKey, type Limiter } from "./ratelimit";

export const FEEDBACK_PER_PERSON_PER_HOUR = 60;
export const FEEDBACK_DAILY_CAP = 5_000;
const MAX_BODY_BYTES = 1024;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type FeedbackDeps = {
  limiter: Limiter;
  /** Adds the answer. Gives back null, or the database's error code. */
  save: (id: string, question: "right" | "keep", yes: boolean) => Promise<string | null>;
  log?: (line: Record<string, unknown>) => void;
};

export async function handleFeedback(req: Request, deps: FeedbackDeps): Promise<Response> {
  const log = deps.log ?? ((line) => console.info(JSON.stringify(line)));
  const done = (status: number, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) => {
    log({ evt: "feedback", status, ...extra });
    return Response.json({ ok: status === 200 }, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers } });
  };

  try {
    if (!sameOrigin(req)) return done(403);
    if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return done(400);
    let body: unknown;
    try {
      body = JSON.parse(new TextDecoder().decode(await readCapped(req, MAX_BODY_BYTES)));
    } catch (e) {
      if (e instanceof TooLarge || e instanceof SyntaxError) return done(400);
      throw e;
    }
    if (!body || typeof body !== "object") return done(400);
    const { id, ...rest } = body as Record<string, unknown>;
    const [[question, yes] = [], ...more] = Object.entries(rest);
    if (typeof id !== "string" || !UUID_RE.test(id) || more.length || (question !== "right" && question !== "keep") || typeof yes !== "boolean") return done(400);

    const key = personKey(clientAddress(req.headers));
    if (!key) return done(503, { why: "RATE_LIMIT_SECRET missing" });
    const limit = await deps.limiter.check(key);
    if (!limit.ok) return done(limit.reason === "person" ? 429 : 503, { limit: limit.reason }, { "Retry-After": String(limit.retryAfterS) });

    const code = await deps.save(id, question, yes);
    if (code === "23505") return done(200, { [question]: yes, again: true }); // the same answer twice
    if (code === "23503") return done(404, { why: "no such check" }); // deleted, or never saved
    if (code) return done(503, { why: `db_${code}` });
    return done(200, { [question]: yes });
  } catch (e) {
    return done(500, { why: e instanceof Error ? e.constructor.name : typeof e });
  }
}
