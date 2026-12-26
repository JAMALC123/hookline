// Tests for logins (plan step 4.1): order of checks, limits, what Supabase's errors become, log privacy.
// No network and no database: Supabase and the limiters are fakes. Run: npm run check:auth
import { AuthPKCECodeVerifierMissingError } from "@supabase/supabase-js";
import { cleanEmail, confirmUrl, handleConfirm, handleSignIn, handleSignOut, parseProof, type AuthError, type LinkProof } from "../lib/auth-api";
import { memoryLimiter, type Limiter } from "../lib/ratelimit";
import { authClient, userFrom } from "../lib/supabase-auth";

let failed = 0;
let passed = 0;
function ok(cond: unknown, name: string, detail?: string) {
  if (cond) passed++;
  else {
    failed++;
    console.log(`FAIL  ${name}${detail ? `\n        ${detail}` : ""}`);
  }
}

const EMAIL = "canary.jane@example.com";
const TOKEN = "pkce_CANARY0123456789abcdef0123456789abcdef";
const allow: Limiter = { check: async () => ({ ok: true, remaining: 9 }) };
const down: Limiter = { check: async () => ({ ok: false, reason: "unavailable", retryAfterS: 60 }) };

const post = (body: unknown, headers: Record<string, string> = {}, raw = false) =>
  new Request("https://hookline.test/api/sign-in", {
    method: "POST",
    body: raw ? (body as string) : JSON.stringify(body),
    headers: { host: "hookline.test", origin: "https://hookline.test", "content-type": "application/json", ...headers },
  });

async function signIn(req: Request, over: { address?: Limiter; email?: Limiter; error?: AuthError; none?: boolean; throws?: boolean } = {}) {
  const sent: string[][] = [];
  const logs: string[] = [];
  const res = await handleSignIn(req, {
    connectionLimiter: over.address ?? allow,
    emailLimiter: over.email ?? allow,
    send: over.none
      ? null
      : async (...a) => {
          sent.push(a);
          if (over.throws) throw new Error(`failed for ${EMAIL}`);
          return over.error ?? null;
        },
    log: (l) => logs.push(JSON.stringify(l)),
  });
  return { res, body: await res.json(), sent, logs: logs.join("\n") };
}

async function confirm(req: Request, error: AuthError = null, limiter = allow) {
  const seen: LinkProof[] = [];
  const logs: string[] = [];
  const res = await handleConfirm(req, { limiter, confirm: async (p) => (seen.push(p), error), log: (l) => logs.push(JSON.stringify(l)) });
  return { res, body: await res.json(), seen, logs: logs.join("\n") };
}

