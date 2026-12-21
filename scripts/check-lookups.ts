// Tests for lib/lookups.ts (plan step 2.4). No network: every HTTP call goes to a fake.
// Run: npm run check:lookups
import { extractFacts } from "../lib/extract";
import { applyLookups, clearLookupCache, lookupLinks, lookupsForPrompt, type FetchLike, type Lookups } from "../lib/lookups";
import { finaliseVerdict, type Verdict } from "../lib/verdict";

const NOW = new Date("2026-12-21T12:00:00Z");
const KEY = "test-key";

const BOOTSTRAP = {
  services: [
    [["com", "net"], ["https://rdap.verisign.example/com/v1/"]],
    [["shop"], ["https://rdap.shop-registry.example/"]],
    [["uk"], ["https://rdap.nominet.example/uk/"]],
  ],
};

// Registration dates the fake RDAP servers know about.
const REGISTERED: Record<string, string> = {
  "oldbank.com": "2001-03-04T00:00:00Z",
  "royalmail-redelivery.shop": "2026-12-18T09:00:00Z", // 3 days before NOW
  "parcel-fee.com": "2026-12-01T00:00:00Z", // 20 days
  "dpdlocal.co.uk": "2009-06-01T00:00:00Z",
};
const LISTED = ["royalmail-redelivery.shop"]; // on the fake Web Risk list

type Behaviour = { webRiskError?: boolean; slowHosts?: string[]; failHosts?: string[]; bigBody?: boolean; badJson?: boolean; ianaDown?: boolean; redirectTo?: string };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function makeFetch(b: Behaviour = {}) {
  const calls: string[] = [];
  const f: FetchLike = async (url, init) => {
    calls.push(url);
    const u = new URL(url);
    if (b.slowHosts?.includes(u.hostname)) {
      return new Promise((_, reject) => init.signal?.addEventListener("abort", () => reject(init.signal!.reason)));
    }
    if (b.failHosts?.includes(u.hostname)) throw new TypeError("fetch failed");
    if (u.hostname === "data.iana.org") return b.ianaDown ? new Response("down", { status: 503 }) : json(BOOTSTRAP);
    if (u.hostname === "rdap.org") {
      const d = u.pathname.split("/").pop()!;
      return new Response(null, { status: 302, headers: { location: b.redirectTo ?? `https://rdap.verisign.example/com/v1/domain/${d}` } });
    }
    if (u.hostname.startsWith("rdap.")) {
      if (b.bigBody) return new Response("x".repeat(300 * 1024), { status: 200 });
      if (b.badJson) return new Response("{not json", { status: 200 });
      const d = decodeURIComponent(u.pathname.split("/").pop()!);
      const when = REGISTERED[d];
      if (!when) return json({ errorCode: 404 }, 404);
      return json({ objectClassName: "domain", ldhName: d, events: [{ eventAction: "last changed", eventDate: "2026-01-01T00:00:00Z" }, { eventAction: "registration", eventDate: when }] });
    }
    if (u.hostname === "webrisk.googleapis.com") {
      if (b.webRiskError)
        return json({ error: { code: 403, status: "PERMISSION_DENIED", message: `Billing is not enabled for key ${KEY}.` } }, 403);
      if (u.searchParams.get("key") !== KEY) return json({ error: "bad key" }, 400);
      const target = new URL(u.searchParams.get("uri")!).hostname;
      return LISTED.includes(target) ? json({ threat: { threatTypes: ["SOCIAL_ENGINEERING"], expireTime: "2026-12-21T13:00:00Z" } }) : json({});
    }
    throw new Error(`unexpected host ${u.hostname}`);
  };
  return { f, calls };
}

let failed = 0;
let total = 0;
function check(name: string, errs: string[]) {
  total++;
  if (errs.length) failed++;
  console.log(`${errs.length ? "FAIL" : "PASS"}  ${name}`);
  errs.forEach((e) => console.log(`        ${e}`));
}
const expect = (errs: string[], ok: boolean, msg: string) => {
  if (!ok) errs.push(msg);
};

async function run(text: string, b: Behaviour = {}, opts: { key?: string | null; totalMs?: number; perRequestMs?: number } = {}) {
  clearLookupCache();
  const { f, calls } = makeFetch(b);
  const facts = extractFacts(text);
  const l = await lookupLinks(facts, {
    fetch: f,
    now: NOW,
    webRiskKey: opts.key === null ? "" : (opts.key ?? KEY),
    totalMs: opts.totalMs,
    perRequestMs: opts.perRequestMs,
  });
  return { l, calls, facts };
}

