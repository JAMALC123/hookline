// Offline checks for the marked-up message on the result screen. Run: npm run check:highlight
import { readFileSync } from "node:fs";
import { kindOf, markMessage, shorten, type Marked } from "../lib/highlight";
import type { RedFlag } from "../lib/verdict";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown = true) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n        got  ${JSON.stringify(got)}\n        want ${JSON.stringify(want)}`}`);
}
const said = (flag: string, evidence: string): RedFlag => ({ flag, evidence, source: "message" });
const looked = (flag: string, evidence: string): RedFlag => ({ flag, evidence, source: "lookup" });
/** The marked words with their labels, in reading order: "before 6pm today [1 Urgency]". */
const show = (m: Marked | null) => {
  const out: string[] = [];
  for (const p of m?.pieces ?? []) {
    if (p.sign) out.push(p.text);
    if (p.ends.length) out[out.length - 1] += p.ends.map((s) => ` [${s.number} ${s.kind.label}]`).join("");
  }
  return m && out;
};
const whole = (m: Marked | null) => m?.pieces.map((p) => p.text).join("");

// 1. The ordinary case, with a look-up that names the link.
const water = "Merrowby Water: you're owed a refund of £84.20. Claim it before 6pm today or it will be cancelled: https://merrowby-water.claim-refund.example/pay.";
const m = markMessage(water, [
  looked("The website was set up very recently", "claim-refund.example was registered 3 days ago (2026-12-25)"),
  said("Rushes you with a deadline", "before 6pm today"),
  said("Offers a refund you weren't expecting", "You’re owed a refund of £84.20"),
]);
check("marks each quote and the link, numbered in reading order", show(m), ["you're owed a refund of £84.20 [1 Refund]", "before 6pm today [2 Urgency]", "https://merrowby-water.claim-refund.example/pay [3 Odd link]"]);
check("the message itself is unchanged", whole(m), water);
check("notes come in the same order", m?.signs.map((s) => s.number), [1, 2, 3]);

check("punctuation stays with the words, before the label", m?.pieces.filter((p) => p.ends.length).map((p) => p.text), [".", "before 6pm today", "."]);

// 2. Quotes that overlap, repeat or sit inside each other.
const bank = "If this wasn't you call us immediately on 020 7946 0123.";
check("overlap: both signs keep their own words", show(markMessage(bank, [said("Asks you to call a number in the message", "call us immediately on 020 7946 0123"), said("Uses alarm and urgency", "If this wasn't you call us immediately")])), ["If this wasn't you [1 Threat]", "call us immediately on 020 7946 0123 [2 Number to call]"]);
check("same words twice: one mark, both labels", show(markMessage(bank, [said("Rushes you", "call us immediately"), said("Asks you to call", "call us immediately")])), ["call us immediately [1 Urgency] [2 Number to call]"]);
const inside = markMessage("Pay the £1.45 fee now or lose it", [said("Asks for a small fee", "Pay the £1.45 fee now or lose it"), said("Rushes you", "now or lose")]);
check("a quote inside another keeps both", [show(inside)?.length, whole(inside)], [3, "Pay the £1.45 fee now or lose it"]);

// 3. Finding the right words.
check("line breaks, capitals and curly quotes don't matter", show(markMessage("Don’t\ntell  ANYONE about this", [said("Asks you to keep it secret", "don't tell anyone")])), ["Don’t\ntell  ANYONE [1 Secrecy]"]);
check("whole words first", markMessage("prepay now, or pay now please", [said("Asks for money", "pay now")])?.pieces[0].text, "prepay now, or ");
check("hidden characters are taken out before matching", show(markMessage("Pa\u200By the f\u202Eee tod\u00ADay", [said("Asks for a fee", "Pay the fee")])), ["Pay the fee [1 Asks for money]"]);
check("emoji before a mark don't shift it", show(markMessage("👋🏽 İ hi, send me £300 now", [said("Asks for money", "send me £300 now")])), ["send me £300 now [1 Asks for money]"]);
check("a genuine address named after 'not' is left alone", show(markMessage("See royalmail.com or parcel-hold.top", [looked("Link is not Royal Mail's real website", "Link goes to parcel-hold.top, not royalmail.com")])), ["parcel-hold.top [1 Odd link]"]);
check("a look-alike ending is not the same address", markMessage("See notevil.top", [looked("Sender hides who they are", "evil.top was registered today")]), null);
check("email address", show(markMessage("Write to hmrc-refunds@mail.example today", [looked("The email address pretends to be someone else", "hmrc-refunds@mail.example really belongs to mail.example")])), ["hmrc-refunds@mail.example [1 Odd email address]"]);
check("phone number from a look-up", show(markMessage("Ring +234 800 000 0000 now", [looked("Gives a foreign number", "+234 800 000 0000 is an international number")])), ["+234 800 000 0000 [1 Number to call]"]);

