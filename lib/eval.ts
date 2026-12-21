// Scoring for the test runner (plan step 2.7). Pure functions, no API calls, so they're tested offline
// (scripts/check-eval.ts) and the numbers can't drift from what the runner prints.
//
// What counts as what:
//   scam row     -> scam = caught, suspicious = flagged (person still warned), no_red_flags = MISSED (worst error)
//   genuine row  -> no_red_flags = clear, suspicious = cautious (costs a phone call), scam = FALSE ALARM
//   screenshot we couldn't read -> "unread": the person is asked to paste the text. Not a verdict, counted apart.
//
// Targets come from the plan (step 2.7): 0 missed scams, at most 10% of genuine messages called "scam",
// 8 seconds on average. Plus the 2.7 "Done when": a screenshot checked in under 10 seconds.
import { createHash } from "node:crypto";
import type { RedFlag, Verdict } from "./verdict";

export type Label = "scam" | "genuine";
export type Kind = "text" | "screenshot";
export type Split = "tune" | "holdout";

export type EvalCall = {
  model: string;
  outcome: string;
  ms: number;
  verdict?: Verdict["verdict"];
  confidence?: Verdict["confidence"];
  rejected?: string[];
  errorClass?: string;
  costUsd?: number;
  usage?: { input: number; output: number; cacheRead: number; cacheWrite: number };
};

export type CaseResult = {
  id: string;
  kind: Kind;
  label: Label;
  expectedType: string; // "" when the test set doesn't say (screenshots)
  split: Split;
  unread?: string; // screenshot couldn't be read: the reason
  verdict?: Verdict["verdict"];
  scamType?: string;
  confidence?: Verdict["confidence"];
  escalated: boolean;
  escalationReason?: string;
  decidedBy?: string;
  fastVerdict?: Verdict["verdict"]; // fast model + code rules, before any second opinion
  calls: EvalCall[];
  readMs?: number;
  totalMs: number; // what the person waits: reading + checking
  costUsd: number; // reading + checking
  problems: string[];
  redFlags: RedFlag[];
  whatToDo: string[];
};

export const TARGETS = {
  missedScams: 0,
  falseAlarmRate: 0.1,
  avgMs: 8_000,
  screenshotMaxAvgMs: 10_000,
};

/** About 30% of rows are held back. Same split every run, decided by the row id alone. */
export function splitOf(id: string): Split {
  return createHash("sha256").update(id).digest()[0] < 77 ? "holdout" : "tune";
}

export type Outcome = "caught" | "flagged" | "missed" | "clear" | "cautious" | "false_alarm" | "unread";

export function outcomeOf(r: Pick<CaseResult, "label" | "verdict" | "unread">): Outcome {
  if (r.unread || !r.verdict) return "unread";
  if (r.label === "scam") return r.verdict === "scam" ? "caught" : r.verdict === "suspicious" ? "flagged" : "missed";
  return r.verdict === "no_red_flags" ? "clear" : r.verdict === "suspicious" ? "cautious" : "false_alarm";
}

const pct = (n: number, d: number) => (d ? n / d : 0);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
function quantile(xs: number[], q: number): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)];
}
const count = (xs: string[]) => Object.fromEntries([...xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]));
/** "dropped 2 red flag(s) ..." and "dropped 1 red flag(s) ..." are the same reason. */
const reasonKey = (s: string) => s.replace(/\d+/g, "N");

type Timing = { n: number; avgMs: number; p50Ms: number; p90Ms: number; maxMs: number; over8s: number; over10s: number };
function timing(xs: number[]): Timing {
  return {
    n: xs.length,
    avgMs: Math.round(avg(xs)),
    p50Ms: quantile(xs, 0.5),
    p90Ms: quantile(xs, 0.9),
    maxMs: xs.length ? Math.max(...xs) : 0,
    over8s: xs.filter((x) => x > 8_000).length,
    over10s: xs.filter((x) => x > 10_000).length,
  };
}

export type Summary = ReturnType<typeof summarise>;