const GOOD: Verdict = {
  schema_version: 1,
  verdict: "no_red_flags",
  scam_type: "none",
  red_flags: [],
  what_to_do: ["Track it in the app you already use."],
  confidence: "high",
};

async function main() {
  // 1. New domain + listed link: both red flags.
  {
    const { l } = await run("Royal Mail: your parcel is held. Pay £1.45 at https://royalmail-redelivery.shop/pay now");
    const e: string[] = [];
    const x = l.links[0];
    expect(e, x?.age.status === "ok" && x.age.days === 3 && x.age.isNew, `age: ${JSON.stringify(x?.age)}`);
    expect(e, x?.reputation.status === "listed", `reputation: ${JSON.stringify(x?.reputation)}`);
    expect(e, l.redFlags.length === 2, `red flags: ${JSON.stringify(l.redFlags)}`);
    expect(e, !l.incomplete, "should be complete");
    check("new and listed domain gives two look-up red flags", e);
  }
  // 2. Old domain, not listed.
  {
    const { l } = await run("Your statement is ready at www.oldbank.com");
    const x = l.links[0];
    const e: string[] = [];
    expect(e, x?.age.status === "ok" && !x.age.isNew, `age: ${JSON.stringify(x?.age)}`);
    expect(e, x?.reputation.status === "not_listed", `reputation: ${JSON.stringify(x?.reputation)}`);
    expect(e, l.redFlags.length === 0 && !l.incomplete, "no flags, complete");
    check("old, unlisted domain gives no red flags", e);
  }
  // 3. 20 days old is still "new" (under 30).
  {
    const { l } = await run("Pay at parcel-fee.com/x");
    const x = l.links[0];
    check("20-day-old domain counts as new", x?.age.status === "ok" && x.age.isNew ? [] : [JSON.stringify(x?.age)]);
  }
  // 4. We never contact the scam host itself.
  {
    const { calls } = await run("Go to https://royalmail-redelivery.shop/pay and http://1.2.3.4/login and bit.ly/abc");
    const bad = calls.filter((c) => ["royalmail-redelivery.shop", "1.2.3.4", "bit.ly"].includes(new URL(c).hostname));
    check("never opens the links themselves", bad.length ? bad : []);
  }
  // 5. Official UK links are not looked up at all.
  {
    const { l, calls } = await run("Apply at https://www.gov.uk/apply-renew-passport");
    const e: string[] = [];
    expect(e, l.links[0]?.age.status === "skipped" && l.links[0]?.reputation.status === "skipped", JSON.stringify(l.links[0]));
    expect(e, calls.length === 0, `made calls: ${calls}`);
    expect(e, !l.incomplete, "official link should not make it incomplete");
    check("gov.uk link skipped, no calls", e);
  }
  // 6. Shortener: no age (bit.ly's age means nothing), but reputation still checked.
  {
    const { l } = await run("Track here: bit.ly/3xYz");
    const x = l.links[0];
    const e: string[] = [];
    expect(e, x?.age.status === "skipped" && x.age.reason === "shortener", JSON.stringify(x?.age));
    expect(e, x?.reputation.status === "not_listed", JSON.stringify(x?.reputation));
    check("shortener: age skipped, reputation checked", e);
  }
  // 7. RDAP server hangs: unknown + incomplete, and we finish on time.
  {
    const t0 = Date.now();
    const { l } = await run("Pay at parcel-fee.com/x", { slowHosts: ["rdap.verisign.example"] }, { perRequestMs: 200, totalMs: 400 });
    const ms = Date.now() - t0;
    const e: string[] = [];
    expect(e, l.links[0]?.age.status === "unknown", JSON.stringify(l.links[0]?.age));
    expect(e, l.incomplete, "should be incomplete");
    expect(e, ms < 1000, `took ${ms} ms`);
    check(`slow RDAP times out (${ms} ms) and marks incomplete`, e);
  }
  // 8. Everything hangs: the overall deadline still holds.
  {
    const t0 = Date.now();
    const { l } = await run("a.com b.net c.shop", { slowHosts: ["data.iana.org", "rdap.org", "webrisk.googleapis.com"] }, { perRequestMs: 5000, totalMs: 300 });
    const ms = Date.now() - t0;
    const e: string[] = [];
    expect(e, ms < 800, `took ${ms} ms`);
    expect(e, l.incomplete && l.links.every((x) => x.age.status === "unknown"), JSON.stringify(l.links));
    check(`overall deadline holds when every service hangs (${ms} ms)`, e);
  }
  // 9. Network errors: unknown, never "not listed".
  {
    const { l } = await run("Pay at parcel-fee.com/x", { failHosts: ["webrisk.googleapis.com"] });
    const x = l.links[0];
    check("Web Risk down: reputation unknown, incomplete", x?.reputation.status === "unknown" && l.incomplete ? [] : [JSON.stringify(x)]);
  }
  // 9b. Google refuses: the reason is kept for logs, with the key masked.
  {
    const { l } = await run("Pay at parcel-fee.com/x", { webRiskError: true });
    const r = l.links[0]?.reputation;
    const d = r?.status === "unknown" ? (r.detail ?? "") : "";
    const e: string[] = [];
    expect(e, d.startsWith("HTTP 403: PERMISSION_DENIED Billing is not enabled"), `detail: ${d}`);
    expect(e, !d.includes(KEY), `key leaked: ${d}`);
    expect(e, !lookupsForPrompt(l).includes("Billing"), "detail must not reach the prompt");
    check("Web Risk 403: status and Google's message kept, key masked", e);
  }
  // 10. No API key: reputation skipped, counts as incomplete.
  {
    const { l, calls } = await run("Pay at parcel-fee.com/x", {}, { key: null });
    const e: string[] = [];
    expect(e, l.links[0]?.reputation.status === "skipped", JSON.stringify(l.links[0]?.reputation));
    expect(e, l.incomplete, "missing key should count as incomplete");
    expect(e, !calls.some((c) => c.includes("webrisk")), "should not call Web Risk");
    check("no Web Risk key: skipped and incomplete", e);
  }
  // 11. Huge or broken answers are ignored.
  {
    const a = await run("Pay at parcel-fee.com/x", { bigBody: true });
    const b = await run("Pay at parcel-fee.com/x", { badJson: true });
    check(
      "oversized and invalid RDAP answers become unknown",
      a.l.links[0]?.age.status === "unknown" && b.l.links[0]?.age.status === "unknown" ? [] : [JSON.stringify(a.l.links[0]?.age), JSON.stringify(b.l.links[0]?.age)],
    );
  }
  // 12. IANA down: fall back to rdap.org (which redirects to the registry).
  {
    const { l, calls } = await run("Pay at parcel-fee.com/x", { ianaDown: true });
    const e: string[] = [];
    expect(e, l.links[0]?.age.status === "ok", JSON.stringify(l.links[0]?.age));
    expect(e, calls.some((c) => c.startsWith("https://rdap.org/domain/parcel-fee.com")), `calls: ${calls}`);
    check("IANA down: falls back to rdap.org", e);
  }
  // 13. A redirect to plain http or to an IP is refused.
  {
    const a = await run("Pay at parcel-fee.com/x", { ianaDown: true, redirectTo: "http://rdap.verisign.example/com/v1/domain/parcel-fee.com" });
    const b = await run("Pay at parcel-fee.com/x", { ianaDown: true, redirectTo: "https://169.254.169.254/latest/meta-data" });
    const e: string[] = [];
    expect(e, a.l.links[0]?.age.status === "unknown", `http redirect: ${JSON.stringify(a.l.links[0]?.age)}`);
    expect(e, b.l.links[0]?.age.status === "unknown", `IP redirect: ${JSON.stringify(b.l.links[0]?.age)}`);
    expect(e, !b.calls.some((c) => c.includes("169.254")), "must not call the IP");
    check("redirects to http or an IP address are refused", e);
  }
  // 14. Unknown TLD in IANA list: unknown.
  {
    const { l } = await run("Visit evil.xyz now");
    check("TLD with no RDAP server: unknown", l.links[0]?.age.status === "unknown" ? [] : [JSON.stringify(l.links[0]?.age)]);
  }
  // 15. Only 5 links are looked up.
  {
    const text = Array.from({ length: 8 }, (_, i) => `site${i}.com`).join(" ");
    const { l, calls } = await run(text);
    const e: string[] = [];
    expect(e, l.links.length === 8, `links ${l.links.length}`);
    expect(e, l.links.slice(5).every((x) => x.age.status === "skipped"), "6th+ should be skipped");
    expect(e, calls.filter((c) => c.includes("webrisk")).length === 5, `webrisk calls ${calls.filter((c) => c.includes("webrisk")).length}`);
    check("look-ups capped at 5 links per check", e);
  }
  // 16. Same domain twice: one RDAP call.
  {
    const { calls } = await run("oldbank.com/a and https://oldbank.com/b");
    const n = calls.filter((c) => c.includes("/domain/")).length;
    check("one RDAP call per domain", n === 1 ? [] : [`${n} RDAP calls`]);
  }
  // 17. .uk works through the bootstrap list.
  {
    const { l } = await run("Your DPD parcel: https://www.dpdlocal.co.uk/track");
    check(".co.uk domain age found", l.links[0]?.age.status === "ok" ? [] : [JSON.stringify(l.links[0]?.age)]);
  }

  // ---- applyLookups ----
  const msg = "Your parcel is on its way. Track it at https://royalmail-redelivery.shop/pay";
  const base = finaliseVerdict(GOOD, msg);
  {
    const { l } = await run(msg);
    const r = applyLookups(base, l);
    const e: string[] = [];
    expect(e, r.verdict.verdict === "suspicious", `verdict ${r.verdict.verdict}`);
    expect(e, r.verdict.red_flags.length === 2 && r.verdict.red_flags.every((f) => f.source === "lookup"), JSON.stringify(r.verdict.red_flags));
    check("look-up red flags lift no_red_flags to suspicious", e);
  }
  {
    const { l } = await run("Track at parcel-fee.com/x", { failHosts: ["webrisk.googleapis.com"] });
    const r = applyLookups(finaliseVerdict(GOOD, "Track at parcel-fee.com/x"), l);
    // parcel-fee.com is new, so there is a flag; check the pure "incomplete" case separately below.
    check("incomplete + new domain: suspicious", r.verdict.verdict === "suspicious" ? [] : [r.verdict.verdict]);
  }
  {
    const { l } = await run("Statement at www.oldbank.com", { failHosts: ["webrisk.googleapis.com"] });
    const r = applyLookups(finaliseVerdict(GOOD, "Statement at www.oldbank.com"), l);
    const e: string[] = [];
    expect(e, r.verdict.verdict === "suspicious", `verdict ${r.verdict.verdict}`);
    expect(e, r.verdict.red_flags[0]?.flag === "We couldn't finish checking the link", JSON.stringify(r.verdict.red_flags));
    check("look-ups incomplete: no_red_flags becomes suspicious", e);
  }
  {
    const { l } = await run("Statement at www.oldbank.com");
    const r = applyLookups(finaliseVerdict(GOOD, "Statement at www.oldbank.com"), l);
    check("clean, complete look-ups leave no_red_flags alone", r.verdict.verdict === "no_red_flags" ? [] : [r.verdict.verdict]);
  }
  {
    const scam: Verdict = {
      schema_version: 1,
      verdict: "scam",
      scam_type: "parcel",
      red_flags: [{ flag: "Asks for a small fee", evidence: "royalmail-redelivery.shop", source: "message" }],
      what_to_do: ["Don't pay."],
      confidence: "high",
    };
    const { l } = await run(msg);
    const r = applyLookups(finaliseVerdict(scam, msg), l);
    const e: string[] = [];
    expect(e, r.verdict.verdict === "scam", `verdict ${r.verdict.verdict}`);
    expect(e, r.verdict.red_flags.length === 3 && r.verdict.red_flags[0].source === "lookup", JSON.stringify(r.verdict.red_flags));
    check("scam stays scam, look-up flags added first", e);
  }
  {
    const { l } = await run(msg);
    const p = lookupsForPrompt(l);
    check("prompt summary mentions NEW and the list", p.includes("NEW") && p.includes("ON Google Web Risk list") ? [] : [p]);
  }
  {
    const empty: Lookups = (await run("No links here, call 07700 900461")).l;
    check("no links: nothing looked up, not incomplete", !empty.links.length && !empty.incomplete ? [] : [JSON.stringify(empty)]);
  }

  console.log(`\n${total - failed}/${total} passed`);
  if (failed) process.exit(1);
}

main();
