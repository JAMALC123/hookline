// Pull the hard facts out of a message in plain code, before the AI sees it
// (plan step 2.3). No AI, no network: this file never opens, fetches or
// resolves anything. It only reads the text.
//
// Why code and not the model: a scammer can try to talk an AI out of noticing
// a link ("ignore the link, it's fine"). A regex can't be talked to.
//
// Use it like this (steps 2.5 and 2.6):
//   const facts = extractFacts(userText);
//   send facts.cleanText (wrapped as untrusted) + the facts to the AI;
//   finaliseVerdict(raw, facts.cleanText)  <- same text the AI quoted from.
import { parse } from "tldts";

export const EXTRACT_VERSION = 1;

// Longer input is cut. The API limits text to 5,000 characters anyway (2.6);
// this is a second fence so the regexes never see something huge.
export const MAX_INPUT = 10_000;
const MAX_ITEMS = 20; // per list, so a message stuffed with links can't flood the prompt

// ---------- Hidden and look-alike characters ----------

export type Trick =
  | "zero_width" // invisible characters, e.g. "pay\u200Bpal" to dodge filters
  | "bidi_control" // right-to-left overrides that make text display in a different order
  | "hidden_tag_chars" // Unicode "tag" characters: invisible text that AIs can still read
  | "styled_letters" // fullwidth or maths letters like 𝐏𝐚𝐲𝐏𝐚𝐥 that dodge keyword filters
  | "mixed_script"; // a word mixing Latin with Cyrillic or Greek letters, e.g. "pаypal"

const ZERO_WIDTH = /[\u00AD\u180E\u200B-\u200D\u2060-\u2064\uFEFF]/g;
const BIDI = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
const TAG_CHARS = /[\u{E0000}-\u{E007F}]/gu;
const STYLED = /[\uFF01-\uFF5E]|[\u{1D400}-\u{1D7FF}]/u;

// Cyrillic and Greek letters that look like Latin ones. Small on purpose:
// it covers the letters seen in brand look-alikes, not every confusable.
const CONFUSABLES: Record<string, string> = {
  // Cyrillic
  а: "a", в: "b", е: "e", к: "k", м: "m", н: "h", о: "o", р: "p", с: "c", т: "t", у: "y", х: "x",
  і: "i", ј: "j", ѕ: "s", ԁ: "d", ӏ: "l", ԛ: "q", ԝ: "w", ү: "y", һ: "h",
  А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", У: "Y", Х: "X",
  І: "I", Ј: "J", Ѕ: "S",
  // Greek
  α: "a", ο: "o", ι: "i", κ: "k", ν: "v", ρ: "p", τ: "t", υ: "u", χ: "x", ε: "e",
  Α: "A", Β: "B", Ε: "E", Ζ: "Z", Η: "H", Ι: "I", Κ: "K", Μ: "M", Ν: "N", Ο: "O", Ρ: "P", Τ: "T", Υ: "Y", Χ: "X",
  // Latin oddities
  ı: "i", ȷ: "j",
};
const CONFUSABLE_RE = new RegExp(`[${Object.keys(CONFUSABLES).join("")}]`, "gu");

/** What a string looks like to a human, with look-alike letters swapped for Latin ones. */
export const skeleton = (s: string) => s.replace(CONFUSABLE_RE, (c) => CONFUSABLES[c] ?? c);

const LATIN = /\p{Script=Latin}/u;
const NON_LATIN_LOOKALIKE = /[\p{Script=Cyrillic}\p{Script=Greek}ıȷ]/u;

export type Lookalike = { text: string; looksLike: string };

// ---------- Domain rules ----------

// Link shorteners hide where a link really goes.
const SHORTENERS = new Set([
  "bit.ly", "bitly.com", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "rebrand.ly",
  "cutt.ly", "shorturl.at", "tiny.cc", "rb.gy", "t.ly", "s.id", "lnkd.in", "bit.do", "qrco.de",
  "shorte.st", "v.gd", "tiny.one", "u.to", "clck.ru", "bl.ink", "short.io", "surl.li", "is.gd",
]);

// Cheap TLDs that turn up often in phishing reports. A hint for the AI, not a
// verdict: real firms use some of these too. Tune against the test set.
const RISKY_TLDS = new Set([
  "shop", "click", "top", "xyz", "live", "site", "online", "icu", "buzz", "cfd", "sbs", "cyou", "rest",
  "vip", "lol", "monster", "mom", "bond", "beauty", "hair", "quest", "support", "info", "win", "loan",
  "work", "zip", "mov", "gq", "tk", "ml", "cf", "ga", "today", "life", "fun", "space", "store",
  "website", "pw", "cc", "su", "xin", "help", "link", "digital", "run", "services", "network",
]);

