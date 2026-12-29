// The Scam Radar's honesty rules, in code (docs/scam-radar.md). They run on every build (editions.ts), so an edition
// that breaks one can't go live. They catch slips. They can't tell whether a source is right: that's what the reading is for.
import { NUMBERS } from "../worst-day";
import { daysBetween, dayText, pieces, plain, shortWords, storyWords, type Edition, type Fact, type Short, type Source } from "./edition";
import { PUBLISHERS } from "./publishers";

/** One of this week's three needs news this fresh. */
export const FRESH_DAYS = 14;
/** "Still going round" can't be older than this. */
export const STILL_DAYS = 45;
/** Every source is opened and read this close to the week it's for. */
const READ_FROM = -3;
const READ_TO = 6;
const MAX_WORDS_IN_SENTENCE = 24;

const kind = (s: Source) => PUBLISHERS[s.publisher].kind;
const plainQuotes = (t: string) => t.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');

// ---------- Numbers ----------

const MONTH = "January|February|March|April|May|June|July|August|September|October|November|December";
const DAY_RE = new RegExp(`\\b\\d{1,2} (?:${MONTH})\\b`, "g");
/** £800,000 · 18.3 · 79 · 99p's 99. Commas inside and the £ are kept, so £100 and 100 are different claims. */
const NUMBER_RE = /£?\d+(?:[.,]\d+)*/g;
const HELPLINES = Object.keys(NUMBERS);

/** Every figure in our words that isn't in the sources' own words. */
export function unsupportedNumbers(text: string, sources: Source[]): string[] {
  const quoted = sources.flatMap((s) => s.quotes).join(" \n ");
  const have = new Set(quoted.match(NUMBER_RE) ?? []);
  const bad: string[] = [];
  let rest = text;
  for (const n of [...HELPLINES].sort((a, b) => b.length - a.length)) rest = rest.replaceAll(new RegExp(`(?<![\\d£,.])${n}(?![\\d,]|\\.\\d)`, "g"), " ");
  for (const d of rest.match(DAY_RE) ?? []) if (!quoted.includes(d) && !sources.some((s) => s.date && dayText(s.date) === d)) bad.push(d);
  rest = rest.replace(DAY_RE, " ");
  for (const n of rest.match(NUMBER_RE) ?? []) if (!have.has(n)) bad.push(n);
  return bad;
}

// ---------- Wording ----------

/** What our own words may never say, and why. */
const NEVER: [RegExp, string][] = [
  [/(?<!“)\bsafe(?:ly|ty)?\b(?! word)/i, "says “safe”"],
  [/\b(?:guaranteed?|100%|foolproof|always works)\b/i, "promises too much"],
  [/(?<!\d )\bmillions?\b|\b(?:thousands|hundreds|everyone|soaring|epidemic|tidal wave)\b/i, "a big claim: give the figure and its source"],
  [/[—–]/, "has a dash: use a full stop or a comma"],
  [/\b(?:stupid|gullible|fell for|naive)\b/i, "blames the victim"],
  [/https?:|www\./i, "has a web address in the words"],
];

