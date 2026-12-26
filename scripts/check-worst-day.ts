// Offline checks for the worst-day plan (plan step 4.3). Run: npm run check:worst-day
// They catch slips in the wording and in the numbers. They can't tell whether a rule has changed: re-read the sources.
import { readFileSync } from "node:fs";
import { CHECKED, GUIDES, NUMBERS, SOURCES, STEPS, WHEN, checkedText, splitNumbers, type Line } from "../lib/worst-day";

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `\n        ${detail}`}`);
}
const none = (name: string, bad: string[]) => check(name, bad.length === 0, bad.join("\n        "));

const words = (l: Line) => [l.do, l.more ?? "", l.link?.text ?? ""].filter(Boolean);
const lines = GUIDES.flatMap((g) => g.steps.flatMap((s) => s));
const all = [...new Set([...STEPS, ...GUIDES.flatMap((g) => [g.title, g.who, g.first]), ...lines.flatMap(words)])];
const step = (id: string, n: number) => GUIDES.find((g) => g.id === id)!.steps[n - 1].flatMap(words).join(" ");
const everyGuide = (n: number, find: string) => GUIDES.filter((g) => !step(g.id, n).includes(find)).map((g) => `${g.id}: "${find}" missing from step ${n}`);

// 1. Shape.
check("seven guides, no two the same", GUIDES.length === 7 && new Set(GUIDES.map((g) => g.id)).size === 7);
none("every guide has all seven steps", GUIDES.filter((g) => g.steps.length !== STEPS.length || g.steps.some((s) => !s.length)).map((g) => g.id));
check("every step is shown once, in order", WHEN.flatMap((w) => w.steps).join() === STEPS.map((_, i) => i).join());
none("no line twice in one guide", GUIDES.filter((g) => new Set(g.steps.flat().map((l) => l.do)).size !== g.steps.flat().length).map((g) => g.id));

// 2. Easy to read when upset: short sentences, one short action, not too many of them.
const sentences = (t: string) => t.split(/(?<=[.?!][”]?)\s+/);
none("no sentence over 20 words", all.flatMap(sentences).filter((s) => s.split(/\s+/).length > 20));
none("the bold part is at most 14 words", lines.filter((l) => l.do.split(/\s+/).length > 14).map((l) => l.do));
none("at most 7 lines in a step", GUIDES.flatMap((g) => g.steps.flatMap((s, i) => (s.length > 7 ? [`${g.id} step ${i + 1}: ${s.length}`] : []))));

// 3. Numbers: only the ones we checked, and each one can be tapped.
const known = Object.keys(NUMBERS);
const digits = (t: string) => t.match(/(?<![£\d,])\b\d[\d ]*\d\b(?!,\d)/g) ?? [];
const RULES = ["13", "35", "24", "75"]; // months, days, hours, the section of the law
none("only checked phone numbers appear", all.flatMap((t) => digits(t).filter((n) => !known.includes(n) && !RULES.includes(n)).map((n) => `${n} in: ${t}`)));
none("every checked number is used", known.filter((n) => n !== "999" && !all.some((t) => t.includes(n))));
none("a number's link dials that number", known.filter((n) => NUMBERS[n] && NUMBERS[n] !== n.replace(/ /g, "")));
const tel = (t: string) => splitNumbers(t).flatMap((p) => p.tel ?? []).join();
check("numbers become phone links", tel("Call 159, 0300 123 2040 or 101. Text 7726.") === "159,03001232040,101");
check("sums and other digits don't", tel("£159 or 1010 or £85,000 in 13 months") === "");
none("splitting keeps every character", all.filter((t) => splitNumbers(t).map((p) => p.text).join("") !== t));

// 4. The advice that must be in every guide.
none("bank: 159 and the number on the card", [...everyGuide(2, "159"), ...everyGuide(2, "the back of your card"), ...everyGuide(2, "159 never calls you")]);
none("report: all four nations", [...everyGuide(4, "0300 123 2040"), ...everyGuide(4, "Scotland: call the police on 101"), ...everyGuide(4, "Northern Ireland")]);
none("refund: the ombudsman, and the second scam", [...everyGuide(5, "0800 023 4567"), ...everyGuide(5, "That's another scam")]);
none("support: Victim Support and Samaritans", [...everyGuide(7, "0808 168 9111"), ...everyGuide(7, "116 123")]);

// 5. No promises we can't keep.
none("the £85,000 rule always says 'usually'", all.filter((t) => t.includes("£85,000") && !t.includes("usually")));
none("no promise of a refund", all.filter((t) => /\b(?:will|must|always|guaranteed?)\b[^.]*\b(?:refund|money back)/i.test(t)));
none('"safe" only as in "safe word"', all.filter((t) => /\bsafe(?! word)(?:ly|ty)?\b/i.test(t)));

// 6. Links go only where we chose, and our own name stays out of the words.
const HOSTS = ["www.reportfraud.police.uk", "www.cifas.org.uk", "stopncii.org"];
none("links in the steps", lines.flatMap((l) => (l.link ? [l.link.url] : [])).filter((u) => (u.startsWith("/") ? !GUIDES.some((g) => u.split("#")[0] === `/scammed/${g.id}`) : !u.startsWith("https://") || !HOSTS.includes(new URL(u).host))));
none("sources are https", SOURCES.filter((s) => !s.url.startsWith("https://")).map((s) => s.url));
const files = ["lib/worst-day.ts", "app/scammed/page.tsx", "app/scammed/parts.tsx", "app/scammed/[guide]/page.tsx"].map((f) => [f, readFileSync(f, "utf8")] as const);
none("the product name isn't in these files", files.filter(([, t]) => /hookline/i.test(t)).map(([f]) => f));
none("no injected HTML, no browser code", files.filter(([, t]) => /dangerouslySetInnerHTML|"use client"/.test(t)).map(([f]) => f));

// 7. The date on the page.
check("date reads as a date", checkedText("2026-12-26") === "26 December 2026");
const age = (Date.now() - Date.parse(CHECKED)) / 86_400_000;
if (age > 183) console.log(`\nNOTE  The sources were last read ${Math.floor(age)} days ago. Read them again (docs/worst-day.md).`);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
