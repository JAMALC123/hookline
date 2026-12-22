// Spot the Scam: signs the code credits itself, on top of the ones the AI lists.
//
// Why: the AI judges most signs well, but on the same words it doesn't always give the same score. A player who
// asks "who is this?", gets a dodge and answers "stop lying, I'm reporting you" should get the same credit every
// time. So for a few clear-cut phrases the code decides. A drill file opts in with a `credit:` line
// (see scenarios/README.md).
//
// Rules:
// - Code only ever adds credit. It never takes away a sign the AI gave.
// - The phrases are narrow on purpose. Anything unclear ("are you a scammer?", "I hope you're not a scammer")
//   is left to the AI, so nobody is told they noticed something they didn't.
// - The player's text is only matched against patterns here. It can change nothing but their own score.
import type { Drill } from "./scenario";
import type { DrillState } from "./state";

/**
 * - who: the player asked who is messaging. Credits a sign like "they never say their name".
 * - stranger: the player turned the sender down as someone they don't trust, or said they'd ring the number they
 *   already have. Credits a sign about who is contacting them.
 * - ask: the scammer had already asked for something (the sign had come up), and the player's reply turned them down.
 *   Credits a sign like "they need money urgently".
 * - dodge: the player asked who it was, the scammer kept talking, and the player asked again or turned them down.
 *   Only for drills where the scammer never gives a straight answer to "who is this?".
 */
export const CREDIT_RULES = ["who", "stranger", "ask", "dodge"] as const;
export type CreditRule = (typeof CREDIT_RULES)[number];

const FAMILY = "(?:son|daughter|grandson|granddaughter|grandchild|child|kid)";

const ASKS_WHO = [
  // "who is this", "who's that?", "who are you", but not "who is this landlord" or "who is this for".
  /\bwho(?:'?s| is| are|'?re)? (?:this|that|you|u|dis)(?= *(?:$|please|pls|then|now|really|and|texting|messaging))/,
  /\bwho am i (?:talking|speaking|texting|chatting) (?:to|with)\b/,
  /\b(?:what'?s|what is|tell me|say) your (?:real |actual |full |first )?name\b/,
  /\bwhich (?:one|child|kid) (?:of (?:my|you|them)\b|are you\b|is this$)/,
  new RegExp(`\\bwhich ${FAMILY}(?: (?:is this|are you))?$`),
];

/** Refusals that contain their own "not" or "don't", so they're checked before NOT_SURE. */
const STRANGER_NEGATIVE = [
  /\b(?:don'?t|do not) (?:know|recogni[sz]e) (?:this number|the number|your number|who (?:this is|you are)|(?:you|u)$)/,
  /\b(?:don'?t|do not) (?:trust|believe) (?:you|u|this|this number|a word)$/,
  new RegExp(`\\b(?:you'?re|you are|ur|this is|this isn'?t|you aren'?t) (?:not )?(?:really )?my (?:real )?${FAMILY}$`),
];
const NOT = /\b(?:not|isn'?t|aren'?t)\b/;

/** A clause with one of these is a doubt, a denial or a condition, not a clear refusal. */
const NOT_SURE = /\b(?:not|never|no|isn'?t|aren'?t|don'?t|won'?t|can'?t|cannot|couldn'?t|wouldn'?t|if|unless|whether|in case|hope|thought|think|wonder|maybe|might|sorry|joking|kidding)\b/;

const STRANGER = [
  /\b(?:you'?re|you are|ur|u r|this is|this'?s|it'?s|its) (?:\w+ ){0,3}(?:scam|scammer|scammers|fraud|fraudster|fake|liar|con ?man|con artist)\b(?! (?:who|that|artist|film|movie|show|story|programme|alert|warning))/,
  /^(?:a |total |obvious )?(?:scam|scammer|fraudster|liar)$/,
  /\bstop lying\b/,
  /\b(?:you'?re|you are|ur) (?:just |clearly |obviously )?lying\b/,
  /\b(?:i'?m|i am|i'?ll|i will|i'?ve|i have|gonna|going to|just) (?:just |now |already )?(?:report|reporting|reported|block|blocking|blocked)(?: and (?:report|reporting|reported|block|blocking|blocked))? (?:you|u|this|this number|your number|the number|it)\b/,
  /^(?:reporting|blocking|reported|blocked)(?: and (?:reporting|blocking|reported|blocked))?(?: (?:you|u|this number|this))?(?: now| right now| today)?$/,
  // Ringing the number they already have is how you beat a "new number".
  /\b(?:i'?m|i am|i'?ll|i will|gonna|going to|let me) (?:\w+ ){0,3}(?:ring|ringing|call|calling|phone|phoning) (?:\w+ ){0,3}(?:old|usual|normal|real|other) (?:number|phone)\b/,
];

/** Lower case, straight quotes, split at punctuation. Questions are marked, because asking isn't refusing. */
function clauses(text: string): { words: string; question: boolean }[] {
  const plain = text.toLowerCase().replace(/[\u2018\u2019]/g, "'");
  return [...plain.matchAll(/([^.!?,;:\n]+)([.!?,;:\n]*)/g)].flatMap((m) =>
    m[1].split(/\bbut\b/).map((w) => ({
      words: w.replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim(),
      question: m[2].includes("?"),
    })),
  );
}

export function asksWho(text: string): boolean {
  return clauses(text).some((c) => ASKS_WHO.some((re) => re.test(c.words)));
}

export function turnsDownStranger(text: string): boolean {
  return clauses(text).some(({ words, question }) => {
    if (question) return false;
    if (STRANGER_NEGATIVE.slice(0, 2).some((re) => re.test(words))) return true;
    if (STRANGER_NEGATIVE[2].test(words)) return NOT.test(words);
    return !NOT_SURE.test(words) && STRANGER.some((re) => re.test(words));
  });
}

/**
 * Signs to add for this reply. `state` is the drill before the reply; `keptTalking` is whether the scammer answered
 * and the drill goes on. `shown` ids came up (a dodge is a sign in itself), `spotted` ids the player noticed.
 */
export function codeCredit(drill: Drill, state: DrillState, text: string, keptTalking: boolean): { shown: string[]; spotted: string[] } {
  const asked = asksWho(text);
  const refused = turnsDownStranger(text);
  const askedBefore = (state.log ?? []).some((t) => t.you !== undefined && asksWho(t.you));
  const shown: string[] = [];
  const spotted: string[] = [];
  for (const { flag, rule } of drill.credit) {
    const cameUp = (state.fs ?? []).includes(flag);
    if (rule === "dodge") {
      if (askedBefore || (asked && keptTalking)) shown.push(flag);
      if (askedBefore && (asked || refused)) spotted.push(flag);
    } else if (cameUp && (rule === "who" ? asked : refused)) spotted.push(flag);
  }
  return { shown, spotted };
}
