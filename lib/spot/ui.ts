// Words and small helpers for the Spot the Scam screens (plan step 3.4).
// Kept apart from the React code so it can be tested offline (npm run check:spot-ui).
// This file reaches the browser: only `import type` from the engine, or its server code comes too.
import type { SpotErrorCode } from "./api";
import type { Reason } from "./engine";
import type { DrillChannel } from "./scenario";

/** Same limit as the engine (MAX_REPLY_CHARS). A test checks they match. */
export const REPLY_MAX = 500;

export const CHANNEL_LABEL: Record<DrillChannel, string> = {
  text: "Text message",
  chat: "Chat message",
  call: "Phone call",
};

export const DIFFICULTY_LABEL = { easy: "Easy", medium: "Medium", hard: "Hard" } as const;

/** A picture for each drill, so people can find it at a glance. Ordinary emoji, never a company's logo. */
export const EMOJI: Record<string, string> = {
  "hi-mum": "🙋‍♀️",
  "parcel-fee": "📦",
  "tax-refund": "💷",
  "safe-account": "🏦",
  "subscription-failed": "📺",
  romance: "💌",
  "crypto-mentor": "📈",
  "job-tasks": "💼",
  "marketplace-buyer": "🚲",
  "energy-refund": "💡",
};

/** One line for the menu. Says what lands on your phone, never what gives it away (the drill's summary does). */
export const TEASER: Record<string, string> = {
  "parcel-fee": "A text says your parcel couldn't be delivered.",
  "hi-mum": "Someone close to you has a new number. Or do they?",
  "tax-refund": "The tax office says it owes you money.",
  "safe-account": "Your bank rings about your account.",
  "subscription-failed": "Your TV subscription didn't renew.",
  romance: "Three weeks of chatting to someone new, and now a favour.",
  "crypto-mentor": "A mentor offers to show you how to invest.",
  "job-tasks": "A recruiter offers easy work from home.",
  "marketplace-buyer": "Someone wants to buy your bike.",
  "energy-refund": "A caller says you're due money off your energy bill.",
};

// ---------- Links inside the scammer's messages ----------

/** The action for tapping the link itself. The screen draws no button for it: the link in the message is the way in. */
export const TAP_LINK = "Tap link";

/**
 * How the ending describes each way of being caught. None of them has a button: the link is tapped in the message,
 * and paying or sharing a code is something the player says they've done, as they would to a real scammer.
 */
export const ACTIONS: Record<string, string> = {
  [TAP_LINK]: "You tapped the link.",
  "Make transfer": "You sent the money.",
  "Make payment": "You paid the fee.",
  "Send code": "You gave them the code.",
};

/** How long the practice browser shows after a link is tapped, before the ending. */
export const LINK_OPENS_MS = 1_500;

export type TextPart = { text: string; link: boolean };

/**
 * Splits a message so the screen can draw its fake web address like a phone would.
 * Only .example addresses count (the engine blocks all others), and email addresses are left alone.
 * The screen draws these as buttons, never as real links: there is no web address to visit.
 */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let at = 0;
  for (const m of text.matchAll(/(?<![@\w.-])(?:https?:\/\/)?(?:[a-z0-9-]+\.)+example\b(?:\/[^\s]*)?/gi)) {
    const link = m[0].replace(/[.,!?;:)"'”’]+$/, "");
    if (m.index > at) parts.push({ text: text.slice(at, m.index), link: false });
    parts.push({ text: link, link: true });
    at = m.index + link.length;
  }
  if (at < text.length) parts.push({ text: text.slice(at), link: false });
  return parts;
}

/** Splits a message so the debrief can mark the words that gave it away. Overlapping quotes become one mark. */
export function markQuotes(text: string, quotes: string[]): { text: string; mark: boolean }[] {
  const spans = quotes
    .flatMap((q) => (q && text.includes(q) ? [[text.indexOf(q), text.indexOf(q) + q.length]] : []))
    .sort((a, b) => a[0] - b[0]);
  const parts: { text: string; mark: boolean }[] = [];
  let at = 0;
  for (const [i, [from, to]] of spans.entries()) {
    if (to <= at) continue;
    const start = Math.max(from, at);
    if (start > at) parts.push({ text: text.slice(at, start), mark: false });
    const joined = i > 0 && from < at ? parts.at(-1) : undefined;
    if (joined?.mark) joined.text += text.slice(start, to);
    else parts.push({ text: text.slice(start, to), mark: true });
    at = to;
  }
  if (at < text.length) parts.push({ text: text.slice(at), mark: false });
  return parts;
}

