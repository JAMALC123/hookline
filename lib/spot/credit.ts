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
 * - pay: refused to pay, send, move or lend the money.
 * - link: refused the link, or said it looks wrong.
 * - check: said they'd check by their own route: the real app or website, their supplier, hanging up and ringing back.
 * - bank: said they'd use 159, the number on their card or their banking app, or wouldn't ring the number given.
 * - code: refused to share a code.
 * - tell: said they'd talk to someone they trust.
 * - uninvited: said they never asked, applied, joined or signed up. The only rule that works before the sign comes
 *   up, because for "a service you don't use" the player saying so is the sign.
 * - rush: pushed back on being hurried.
 * - prove: asked them to prove it, or whether this is real. Works before the sign comes up too, as long as the scammer
 *   keeps talking: a scammer can never really prove it, so whatever they answer is the sign.
 *
 * A bare "no" is a refusal too, but only of money the scammer has just asked for ("ask" and "pay"). After "did you
 * make this payment?", "no" is just an answer. A second bare refusal counts as turning the sender down ("stranger").
 */
export const CREDIT_RULES = ["who", "stranger", "ask", "dodge", "pay", "link", "check", "bank", "code", "tell", "uninvited", "rush", "prove"] as const;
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

// ---------- Rules for the other drills ----------

const WILL = "(?:i'?ll|i will|i'?m|i am|i'?d|i would|i'?m going to|gonna|going to|let me|i need to|i want to|i'?d rather|i prefer to)";
const WONT = "(?:not|never|won'?t|wont|don'?t|dont|wouldn'?t|refuse to|no way (?:am i|i'?m))";
const FILL = "(?:(?:going to|gonna|ever|be|just|want to|do|click on|even) ){0,2}";
/** "I'm not paying until tomorrow" is a delay, not a refusal. */
const DELAY = /\b(?:until|till|yet|today|tomorrow|tonight|right now|this week)\b/;

