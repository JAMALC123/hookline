// Offline checks for the Spot the Scam screens (plan step 3.4). Run: npm run check:spot-ui
import { readdirSync, readFileSync } from "node:fs";
import { MAX_REPLY_CHARS } from "../lib/spot/engine";
import { CHECKED, FACTS } from "../lib/spot/facts";
import { allDrills } from "../lib/spot/scenario";
import { addPlay, dayOf, parseProgress, recordPlay, type Store } from "../lib/spot/progress";
import type { DrillResult } from "../lib/spot/engine";
import { forVoice, pickVoice, readingMs, sentences, spokenDigits, spokenReply, VOICE_DRILLS } from "../lib/spot/voice";
import { findRealDetails } from "../lib/spot/tripwire";
import { ACTIONS, EMOJI, canRetry, markQuotes, overText, pickNext, scoreText, streakText, CHANNEL_LABEL, OFFLINE, REPLY_MAX, splitHelplines, splitLinks, TEASER, typingMs } from "../lib/spot/ui";

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `\n        ${detail}`}`);
}
const links = (s: string) => splitLinks(s).filter((p) => p.link).map((p) => p.text);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// 1. The browser's copies of server facts match the server's.
const drills = [...allDrills().values()];
check("reply limit matches the engine", REPLY_MAX === MAX_REPLY_CHARS);
check("every drill has a menu line", drills.every((d) => TEASER[d.id]) && Object.keys(TEASER).length === drills.length);

// 2. Fake links: found, whole, and never invented.
const parcel = drills.find((d) => d.id === "parcel-fee")!;
check("parcel opening has one link", same(links(parcel.opening), ["larkway-redelivery.example/uk"]), links(parcel.opening).join());
check("full stop after a link is not part of it", same(links("Go to https://a-b.example/x. Now"), ["https://a-b.example/x"]));
check("email addresses are not links", links("Write to help@larkway.example today").length === 0);
check("other domains are not links", links("See larkway.com or for example this").length === 0);
for (const d of drills) check(`${d.id}: splitting keeps every character`, splitLinks(d.opening).map((p) => p.text).join("") === d.opening);
for (const d of drills.filter((x) => x.openingAction === "Tap link")) check(`${d.id}: opening shows a link to tap`, links(d.opening).length === 1);

// 3. Helplines: real numbers can be tapped, nothing else.
const help = splitHelplines("Call 159. Report Fraud on 0300 123 2040 (101 in Scotland). Forward texts to 7726.");
check("helplines become phone links", same(help.flatMap((p) => p.tel ?? []), ["159", "03001232040", "101"]));

// 4. Errors and pace.
check("a timeout keeps the drill going, an expired drill restarts", canRetry("timeout") && canRetry("offline") && !canRetry("expired") && !canRetry("bad_request"));
check("typing time stays between 0.7 and 2 seconds", typingMs("") === 700 && typingMs("x".repeat(600)) === 2_000);

// 5. The debrief's words and marks.
const marks = (t: string, q: string[]) => markQuotes(t, q).map((p) => (p.mark ? `[${p.text}]` : p.text)).join("");
check("marks one quote", marks("Pay £1.45 now", ["£1.45"]) === "Pay [£1.45] now");
check("same quote twice is one mark", marks("a link here", ["link", "link"]) === "a [link] here");
check("overlapping quotes join up", marks("within 12 hrs or else", ["within 12 hrs", "12 hrs or"]) === "[within 12 hrs or] else");
check("a quote inside another adds nothing", marks("within 12 hrs or else", ["within 12 hrs", "12"]) === "[within 12 hrs] or else");
check("no quotes, no marks, nothing lost", marks("Hi <b>Mum</b>", ["", "nope"]) === "Hi <b>Mum</b>");
check("an early win isn't scored as a fail", scoreText("win", { spotted: 0, outOf: 4 }) === "4 signs came up. You didn't need to name them to win.");
check("no score when nothing came up", scoreText("win", { spotted: 0, outOf: 0 }) === null);
check("signs in their last message: the score says what it counts", scoreText("win", { spotted: 4, outOf: 4 }, 1) === "You spotted all 4 signs that came up before your last reply.");
check("a winner isn't shown a poor mark", scoreText("win", { spotted: 3, outOf: 6 }) === "You caught 3 signs, and that was enough." && scoreText("win", { spotted: 1, outOf: 2 }) === "You caught 1 sign, and that was enough.");
check("part and full scores", scoreText("loss", { spotted: 2, outOf: 5 }) === "You spotted 2 of the 5 signs that came up." && scoreText("win", { spotted: 3, outOf: 3 }) === "You spotted all 3 signs that came up.");

const free = [{ id: "hi-mum", title: "H" }, { id: "parcel-fee", title: "P" }];
const paid = { id: "safe-account", title: "S", why: "w" };
check("a locked next drill gives way to an unbeaten free one", ((n) => n.id === "parcel-fee" && !n.locked)(pickNext("hi-mum", paid, free, ["hi-mum"])));
check("free drills all beaten: the locked one is shown", ((n) => n.id === "safe-account" && n.locked)(pickNext("hi-mum", paid, free, ["hi-mum", "parcel-fee"])));
check("never offers the drill just played", pickNext("hi-mum", paid, free, ["parcel-fee"]).id === "safe-account");
check("the drill file's choice wins when it's open", pickNext("parcel-fee", { id: "hi-mum", title: "H", why: "w" }, free, ["hi-mum"]).id === "hi-mum");

// 6. The streak.
const d1 = addPlay(null, "parcel-fee", false, "2026-12-31");
const d2 = addPlay(d1, "hi-mum", true, "2027-01-01");
check("first play is day 1, a loss still counts", d1.days === 1 && d1.beaten.length === 0);
check("the next day adds one, across new year", d2.days === 2 && d2.best === 2 && same(d2.beaten, ["hi-mum"]));
check("the same day twice changes nothing", same(addPlay(d2, "hi-mum", true, "2027-01-01"), d2));
check("a missed day starts again, the best stays", ((p) => p.days === 1 && p.best === 2)(addPlay(d2, "hi-mum", false, "2027-01-03")));
check("a clock put back doesn't add days", addPlay(d2, "hi-mum", false, "2026-12-30").days === 1);
check("clocks going forward doesn't skip a day", addPlay({ last: "2027-03-28", days: 4, best: 4, beaten: [] }, "x", false, "2027-03-29").days === 5);
check("day is the player's own day", dayOf(new Date(2027, 0, 5, 23, 59)) === "2027-01-05");
for (const bad of [null, "", "{", "[]", "5", '{"last":"soon","days":1,"best":1,"beaten":[]}', '{"last":"2026-12-22","days":-1,"best":1,"beaten":[]}', '{"last":"2026-12-22","days":1e9,"best":1,"beaten":[]}', '{"last":"2026-13-45","days":1,"best":1,"beaten":[]}'])
  check(`odd saved data is ignored: ${bad}`, parseProgress(bad) === null);
check("odd drill ids are dropped", same(parseProgress('{"last":"2026-12-22","days":1,"best":1,"beaten":["hi-mum","<script>",7,"hi-mum"]}')?.beaten, ["hi-mum"]));
const box = new Map<string, string>();
const mem: Store = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => void box.set(k, v) };
const res = (outcome: DrillResult["outcome"], reason: DrillResult["reason"]) => ({ outcome, reason, headline: "CANARY", detail: "CANARY", score: { spotted: 0, outOf: 0 }, turns: 1, seconds: 1 }) satisfies DrillResult;
check("stopped or broken drills don't count", !recordPlay(res("stopped", "distress"), "hi-mum", mem) && !recordPlay(res("unfinished", "engine_problem"), "hi-mum", mem) && box.size === 0);
recordPlay(res("win", "spotted_it"), "hi-mum", mem);
check("only a date, counts and drill ids are saved", box.size === 1 && same(Object.keys(JSON.parse([...box.values()][0])).sort(), ["beaten", "best", "days", "last"]) && ![...box.values()][0].includes("CANARY"));
const broken: Store = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
check("blocked storage never breaks the ending", recordPlay(res("win", "spotted_it"), "hi-mum", broken)?.days === 1);
const quick = new Map<string, string>();
const quickPlay = recordPlay({ ...res("win", "walked_away"), turns: 0 }, "hi-mum", { getItem: (k) => quick.get(k) ?? null, setItem: (k, v) => void quick.set(k, v) });
check("blocking before a single reply doesn't tick the drill off", quickPlay?.days === 1 && quickPlay.beaten.length === 0);
check("streak words", streakText({ days: 3, beaten: ["a"] }, 10) === "3 days in a row · 1 of 10 drills beaten");

// 6b. The screens feel like a phone: no clock, no box for the link, no "you can just block them".
const read = (f: string) => readFileSync(`app/spot-the-scam/${f}`, "utf8");
check("nobody is hurried", !/out of time|secondsLeft|endsAt/.test(read("phone.tsx") + read("drill-player.tsx")));
check("the link has no box of its own", /onOpenLink\(p\.text\)/.test(read("phone.tsx")) && !/Tap link/.test(read("phone.tsx")));
check("the start screen asks for nothing", !/type="radio"|<select|<input/.test(read("before-you-start.tsx")));
check("every drill has its own emoji", new Set(drills.map((d) => EMOJI[d.id])).size === drills.length && drills.every((d) => EMOJI[d.id]));
check("no game buttons in the chat", !/ActionButton|ACTIONS|moves/.test(read("phone.tsx")));
check("every action has words for the player", drills.every((d) => d.actions.every((a) => ACTIONS[a])));
check("the start screen doesn't give the way out", !/block|hang up/i.test(read("before-you-start.tsx")) && /Never type real card numbers/.test(read("before-you-start.tsx")));
for (const d of drills) {
  const words = (s: string) => s.split(/\s+/).length;
  check(`${d.id}: short enough to read`, [d.details.remember, d.details.other?.remember ?? ""].every((l) => words(l) <= 13) && [d.debrief.whyItWorks, d.details.other?.whyItWorks ?? ""].every((l) => words(l) <= 26) && d.debrief.realLife.filter((l) => !/^If you (already|entered|shared)/.test(l)).length <= 3 && d.debrief.realLife.length <= 5 && d.debrief.realLife.filter((l) => !/^If you (already|entered|shared)/.test(l)).every((l) => words(l) <= 20) && words(d.debrief.nextDrill) <= 12, [d.debrief.whyItWorks, ...d.debrief.realLife].map((l) => words(l)).join());
}

// 6c. "How common is this scam?": short, a named and dated source under each fact, no claim the source can't carry.
const SOURCE_HOSTS = ["www.ofcom.org.uk", "www.ukfinance.org.uk", "www.gov.uk", "www.which.co.uk", "neighbourhoodalert.co.uk", "www.interpol.int", "gasa.org"];
check("every drill has a note, and only drills do", same(Object.keys(FACTS).sort(), drills.map((d) => d.id).sort()));
check("the figures have a checked date", /^\d{4}-\d\d-\d\d$/.test(CHECKED));
for (const [id, note] of Object.entries(FACTS)) {
  const words = (s: string) => s.split(/\s+/).length;
  check(`${id}: one UK fact, then one worldwide`, same(note.facts.map((f) => f.where), ["In the UK", "Around the world"]));
  check(`${id}: the note is short`, note.facts.every((f) => words(f.text) <= 34) && words(note.pattern) <= 20, note.facts.map((f) => words(f.text)).join());
  check(`${id}: the pattern reads the same way`, note.pattern.includes(", but the pattern stays the same: "));
  check(`${id}: every source is explained, dated and on a known site`, note.facts.every(({ source: s }) => s.name && s.who && /\b20\d\d\b/.test(s.date) && s.url.startsWith("https://") && SOURCE_HOSTS.includes(new URL(s.url).hostname)));
  // Only Ofcom's survey of all UK mobile users supports "millions of people".
  check(`${id}: "millions of people" only with Ofcom's survey`, note.facts.every((f) => !/millions of people/i.test(f.text) || (/mobile users/.test(f.text) && f.source.name === "Ofcom")));
  check(`${id}: never claims "these exact scams", and never says "safe"`, !/\bexact\b|\bsafe(ly|ty)?\b/i.test(note.facts.map((f) => f.text).join() + note.pattern));
}

