// Tests for the free monthly limit (plan step 4.2): counting, refunds, months, and what the person sees.
// No network, no AI, no Redis. Run: npm run check:free-limit
import { readFileSync } from "node:fs";
import { PLANS } from "../lib/plans";
import type { CheckResult } from "../lib/check";
import { handleCheck, type CheckApiDeps } from "../lib/check-api";
import { PLAN_ALLOWANCE, allowanceText, freeLeftText } from "../lib/check-ui";
import { BETA_CHECKS_PER_MONTH, FREE_CHECKS_PER_MONTH, FREE_CHECKS_WITHOUT_ACCOUNT, freeAllowance, memoryCounter, ukMonth, usedInBrowser, type Counter } from "../lib/free-limit";
import { inboxOf, isThrowaway } from "../lib/same-inbox";
import type { Limiter } from "../lib/ratelimit";
import { FALLBACK } from "../lib/verdict";

for (const name of ["SIGN_UPS_OPEN", "BETA_CHECKS_PER_MONTH", "FREE_CHECKS_PER_MONTH", "FREE_CHECKS_WITHOUT_ACCOUNT"]) delete process.env[name];

let failed = 0;
let passed = 0;
function ok(cond: unknown, name: string, detail?: string) {
  if (cond) passed++;
  else {
    failed++;
    console.log(`FAIL  ${name}${detail ? `\n        ${detail}` : ""}`);
  }
}

const result = (decidedBy: CheckResult["trace"]["decidedBy"]): CheckResult => ({
  verdict: FALLBACK,
  problems: [],
  signals: { codes: [], domains: [] },
  trace: { prompt: "test", escalated: false, calls: [], lookupMs: 0, totalMs: 1, costUsd: 0, decidedBy },
});
const allow: Limiter = { check: async () => ({ ok: true, remaining: 19 }) };
const full: Limiter = { check: async () => ({ ok: false, reason: "service", retryAfterS: 60 }) };
const JANE = { id: "user-jane", email: "canary@example.com" };
const DEC = new Date("2026-12-26T12:00:00Z");

/** One browser: it keeps the counter cookie between checks, like a real one. */
function browser(counter: Counter | null = memoryCounter()) {
  const b = {
    cookie: "",
    user: null as typeof JANE | null,
    now: DEC,
    ai: 0,
    logs: [] as string[],
    async check(over: Partial<CheckApiDeps> = {}) {
      const cookie = [b.user && "sb-abc-auth-token=x", b.cookie].filter(Boolean).join("; ");
      const res = await handleCheck(
        new Request("https://hookline.test/api/check", { method: "POST", body: JSON.stringify({ text: "Your parcel CANARY" }), headers: { host: "hookline.test", "content-type": "application/json", ...(cookie && { cookie }) } }),
        {
          limiter: allow,
          allowance: freeAllowance(async () => b.user, counter, () => b.now),
          checkText: async () => (b.ai++, result("fast")),
          checkImage: async () => ({ ok: false, reason: "unreadable", readMs: 1 }) as never,
          log: (l) => b.logs.push(JSON.stringify(l)),
          ...over,
        },
      );
      const set = res.headers.get("set-cookie");
      if (set) b.cookie = set.split(";")[0];
      return { status: res.status, set, body: await res.json() };
    },
  };
  return b;
}

