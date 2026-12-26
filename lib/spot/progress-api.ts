// The logic behind POST /api/spot-progress: join this device's streak with the account's.
// app/api/spot-progress/route.ts is a thin wrapper, so this is tested without a server (npm run check:progress).
//
//   { progress: Progress | null } -> { ok: true, signedIn: false }             nothing is saved
//                                 -> { ok: true, signedIn: true, progress }    the joined result
//
// Security notes (for review):
// - Whose row it is comes from the verified session, never from the request.
// - The database is asked as that person (publishable key + their session), so RLS is a second lock.
// - The numbers are the browser's own claim. A player can fake their own streak, so nothing paid depends on it.
// - Logs: status and error codes only. No user id, no progress.
import { readCapped, sameOrigin, TooLarge } from "../check-api";
import { clientAddress, personKey, type Limiter } from "../ratelimit";
import type { User } from "../supabase-auth";
import { asProgress, mergeProgress, type Progress } from "./progress";
import { EMOJI } from "./ui";

export const PROGRESS_PER_ADDRESS_PER_HOUR = 120;
const MAX_BODY_BYTES = 8 * 1024;

export type ProgressDeps = {
  limiter: Limiter;
  user: () => Promise<User | null>;
  /** Both throw an Error whose name is the database's error code. */
  load: (userId: string) => Promise<Progress | null>;
  save: (userId: string, p: Progress) => Promise<void>;
  log?: (line: Record<string, unknown>) => void;
  now?: () => number;
};

/** Progress from a browser: known drills only, and no days from the future (they would win every later merge). */
function cleaned(value: unknown, now: number): Progress | null {
  const p = asProgress(value);
  const tomorrow = new Date(now + 86_400_000).toISOString().slice(0, 10); // the player's clock can be ahead of UTC
  if (!p || p.last > tomorrow) return null;
  return { ...p, beaten: p.beaten.filter((id) => Object.hasOwn(EMOJI, id)) };
}

export async function handleProgress(req: Request, deps: ProgressDeps): Promise<Response> {
  const log = deps.log ?? ((line) => console.info(JSON.stringify(line)));
  const done = (status: number, body: Record<string, unknown>, why?: string, extra: Record<string, string> = {}) => {
    log({ evt: "spot_progress", status, ...(why && { why }) });
    return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra } });
  };
  const no = (status: number, why: string, extra?: Record<string, string>) => done(status, { ok: false }, why, extra);

  try {
    if (!sameOrigin(req)) return no(403, "bad_origin");
    if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return no(400, "bad_request");
    let body: { progress?: unknown } | null;
    try {
      body = JSON.parse(new TextDecoder().decode(await readCapped(req, MAX_BODY_BYTES)));
    } catch (e) {
      if (e instanceof TooLarge || e instanceof SyntaxError) return no(400, "bad_request");
      throw e;
    }
    if (!body || typeof body !== "object") return no(400, "bad_request");

    // Most players aren't signed in: answer them without touching the limiter or Supabase.
    if (!/(^|;\s*)sb-/.test(req.headers.get("cookie") ?? "")) return done(200, { ok: true, signedIn: false });
    const key = personKey(clientAddress(req.headers));
    const limit = key ? await deps.limiter.check(key) : null;
    if (!limit) return no(503, "RATE_LIMIT_SECRET missing");
    if (!limit.ok) return no(limit.reason === "person" ? 429 : 503, `limit_${limit.reason}`, { "Retry-After": String(limit.retryAfterS) });
    const user = await deps.user();
    if (!user) return done(200, { ok: true, signedIn: false });

    const saved = await deps.load(user.id);
    const joined = mergeProgress(saved, cleaned(body.progress, (deps.now ?? Date.now)()));
    if (joined && JSON.stringify(joined) !== JSON.stringify(saved)) await deps.save(user.id, joined);
    return done(200, { ok: true, signedIn: true, progress: joined });
  } catch (e) {
    return no(500, e instanceof Error ? e.name : typeof e);
  }
}