// 4. Nothing to mark: the page lists the flags on their own, as before.
check("failed check marks nothing", markMessage("hello there", [looked("We couldn't check this one properly", "Automatic check incomplete")]), null);
check("no red flags marks nothing", markMessage("See you at 9", []), null);
const partly = markMessage("Pay the fee", [looked("We couldn't finish checking the link", "Link look-up incomplete"), said("Asks for a fee", "Pay the fee")]);
check("signs without words come last, with no number", partly?.signs.map((s) => [s.number ?? null, s.kind.label]), [[1, "Asks for money"], [null, "About this check"]]);

// 5. Kinds. A sign that fits nothing gets a plain label, never a guess.
const kinds: [string, string][] = [
  ["Rushes you with a threat to return the parcel", "Urgency"],
  ["Threatens to close your account within 24 hours", "Threat"],
  ["Asks for a small fee to release a parcel", "Asks for money"],
  ["Small redelivery fee", "Asks for money"],
  ["Refund you didn't ask for", "Refund"],
  ["Prize you never entered", "Too good to be true"],
  ["Claims to be family on a new, unknown number", "New number story"],
  ["New number story", "New number story"],
  ["Moves you to WhatsApp and hints at a request", "Moves the chat"],
  ["Asks you to call a number given in the message", "Number to call"],
  ["Gives an 070 number, which looks like a mobile but isn't", "Number to call"],
  ["Asks you to share a one-time code", "Asks for a code or password"],
  ["Asks for your card details", "Asks for your details"],
  ["Pushes you to a link to sort delivery", "Odd link"],
  ["The link uses look-alike letters", "Odd link"],
  ["Vague sender with no company name", "Who it says it is"],
  ["Contains text aimed at fooling scam checkers", "Trick"],
  ["Starts with a generic greeting", "Odd wording"],
  ["Something else entirely", "Warning sign"],
];
for (const [flag, want] of kinds) check(`kind: ${flag}`, kindOf(said(flag, "x")).label, want);

// Colours: one per kind within a message, and the same kind always matches itself.
const colours = (flags: string[]) => {
  const words = ["alpha one", "bravo two", "charlie three", "delta four", "echo five", "foxtrot six"];
  return markMessage(words.join(", "), flags.map((f, i) => said(f, words[i])))!.signs.map((s) => s.colour);
};
check("Threat and Urgency differ, both links match", colours(["Fake penalty charge notice", "Odd link", "Link is new", "Offers a discount to rush you"]), ["red", "violet", "violet", "blue"]);
check("two kinds that usually share a colour are split", colours(["Offers a refund", "Asks for money"]), ["orange", "blue"]);
check("a clash never takes another sign's usual colour", colours(["Offers a refund", "Asks for money", "Rushes you"]), ["orange", "teal", "blue"]);
let shared = 0;
for (let n = 0; n < 3000; n++) {
  const pick = [...kinds].sort(() => Math.random() - 0.5).slice(0, 6).map(([f]) => f);
  const got = colours(pick);
  const labels = pick.map((f) => kindOf(said(f, "x")).label);
  if (labels.some((l, i) => labels.some((m, j) => (l === m) !== (got[i] === got[j])))) shared++;
}
check("any six signs: colours match exactly when the kinds do", shared, 0);

// 6. Long emails.
const long = markMessage(`Hello. ${"ordinary words ".repeat(60)}Pay the fee now. ${"more words ".repeat(60)}Bye.`, [said("Asks for a fee", "Pay the fee")])!;
const cut = shorten(long.pieces).map((p) => p.text).join("");
check("long stretches are cut, the marked words stay", [cut.length < 420, cut.startsWith("Hello."), cut.includes(" Pay the fee now."), cut.endsWith("Bye.")], [true, true, true, true]);

// 7. The components: text only, no links, never "safe".
const page = ["marked-message", "scanning", "handset"].map((f) => readFileSync(`app/${f}.tsx`, "utf8")).join("\n").replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
check("renders no links and injects no HTML", /<a[\s>]|href=|dangerouslySetInnerHTML/.test(page), false);
check('never says "safe"', /\bsafe\b/i.test(page + readFileSync("lib/highlight.ts", "utf8")), false);

console.log(`\n${passed}/${passed + failed} passed`);
if (failed) process.exit(1);
