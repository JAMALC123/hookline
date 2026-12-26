// Takes the personal details out of a message before a copy goes to the test set (plan step 4.5).
//
// Copies in the test set are kept for good, unlike checks (30 days), so this runs twice: when the admin opens the
// box, and again on the server when they save, whatever was typed.
//
// - Links keep the website name only: "https://evil.shop/pay?u=jane" -> "evil.shop/[link]". The name is what the
//   checker looks at; the rest can hold someone's id.
// - Email addresses, phone numbers, card numbers, sort codes, long numbers and postcodes become [placeholders].
// - Names straight after "Hi" or "Dear" become [NAME]. Code can't find every name, address or story,
//   so the admin reads each copy before saving. The page says so.
import { extractFacts } from "./extract";
import { CARD_MASK, redactCards } from "./store";

const GREETING = /\b(Hi|Hello|Hey|Dear|Hiya)([ \t]+)(?:(?:Mr|Mrs|Ms|Miss|Mx|Dr)\.?[ \t]+)?\p{Lu}[\p{L}'’-]+(?:[ \t]+\p{Lu}[\p{L}'’-]+)?/gu;
// Greetings that are part of the scam or the sender's style, not a person's name.
const NOT_NAMES = /^(Mum|Mam|Mom|Dad|Nan|Gran|Grandma|Grandad|Customer|Sir|Madam|Resident|Parent|Patient|Taxpayer|User|Member|Friend|There|Employer|Student|Valued|Winner|Applicant|Client|All|Team)\b/i;

const DATE = /^\d{1,2}[ -]\d{1,2}[ -](?:19|20)\d{2}$/;

export function cleanMessage(input: string): string {
  let text = redactCards(input);
  const { links, emails, cleanText } = extractFacts(text);
  text = cleanText; // hidden characters removed, styled letters made plain

  // Longest first, so a short link that is the start of a longer one can't leave the end behind.
  for (const e of [...emails].sort((a, b) => b.text.length - a.text.length)) text = text.replaceAll(e.text, "[email]");
  for (const l of [...links].sort((a, b) => b.text.length - a.text.length)) {
    const bare = l.text.replace(/^https?:\/\//i, "").replace(/\/$/, "");
    if (![l.host, `${l.host}/[link`].includes(bare.toLowerCase())) text = text.replaceAll(l.text, `${l.host}/[link]`);
  }

  // By shape, not only the numbers extractFacts() is sure about: here, taking out too much is the better mistake.
  text = text
    .replace(/(?<![\w+])(?:\+|\(?0)[\d \t()-]{7,20}\d(?!\d)/g, (m) => (m.replace(/\D/g, "").length > 8 ? "[phone number]" : m))
    .replace(/\b\d{2}[- ]\d{2}[- ]\d{2}\b/g, "[sort code]")
    .replace(/(?<![\d.,£$€])\d(?:[ -]?\d){7,}(?!\d)/g, (m) => (DATE.test(m) ? m : "[number]"))
    .replace(/\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/gi, "[postcode]")
    .replace(GREETING, (all, hi: string, gap: string) => (NOT_NAMES.test(all.slice(hi.length + gap.length)) ? all : `${hi}${gap}[NAME]`));
  return text.replaceAll(CARD_MASK, "[card number]").trim();
}

export type TestRow = { id: string; text: string; label: string; scam_type: string };

/** Rows for tests/messages.csv, in its own style: every value quoted, no header. */
export function toCsv(rows: TestRow[]): string {
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  return rows.map((r) => [`u${r.id.replace(/-/g, "").slice(0, 8)}`, r.text, r.label, r.scam_type].map(q).join(",")).join("\n");
}
