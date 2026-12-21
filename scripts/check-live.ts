// Run a few real checks against the Claude API (plan step 2.5). Costs real money, a little.
// The full scored run over all 106 messages is step 2.7 (scripts/eval.ts).
//
// Needs ANTHROPIC_API_KEY in .env.local (and WEB_RISK_API_KEY for link look-ups).
//
//   npm run check:live                      6 messages from the test set (3 scam, 3 genuine)
//   npm run check:live -- --ids s001,g011   just these rows
//   npm run check:live -- --text "Hi Mum, new number..."
//   npm run check:live -- --image tests/images/S01_scam_44-7700-900482.png
//   npm run check:live -- --n 20            20 rows (asks before spending more than ~$0.50)
import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import { checkMessage, MODELS, type CheckResult } from "../lib/check";
import { checkScreenshot } from "../lib/screenshot";

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

if (!process.env.ANTHROPIC_API_KEY) {
  console.error("ANTHROPIC_API_KEY is not set. Add it to .env.local (never commit it), then run: npm run check:live");
  process.exit(1);
}

type Row = { id: string; text: string; label: string; scam_type: string };

function show(id: string, expected: string, r: CheckResult) {
  const v = r.verdict;
  const missed = expected === "scam" && v.verdict === "no_red_flags";
  const falseAlarm = expected === "genuine" && v.verdict === "scam";
  const mark = missed ? "  <<< MISSED SCAM" : falseAlarm ? "  <<< FALSE ALARM" : "";
  console.log(`\n${id}  expected ${expected}  ->  ${v.verdict} (${v.scam_type}, ${v.confidence})${mark}`);
  for (const f of v.red_flags) console.log(`   ! ${f.flag}  [${f.source}: "${f.evidence}"]`);
  for (const s of v.what_to_do) console.log(`   > ${s}`);
  const t = r.trace;
  const calls = t.calls.map((c) => `${c.model} ${c.outcome} ${c.ms}ms`).join(", then ");
  console.log(`   ${calls}${t.escalated ? ` (escalated: ${t.escalationReason})` : ""} | total ${t.totalMs}ms | ~$${t.costUsd.toFixed(4)}`);
  if (r.problems.length) console.log(`   problems: ${r.problems.join("; ")}`);
  return { missed, falseAlarm, ms: t.totalMs, cost: t.costUsd };
}

async function main() {
  console.log(`Models: fast ${MODELS.fast.id} (${MODELS.fast.effort}), strong ${MODELS.strong.id} (${MODELS.strong.effort})`);

  const text = arg("text");
  if (text) return void show("text", "?", await checkMessage({ text }));

  const image = arg("image");
  if (image) {
    const r = await checkScreenshot(readFileSync(image));
    if (!r.ok) return void console.log(`Could not read the screenshot: ${r.reason}`);
    console.log(`Read in ${r.readMs}ms:\n---\n${r.transcript}\n---`);
    return void show(image, "?", r.check);
  }

  const rows: Row[] = parse(readFileSync("tests/messages.csv", "utf8"), { columns: true });
  let pick: Row[];
  const ids = arg("ids");
  if (ids) {
    const want = new Set(ids.split(","));
    pick = rows.filter((r) => want.has(r.id));
  } else {
    const n = Number(arg("n") ?? 6);
    const scams = rows.filter((r) => r.label === "scam");
    const genuine = rows.filter((r) => r.label === "genuine");
    // Spread the picks across the file rather than taking the first few.
    const spread = (list: Row[], k: number) => Array.from({ length: Math.min(k, list.length) }, (_, i) => list[Math.floor((i * list.length) / k)]);
    pick = [...spread(scams, Math.ceil(n / 2)), ...spread(genuine, Math.floor(n / 2))];
    // Rough worst case: every check escalates to the strong model.
    const worst = pick.length * 0.03;
    if (worst > 0.5 && !args.includes("--yes")) {
      console.log(`This could cost up to about $${worst.toFixed(2)}. Re-run with --yes to go ahead.`);
      return;
    }
  }

  let missed = 0, falseAlarms = 0, ms = 0, cost = 0;
  for (const row of pick) {
    const s = show(row.id, row.label, await checkMessage({ text: row.text }));
    missed += +s.missed;
    falseAlarms += +s.falseAlarm;
    ms += s.ms;
    cost += s.cost;
  }
  console.log(`\n${pick.length} checks | missed scams: ${missed} | false alarms: ${falseAlarms} | avg ${Math.round(ms / pick.length)}ms | total ~$${cost.toFixed(4)}`);
}

main();