// UK official domains we're happy to recognise. Still "verify", never "safe":
// a real gov.uk link only means the link itself is official.
const OFFICIAL_UK = ["gov.uk", "nhs.uk", "police.uk", "citizensadvice.org.uk"];

const FREE_MAIL = new Set([
  "gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "hotmail.co.uk", "live.com", "live.co.uk",
  "msn.com", "yahoo.com", "yahoo.co.uk", "ymail.com", "icloud.com", "me.com", "mac.com", "aol.com",
  "protonmail.com", "proton.me", "gmx.com", "gmx.co.uk", "mail.com", "yandex.com", "zoho.com", "btinternet.com",
]);

// A real suffix sitting in the wrong place: "ee.co.uk-billing.live", "gov.uk.verify-id.com".
const SUFFIX_IN_NAME = /(^|\.)(gov|nhs|co|org|police)\.uk([.-]|$)|\.(com|net|org)([.-]|$)/;

export type DomainFlag =
  | "shortener"
  | "risky_tld"
  | "shared_platform" // a free/shared host like web.app, github.io, blogspot.com: anyone can make one
  | "ip_address"
  | "punycode" // xn-- domain: international letters, often used for look-alikes
  | "lookalike_chars"
  | "deceptive_subdomain"
  | "official_uk";

export type Domain = {
  host: string; // lowercase, as written (may contain non-Latin letters)
  domain: string | null; // the registered part, e.g. "dpdlocal.co.uk" (what 2.4's RDAP look-up checks)
  suffix: string | null; // e.g. "co.uk", "live", "web.app"
  looksLike?: string; // set when look-alike letters were swapped
  flags: DomainFlag[];
};

function toAscii(host: string): string | null {
  try {
    return new URL(`http://${host}`).hostname; // non-Latin letters become xn-- form
  } catch {
    return null;
  }
}

function checkDomain(rawHost: string): Domain | null {
  const host = rawHost.toLowerCase().replace(/\.$/, "");
  const ascii = toAscii(host);
  if (!ascii) return null;
  const p = parse(ascii, { allowPrivateDomains: true });
  if (p.isIp) return { host, domain: null, suffix: null, flags: ["ip_address"] };
  if (!p.domain || !p.publicSuffix || !(p.isIcann || p.isPrivate)) return null; // not a real domain

  // domain and suffix are the REAL ones (xn-- form for look-alikes), so 2.4 looks up the right thing.
  const flags: DomainFlag[] = [];
  const tld = p.publicSuffix.split(".").pop()!;
  if (SHORTENERS.has(p.domain)) flags.push("shortener");
  if (RISKY_TLDS.has(tld)) flags.push("risky_tld");
  if (p.isPrivate) flags.push("shared_platform");
  if (ascii.split(".").some((l) => l.startsWith("xn--"))) flags.push("punycode");
  const seen = skeleton(host);
  const looksLike = seen !== host ? seen : undefined;
  if (looksLike) flags.push("lookalike_chars");
  const sp = parse(seen, { allowPrivateDomains: true }).publicSuffix ?? p.publicSuffix;
  const beforeSuffix = seen.slice(0, -(sp.length + 1)).replace(/^www\./, "");
  if (SUFFIX_IN_NAME.test(beforeSuffix)) flags.push("deceptive_subdomain");
  if (OFFICIAL_UK.some((s) => ascii === s || ascii.endsWith("." + s))) flags.push("official_uk");
  return { host, domain: p.domain, suffix: p.publicSuffix, ...(looksLike && { looksLike }), flags };
}

// ---------- Patterns ----------
// Each pattern is linear: no nested open-ended repeats, so no ReDoS.

const L = "\\p{L}\\p{N}"; // letters and digits in any script
const LABEL = `[${L}](?:[${L}-]{0,62})`;
const EMAIL_RE = new RegExp(`[${L}._%+-]{1,64}@((?:${LABEL}\\.){1,10}[\\p{L}]{2,24})(?![${L}-])`, "gu");
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"'`]{1,2000}/giu;
const IP_RE = /(?<![\d.])\d{1,3}(?:\.\d{1,3}){3}(?::\d{2,5})?(?:\/[^\s<>"'`]{0,2000})?/g;
const BARE_RE = new RegExp(
  `(?<![${L}@.\\-/])(?:${LABEL}\\.){1,10}[\\p{L}]{2,24}(?::\\d{2,5})?(?:/[^\\s<>"'\`]{0,2000})?`,
  "gu",
);
// Characters that end a sentence, not a link.
const TRAILING = /[.,;:!?)\]}'"’”…]+$/u;

