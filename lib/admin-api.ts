// The logic behind POST /api/admin/test-set (plan step 4.5): keep a cleaned copy of a message, or remove one.
// app/api/admin/test-set/route.ts is a thin wrapper, so this is tested without a server (npm run check:admin).
//
//   { op: "add", check_id, text, label, scam_type } -> { ok: true }
//   { op: "remove", id }                  -> { ok: true }
//
// Security notes (for review):
// - The database decides who the admin is. Every request goes to it as the signed-in person (publishable key +
//   their session), and row-level security refuses everyone but the one row in `admins`. The check here is only
//   the first lock: without it, others would still get an error from the database.
// - Someone signed out and someone who isn't the admin get the same answer.
// - A copy is saved only if the person who made that check said yes. That is looked up here, not taken from the page.
//   The check's id is used for this and then dropped: it isn't saved with the copy.
// - The text is cleaned again here, so a phone number typed or left in the box isn't kept.
// - Logs: status and error codes only.
import { readCapped, sameOrigin, TooLarge } from "./check-api";
import { cleanMessage } from "./clean-message";
import { UUID_RE } from "./feedback-api";
import { clientAddress, personKey, type Limiter } from "./ratelimit";
import { SCAM_TYPES } from "./verdict";

export const ADMIN_PER_ADDRESS_PER_HOUR = 300;
const MAX_TEXT = 10_000;
const MAX_BODY_BYTES = 128 * 1024;

export type NewTestRow = { text: string; label: "scam" | "genuine"; scam_type: string };

export type AdminDeps = {
  limiter: Limiter;
  isAdmin: () => Promise<boolean>;
  /** Did the person who made this check let us keep a copy? */
  mayKeep: (checkId: string) => Promise<boolean>;
  /** Both give back null, or the database's error code. */
  add: (row: NewTestRow) => Promise<string | null>;
  remove: (id: string) => Promise<string | null>;
  log?: (line: Record<string, unknown>) => void;
};

type Parsed = { op: "add"; checkId: string; row: NewTestRow } | { op: "remove"; id: string };

function parse(body: unknown): Parsed | null {
  if (!body || typeof body !== "object") return null;
  const { op, ...b } = body as Record<string, unknown>;
  const keys = Object.keys(b).sort().join(",");
  if (op === "remove") return keys === "id" && typeof b.id === "string" && UUID_RE.test(b.id) ? { op, id: b.id } : null;
  if (op !== "add" || keys !== "check_id,label,scam_type,text") return null;
  if (typeof b.check_id !== "string" || !UUID_RE.test(b.check_id)) return null;
  if (typeof b.text !== "string" || b.text.length > MAX_TEXT) return null;
  const text = cleanMessage(b.text);
  if (!text || text.length > MAX_TEXT) return null;
  if (b.label !== "scam" && b.label !== "genuine") return null;
  if (typeof b.scam_type !== "string" || !SCAM_TYPES.includes(b.scam_type)) return null;
  if ((b.label === "genuine") !== (b.scam_type === "none")) return null;
  return { op, checkId: b.check_id, row: { text, label: b.label, scam_type: b.scam_type } };
}

export async function handleTestSet(req: Request, deps: AdminDeps): Promise<Response> {
  const log = deps.log ?? ((line) => console.info(JSON.stringify(line)));
  const done = (status: number, why?: string, headers: Record<string, string> = {}) => {
    log({ evt: "admin_test_set", status, ...(why && { why }) });
    return Response.json({ ok: status === 200 }, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers } });
  };

  try {
    if (!sameOrigin(req)) return done(403, "bad_origin");
    if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return done(400);
    const key = personKey(clientAddress(req.headers));
    if (!key) return done(503, "RATE_LIMIT_SECRET missing");
    const limit = await deps.limiter.check(key);
    if (!limit.ok) return done(limit.reason === "person" ? 429 : 503, `limit_${limit.reason}`, { "Retry-After": String(limit.retryAfterS) });
    // Before reading what they sent, so others learn nothing about what this accepts.
    if (!(await deps.isAdmin())) return done(404, "not_admin");

    let body: unknown;
    try {
      body = JSON.parse(new TextDecoder().decode(await readCapped(req, MAX_BODY_BYTES)));
    } catch (e) {
      if (e instanceof TooLarge || e instanceof SyntaxError) return done(400);
      throw e;
    }
    const p = parse(body);
    if (!p) return done(400);
    if (p.op === "add" && !(await deps.mayKeep(p.checkId))) return done(403, "no_permission");
    const code = p.op === "add" ? await deps.add(p.row) : await deps.remove(p.id);
    return code ? done(503, `db_${code}`) : done(200);
  } catch (e) {
    return done(500, e instanceof Error ? e.constructor.name : typeof e);
  }
}
