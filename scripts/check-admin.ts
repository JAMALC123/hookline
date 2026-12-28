// Tests for "Was this right?" and the admin page (plan steps 4.5 and 4.6). No network and no database.
// The database's own rules are checked with the SQL in docs/admin.md. Run: npm run check:admin
import { readdirSync, readFileSync } from "node:fs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { parse as parseCsv } from "csv-parse/sync";
import { isAdmin, mayKeep, mayKeepCheck, pageStart } from "../lib/admin";
import { handleTestSet, type NewTestRow } from "../lib/admin-api";
import { FEEDBACK_COPY, KEEP_COPY, KEEP_NOTE } from "../lib/check-ui";
import { cleanMessage, toCsv } from "../lib/clean-message";
import { handleFeedback } from "../lib/feedback-api";
import { memoryLimiter, type Limiter } from "../lib/ratelimit";
import { saveFeedback } from "../lib/store";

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
const allow: Limiter = { check: async () => ({ ok: true, remaining: 9 }) };
const down: Limiter = { check: async () => ({ ok: false, reason: "unavailable", retryAfterS: 60 }) };
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://hookline.test/api/x", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { host: "hookline.test", origin: "https://hookline.test", "content-type": "application/json", ...headers },
  });

async function vote(req: Request, code: string | null = null, limiter = allow) {
  const saved: [string, string, boolean][] = [];
  const logs: string[] = [];
  const res = await handleFeedback(req, { limiter, save: async (id, question, yes) => (saved.push([id, question, yes]), code), log: (l) => logs.push(JSON.stringify(l)) });
  return { status: res.status, saved, logs: logs.join("\n") };
}

async function admin(req: Request, over: { admin?: boolean; keep?: boolean; limiter?: Limiter; code?: string } = {}) {
  const added: NewTestRow[] = [];
  const asked: string[] = [];
  const removed: string[] = [];
  const logs: string[] = [];
  const res = await handleTestSet(req, {
    limiter: over.limiter ?? allow,
    isAdmin: async () => over.admin ?? true,
    mayKeep: async (id) => (asked.push(id), over.keep ?? true),
    add: async (row) => (added.push(row), over.code ?? null),
    remove: async (id) => (removed.push(id), over.code ?? null),
    log: (l) => logs.push(JSON.stringify(l)),
  });
  return { status: res.status, body: JSON.stringify(await res.json()), added, asked, removed, logs: logs.join("\n") };
}

