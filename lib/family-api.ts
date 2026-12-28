// The logic behind POST /api/family (plan step 4.7). app/api/family/route.ts is a thin wrapper,
// so this is tested without a server (npm run check:family).
//
//   { op: "look", token }           -> { ok, from, name }   who an invitation is from. Works signed out.
//   { op: "start", name }           the payer opens their family
//   { op: "invite", name }          -> { ok, token }        payer only. The token is shown once and never kept.
//   { op: "cancel", id }            payer only
//   { op: "join", token, name }     accept an invitation, always for yourself
//   { op: "remove", id }            payer only
//   { op: "leave" }                 anyone but the payer
//   { op: "close" }                 payer only: deletes the family
//   { op: "me", name } or { op: "me", sharing }             your own name, or your curtains
//   { op: "word", knows }           your own "I know our safe word" tick
//   { op: "new_word" }              clears everyone's tick
//
// Security notes (for review):
// - The database decides who may do what (supabase/migrations/20261228150000_family_hub.sql). It is asked as the
//   signed-in person, with the publishable key. No family id or user id is ever taken from the request, so there is
//   none to swap. The secret key isn't used.
// - Nobody can be added: a person joins with their own account, from an invitation, by pressing a button.
// - Same-origin and JSON only, so another website can't make someone join, leave or remove people (CSRF).
// - Unknown fields are refused. That includes anything called "word": there's no way to send us the safe word.
// - Rate-limited per connection, failing closed. An invitation is 128 random bits, so guessing is hopeless anyway.
// - Logs: op, status and error codes only. No names, tokens or ids.
import { createHash, randomBytes } from "node:crypto";
import { readCapped, sameOrigin, TooLarge } from "./check-api";
import { cleanName, TOKEN_RE } from "./family";
import { UUID_RE } from "./feedback-api";
import { clientAddress, personKey, type Limiter } from "./ratelimit";
import type { User } from "./supabase-auth";

export const FAMILY_PER_ADDRESS_PER_HOUR = 120;
const MAX_BODY_BYTES = 4 * 1024;

/** Calls one database function. Throws an Error whose name is the database's error code. */
export type Rpc = (fn: string, args?: Record<string, unknown>) => Promise<unknown>;

export type FamilyDeps = {
  limiter: Limiter;
  user: () => Promise<User | null>;
  rpc: Rpc;
  log?: (line: Record<string, unknown>) => void;
};

export type FamilyErrorCode = "bad_origin" | "bad_request" | "bad_name" | "signed_out" | "rate_limited" | "busy" | "no_plan" | "in_family" | "gone" | "not_yours" | "full" | "payer" | "error";

const ERRORS: Record<FamilyErrorCode, { status: number; message: string }> = {
  bad_origin: { status: 403, message: "Please use the Hookline website for this." },
  bad_request: { status: 400, message: "Something didn't look right. Please try again." },
  bad_name: { status: 400, message: "Please type a first name, using letters only. It can be up to 30 letters." },
  signed_out: { status: 401, message: "You've been signed out. Please sign in again." },
  rate_limited: { status: 429, message: "That's a lot of changes in one hour. Please try again later." },
  busy: { status: 503, message: "Hookline is very busy right now. Please try again in a few minutes." },
  no_plan: { status: 403, message: "This needs a Family plan that's still running." },
  in_family: { status: 409, message: "You're already in a family. Leave that one first, then open the invitation again." },
  gone: { status: 404, message: "That isn't there any more. Go back to your family and try again." },
  not_yours: { status: 403, message: "Only the person who pays for the plan can do this." },
  full: { status: 409, message: "All 6 places are taken. Cancel an invitation or remove someone to make room." },
  payer: { status: 409, message: "You pay for this plan, so you can't leave it. You can close the family instead." },
  error: { status: 500, message: "Something went wrong on our side. Please try again." },
};
/** Joining and looking have their own way of being gone. */
const INVITE_GONE = "This invitation has been used, cancelled or has run out. Ask for a new one.";

export type FamilyApiResponse = { ok: true; token?: string; from?: string; name?: string } | { ok: false; error: FamilyErrorCode; message: string };

type Call = { op: string; signedIn: boolean; fn: string; args?: Record<string, unknown>; token?: string };

const hashOf = (token: string) => createHash("sha256").update(token).digest("hex");