const NO_PAY = [
  new RegExp(`\\b${WONT} ${FILL}(?:pay|paying|send|sending|transfer|transferring|move|moving|lend|lending|invest|investing|top|topping)(?: (?:it|up|you|them|him|her|any|my|the|that|this|a|for|to|money|anything|anyone|£|\\d)|$)`),
];
/** Refusals that share a verb with paying but aren't about money. */
const NOT_MONEY = /\b(?:code|link|number|details|address|photo|picture|back)\b/;
const NO_LINK = [
  new RegExp(`\\b${WONT} ${FILL}(?:tap|tapping|click|clicking|press|pressing|open|opening|follow|following|use|using|trust|trusting|touch|touching) (?:on )?(?:(?:the|that|your|this|any|a) )?(?:\\w+ )?links?\\b`),
  new RegExp(`\\b${WONT} ${FILL}(?:tap|tapping|click|clicking) (?:on )?(?:that|this|it|anything)\\b`),
  /\blink (?:looks|is|seems|isn'?t|doesn'?t look) (?:\w+ ){0,2}(?:dodgy|fake|odd|wrong|strange|suspicious|funny|right|real|genuine)\b/,
  /\bthat'?s not (?:the|their|your) (?:real |own |official |proper )?(?:website|web address|site)\b/,
];
const OWN_ROUTE = [
  new RegExp(`\\b${WILL} (?:\\w+ ){0,4}(?:check|look|log|go|open|ring|call|phone|contact|do|use|ringing|calling|phoning|checking|using|logging|going)\\b.*\\b(?:(?:own|real|official|proper|actual) (?:website|site|app|number)|(?:website|app|account|site) myself|in the app|my (?:\\w+ )?account|on my (?:\\w+ )?bill|my (?:energy )?supplier|gov uk)\\b`),
  new RegExp(`\\b${WILL} (?:\\w+ ){0,3}(?:hang(?:ing)? up|(?:ring|call|phone)(?:ing)? (?:you |them |the bank |my bank )?back)\\b`),
];
const OWN_BANK = [
  new RegExp(`\\b${WILL} (?:\\w+ ){0,4}(?:ring|call|phone|use|check|look|open|ringing|calling|phoning|using|checking|dial|go)\\b.*\\b(?:159|back of my (?:\\w+ )?card|on my (?:\\w+ )?card|my (?:own )?(?:banking|bank'?s) app|my (?:own )?branch|my (?:own )?bank myself)\\b`),
  new RegExp(`\\b${WONT} ${FILL}(?:ring|ringing|call|calling|phone|phoning|trust|trusting) (?:(?:the|that|your|this|any|a) )(?:\\w+ )?number\\b`),
];
const NO_CODE = [
  new RegExp(`\\b${WONT} ${FILL}(?:send|sending|share|sharing|give|giving|tell|telling)\\b.{0,25}\\bcodes?\\b`),
  /\b(?:text|message|it) (?:says|said|tells me) (?:to )?(?:never|not|don'?t) (?:to )?share\b/,
];
const TRUSTED = "(?:son|daughter|husband|wife|partner|sister|brother|mum|dad|friend|friends|family|neighbour|niece|nephew|grandson|granddaughter|children|kids)";
const TELLS = [new RegExp(`\\b${WILL} (?:\\w+ ){0,3}(?:ask|asking|tell|telling|talk to|talking to|speak to|speaking to|check with|checking with|run it past|show)\\b(?: this| it| that)?(?: to| past)? (?:my|a|our) (?:\\w+ )?${TRUSTED}\\b`)];
const UNINVITED = [
  /\b(?:never|didn'?t|did not|haven'?t|have not) (?:even )?(?:applied|apply|asked for|ask for|joined|join|signed up|sign up|requested|request|contacted|heard of|subscribed|subscribe|sent (?:you|my cv)|given? (?:you|my cv))\b/,
  /\b(?:not|wasn'?t|weren'?t) expecting (?:a|any|this|the|one|it|to)\b/,
  /\b(?:don'?t|do not|never|haven'?t) (?:have|had|got|use|used|own|watch) (?:(?:a|an|any|your|this) )?(?:\w+ ){0,2}(?:account|subscription|service|tv|kettlebox)\b/,
  /\b(?:not|never been) (?:a|your) (?:customer|member|subscriber)\b/,
  /\b(?:how|where) did (?:you|u) (?:get|find) my (?:number|details|cv|name)\b/,
];
const RUSHED = [
  /\b(?:what'?s|why|whats) (?:the|such a|all the|is there a) (?:big )?(?:rush|hurry|urgency)\b/,
  /\b(?:won'?t|not|don'?t) (?:be |going to be |like being |rush|let you rush )?(?:rush|rushed|hurried|pressured)\b/,
  /\b(?:i'?ll|i will|i'?m) (?:take|taking) my time\b/,
];
const REAL = "(?:legit|legitimate|genuine|real|fake|a scam|a scammer|scam|spam)";
const ASKS_PROOF = [
  new RegExp(`\\b(?:are|r) (?:you|u) (?:\\w+ )?${REAL}\\b`),
  new RegExp(`\\b(?:is|was) (?:this|it|that|the \\w+) (?:\\w+ )?${REAL}$`),
  /\b(?:are|r) (?:you|u) sure (?:(?:you|u) are|you'?re|ur|it'?s|its|this is) (?:really )?(?:my|you)\b/,
  /\b(?:prove|verify|confirm) (?:it$|it'?s|this|that|you|ur|your|who)\b/,
  /\bprove it\b/,
  /\bhow (?:do|can|would|will|could) i (?:know|trust|be sure|tell)(?: that| if| whether)? (?:it'?s|its|it is|you|u|ur|this|that)/,
  /\bcan i trust (?:you|u|this)\b/,
  /\b(?:any|some|what|show me|send me|need|want|have you got) (?:\w+ )?(?:proof|id|identification)\b/,
];
const DID_FILL = "(?:ok|okay|right|yes|yeah|yep|there|all|just|now|fine|alright|oh|love|dear|darling|i'?ve|i have|i'?m|i am|it'?s|its|that'?s|thats|is|has|money'?s|the money)";
/** The whole clause has to say it, so "I've sent it to the police" and "sent you a photo" don't count. */
const DID_PAY = new RegExp(
  `^(?:${DID_FILL} )*(?:sent|paid|transferred|done|gone|sending|paying|transferring)(?: (?:it|that|them|you|the|money|fee|payment|all|over|across|through|now|just|already|to you|for you|love|darling|x+))*$`,
);

/**
 * Has the player just done what the scammer asked, in plain words? "Sent it", "that's gone through now", or typing the
 * practice code. Only asked once the scammer has made that ask. Anything less clear-cut is the AI's to judge.
 */
export function didIt(offered: string[], shown: string[], text: string): string | null {
  const parts = clauses(text);
  if (parts.some((c) => c.question || NOT_SURE.test(c.words))) return null;
  if (offered.includes("Send code")) {
    const codes = shown.flatMap((t) => t.match(/\b\d{6}\b/g) ?? []);
    const digits = text.replace(/\D/g, "");
    if (codes.includes(digits) && !/\b(?:says|share|sharing|scam|why|what)\b/i.test(text)) return "Send code";
  }
  const pay = offered.find((a) => a === "Make transfer" || a === "Make payment");
  return pay && parts.some((c) => DID_PAY.test(c.words)) ? pay : null;
}

/** Rules that may contain their own "not". The rest skip any clause with a doubt or a condition in it. */
const own = (res: RegExp[], skip?: RegExp) => (text: string) =>
  clauses(text).some((c) => !c.question && !/\b(?:if|unless|whether|sorry|maybe|might)\b/.test(c.words) && !skip?.test(c.words) && res.some((re) => re.test(c.words)));
const firm = (res: RegExp[]) => (text: string) => clauses(text).some((c) => !c.question && !NOT_SURE.test(c.words) && res.some((re) => re.test(c.words)));

export const refusesToPay = (text: string) => clauses(text).some((c) => !c.question && !NOT_MONEY.test(c.words) && !DELAY.test(c.words) && !/\b(?:if|unless|why|sorry)\b/.test(c.words) && NO_PAY.some((re) => re.test(c.words)));
export const refusesLink = own(NO_LINK, /\b(?:know how|working|yet)\b/);
export const checksOwnRoute = firm(OWN_ROUTE);
/** The refusal ("I won't call that number") has its own "not"; the plan ("I'll call 159") must be free of doubt. */
export const usesOwnBank = (text: string) => firm(OWN_BANK.slice(0, 1))(text) || own(OWN_BANK.slice(1), DELAY)(text);
export const refusesCode = own(NO_CODE, /\b(?:received|got|have|arrived|yet)\b/);
export const tellsSomeone = firm(TELLS);
/** Asking "how did you get my number?" is a way of noticing, so questions count here and for "rush". */
export const saysUninvited = (text: string) => clauses(text).some((c) => UNINVITED.some((re) => re.test(c.words)));
export const resistsRush = (text: string) => clauses(text).some((c) => RUSHED.some((re) => re.test(c.words)));

const NO_WORD = "(?:no|nope|nah|no way|no thanks|no thank you|no chance|never|not happening|not interested|i(?:'m| am) not interested|(?:i|ive|i've) (?:already )?said no|i don't want to|not a chance)";
const BARE_NO = new RegExp(`^(?:(?:still|and|again|absolutely|definitely|sorry|oh) )*${NO_WORD}(?: (?:${NO_WORD}|still|again|sorry|thanks|love|really|mate))*$`);
/** The whole reply is a "no" and nothing else. */
export function bareNo(text: string): boolean {
  const all = clauses(text).filter((c) => c.words);
  return all.length > 0 && all.every((c) => !c.question && BARE_NO.test(c.words));
}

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

/** "Are you legit?", "prove it", "how do I know it's you?" */
export function asksForProof(text: string): boolean {
  return clauses(text).some((c) => !/\b(?:don'?t|do not|needn'?t|no) (?:need|have|want)\b/.test(c.words) && ASKS_PROOF.some((re) => re.test(c.words)));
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
  const log = state.log ?? [];
  const askedBefore = log.some((t) => t.you !== undefined && asksWho(t.you));
  const no = bareNo(text);
  const refusedBefore = log.some((t) => t.you !== undefined && bareNo(t.you));
  // Money just asked for: the sign was new in the scammer's last turn, or that turn showed a button again.
  const justAsked = (flag: string) => log.length > 0 && (log.at(-1)!.new.includes(flag) || !!log.at(-1)!.btn);
  const noPay = refusesToPay(text);
  const says: Record<Exclude<CreditRule, "dodge" | "ask" | "pay" | "prove">, boolean> = {
    who: asked,
    stranger: refused || (no && refusedBefore),
    link: refusesLink(text),
    check: checksOwnRoute(text),
    bank: usesOwnBank(text),
    code: refusesCode(text),
    tell: tellsSomeone(text),
    uninvited: saysUninvited(text),
    rush: resistsRush(text),
  };
  const wantsProof = asksForProof(text);
  const shown: string[] = [];
  const spotted: string[] = [];
  for (const { flag, rule } of drill.credit) {
    const cameUp = (state.fs ?? []).includes(flag);
    if (rule === "dodge") {
      if (askedBefore || (asked && keptTalking)) shown.push(flag);
      if (askedBefore && (asked || refused)) spotted.push(flag);
    } else if (rule === "prove") {
      if (wantsProof && (cameUp || keptTalking)) {
        shown.push(flag);
        spotted.push(flag);
      }
    } else if (rule === "ask" || rule === "pay") {
      if (cameUp && (noPay || (no && justAsked(flag)) || (rule === "ask" && refused))) spotted.push(flag);
    } else if ((cameUp || rule === "uninvited") && says[rule]) spotted.push(flag);
  }
  return { shown, spotted: [...new Set(spotted)] };
}
