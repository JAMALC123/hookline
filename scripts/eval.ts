// The test runner (plan step 2.7). Runs the whole test set through the real checker and scores it:
// missed scams, false alarms, per scam type, second-opinion rate, time (screenshots too) and cost.
// Run it after every prompt or rule change. Costs real money unless you use --fake.
//
//   npm run eval -- --fake                 free dry run with a pretend model (checks the runner, not the checker)
//   npm run eval                           whole set: 106 texts + 19 screenshots (prints a cost estimate first)
//   npm run eval -- --yes                  ...and go ahead without asking
//   npm run eval -- --text-only            skip screenshots
//   npm run eval -- --split tune           only the ~70% "tune" rows (look at these when tuning)
//   npm run eval -- --ids s001,g017        just these rows
//   npm run eval -- --limit 20             the first 20 rows after the filters
//   npm run eval -- --runs 3               three runs back to back (the plan's "three in a row")
//   npm run eval -- --max-usd 1.5          stop starting new checks once this much is spent (default 3)
//   npm run eval -- --concurrency 2        checks at once (default 2; more can hit API rate limits)
//
// Why in-process and not over HTTP: the live /api/check allows 20 checks an hour per person and only
// same-site browsers. The runner calls the same function the route calls (checkMessage / checkScreenshot),
// with the same 9-second budget, so verdicts and timings match. It skips only the rate limiter.
//
// Output: a plain-English summary on screen, plus in tests/eval-results/:
//   <time>.md     the summary (safe to share: test-set quotes, no keys)
//   <time>.json   every verdict in full (git-ignored; open it to see why a row went wrong)
//   history.csv   one line per run
//
// Security: needs ANTHROPIC_API_KEY (and WEB_RISK_API_KEY for link look-ups) in .env.local. Never commit them.
// Exit code 1 when a target is missed, so it can gate a CI job later.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { parse } from "csv-parse/sync";
import { checkMessage, MODELS, type CheckOptions, type CheckResult, type CreateFn } from "../lib/check";
import { checkScreenshot } from "../lib/screenshot";
import { CHECK_PROMPT_VERSION } from "../lib/prompt";
import { LOOKUP_VERSION, type Lookups } from "../lib/lookups";
import { formatSummary, historyLine, HISTORY_HEADER, splitOf, summarise, type CaseResult, type Kind, type Label, type Split } from "../lib/eval";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const FAKE = flag("fake");
const OUT = "tests/eval-results";
const IMAGES = "tests/images";

// ---------- The test set ----------

type Case = { id: string; kind: Kind; label: Label; expectedType: string; split: Split; text?: string; file?: string; imageText?: string };

function loadCases(): Case[] {
  type Row = { id: string; text: string; label: string; scam_type: string };
  type Img = { file: string; label: string; message_text: string };
  const rows: Row[] = parse(readFileSync("tests/messages.csv", "utf8"), { columns: true });
  const imgs: Img[] = parse(readFileSync(path.join(IMAGES, "labels.csv"), "utf8"), { columns: true });
  const asLabel = (l: string): Label => {
    if (l !== "scam" && l !== "genuine") throw new Error(`unknown label "${l}"`);
    return l;
  };
  const text: Case[] = rows.map((r) => ({ id: r.id, kind: "text", label: asLabel(r.label), expectedType: r.label === "scam" ? r.scam_type : "", split: splitOf(r.id), text: r.text }));
  const shots: Case[] = imgs
    .filter((i) => existsSync(path.join(IMAGES, i.file)))
    .map((i) => {
      const id = i.file.split("_")[0];
      return { id, kind: "screenshot", label: asLabel(i.label), expectedType: "", split: splitOf(id), file: i.file, imageText: i.message_text.replace(/^\[in\]\s*/, "") };
    });
  return [...text, ...shots];
}

function pick(all: Case[]): Case[] {
  let cs = all;
  if (flag("text-only")) cs = cs.filter((c) => c.kind === "text");
  if (flag("images-only")) cs = cs.filter((c) => c.kind === "screenshot");
  const split = opt("split");
  if (split === "tune" || split === "holdout") cs = cs.filter((c) => c.split === split);
  const ids = opt("ids");
  if (ids) {
    const want = new Set(ids.split(","));
    cs = cs.filter((c) => want.has(c.id));
  }
  const limit = Number(opt("limit") ?? 0);
  return limit > 0 ? cs.slice(0, limit) : cs;
}

