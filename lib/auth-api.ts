// The logic behind the login routes (plan step 4.1). The files in app/api are thin wrappers,
// so this can be tested without a server (npm run check:auth).
//
//   POST /api/sign-in          { email }              -> Supabase emails a one-time link
//   POST /api/sign-in/confirm  { token_hash }         -> the link is used up, session cookies are set
//                              { code }               -> same, for Supabase's standard email (see docs/logins.md)
//   POST /api/sign-out                                -> session ended, cookies removed
//
// Security notes (for review):
// - Opening the emailed link does nothing by itself. Some email apps open every link to scan it, which would
//   use up a one-time link before the person taps it. Only the button on /auth/confirm (a POST) uses it.
// - Everyone gets the same answer whether or not they have an account, so this can't be used to look people up.
// - Three limits on sending: per network address (10 a day, so one connection can't keep making accounts; we
//   can't count new accounts only, because Supabase doesn't say which emails are new), per inbox, however it is spelled (so nobody can flood a stranger's inbox
//   through us), and a daily total, which protects our email allowance. All fail closed.
// - Throwaway email services are refused, so free checks can't be had by the hundred (lib/same-inbox.ts).
// - Someone could send their own link to a victim, to get them using the attacker's account. The button, and the
//   account page saying which email is signed in, make that visible. It can't be ruled out with links that work
//   on a different device from the one that asked.
// - Logs: one JSON line per request with outcome and Supabase's error code. No email, token, or IP.
import { readCapped, sameOrigin, TooLarge } from "./check-api";
import { inboxOf, isThrowaway } from "./same-inbox";
import { clientAddress, personKey, type Limiter } from "./ratelimit";

export const SIGN_IN_PER_CONNECTION_PER_DAY = 10; // Env SIGN_IN_PER_CONNECTION_PER_DAY overrides.
export const SIGN_IN_PER_EMAIL_PER_HOUR = 5;
export const SIGN_IN_DAILY_CAP = 90; // emails a day, whole service. Env SIGN_IN_DAILY_CAP overrides.
export const CONFIRM_PER_ADDRESS_PER_HOUR = 30;
export const MAX_EMAIL_CHARS = 254;
const MAX_BODY_BYTES = 4 * 1024;

export type AuthErrorCode =
  | "bad_origin"
  | "bad_request"
  | "bad_email"
  | "throwaway"
  | "not_open"
  | "too_soon"
  | "rate_limited"
  | "connection_limit"
  | "busy"
  | "link_dead"
  | "other_browser"
  | "error";

const ERRORS: Record<AuthErrorCode, { status: number; message: string }> = {
  bad_origin: { status: 403, message: "Please use the Hookline website to sign in." },
  bad_request: { status: 400, message: "Something didn't look right. Please try again." },
  bad_email: { status: 400, message: "That doesn't look like an email address. Please check it and try again." },
  throwaway: { status: 400, message: "Please use your everyday email address. We can't send links to temporary ones." },
  not_open: { status: 403, message: "We can't send sign-in emails to that address yet. Accounts are still being tested." },
  too_soon: { status: 429, message: "We can't send another email just yet. If you've already asked for one, look in your inbox and your junk folder. Otherwise, try again in a few minutes." },
  rate_limited: { status: 429, message: "That's a lot of tries in one hour. Please try again later." },
  connection_limit: { status: 429, message: "A lot of sign-in links have been sent to this internet connection today. Please try again tomorrow, or switch to another connection, such as mobile data." },
  busy: { status: 503, message: "Hookline is very busy right now. Please try again in a few minutes." },
  link_dead: { status: 410, message: "This link has already been used or has run out. Ask for a new one." },
  other_browser: { status: 409, message: "Please open the link in the same browser you asked for it from, or ask for a new one here." },
  error: { status: 500, message: "Something went wrong on our side. Please try again." },
};

const HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export type AuthApiResponse = { ok: true } | { ok: false; error: AuthErrorCode; message: string };

/** What Supabase answers: nothing on success, or its error code and status. */
export type AuthError = { code?: string; status?: number; name?: string } | null;
export type LinkProof = { tokenHash: string } | { code: string };

type Log = (line: Record<string, unknown>) => void;
const defaultLog: Log = (line) => console.info(JSON.stringify(line));

export type SignInDeps = {
  connectionLimiter: Limiter;
  emailLimiter: Limiter;
  /** Null when the Supabase env vars are missing. */
  send: ((email: string, redirectTo: string) => Promise<AuthError>) | null;
  log?: Log;
};
export type ConfirmDeps = { limiter: Limiter; confirm: ((proof: LinkProof) => Promise<AuthError>) | null; log?: Log };
export type SignOutDeps = { limiter: Limiter; endSession: () => Promise<void>; clearCookies: () => Promise<void>; log?: Log };

// ---------- Shared steps ----------

type Outcome = { error?: AuthErrorCode; why?: string; retryAfterS?: number };

/** Run one route: log the outcome, and turn it into a fixed, friendly answer. */
async function answer(evt: string, log: Log, work: () => Promise<Outcome>): Promise<Response> {
  const startedAt = Date.now();
  let out: Outcome;
  try {
    out = await work();
  } catch (e) {
    // Class name only: an error message could contain the email address.
    out = { error: "error", why: e instanceof Error ? e.constructor.name : typeof e };
  }
  const status = out.error ? ERRORS[out.error].status : 200;
  log({ evt, status, ms: Date.now() - startedAt, ...(out.error && { error: out.error }), ...(out.why && { why: out.why }) });
  const body: AuthApiResponse = out.error ? { ok: false, error: out.error, message: ERRORS[out.error].message } : { ok: true };
  return Response.json(body, { status, headers: { ...HEADERS, ...(out.retryAfterS && { "Retry-After": String(out.retryAfterS) }) } });
}

