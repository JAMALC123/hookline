// Tests for keeping the Spot the Scam streak in the account: joining devices, and who can save what.
// No network, no database. The table's own locks are checked in the dashboard (docs/spot-the-scam.md).
// Run: npm run check:progress
import { memoryLimiter } from "../lib/ratelimit";
import { currentDays, mergeProgress, type Progress } from "../lib/spot/progress";
import { handleProgress } from "../lib/spot/progress-api";
import { allDrills } from "../lib/spot/scenario";
import { EMOJI } from "../lib/spot/ui";

let failed = 0;
let passed = 0;
function ok(cond: unknown, name: string, detail?: string) {
  if (cond) passed++;
  else {
    failed++;
    console.log(`FAIL  ${name}${detail ? `\n        ${detail}` : ""}`);
  }
}
const p = (last: string, days: number, best = days, beaten: string[] = []): Progress => ({ last, days, best, beaten });
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// ---------- Joining two devices ----------
for (const [name, a, b, want] of [
  ["nothing and nothing", null, null, null],
  ["first sign-in keeps this device's streak", p("2027-01-05", 3), null, p("2027-01-05", 3)],
  ["runs that touch join up", p("2027-01-05", 2), p("2027-01-06", 1), p("2027-01-06", 3)],
  ["runs that overlap aren't counted twice", p("2027-01-05", 4), p("2027-01-06", 3), p("2027-01-06", 5)],
  ["a run inside another adds nothing", p("2027-01-05", 2), p("2027-01-06", 6), p("2027-01-06", 6)],
  ["a missed day breaks it, the best stays", p("2027-01-04", 9), p("2027-01-06", 1), p("2027-01-06", 1, 9)],
  ["same day on both, the longer run wins", p("2027-01-06", 2), p("2027-01-06", 5), p("2027-01-06", 5)],
  ["across new year", p("2026-12-31", 2), p("2027-01-01", 1), p("2027-01-01", 3)],
] as const) {
  const got = mergeProgress(a, b);
  ok(same(got, want), `join: ${name}`, JSON.stringify(got));
  ok(same(mergeProgress(b, a), want), `join, other way round: ${name}`);
  ok(same(mergeProgress(got, b), got) && same(mergeProgress(got, a), got), `join again changes nothing: ${name}`);
}
ok(same(mergeProgress(p("2027-01-05", 1, 1, ["hi-mum"]), p("2027-01-05", 1, 1, ["parcel-fee", "hi-mum"]))?.beaten, ["hi-mum", "parcel-fee"]), "join: beaten drills are added together");
ok(currentDays(p("2027-01-05", 4), new Date(2027, 0, 6, 9)) === 4 && currentDays(p("2027-01-05", 4), new Date(2027, 0, 7, 9)) === 0, "a streak is over after a missed day");
ok(same(Object.keys(EMOJI).sort(), [...allDrills().keys()].sort()), "the list of known drills matches the drill files");

// ---------- The API ----------
const ME = { id: "user-me", email: "canary@example.com" };
const NOW = Date.parse("2027-01-06T12:00:00Z");

async function call(progress: unknown, o: { headers?: Record<string, string>; user?: typeof ME | null; saved?: Progress | null; raw?: string; loadFails?: boolean } = {}) {
  const saves: [string, Progress][] = [];
  const logs: string[] = [];
  let asked = 0;
  const err = new Error("row has canary@example.com");
  err.name = "db_42P01";
  const res = await handleProgress(
    new Request("https://hookline.test/api/spot-progress", {
      method: "POST",
      body: o.raw ?? JSON.stringify({ progress }),
      headers: { host: "hookline.test", origin: "https://hookline.test", "content-type": "application/json", cookie: "sb-abc-auth-token=x", ...o.headers },
    }),
    {
      limiter: memoryLimiter(100, 100),
      user: async () => (asked++, o.user === undefined ? ME : o.user),
      load: async () => {
        if (o.loadFails) throw err;
        return o.saved ?? null;
      },
      save: async (id, x) => void saves.push([id, x]),
      log: (l) => logs.push(JSON.stringify(l)),
      now: () => NOW,
    },
  );
  return { status: res.status, body: await res.json(), saves, logs: logs.join(), asked };
}

async function main() {
  const mine = p("2027-01-06", 1, 1, ["hi-mum"]);
  let r = await call(mine, { saved: p("2027-01-05", 2, 4, ["parcel-fee"]) });
  ok(r.status === 200 && same(r.saves, [["user-me", p("2027-01-06", 3, 4, ["parcel-fee", "hi-mum"])]]) && same(r.body.progress, r.saves[0][1]), "api: joined, saved to the session's own user, and returned", JSON.stringify(r));
  ok(!r.logs.includes("canary") && !r.logs.includes("user-me") && !r.logs.includes("hi-mum"), "api: logs hold no person and no progress", r.logs);
  r = await call(mine, { saved: mine });
  ok(r.saves.length === 0 && same(r.body.progress, mine), "api: nothing new, nothing written");
  r = await call(null, { saved: mine });
  ok(same(r.body.progress, mine) && r.saves.length === 0, "api: a new device gets the account's progress");
  r = await call(mine, { headers: { cookie: "theme=x; notsb-a=1" } });
  ok(same(r.body, { ok: true, signedIn: false }) && r.asked === 0 && r.saves.length === 0, "api: signed out, nothing saved and Supabase not asked");
  r = await call(mine, { user: null });
  ok(r.body.signedIn === false && r.saves.length === 0, "api: a bad session saves nothing");
  r = await call({ ...mine, last: "2099-01-01" });
  ok(r.saves.length === 0, "api: a date in the future isn't saved");
  r = await call({ ...mine, user_id: "someone-else", beaten: ["hi-mum", "constructor", "made-up"] });
  ok(same(r.saves, [["user-me", mine]]), "api: made-up drills and extra fields are dropped", JSON.stringify(r.saves));
  ok((await call(mine, { headers: { origin: "https://evil.test" } })).status === 403, "api: refused from another website");
  for (const raw of ["{", "null", "5", JSON.stringify({ progress: "x".repeat(9000) })]) ok((await call(null, { raw })).status === 400, `api refused: ${raw.slice(0, 20)}`);
  r = await call(mine, { loadFails: true });
  ok(r.status === 500 && r.saves.length === 0 && r.logs.includes("db_42P01") && !r.logs.includes("canary"), "api: a database error saves nothing and leaks nothing", r.logs);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
void main();
