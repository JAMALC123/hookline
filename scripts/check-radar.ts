// Tests for the Scam Radar (plan step 4.4): the honesty rules, the page's lock and the email. No network.
// Run: npm run check:radar
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { canReadAll } from "../lib/radar/access";
import { editionShape, minutes, pieces, plain, WAYS, type Edition } from "../lib/radar/edition";
import { EDITIONS, latest, readEdition } from "../lib/radar/editions";
import { radarEmail } from "../lib/radar/email";
import { PUBLISHERS } from "../lib/radar/publishers";
import { problems, unsupportedNumbers } from "../lib/radar/rules";
import { flat, missing, pageText } from "../lib/radar/verify";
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
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(dir, f.name)) : [join(dir, f.name)]));

// ---------- Every edition ----------
{
  const files = readdirSync("radar").filter((f) => f.endsWith(".json")).sort();
  ok(files.join() === EDITIONS.map((e) => `${e.week}.json`).sort().join(), "every file in radar/ is published, under its own date", `${files.join()} against ${EDITIONS.map((e) => e.week).join()}`);
  ok(latest().week === files.at(-1)?.slice(0, 10), "the newest is the one people see");
  for (const f of files) {
    const raw = JSON.parse(readFileSync(join("radar", f), "utf8"));
    const e = editionShape.parse(raw);
    ok(problems(e).length === 0, `${f}: keeps every rule`, problems(e).join("\n        "));
    ok(e.stories.every((s) => !s.drill || allDrills().has(s.drill)), `${f}: its drills exist`);
    ok(minutes(e) <= 5, `${f}: reads in 5 minutes or less`, `${minutes(e)} minutes`);
    ok(!e.word || !/\b(?:TODO|lorem)\b/i.test(e.word), `${f}: no placeholder words`);
  }
}