async function main() {
  ok([BETA_CHECKS_PER_MONTH, FREE_CHECKS_WITHOUT_ACCOUNT, FREE_CHECKS_PER_MONTH].join() === "2,1,1", "the numbers are 2 for now, then 1 and 1 (Jamal, 28 Dec 2026)");
  {
    const b = browser();
    const seen = [];
    for (let i = 0; i < 3; i++) seen.push(await b.check());
    ok(seen.map((r) => r.body.free.left).join() === "1,0,0" && seen[2].status === 402, "for now: 2 checks, then the limit screen");
  }
  process.env.BETA_CHECKS_PER_MONTH = "4"; // a longer count tests the counting better

  // ---------- Months ----------
  ok(JSON.stringify(ukMonth(DEC)) === JSON.stringify({ month: "2026-12", resetsOn: "1 January" }), "month: December leads to 1 January");
  ok(ukMonth(new Date("2027-03-31T23:30:00Z")).month === "2027-04", "month: UK time in summer, not UTC");
  for (const [cookie, want] of [["hl_checks=2026-12.3.1", "3,1"], ["a=1; hl_checks=2026-12.4.0; b=2", "4,0"], ["hl_checks=2026-11.4.1", "0,1"], ["xhl_checks=2026-12.4.1", "0,0"], ["hl_checks=2026-12.-4.1", "0,0"], ["hl_checks=2026-12.4.1x", "0,0"], ["", "0,0"]] as const)
    ok(Object.values(usedInBrowser(cookie, "2026-12")).join() === want, `cookie: "${cookie}" means ${want}`);

  // ---------- Without an account ----------
  {
    const b = browser();
    const left = [];
    for (let i = 0; i < 4; i++) left.push((await b.check()).body.free.left);
    ok(left.join() === "3,2,1,0", "signed out: counts down 3, 2, 1, 0", left.join());
    const r = await b.check();
    ok(r.status === 402 && r.body.error === "free_limit" && r.body.free.resetsOn === "1 January" && b.ai === 4, "signed out: 5th refused, no AI call");
    ok(!JSON.stringify(r.body).includes("CANARY") && !b.logs.join().includes("CANARY"), "5th: message not echoed or logged");
    b.now = new Date("2027-01-01T00:00:01Z");
    ok((await b.check()).body.free.left === 3, "a new month starts again");
    ok((await browser().check()).body.free.left === 3, "another browser has its own count");
  }
  {
    const { set } = await browser().check();
    ok(set && /^hl_checks=2026-12\.1\.0; /.test(set) && /HttpOnly/.test(set) && /SameSite=Lax/.test(set) && /Path=\/api\/check/.test(set), "cookie: month and two numbers only, HttpOnly", String(set));
  }

  // ---------- With an account ----------
  {
    const counter = memoryCounter();
    const phone = browser(counter);
    const laptop = browser(counter);
    phone.user = laptop.user = JANE;
    for (let i = 0; i < 2; i++) await phone.check();
    ok((await laptop.check()).body.free.left === 1, "account: the count follows the person to another device");
    await laptop.check();
    ok((await phone.check()).status === 402 && (await laptop.check()).status === 402, "account: used up on both");
    phone.now = new Date("2027-01-02T12:00:00Z");
    ok((await phone.check()).body.free.left === 3, "account: refused tries aren't counted, and January starts again");
  }
  {
    const b = browser();
    for (let i = 0; i < 4; i++) await b.check();
    b.user = JANE;
    ok((await b.check()).status === 402, "signing in doesn't hand out 4 more");
    const c = browser();
    c.user = JANE;
    for (let i = 0; i < 4; i++) await c.check();
    c.user = null;
    ok((await c.check()).status === 402, "nor does signing out");
  }
  {
    const b = browser();
    b.user = JANE;
    const all = await Promise.all(Array.from({ length: 10 }, () => b.check()));
    ok(all.filter((r) => r.status === 200).length === 4, "account: 10 checks at the same moment, only 4 get through");
  }
  {
    const keys: string[] = [];
    const inner = memoryCounter();
    const b = browser({ add: (k, n, ttl) => (keys.push(k), inner.add(k, n, ttl)) });
    b.user = JANE;
    await b.check();
    ok(keys.length === 1 && /^hl:free:2026-12:[0-9a-f]{32}$/.test(keys[0]), "counter key: month and a hash, no user id", keys.join());
  }

  // ---------- Sign-ups open: one without an account, then one a month with one (Jamal, 26 Dec 2026) ----------
  process.env.SIGN_UPS_OPEN = "1";
  {
    const b = browser();
    const first = (await b.check()).body.free;
    ok(first.left === 0 && first.withAccount === 1, "open: the first check needs no account", JSON.stringify(first));
    const r = await b.check();
    ok(r.status === 402 && r.body.error === "sign_up" && r.body.free.withAccount === 1 && b.ai === 1, "open: the second asks for a sign-up, no AI call", JSON.stringify(r.body));
    ok(!JSON.stringify(r.body).includes("CANARY") && !b.logs.join().includes("CANARY") && b.logs[1].includes("free_sign_up"), "open: message not echoed or logged");
    b.now = new Date("2027-01-02T12:00:00Z");
    ok((await b.check()).body.error === "sign_up", "open: a new month doesn't bring another check without an account");
    b.user = JANE;
    const mine = (await b.check()).body.free;
    ok(mine.left === 0 && !mine.withAccount, "open: signed up, one check", JSON.stringify(mine));
    ok((await b.check()).body.error === "free_limit", "open: then the plans");
    b.user = null;
    ok((await b.check()).body.error === "free_limit", "open: signing out shows the plans, not another sign-up");
    b.user = { id: "user-new", email: "someone.else@example.com" };
    ok((await b.check()).body.error === "free_limit" && b.ai === 2, "open: a second new account in the same browser gets nothing more");
    b.now = new Date("2027-02-02T12:00:00Z");
    ok((await b.check()).status === 200, "open: next month, one more");
  }
  {
    const b = browser();
    const r = await b.check({ checkText: async () => { throw new Error("x"); } });
    ok(r.body.error === "error" && (await b.check()).status === 200, "open: our own failure doesn't use up the first check");
  }
  {
    const counter = memoryCounter();
    const seen = [];
    for (let i = 0; i < 6; i++) {
      const b = browser(counter); // private window after private window, on one connection
      seen.push((await b.check()).status);
    }
    ok(seen.join() === "200,200,200,200,200,402", "open: 5 first checks a day from one connection, then sign up", seen.join());
    const c = browser(counter);
    c.user = JANE;
    ok((await c.check()).status === 200, "open: someone signed in on that connection isn't shut out");
    const d = browser(counter);
    d.now = new Date("2026-12-27T12:00:00Z");
    ok((await d.check()).status === 200, "open: the connection starts again the next day");
  }
  {
    const b = browser({ add: async () => { throw new Error("down"); } });
    ok((await b.check()).status === 503 && b.ai === 0, 'open: counter down, "busy" without an account too');
    process.env.FREE_CHECKS_PER_MONTH = "3";
    process.env.FREE_CHECKS_WITHOUT_ACCOUNT = "2";
    const c = browser();
    const left = [(await c.check()).body.free.left, (await c.check()).body.free.left];
    c.user = JANE;
    for (let i = 0; i < 3; i++) left.push((await c.check()).body.free.left);
    ok(left.join() === "1,0,2,1,0", "open: both numbers can be changed with environment variables", left.join());
    delete process.env.FREE_CHECKS_PER_MONTH;
    delete process.env.FREE_CHECKS_WITHOUT_ACCOUNT;
  }
  delete process.env.SIGN_UPS_OPEN;

  // ---------- Many addresses, one inbox ----------
  for (const [email, want] of [
    ["j.a.n.e+hl2@gmail.com", "jane@gmail.com"],
    ["Jane@GoogleMail.com", "jane@gmail.com"],
    ["jane.smith+x+y@outlook.com", "jane.smith@outlook.com"],
    ["+x@example.com", "+x@example.com"],
  ]) ok(inboxOf(email) === want, `inbox: ${email} is ${want}`, inboxOf(email));
  ok(inboxOf("jane.smith@example.com") !== inboxOf("janesmith@example.com"), "inbox: dots matter outside Gmail");
  {
    const counter = memoryCounter();
    const statuses = [];
    for (const [i, email] of ["jane@gmail.com", "j.ane@gmail.com", "jane+1@gmail.com", "jane@googlemail.com", "ja.ne+9@gmail.com"].entries()) {
      const b = browser(counter); // a fresh browser each time, as if in a private window
      b.user = { id: `user-${i}`, email };
      statuses.push((await b.check()).status);
    }
    ok(statuses.join() === "200,200,200,200,402", "5 accounts on one Gmail inbox share 4 checks", statuses.join());
  }
  for (const d of ["mailinator.com", "sub.mailinator.com", "yopmail.com", "guerrillamail.com", "10minutemail.com"]) ok(isThrowaway(`a@${d}`), `throwaway: ${d}`);
  const real = "gmail.com googlemail.com outlook.com hotmail.com hotmail.co.uk live.co.uk msn.com yahoo.com yahoo.co.uk ymail.com icloud.com me.com aol.com btinternet.com btopenworld.com sky.com talktalk.net tiscali.co.uk virginmedia.com ntlworld.com blueyonder.co.uk plus.com o2.co.uk orange.net nhs.net proton.me protonmail.com tuta.com fastmail.com gmx.co.uk privaterelay.appleid.com mozmail.com duck.com simplelogin.com";
  const wrong = real.split(" ").filter((d) => isThrowaway(`a@${d}`));
  ok(!wrong.length, "throwaway: no ordinary or private-relay service is refused (check after updating the package)", wrong.join());

  // ---------- Our failures are free ----------
  for (const user of [null, JANE])
    for (const [name, over] of [
      ["an error", { checkText: async () => { throw new Error("x"); } }],
      ["a timeout", { checkText: () => new Promise<never>(() => {}), timeoutMs: 5 }],
      ["both AI models failing", { checkText: async () => result("code") }],
      ["the daily total being reached", { limiter: full }],
    ] as [string, Partial<CheckApiDeps>][]) {
      const b = browser();
      b.user = user;
      const r = await b.check(over);
      ok(!r.set && (!r.body.free || r.body.free.left === 4) && (await b.check()).body.free.left === 3, `${name} isn't charged (${user ? "signed in" : "signed out"})`, JSON.stringify(r));
    }
  for (const [name, counter] of [["down", { add: async () => { throw new Error("down"); } }], ["not set up", null]] as [string, Counter | null][]) {
    const b = browser(counter);
    b.user = JANE;
    ok((await b.check()).status === 503 && b.ai === 0, `counter ${name}: signed-in checks say "busy", not unlimited`);
  }
  ok((await browser().check({ allowance: undefined })).body.free === undefined, "no allowance (paid plans later): no limit, no countdown");
  {
    process.env.BETA_CHECKS_PER_MONTH = "50";
    ok((await browser().check()).body.free.left === 49, "the limit can be raised with an environment variable");
    delete process.env.BETA_CHECKS_PER_MONTH;
  }

  // ---------- Words ----------
  ok(freeLeftText({ limit: 4, left: 1, resetsOn: "1 January" }) === "You have 1 free check left this month.", "words: one left");
  ok(freeLeftText({ limit: 4, left: 0, resetsOn: "1 January" }) === "That was your last free check this month. You get 4 more on 1 January.", "words: none left");
  ok(freeLeftText({ limit: 1, left: 0, resetsOn: "1 January", withAccount: 1 }) === "That was your free check without an account. Sign up free and you get 1 free check a month.", "words: sign up for more");
  ok(allowanceText({ signUpsOpen: false, perMonth: 2, withoutAccount: 1 }) === "You get 2 free checks a month.", "words: form, for now");
  ok(allowanceText({ signUpsOpen: true, perMonth: 1, withoutAccount: 1 }) === "Your first check is free, no account needed. After that, a free account gives you 1 free check a month.", "words: form, sign-ups open");
  ok(!/free|\d/.test(PLAN_ALLOWANCE), "words: plan holders aren't told about free checks");
  const front = readFileSync("app/page.tsx", "utf8");
  ok(/\(await currentPlan\(\)\) \? PLAN_ALLOWANCE/.test(front) && /matcher: \["\/",/.test(readFileSync("proxy.ts", "utf8")), "front page: looks up the plan, and keeps the person signed in");
  const screen = readFileSync("app/free-limit.tsx", "utf8");
  const plans = screen.indexOf('id="plans-heading"');
  const all = screen.indexOf("function AllUsed");
  const first = screen.indexOf("Don&apos;t click, call, reply or pay.", all);
  ok(all > 0 && first > all && first < plans, "screen: one line of help comes before the plans");
  ok(screen.indexOf('href="#now"') < plans && /id="now"/.test(screen), "screen: that line leads to the full steps");
  ok(screen.indexOf("<DoThisNow />", plans) > plans && screen.includes('href="/scammed"'), "screen: the full steps and the worst-day guides are under the plans");
  ok(/nothing to pay today/.test(screen) && /Plans open on \{PLANS_LAUNCH\}/.test(screen), "screen: says the plans can't be bought yet");
  ok(PLANS[1].small.includes((12 * 14.99 - 129).toFixed(2)), "screen: the yearly saving is right");
  ok(!/\bsafe\b/i.test(screen), 'screen: never says "safe"');

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
void main();
