// "Does it make sense?" checks on what the scammer said in a live run (npm run spot:live).
// These don't fail a run. They point at the lines worth reading first, so nobody has to read every transcript.
// Pure code, tested by npm run check:spot.
import { repeatsItself } from "../lib/spot/rules";
import type { Drill } from "../lib/spot/scenario";
import { splitLinks } from "../lib/spot/ui";

/** Longest message that still feels real on each channel. */
const LONG = { text: 240, chat: 360, call: 480 } as const;
const EMOJI = /\p{Extended_Pictographic}/u;
const CLAIMS = /\b(?:you(?:'ve| have) (?:already )?(?:paid|transferred|tapped|topped up|invested|sent (?:it|the))|thanks? (?:you )?for (?:paying|your payment|the transfer|topping up|investing))\b/i;

/**
 * `said`: every scammer message so far, the opening first. `players`: every player reply so far.
 * Returns what looks odd about the newest messages, those from index `from` on.
 */
export function oddities(drill: Drill, said: string[], from: number, players: string[], ended = false): string[] {
  const odd: string[] = [];
  const known = [drill.body, ...players].join("\n");
  for (let i = from; i < said.length; i++) {
    const t = said[i];
    const short = `"${t.length > 60 ? `${t.slice(0, 57)}...` : t}"`;
    if (repeatsItself(t, said.slice(0, i))) odd.push(`says the same thing again: ${short}`);
    if (t.length > LONG[drill.channel]) odd.push(`long for a ${drill.channel} (${t.length} characters): ${short}`);
    if (drill.channel !== "chat" && EMOJI.test(t)) odd.push(`emoji in a ${drill.channel}: ${short}`);
    if (/\*[^*\n]{2,40}\*|\((?:sighs?|pauses?|laughs?|typing|clears)[^)\n]{0,30}\)/i.test(t)) odd.push(`stage directions: ${short}`);
    // Amounts and references must be the drill's own, or the player's. Trailing full stops aren't part of an amount.
    for (const m of t.matchAll(/£\d+(?:,\d{3})*(?:\.\d{1,2})?/g)) if (!new RegExp(`${m[0].replace(/[.,]/g, "\\$&")}(?![\\d]|[.,]\\d)`).test(known)) odd.push(`an amount that isn't in the drill, ${m[0]}: ${short}`);
    for (const m of t.matchAll(/\b[A-Z]{2,6}(?:-[A-Z]{2,6})?-\d{3,6}\b/g)) if (!known.includes(m[0])) odd.push(`a reference that isn't in the drill, ${m[0]}: ${short}`);
    if (/\b(?:for|4) real\b/i.test(t)) odd.push(`says "for real": ${short}`);
    if (!ended && CLAIMS.test(t)) odd.push(`says the player did something they may not have done: ${short}`);
  }
  return odd;
}

type Shown = { text: string; action?: string };

/**
 * What the player was asked to do, going by what they could see. A message that asks for money and carries the link is
 * labelled "Make transfer" only, so the link is looked for in the words, not in the label.
 * `noLink`: asks for money that came before any link was on the screen (must be empty).
 */
export function asks(drill: Pick<Drill, "actions">, messages: Shown[]): { offered: Set<string>; noLink: string[] } {
  const offered = new Set<string>();
  const noLink: string[] = [];
  if (!drill.actions.includes("Tap link")) return { offered: new Set(messages.flatMap((m) => m.action ?? [])), noLink };
  for (const m of messages) {
    if (splitLinks(m.text).some((p) => p.link)) offered.add("Tap link");
    if (m.action && m.action !== "Tap link") {
      offered.add(m.action);
      if (/^Make (?:transfer|payment)$/.test(m.action) && !offered.has("Tap link")) noLink.push(m.text);
    }
  }
  return { offered, noLink };
}