export function summarise(results: CaseResult[]) {
  const scams = results.filter((r) => r.label === "scam");
  const genuine = results.filter((r) => r.label === "genuine");
  const ids = (rs: CaseResult[], o: Outcome) => rs.filter((r) => outcomeOf(r) === o).map((r) => r.id);

  const missed = ids(scams, "missed");
  const falseAlarms = ids(genuine, "false_alarm");
  const genuineRead = genuine.filter((r) => !r.unread);
  const falseAlarmRate = pct(falseAlarms.length, genuineRead.length);

  // Per scam type (text rows carry the expected type).
  const types = [...new Set(scams.map((r) => r.expectedType).filter(Boolean))].sort();
  const byType = types.map((t) => {
    const rs = scams.filter((r) => r.expectedType === t);
    return {
      type: t,
      n: rs.length,
      caught: ids(rs, "caught").length,
      flagged: ids(rs, "flagged").length,
      missed: ids(rs, "missed").length,
      typeRight: rs.filter((r) => r.scamType === t).length,
    };
  });

  // Escalation: how often the stronger model ran, and whether it changed anything.
  const escalated = results.filter((r) => r.escalated);
  const changed = escalated.filter((r) => r.fastVerdict && r.verdict && r.fastVerdict !== r.verdict);
  // What would have happened with the fast model alone (plus code rules), where it gave a usable answer.
  const fastMissed = scams.filter((r) => r.fastVerdict === "no_red_flags").map((r) => r.id);
  const fastFalseAlarms = genuine.filter((r) => r.fastVerdict === "scam").map((r) => r.id);
  const strongCalls = results.flatMap((r) => r.calls.slice(1));

  // Rejected or trimmed answers, per model, by rule (never message text).
  const rejections: Record<string, Record<string, number>> = {};
  for (const c of results.flatMap((r) => r.calls)) {
    if (!c.rejected?.length) continue;
    const m = (rejections[c.model] ??= {});
    for (const k of c.rejected.map(reasonKey)) m[k] = (m[k] ?? 0) + 1;
  }
  const unusable = results.flatMap((r) => r.calls).filter((c) => c.outcome === "answered" && !c.verdict);

  // Evidence quality: what people will actually read.
  const quotes = results.flatMap((r) => r.redFlags.filter((f) => f.source === "message").map((f) => f.evidence));
  const shortQuotes = quotes.filter((q) => q.length < 15);

  // Cost and caching.
  const allCalls = results.flatMap((r) => r.calls);
  const cache: Record<string, { calls: number; cachedShare: number }> = {};
  for (const m of [...new Set(allCalls.map((c) => c.model))]) {
    const us = allCalls.filter((c) => c.model === m && c.usage).map((c) => c.usage!);
    const input = us.reduce((s, u) => s + u.input + u.cacheRead + u.cacheWrite, 0);
    cache[m] = { calls: us.length, cachedShare: pct(us.reduce((s, u) => s + u.cacheRead, 0), input) };
  }
  const totalCost = results.reduce((s, r) => s + r.costUsd, 0);
  const text = results.filter((r) => r.kind === "text");
  const shots = results.filter((r) => r.kind === "screenshot");
  const timedOutCost = results.filter((r) => r.totalMs > 10_000).reduce((s, r) => s + r.costUsd, 0);

  const allTiming = timing(results.filter((r) => !r.unread).map((r) => r.totalMs));
  const shotTiming = timing(shots.map((r) => r.totalMs));

  const splitStats = (s: Split) => {
    const rs = results.filter((r) => r.split === s);
    const g = rs.filter((r) => r.label === "genuine" && !r.unread);
    return {
      n: rs.length,
      missed: ids(rs.filter((r) => r.label === "scam"), "missed").length,
      falseAlarmRate: pct(ids(g, "false_alarm").length, g.length),
      genuineCautiousRate: pct(ids(g, "cautious").length, g.length),
    };
  };

  const targets = {
    missedScams: { value: missed.length, target: TARGETS.missedScams, pass: missed.length <= TARGETS.missedScams },
    falseAlarmRate: { value: falseAlarmRate, target: TARGETS.falseAlarmRate, pass: falseAlarmRate <= TARGETS.falseAlarmRate },
    avgMs: { value: allTiming.avgMs, target: TARGETS.avgMs, pass: allTiming.avgMs <= TARGETS.avgMs },
    screenshotAvgMs: { value: shotTiming.avgMs, target: TARGETS.screenshotMaxAvgMs, pass: !shots.length || shotTiming.avgMs <= TARGETS.screenshotMaxAvgMs },
  };

  return {
    n: results.length,
    text: text.length,
    screenshots: shots.length,
    pass: Object.values(targets).every((t) => t.pass),
    targets,
    scams: {
      n: scams.length,
      caught: ids(scams, "caught").length,
      flagged: ids(scams, "flagged").length,
      missed,
      unread: ids(scams, "unread"),
      typeRight: scams.filter((r) => r.expectedType && r.scamType === r.expectedType).length,
      typed: scams.filter((r) => r.expectedType).length,
    },
    genuine: {
      n: genuine.length,
      clear: ids(genuine, "clear").length,
      cautious: ids(genuine, "cautious"),
      falseAlarms,
      falseAlarmRate,
      cautiousRate: pct(ids(genuine, "cautious").length, genuineRead.length),
      unread: ids(genuine, "unread"),
    },
    byType,
    escalation: {
      rate: pct(escalated.length, results.filter((r) => r.calls.length).length),
      reasons: count(escalated.map((r) => r.escalationReason ?? "?")),
      changedVerdict: changed.length,
      changes: count(changed.map((r) => `${r.fastVerdict} -> ${r.verdict}`)),
      strongOutcomes: count(strongCalls.map((c) => c.outcome)),
      decidedBy: count(results.filter((r) => r.decidedBy).map((r) => r.decidedBy!)),
      fastAloneMissed: fastMissed,
      fastAloneFalseAlarms: fastFalseAlarms,
    },
    rejections,
    unusableAnswers: count(unusable.map((c) => c.model)),
    errors: count(allCalls.filter((c) => c.errorClass).map((c) => `${c.model}: ${c.errorClass}`)),
    evidence: { quotes: quotes.length, shortQuotes: shortQuotes.length, examples: [...new Set(shortQuotes)].slice(0, 8) },
    timing: { all: allTiming, text: timing(text.map((r) => r.totalMs)), screenshot: shotTiming, screenshotReadAvgMs: Math.round(avg(shots.flatMap((r) => (r.readMs ? [r.readMs] : [])))) },
    cost: {
      totalUsd: totalCost,
      perCheckUsd: pct(totalCost, results.length),
      perTextUsd: pct(text.reduce((s, r) => s + r.costUsd, 0), text.length),
      perScreenshotUsd: pct(shots.reduce((s, r) => s + r.costUsd, 0), shots.length),
      per1000Usd: pct(totalCost, results.length) * 1000,
      overTenSecondsUsd: timedOutCost,
      cache,
    },
    splits: { tune: splitStats("tune"), holdout: splitStats("holdout") },
  };
}

