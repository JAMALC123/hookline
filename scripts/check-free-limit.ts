// Tests for the free monthly limit (plan step 4.2): counting, refunds, months, and what the person sees.
// No network, no AI, no Redis. Run: npm run check:free-limit
import { readFileSync } from "node:fs";
import type { CheckResult } from "../lib/check";
import { handleCheck, type CheckApiDeps } from "../lib/check-api";
import { freeLeftText } from "../lib/check-ui";
import { FREE_CHECKS_PER_MONTH, freeAllowance, memoryCounter, ukMonth, usedInBrowser, type Counter } from "../lib/free-limit";
import type { Limiter } from "../lib/ratelimit";
import { FALLBACK } from "../lib/verdict";

delete process.env.FREE_CHECKS_PER_MONTH;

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
  ok(FREE_CHECKS_PER_MONTH === 4, "the limit is 4 (Jamal, 26 Dec 2026)");

  // ---------- Months ----------
  ok(JSON.stringify(ukMonth(DEC)) === JSON.stringify({ month: "2026-12", resetsOn: "1 January" }), "month: December leads to 1 January");
  ok(ukMonth(new Date("2027-03-31T23:30:00Z")).month === "2027-04", "month: UK time in summer, not UTC");
  for (const [cookie, want] of [["hl_checks=2026-12.3", 3], ["a=1; hl_checks=2026-12.4; b=2", 4], ["hl_checks=2026-11.4", 0], ["xhl_checks=2026-12.4", 0], ["hl_checks=2026-12.-4", 0], ["hl_checks=2026-12.4x", 0], ["", 0]] as const)
    ok(usedInBrowser(cookie, "2026-12") === want, `cookie: "${cookie}" means ${want}`);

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
    ok(set && /^hl_checks=2026-12\.1; /.test(set) && /HttpOnly/.test(set) && /SameSite=Lax/.test(set) && /Path=\/api\/check/.test(set), "cookie: month and number only, HttpOnly", String(set));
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
    const b = browser({ add: (k, n) => (keys.push(k), inner.add(k, n)) });
    b.user = JANE;
    await b.check();
    ok(keys.length === 1 && /^hl:free:2026-12:[0-9a-f]{32}$/.test(keys[0]), "counter key: month and a hash, no user id", keys.join());
  }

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
    process.env.FREE_CHECKS_PER_MONTH = "50";
    ok((await browser().check()).body.free.left === 49, "the limit can be raised with an environment variable");
    delete process.env.FREE_CHECKS_PER_MONTH;
  }

  // ---------- Words ----------
  ok(freeLeftText({ limit: 4, left: 1, resetsOn: "1 January" }) === "You have 1 free check left this month.", "words: one left");
  ok(freeLeftText({ limit: 4, left: 0, resetsOn: "1 January" }) === "That was your last free check this month. You get 4 more on 1 January.", "words: none left");
  const screen = readFileSync("app/free-limit.tsx", "utf8");
  ok(screen.indexOf("Do this now") > 0 && screen.indexOf("Do this now") < screen.indexOf("Want more checks?"), "screen: what to do comes before the plans");
  ok(!/\bsafe\b/i.test(screen), 'screen: never says "safe"');

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
void main();
