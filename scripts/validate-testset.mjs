// Checks tests/messages.csv before you commit it.
// Run: node scripts/validate-testset.mjs
import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";

const FILE = "tests/messages.csv";
const LABELS = ["scam", "genuine"];
const TYPES = [
  "hi_mum", "parcel", "tax_refund", "government", "bank_impersonation", "subscription",
  "romance", "investment", "job_task", "marketplace", "energy_refund",
  "account_hacked", "prize_lottery", "other", "none",
];

// Things that look like real personal data. Ofcom's drama range
// (07700 900000-900999) is allowed, so use it when you replace numbers.
const PII = [
  [/\b07\d{3}\s?\d{6}\b/g, "UK mobile", (m) => !/^07700\s?900\d{3}$/.test(m)],
  [/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, "email address", (m) => !/@example\.(com|org|co\.uk)$/i.test(m)],
  [/\b\d{2}-\d{2}-\d{2}\b/g, "sort code", () => true],
  [/\b\d{8}\b/g, "8-digit number (account?)", () => true],
  [/\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/g, "UK postcode", () => true],
];

const rows = parse(readFileSync(FILE), { columns: true, skip_empty_lines: true, trim: true });
const errors = [], warnings = [];
const ids = new Set();

rows.forEach((r, i) => {
  const at = `row ${i + 2} (id ${r.id ?? "?"})`;
  for (const col of ["id", "text", "label", "scam_type"]) {
    if (!(col in r)) { errors.push(`missing column "${col}"`); return; }
  }
  if (!r.id) errors.push(`${at}: empty id`);
  if (ids.has(r.id)) errors.push(`${at}: duplicate id`);
  ids.add(r.id);
  if (!r.text) errors.push(`${at}: empty text`);
  if (!LABELS.includes(r.label)) errors.push(`${at}: label must be scam or genuine, got "${r.label}"`);
  if (!TYPES.includes(r.scam_type)) errors.push(`${at}: unknown scam_type "${r.scam_type}"`);
  if (r.label === "genuine" && r.scam_type !== "none") errors.push(`${at}: genuine rows need scam_type none`);
  if (r.label === "scam" && r.scam_type === "none") errors.push(`${at}: scam rows need a scam_type`);
  for (const [re, name, isReal] of PII) {
    for (const m of r.text.match(re) ?? []) if (isReal(m)) warnings.push(`${at}: possible ${name}: ${m}`);
  }
});

const count = (f) => rows.filter(f).length;
const scams = count((r) => r.label === "scam");
const genuine = count((r) => r.label === "genuine");
console.log(`${rows.length} rows: ${scams} scam, ${genuine} genuine (target 50 + 50)`);
const byType = {};
rows.filter((r) => r.label === "scam").forEach((r) => (byType[r.scam_type] = (byType[r.scam_type] ?? 0) + 1));
console.log("Scams by type:", byType);
warnings.forEach((w) => console.log("CHECK  " + w));
errors.forEach((e) => console.log("ERROR  " + e));
process.exit(errors.length ? 1 : 0);
