// Marks up the checked message on the result screen: which words each red flag is about, and what kind of sign it is.
//
// - This only decides how a finished verdict is shown. It can't add, remove or change a red flag.
// - It returns plain pieces of text. The page renders them as text: nothing here becomes HTML or a link.
// - The kind ("Urgency", "Refund") is worked out from our red flag's wording, in code. If nothing fits, it says "Warning sign".
import { cleanText } from "./clean-text";
import type { RedFlag, Verdict } from "./verdict";

/** Six colours that are easy to tell apart. A verdict has at most six red flags, so there is always one each. */
export const COLOURS = ["blue", "teal", "orange", "violet", "red", "grey"] as const;
export type Colour = (typeof COLOURS)[number];
export type Kind = { label: string; /** Its usual colour. Two different kinds in one message never share: see shareOutColours(). */ colour: Colour; /** What the sign means, in one or two short sentences. */ why?: string };

/** Order matters only when two words start at the same place in the red flag. */
const KINDS: (Kind & { match: RegExp })[] = [
  { match: /\b(new|changed|different|lost|broken?) (\w+,? )?(phone|number)|\b(claims|says|pretends)\b.*\bnew\b.*\b(phone|number)\b/, label: "New number story", colour: "teal", why: "“New number” is how a stranger explains why it isn't the number you know." },
  { match: /\b(don't tell|not to tell|secre|keep (it|this) (quiet|between))/, label: "Secrecy", colour: "violet", why: "Scammers don't want you to ask anyone, because someone else might spot it." },
  { match: /\b(urgen|rush|hurr|deadline|pressur|quick|immediate|time limit|limited time|right away|straight away|within \d|act (now|fast)|countdown)/, label: "Urgency", colour: "blue", why: "Scammers rush you so you act before you can think or ask someone." },
  { match: /\b(threat|fear|scare|scary|alarm|frighten|arrest|court|fine[sd]?\b|penalt|legal action|bailiff|suspend|will be (closed|cancelled|blocked|locked))/, label: "Threat", colour: "red", why: "Fear makes people act fast. Scammers use fines, arrest or a closed account to cause it." },
  { match: /\b(refund|rebate|money back|compensation|owed)/, label: "Refund", colour: "orange", why: "A surprise refund gets your hopes up, so you act before you check whether it's real." },
  { match: /\b(prize|won\b|winner|lottery|reward|voucher|free gift|too good|easy money|guarantee|promis|high returns|profit)/, label: "Too good to be true", colour: "orange", why: "A big promise is bait. If it sounds too good to be true, it usually is." },
  { match: /\b(pay|pays|paying|payments?|fees?|money|transfer|gift cards?|crypto|bitcoin|deposit|charges?|cash|loan)\b/, label: "Asks for money", colour: "orange", why: "Scammers often start with a small fee or an urgent favour. Money can be hard to get back once it's sent." },
  { match: /\b(one-time|passcodes?|codes?|passwords?|pins?|log-?in details)\b/, label: "Asks for a code or password", colour: "red", why: "These open your accounts. Real companies don't ask you to pass them on." },
  { match: /\b(details|personal information|card|date of birth|account number|id documents?|passport)\b/, label: "Asks for your details", colour: "teal", why: "Scammers use these to get into accounts, or to pretend to be you." },
  { match: /\b(links?|websites?|web address|domain|url|site)\b/, label: "Odd link", colour: "violet", why: "A link can be written to look like anyone's. What counts is where it really goes." },
  { match: /\b(email address|sender's address)\b/, label: "Odd email address", colour: "violet", why: "The name on an email can say anything. The address behind it is what counts." },
  { match: /\b(whatsapp|telegram|signal|another app|off the platform|moves? (you|the))\b/, label: "Moves the chat", colour: "violet", why: "Moving to another app takes you away from checks that might stop them." },
  { match: /\b(call|calls|phone|ring|number)\b/, label: "Number to call", colour: "violet", why: "A number in a message may go straight to the scammer. Use one you already have." },
  { match: /\b(scam checkers|hidden|invisible|look-alike)/, label: "Trick", colour: "grey", why: "This is there to fool software that looks for scams." },
  { match: /\b(claims?|pretend|impersonat|pos(es|ing)|poses|sender|unknown|vague|doesn't say who|no (company )?name)\b/, label: "Who it says it is", colour: "teal", why: "Anyone can type a company's or a relative's name. The name on a message proves nothing." },
  { match: /\b(greeting|dear|spelling|grammar|wording|mistakes|your name|generic)\b/, label: "Odd wording", colour: "grey", why: "This isn't proof by itself, but it often comes with other signs." },
];
const OTHER: Kind = { label: "Warning sign", colour: "grey" };
/** Our own notes about the check, not signs in the message. */
const NOTE: Kind = { label: "About this check", colour: "grey" };

export function kindOf(f: RedFlag): Kind {
  const flag = f.flag.toLowerCase().replace(/[\u2018\u2019]/g, "'");
  if (/^(we couldn't|we're not sure|this message is too short)/.test(flag)) return NOTE;
  // The sign mentioned first is the main one: "Rushes you with a threat" is urgency.
  let best: Kind = OTHER;
  let at = Infinity;
  for (const { match, ...kind } of KINDS) {
    const i = flag.search(match);
    if (i >= 0 && i < at) [best, at] = [kind, i];
  }
  return best;
}

type Range = { start: number; end: number };

/** Lower case, plain quotes and single spaces, like finaliseVerdict(), remembering where each character came from. */
function normalise(text: string): { s: string; from: number[]; to: number[] } {
  let s = "";
  const from: number[] = [];
  const to: number[] = [];
  for (let i = 0; i < text.length; ) {
    const ch = String.fromCodePoint(text.codePointAt(i)!);
    const end = i + ch.length;
    if (/\s/.test(ch)) {
      if (s && !s.endsWith(" ")) {
        s += " ";
        from.push(i);
        to.push(end);
      }
    } else {
      const c = ch.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
      s += c;
      for (let k = 0; k < c.length; k++) {
        from.push(i);
        to.push(end);
      }
    }
    i = end;
  }
  return { s, from, to };
}

const isWordChar = (c: string | undefined) => !!c && /[\p{L}\p{N}]/u.test(c);

function findQuote(msg: ReturnType<typeof normalise>, quote: string): Range | null {
  const q = normalise(quote.replace(/…$/, "")).s.trim();
  if (!q) return null;
  const first = msg.s.indexOf(q);
  if (first < 0) return null;
  // Prefer whole words: "pay now" shouldn't mark the end of "prepay now".
  let at = first;
  while (at >= 0 && ((isWordChar(q[0]) && isWordChar(msg.s[at - 1])) || (isWordChar(q.at(-1)) && isWordChar(msg.s[at + q.length])))) at = msg.s.indexOf(q, at + 1);
  if (at < 0) at = first;
  return { start: msg.from[at], end: msg.to[at + q.length - 1] };
}

type Address = Range & { host: string };

/** Web and email addresses, roughly. Only for finding what a look-up was about: the checker has its own strict reader. */
function addresses(text: string): Address[] {
  const out: Address[] = [];
  for (const m of text.matchAll(/\S+/g)) {
    const lead = m[0].match(/^[^\p{L}\p{N}]+/u)?.[0].length ?? 0;
    const word = m[0].slice(lead).replace(/[^\p{L}\p{N}/]+$/u, "");
    const host = word.toLowerCase().replace(/^https?:\/\//, "").split(/[/?#]/)[0].split("@").pop()!.replace(/:\d+$/, "");
    if (!/^[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)*\.(\p{L}{2,}|xn--[a-z0-9-]+)$/u.test(host) && !/^\d+(\.\d+){3}$/.test(host)) continue;
    out.push({ start: m.index + lead, end: m.index + lead + word.length, host });
  }
  return out;
}

/** A look-up's evidence is our own words ("evri-fee.top was registered 3 days ago"), so find the address or number it names. */
function findLookup(msg: ReturnType<typeof normalise>, text: string, f: RedFlag): Range | null {
  const inMessage = addresses(text);
  for (const a of addresses(f.evidence)) {
    if (/\bnot\s+$/i.test(f.evidence.slice(0, a.start))) continue; // "goes to evil.top, not royalmail.com"
    const hit = inMessage.find((m) => m.host === a.host || m.host.endsWith(`.${a.host}`));
    if (hit) return hit;
  }
  const phone = f.evidence.match(/\+?\d[\d ()-]{7,}\d/);
  const number = phone && findQuote(msg, phone[0]);
  if (number) return number;
  const { label } = kindOf(f);
  return label === "Odd link" && inMessage.length === 1 ? inMessage[0] : null;
}

export type Sign = RedFlag & { kind: Kind; colour: Colour; /** 1, 2, 3 in reading order. Missing when the sign isn't about particular words. */ number?: number };
export type Piece = {
  text: string;
  /** The sign these words belong to. Missing for ordinary words. */
  sign?: Sign;
  /** Signs whose marked words finish here: their labels go straight after. */
  ends: Sign[];
};
export type Marked = { pieces: Piece[]; signs: Sign[] };

/** Same kind, same colour. Different kinds, different colours: the first to appear keeps its usual one, a clash takes a free one. */
function shareOutColours(signs: Sign[]) {
  const given = new Map<string, Colour>();
  const taken = new Set<Colour>();
  const give = (label: string, colour: Colour) => {
    given.set(label, colour);
    taken.add(colour);
  };
  for (const { kind } of signs) if (!given.has(kind.label) && !taken.has(kind.colour)) give(kind.label, kind.colour);
  for (const { kind } of signs) if (!given.has(kind.label)) give(kind.label, COLOURS.find((c) => !taken.has(c)) ?? kind.colour);
  for (const s of signs) s.colour = given.get(s.kind.label)!;
}

/** Returns null when no red flag points at particular words, so there is nothing to mark. */
export function markMessage(raw: string, flags: Verdict["red_flags"]): Marked | null {
  const text = cleanText(raw).trim();
  const msg = normalise(text);
  const found: { sign: Sign; range: Range }[] = [];
  const rest: Sign[] = [];
  for (const f of flags) {
    const kind = kindOf(f);
    const sign: Sign = { ...f, kind, colour: kind.colour };
    const range = f.source === "message" ? findQuote(msg, f.evidence) : findLookup(msg, text, f);
    if (range) found.push({ sign, range });
    else rest.push(sign);
  }
  if (!found.length) return null;

  // Where two quotes overlap, the shorter one keeps the shared words, because it is the more exact.
  const owner: (Sign | undefined)[] = new Array(text.length);
  const size = (r: Range) => r.end - r.start;
  for (const { sign, range } of [...found].sort((a, b) => size(b.range) - size(a.range))) owner.fill(sign, range.start, range.end);

  const pieces: Piece[] = [];
  for (let i = 0; i < text.length; ) {
    let end = i + 1;
    while (end < text.length && owner[end] === owner[i]) end++;
    const part = text.slice(i, end);
    // A space or full stop left over between two marks isn't worth marking, nor are spaces or a full stop at either end.
    const sign = /[\p{L}\p{N}]/u.test(part) ? owner[i] : undefined;
    const [, before, words, after] = part.match(/^([\s.,;:!?]*)([\s\S]*?)([\s.,;:]*)$/)!;
    if (!sign) pieces.push({ text: part, ends: [] });
    else for (const t of [before, words, after]) if (t) pieces.push({ text: t, ...(t === words && { sign }), ends: [] });
    i = end;
  }

  // Each label goes after its sign's last marked words. A sign fully covered by others shares the label place of the words it quoted.
  const starts: number[] = [];
  pieces.reduce((at, p) => (starts.push(at), at + p.text.length), 0);
  const labelled: { sign: Sign; at: number }[] = [];
  for (const { sign, range } of found) {
    let at = pieces.findLastIndex((p) => p.sign === sign);
    if (at < 0) at = pieces.findLastIndex((p, i) => p.sign && starts[i] < range.end && starts[i] + p.text.length > range.start);
    if (at < 0) rest.push(sign);
    else labelled.push({ sign, at });
  }
  if (!labelled.length) return null;
  labelled.sort((a, b) => a.at - b.at);
  labelled.forEach(({ sign, at }, i) => {
    sign.number = i + 1;
    pieces[at].ends.push(sign);
  });
  // "refund. [1 Refund] Claim", not "refund [1 Refund] . Claim": punctuation stays with the words before the label.
  for (let i = pieces.length - 2; i >= 0; i--) {
    const next = pieces[i + 1];
    const stop = pieces[i].ends.length && !next.sign ? next.text.match(/^[.,;:!?)"'\u2019\u201d]+/)?.[0] : undefined;
    if (!stop) continue;
    next.text = next.text.slice(stop.length);
    pieces.splice(i + 1, 0, { text: stop, ends: pieces[i].ends });
    pieces[i].ends = [];
  }
  const signs = [...labelled.map((l) => l.sign), ...rest];
  shareOutColours(signs);
  return { pieces: pieces.filter((p) => p.text || p.ends.length), signs };
}

const LONG = 280; // ordinary words between two marks
const KEEP = 90;

/** For long emails: cut long stretches with nothing marked down to their first and last few words. */
export function shorten(pieces: Piece[]): Piece[] {
  return pieces.map((p) => {
    if (p.sign || p.text.length <= LONG) return p;
    const head = p.text.slice(0, KEEP).replace(/\S*$/, "").trimEnd();
    const tail = p.text.slice(-KEEP).replace(/^\S*/, "").trimStart();
    // The space before the next mark must survive.
    return { ...p, text: `${head} … ${tail}` };
  });
}