// ---------- A pretend model for --fake (free; exercises the runner, not the checker) ----------

const NO_LOOKUPS: Lookups = { version: LOOKUP_VERSION, links: [], incomplete: false, redFlags: [], ms: 0 };

function fakeCreate(imageText?: string): CreateFn {
  return async (body) => {
    await new Promise((r) => setTimeout(r, 20 + Math.random() * 80));
    const turn = body.messages[0].content;
    let out: unknown;
    if (Array.isArray(turn) && turn.some((b) => b.type === "image")) {
      out = { readable: true, text: imageText ?? "", sender: "", channel: "text" };
    } else {
      const msg = String(turn).match(/<message_([a-z0-9]+)>\n([\s\S]*?)\n<\/message_\1>/)?.[2] ?? "";
      const risky = /\[link\]|https?:|www\.|£|verify|urgent|mum|click|account/i.test(msg);
      out = risky
        ? { schema_version: 1, verdict: "scam", scam_type: "other", red_flags: [{ flag: "Pretend red flag", evidence: msg.slice(0, 40), source: "message" }], what_to_do: ["Forward the text to 7726 (free), then delete it."], confidence: "high" }
        : { schema_version: 1, verdict: "no_red_flags", scam_type: "none", red_flags: [], what_to_do: ["If in doubt, check in the official app."], confidence: "high" };
    }
    return {
      id: "fake",
      type: "message",
      role: "assistant",
      model: body.model,
      content: [{ type: "text", text: JSON.stringify(out), citations: null }],
      stop_reason: "end_turn",
      stop_sequence: null,
      usage: { input_tokens: 400, output_tokens: 150, cache_read_input_tokens: 4500, cache_creation_input_tokens: 0 },
    } as unknown as Anthropic.Message;
  };
}

// ---------- Running one case ----------

async function runCase(c: Case): Promise<CaseResult> {
  const base: CheckOptions = FAKE ? { create: fakeCreate(c.imageText), lookups: NO_LOOKUPS } : {};
  const t0 = Date.now();
  const fromCheck = (r: CheckResult, extra: Partial<CaseResult> = {}): CaseResult => ({
    id: c.id,
    kind: c.kind,
    label: c.label,
    expectedType: c.expectedType,
    split: c.split,
    verdict: r.verdict.verdict,
    scamType: r.verdict.scam_type,
    confidence: r.verdict.confidence,
    escalated: r.trace.escalated,
    escalationReason: r.trace.escalationReason,
    decidedBy: r.trace.decidedBy,
    fastVerdict: r.trace.fastVerdict,
    calls: r.trace.calls,
    totalMs: Date.now() - t0,
    costUsd: r.trace.costUsd,
    problems: r.problems,
    redFlags: r.verdict.red_flags,
    whatToDo: r.verdict.what_to_do,
    ...extra,
  });

  if (c.kind === "text") return fromCheck(await checkMessage({ text: c.text! }, { ...base, startedAt: t0 }));

  const shot = await checkScreenshot(readFileSync(path.join(IMAGES, c.file!)), { ...base, startedAt: t0 });
  if (!shot.ok) {
    return { id: c.id, kind: c.kind, label: c.label, expectedType: c.expectedType, split: c.split, unread: shot.reason, escalated: false, calls: [], readMs: shot.readMs, totalMs: Date.now() - t0, costUsd: shot.readCostUsd ?? 0, problems: [], redFlags: [], whatToDo: [] };
  }
  const r = fromCheck(shot.check, { readMs: shot.readMs });
  return { ...r, costUsd: r.costUsd + (shot.readCostUsd ?? 0) };
}