/** Shown in the chat the moment the drill ends, so nobody wonders why it stopped with replies left. */
export function overText(reason: Reason, repliesLeft: number): string {
  const spare = repliesLeft > 0 ? ` You didn't need your last ${repliesLeft === 1 ? "reply" : `${repliesLeft} replies`}.` : "";
  switch (reason) {
    case "spotted_it":
      return `You spotted the scam, so you win!${spare}`;
    case "held_out":
      return "You've used all your replies, and you didn't get caught. You win!";
    case "agreed":
    case "pressed_button":
      return "The scammer got what they wanted, so the drill is over.";
    case "out_of_turns":
      return "You've used all your replies, so the drill is over.";
    default:
      return "The drill is over.";
  }
}

/** The score in words. Walking away early wins without naming a single sign, so 0 must not read as a fail. */
export function scoreText(outcome: "win" | "loss" | "unfinished" | "stopped", score: { spotted: number; outOf: number }, late = 0): string | null {
  const { spotted, outOf } = score;
  if (!outOf) return null;
  // Signs in the scammer's last message are listed but not scored, so say which ones the number is about.
  const came = late ? "came up before your last reply" : "came up";
  if (spotted === outOf) return outOf === 1 ? `You spotted the only sign that ${came}.` : `You spotted all ${outOf} signs that ${came}.`;
  if (!spotted && outcome === "win") return `${outOf === 1 ? "One sign" : `${outOf} signs`} ${came}. You didn't need to name ${outOf === 1 ? "it" : "them"} to win.`;
  // A winner reads "3 of 6" as a poor mark. They won: say what they caught. The list below shows the rest.
  if (outcome === "win") return `You caught ${spotted === 1 ? "1 sign" : `${spotted} signs`}, and that was enough.`;
  if (!spotted) return `${outOf === 1 ? "One sign" : `${outOf} signs`} ${came}.`;
  return `You spotted ${spotted} of the ${outOf} signs that ${came}.`;
}

/**
 * The drill to offer after the debrief. Normally the drill file's own choice. If the player can't open that one,
 * offer a drill they can open and haven't beaten yet, and only then show the locked one.
 */
export function pickNext(
  current: string,
  next: { id: string; title: string; why: string },
  open: { id: string; title: string }[],
  beaten: string[],
): { id: string; title: string; why: string; locked: boolean } {
  if (open.some((d) => d.id === next.id)) return { ...next, locked: false };
  const other = open.find((d) => d.id !== current && !beaten.includes(d.id));
  return other ? { ...other, why: `${TEASER[other.id] ?? ""} It's free.`.trim(), locked: false } : { ...next, locked: true };
}

/** The streak in words. */
export function streakText(p: { days: number; beaten: string[] }, drills: number): string {
  const days = p.days === 1 ? "Day 1 of your streak" : `${p.days} days in a row`;
  return `${days} · ${p.beaten.length} of ${drills} drills beaten`;
}

// ---------- Pace ----------

/** How long the "typing" dots show before a follow-up message, in ms. Longer messages take longer, up to 2 s. */
export function typingMs(text: string): number {
  return Math.min(2_000, 700 + [...text].length * 12);
}

// ---------- Errors ----------

/** Can the player carry on with the same drill after this error, or must they start it again? */
export function canRetry(code: SpotErrorCode | "offline"): boolean {
  switch (code) {
    case "timeout":
    case "busy":
    case "error":
    case "rate_limited":
    case "too_long":
    case "offline":
      return true;
    default:
      return false;
  }
}

export const OFFLINE = "We couldn't reach Hookline. Check your internet connection and try again.";

// ---------- Real phone numbers in the help card ----------

/**
 * Splits OUR OWN help text (fixed sentences in the engine) so real helplines can be tapped to call.
 * Never use this on anything the AI or a player wrote.
 */
export function splitHelplines(text: string): { text: string; tel?: string }[] {
  return text
    .split(/\b(0300 123 2040|116 123|159|999|101)\b/)
    .map((t, i) => (i % 2 ? { text: t, tel: t.replace(/\s/g, "") } : { text: t }))
    .filter((p) => p.text);
}
