// The one verdict format every check returns (plan step 2.2).
// The AI's answer is untrusted: it goes through finaliseVerdict() before
// anything reaches the user. If it fails, we fail towards caution.
import { z } from "zod";
import scamTypes from "./scam-types.json";
import { containsUnofficialLink } from "./extract";

export const SCHEMA_VERSION = 1;

// There is no "safe". The best verdict is "no red flags, but verify".
export const VERDICTS = ["scam", "suspicious", "no_red_flags"] as const;
export const CONFIDENCE = ["low", "medium", "high"] as const;
export const SCAM_TYPES = scamTypes as [string, ...string[]];

// Always shown with no_red_flags. Added by code, not left to the AI.
export const VERIFY_LINE =
  "Even so, check it through the official route: use the app, website or phone number you already trust, not anything in this message.";

// Model-written text must not carry links: a phishing URL echoed back
// in our own UI would look endorsed. Evidence may quote links, but the
// UI must render it as plain text, never as a clickable anchor.
// Official sites we're happy to name in advice (gov.uk, nhs.uk, police.uk,
// citizensadvice.org.uk; shown as plain text, not links). Uses the step 2.3
// extractor, so every real TLD counts (.shop, .click, ...), and look-alikes
// such as "secure-gov.uk" or "gov.uk.evil.com" are not official.
const hasLink = (s: string) => containsUnofficialLink(s);
const plain = (max: number) =>
  z.string().trim().min(1).max(max).refine((s) => !hasLink(s), "contains a link");

export const RedFlagSchema = z.object({
  flag: plain(80), // short, plain English: "Asks you to pay a fee to redeliver"
  evidence: z.string().trim().min(1).max(200), // quoted exactly from the message or a look-up
  source: z.enum(["message", "lookup"]),
});

export const VerdictSchema = z
  .object({
    schema_version: z.literal(SCHEMA_VERSION),
    verdict: z.enum(VERDICTS),
    scam_type: z.enum(SCAM_TYPES),
    red_flags: z.array(RedFlagSchema).max(6),
    what_to_do: z.array(plain(160)).min(1).max(4),
    confidence: z.enum(CONFIDENCE),
  })
  .strict() // unknown keys (e.g. "safe": true) are rejected
  .superRefine((v, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: "custom", message });
    if (v.verdict === "no_red_flags") {
      if (v.scam_type !== "none") issue("no_red_flags needs scam_type none");
      if (v.red_flags.length) issue("no_red_flags cannot list red flags");
    } else {
      if (v.scam_type === "none") issue(`${v.verdict} needs a scam_type`);
      if (!v.red_flags.length) issue(`${v.verdict} needs at least one red flag`);
    }
  });

export type Verdict = z.infer<typeof VerdictSchema>;
export type RedFlag = z.infer<typeof RedFlagSchema>;

// Used when the AI's answer is broken, made up or missing. Never "no red flags".
export const FALLBACK: Verdict = {
  schema_version: SCHEMA_VERSION,
  verdict: "suspicious",
  scam_type: "other",
  red_flags: [
    { flag: "We couldn't check this one properly", evidence: "Automatic check incomplete", source: "lookup" },
  ],
  what_to_do: [
    "Don't click links, call numbers or reply to this message.",
    "Contact the company or person through a route you already trust.",
    "Forward scam texts to 7726 (free).",
  ],
  confidence: "low",
};

/**
 * For a greeting such as "hi": nothing to quote, so no AI answer could pass our evidence rule.
 * Still amber, because a bare greeting from a stranger is how some scams start.
 */
export const TOO_SHORT: Verdict = {
  schema_version: SCHEMA_VERSION,
  verdict: "suspicious",
  scam_type: "other",
  red_flags: [
    { flag: "This message is too short for us to judge", evidence: "Only a word or so, with no link, number or request to check", source: "lookup" },
  ],
  what_to_do: [
    "If you don't know who sent it, you don't need to reply. Some scams start with just a greeting.",
    "If it might be someone you know, contact them on the number you already have for them.",
    "If they write again, check the whole conversation here before you act on it.",
  ],
  confidence: "low",
};

const norm = (s: string) =>
  s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim();

export type Result = { verdict: Verdict; problems: string[] };

/** Placeholders the test set and redacted messages use: [link], [NAME], [REDACTED LINK]. */
const PLACEHOLDER = /\[[^\]\n]{1,30}\]/g;
export const MIN_EVIDENCE_CHARS = 6;