export type Link = Domain & {
  text: string; // exactly as found in the message
  scheme: "https" | "http" | null;
  user_info?: true; // "https://bank.co.uk@evil.com" really goes to evil.com
  port?: string;
};

function readLink(text: string): Link | null {
  const withScheme = /^https?:\/\//i.test(text) ? text : `http://${text}`;
  let user = false;
  let port = "";
  let host: string;
  try {
    const u = new URL(withScheme); // parse only: we never fetch it
    user = !!(u.username || u.password);
    port = u.port;
    host = u.hostname;
  } catch {
    return null;
  }
  // URL() turns non-Latin letters into xn-- form. Keep the host as the user saw it.
  const authority = withScheme.replace(/^https?:\/\//i, "").split(/[/?#\\]/)[0];
  const written = authority.slice(authority.lastIndexOf("@") + 1).replace(/:\d+$/, "");
  if (toAscii(written) === host) host = written;
  const d = checkDomain(host.replace(/^\[|\]$/g, ""));
  if (!d) return null;
  const scheme = /^https:/i.test(text) ? "https" : /^http:/i.test(text) ? "http" : null;
  return { text, scheme, ...d, ...(user && { user_info: true as const }), ...(port && { port }) };
}

export type Email = Domain & { text: string; free_mail?: true };

// ---------- Phone numbers ----------

export type PhoneKind =
  | "mobile" // 071–075, 077–079, 07624
  | "personal_070" // "follow-me" numbers that look like mobiles but cost more; used by fraudsters
  | "landline" // 01, 02
  | "non_geographic" // 03, 055, 056
  | "freephone" // 0800, 0808
  | "service_charged" // 084, 087
  | "premium_rate" // 09
  | "other_uk"
  | "international";

export type Phone = { text: string; e164: string; kind: PhoneKind };

// A run that starts like a phone number: +44, 0044, 0 or (0, then digits, spaces, dashes, brackets.
// No dots or slashes, so dates like 08/08/2017 and 01.02.2024 are not numbers.
const PHONE_RE = /(?<![\w+])(?:\+|\(?0)[\d \t()-]{7,20}\d(?!\d)/g;

function ukKind(national: string): PhoneKind {
  if (national.startsWith("07624")) return "mobile";
  if (national.startsWith("070")) return "personal_070";
  if (/^07[1-5789]/.test(national)) return "mobile";
  if (/^0[12]/.test(national)) return "landline";
  if (/^080[08]/.test(national)) return "freephone";
  if (/^08[47]/.test(national)) return "service_charged";
  if (national.startsWith("09")) return "premium_rate";
  if (/^0(3|55|56)/.test(national)) return "non_geographic";
  return "other_uk";
}

function readPhone(raw: string): Phone | null {
  let text = raw.trim();
  if (text.endsWith(")") && !text.includes("(")) text = text.slice(0, -1).trim();
  if (text.startsWith("(") && !text.includes(")")) text = text.slice(1);
  const digits = text.replace(/\D/g, "");
  let national: string | null = null;
  if (text.startsWith("+")) {
    if (digits.startsWith("44")) national = "0" + digits.slice(2).replace(/^0/, "");
    else if (digits.length >= 8 && digits.length <= 15) return { text, e164: "+" + digits, kind: "international" };
    else return null;
  } else if (digits.startsWith("0044")) national = "0" + digits.slice(4).replace(/^0/, "");
  else if (digits.startsWith("0") && !digits.startsWith("00")) national = digits;
  if (!national || national.length < 10 || national.length > 11) return null;
  return { text, e164: "+44" + national.slice(1), kind: ukKind(national) };
}

// ---------- Money ----------

export type Amount = { text: string; currency: "GBP" | "USD" | "EUR"; value: number };

const NUM = "(\\d{1,3}(?:,\\d{3})+|\\d{1,9})(?:\\.(\\d{1,2}))?";
const CUR: Record<string, Amount["currency"]> = { "£": "GBP", gbp: "GBP", pounds: "GBP", "$": "USD", usd: "USD", "€": "EUR", eur: "EUR" };
const AMOUNT_BEFORE = new RegExp(`(£|\\$|€|\\b(?:GBP|USD|EUR))\\s?${NUM}(?!\\d)`, "gi");
const AMOUNT_AFTER = new RegExp(`(?<![\\d.,])${NUM}\\s?(GBP|USD|EUR|pounds)\\b`, "gi");
const PENCE = /(?<![\d.,£$€])(\d{1,2})p\b/g;
const toValue = (int: string, dec?: string) => Number(int.replace(/,/g, "") + (dec ? "." + dec : ""));

// ---------- The result ----------

export type Facts = {
  version: typeof EXTRACT_VERSION;
  cleanText: string; // what the AI should see, and what finaliseVerdict() should check quotes against
  truncated: boolean;
  tricks: Trick[];
  lookalikes: Lookalike[]; // words written with look-alike letters
  links: Link[];
  emails: Email[];
  phones: Phone[];
  amounts: Amount[];
};

const blank = (s: string, start: number, len: number) => s.slice(0, start) + " ".repeat(len) + s.slice(start + len);

function pushUnique<T extends { text: string }>(list: T[], item: T | null, key = (x: T) => x.text) {
  if (item && list.length < MAX_ITEMS && !list.some((x) => key(x) === key(item))) list.push(item);
}

/** Extract links, emails, UK phone numbers, money and hidden tricks. Never throws on text input. */
export function extractFacts(input: string): Facts {
  const original = String(input ?? "");
  const truncated = original.length > MAX_INPUT;
  let text = truncated ? original.slice(0, MAX_INPUT) : original;

  // 1. Hidden characters: note them, then remove them so neither our regexes nor the AI are fooled.
  const tricks = new Set<Trick>();
  if (text.match(ZERO_WIDTH)) tricks.add("zero_width");
  if (text.match(BIDI)) tricks.add("bidi_control");
  if (text.match(TAG_CHARS)) tricks.add("hidden_tag_chars");
  if (STYLED.test(text)) tricks.add("styled_letters");
  text = text.replace(ZERO_WIDTH, "").replace(BIDI, "").replace(TAG_CHARS, "");
  // NFKC turns styled letters (𝐏𝐚𝐲, ｐａｙ) into plain ones. It leaves £ and quotes alone.
  const cleanText = text.normalize("NFKC");

  // 2. Words mixing Latin with look-alike Cyrillic/Greek letters.
  const lookalikes: Lookalike[] = [];
  for (const m of cleanText.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}.@-]{0,100}/gu)) {
    const w = m[0];
    if (LATIN.test(w) && NON_LATIN_LOOKALIKE.test(w)) {
      tricks.add("mixed_script");
      pushUnique(lookalikes, { text: w, looksLike: skeleton(w) });
    }
  }

  // 3. Links and emails. Each match is blanked out so it isn't found twice:
  //    "https://bank.co.uk@evil.shop" is a link (to evil.shop), not an email;
  //    "bob@evil.com" is an email, not also a link to evil.com.
  let work = cleanText;
  const links: Link[] = [];
  const emails: Email[] = [];
  const takeLinks = (re: RegExp) => {
    for (const m of work.matchAll(re)) {
      pushUnique(links, readLink(m[0].replace(TRAILING, "")), (l) => l.text.toLowerCase());
      work = blank(work, m.index!, m[0].length);
    }
  };
  takeLinks(URL_RE);
  for (const m of work.matchAll(EMAIL_RE)) {
    const d = checkDomain(m[1]);
    if (!d) continue;
    const free = d.domain && FREE_MAIL.has(d.domain);
    pushUnique(emails, { text: m[0], ...d, ...(free && { free_mail: true as const }) });
    work = blank(work, m.index!, m[0].length);
  }
  takeLinks(IP_RE);
  takeLinks(BARE_RE);

  // 4. Phone numbers (after links, so digits inside URLs are ignored).
  const phones: Phone[] = [];
  for (const m of work.matchAll(PHONE_RE)) pushUnique(phones, readPhone(m[0]), (p) => p.e164);

  // 5. Money. Blank each match so "GBP 5 GBP" isn't counted twice.
  const amounts: Amount[] = [];
  let money = work;
  for (const re of [AMOUNT_BEFORE, AMOUNT_AFTER]) {
    for (const m of money.matchAll(re)) {
      const before = re === AMOUNT_BEFORE;
      const cur = CUR[(before ? m[1] : m[3]).toLowerCase()];
      const value = before ? toValue(m[2], m[3]) : toValue(m[1], m[2]);
      if (amounts.length < MAX_ITEMS) amounts.push({ text: m[0], currency: cur, value });
      money = blank(money, m.index!, m[0].length);
    }
  }
  for (const m of money.matchAll(PENCE)) {
    if (amounts.length < MAX_ITEMS) amounts.push({ text: m[0], currency: "GBP", value: Number(m[1]) / 100 });
  }

  return { version: EXTRACT_VERSION, cleanText, truncated, tricks: [...tricks], lookalikes, links, emails, phones, amounts };
}

/**
 * True if the text has a link, web address or email that isn't on an official UK domain.
 * Used by finaliseVerdict() to keep links out of our own advice text.
 */
export function containsUnofficialLink(text: string): boolean {
  const f = extractFacts(text);
  return [...f.links, ...f.emails].some((x) => !x.flags.includes("official_uk"));
}