/** A small JSON object, or null for anything else. */
async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return null;
  try {
    const body: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await readCapped(req, MAX_BODY_BYTES)));
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch (e) {
    if (e instanceof TooLarge || e instanceof SyntaxError || e instanceof TypeError) return null;
    throw e;
  }
}

async function overLimit(limiter: Limiter, who: string): Promise<Outcome | null> {
  const key = personKey(who);
  if (!key) return { error: "busy", why: "RATE_LIMIT_SECRET missing" };
  const res = await limiter.check(key);
  if (res.ok) return null;
  return { error: res.reason === "person" ? "rate_limited" : "busy", why: `limit_${res.reason}`, retryAfterS: res.retryAfterS };
}

const whyOf = (e: NonNullable<AuthError>) => String(e.code ?? e.name ?? e.status ?? "unknown").slice(0, 60);

// ---------- Ask for a link ----------

/** Trimmed and lower-cased, or null. Deliberately loose: the real test is whether the email arrives. */
export function cleanEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  return email.length <= MAX_EMAIL_CHARS && /^[^\s@<>()",;:\\[\]]+@[^\s@<>()",;:\\[\]]+\.[^\s@.<>()",;:\\[\]]+$/.test(email) ? email : null;
}

/**
 * Where the link should come back to: this site. Supabase only accepts addresses on its own allow list
 * (URL Configuration), so a forged Host header can't send anyone's link elsewhere.
 */
export function confirmUrl(req: Request): string {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return `${local ? "http" : "https"}://${host}/auth/confirm`;
}

function sendError(e: NonNullable<AuthError>): AuthErrorCode {
  if (e.code === "email_address_not_authorized") return "not_open";
  if (e.code === "email_address_invalid" || e.code === "validation_failed") return "bad_email";
  if (e.status === 429) return "too_soon";
  return "error";
}

export function handleSignIn(req: Request, deps: SignInDeps): Promise<Response> {
  return answer("sign_in", deps.log ?? defaultLog, async () => {
    if (!sameOrigin(req)) return { error: "bad_origin" };
    const body = await readJson(req);
    if (!body || Object.keys(body).some((k) => k !== "email")) return { error: "bad_request" };
    const email = cleanEmail(body.email);
    if (!email) return { error: "bad_email" };
    if (isThrowaway(email)) return { error: "throwaway" };
    if (!deps.send) return { error: "busy", why: "supabase_not_configured" };

    // The address first, so one computer can't use up other people's allowance or the daily total.
    const connection = await overLimit(deps.connectionLimiter, clientAddress(req.headers));
    if (connection) return connection.error === "rate_limited" ? { ...connection, error: "connection_limit" } : connection;
    const over = await overLimit(deps.emailLimiter, `email:${inboxOf(email)}`);
    if (over) return over;

    const e = await deps.send(email, confirmUrl(req));
    return e ? { error: sendError(e), why: whyOf(e) } : {};
  });
}

// ---------- Use a link ----------

const TOKEN_RE = /^[A-Za-z0-9_-]{16,200}$/;

/** Exactly one of token_hash or code, in the shape Supabase makes them. Anything else is refused. */
export function parseProof(body: Record<string, unknown> | null): LinkProof | null {
  if (!body) return null;
  const { token_hash, code, ...extra } = body;
  if (Object.keys(extra).length || (token_hash === undefined) === (code === undefined)) return null;
  const value = token_hash ?? code;
  if (typeof value !== "string" || !TOKEN_RE.test(value)) return null;
  return code === undefined ? { tokenHash: value } : { code: value };
}

function confirmError(e: NonNullable<AuthError>): AuthErrorCode {
  if (e.name === "AuthPKCECodeVerifierMissingError" || e.code === "bad_code_verifier") return "other_browser";
  if (e.status === 429) return "busy";
  // Supabase refused the link: used, too old, or never real. It doesn't say which, and nor do we.
  if (e.status && e.status >= 400 && e.status < 500) return "link_dead";
  return "error";
}

export function handleConfirm(req: Request, deps: ConfirmDeps): Promise<Response> {
  return answer("sign_in_confirm", deps.log ?? defaultLog, async () => {
    if (!sameOrigin(req)) return { error: "bad_origin" };
    const proof = parseProof(await readJson(req));
    if (!proof) return { error: "bad_request" };
    if (!deps.confirm) return { error: "busy", why: "supabase_not_configured" };
    const over = await overLimit(deps.limiter, clientAddress(req.headers));
    if (over) return over;
    const e = await deps.confirm(proof);
    return e ? { error: confirmError(e), why: whyOf(e) } : {};
  });
}

// ---------- Sign out ----------

/** Signing out must always work on this device: the cookies go even if Supabase or the limiter is down. */
export function handleSignOut(req: Request, deps: SignOutDeps): Promise<Response> {
  return answer("sign_out", deps.log ?? defaultLog, async () => {
    if (!sameOrigin(req)) return { error: "bad_origin" };
    let why: string | undefined;
    try {
      const over = await overLimit(deps.limiter, clientAddress(req.headers));
      if (over) why = over.why;
      else await deps.endSession();
    } catch (e) {
      why = e instanceof Error ? e.constructor.name : typeof e;
    }
    await deps.clearCookies();
    return { why };
  });
}