/**
 * True when a message quote is too thin to show a worried person anything:
 * fewer than 6 letters or digits once placeholders are taken out.
 * "[link]", "Y", "Hi" fail; "unpaid fee of £1.45", "URGENT", "07700 900123" pass.
 */
export function isWeakEvidence(evidence: string): boolean {
  const left = evidence.replace(PLACEHOLDER, " ").match(/[\p{L}\p{N}]/gu)?.length ?? 0;
  return left < MIN_EVIDENCE_CHARS;
}

const cutAtWord = (t: string, max: number) => {
  if (t.length <= max) return t;
  const head = t.slice(0, max - 1);
  const sp = head.lastIndexOf(" ");
  return (sp > max / 2 ? head.slice(0, sp) : head).replace(/[\s,;:.-]+$/, "") + "…";
};

/**
 * Step 2.7: the first live eval saw 13% of fast-model answers thrown away for wording slips
 * (a red flag over 80 characters, a web address in the advice, "suspicious" with scam_type "none"),
 * each costing a second-opinion call. For warning verdicts only, fix those slips in place instead:
 * shorten long text, drop the one flag or step with a link, use scam_type "other".
 * Never applied to "no_red_flags": an all-clear with a broken answer still gets a second opinion.
 * Mutates `data`; returns what it changed (rule names only, for logs and the eval).
 */
function salvage(data: unknown): string[] {
  if (!data || typeof data !== "object") return [];
  const d = data as Record<string, unknown>;
  if (d.verdict !== "scam" && d.verdict !== "suspicious") return [];
  const out: string[] = [];
  if (d.scam_type === "none") {
    d.scam_type = "other";
    out.push("salvaged: scam_type none -> other");
  }
  if (Array.isArray(d.red_flags)) {
    const before = d.red_flags.length;
    d.red_flags = d.red_flags.filter((f) => !(f && typeof f === "object" && typeof f.flag === "string" && hasLink(f.flag)));
    if ((d.red_flags as unknown[]).length < before) out.push("salvaged: dropped red flag with a link in its wording");
    for (const f of d.red_flags as Record<string, unknown>[]) {
      if (f && typeof f.flag === "string" && f.flag.trim().length > 80) {
        f.flag = cutAtWord(f.flag.trim(), 80);
        out.push("salvaged: shortened red flag");
      }
    }
  }
  if (Array.isArray(d.what_to_do)) {
    const steps = d.what_to_do.filter((w) => !(typeof w === "string" && hasLink(w)));
    // Keep at least one step; if every step had a link, leave it for the schema to reject.
    if (steps.length && steps.length < d.what_to_do.length) {
      d.what_to_do = steps;
      out.push("salvaged: dropped advice step with a link");
    }
    d.what_to_do = (d.what_to_do as unknown[]).map((w) => {
      if (typeof w === "string" && w.trim().length > 160) {
        out.push("salvaged: shortened advice step");
        return cutAtWord(w.trim(), 160);
      }
      return w;
    });
  }
  return out;
}

/**
 * Advice that calls the message safe or genuine breaks our first rule. The prompt forbids it, and this makes sure.
 * Matched as a statement ("it looks genuine", "safe to reply"), so "the bank's real number" and “safe account” stay.
 */