async function main() {
  // ---------- Votes ----------
  for (const q of ["right", "keep"]) {
    for (const yes of [true, false]) {
      const r = await vote(post({ id: ID, [q]: yes }));
      ok(r.status === 200 && r.saved.join() === [ID, q, yes].join(), `answer: ${q} ${yes} saved`, r.saved.join());
      ok(!r.logs.includes(ID), "answer: the check's id isn't logged", r.logs);
    }
  }
  for (const [name, req, status] of [
    ["another website", post({ id: ID, right: true }, { origin: "https://evil.test" }), 403],
    ["a plain form", post("id=1", { "content-type": "application/x-www-form-urlencoded" }), 400],
    ["broken JSON", post("{"), 400],
    ["null", post("null"), 400],
    ["no id", post({ right: true }), 400],
    ["both questions at once", post({ id: ID, right: true, keep: true }), 400],
    ["neither question", post({ id: ID }), 400],
    ["another question", post({ id: ID, constructor: true }), 400],
    ["a made-up id", post({ id: "1 or 1=1", right: true }), 400],
    ["right as text", post({ id: ID, right: "true" }), 400],
    ["extra fields", post({ id: ID, right: true, comment: "hi" }), 400],
    ["a huge body", post({ id: ID, right: true, x: "a".repeat(5000) }), 400],
  ] as const) {
    const r = await vote(req);
    ok(r.status === status && !r.saved.length, `vote refused: ${name}`, String(r.status));
  }
  ok((await vote(post({ id: ID, right: true }), "23505")).status === 200, "vote: the same answer twice is fine");
  ok((await vote(post({ id: ID, right: true }), "23503")).status === 404, "vote: a check that has gone");
  ok((await vote(post({ id: ID, right: true }), "42501")).status === 503, "vote: never says thanks for a vote that wasn't saved");
  ok((await vote(post({ id: ID, right: true }), null, down)).status === 503, "vote: fails closed when the limiter is down");
  {
    const lim = memoryLimiter(2, 100);
    const got = [];
    for (let i = 0; i < 3; i++) got.push((await vote(post({ id: ID, right: true }), null, lim)).status);
    ok(got.join() === "200,200,429", "vote: limited per connection", got.join());
  }
  {
    const seen: unknown[] = [];
    const fake = (error: unknown) => ({ from: (t: string) => ({ insert: async (row: unknown) => (seen.push([t, row]), { error }) }) }) as unknown as SupabaseClient;
    ok((await saveFeedback(ID, "right", false, fake(null))) === null && JSON.stringify(seen) === JSON.stringify([["check_feedback", { check_id: ID, was_right: false }]]), "vote: writes the id and the answer, nothing else");
    ok((await saveFeedback(ID, "right", false, fake({ code: "23503", message: "Key (check_id)=secret" }))) === "23503", "vote: error code only");
    ok((await saveFeedback(ID, "keep", true, fake(null))) === null && JSON.stringify(seen.at(-1)) === JSON.stringify(["check_permission", { check_id: ID, may_keep: true }]), "permission: writes the id and the answer, nothing else");
    ok((await saveFeedback(ID, "right", false, null)) === "not_configured", "vote: no settings");
  }
  ok(!/\bsafe\b/i.test([...Object.values(FEEDBACK_COPY), ...Object.values(KEEP_COPY), KEEP_NOTE].join(" ")), 'copy never says "safe"');
  ok(/don't act/.test(FEEDBACK_COPY.wrong), '"No" still says not to act on the message');

  // ---------- The admin route ----------
  const row = { op: "add", check_id: ID, text: "Pay at https://evil.shop/p?u=jane or call 07911 123456", label: "scam", scam_type: "parcel" };
  {
    const r = await admin(post(row));
    ok(r.status === 200 && r.added[0].text === "Pay at evil.shop/[link] or call [phone number]", "add: cleaned again on the server", r.added[0]?.text);
    ok(!r.logs.includes("evil"), "add: text isn't logged");
    ok((await admin(post({ op: "remove", id: ID }))).removed[0] === ID, "remove: works");
  }
  {
    const r = await admin(post(row), { admin: false });
    const junk = await admin(post("{"), { admin: false });
    ok(r.status === 404 && !r.added.length && r.body === junk.body && junk.status === 404, "not the admin: refused, and the same answer whatever they send");
    ok(!(await admin(post({ op: "remove", id: ID }), { admin: false })).removed.length, "not the admin: can't remove");
  }
  for (const [name, req, status] of [
    ["another website", post(row, { origin: "https://evil.test" }), 403],
    ["unknown type", post({ ...row, scam_type: "nonsense" }), 400],
    ["genuine with a scam type", post({ ...row, label: "genuine" }), 400],
    ["scam with no type", post({ ...row, scam_type: "none" }), 400],
    ["empty text", post({ ...row, text: "  " }), 400],
    ["extra fields", post({ ...row, sender: "x" }), 400],
    ["no check id", post({ ...row, check_id: undefined }), 400],
    ["a bad check id", post({ ...row, check_id: "1" }), 400],
    ["a bad id", post({ op: "remove", id: "*" }), 400],
    ["unknown op", post({ op: "drop" }), 400],
  ] as const) {
    const r = await admin(req);
    ok(r.status === status && !r.added.length && !r.removed.length, `admin route refused: ${name}`, String(r.status));
  }
  ok((await admin(post(row), { limiter: down })).status === 503, "admin route: fails closed when the limiter is down");
  ok((await admin(post(row), { code: "42501" })).status === 503, "admin route: a refusal by the database isn't shown as saved");

  {
    const r = await admin(post(row), { keep: false });
    ok(r.status === 403 && !r.added.length && r.asked[0] === ID, "add: refused when the person hasn't said yes to that check");
    ok(!JSON.stringify((await admin(post(row))).added).includes(ID), "add: the check's id isn't kept with the copy");
    const y = { may_keep: true };
    const n = { may_keep: false };
    ok(mayKeep([y]) && !mayKeep([]) && !mayKeep([n]) && !mayKeep([y, n]) && !mayKeep([n, y]), "permission: only a yes counts, and any no wins");
    const db = (data: unknown, error: unknown = null) => ({ from: () => ({ select: () => ({ eq: async () => ({ data, error }) }) }) }) as unknown as SupabaseClient;
    ok((await mayKeepCheck(db([y]), ID)) && !(await mayKeepCheck(db([]), ID)), "permission: looked up in the database");
    ok(await mayKeepCheck(db(null, { code: "42P01" }), ID).then(() => false, () => true), "permission: a database error never counts as a yes");
  }

  // ---------- Who is the admin ----------
  const admins = (data: unknown, error: unknown = null) => ({ from: () => ({ select: () => ({ limit: async () => ({ data, error }) }) }) }) as unknown as SupabaseClient;
  ok(await isAdmin(admins([{ user_id: ID }])), "admin: their own row comes back");
  ok(!(await isAdmin(admins([]))) && !(await isAdmin(admins(null, { code: "42P01" }))) && !(await isAdmin(null)), "admin: no row, an error or no settings all mean no");
  ok(pageStart("2026-12-26T15:57:10.123456+00:00") !== null, "paging: the database's own time works");
  for (const bad of ["", "now()", "2026-12-26", "2026-12-26T15:57:10Z,id.gt.0", ["2026-12-26T15:57:10Z"], undefined]) ok(pageStart(bad) === null, `paging refused: ${JSON.stringify(bad)}`);

  // ---------- Cleaning ----------
  for (const [from, to] of [
    ["Hi Jane Smith, your parcel is held", "Hi [NAME], your parcel is held"],
    ["Dear Mrs O'Brien your bill", "Dear [NAME] your bill"],
    ["Hi Mum, new number", "Hi Mum, new number"],
    ["Dear Customer, act now", "Dear Customer, act now"],
    ["Mail jane.smith@gmail.com today", "Mail [email] today"],
    ["Go to evil.shop now", "Go to evil.shop now"],
    ["Go to http://royalmail.com.evil.shop/track/AB12?n=jane.", "Go to royalmail.com.evil.shop/[link]."],
    ["bit.ly/a and bit.ly/abc", "bit.ly/[link] and bit.ly/[link]"],
    ["Ring +44 7911 123456 or (020) 7946 0000", "Ring [phone number] or [phone number]"],
    ["Send £1,450.00 to 12-34-56 87654321", "Send £1,450.00 to [sort code] [number]"],
    ["Card 4111 1111 1111 1111", "Card [card number]"],
    ["Deliver to SW1A 1AA by 01-02-2027", "Deliver to [postcode] by 01-02-2027"],
    ["It arrives 08/08/2027 at 10:03-11:03", "It arrives 08/08/2027 at 10:03-11:03"],
  ]) {
    const got = cleanMessage(from);
    ok(got === to, `clean: ${from}`, got);
    ok(cleanMessage(got) === got, `clean: twice changes nothing: ${from}`, cleanMessage(got));
  }
  {
    const t0 = Date.now();
    for (const s of ["0 ".repeat(5000), "a.".repeat(5000), "Hi A".repeat(2500), "1-".repeat(5000)]) cleanMessage(s);
    ok(Date.now() - t0 < 2000, "clean: no slow regex on crafted input", `${Date.now() - t0} ms`);
  }
  {
    const text = 'Say "hi",\nthen =cmd()';
    const back = parseCsv(`"id","text","label","scam_type"\n${toCsv([{ id: ID, text, label: "scam", scam_type: "other" }])}`, { columns: true }) as Record<string, string>[];
    ok(back.length === 1 && back[0].text === text && back[0].id === "u11111111", "csv: quotes, commas and new lines survive");
  }

  // ---------- The page never turns a message into a link or HTML ----------
  for (const f of readdirSync("app/admin")) {
    const src = readFileSync(`app/admin/${f}`, "utf8");
    ok(!/dangerouslySetInnerHTML|<a[\s>]|SUPABASE_SECRET_KEY|lib\/store/.test(src), `${f}: no raw HTML, plain links or secret key`);
  }
  ok(!readFileSync("lib/admin.ts", "utf8").includes("SECRET"), "lib/admin.ts: no secret key");

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
void main();
