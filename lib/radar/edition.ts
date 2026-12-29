// What one week's Scam Radar is made of (plan step 4.4, docs/scam-radar.md). Each edition is one file in radar/.
// The shape is checked here and the honesty rules in rules.ts. An edition that breaks either stops the site from building.
import { z } from "zod";
import { GUIDES } from "../worst-day";
import { PUBLISHERS, PUBLISHER_IDS } from "./publishers";

/** How a scam reaches you. The order is left to right on the radar. */
export const WAYS = {
  text: { short: "Texts", label: "By text or chat" },
  email: { short: "Email", label: "By email" },
  online: { short: "Online", label: "Online" },
  call: { short: "Calls", label: "By phone call" },
  door: { short: "Door", label: "At your door" },
} as const;
export type Way = keyof typeof WAYS;

/** Longer quotes are more than we need, and more than is fair to copy. */
export const MAX_QUOTE = 125;

const line = z.string().trim().min(3).max(320);
const day = z.iso.date();
const way = z.enum(Object.keys(WAYS) as [Way, ...Way[]]);

const source = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{2,30}$/),
  publisher: z.enum(PUBLISHER_IDS),
  title: line,
  url: z.url({ protocol: /^https$/ }),
  /** When it was published, or null for a standing advice page. */
  date: day.nullable(),
  /** The exact words we rely on. */
  quotes: z.array(z.string().min(10).max(MAX_QUOTE)).min(1).max(5),
});

/** One thing we say, and which of the story's sources it comes from. */
const fact = z.strictObject({ text: line, from: z.array(z.string()).min(1) });

const story = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{3,40}$/),
  title: z.string().min(10).max(60),
  by: way,
  /** What's clever about it, in one line. The one thing to remember, so it's said again at the end. */
  trick: z.string().min(20).max(90),
  facts: z.array(fact).min(2).max(4),
  /** Always our own words, with invented names. {1|words} marks what sign 1 is about. `top` is a shop's name, an email's subject or a card's heading. */
  example: z.strictObject({ form: z.enum(["call", "text", "chat", "email", "web", "card"]), sender: z.string().min(2).max(40), top: z.string().min(2).max(60).optional(), text: line }),
  signs: z.array(z.strictObject({ title: z.string().min(5).max(45), text: line })).length(3),
  todo: z.array(line).length(3),
  /** What the real bank, company or police say they never do. */
  real: z.array(fact).max(2),
  /** The worst-day guide for someone who has already paid or shared something. */
  guide: z.enum(GUIDES.map((g) => g.id) as [string, ...string[]]),
  /** The Spot the Scam drill that practises this one, if there is one. */
  drill: z.string().optional(),
  sources: z.array(source).min(2).max(5),
});

const short = z.strictObject({ title: z.string().min(10).max(60), text: line, by: way, source });

export const editionShape = z.strictObject({
  /** The Monday it's for. Also its address: /radar/2026-12-28 */
  week: day,
  /** The day every source was last opened and read. */
  checked: day,
  stories: z.array(story).length(3),
  /** Still going round. */
  also: z.array(short).max(4),
  /** On the way: things with a date that scammers use. */
  ahead: z.array(short.extend({ when: z.string().min(3).max(20) })).max(3),
  /** One message to pass on to family. */
  share: z.string().min(60).max(300),
  /** A few words from Jamal. Only ever written by Jamal: leave it out rather than make it up. */
  word: z.string().min(20).max(400).optional(),
  /** Anything changed after it went out, newest first. */
  changes: z.array(z.strictObject({ date: day, text: line })).optional(),
});

export type Edition = z.infer<typeof editionShape>;
export type Story = Edition["stories"][number];
export type Source = Story["sources"][number];
export type Fact = Story["facts"][number];
export type Short = Edition["also"][number];
export type Ahead = Edition["ahead"][number];

// ---------- Words ----------

const at = (iso: string) => new Date(`${iso}T12:00:00Z`);
/** "28 December", or "28 December 2026" */
export const dayText = (iso: string, year = false) => at(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(year && { year: "numeric" }), timeZone: "UTC" });
export const daysBetween = (from: string, to: string) => Math.round((at(to).getTime() - at(from).getTime()) / 86_400_000);

/** "Which?, 21 December", for the line under a fact. */
export const sourceText = (s: Source) => (s.date ? `${PUBLISHERS[s.publisher].name}, ${dayText(s.date)}` : PUBLISHERS[s.publisher].name);

export type Piece = { text: string; sign?: number };
/** Splits an example into plain words and marked words. */
export function pieces(text: string): Piece[] {
  return text
    .split(/(\{\d\|[^{}]+\})/)
    .filter(Boolean)
    .map((p) => {
      const m = p.match(/^\{(\d)\|([^{}]+)\}$/);
      return m ? { text: m[2], sign: Number(m[1]) } : { text: p };
    });
}
export const plain = (text: string) => pieces(text).map((p) => p.text).join("");

/** Everything a story says to the reader, without the example. */
export const storyWords = (s: Story) => [s.title, s.trick, ...s.facts.map((f) => f.text), ...s.signs.flatMap((x) => [x.title, x.text]), ...s.todo, ...s.real.map((f) => f.text)];
export const shortWords = (s: Short) => [s.title, s.text];

/** How many scams an edition covers. */
export const scams = (e: Edition) => e.stories.length + e.also.length + e.ahead.length;
/** "3 new warnings, 3 still going round and 2 to watch for" */
export const covers = (e: Edition) => {
  const parts = [`${e.stories.length} new warnings`, ...(e.also.length ? [`${e.also.length} still going round`] : []), ...(e.ahead.length ? [`${e.ahead.length} to watch for`] : [])];
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
};
/** The Monday after. */
export const nextWeek = (week: string) => new Date(at(week).getTime() + 7 * 86_400_000).toISOString().slice(0, 10);

/** Minutes to read, at an unhurried 200 words a minute. */
export function minutes(e: Edition): number {
  const all = [...e.stories.flatMap((s) => [...storyWords(s), s.example.top ?? "", plain(s.example.text)]), ...[...e.also, ...e.ahead].flatMap(shortWords), e.word ?? ""];
  return Math.max(1, Math.round(all.join(" ").split(/\s+/).length / 200));
}
