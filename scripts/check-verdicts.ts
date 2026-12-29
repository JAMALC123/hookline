// Runs sample AI answers through finaliseVerdict() and checks the outcome.
// Run: npx tsx scripts/check-verdicts.ts
import { readFileSync } from "node:fs";
import { callsItSafe, FALLBACK, finaliseVerdict, VERIFY_LINE } from "../lib/verdict";

type Example = {
  name: string;
  message: string;
  raw: unknown;
  expect: { verdict: string; clean: boolean; has_verify_line?: boolean };
};

const examples: Example[] = JSON.parse(readFileSync("tests/verdicts/examples.json", "utf8"));
let failed = 0;

for (const ex of examples) {
  const { verdict, problems } = finaliseVerdict(ex.raw, ex.message);
  const errs: string[] = [];
  if (verdict.verdict !== ex.expect.verdict) errs.push(`verdict ${verdict.verdict}, wanted ${ex.expect.verdict}`);
  if (ex.expect.clean !== (problems.length === 0)) errs.push(`problems: ${problems.join("; ") || "none"}`);
  if (ex.expect.has_verify_line && !verdict.what_to_do.includes(VERIFY_LINE)) errs.push("missing verify line");
  if ((verdict.verdict as string) === "safe") errs.push('said "safe"');

  if (errs.length) failed++;
  console.log(`${errs.length ? "FAIL" : "PASS"}  ${ex.name}`);
  errs.forEach((e) => console.log(`        ${e}`));
  if (process.argv.includes("-v") && problems.length) console.log(`        (caught: ${problems.join("; ")})`);
}

// ---------- Our own advice never calls a message safe ----------

let total = examples.length;
const ok = (good: boolean, name: string) => {
  total++;
  if (!good) failed++;
  console.log(`${good ? "PASS" : "FAIL"}  ${name}`);
};

const ALL_CLEARS = [
  "This message is safe to reply to.", "It looks genuine.", "This is a genuine delivery text.", "It is probably legitimate.", "This appears to be real.",
  "The link is safe.", "It\u2019s safe.", "You can safely click the link.", "This isn't a scam.", "There is nothing to worry about.", "Safe to open.",
  "This should be fine.", "We think this is genuine.", "This looks like a real email from your bank.", "You can be sure this is genuine.", "Don't worry, this is safe.",
  "It is 100% safe.", "If you booked this, it is safe to reply.", "Check the time: this is genuine.", "This means it's safe.",
];
for (const t of ALL_CLEARS) ok(callsItSafe(t), `an all-clear: ${t}`);

const WARNINGS = [
  "Check whether it is genuine on the company's own website.", "Ring the bank's real number.", "Use the company's real app.", "Banks never ask you to move money to a \u201csafe account\u201d.",
  "Call 159 to reach your bank safely.", "It isn't safe to reply.", "It is not safe to click the link.", "It\u2019s never safe to share a code.", "That doesn't mean it's genuine.",
  "Don't assume it's real.", "A logo doesn't prove it is genuine.", "Make sure it is genuine before you pay.", "Even if it looks real, don't tap the link.", "Ask them if this is real.",
  "It's fine to ring them on the number you already have.", "Genuine delivery firms don't ask for a fee by text.", "To be safe, ring the surgery.", "Keep your account safe: change your password.",
  "You can't be sure it's genuine, so ring them.", "Agree a safe word with your family.", "Don't reply until you know it is genuine.", "You can't safely click a link in a text.",
  VERIFY_LINE, ...FALLBACK.what_to_do,
];
for (const t of WARNINGS) ok(!callsItSafe(t), `not an all-clear: ${t}`);

const answer = (verdict: string, what_to_do: string[]) => ({
  schema_version: 1, verdict, scam_type: verdict === "no_red_flags" ? "none" : "parcel", confidence: "high", what_to_do,
  red_flags: verdict === "no_red_flags" ? [] : [{ flag: "Asks you to pay a fee", evidence: "a fee of £1.45", source: "message" }],
});
const run = (verdict: string, steps: string[]) => finaliseVerdict(answer(verdict, steps), "Pay a fee of £1.45 today").verdict;
for (const level of ["scam", "suspicious", "no_red_flags"]) ok(run(level, ["This is safe to reply to."]).verdict === level, `the verdict stays ${level}`);
ok(run("no_red_flags", ["This is safe to reply to."]).what_to_do.join() === VERIFY_LINE, "no red flags: only the verify line is left");
ok(run("scam", ["It looks genuine."]).what_to_do.join() === FALLBACK.what_to_do.join(), "scam: advice with nothing left gets the standard steps");
ok(run("scam", ["It looks genuine. Don't tap the link.", "Delete it."]).what_to_do.join("|") === "Don't tap the link.|Delete it.", "only the sentence goes, not the step");

console.log(`\n${total - failed}/${total} passed`);
process.exit(failed ? 1 : 0);
