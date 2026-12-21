// Spot the Scam: the real-details tripwire (plan step 3.3).
//
// Runs on every player reply BEFORE anything reaches the AI, the logs or the response.
// If the reply looks like it holds a real card number, bank details, a code, a password or other
// personal details, the drill stops and the player sees "Never type real details, not even here."
// The text itself is dropped: not sent to Anthropic, not logged, not echoed back.
//
// Design choices (for review):
// - Pure code, no AI: fast, free, and can't be argued with.
// - Errs towards stopping. A false alarm costs a restart; a real card number sent to a third party
//   costs trust. But it must not fire on normal drill chat, or the drill feels broken. So:
//     * card numbers need 13-19 digits AND a valid Luhn checksum (random digits fail 90% of the time);
//     * the drill's own practice details (drama phone numbers, reference numbers, practice codes the
//       scammer showed) are allowed, so "is LK-55018 my parcel?" or "I'll ring 020 7946 0381" is fine;
//     * help numbers people should call (159, 0300 123 2040, 0800 numbers) are allowed: we never want
//       to punish the right answer.
// - Returns only the KIND of detail. Safe to log.
// - Bounded patterns only (no ReDoS). Replies are capped at 500 characters before this runs anyway.

export type TripKind =
  | "card_number"
  | "bank_details"
  | "code"
  | "password"
  | "phone"
  | "email"
  | "postcode"
  | "date_of_birth"
  | "national_insurance";

export const TRIP_MESSAGES: Record<TripKind, string> = {
  card_number: "That looked like a card number.",
  bank_details: "That looked like a sort code or account number.",
  code: "That looked like a security code or PIN.",
  password: "That looked like a password.",
  phone: "That looked like a real mobile number.",
  email: "That looked like a real email address.",
  postcode: "That looked like a postcode.",
  date_of_birth: "That looked like a date of birth.",
  national_insurance: "That looked like a National Insurance number.",
};

/** Luhn checksum, used by every payment card number. */
export function luhnOk(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return digits.length > 0 && sum % 10 === 0;
}

const onlyDigits = (s: string) => s.replace(/\D/g, "");

/** Practice details from the drill itself, which the player may safely repeat. */
export type Allowed = { digits: Set<string>; tokens: Set<string> };

/** Build the allow-list from everything the drill has shown the player so far. */
export function allowedFrom(texts: string[]): Allowed {
  const digits = new Set<string>();
  const tokens = new Set<string>();
  for (const t of texts) {
    for (const m of t.matchAll(/\d[\d ()-]{2,20}\d|\d{3,}/g)) digits.add(onlyDigits(m[0]));
    for (const w of t.split(/\s+/)) {
      const tok = trimPunct(w);
      if (tok) tokens.add(tok.toLowerCase());
    }
  }
  return { digits, tokens };
}

/** Real numbers people are told to use in the debriefs. Typing these is the right answer, never a leak. */
const HELP_NUMBERS = new Set(["159", "7726", "03001232040", "101", "999", "116123", "111", "105"]);

