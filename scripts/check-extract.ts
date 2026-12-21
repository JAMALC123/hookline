// Tests for lib/extract.ts (plan step 2.3).
// Run: npm run check:extract   (add -v to print what each test-set row produced)
//
// 1. Hand-written cases in tests/extract/cases.json (some point at rows in tests/messages.csv).
// 2. Every row of tests/messages.csv: never throws, is fast, and finds a link wherever one is written.
// 3. Hostile input: huge or repetitive text must still finish quickly (no regex blow-ups).
import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import { extractFacts, type Facts } from "../lib/extract";

type Row = { id: string; text: string; label: string; scam_type: string };
type Partial = Record<string, unknown> & { flags?: string[]; notFlags?: string[] };
type Case = {
  name: string;
  text?: string;
  csvId?: string;
  expect: Partial & {
    cleanText?: string;
    tricks?: string[];
    links?: Partial[];
    emails?: Partial[];
    phones?: Partial[];
    amounts?: Partial[];
  };
};

const verbose = process.argv.includes("-v");
const rows: Row[] = parse(readFileSync("tests/messages.csv"), { columns: true });
const byId = new Map(rows.map((r) => [r.id, r]));
const cases: Case[] = JSON.parse(readFileSync("tests/extract/cases.json", "utf8"));
let failed = 0;
let total = 0;

function report(name: string, errs: string[]) {
  total++;
  if (errs.length) failed++;
  console.log(`${errs.length ? "FAIL" : "PASS"}  ${name}`);
  errs.forEach((e) => console.log(`        ${e}`));
}

// Each expected item must match the found item at the same position; lists must be the same length.
function compareList(kind: string, want: Partial[], got: Record<string, unknown>[], errs: string[]) {
  if (want.length !== got.length) {
    errs.push(`${kind}: wanted ${want.length}, found ${got.length} ${JSON.stringify(got.map((g) => g.text))}`);
    return;
  }
  want.forEach((w, i) => {
    const g = got[i];
    for (const [k, v] of Object.entries(w)) {
      if (k === "flags") {
        for (const f of v as string[]) if (!(g.flags as string[]).includes(f)) errs.push(`${kind}[${i}] missing flag ${f} (has ${g.flags})`);
      } else if (k === "notFlags") {
        for (const f of v as string[]) if ((g.flags as string[]).includes(f)) errs.push(`${kind}[${i}] should not have flag ${f}`);
      } else if (g[k] !== v) errs.push(`${kind}[${i}].${k}: wanted ${JSON.stringify(v)}, got ${JSON.stringify(g[k])}`);
    }
  });
}

// ---- 1. Cases ----
console.log("Cases");
for (const c of cases) {
  const text = c.csvId ? byId.get(c.csvId)?.text : c.text;
  if (text === undefined) {
    report(c.name, [`no text (csvId ${c.csvId} not in tests/messages.csv?)`]);
    continue;
  }
  const f = extractFacts(text);
  const errs: string[] = [];
  const e = c.expect;
  if (e.cleanText !== undefined && f.cleanText !== e.cleanText) errs.push(`cleanText: got ${JSON.stringify(f.cleanText)}`);
  if (e.tricks && [...e.tricks].sort().join() !== [...f.tricks].sort().join()) errs.push(`tricks: wanted ${e.tricks}, got ${f.tricks}`);
  for (const kind of ["links", "emails", "phones", "amounts"] as const) {
    if (e[kind]) compareList(kind, e[kind]!, f[kind] as unknown as Record<string, unknown>[], errs);
  }
  report(c.name, errs);
}

// ---- 2. Whole test set ----
console.log("\nTest set (tests/messages.csv)");
const LINK_WRITTEN = /https?:\/\/|www\./i;
const errs: string[] = [];
const counts = { scam: { rows: 0, links: 0, phones: 0, emails: 0, amounts: 0 }, genuine: { rows: 0, links: 0, phones: 0, emails: 0, amounts: 0 } };
const flagCounts: Record<string, Record<string, number>> = { scam: {}, genuine: {} };
let slowest = 0;
for (const r of rows) {
  let f: Facts;
  const t0 = performance.now();
  try {
    f = extractFacts(r.text);
  } catch (err) {
    errs.push(`${r.id}: threw ${err}`);
    continue;
  }
  const ms = performance.now() - t0;
  slowest = Math.max(slowest, ms);
  if (ms > 50) errs.push(`${r.id}: took ${ms.toFixed(1)} ms`);
  if (LINK_WRITTEN.test(r.text) && !f.links.length) errs.push(`${r.id}: has a link but none found`);
  if (f.amounts.some((a) => !Number.isFinite(a.value))) errs.push(`${r.id}: bad amount`);

  const label = r.label === "scam" ? "scam" : "genuine";
  const c = counts[label];
  c.rows++;
  for (const k of ["links", "phones", "emails", "amounts"] as const) if (f[k].length) c[k]++;
  for (const x of [...f.links, ...f.emails]) for (const fl of x.flags) flagCounts[label][fl] = (flagCounts[label][fl] ?? 0) + 1;
  for (const t of f.tricks) flagCounts[label][t] = (flagCounts[label][t] ?? 0) + 1;

  if (verbose) {
    const bits = [
      ...f.links.map((l) => `link ${l.text} [${l.flags}]`),
      ...f.emails.map((e) => `email ${e.text} [${e.flags}]`),
      ...f.phones.map((p) => `phone ${p.text} (${p.kind})`),
      ...f.amounts.map((a) => `money ${a.text}`),
      ...f.tricks.map((t) => `trick ${t}`),
    ];
    if (bits.length) console.log(`        ${r.id}: ${bits.join(" | ")}`);
  }
}
report(`all ${rows.length} rows: no errors, links found, under 50 ms each (slowest ${slowest.toFixed(1)} ms)`, errs);
for (const label of ["scam", "genuine"] as const) {
  const c = counts[label];
  const flags = Object.entries(flagCounts[label]).map(([k, v]) => `${k} ${v}`).join(", ") || "none";
  console.log(`        ${label}: ${c.rows} rows; with links ${c.links}, phones ${c.phones}, emails ${c.emails}, money ${c.amounts}; flags: ${flags}`);
}

// ---- 3. Hostile input ----
console.log("\nHostile input (must finish in under 250 ms)");
const hostile: [string, string][] = [
  ["10,000 x 'a.'", "a.".repeat(5000)],
  ["10,000 x '0 '", "0 ".repeat(5000)],
  ["long dashed label", "a-".repeat(5000) + ".com"],
  ["huge URL", "https://" + "a".repeat(9990)],
  ["many @ signs", "a@".repeat(5000)],
  ["many £ signs", "£1,".repeat(3000)],
  ["many links", Array.from({ length: 500 }, (_, i) => `x${i}.shop`).join(" ")],
  ["50,000 characters (truncated)", "Call 07700 900461 ".repeat(3000)],
  ["many zero-width", "\u200b".repeat(10000)],
];
for (const [name, text] of hostile) {
  const t0 = performance.now();
  const errs: string[] = [];
  try {
    const f = extractFacts(text);
    if (f.links.length > 20 || f.phones.length > 20 || f.emails.length > 20 || f.amounts.length > 20) errs.push("more than 20 items in a list");
  } catch (err) {
    errs.push(`threw ${err}`);
  }
  const ms = performance.now() - t0;
  if (ms > 250) errs.push(`took ${ms.toFixed(0)} ms`);
  report(`${name} (${ms.toFixed(1)} ms)`, errs);
}

console.log(`\n${total - failed}/${total} passed`);
process.exit(failed ? 1 : 0);
