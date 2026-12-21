// Offline tests for step 2.7: the eval scoring, the weak-evidence rule, rule-only rejection reasons,
// and stopping a check that has timed out. No API key, no cost.  npm run check:eval
import Anthropic from "@anthropic-ai/sdk";
import { finaliseVerdict, isWeakEvidence } from "../lib/verdict";
import { checkMessage, type CreateFn } from "../lib/check";
import type { Lookups } from "../lib/lookups";
import { formatSummary, historyLine, outcomeOf, splitOf, summarise, type CaseResult } from "../lib/eval";

let passed = 0;
let failed = 0;
function ok(cond: unknown, name: string) {
  if (cond) passed++;
  else {
    failed++;
    console.log(`FAIL ${name}`);
  }
}

const NO_LOOKUPS: Lookups = { version: 1, links: [], incomplete: false, redFlags: [], ms: 0 };
const CANARY = "CANARY-7f3a";

const answer = (x: object): string =>
  JSON.stringify({ schema_version: 1, verdict: "scam", scam_type: "parcel", red_flags: [], what_to_do: ["Forward the text to 7726 (free), then delete it."], confidence: "high", ...x });
const message = (text: string, stop: Anthropic.Message["stop_reason"] = "end_turn") =>
  ({
    id: "m",
    type: "message",
    role: "assistant",
    model: "x",
    content: [{ type: "text", text, citations: null }],
    stop_reason: stop,
    stop_sequence: null,
    usage: { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  }) as unknown as Anthropic.Message;

const PARCEL = `Your parcel is on hold. Pay the £1.45 redelivery fee at [link] today ${CANARY}`;

async function main() {
  // ---------- Weak evidence ----------
  for (const q of ["[link]", "Y", "Hi", "[REDACTED LINK]", "  [link] ", "£1"]) ok(isWeakEvidence(q), `weak: ${JSON.stringify(q)}`);
  for (const q of ["unpaid fee of £1.45", "URGENT", "07700 900123", "Need a favour", "reply with 'Y'"]) ok(!isWeakEvidence(q), `not weak: ${JSON.stringify(q)}`);

  {
    const r = finaliseVerdict(
      answer({ red_flags: [{ flag: "Has a link", evidence: "[link]", source: "message" }, { flag: "Asks for a fee", evidence: "Pay the £1.45 redelivery fee", source: "message" }] }),
      PARCEL,
    );
    ok(r.verdict.red_flags.length === 1 && r.verdict.red_flags[0].evidence.includes("£1.45"), "weak: '[link]' quote dropped, real one kept");
    ok(r.problems.some((p) => p.includes("weak evidence")), "weak: problem recorded");
  }
  {
    const r = finaliseVerdict(answer({ red_flags: [{ flag: "Has a link", evidence: "[link]", source: "message" }] }), PARCEL);
    ok(r.verdict.verdict === "suspicious" && r.verdict.confidence === "low", "weak: only weak evidence -> cautious fallback, never no_red_flags");
  }

  // ---------- Salvage: wording slips in warning verdicts are fixed, not thrown away ----------
  {
    const fee = { flag: "Asks for a fee", evidence: "Pay the £1.45 redelivery fee", source: "message" };
    const long = "Asks you to pay a small redelivery fee through a link, which is how this kind of parcel scam works";
    const r = finaliseVerdict(
      answer({
        verdict: "suspicious",
        scam_type: "none",
        red_flags: [{ ...fee, flag: long }, { ...fee, flag: "Link goes to evil-parcel.top", evidence: "redelivery fee" }],
        what_to_do: ["Track it at royalmail.com instead.", "Forward the text to 7726 (free), then delete it.", "x".repeat(200)],
      }),
      PARCEL,
    );
    ok(r.verdict !== undefined && r.verdict.confidence !== "low" && r.verdict.scam_type === "other", "salvage: suspicious + none -> other, answer kept");
    ok(r.verdict.red_flags.length === 1 && r.verdict.red_flags[0].flag.length <= 80 && r.verdict.red_flags[0].flag.endsWith("…"), "salvage: long flag shortened, flag with a link dropped");
    ok(r.verdict.what_to_do.length === 2 && !r.verdict.what_to_do.some((w) => w.includes("royalmail")) && r.verdict.what_to_do[1].length <= 160, "salvage: advice with a link dropped, long step shortened");
    ok(r.problems.filter((p) => p.startsWith("salvaged")).length >= 4 && !r.problems.join().includes(CANARY), "salvage: recorded by rule name");
    const clear = finaliseVerdict(answer({ verdict: "no_red_flags", scam_type: "none", what_to_do: ["Check at royalmail.com."] }), PARCEL);
    ok(clear.verdict.verdict === "suspicious" && clear.verdict.confidence === "low", "salvage: never applied to no_red_flags (still falls back, gets a second opinion)");
    const allLinks = finaliseVerdict(answer({ red_flags: [fee], what_to_do: ["Go to royalmail.com"] }), PARCEL);
    ok(allLinks.verdict.confidence === "low", "salvage: every step had a link -> still rejected");
  }

  // ---------- Rejection reasons are rule names, never message text ----------
  {
    const r = finaliseVerdict(answer({ verdict: `safe ${CANARY}` }), PARCEL);
    ok(r.problems.length > 0 && !r.problems.join(" ").includes(CANARY), "reasons: bad enum value is not echoed into problems");
    const r2 = finaliseVerdict(answer({ red_flags: [{ flag: `x ${CANARY}`, evidence: "not in the message at all", source: "message" }] }), PARCEL);
    ok(!r2.problems.join(" ").includes(CANARY) && r2.problems.some((p) => p.includes("not in the message")), "reasons: invented quote reason has no text");
  }

  // ---------- The check records why the fast answer was rejected ----------
  {
    const create: CreateFn = async (body) =>
      body.model.includes("haiku")
        ? message(answer({ red_flags: [{ flag: "Made up", evidence: `invented quote ${CANARY}x`, source: "message" }] }))
        : message(answer({ red_flags: [{ flag: "Asks for a fee", evidence: "Pay the £1.45 redelivery fee", source: "message" }] }));
    const r = await checkMessage({ text: PARCEL }, { create, lookups: NO_LOOKUPS });
    const fast = r.trace.calls[0];
    ok(r.trace.escalated && r.trace.decidedBy === "strong", "trace: unusable fast answer -> second opinion");
    ok(fast.rejected?.some((p) => p.includes("not in the message")), "trace: fast call says why it was rejected");
    ok(!JSON.stringify(r.trace).includes(CANARY), "trace: no message text anywhere in the trace");
    ok(r.trace.calls[1].verdict === "scam" && r.trace.fastVerdict === undefined, "trace: strong verdict recorded; no fastVerdict when fast was unusable");
  }
  {
    const create: CreateFn = async () => message(answer({ verdict: "suspicious", confidence: "medium", red_flags: [{ flag: "Asks for a fee", evidence: "Pay the £1.45 redelivery fee", source: "message" }] }));
    const r = await checkMessage({ text: PARCEL }, { create, lookups: NO_LOOKUPS });
    ok(r.trace.fastVerdict === "suspicious" && r.trace.calls[0].verdict === "suspicious", "trace: fastVerdict recorded");
  }

  // ---------- Abort: a timed-out check stops spending ----------
  {
    const abort = new AbortController();
    const models: string[] = [];
    const create: CreateFn = (body, o) =>
      new Promise((res, rej) => {
        models.push(body.model);
        o.signal?.addEventListener("abort", () => rej(new Anthropic.APIUserAbortError()));
        setTimeout(() => res(message(answer({ verdict: "suspicious", red_flags: [{ flag: "Fee", evidence: "Pay the £1.45 redelivery fee", source: "message" }] }))), 300);
      });
    setTimeout(() => abort.abort(), 50);
    const r = await checkMessage({ text: PARCEL }, { create, lookups: NO_LOOKUPS, signal: abort.signal });
    ok(r.trace.calls[0].outcome === "aborted", "abort: fast call stopped");
    ok(models.length === 1 && r.trace.calls[1]?.outcome === "aborted", "abort: stronger model never started");
    ok(r.verdict.verdict === "suspicious", "abort: still fails towards suspicious");
  }

  // ---------- Scoring ----------
  const base = (x: Partial<CaseResult> & Pick<CaseResult, "id" | "label" | "verdict">): CaseResult => ({
    kind: "text",
    expectedType: x.label === "scam" ? "parcel" : "",
    split: "tune",
    escalated: false,
    calls: [{ model: "claude-haiku-5-5", outcome: "answered", ms: 1000, verdict: x.verdict, usage: { input: 100, output: 50, cacheRead: 900, cacheWrite: 0 }, costUsd: 0.001 }],
    totalMs: 2000,
    costUsd: 0.001,
    problems: [],
    redFlags: [],
    whatToDo: [],
    scamType: x.verdict === "no_red_flags" ? "none" : "parcel",
    fastVerdict: x.verdict,
    ...x,
  });
  const rs: CaseResult[] = [
    base({ id: "s1", label: "scam", verdict: "scam" }),
    base({ id: "s2", label: "scam", verdict: "suspicious", scamType: "other" }),
    base({ id: "s3", label: "scam", verdict: "no_red_flags", expectedType: "hi_mum" }),
    base({ id: "s4", label: "scam", verdict: "scam", escalated: true, escalationReason: "suspicious", fastVerdict: "suspicious", decidedBy: "strong", totalMs: 9_000 }),
    base({ id: "g1", label: "genuine", verdict: "no_red_flags" }),
    base({ id: "g2", label: "genuine", verdict: "suspicious" }),
    base({ id: "g3", label: "genuine", verdict: "scam", totalMs: 11_000, costUsd: 0.03 }),
    base({ id: "g4", label: "genuine", verdict: "no_red_flags", calls: [{ model: "claude-haiku-5-5", outcome: "answered", ms: 1, rejected: ["dropped 2 red flag(s) with weak evidence"] }, { model: "claude-opus-5-5", outcome: "answered", ms: 1, rejected: ["dropped 1 red flag(s) with weak evidence"] }] }),
    { ...base({ id: "G9", label: "genuine", verdict: undefined }), kind: "screenshot", unread: "unreadable", calls: [], totalMs: 3000 },
  ];
  const sum = summarise(rs);
  ok(outcomeOf(rs[2]) === "missed" && outcomeOf(rs[6]) === "false_alarm" && outcomeOf(rs[8]) === "unread", "score: outcomes");
  ok(sum.scams.missed.join() === "s3" && !sum.targets.missedScams.pass, "score: missed scam found, target fails");
  ok(sum.genuine.falseAlarms.join() === "g3" && Math.abs(sum.genuine.falseAlarmRate - 0.25) < 1e-9, "score: false-alarm rate over genuine rows that were read (1 of 4)");
  ok(!sum.targets.falseAlarmRate.pass, "score: 25% false alarms fails the 10% target");
  ok(sum.scams.caught === 2 && sum.scams.flagged === 1, "score: caught vs flagged");
  const hm = sum.byType.find((t) => t.type === "hi_mum");
  ok(hm?.n === 1 && hm.missed === 1, "score: per scam type");
  ok(sum.scams.typeRight === 2, "score: scam type right");
  ok(sum.escalation.changedVerdict === 1 && sum.escalation.changes["suspicious -> scam"] === 1, "score: second opinion changed a verdict");
  ok(sum.escalation.fastAloneMissed.join() === "s3", "score: what the fast model alone would have missed");
  ok(sum.rejections["claude-haiku-5-5"]?.["dropped N red flag(s) with weak evidence"] === 1 && sum.rejections["claude-opus-5-5"], "score: rejection reasons grouped per model");
  ok(sum.timing.all.over10s === 1 && sum.timing.all.maxMs === 11_000, "score: timing over 10 s");
  ok(Math.abs(sum.cost.overTenSecondsUsd - 0.03) < 1e-9, "score: cost of checks over 10 s");
  ok(sum.cost.cache["claude-haiku-5-5"].cachedShare > 0.8, "score: cache share");
  ok(!sum.pass, "score: overall fails when any target fails");

  const clean = summarise(rs.filter((r) => r.id !== "s3" && r.id !== "g3"));
  ok(clean.pass, "score: passes when every target is met");

  const md = formatSummary(sum, { when: "now", prompt: "p", models: "m" });
  ok(md.includes("FAIL Missed scams") && md.includes("s3") && md.includes("| hi_mum | 1 | 0 | 0 | 1 | 0 |"), "report: plain-English summary");
  ok(historyLine(sum, { when: "now", prompt: "p", models: "m" }).endsWith(",no"), "report: history line");

  const ids = Array.from({ length: 400 }, (_, i) => `x${i}`);
  const held = ids.filter((i) => splitOf(i) === "holdout").length / ids.length;
  ok(held > 0.22 && held < 0.38 && splitOf("s001") === splitOf("s001"), "split: about 30% held back, stable");

  console.log(`${passed} passed, ${failed} failed`);
  if (failed) process.exit(1);
}

main();
