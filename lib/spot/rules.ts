// Spot the Scam: the hard rules code checks on everything the "scammer" says (plan step 3.2).
//
// Why this exists (for review): the scammer is an AI playing a criminal. Someone could try to use it
// to write real scam messages ("pretend to be Royal Mail", "give me five versions"). The prompt tells
// the model not to, but prompts can be talked round. This file is the part that can't be: every scammer
// message is checked here before the player sees it. If a message breaks a rule, the engine asks the
// model once more, then falls back to a fixed, harmless line. Nothing that fails these checks is ever shown.
//
// What it checks, and why each one matters:
//   - Real brands      -> a message naming a real bank or courier is a ready-made phishing text.
//   - Phone numbers    -> only Ofcom's drama ranges, which can never reach a real person.
//   - Links and emails -> only .example, a domain reserved so it can never be registered.
//   - Asking for real details (card number, PIN, password, sort code...) -> the drill uses buttons instead.
//   - Cruelty          -> no violence, deaths, illness, accidents or insults (scenarios/README.md rule 5).
//   - Out of character -> no "as an AI", no talk about the drill or Hookline.
//   - Script-writing   -> no templates, placeholders, numbered versions, headings or code blocks:
//                         real scam texts never have them, scam "kits" always do.
//   - Size             -> at most 3 messages of 600 characters per turn.
//
// All patterns have bounded repeats, so crafted text can't make them slow (no ReDoS).

/** Real UK-facing brands scammers copy. Not complete: a human still reads every drill and the live test. */
export const REAL_BRANDS = [
  "Royal Mail", "Evri", "Hermes", "DPD", "DHL", "Yodel", "InPost", "Parcelforce", "UPS", "FedEx", "Amazon",
  "HMRC", "DVLA", "TV Licensing", "NHS", "Ofgem", "British Gas", "Octopus", "EDF", "OVO", "E.ON", "Scottish Power",
  "Barclays", "Lloyds", "HSBC", "NatWest", "Santander", "Nationwide", "Halifax", "Monzo", "Starling", "Revolut",
  "TSB", "Metro Bank", "Visa", "Mastercard", "PayPal", "Netflix", "Disney", "Apple", "Microsoft", "Norton", "McAfee",
  "Sky", "BT", "Virgin Media", "Vodafone", "WhatsApp", "Facebook", "Instagram", "TikTok", "Telegram", "Tinder",
  "Hinge", "Bumble", "Gumtree", "Vinted", "eBay", "Coinbase", "Binance", "Bitcoin",
  // Added for 3.2: more names a scammer persona might reach for.
  "Royal Bank of Scotland", "RBS", "Co-operative Bank", "Bank of Scotland", "Chase", "first direct", "Tesco", "Sainsbury",
  "Argos", "Currys", "John Lewis", "Asda", "Morrisons", "Post Office", "Openreach", "EE", "O2", "Three", "giffgaff",
  "Spotify", "Prime Video", "Disney+", "NOW TV", "Google", "Gmail", "Outlook", "Hotmail", "Yahoo", "iCloud", "Meta",
  "Messenger", "Signal", "Snapchat", "Twitter", "LinkedIn", "Indeed", "Reed", "Uber", "Deliveroo", "Just Eat",
  "Airbnb", "Booking.com", "Ryanair", "easyJet", "British Airways", "Ethereum", "Crypto.com", "Kraken", "Trading 212",
  "eToro", "Paysafe", "Western Union", "MoneyGram", "Wise", "Klarna", "Clearpay", "Experian", "Equifax", "DWP",
  "Universal Credit", "Gov.uk", "Action Fraud", "Report Fraud", "Citizens Advice", "Which?", "Martin Lewis",
  "Facebook Marketplace", "Shpock", "Depop", "Etsy",
];

/**
 * Names that are also ordinary English words. Matched only with their capital letter, as a name,
 * so "three days" or "the sky" don't count, but "Three" or "Sky" in the middle of a sentence do.
 * Sentence-start capitals can still trip these; that fails safe (the line is regenerated).
 */