function wordingProblems(text: string): string[] {
  const out = NEVER.flatMap(([re, why]) => re.exec(text)?.slice(0, 1).map((hit) => `${why} (${hit})`) ?? []);
  for (const s of text.split(/(?<=[.?!][”"]?)\s+/)) {
    const n = s.split(/\s+/).length;
    if (n > MAX_WORDS_IN_SENTENCE) out.push(`a sentence of ${n} words`);
  }
  return out;
}

// ---------- One edition ----------

/** Everything wrong with an edition, in plain words. An empty list means it can go out. */
export function problems(e: Edition): string[] {
  const out: string[] = [];
  const say = (where: string, what: string) => out.push(`${where}: ${what}`);

  if (new Date(`${e.week}T12:00:00Z`).getUTCDay() !== 1) say("week", "isn't a Monday");
  const read = daysBetween(e.week, e.checked);
  if (read < READ_FROM || read > READ_TO) say("checked", `the sources were read ${read} days from the Monday it's for`);

  const checkSource = (where: string, s: Source) => {
    if (!PUBLISHERS[s.publisher].hosts.includes(new URL(s.url).hostname)) say(where, `${s.id}: ${new URL(s.url).hostname} isn't an address of ${PUBLISHERS[s.publisher].name}`);
    if (s.date && daysBetween(s.date, e.checked) < 0) say(where, `${s.id}: published after we read it`);
  };
  const checkWords = (where: string, words: string[], sources: Source[]) => {
    for (const w of words) {
      for (const p of wordingProblems(w)) say(where, `${p}: "${w}"`);
      for (const n of unsupportedNumbers(w, sources)) say(where, `${n} isn't in the words of its source: "${w}"`);
    }
  };

  const ids = e.stories.map((s) => s.id);
  if (new Set(ids).size !== ids.length) say("stories", "two have the same id");

  for (const s of e.stories) {
    const where = s.id;
    const byId = new Map(s.sources.map((x) => [x.id, x]));
    if (byId.size !== s.sources.length) say(where, "two sources have the same id");
    s.sources.forEach((x) => checkSource(where, x));

    // Two different publishers, and at least one that isn't the news.
    if (new Set(s.sources.map((x) => x.publisher)).size < 2) say(where, "needs two different publishers");
    if (!s.sources.some((x) => kind(x) !== "news")) say(where, "needs a source that isn't the news");
    if (!s.sources.some((x) => x.date && daysBetween(x.date, e.checked) <= FRESH_DAYS)) say(where, `nothing from the last ${FRESH_DAYS} days`);

    // Each fact stands on its own sources, not on the story's others.
    const facts: Fact[] = [...s.facts, ...s.real];
    for (const f of facts) {
      const from = f.from.flatMap((id) => byId.get(id) ?? []);
      if (from.length !== f.from.length) say(where, `points at a source that isn't there: "${f.text}"`);
      checkWords(where, [f.text], from);
    }
    const used = new Set(facts.flatMap((f) => f.from));
    const own = storyWords(s).filter((w) => !facts.some((f) => f.text === w));
    checkWords(where, own, s.sources);
    for (const x of s.sources) if (!used.has(x.id) && !own.some((w) => w.includes(PUBLISHERS[x.publisher].name))) say(where, `${x.id}: nothing in the story uses this source`);

    // The example is ours: invented names, addresses that can't exist, and one mark for each sign, in order.
    const example = `${s.example.sender} ${s.example.top ?? ""} ${plain(s.example.text)}`;
    const marks = pieces(s.example.text).flatMap((p) => p.sign ?? []);
    if (marks.join() !== "1,2,3") say(where, "the example needs marks 1, 2 and 3, in order");
    for (const a of example.match(/\b[\w-]+(?:\.[\w-]+)+\b/g) ?? []) if (!a.endsWith(".example") && /[a-z]/i.test(a)) say(where, `the example has a web address that could be real: ${a}`);
    if (REAL_NAMES.test(example)) say(where, `the example uses a real name: ${REAL_NAMES.exec(example)?.[0]}`);
    if (/\d{5,}/.test(example.replace(/[ -]/g, ""))) say(where, "the example has a number that could be real");
  }

  const checkShort = (where: string, s: Short, days: number) => {
    checkSource(where, s.source);
    if (kind(s.source) === "news") say(where, `"${s.title}" has only a news source`);
    if (!s.source.date || daysBetween(s.source.date, e.checked) > days) say(where, `"${s.title}" is older than ${days} days`);
    checkWords(where, shortWords(s), [s.source]);
  };
  e.also.forEach((s) => checkShort("also", s, STILL_DAYS));
  e.ahead.forEach((s) => {
    checkShort("ahead", s, 60);
    if (/\d/.test(s.when) && !plainQuotes(s.source.quotes.join(" ")).includes(s.when)) say("ahead", `the date "${s.when}" isn't in the words of its source`);
  });

  checkWords("share", [e.share], e.stories.flatMap((s) => s.sources));
  for (const c of e.changes ?? []) checkWords("changes", [c.text], e.stories.flatMap((s) => s.sources));
  return out;
}

/** Names people know, which an invented example must never use. Not every name: the reviewer checks too. */
const REAL_NAMES =
  /\b(?:Nationwide|Barclays|Lloyds|HSBC|NatWest|Santander|Halifax|Monzo|Starling|Revolut|TSB|Royal Mail|Evri|DPD|DHL|UPS|Yodel|Amazon|eBay|Vinted|PayPal|Apple|Google|Microsoft|WhatsApp|Facebook|Instagram|Netflix|Disney|HMRC|DVLA|DWP|NHS|gov\.uk|Premier Inn|Travelodge|Booking\.com|Airbnb|Tesco|Sainsbury'?s|Aldi|Lidl|Asda|Morrisons|Argos|Currys|Boots|M&S|Marks|Octopus|British Gas|EDF|Ovo|BT|Sky|Virgin|Vodafone|EE|O2|TfL)\b/i;
