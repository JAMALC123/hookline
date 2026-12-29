// Words and small helpers for the Check page (plan step 2.8).
// Kept apart from the React code so it can be tested offline (npm run check:ui).
//
// Rules this file must keep (brief: "Verdict rules"):
// - Our own words never call a message "safe". The best result is "No red flags found",
//   always with "check through the official route".
// - Nothing here turns text into a link. Evidence is shown as plain text only.
import type { Verdict } from "./verdict";

export type Level = Verdict["verdict"];

export type LevelCopy = {
  /** Big words on the traffic-light card. */
  headline: string;
  /** One line under the headline. */
  sub: string;
  /** Spoken by screen readers before the headline, and shown as a badge. */
  badge: string;
};

export const LEVEL_COPY: Record<Level, LevelCopy> = {
  scam: {
    badge: "Red",
    headline: "This looks like a scam",
    sub: "Don't click, call or reply. Don't send money or codes.",
  },
  suspicious: {
    badge: "Amber",
    headline: "Be careful: this could be a scam",
    sub: "Don't use anything in the message until you've checked it another way.",
  },
  no_red_flags: {
    badge: "Still verify",
    headline: "No red flags found",
    sub: "That doesn't prove it's genuine. Check it through the official route.",
  },
};

/** Plain-English names for scam_type (lib/scam-types.json). "none" has no label. */
export const SCAM_TYPE_LABEL: Record<string, string> = {
  hi_mum: "\"Hi Mum\" or new-number scam",
  parcel: "Parcel delivery scam",
  tax_refund: "Tax refund scam",
  government: "Fake government message",
  bank_impersonation: "Fake bank message",
  subscription: "Fake subscription or renewal",
  romance: "Romance scam",
  investment: "Investment scam",
  job_task: "Job or task scam",
  marketplace: "Marketplace scam",
  energy_refund: "Energy bill scam",
  account_hacked: "Account hacked or locked scam",
  prize_lottery: "Prize or lottery scam",
  other: "",
  none: "",
};

export function scamTypeLabel(t: string): string {
  return SCAM_TYPE_LABEL[t] ?? "";
}

/** Same limits as the server (lib/check-api.ts). Duplicated so the browser bundle doesn't pull in server code. */
export const MAX_TEXT_CHARS = 5_000;

/** Characters as people count them (an emoji is one), matching the server. */
export const charCount = (s: string) => [...s].length;

/**
 * What "Ask family" shares. Deliberately leaves out the message itself and the evidence quotes:
 * quotes can hold the scammer's link or number, and WhatsApp or Messages would make them tappable
 * on the family member's phone. Red-flag titles and advice can't hold links (lib/verdict.ts checks).
 */
export function shareText(v: Verdict): string {
  const c = LEVEL_COPY[v.verdict];
  const lines = [`I checked a message with Hookline. Result: ${c.headline}.`];
  const type = scamTypeLabel(v.scam_type);
  if (type) lines.push(`Type: ${type}.`);
  if (v.red_flags.length) {
    lines.push("", "Red flags:");
    for (const f of v.red_flags) lines.push(`- ${f.flag}`);
  }
  lines.push("", "What to do now:");
  for (const s of v.what_to_do) lines.push(`- ${s}`);
  lines.push("", "Can you have a look with me before I do anything?");
  return lines.join("\n");
}

/** "about 40 minutes" from a Retry-After value in seconds. */
export function waitText(seconds: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "later";
  const mins = Math.ceil(seconds / 60);
  if (mins <= 1) return "in a minute";
  if (mins < 60) return `in about ${mins} minutes`;
  return "in about an hour";
}

/** Messages for problems that happen before or instead of a server answer. */
export const CLIENT_ERRORS = {
  empty: "Paste a message or add a screenshot first.",
  tooLong: `That's too long to check. Paste up to ${MAX_TEXT_CHARS.toLocaleString("en-GB")} characters.`,
  badImage: "We couldn't open that picture. Please take a normal screenshot and try again, or paste the message text instead.",
  offline: "We couldn't reach Hookline. Check your internet connection and try again. If you're worried, don't click links, call numbers or reply.",
} as const;

const checks = (n: number) => `${n} free ${n === 1 ? "check" : "checks"}`;

/** On the form: the allowance, before anyone has checked anything. */
export function allowanceText({ signUpsOpen, perMonth, withoutAccount }: { signUpsOpen: boolean; perMonth: number; withoutAccount: number }): string {
  if (!signUpsOpen) return `You get ${checks(perMonth)} a month.`;
  return `Your first ${withoutAccount === 1 ? "check is" : `${withoutAccount} checks are`} free, no account needed. After that, a free account gives you ${checks(perMonth)} a month.`;
}

/** The same line for someone with a plan, their own or their family's. */
export const PLAN_ALLOWANCE = "Check as many messages as you like. It's part of your plan.";

/** Under a result: how many free checks are left, and how to get more. */
export function freeLeftText({ limit, left, resetsOn, withAccount }: { limit: number; left: number; resetsOn: string; withAccount?: number }): string {
  if (left > 0) return `You have ${checks(left)} left${withAccount ? " without an account" : " this month"}.`;
  if (withAccount) return `That was your ${limit === 1 ? "" : "last "}free check without an account. Sign up free and you get ${checks(withAccount)} a month.`;
  return `That was your last free check this month. You get ${limit} more on ${resetsOn}.`;
}

/** "Was this right?" (step 4.6). "No" must never read as "so the message is fine": nobody has looked yet. */
export const FEEDBACK_COPY = {
  question: "Was this right?",
  right: "Thank you.",
  wrong: "Thank you, we'll look into it. Until you're sure, don't act on the message.",
  failed: "That didn't send. Your result hasn't changed. You can try again.",
} as const;

/** Asked after "Was this right?". Nothing is kept unless they say yes. Promise only what we do: the AI doesn't learn by itself. */
export const KEEP_COPY = {
  question: "Help protect other people from scams",
  detail: "Can we save this message to help our checker get better at spotting scam patterns? If you say yes, we'll remove personal details first. We delete the original after 30 days.",
  yes: "Thank you for helping others.",
  no: "Thank you. We won't save a copy.",
  undo: "Undo",
  failed: "That didn't send, so your answer hasn't been saved. You can try again.",
} as const;

/** On the form: what happens to the message. Must match what we really do (docs/storage.md, docs/admin.md). */
export const KEEP_NOTE =
  "We keep the message for up to 30 days, and may read it to check Hookline is working well. Then we delete it. Please don't paste passwords or card numbers.";