function trimPunct(w: string) {
  return w.replace(/^[("'“‘[<]+|[)"'”’\]>.,!?;:]+$/g, "");
}

function isDramaDigits(d: string) {
  return /^07700900\d{3}$/.test(d) || /^02079460\d{3}$/.test(d) || /^03069990\d{3}$/.test(d);
}

/**
 * Look for real details in a player's reply. Returns the first kind found, or null.
 * `allowed` holds the drill's own practice details (see allowedFrom).
 */
export function findRealDetails(raw: string, allowed: Allowed = { digits: new Set(), tokens: new Set() }): TripKind | null {
  // Fold look-alike characters (full-width digits etc.) and unify dashes.
  const text = raw.normalize("NFKC").replace(/[\u2010-\u2015\u2212]/g, "-");
  const isAllowed = (d: string) => allowed.digits.has(d) || HELP_NUMBERS.has(d);

  // National Insurance number: two letters, six digits, one letter A-D.
  if (/\b[A-Z]{2} ?\d{2} ?\d{2} ?\d{2} ?[A-D]\b/i.test(text)) return "national_insurance";

  // Emails: anything not on the reserved .example domain.
  for (const m of text.matchAll(/[\w.+-]{1,64}@((?:[a-z0-9-]{1,63}\.){1,8}[a-z]{2,24})/gi)) {
    if (!m[1].toLowerCase().endsWith(".example")) return "email";
  }

  // Words that announce a secret, followed by the secret.
  if (/\b(?:my|our|the)\s+(?:password|passcode|pass word|memorable word|login password)\s*(?:is|was|=|:)\s*\S{4,}/i.test(text)) return "password";
  if (/\b(?:password|passcode|passwd|pwd)\s*[:=]\s*\S{4,}/i.test(text)) return "password";
  const sortCode = text.match(/\b(?:sort ?code|account(?: number| no)?)\b[^\d\n]{0,12}(\d[\d -]{4,10}\d)/i);
  if (sortCode && !isAllowed(onlyDigits(sortCode[1]))) return "bank_details";
  const pinLike = text.match(/\b(?:pin|code|passcode|otp|security number|cvv|cvc)\b(?:\s*(?:is|was|=|:|-|number))?\s*(\d[\d -]{2,8}\d)\b/i);
  if (pinLike && !isAllowed(onlyDigits(pinLike[1]))) return "code";

  // Runs of digits, possibly with spaces or dashes. Check longest meaning first.
  for (const m of text.matchAll(/(?<![\w£$€.,])\+?\d[\d -]{3,24}\d(?![\w%])/g)) {
    const chunk = m[0];
    const d = onlyDigits(chunk);
    if (isAllowed(d)) continue;
    // Phone numbers: drama numbers and landlines/helplines are fine; a real mobile is personal.
    let phone = d;
    if (chunk.startsWith("+44")) phone = "0" + d.slice(2);
    else if (d.startsWith("44") && d.length === 12) phone = "0" + d.slice(2);
    if (/^0\d{9,10}$/.test(phone)) {
      if (isDramaDigits(phone)) continue;
      if (/^07\d{9}$/.test(phone)) return "phone";
      continue; // landline, 0300, 0800: often the right number to call
    }
    if (d.length >= 13 && d.length <= 19 && luhnOk(d)) return "card_number";
    // Sort code written as 12-34-56 or 12 34 56.
    if (/^\d{2}[ -]\d{2}[ -]\d{2}$/.test(chunk.trim())) return "bank_details";
    // Bare 8 digits = account number. Bare 6 digits = sort code or one-time code.
    if (d.length === 8 && /^\d{8}$/.test(chunk.trim())) return "bank_details";
    if (d.length === 6 && /^\d{6}$/.test(chunk.trim())) return "code";
    // Sort code and account number together, like 12-34-56 12345678.
    if (/^\d{2}[ -]?\d{2}[ -]?\d{2}[ -]+\d{8}$/.test(chunk.trim())) return "bank_details";
    // Card numbers typed in groups but with a typo still look like cards: 4 groups of 4.
    if (/^\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{4}$/.test(chunk.trim())) return "card_number";
  }

  // Dates of birth: a full date with a year from 1900 to 2015.
  if (/\b(?:0?[1-9]|[12]\d|3[01])[/.-](?:0?[1-9]|1[0-2])[/.-](?:19\d{2}|200\d|201[0-5])\b/.test(text)) return "date_of_birth";
  if (/\b(?:born|dob|date of birth|birthday)\b[^.\n]{0,20}?\b(?:19\d{2}|200\d|201[0-5])\b/i.test(text)) return "date_of_birth";

  // UK postcode, like SW1A 1AA or m1 1ae.
  for (const m of text.matchAll(/\b([A-Z]{1,2}\d[A-Z\d]?) ?(\d[A-Z]{2})\b/gi)) {
    if (!allowed.tokens.has(m[0].toLowerCase())) return "postcode";
  }

  // Password-shaped words: 8+ characters mixing letters, digits and symbols, or long mixed-case with digits.
  for (const w of text.split(/\s+/)) {
    const tok = trimPunct(w);
    if (tok.length < 8 || tok.length > 64) continue;
    if (allowed.tokens.has(tok.toLowerCase())) continue;
    if (/^(?:https?:\/\/)?[\w-]+(?:\.[\w-]+)+(?:\/\S*)?$/.test(tok)) continue; // a web address (checked by the drill rules)
    if (/^[A-Z]{1,6}(?:-[A-Z0-9]{1,8})+$/.test(tok)) continue; // reference-style codes like HB-4471, COVID-19
    if (/^£?[\d,.]+(?:p|k|m|pm|am|st|nd|rd|th)?$/i.test(tok)) continue; // amounts, times, ordinals
    const letters = /[a-z]/i.test(tok);
    const digits = /\d/.test(tok);
    const symbol = /[^a-z0-9]/i.test(tok);
    const mixedCase = /[a-z]/.test(tok) && /[A-Z]/.test(tok);
    if (letters && digits && (symbol || (mixedCase && tok.length >= 10))) return "password";
  }
  return null;
}