/** Exactly the fields each op needs, or an error. */
function parse(body: unknown): Call | FamilyErrorCode {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "bad_request";
  const { op, ...b } = body as Record<string, unknown>;
  const has = (...keys: string[]) => Object.keys(b).sort().join() === keys.sort().join();
  const name = "name" in b ? cleanName(b.name) : null;
  const token = typeof b.token === "string" && TOKEN_RE.test(b.token) ? hashOf(b.token) : null;
  const id = typeof b.id === "string" && UUID_RE.test(b.id) ? b.id : null;
  const call = (fn: string, args?: Record<string, unknown>, more: Partial<Call> = {}): Call => ({ op: op as string, signedIn: true, fn, args, ...more });

  switch (op) {
    case "look":
      return has("token") && token ? call("look_at_invite", { p_hash: token }, { signedIn: false }) : "bad_request";
    case "start":
      return !has("name") ? "bad_request" : name ? call("start_family", { p_name: name }) : "bad_name";
    case "invite": {
      if (!has("name")) return "bad_request";
      if (!name) return "bad_name";
      const fresh = randomBytes(16).toString("base64url");
      return call("invite_person", { p_name: name, p_hash: hashOf(fresh) }, { token: fresh });
    }
    case "join":
      if (!has("name", "token") || !token) return "bad_request";
      return name ? call("join_family", { p_hash: token, p_name: name }) : "bad_name";
    case "cancel":
    case "remove":
      return has("id") && id ? call(op === "cancel" ? "cancel_invite" : "remove_person", { p_id: id }) : "bad_request";
    case "me":
      if (has("sharing") && typeof b.sharing === "boolean") return call("change_me", { p_sharing: b.sharing });
      return !has("name") ? "bad_request" : name ? call("change_me", { p_name: name }) : "bad_name";
    case "word":
      return has("knows") && typeof b.knows === "boolean" ? call("change_me", { p_knows_word: b.knows }) : "bad_request";
    case "leave":
    case "close":
    case "new_word":
      return has() ? call({ leave: "leave_family", close: "close_family", new_word: "new_safe_word" }[op]) : "bad_request";
    default:
      return "bad_request";
  }
}

export async function handleFamily(req: Request, deps: FamilyDeps): Promise<Response> {
  const log = deps.log ?? ((line) => console.info(JSON.stringify(line)));
  let op: string | undefined;
  const send = (status: number, body: FamilyApiResponse, why?: string, headers: Record<string, string> = {}) => {
    log({ evt: "family", ...(op && { op }), status, ...(why && { why }) });
    return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers } });
  };
  const no = (error: FamilyErrorCode, why: string = error, headers?: Record<string, string>) => {
    const message = error === "gone" && (op === "look" || op === "join") ? INVITE_GONE : ERRORS[error].message;
    return send(ERRORS[error].status, { ok: false, error, message }, why, headers);
  };

  try {
    if (!sameOrigin(req)) return no("bad_origin");
    if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return no("bad_request");
    let body: unknown;
    try {
      body = JSON.parse(new TextDecoder().decode(await readCapped(req, MAX_BODY_BYTES)));
    } catch (e) {
      if (e instanceof TooLarge || e instanceof SyntaxError) return no("bad_request");
      throw e;
    }
    const call = parse(body);
    if (typeof call === "string") return no(call);
    op = call.op;

    const key = personKey(clientAddress(req.headers));
    if (!key) return no("busy", "RATE_LIMIT_SECRET missing");
    const limit = await deps.limiter.check(key);
    if (!limit.ok) return no(limit.reason === "person" ? "rate_limited" : "busy", `limit_${limit.reason}`, { "Retry-After": String(limit.retryAfterS) });
    if (call.signedIn && !(await deps.user())) return no("signed_out");

    const got = await deps.rpc(call.fn, call.args);
    if (op === "look") {
      const invite = got as { from?: unknown; name?: unknown } | null;
      if (typeof invite?.from !== "string" || typeof invite.name !== "string") return no("gone");
      return send(200, { ok: true, from: invite.from, name: invite.name });
    }
    if (got === "ok") return send(200, { ok: true, ...(call.token && { token: call.token }) });
    return typeof got === "string" && Object.hasOwn(ERRORS, got) ? no(got as FamilyErrorCode) : no("error", "unexpected_answer");
  } catch (e) {
    const code = e instanceof Error ? e.name : typeof e;
    return code === "db_23514" ? no("bad_name") : no("error", code); // 23514: the database's own rule for names
  }
}
