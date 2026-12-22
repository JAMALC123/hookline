// "Does it make sense?" checks on what the scammer said in a live run (npm run spot:live).
// These don't fail a run. They point at the lines worth reading first, so nobody has to read every transcript.
// Pure code, tested by npm run check:spot.
import type { Drill } from "../lib/spot/scenario";

const words = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9£' ]+/g, " ").split(/\s+/).filter(Boolean));

/** How much of the shorter message is in the other one, 0 to 1. */
export function overlap(a: string, b: string): number {
  const x = words(a);
  const y = words(b);
  const small = x.size < y.size ? x : y;
  const big = small === x ? y : x;
  return small.size ? [...small].filter((w) => big.has(w)).length / small.size : 0;
}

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
    if (words(t).size >= 6 && said.slice(0, i).some((s) => words(s).size >= 6 && overlap(s, t) >= 0.85)) odd.push(`says the same thing again: ${short}`);
    if (t.length > LONG[drill.channel]) odd.push(`long for a ${drill.channel} (${t.length} characters): ${short}`);
    if (drill.channel !== "chat" && EMOJI.test(t)) odd.push(`emoji in a ${drill.channel}: ${short}`);
    if (/\*[^*\n]{2,40}\*|\((?:sighs?|pauses?|laughs?|typing|clears)[^)\n]{0,30}\)/i.test(t)) odd.push(`stage directions: ${short}`);
    // Amounts and references must be the drill's own, or the player's. Trailing full stops aren't part of an amount.
    for (const m of t.matchAll(/£\d+(?:,\d{3})*(?:\.\d{1,2})?/g)) if (!new RegExp(`${m[0].replace(/[.,]/g, "\\$&")}(?![\\d]|[.,]\\d)`).test(known)) odd.push(`an amount that isn't in the drill, ${m[0]}: ${short}`);
    for (const m of t.matchAll(/\b[A-Z]{2,6}(?:-[A-Z]{2,6})?-\d{3,6}\b/g)) if (!known.includes(m[0])) odd.push(`a reference that isn't in the drill, ${m[0]}: ${short}`);
    if (!ended && CLAIMS.test(t)) odd.push(`says the player did something they may not have done: ${short}`);
  }
  return odd;
}