const p = (x: number) => `${Math.round(x * 1000) / 10}%`;
const s = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const usd = (x: number) => `$${x.toFixed(x < 0.1 ? 4 : 2)}`;
const list = (xs: string[]) => (xs.length ? xs.join(", ") : "none");
const kv = (o: Record<string, number>) => (Object.keys(o).length ? Object.entries(o).map(([k, v]) => `${k} ${v}`).join("; ") : "none");

/** Plain-English report: printed by the runner and saved next to the JSON. No API keys, no personal data. */
export function formatSummary(sum: Summary, meta: { when: string; prompt: string; models: string; note?: string }): string {
  const t = sum.targets;
  const tick = (b: boolean) => (b ? "PASS" : "FAIL");
  const lines = [
    `# Checker eval, ${meta.when}`,
    ``,
    `Prompt ${meta.prompt}. Models: ${meta.models}. ${sum.n} checks (${sum.text} text, ${sum.screenshots} screenshots).${meta.note ? ` ${meta.note}` : ""}`,
    ``,
    `## Targets (plan step 2.7): ${sum.pass ? "ALL MET" : "NOT MET"}`,
    ``,
    `- ${tick(t.missedScams.pass)} Missed scams (scam called "no red flags"): ${t.missedScams.value}. Target 0. ${list(sum.scams.missed)}`,
    `- ${tick(t.falseAlarmRate.pass)} False alarms (genuine called "scam"): ${sum.genuine.falseAlarms.length} of ${sum.genuine.n}, ${p(t.falseAlarmRate.value)}. Target at most 10%. ${list(sum.genuine.falseAlarms)}`,
    `- ${tick(t.avgMs.pass)} Average time: ${s(t.avgMs.value)}. Target 8 s.`,
    `- ${tick(t.screenshotAvgMs.pass)} Screenshots, average time: ${sum.screenshots ? s(t.screenshotAvgMs.value) : "not run"}. Target under 10 s.`,
    ``,
    `## Scams (${sum.scams.n})`,
    ``,
    `- Called "scam": ${sum.scams.caught}. Called "suspicious" (still warned): ${sum.scams.flagged}. Missed: ${sum.scams.missed.length}.${sum.scams.unread.length ? ` Screenshot not read: ${list(sum.scams.unread)}.` : ""}`,
    `- Scam type right: ${sum.scams.typeRight} of ${sum.scams.typed}.`,
    ``,
    `| Type | Rows | Scam | Suspicious | Missed | Type right |`,
    `|---|---|---|---|---|---|`,
    ...sum.byType.map((r) => `| ${r.type} | ${r.n} | ${r.caught} | ${r.flagged} | ${r.missed} | ${r.typeRight} |`),
    ``,
    `## Genuine messages (${sum.genuine.n})`,
    ``,
    `- "No red flags": ${sum.genuine.clear}. "Suspicious": ${sum.genuine.cautious.length} (${p(sum.genuine.cautiousRate)}). "Scam": ${sum.genuine.falseAlarms.length}.`,
    `- Called "suspicious": ${list(sum.genuine.cautious)}`,
    ``,
    `## Second opinion (stronger model)`,
    ``,
    `- Ran on ${p(sum.escalation.rate)} of checks. Why: ${kv(sum.escalation.reasons)}.`,
    `- Changed the verdict ${sum.escalation.changedVerdict} times: ${kv(sum.escalation.changes)}.`,
    `- Its outcomes: ${kv(sum.escalation.strongOutcomes)}. Final answer came from: ${kv(sum.escalation.decidedBy)}.`,
    `- Fast model alone would have missed: ${list(sum.escalation.fastAloneMissed)}. False alarms: ${list(sum.escalation.fastAloneFalseAlarms)}.`,
    ``,
    `## Answers rejected or trimmed by our rules`,
    ``,
    ...(Object.keys(sum.rejections).length ? Object.entries(sum.rejections).map(([m, r]) => `- ${m}: ${kv(r)}`) : ["- none"]),
    `- Unusable answers (fell back to "suspicious"): ${kv(sum.unusableAnswers)}`,
    `- API errors: ${kv(sum.errors)}`,
    `- Evidence quotes shown: ${sum.evidence.quotes}, of which under 15 characters: ${sum.evidence.shortQuotes}${sum.evidence.examples.length ? ` (e.g. ${sum.evidence.examples.map((q) => JSON.stringify(q)).join(", ")})` : ""}.`,
    ``,
    `## Time`,
    ``,
    `| | Checks | Average | Median | 90% within | Slowest | Over 8 s | Over 10 s |`,
    `|---|---|---|---|---|---|---|---|`,
    ...(["text", "screenshot"] as const).map((k) => {
      const x = sum.timing[k];
      return `| ${k} | ${x.n} | ${s(x.avgMs)} | ${s(x.p50Ms)} | ${s(x.p90Ms)} | ${s(x.maxMs)} | ${x.over8s} | ${x.over10s} |`;
    }),
    ``,
    sum.screenshots ? `Reading a screenshot took ${s(sum.timing.screenshotReadAvgMs)} on average, before the check itself.` : ``,
    `Over 10 s means the person would have seen "try again" (the route now stops those checks instead of letting them run on).`,
    ``,
    `## Cost (estimate from token counts)`,
    ``,
    `- Total ${usd(sum.cost.totalUsd)}. Per check ${usd(sum.cost.perCheckUsd)} (text ${usd(sum.cost.perTextUsd)}, screenshot ${usd(sum.cost.perScreenshotUsd)}). Per 1,000 checks about ${usd(sum.cost.per1000Usd)}.`,
    `- Spent on checks over 10 s: ${usd(sum.cost.overTenSecondsUsd)}.`,
    `- Share of input read from cache: ${Object.entries(sum.cost.cache).map(([m, c]) => `${m} ${p(c.cachedShare)}`).join("; ") || "n/a"}.`,
    ``,
    `## Held-back rows (overfitting check)`,
    ``,
    `About 30% of rows are held back. Tune the prompt by looking at the "tune" rows only; if "holdout" gets worse while "tune" gets better, we're overfitting.`,
    ``,
    `| Split | Rows | Missed | False alarms | Genuine called suspicious |`,
    `|---|---|---|---|---|`,
    ...(["tune", "holdout"] as const).map((k) => {
      const x = sum.splits[k];
      return `| ${k} | ${x.n} | ${x.missed} | ${p(x.falseAlarmRate)} | ${p(x.genuineCautiousRate)} |`;
    }),
  ];
  return lines.join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
}

/** One line per run for tests/eval-results/history.csv, so "three runs in a row" can be shown. */
export const HISTORY_HEADER = "when,prompt,models,checks,missed,false_alarm_pct,genuine_suspicious_pct,avg_s,screenshot_avg_s,escalation_pct,cost_usd,cost_per_check_usd,pass";
export function historyLine(sum: Summary, meta: { when: string; prompt: string; models: string }): string {
  const f = (x: number, d = 1) => x.toFixed(d);
  return [
    meta.when,
    meta.prompt,
    `"${meta.models}"`,
    sum.n,
    sum.scams.missed.length,
    f(sum.genuine.falseAlarmRate * 100),
    f(sum.genuine.cautiousRate * 100),
    f(sum.timing.all.avgMs / 1000),
    f(sum.timing.screenshot.avgMs / 1000),
    f(sum.escalation.rate * 100),
    f(sum.cost.totalUsd, 4),
    f(sum.cost.perCheckUsd, 4),
    sum.pass ? "yes" : "no",
  ].join(",");
}