/** Runs cases a few at a time. Stops starting new ones once the spend cap is reached. */
async function runAll(cases: Case[], concurrency: number, maxUsd: number) {
  const results: CaseResult[] = [];
  let spent = 0;
  let next = 0;
  let stopped = false;
  const worker = async () => {
    while (next < cases.length) {
      if (spent >= maxUsd) {
        stopped = true;
        return;
      }
      const c = cases[next++];
      const r = await runCase(c);
      spent += r.costUsd;
      results.push(r);
      const mark = r.label === "scam" && r.verdict === "no_red_flags" ? "  <<< MISSED SCAM" : r.label === "genuine" && r.verdict === "scam" ? "  <<< FALSE ALARM" : "";
      const via = r.escalated ? ` (2nd opinion: ${r.escalationReason})` : "";
      process.stdout.write(`${String(results.length).padStart(3)}/${cases.length} ${c.id.padEnd(4)} ${c.kind === "screenshot" ? "img " : "text"} ${c.label.padEnd(7)} -> ${(r.verdict ?? `unread: ${r.unread}`).padEnd(12)} ${(r.totalMs / 1000).toFixed(1)}s${via}${mark}\n`);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
  // Report in test-set order, not finishing order.
  const order = new Map(cases.map((c, i) => [`${c.kind}:${c.id}`, i]));
  results.sort((a, b) => order.get(`${a.kind}:${a.id}`)! - order.get(`${b.kind}:${b.id}`)!);
  return { results, spent, stopped };
}

// ---------- Main ----------

/**
 * Rough cost per check from the first live run (21 Dec: 6 checks, ~$0.07, half went to the stronger model).
 * Fast model ~$0.001; a stronger-model second opinion ~$0.025; reading a screenshot ~$0.003.
 */
function estimate(cases: Case[]) {
  const per = (c: Case) => 0.001 + 0.6 * 0.025 + (c.kind === "screenshot" ? 0.003 : 0);
  return cases.reduce((s, c) => s + per(c), 0);
}

async function main() {
  const cases = pick(loadCases());
  if (!cases.length) return void console.log("No rows match those options.");
  const runs = Math.max(1, Number(opt("runs") ?? 1));
  const maxUsd = Number(opt("max-usd") ?? 3);
  const concurrency = Number(opt("concurrency") ?? 2);
  const models = FAKE ? "fake" : `${MODELS.fast.id} (${MODELS.fast.effort}) + ${MODELS.strong.id} (${MODELS.strong.effort})`;

  console.log(`${cases.length} checks (${cases.filter((c) => c.kind === "text").length} text, ${cases.filter((c) => c.kind === "screenshot").length} screenshots) x ${runs} run(s). Models: ${models}. Prompt ${CHECK_PROMPT_VERSION}.`);

  if (!FAKE) {
    if (!process.env.ANTHROPIC_API_KEY) {
      console.error("ANTHROPIC_API_KEY is not set. Add it to .env.local (never commit it), or try: npm run eval -- --fake");
      process.exit(2);
    }
    if (!process.env.WEB_RISK_API_KEY) console.warn("Warning: WEB_RISK_API_KEY is not set, so link look-ups come back unknown and more genuine messages will be called suspicious.");
    const est = estimate(cases) * runs;
    console.log(`Estimated cost: about $${est.toFixed(2)} (rough; the real figure is printed at the end). Spend cap per run: $${maxUsd.toFixed(2)} (--max-usd).`);
    if (est > 0.5 && !flag("yes")) {
      console.log("Re-run with --yes to go ahead.");
      return;
    }
  }

  mkdirSync(OUT, { recursive: true });
  const history = path.join(OUT, "history.csv");
  if (!FAKE && !existsSync(history)) writeFileSync(history, HISTORY_HEADER + "\n");

  let passes = 0;
  let failed = false;
  for (let run = 1; run <= runs; run++) {
    if (runs > 1) console.log(`\n=== Run ${run} of ${runs} ===`);
    const { results, spent, stopped } = await runAll(cases, concurrency, maxUsd);
    const when = new Date().toISOString().replace(/\.\d+Z$/, "Z");
    const note = [FAKE ? "FAKE MODEL: these numbers say nothing about the real checker." : "", stopped ? `Stopped early at the $${maxUsd} spend cap: ${results.length} of ${cases.length} checks ran.` : ""].filter(Boolean).join(" ");
    const sum = summarise(results);
    const meta = { when, prompt: CHECK_PROMPT_VERSION, models, note };
    const report = formatSummary(sum, meta);
    console.log("\n" + report);

    const stamp = when.replace(/[:]/g, "-");
    const name = `${stamp}${FAKE ? "-fake" : ""}`;
    writeFileSync(path.join(OUT, `${name}.md`), report);
    writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify({ meta, summary: sum, results }, null, 2));
    if (!FAKE && !stopped) appendFileSync(history, historyLine(sum, meta) + "\n");
    console.log(`Saved ${OUT}/${name}.md and .json. Spent about $${spent.toFixed(4)}.`);

    if (sum.pass && !stopped) passes++;
    else failed = true;
    if (stopped) break;
  }
  if (runs > 1) console.log(`\nTargets met in ${passes} of ${runs} runs${passes === runs ? " in a row" : ""}.`);
  if (failed) process.exitCode = 1;
}

main();
