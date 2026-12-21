// Runs sample AI answers through finaliseVerdict() and checks the outcome.
// Run: npx tsx scripts/check-verdicts.ts
import { readFileSync } from "node:fs";
import { finaliseVerdict, VERIFY_LINE } from "../lib/verdict";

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

console.log(`\n${examples.length - failed}/${examples.length} passed`);
process.exit(failed ? 1 : 0);
