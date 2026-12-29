// Tests for the family hub (plan step 4.7): the API, the names, and the promises on the pages. No network, no database.
// The database's own locks are tested by supabase/tests/family_break_in.sql. Run: npm run check:family
import { readdirSync, readFileSync } from "node:fs";
import { cleanName, inviteLink, inviteMessage, lastText, listNames, nextStep, thisWeek, THEY_NEVER_SEE, TOKEN_RE, WEEKLY, wordText, type Family, type Person } from "../lib/family";
import { handleFamily, type FamilyDeps } from "../lib/family-api";
import { memoryLimiter, type Limiter } from "../lib/ratelimit";
import { allDrills } from "../lib/spot/scenario";

let failed = 0;
let passed = 0;
function ok(cond: unknown, name: string, detail?: string) {
  if (cond) passed++;
  else {
    failed++;
    console.log(`FAIL  ${name}${detail ? `\n        ${detail}` : ""}`);
  }
}

const ID = "11111111-1111-4111-8111-111111111111";
const TOKEN = "A".repeat(22);
const ME = { id: "user-me", email: "canary@example.com" };
const allow: Limiter = { check: async () => ({ ok: true, remaining: 9 }) };
const down: Limiter = { check: async () => ({ ok: false, reason: "unavailable", retryAfterS: 60 }) };
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://hookline.test/api/family", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { host: "hookline.test", origin: "https://hookline.test", "content-type": "application/json", ...headers },
  });

async function call(req: Request, over: { user?: typeof ME | null; answer?: unknown; fails?: string; limiter?: Limiter } = {}) {
  const calls: { fn: string; args?: Record<string, unknown> }[] = [];
  const logs: string[] = [];
  const deps: FamilyDeps = {
    limiter: over.limiter ?? allow,
    user: async () => (over.user === undefined ? ME : over.user),
    rpc: async (fn, args) => {
      calls.push({ fn, args });
      if (over.fails) throw Object.assign(new Error("row has canary@example.com"), { name: over.fails });
      return over.answer === undefined ? "ok" : over.answer;
    },
    log: (l) => logs.push(JSON.stringify(l)),
  };
  const res = await handleFamily(req, deps);
  return { status: res.status, body: (await res.json()) as Record<string, unknown>, calls, logs: logs.join("\n") };
}