const IS = "(?:\\b(?:is|are|looks?|seems?|appears?|sounds?|(?:should|must|will) be)|\\b(?:it|that|this|everything|all)['\u2019]s)\\s+(?:like\\s+|to be\\s+)?";
const VERY = "(?:(?:all|both|most|very|quite|almost|really|actually|probably|likely|certainly|definitely|perfectly|completely|totally|100%)\\s+)*";
const GOOD = "(?:safe|genuine|legit|legitimate|harmless|trustworthy|authentic|real)";
const CLEARS = [
  new RegExp(`${IS}${VERY}(?:${GOOD}\\b(?!-)|(?:fine|ok|okay)\\b(?!\\s+to\\b))`, "i"),
  new RegExp(`${IS}${VERY}(?:an?|the)\\s+${VERY}${GOOD}\\s+(?:[\\w-]+\\s+){0,2}(?:message|text|email|letter|link|website|reminder|notification|alert|request)\\b`, "i"),
  /\bsafe(?: for you)? to\b|\bsafely (?:reply|respond|click|open|tap|pay|use|follow|call|ring)\b/i,
  /\b(?:nothing|no need|no reason) to worry\b|\b(?:not|isn['\u2019]t) a scam\b/i,
];
/** What comes just before turns it into a warning: "check whether it is", "that doesn't mean it's", "it isn't safe to". */
const WARNS = /(?:\b(?:if|whether|unless|until|check|confirm|verify|ask|prove|proves|so you know|make sure|(?:to|not) be sure|not sure)|n['\u2019]t (?:be )?sure|(?:\b(?:not|never|cannot)|n['\u2019]t)(?:\s+\w+)?\s+(?:assume|think|believe|mean|trust|rely))(?:\s+[\w'\u2019]+){0,4}\s*$|(?:\b(?:not|never|cannot|no longer)|n['\u2019]t)(?:\s+\w+)?\s*$/i;

/** True if a sentence tells the person the message is all right. */
export function callsItSafe(sentence: string): boolean {
  return CLEARS.some((re) => {
    const m = re.exec(sentence);
    return !!m && !WARNS.test(sentence.slice(0, m.index));
  });
}

/** The advice without any such sentence. The verdict never changes because of it. */
const withoutAllClear = (steps: string[]) =>
  steps.map((s) => s.split(/(?<=[.!?])\s+/).filter((x) => !callsItSafe(x)).join(" ")).filter(Boolean);

/**
 * Turn the AI's raw answer into a verdict we're willing to show.
 * - raw: whatever the model returned (string or parsed JSON)
 * - messageText: the text the user checked (or the text read from a screenshot)
 * Never throws. `problems` explains any downgrade, for logs and the eval.
 */
export function finaliseVerdict(raw: unknown, messageText: string): Result {
  let data = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      return { verdict: FALLBACK, problems: ["not valid JSON"] };
    }
  }

  if (data && typeof data === "object") data = structuredClone(data); // salvage() edits it
  const salvaged = salvage(data);
  const parsed = VerdictSchema.safeParse(data);
  if (!parsed.success) {
    // Rule names and field paths only (e.g. "red_flags.0.flag: contains a link"), never the
    // rejected value, so these are safe to log. Custom rule messages are fixed strings we wrote.
    return { verdict: FALLBACK, problems: parsed.error.issues.map((i) => `${i.path.join(".") || "root"}: ${i.code === "custom" ? i.message : i.code}`) };
  }
  const v = structuredClone(parsed.data);
  const problems: string[] = [...salvaged];

  // Evidence from the message must really be in the message. Drop made-up quotes.
  const text = norm(messageText);
  const real = v.red_flags.filter((f) => f.source === "lookup" || text.includes(norm(f.evidence)));
  if (real.length < v.red_flags.length) problems.push(`dropped ${v.red_flags.length - real.length} red flag(s) with evidence not in the message`);
  // A quote must show the person something: "[link]" or "Y" proves nothing (step 2.7).
  const kept = real.filter((f) => f.source === "lookup" || !isWeakEvidence(f.evidence));
  if (kept.length < real.length) problems.push(`dropped ${real.length - kept.length} red flag(s) with weak evidence`);
  v.red_flags = kept;
  if (v.verdict !== "no_red_flags" && !v.red_flags.length) {
    return { verdict: FALLBACK, problems: [...problems, "no real evidence left"] };
  }

  // A missed scam is the worst error: an unsure "all clear" becomes "suspicious".
  if (v.verdict === "no_red_flags" && v.confidence === "low") {
    problems.push("low-confidence no_red_flags raised to suspicious");
    return { verdict: { ...FALLBACK, red_flags: [{ flag: "We're not sure about this one", evidence: "Low confidence", source: "lookup" }] }, problems };
  }

  // Never "safe", in our own advice either.
  const steps = withoutAllClear(v.what_to_do);
  if (steps.join() !== v.what_to_do.join()) {
    problems.push("dropped advice that called the message safe");
    v.what_to_do = steps.length || v.verdict === "no_red_flags" ? steps : [...FALLBACK.what_to_do];
  }

  // The best verdict always tells people to verify. Code adds it, not the AI.
  if (v.verdict === "no_red_flags" && !v.what_to_do.includes(VERIFY_LINE)) {
    v.what_to_do = [...v.what_to_do.slice(0, 3), VERIFY_LINE];
  }

  return { verdict: v, problems };
}