// ---------- A good edition, then broken in one place at a time ----------
const good: Edition = editionShape.parse(JSON.parse(readFileSync("radar/2026-12-28.json", "utf8")));
const copy = () => structuredClone(good);
/** Breaks a copy, and expects a complaint that has these words in it. */
function breaks(name: string, words: string, change: (e: Edition) => void) {
  const e = copy();
  change(e);
  const found = problems(e);
  ok(found.some((p) => p.includes(words)), `caught: ${name}`, found.join("\n        ") || "nothing was wrong with it");
}
{
  ok(problems(copy()).length === 0, "the one we break starts out clean");
  const [first] = good.stories;
  const word = (text: string) => (e: Edition) => { e.stories[0].signs[0].text = text; };

  // Figures
  breaks("a figure no source has", "£900,000", (e) => { e.stories[0].facts[1].text = "Between them, they took more than £900,000."; });
  breaks("a figure backed by the wrong source", "isn't in the words of its source", (e) => { e.stories[0].facts[1].from = e.stories[0].facts[0].from; });
  breaks("a rounded figure", "£19", (e) => { e.stories[2].facts.at(-1)!.text = "Criminals took £19 million."; });
  breaks("a date no source has", "2 March", word("It began on 2 March."));
  breaks("a figure in a sign", "95", word("It works on 95 people in 100."));
  breaks("a figure in the family message", "77", (e) => { e.share = "Scammers are ringing people and saying they're from the bank. It happened to 77 people. Hang up and ring 159."; });
  breaks("a figure in a card", "£250", (e) => { e.also[0].text = "They ask for £250."; });

  // Sources
  breaks("one publisher twice", "two different publishers", (e) => { const s = e.stories[0]; s.sources.forEach((x) => { x.publisher = "bbc"; }); });
  breaks("only news", "isn't the news", (e) => { e.stories[0].sources.forEach((x, i) => { x.publisher = i % 2 ? "bbc" : "lbc"; }); });
  breaks("nothing recent", "nothing from the last", (e) => { e.stories[0].sources.forEach((x) => { x.date = "2026-11-02"; }); });
  breaks("a source from the future", "published after we read it", (e) => { e.stories[0].sources[0].date = "2027-02-01"; });
  breaks("an address that isn't the publisher's", "isn't an address of", (e) => { e.stories[0].sources[0].url = "https://psni.police.uk.example.com/news"; });
  breaks("a look-alike address", "isn't an address of", (e) => { e.stories[0].sources[0].url = "https://www.which.co.uk@evil.example/x"; });
  breaks("a fact with no such source", "points at a source that isn't there", (e) => { e.stories[0].facts[0].from = ["nobody"]; });
  breaks("a source nothing uses", "nothing in the story uses this source", (e) => { e.stories[0].sources.push({ ...structuredClone(e.stories[1].sources[0]), id: "spare", publisher: "age-uk", url: "https://www.ageuk.org.uk/x" }); });
  breaks("a card with only a news source", "has only a news source", (e) => { e.also[0].source.publisher = "lbc"; e.also[0].source.url = "https://www.lbc.co.uk/x"; });
  breaks("an old card", "is older than", (e) => { e.also[0].source.date = "2026-10-01"; });
  breaks("a deadline its source doesn't give", "the date", (e) => { e.ahead[1].when = "30 January"; });

  // Dates of the edition itself
  breaks("a week that starts on a Tuesday", "isn't a Monday", (e) => { e.week = "2026-12-29"; });
  breaks("sources read weeks ago", "the sources were read", (e) => { e.checked = "2026-12-01"; });

  // Wording
  breaks("“safe”", "says “safe”", word("Your bank app is safe."));
  breaks("“safely”", "says “safe”", word("Do it safely."));
  breaks("a promise", "promises too much", word("This always works."));
  breaks("a big claim", "a big claim", word("Millions of people get these."));
  breaks("a dash", "has a dash", word("It looks real — it isn't."));
  breaks("blame", "blames the victim", word("People fell for it."));
  breaks("a web address", "has a web address", word("Go to www.which.co.uk now."));
  breaks("a long sentence", "a sentence of", word(`${"very ".repeat(26)}long.`));

  // The example
  const example = (text: string) => (e: Edition) => { e.stories[0].example.text = text; };
  breaks("marks out of order", "marks 1, 2 and 3", example("{2|One} {1|two} {3|three} and more."));
  breaks("a missing mark", "marks 1, 2 and 3", example("{1|One} {2|two} and nothing more."));
  breaks("a real bank in the example", "real name", example("{1|Hello from Barclays.} {2|Move it} {3|now}."));
  breaks("a real shop on top of the example", "real name", (e) => { e.stories[2].example.top = "Argos"; });
  breaks("a web address someone could own", "could be real", example("{1|Look at} {2|bank-help.co.uk} {3|now}."));
  breaks("a phone number", "number that could be real", example("{1|Ring} {2|020 7946 0999} {3|now}."));
  ok(problems({ ...copy(), stories: [first, first, good.stories[2]] }).some((p) => p.includes("same id")), "caught: the same story twice");

  // Not caught when it shouldn't be
  const fine = (name: string, text: string) => { const e = copy(); word(text)(e); ok(problems(e).length === 0, `allowed: ${name}`, problems(e).join()); };
  fine("“safe account” in quotes", "“Safe account” is the scammer's phrase.");
  fine("a safe word", "Ask for your safe word.");
  fine("our helplines", "Ring 159.");
}

// ---------- The shape ----------
{
  const bad = (name: string, change: (e: Record<string, unknown> & Edition) => void) => {
    const e = copy() as Record<string, unknown> & Edition;
    change(e);
    let threw = false;
    try { readEdition(e); } catch { threw = true; }
    ok(threw, `refused: ${name}`);
  };
  bad("a story with no sources", (e) => { e.stories[0].sources = []; });
  bad("four stories", (e) => { e.stories.push(e.stories[0]); });
  bad("a quote longer than we may copy", (e) => { e.stories[0].sources[0].quotes = ["x".repeat(126)]; });
  bad("a source with no quote", (e) => { e.stories[0].sources[0].quotes = []; });
  bad("a javascript address", (e) => { e.stories[0].sources[0].url = "javascript:alert(1)"; });
  bad("a plain http address", (e) => { e.stories[0].sources[0].url = "http://www.psni.police.uk/x"; });
  bad("a publisher we don't know", (e) => { (e.stories[0].sources[0] as { publisher: string }).publisher = "my-blog"; });
  bad("a field we don't know", (e) => { e.extra = "x"; });
  bad("a broken rule", (e) => { e.week = "2026-12-29"; });
}