async function main() {
  // ---------- What each op asks the database ----------
  for (const [body, fn, args] of [
    [{ op: "start", name: " Ann " }, "start_family", { p_name: "Ann" }],
    [{ op: "cancel", id: ID }, "cancel_invite", { p_id: ID }],
    [{ op: "remove", id: ID }, "remove_person", { p_id: ID }],
    [{ op: "leave" }, "leave_family", undefined],
    [{ op: "close" }, "close_family", undefined],
    [{ op: "me", name: "Annie" }, "change_me", { p_name: "Annie" }],
    [{ op: "me", sharing: false }, "change_me", { p_sharing: false }],
    [{ op: "word", knows: true }, "change_me", { p_knows_word: true }],
    [{ op: "new_word" }, "new_safe_word", undefined],
  ] as const) {
    const r = await call(post(body));
    ok(r.status === 200 && r.calls.length === 1 && r.calls[0].fn === fn && JSON.stringify(r.calls[0].args) === JSON.stringify(args), `op ${JSON.stringify(body)}`, JSON.stringify(r));
    const out = await call(post(body), { user: null });
    ok(out.status === 401 && !out.calls.length, `signed out is refused: ${body.op}`);
  }

  // ---------- Invitations ----------
  {
    const a = await call(post({ op: "invite", name: "Mum" }));
    const b = await call(post({ op: "invite", name: "Mum" }));
    const token = String(a.body.token);
    const hash = String(a.calls[0].args?.p_hash);
    ok(TOKEN_RE.test(token) && token !== b.body.token, "invite: a new random token each time", token);
    ok(/^[0-9a-f]{64}$/.test(hash) && !JSON.stringify(a.calls).includes(token), "invite: the database gets a hash, never the token");
    ok(!a.logs.includes(token) && !a.logs.includes("Mum") && !a.logs.includes(hash), "invite: nothing about it is logged", a.logs);
    const joined = await call(post({ op: "join", token, name: "Mum" }));
    ok(joined.calls[0].args?.p_hash === hash, "join: the same token gives the same hash");
    ok(!(await call(post({ op: "invite", name: "Mum" }), { answer: "full" })).body.token, "invite: no token when it was refused");
    const link = inviteLink("https://hookline.test", token);
    ok(new URL(link).pathname === "/family/join" && !new URL(link).search && new URL(link).hash === `#${token}`, "invite: the token is after the #, which browsers don't send", link);
    ok(inviteMessage("Mum", "Ann", link).includes(link) && /ring me/i.test(inviteMessage("Mum", "Ann", link)), "invite: the message says to ring and check");
  }
  {
    const look = await call(post({ op: "look", token: TOKEN }), { user: null, answer: { from: "Ann", name: "Mum", extra: "x" } });
    ok(look.status === 200 && JSON.stringify(look.body) === JSON.stringify({ ok: true, from: "Ann", name: "Mum" }), "look: works signed out, and shows two names only");
    const gone = await call(post({ op: "look", token: TOKEN }), { user: null, answer: null });
    ok(gone.status === 404 && /used, cancelled or has run out/.test(String(gone.body.message)), "look: a dead invitation");
  }

  // ---------- Refused before the database ----------
  for (const [name, req, status] of [
    ["another website", post({ op: "leave" }, { origin: "https://evil.test" }), 403],
    ["a plain form", post("op=leave", { "content-type": "application/x-www-form-urlencoded" }), 400],
    ["broken JSON", post("{"), 400],
    ["null", post("null"), 400],
    ["a list", post([]), 400],
    ["unknown op", post({ op: "drop" }), 400],
    ["an op from the prototype", post({ op: "constructor" }), 400],
    ["someone else's user id", post({ op: "leave", user_id: ID }), 400],
    ["a family id", post({ op: "invite", name: "Mum", family_id: ID }), 400],
    ["the safe word itself", post({ op: "word", knows: true, word: "marmalade tractor" }), 400],
    ["a bad id", post({ op: "remove", id: "1 or 1=1" }), 400],
    ["a short token", post({ op: "join", token: "abc", name: "Mum" }), 400],
    ["knows as text", post({ op: "word", knows: "true" }), 400],
    ["two changes at once", post({ op: "me", name: "Ann", sharing: true }), 400],
    ["a link for a name", post({ op: "start", name: "evil.shop" }), 400],
    ["a huge body", post({ op: "start", name: "a".repeat(5000) }), 400],
  ] as const) {
    const r = await call(req);
    ok(r.status === status && !r.calls.length, `refused: ${name}`, String(r.status));
  }
  ok((await call(post({ op: "leave" }), { limiter: down })).status === 503, "fails closed when the limiter is down");
  {
    const limiter = memoryLimiter(2, 100);
    const got = [];
    for (let i = 0; i < 3; i++) got.push((await call(post({ op: "leave" }), { limiter })).status);
    ok(got.join() === "200,200,429", "limited per connection", got.join());
  }

  // ---------- What the database answers ----------
  for (const [answer, status] of [["no_plan", 403], ["in_family", 409], ["gone", 404], ["not_yours", 403], ["full", 409], ["payer", 409], ["constructor", 500], [null, 500], [{ ok: true }, 500]] as const) {
    const r = await call(post({ op: "leave" }), { answer });
    ok(r.status === status && r.body.ok === false, `answer ${JSON.stringify(answer)} is never shown as done`, String(r.status));
  }
  {
    const r = await call(post({ op: "leave" }), { fails: "db_42501" });
    ok(r.status === 500 && r.logs.includes("db_42501") && !(r.logs + JSON.stringify(r.body)).includes("canary"), "a database error: code only, nothing from the row");
    ok((await call(post({ op: "start", name: "Ann" }), { fails: "db_23514" })).body.error === "bad_name", "the database's own name rule");
  }

  // ---------- Names ----------
  for (const [raw, want] of [["  Mum ", "Mum"], ["Nan  &  Grandad", "Nan & Grandad"], ["Zoë", "Zoë"], ["O'Neill", "O'Neill"], ["Mary-Jane", "Mary-Jane"], ["St. John", "St. John"], ["মা", "মা"], ["李", "李"]]) ok(cleanName(raw) === want, `name kept: ${raw}`, String(cleanName(raw)));
  for (const bad of ["", " ", "evil.shop", "Ring 07700900123", "a@b.c", "<b>x</b>", "https://x", "a\u202eb", "a\u200bb", "x".repeat(31), "&", 5, null, {}]) ok(cleanName(bad) === null, `name refused: ${JSON.stringify(bad)}`);

  // ---------- Words ----------
  const person = (over: Partial<Person> = {}): Person => ({ id: ID, name: "Ann", payer: false, me: false, sharing: true, knows_word: false, beaten: 0, last: null, ...over });
  const now = new Date("2027-01-06T12:00:00Z");
  for (const [last, want] of [[null, "Ready for a first drill"], ["2027-01-06", "Practised today"], ["2027-01-07", "Practised today"], ["2027-01-05", "Practised yesterday"], ["2027-01-01", "Practised 5 days ago"], ["2026-12-20", "Last practised on 20 December"]] as const) ok(lastText(last, now) === want, `last: ${last}`, lastText(last, now));
  ok(lastText("2027-06-02", new Date("2027-06-01T23:30:00Z")) === "Practised today", "last: days are UK days, in summer too");
  ok(listNames(["A"]) === "A" && listNames(["A", "B", "C"]) === "A, B and C", "names in a list");
  ok(wordText([person({ knows_word: true }), person()]) === "1 of 2 know your safe word" && /both/.test(wordText([person({ knows_word: true }), person({ knows_word: true })])), "safe word count");
  const family = (people: Person[], over: Partial<Family> = {}): Family => ({ mine: true, active: true, people, invites: [], ...over });
  const me = person({ me: true });
  ok(nextStep(family([me])) === "invite" && nextStep(family([me], { invites: [{ id: ID, name: "Mum", until: "" }] })) === "drill" && nextStep(family([me], { active: false })) === "drill", "next: invite first, and only when they can");
  ok(nextStep(family([me, person()])) === "word" && nextStep(family([{ ...me, knows_word: true }, person()])) === "drill", "next: then the safe word, then drills");
  ok(JSON.stringify(WEEKLY.map((w) => w.drill).sort()) === JSON.stringify([...allDrills().keys()].sort()), "weekly: every drill once");
  ok(thisWeek(new Date("2027-01-03T23:59:00Z")) !== thisWeek(new Date("2027-01-04T00:01:00Z")) && thisWeek(new Date("2027-01-04T00:01:00Z")) === thisWeek(new Date("2027-01-10T23:00:00Z")), "weekly: changes on Monday");

  // ---------- The promises ----------
  const sql = readFileSync("supabase/migrations/20261228150000_family_hub.sql", "utf8").replace(/--.*$/gm, "");
  ok(!/public\.(checks|patterns|check_feedback|check_permission)\b/.test(sql), "the family SQL never touches checked messages");
  ok(!/create policy/i.test(sql), "no policies: the functions are the only way in");
  const fns = sql.split(/create or replace function /).slice(1);
  ok(fns.length === 12 && fns.every((f) => /security definer set search_path = ''/.test(f)), "every function pins its search path", String(fns.length));
  ok(fns.filter((f) => !f.startsWith("public.look_at_invite")).every((f) => f.includes("auth.uid()")), "every function but look_at_invite starts from who is asking");
  ok(THEY_NEVER_SEE[0] === "Any message you check", "the first promise is about messages");
  const files = ["", "/invite", "/join", "/safe-word", "/settings", "/card"].flatMap((d) => readdirSync(`app/family${d}`).filter((f) => /\.tsx?$/.test(f)).map((f) => `app/family${d}/${f}`));
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    ok(!/dangerouslySetInnerHTML|SUPABASE_SECRET_KEY|lib\/store/.test(src), `${f}: no raw HTML or secret key`);
    // "Safe word" is a name. Nothing here may promise that anyone or anything is safe.
    ok(!/\bsafe\b(?![- ]word| account)/i.test(src.replace(/safe-word|safe-account/g, "")), `${f}: never says "safe" alone`);
  }
  ok(!/<input|<textarea|NameField/.test(readFileSync("app/family/safe-word/steps.tsx", "utf8")), "the safe word pages have nowhere to type the word");

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
void main();