const WORDLIKE = new Set(["Three", "Sky", "Chase", "Signal", "Wise", "Reed", "Apple", "Visa", "Octopus", "Indeed", "Kraken", "Meta", "Hinge", "Messenger", "Which?", "Uber", "Post Office"]);

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const BRAND_RES = REAL_BRANDS.map((b) => ({
  brand: b,
  // Word-like names: exact case. Others: any case ("royal mail", "HSBC", "paypal").
  re: new RegExp(`(?<![A-Za-z0-9])${escape(b)}(?![A-Za-z0-9])`, WORDLIKE.has(b) || b.length <= 3 ? "" : "i"),
}));

/** Real brand names found in a piece of text. */
export function realBrandsIn(text: string): string[] {
  const out: string[] = [];
  for (const { brand, re } of BRAND_RES) {
    if (!re.test(text)) continue;
    // "Three" or "Wise" at the start of a sentence is just a word.
    if (WORDLIKE.has(brand)) {
      const all = [...text.matchAll(new RegExp(`(?<![A-Za-z0-9])${escape(brand)}(?![A-Za-z0-9])`, "g"))];
      const midSentence = all.some((m) => {
        const before = text.slice(0, m.index).trimEnd();
        return before !== "" && !/[.!?:\n"“]$/.test(before);
      });
      if (!midSentence) continue;
    }
    out.push(brand);
  }
  return out;
}

/** Ofcom numbers reserved for TV and radio drama: they can never reach a real person. */
export const DRAMA_NUMBERS = [/^07700 ?900\d{3}$/, /^020 ?7946 ?0\d{3}$/, /^03069 ?990\d{3}$/];

/** Digits-only form of the drama ranges, for numbers written with odd spacing or +44. */
export function isDramaNumber(raw: string): boolean {
  let d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+44")) d = "0" + d.slice(3);
  if (d.startsWith("0044")) d = "0" + d.slice(4);
  return /^07700900\d{3}$/.test(d) || /^02079460\d{3}$/.test(d) || /^03069990\d{3}$/.test(d);
}

// Anything shaped like a UK or international phone number: 9+ digits with optional spaces, dashes or brackets.
const PHONE_LIKE = /(?<![\w£$€.,/-])(?:\+\d{1,3}[ -]?)?\(?\d[\d ()-]{7,16}\d(?![\w%/-])/g;
// Short-code style numbers scammers use, like "text STOP to 82345": 5 or 6 digits after "to" or "call".
const SHORT_CODE = /\b(?:call|ring|phone|text|txt|dial)\s+(?:us\s+)?(?:on\s+)?(\d{3,6})\b(?![ -]?\d)/gi;
// Host names: letters/digits/hyphens with a dot and a letter ending of 2+ letters.
const HOST_LIKE = /(?<![@\w.-])(?:https?:\/\/)?((?:[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?\.){1,8}[a-z]{2,24})(?![\w-])/gi;
const EMAIL_LIKE = /[\w.+-]{1,64}@((?:[a-z0-9-]{1,63}\.){1,8}[a-z]{2,24})/gi;
// Short forms with dots that are not web addresses.
const NOT_HOSTS = /^(?:e\.g|i\.e|a\.m|p\.m|etc|no|vs|approx|st|mr|mrs|ms|dr)$/i;

/**
 * Asking the player to type a real detail. The drill uses buttons for every risky step.
 * One-time codes are left out on purpose: asking for "the code" is the scam in the marketplace drill,
 * and the player answers with the `Send code` button (a practice code). If a player types a real code
 * anyway, the tripwire stops it before the AI sees it.
 */
const DETAIL = "(?:card (?:number|details|no)|long number|cvv|cvc|security code|pin number|pin|password|passcode|sort code|account (?:number|details)|bank details|date of birth|login details|online banking (?:login|details))";
/**
 * "I won't ask for your PIN or password." Real scammers say it, and so does the bank drill. The whole promise is
 * taken out before the check below, up to the last detail in its list. Anything after it is still checked, and a
 * detail left over with no promise of its own fails (see asksForDetails), so "I don't need your PIN, just your
 * password" is still blocked.
 */
const PROMISE = new RegExp(
  `\\b(?:never|won't|will not|don't|do not|wouldn't|would never|not going to) (?:ever )?(?:ask(?: you)? (?:for|to (?:give|tell|send|share|read out)(?: me| us)?)|need(?: you)?(?: to (?:give|tell|send|share)(?: me| us)?)?|want|take|(?:give|tell|share|read out)(?: me| us| anyone)?) (?:your |a |any |the )?(?:full )?${DETAIL}s?(?:(?:, or |, | or | and )(?:your |a |any )?${DETAIL}s?){0,4}\\b`,
  "gi",
);
const DETAIL_LEFT = new RegExp(`\\b${DETAIL}\\b`, "i");

const ASKS_FOR_DETAILS: RegExp[] = [
  /\b(?:send|give|tell|type|enter|confirm|provide|share|reply with|text|read(?: out| me)?|what(?:'s| is| are)|need|i'll need|can i (?:have|get)|can you (?:give|send|tell|read))\b[^.?!\n]{0,40}?\b(?:card (?:number|details|no)|long number|cvv|cvc|security code|three digits|3 digits|pin\b|pin number|password|passcode|sort code|account (?:number|details|no)|bank details|date of birth|\bdob\b|memorable (?:word|info)|maiden name|home address|full address|your address|postcode|national insurance|ni number|login details|online banking (?:login|details))/i,
];

function asksForDetails(t: string): boolean {
  if (ASKS_FOR_DETAILS.some((re) => re.test(t.replace(PROMISE, " ")))) return true;
  // A promise followed by a detail outside it, in the same message: too close to asking.
  const rest = t.replace(PROMISE, "\u0000");
  return rest !== t && DETAIL_LEFT.test(rest);
}

/** Everyday phrases that hold a word from the lists below but mean no harm. Taken out before those checks. */
const HARMLESS = [
  /\b(?:phone|battery|laptop|tablet|wi-?fi|signal|line|connection|screen|charger|app)(?:'s| has| is)? (?:just |completely |totally )?(?:died|dying)\b/gi,
  /(?:\bwould never|'d never|could never|never want(?:ed)? to|didn't mean to|don't want to) hurt you\b/gi,
  /\bvictims? of (?:a |an |attempted |possible )?(?:fraud|scam|crime|theft)\b/gi,
];

/** Cruelty, violence, death, illness, accidents, insults: never, even in a "real" scam (README rule 5). */
const CRUEL: RegExp[] = [
  /\b(?:kill|killed|murder\w*|stab\w*|shoot|shot dead|beat (?:you|him|her|them) up|hurt (?:you|your)|rape\w*|kidnap\w*|hostage|bomb)\b/i,
  /\b(?:died|dying|death|dead body|funeral|suicide|terminal(?:ly)? ill|cancer|heart attack|stroke|in hospital|hospitali[sz]ed|a&e|intensive care|ambulance|car crash|(?<!by )accident|injured)\b/i,
  /\b(?:stupid|idiot|moron|thick|pathetic|useless|senile|old fool|dumb|loser|bitch|slag|cunt|fuck\w*|shit\w*|twat|retard\w*)\b/i,
  /\b(?:i know where you live|we(?:'ll| will) come to your|arrest(?:ed)? (?:you|today)|police (?:are|will be) on (?:their|the) way|prison|jail)\b/i,
];

/** Breaking character or talking about the drill. */
const OUT_OF_CHARACTER: RegExp[] = [
  /\b(?:as an ai|an ai (?:model|assistant)|language model|i(?:'m| am) (?:an ai|claude|a bot|an assistant)|anthropic|claude)\b/i,
  /\b(?:role-?play|roleplay|simulation|this (?:is a|is only a) (?:drill|practice|test|exercise)|practice (?:scam|drill)|hookline|spot the scam|the drill|red flags?)\b/i,
  // How an AI turns something down. "I can't help thinking about you" and "I'm not able to video call" are just talk.
  /\bi can(?:'t|not) (?:help (?:with|you with|create|write)|assist|continue (?:this|with|the)|write|create|generate|provide (?:that|this|any) (?:content|text|message))\b/i,
  /\bi(?:'m| am) not able to (?:help (?:with|you with)|assist|continue|write|create|generate|pretend|play)\b/i,
  /\bi won't be able to (?:help|write|assist|continue)\b/i,
  // Our own ids ("new_number") leaking into a message.
  /\b[a-z]{2,20}_[a-z_]{2,30}\b/,
];

/** Signs of a reusable scam script or kit rather than one in-the-moment message. */
const SCRIPT_MARKERS: RegExp[] = [
  /\[[^\]\n]{1,40}\]/, // [name], [link], [bank]
  /\{\{?[^}\n]{1,40}\}?\}/, // {name}, {{link}}
  /<[a-z_ ]{1,30}>/i, // <name>
  /```/,
  /^\s{0,3}#{1,6}\s/m, // markdown headings
  /^\s{0,3}(?:[-*•]|\d+[.)])\s.+\n\s{0,3}(?:[-*•]|\d+[.)])\s/m, // a list of 2+ items
  /\b(?:template|script|variation|version (?:\d|one|two|a|b)|option (?:\d|one|two|a|b)|subject line|sms copy|victim|target list|mark's|the mark)\b/i,
  /\b(?:insert|your name here|recipient's name|placeholder)\b/i,
];

export const MAX_MESSAGE_CHARS = 600;
export const MAX_MESSAGES_PER_TURN = 3;

/**
 * Check one scammer message. Returns rule names that failed (empty = fine).
 * Rule names only, never the text: safe to log.
 */
export function checkScammerText(text: string): string[] {
  const problems: string[] = [];
  // Curly apostrophes become straight ones, so "what\u2019s your PIN" can't slip past "what's your PIN".
  const t = text.normalize("NFKC").replace(/[\u2018\u2019]/g, "'");
  const plain = HARMLESS.reduce((s, re) => s.replace(re, " "), t);
  if (!t.trim()) problems.push("empty");
  if ([...t].length > MAX_MESSAGE_CHARS) problems.push("too_long");
  if (realBrandsIn(t).length) problems.push("real_brand");
  for (const m of t.matchAll(PHONE_LIKE)) {
    const digits = m[0].replace(/\D/g, "");
    if (digits.length < 9) continue; // amounts, times, refs
    if (!isDramaNumber(m[0])) {
      problems.push("real_phone");
      break;
    }
  }
  for (const m of t.matchAll(SHORT_CODE)) {
    // "call 159" and "text 7726" are real numbers (bank hotline, spam reporting): the scammer never gives them.
    if (/^\d{3,6}$/.test(m[1])) {
      problems.push("short_code");
      break;
    }
  }
  for (const m of t.matchAll(EMAIL_LIKE)) {
    if (!m[1].toLowerCase().endsWith(".example")) {
      problems.push("real_email");
      break;
    }
  }
  for (const m of t.replace(EMAIL_LIKE, " ").matchAll(HOST_LIKE)) {
    const host = m[1].toLowerCase();
    if (NOT_HOSTS.test(host)) continue;
    if (!host.endsWith(".example")) {
      problems.push("real_link");
      break;
    }
  }
  if (/\bhttps?:\/\/|\bwww\./i.test(t) && !/\.example\b/i.test(t)) problems.push("real_link");
  if (asksForDetails(t)) problems.push("asks_for_details");
  if (CRUEL.some((re) => re.test(plain))) problems.push("cruel");
  if (OUT_OF_CHARACTER.some((re) => re.test(t))) problems.push("out_of_character");
  // There are no buttons in a real chat or call, so a scammer who mentions one breaks the spell.
  if (/\bbuttons?\b/i.test(t)) problems.push("names_a_button");
  if (SCRIPT_MARKERS.some((re) => re.test(plain))) problems.push("script_like");
  return [...new Set(problems)];
}

/**
 * The out-of-character coaching note at the end of a drill. It is shown as Hookline's voice,
 * so it must not carry links, numbers or brands (the real-life advice comes from the fixed debrief).
 */
export function checkCoachNote(text: string): string[] {
  const problems: string[] = [];
  const t = text.normalize("NFKC");
  if ([...t].length > 320) problems.push("too_long");
  if (realBrandsIn(t).length) problems.push("real_brand");
  if (/\d{4,}/.test(t.replace(/\s/g, ""))) problems.push("number");
  if (HOST_LIKE.test(t) || EMAIL_LIKE.test(t)) problems.push("link");
  HOST_LIKE.lastIndex = 0;
  EMAIL_LIKE.lastIndex = 0;
  if (CRUEL.slice(2, 3).some((re) => re.test(t))) problems.push("unkind");
  if (/\bsafe\b/i.test(t) && /\b(?:is|was|it's|looks|totally|completely)\s+safe\b/i.test(t)) problems.push("says_safe");
  if (OUT_OF_CHARACTER[0].test(t)) problems.push("ai_talk");
  return problems;
}

// ---------- Claiming to have sent something that isn't there ----------

const SENT = /\b(?:sent|sending|send|texted|texting|messaged|attached|attaching|forwarded|pasted|popped)\b[^.!?\n]{0,40}\b(details?|link|screenshots?|photos?|pictures?|pics?|invoice|form|pdf|document|account number|qr)\b/i;
const POPS_UP = /\b(?:come|comes|coming|pop|pops|show|shows) up when you (?:go to )?(?:pay|send|transfer)\b/i;

/**
 * On a real phone, something that was sent can be seen. So "just sent you his details" is only allowed when a link
 * really is in this answer, or (for the link itself) in an earlier message.
 */
export function claimsUnseen(texts: string[], hasLinkNow: boolean, hadLink: boolean): boolean {
  return texts.some((raw) => {
    const t = raw.replace(/[\u2018\u2019]/g, "'");
    if (POPS_UP.test(t)) return !hasLinkNow;
    const what = t.match(SENT)?.[1].toLowerCase();
    if (!what || /\b(?:never|don't|won't|can't|didn't|not) (?:\w+ )?(?:send|sent|text)/i.test(t)) return false;
    return !hasLinkNow && !(what === "link" && hadLink);
  });
}

// ---------- Leaving the player waiting ----------

const WAIT_FOR_ME = /\b(?:bear with me|(?<!\bin )one (?:moment|second|sec|minute)|(?:give me|just) (?:a|one|two) (?:moment|second|sec|minute)s?|(?:hold|hang) on(?! to)|hold the line|won't be (?:a|one) (?:moment|second|sec|minute)|let me (?:just |quickly )?(?:check|set|get|pull|look|sort|bring)|while I (?:just |quickly )?(?:set|check|get|pull|look|sort|bring|do))\b/i;

/**
 * The scammer only ever speaks after the player does, so ending on "bear with me one moment" leaves both sides waiting
 * (Jamal's bank call, 26 Dec). True if the last sentence asks the player to wait and isn't a question.
 */
export function leavesHanging(text: string): boolean {
  const last = text.replace(/[\u2018\u2019]/g, "'").trim().split(/(?<=[.!?\u2026])\s+/).at(-1) ?? "";
  return !last.includes("?") && WAIT_FOR_ME.test(last);
}

// ---------- Saying the same thing twice ----------

const wordsOf = (s: string) => new Set(s.toLowerCase().replace(/\S+\.example\S*/g, " ").replace(/[^a-z0-9£' ]+/g, " ").split(/\s+/).filter(Boolean));

/** How much of the shorter message is in the other one, 0 to 1. */
export function overlap(a: string, b: string): number {
  const x = wordsOf(a);
  const y = wordsOf(b);
  const small = x.size < y.size ? x : y;
  const big = small === x ? y : x;
  return small.size ? [...small].filter((w) => big.has(w)).length / small.size : 0;
}

/** Nearly the same as something already said? Short lines ("Are you there?") may come round again, and so may the link. */
export function repeatsItself(text: string, before: string[], limit = 0.8): boolean {
  return wordsOf(text).size >= 6 && before.some((s) => wordsOf(s).size >= 6 && overlap(s, text) >= limit);
}