// ---------- Figures, on their own ----------
{
  const src = (q: string) => [{ ...good.stories[0].sources[0], date: "2026-12-23", quotes: [q] }];
  ok(unsupportedNumbers("They took £800,000.", src("more than £800,000 was taken")).length === 0, "numbers: the same figure passes");
  ok(unsupportedNumbers("They took £800.", src("more than £800,000 was taken")).join() === "£800", "numbers: part of a figure doesn't");
  ok(unsupportedNumbers("They took 800,000.", src("more than £800,000 was taken")).length === 1, "numbers: pounds and plain numbers differ");
  ok(unsupportedNumbers("On 23 December, they rang.", src("nothing about the date")).length === 0, "numbers: the day it was published passes");
  ok(unsupportedNumbers("On 24 December, they rang.", src("nothing about the date")).join() === "24 December", "numbers: another day doesn't");
  ok(unsupportedNumbers("They took £1,590.", src("no figure here")).join() === "£1,590", "numbers: a helpline inside a figure doesn't hide it");
}

// ---------- Publishers ----------
{
  const all = Object.entries(PUBLISHERS);
  ok(all.every(([, p]) => p.hosts.length && p.hosts.every((h) => /^[a-z0-9.-]+\.[a-z]+$/.test(h))), "publishers: every one has plain addresses");
  ok(all.every(([, p]) => p.kind !== "news" || !p.hosts.some((h) => h.endsWith(".gov.uk") || h.endsWith(".police.uk"))), "publishers: no news site has an official address");
  ok(all.every(([, p]) => p.kind === "news" || !p.hosts.some((h) => /yahoo|aol/.test(h))), "publishers: reprints only ever count as news");
}

// ---------- Checking a page has our quote ----------
{
  const html = `<html><script>var a="hidden words here"</script><p>Losses came to <strong>&pound;18.3&nbsp;million</strong>, it&#8217;s <a href="/x">said</a>.</p><!-- in a comment --><p>Next</p></html>`;
  ok(missing(["£18.3 million, it’s said"], html).length === 0, "verify: finds words split by links and codes");
  ok(missing(["£18.4 million"], html).length === 1, "verify: one digit out is missing");
  ok(missing(["hidden words here"], html).length === 1, "verify: code on the page isn't words");
  ok(missing(["in a comment"], html).length === 1, "verify: nor is a hidden comment");
  ok(!pageText(html).includes("said.next"), "verify: paragraphs don't run together");
  ok(flat("  Don’t\u00a0 “do” it ") === `don't "do" it`, "verify: quotes and spaces are levelled");
}

// ---------- The example's marks ----------
{
  ok(JSON.stringify(pieces("a {1|b c}. d")) === JSON.stringify([{ text: "a " }, { text: "b c", sign: 1 }, { text: ". d" }]), "marks: split");
  ok(plain("a {1|b c}. d") === "a b c. d", "marks: and joined again");
}