// 6d. The ending is easy to follow (first friend's game, 26 Dec).
const end = read("drill-end.tsx");
check("every sign is on screen, none behind a fold", /\{signs\.map\(/.test(end) && !/SHOWN|signs\.slice/.test(end));
check("the replies left stand out", /data-testid="replies-left"[^>]*font-bold/.test(read("phone.tsx")) && /repliesLeft=\{/.test(read("voice-call.tsx")));
check("both screens say why the drill stopped", [read("phone.tsx"), read("voice-call.tsx")].every((s) => s.includes("overText(s.result!.reason")));
check("spotting it early explains the spare replies", overText("spotted_it", 5) === "You spotted the scam, so you win! You didn't need your last 5 replies." && overText("spotted_it", 1).endsWith("last reply.") && overText("spotted_it", 0) === "You spotted the scam, so you win!");
/** Long sentences are what people had to read twice. */
const longest = (s: string) => Math.max(...s.replace(/"[^"]*"/g, "quote").split(/(?<=[.?!:])\s+/).map((x) => x.split(/\s+/).length));
for (const d of drills) {
  const all = [d.details.remember, d.debrief.whyItWorks, d.debrief.nextDrill, ...(d.details.other ? [d.details.other.remember, d.details.other.whyItWorks] : []), ...d.debrief.realLife, ...Object.values(d.details.why).map((w) => w.text), ...d.details.triedNext.map((t) => t.text), ...d.details.ifReal.map((t) => t.text), ...FACTS[d.id].facts.map((f) => f.text)];
  const long = all.filter((t) => longest(t) > 22);
  check(`${d.id}: no sentence over 22 words on the ending`, !long.length, long.join("\n        "));
}

// 7. The screens' source: no injected HTML, nothing kept in the browser, no real links from AI text, never "safe".
const DIR = "app/spot-the-scam";
const files = readdirSync(DIR, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"));
for (const f of files) {
  const src = readFileSync(`${DIR}/${f}`, "utf8").replace(/^\s*\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
  check(`${f}: no broken apostrophes`, !/(?<!&)apos;/.test(src));
  check(`${f}: no injected HTML`, !/dangerouslySetInnerHTML|innerHTML/.test(src));
  check(`${f}: keeps nothing in the browser`, !/localStorage|sessionStorage|document\.cookie|indexedDB/.test(src));
  // The streak is the one thing kept, and only lib/spot/progress.ts may touch it.
  // Besides those, only the sources in lib/spot/facts.ts, in a new tab.
  check(`${f}: only links to our own helplines and our sources`, !/<a[\s>]/.test(src.replace(/<a key=\{i\} href=\{`tel:\$\{p\.tel\}`\}/g, "").replace('<a href={source.url} target="_blank" rel="noopener noreferrer"', "")));
  check(`${f}: never says "safe"`, !/\bsafe(ly|ty)?\b/i.test(src.replace(/safe-area-inset/g, "")));
}
check('our words never say "safe"', ![...Object.values(TEASER), ...Object.values(CHANNEL_LABEL), OFFLINE].some((t) => /\bsafe/i.test(t)));

// 7. Voice calls: subtitles, spoken digits and the choice of voice.
check("every call drill has a voice, and only those", same(Object.keys(VOICE_DRILLS).sort(), drills.filter((d) => d.channel === "call").map((d) => d.id).sort()));
check("references are read out one character at a time", forVoice("My ID is HB-4471, about £1,140.") === "My ID is H B, 4 4 7 1, about £1,140.");
check("subtitles split into sentences", same(sentences("Lovely. It's £19.99 today! Is that OK?"), ["Lovely.", "It's £19.99 today!", "Is that OK?"]));
for (const id of Object.keys(VOICE_DRILLS)) {
  const { opening } = drills.find((d) => d.id === id)!;
  check(`${id}: subtitles keep every word`, sentences(opening).join(" ") === opening.replace(/\s+/g, " "));
}
check("a short line stays up long enough to read", readingMs("Hi") >= 1_500);
check("spoken digits become digits", spokenDigits("it's one two double three oh") === "it's 12330");
check("everyday numbers are left alone", ["one or two", "I've got two", "three four", "£19.99 and £380", "no one told me"].every((t) => spokenDigits(t) === t));
check("a card number said out loud trips the tripwire", findRealDetails(spokenReply("it's four two four two four two four two four two four two four two four two")) === "card_number");
check("a code said out loud trips the tripwire", findRealDetails(spokenReply("the code is four eight one nine two six")) === "code");
check("a long speech is cut to the reply limit", [...spokenReply("word ".repeat(300))].length === REPLY_MAX);
const v = (name: string, lang = "en-GB", localService = true) => ({ name, lang, localService });
check("picks a British woman's voice for Karen", pickVoice([v("Google US English", "en-US"), v("Google UK English Male"), v("Google UK English Female")], "female")?.name === "Google UK English Female");
check("picks a British man's voice for Daniel", pickVoice([v("Google UK English Female"), v("Google UK English Male")], "male")?.name === "Google UK English Male");
check("prefers a natural voice", pickVoice([v("Microsoft Hazel"), v("Microsoft Sonia Online (Natural)")], "female")?.name === "Microsoft Sonia Online (Natural)");
check("no English voice: the browser decides", pickVoice([v("Anna", "de-DE")], "female") === null);

console.log(`\n${passed}/${passed + failed} passed`);
if (failed) process.exit(1);