async function main() {
  // ---------- Throwaway services and one inbox with many spellings ----------
  {
    const seen: string[] = [];
    const spy: Limiter = { check: async (k) => (seen.push(k), { ok: true, remaining: 9 }) };
    const r = await signIn(post({ email: "canary@mailinator.com" }), { address: spy, email: spy });
    ok(r.res.status === 400 && r.body.error === "throwaway" && !r.sent.length && !seen.length && !r.logs.includes("mailinator"), "throwaway address: refused, nothing sent, not logged");
    const a = await signIn(post({ email: "j.ane+1@gmail.com" }), { email: spy });
    await signIn(post({ email: "jane@googlemail.com" }), { email: spy });
    ok(seen.length === 2 && seen[0] === seen[1], "email limit: one Gmail inbox is one inbox, however it's spelled");
    ok(a.sent[0][0] === "j.ane+1@gmail.com", "the email still goes to the address as typed");
  }

  {
    const day = memoryLimiter(10, 100, undefined, "1 d");
    const got = [];
    for (let i = 0; i < 11; i++) got.push(await signIn(post({ email: `canary${i}@example.com` }, { "x-real-ip": "203.0.113.9" }), { address: day }));
    ok(got[9].res.status === 200 && got[10].body.error === "connection_limit" && !got[10].sent.length, "connection limit: the 11th new address in a day from one connection is refused");
    ok((await signIn(post({ email: EMAIL }, { "x-real-ip": "203.0.113.10" }), { address: day })).res.status === 200, "connection limit: another connection isn't affected");
    let t = 0;
    const clock = memoryLimiter(1, 100, () => t, "1 d");
    await clock.check("k");
    t = 23 * 3_600_000;
    const early = await clock.check("k");
    t = 24 * 3_600_000;
    ok(!early.ok && (await clock.check("k")).ok, "connection limit: lasts a day, not an hour");
  }

  // ---------- Email addresses ----------
  ok(cleanEmail("  Jane.Smith+hl@Example.CO.UK ") === "jane.smith+hl@example.co.uk", "email: trimmed and lower-cased");
  for (const bad of ["", "jane", "jane@", "@x.com", "jane@x", "a b@x.com", "a@x.com,b@x.com", "a@x.com\nbcc:b@x.com", "<a@x.com>", `${"a".repeat(250)}@x.com`, 5, null, ["a@x.com"]]) {
    ok(cleanEmail(bad) === null, `email refused: ${JSON.stringify(bad)?.slice(0, 40)}`);
  }

  // ---------- Asking for a link ----------
  {
    const r = await signIn(post({ email: EMAIL }));
    ok(r.res.status === 200 && r.body.ok === true, "sign-in: sends");
    ok(r.sent[0]?.[0] === EMAIL && r.sent[0]?.[1] === "https://hookline.test/auth/confirm", "sign-in: link comes back to our confirm page", JSON.stringify(r.sent));
    ok(r.res.headers.get("cache-control") === "no-store", "sign-in: never cached");
    ok(!r.logs.includes("canary"), "sign-in: email not logged", r.logs);
  }
  for (const [name, req, status] of [
    ["another website", post({ email: EMAIL }, { origin: "https://evil.test" }), 403],
    ["origin null", post({ email: EMAIL }, { origin: "null" }), 403],
    ["a plain form", post(`email=${EMAIL}`, { "content-type": "application/x-www-form-urlencoded" }, true), 400],
    ["broken JSON", post("{", {}, true), 400],
    ["extra fields", post({ email: EMAIL, redirect: "https://evil.test" }), 400],
    ["a huge body", post({ email: "a".repeat(10_000) }), 400],
    ["not an email", post({ email: "jane" }), 400],
  ] as const) {
    const r = await signIn(req);
    ok(r.res.status === status && r.sent.length === 0, `sign-in refused: ${name}`, `${r.res.status}, sent ${r.sent.length}`);
  }
  {
    const byEmail = memoryLimiter(5, 90);
    let last;
    for (let i = 0; i < 6; i++) last = await signIn(post({ email: i % 2 ? EMAIL : EMAIL.toUpperCase() }, { "x-real-ip": `203.0.113.${i}` }), { address: memoryLimiter(10, 100), email: byEmail });
    ok(last!.res.status === 429 && last!.sent.length === 0, "limit: 6th email to one inbox refused, from any address or in any case");
    ok(Number(last!.res.headers.get("retry-after")) > 0, "limit: says when to retry");
    ok((await signIn(post({ email: "other@example.com" }), { email: byEmail })).res.status === 200, "limit: other inboxes unaffected");
  }
  for (const over of [{ address: down }, { email: down }]) {
    const r = await signIn(post({ email: EMAIL }), over);
    ok(r.res.status === 503 && r.sent.length === 0, "limit: fails closed when the limiter is down");
  }
  ok((await signIn(post({ email: EMAIL }), { none: true })).res.status === 503, "sign-in: no Supabase settings gives a friendly 'busy'");
  for (const [error, code] of [
    [{ code: "email_address_not_authorized", status: 400 }, "not_open"],
    [{ code: "over_email_send_rate_limit", status: 429 }, "too_soon"],
    [{ code: "email_address_invalid", status: 400 }, "bad_email"],
    [{ code: "unexpected_failure", status: 500 }, "error"],
  ] as const) {
    const r = await signIn(post({ email: EMAIL }), { error });
    ok(r.body.error === code && r.logs.includes(error.code), `sign-in: ${error.code} becomes ${code}`, JSON.stringify(r.body));
  }
  {
    const r = await signIn(post({ email: EMAIL }), { throws: true });
    ok(r.res.status === 500 && !r.logs.includes("canary") && !JSON.stringify(r.body).includes("canary"), "sign-in: a crash leaks nothing", r.logs);
  }
  ok(confirmUrl(post({}, { host: "localhost:3000" })) === "http://localhost:3000/auth/confirm", "confirm address: http on localhost only");
  ok(confirmUrl(post({}, { host: "localhost.evil.test" })) === "https://localhost.evil.test/auth/confirm", "confirm address: look-alike isn't local");

  // ---------- Using a link ----------
  {
    const r = await confirm(post({ token_hash: TOKEN }));
    ok(r.res.status === 200 && JSON.stringify(r.seen) === JSON.stringify([{ tokenHash: TOKEN }]), "confirm: token accepted");
    ok(!r.logs.includes("CANARY"), "confirm: token not logged", r.logs);
  }
  ok(JSON.stringify(parseProof({ code: TOKEN })) === JSON.stringify({ code: TOKEN }), "confirm: code accepted");
  for (const bad of [{}, { token_hash: "" }, { token_hash: "short" }, { token_hash: `${TOKEN}/../x` }, { token_hash: "a".repeat(201) }, { token_hash: TOKEN, code: TOKEN }, { token_hash: TOKEN, type: "recovery" }, { token_hash: [TOKEN] }, { code: TOKEN, flow: "x" }, { code: null }]) {
    const r = await confirm(post(bad));
    ok(r.res.status === 400 && r.seen.length === 0, `confirm refused: ${JSON.stringify(bad).slice(0, 50)}`);
  }
  ok((await confirm(post({ token_hash: TOKEN }, { origin: "https://evil.test" }))).res.status === 403, "confirm: refused from another website");
  ok((await confirm(post({ token_hash: TOKEN }), null, down)).res.status === 503, "confirm: fails closed when the limiter is down");
  ok((await confirm(post({ token_hash: TOKEN }), { code: "otp_expired", status: 403 })).body.error === "link_dead", "confirm: used or old link");
  ok((await confirm(post({ code: TOKEN }), new AuthPKCECodeVerifierMissingError())).body.error === "other_browser", "confirm: standard email opened in another browser");
  ok((await confirm(post({ token_hash: TOKEN }), { name: "AuthRetryableFetchError", status: 0 })).body.error === "error", "confirm: Supabase unreachable can be tried again");

  // ---------- Signing out ----------
  for (const [name, limiter, fails] of [["normal", allow, false], ["limiter down", down, false], ["Supabase down", allow, true]] as const) {
    let ended = 0;
    let cleared = 0;
    const res = await handleSignOut(post({}), {
      limiter,
      endSession: async () => {
        ended++;
        if (fails) throw new Error("down");
      },
      clearCookies: async () => void cleared++,
      log: () => {},
    });
    ok(res.status === 200 && cleared === 1 && ended === (limiter === allow ? 1 : 0), `sign-out, ${name}: cookies always go`);
  }
  {
    let cleared = 0;
    const res = await handleSignOut(post({}, { origin: "https://evil.test" }), { limiter: allow, endSession: async () => {}, clearCookies: async () => void cleared++, log: () => {} });
    ok(res.status === 403 && cleared === 0, "sign-out: another website can't sign you out");
  }

  // ---------- The session ----------
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.test";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
  // A pretend Supabase with a real ES256 signing key: it publishes the public half and refuses unknown tokens.
  const realFetch = globalThis.fetch;
  const keys = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", keys.publicKey)), kid: "k1", alg: "ES256", key_ops: ["verify"] };
  globalThis.fetch = async (input) => (String(input).includes("/.well-known/jwks.json") ? Response.json({ keys: [jwk] }) : Response.json({ code: "bad_jwt", message: "bad" }, { status: 403 }));
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const claims = { sub: "11111111-1111-4111-8111-111111111111", email: EMAIL, exp: Math.floor(Date.now() / 1000) + 3600, aud: "authenticated", role: "authenticated" };
  const withToken = (value: string) => userFrom(authClient({ getAll: () => [{ name: "sb-abc-auth-token", value }], setAll: () => {} }));
  const cookie = (token: string) => `base64-${b64({ access_token: token, refresh_token: "x", expires_at: claims.exp, expires_in: 3600, token_type: "bearer", user: { id: claims.sub, email: EMAIL } })}`;
  const sign = async (text: string) => Buffer.from(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, keys.privateKey, new TextEncoder().encode(text))).toString("base64url");
  const head = b64({ alg: "ES256", typ: "JWT", kid: "k1" });
  const signature = await sign(`${head}.${b64(claims)}`);
  ok((await withToken(cookie(`${head}.${b64(claims)}.${signature}`)))?.id === claims.sub, "session: a genuine token is signed in");
  for (const [name, value] of [
    ["a junk cookie", "hello"],
    ["someone else's id with a real signature", cookie(`${head}.${b64({ ...claims, sub: "22222222-2222-4222-8222-222222222222" })}.${signature}`)],
    ["alg none", cookie(`${b64({ alg: "none", typ: "JWT", kid: "k1" })}.${b64(claims)}.`)],
    ["an unknown key", cookie(`${b64({ alg: "ES256", typ: "JWT", kid: "k2" })}.${b64(claims)}.${signature}`)],
  ] as const) {
    ok((await withToken(value)) === null, `session: ${name} is signed out`);
  }
  globalThis.fetch = realFetch;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  ok((await userFrom(authClient({ getAll: () => [] }))) === null, "session: no settings means signed out, not a crash");

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
void main();