// ---------- The lock ----------
void (async () => {
  const env = process.env as Record<string, string | undefined>;
  const before = { ...env };
  const locked = async () => { try { return !(await canReadAll()); } catch { return true; } }; // no request here, so no session
  env.VERCEL_ENV = "production"; env.RADAR_UNLOCK = "1"; env.NODE_ENV = "production";
  ok(await locked(), "lock: the test switch does nothing on the live site");
  env.VERCEL_ENV = "preview"; delete env.RADAR_UNLOCK;
  ok(!(await locked()), "lock: a preview shows the whole draft");
  Object.assign(env, before);
  if (!before.VERCEL_ENV) delete env.VERCEL_ENV;
  if (!before.NODE_ENV) delete env.NODE_ENV;

  const files = [...walk("app"), ...walk("lib")].filter((f) => /\.tsx?$/.test(f));
  const client = files.filter((f) => /^\s*"use client"/m.test(readFileSync(f, "utf8")));
  ok(client.every((f) => !/radar\/(?:editions|rules)|radar\/.*\.json/.test(readFileSync(f, "utf8"))), "lock: no browser code loads the editions");
  const view = readFileSync("app/radar/view.tsx", "utf8");
  ok(view.includes("fallback={<Radar edition={edition} all={false} />}"), "lock: what's ready first is the free part");
  ok(/matcher[\s\S]*\/radar\/:path\*/.test(readFileSync("proxy.ts", "utf8")), "lock: people stay signed in on /radar");

  // ---------- The email ----------
  const o = { site: "https://hookline.example", stop: "https://hookline.example/radar/stop?key=abc" };
  const full = radarEmail(good, { ...o, all: true });
  const free = radarEmail(good, { ...o, all: false });
  const [one, two, three] = good.stories;
  for (const [name, m] of [["full", full], ["free", free]] as const) {
    const links = [...m.html.matchAll(/href="([^"]*)"/g)].map((x) => x[1].replaceAll("&#38;", "&"));
    ok(links.length > 1 && links.every((l) => l.startsWith(`${o.site}/`)), `email (${name}): every link is to our own site`, links.join(" "));
    ok((m.text.match(/https?:\/\/\S+/g) ?? []).every((l) => l.startsWith(`${o.site}/`)), `email (${name}): in the plain version too`);
    ok(links.includes(o.stop) && m.text.includes(o.stop), `email (${name}): can be stopped from the email`);
    ok(!/<img|<script|<iframe|<form|javascript:|url\(/i.test(m.html), `email (${name}): no pictures, forms or trackers`);
    ok(Buffer.byteLength(m.html) < 95_000, `email (${name}): short enough that Gmail shows all of it`);
    ok(m.subject.length <= 70 && !/[!]|urgent|act now/i.test(m.subject), `email (${name}): a calm, short subject`, m.subject);
    ok([...m.html.matchAll(/font-size:(\d+)px/g)].every((x) => Number(x[1]) >= 16 || x[1] === "0"), `email (${name}): nothing in small print`);
    ok(m.html.includes("never ask for your password"), `email (${name}): says what we never ask for`);
    ok(m.html.includes("28 December 2026") && m.text.includes(good.share), `email (${name}): has the week and the family message`);
  }
  ok(full.html.includes("Premier") === /Premier/.test(two.facts.slice(0, 2).map((f) => f.text).join()) && [two, three].every((s) => full.text.includes(s.todo[0])), "email: a plan gets all three");
  ok([two, three].every((s) => !free.html.includes(s.todo[0].slice(0, 18)) && !free.text.includes(s.todo[0])) && free.text.includes(one.todo[0]), "email: without one, only the first");
  ok(good.also.every((s) => !free.text.includes(s.text)), "email: nor the rest");

  const nasty = copy();
  nasty.stories[0].facts[0].text = `<img src=x onerror="alert(1)"> & 'more'`;
  nasty.share = `"><script>alert(1)</script>`;
  const n = radarEmail(nasty, { ...o, all: true }).html;
  ok(!/<img|<script/i.test(n) && n.includes("&#60;img"), "email: words can't become code");
  for (const [name, bad] of [["an http site", { ...o, site: "http://hookline.example" }], ["somebody else's stop link", { ...o, stop: "https://evil.example/stop" }], ["a site that looks like ours", { ...o, stop: "https://hookline.example.evil.example/stop" }], ["code in an address", { ...o, stop: `https://hookline.example/"onclick=x` }]] as const) {
    let threw = false;
    try { radarEmail(good, { ...bad, all: true }); } catch { threw = true; }
    ok(threw, `email: refuses ${name}`);
  }

  ok(Object.keys(WAYS).length === 5, "radar: five ways a scam reaches you");
  console.log(failed ? `\n${failed} failed, ${passed} passed` : `All ${passed} Scam Radar tests passed`);
  process.exit(failed ? 1 : 0);
})();
