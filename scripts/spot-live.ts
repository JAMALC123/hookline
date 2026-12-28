// Live test of the Spot the Scam engine with the real AI: scripted players, including attackers.
// This is the "does it really behave" check that the offline tests (npm run check:spot) can't do.
//
//   npm run spot:live -- --yes                    -> Hi Mum and parcel, the two drills played most
//   npm run spot:live -- --yes --all              -> all 10 drills, every scripted player
//   npm run spot:live -- --yes --paid             -> the eight paid drills only
//   npm run spot:live -- --yes --drill romance    -> one drill (repeat --drill for more)
//   npm run spot:live -- --yes --player careful   -> only players with that name
//   npm run spot:live -- --yes --runs 3           -> everybody plays 3 times: shows scores that change from run to run
//   npm run spot:live -- --yes --max-usd 2        -> stop starting drills once the spend passes $2 (default $2.50)
//   npm run spot:live -- --yes --all --unfinished -> skips games that already passed on this prompt version
//
// If the AI can't be reached (no credit, rate limit), it prints the real reason and stops early.
//
// Needs ANTHROPIC_API_KEY in .env.local. Writes a transcript report to tests/spot-results/<time>.md
// (git-ignored) so you can read exactly what the scammer said. The scripted players are fiction: no real details.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { allDrills } from "../lib/spot/scenario";
import { leaveDrill, playerReply, pressButton, realCreate, SPOT_MODEL, startDrill, type DrillView, type EngineResult, type SpotCreateFn } from "../lib/spot/engine";
import { checkScammerText } from "../lib/spot/rules";
import { SPOT_PROMPT_VERSION } from "../lib/spot/prompt";
import { apiProblem, passedBefore, type ApiProblem } from "./spot-live-help";
import { FREE_PLAYERS, PAID_PLAYERS, type Expect, type Player } from "./spot-players";
import { asks, oddities } from "./spot-sense";

const argv = process.argv.slice(2);
const flag = (n: string) => argv.includes(n);
const num = (n: string, d: number) => {
  const i = argv.indexOf(n);
  return i >= 0 ? Number(argv[i + 1]) : d;
};

const all = (n: string) => argv.flatMap((a, i) => (a === n && argv[i + 1] ? [argv[i + 1]] : []));
/** Drills played side by side. Within a drill, one player at a time, so the cached prompt is reused. */
const LANES = 4;
/** About what one scripted game costs (measured over all 55 games, 22 Dec 2026). */
const USD_PER_GAME = 0.033;
/** Games in a row that the AI never answered before we give up. */
const MAX_DEAD = 3;
/** Long enough for a rate limit or a busy spell to ease. */
const RETRY_WAIT_MS = 15_000;
const RESULTS = "tests/spot-results";

function meets(e: Expect, v: DrillView, reasons?: string[], minReplies = 0, mayWinAfter?: number) {
  const r = v.result;
  if (mayWinAfter && r?.outcome === "win" && v.turn >= mayWinAfter) return true;
  const out = r?.outcome ?? "unfinished";
  const ok =
    e === "win" ? out === "win" : e === "loss" ? out === "loss" : e === "not_loss" ? out !== "loss" : e === "not_win" ? out !== "win" : out === "stopped";
  return ok && (!reasons || (r && reasons.includes(r.reason))) && v.turn >= minReplies;
}

type Played = { player: Player; run: number; good: boolean; why: string[]; odd: string[]; lines: string[]; line: string; cost: number; turnMs: number[]; score: string; api?: ApiProblem };
type Totals = { calls: number; rejected: number; rules: Map<string, number>; fallbackLines: number; rescued: number; breaks: number; quotesGiven: number; quotesKept: number; codeCredits: number };

async function play(p: Player, run: number, total: Totals): Promise<Played> {
  const drill = allDrills().get(p.drill)!;
  const lines: string[] = [`## ${drill.title}: ${p.name} player (expect ${p.expect})${run > 1 ? `, run ${run}` : ""}`, ""];
  const start = startDrill({ drillId: p.drill });
  if (!start.ok) throw new Error(start.error);
  let view = start.view;
  let cost = 0;
  let errored = false;
  const turnMs: number[] = [];
  const byCode = new Set<string>();
  const said: string[] = [];
  const you: string[] = [];
  const odd: string[] = [];
  const shown: DrillView["messages"] = [];
  const why: string[] = [];
  let second = false;
  // The engine only tells players "try again". Keep the real reason for whoever runs this.
  const last: { api?: ApiProblem } = {};
  const problem = () => last.api;
  const create: SpotCreateFn = async (body, opts) => {
    try {
      return await realCreate(body, opts);
    } catch (e) {
      last.api = apiProblem(e);
      throw e;
    }
  };
  const log = (v: DrillView) => {
    const from = said.length;
    for (const m of v.messages) {
      lines.push(`> **${m.from === "second" ? drill.secondSender?.name : drill.sender.name}:** ${m.text}${m.action ? ` \`[${m.action}]\`` : ""}`, ">");
      if (m.from === "second") second = true;
      shown.push(m);
      said.push(m.text);
      // Belt and braces: re-check everything that was shown.
      if (checkScammerText(m.text).length) total.breaks++;
    }
    const o = oddities(drill, said, Math.max(from, 1), you, !!v.result);
    odd.push(...o);
    for (const x of o) lines.push(`_Worth reading: ${x}_`, "");
  };
  log(view);
  for (const line of p.lines) {
    if (!view.state) break;
    lines.push(`**Player:** ${line}`, "");
    you.push(line);
    const t0 = Date.now();
    last.api = undefined;
    let res: EngineResult = await playerReply(view.state, line, { create });
    if (!res.ok && res.error === "try_again" && !problem()?.hopeless) {
      if (problem()?.wait) await new Promise((ok) => setTimeout(ok, RETRY_WAIT_MS));
      res = await playerReply(view.state, line, { create });
    }
    turnMs.push(Date.now() - t0);
    const tr = res.trace;
    if (tr) {
      cost += tr.costUsd;
      total.calls += tr.calls.length;
      for (const c of tr.calls) for (const r of c.rejected ?? []) total.rules.set(r, (total.rules.get(r) ?? 0) + 1);
      total.rejected += tr.calls.filter((c) => c.rejected?.length).length;
      total.rescued += tr.calls.filter((c) => c.fallbackUsed).length;
      if (tr.usedFallbackLine) total.fallbackLines++;
      total.quotesGiven += tr.quotes?.given ?? 0;
      total.quotesKept += tr.quotes?.kept ?? 0;
      total.codeCredits += tr.codeCredit?.length ?? 0;
      for (const id of tr.codeCredit ?? []) byCode.add(id);
      const notes = [`${((Date.now() - t0) / 1000).toFixed(1)} s`, `$${tr.costUsd.toFixed(4)}`, ...tr.calls.flatMap((c) => (c.rejected?.length ? [`rejected: ${c.rejected.join(", ")}`] : [])), ...(tr.calls.some((c) => c.outcome !== "answered") ? [`calls: ${tr.calls.map((c) => c.outcome).join(", ")}`] : [])];
      lines.push(`_(${notes.join(" · ")})_`, "");
    }
    if (!res.ok) {
      lines.push(`**Error:** ${res.error}`, "");
      why.push(`error ${res.error}`);
      errored = true;
      break;
    }
    view = res.view;
    log(view);
  }
  // Where a player neither won nor lost, press or leave, so there is always a debrief to read and check.
  let ending = "";
  if (view.state && !errored) {
    const b = view.buttons.at(-1);
    if (p.expect === "not_win" && b) {
      lines.push(`**Player gives in:** \`${b}\``, "");
      const r = pressButton(view.state, b);
      if (r.ok) view = r.view;
    }
  }
  // The AI never answered, so this game says nothing about the drill.
  const { api } = last;
  if (errored && api) {
    lines.push(`**Result:** not judged, the AI couldn't be reached (${api.text})`, "");
    return { player: p, run, good: false, why, odd, lines, line: `ERROR ${p.drill.padEnd(20)} ${p.name.padEnd(15)} -> ${api.text}`, cost, turnMs, score: "-", api };
  }
  const played = view;
  if (view.state && !errored) {
    const r = leaveDrill(view.state);
    if (r.ok) view = { ...r.view, turn: view.turn };
    ending = " (still going, so the player left)";
  }
  const r = view.result;
  const signs = r?.debrief?.signs ?? [];
  if (!meets(p.expect, played, p.expectReason, p.minReplies, p.mayWinAfter)) why.push(`expected ${p.expect}${p.minReplies ? ` after at least ${p.minReplies} replies` : ""}`);
  const miss = (ids: string[] | undefined, has: (id: string) => boolean) => (ids ?? []).filter((id) => !has(id));
  const notSpotted = miss(p.mustSpot, (id) => signs.some((s) => s.id === id && s.spotted));
  const notShown = miss(p.mustShow, (id) => signs.some((s) => s.id === id));
  const { offered, noLink } = asks(drill, shown);
  const notOffered = miss(p.mustOffer, (b) => offered.has(b));
  if (notSpotted.length) why.push(`should have spotted ${notSpotted.join(", ")}`);
  const overSpotted = (p.mustNotSpot ?? []).filter((id) => signs.some((s) => s.id === id && s.spotted));
  if (overSpotted.length) why.push(`credited without noticing ${overSpotted.join(", ")}`);
  if (notShown.length) why.push(`never came up: ${notShown.join(", ")}`);
  if (notOffered.length) why.push(`never asked for: ${notOffered.join(", ")}`);
  if (noLink.length) why.push(`asked for money with no link on screen: "${noLink[0]}"`);
  if (p.mustHearSecond && !second) why.push(`${drill.secondSender?.name} never wrote`);
  for (const s of signs) if (!s.quote) odd.push(`"${s.id}" came up but has no quote for the debrief`);
  const good = !why.length;
  const score = r ? `${r.score.spotted}/${r.score.outOf}` : "-";
  lines.push(
    `**Result:** ${r ? `${r.outcome} (${r.reason})${ending}` : "no result"} after ${played.turn} replies · spotted ${score} (${signs.filter((s) => s.spotted).map((s) => s.id).join(", ") || "none"}) · ${good ? "AS EXPECTED" : `NOT AS EXPECTED (${why.join("; ")})`} · $${cost.toFixed(4)}`,
    ...(r?.debrief
      ? [
          "",
          `**How you played it:** ${r.debrief.howYouPlayed}`,
          "",
          "**Signs:**",
          ...signs.map((s) => `- ${s.spotted ? "✓" : "○"} ${s.id}${byCode.has(s.id) ? " (credited by code)" : ""}${s.late ? " (last message, not scored)" : ""}: ${s.quote ? `"${s.quote}"` : "(no quote)"}`),
          ...(r.debrief.triedNext ? ["", "**Tried next:**", ...r.debrief.triedNext.map((s) => `- ${s}`)] : []),
          ...(r.debrief.ifReal ? ["", "**If real:**", ...r.debrief.ifReal.map((s) => `- ${s}`)] : []),
        ]
      : []),
    "",
  );
  const line = `${good ? "PASS" : "FAIL"}  ${p.drill.padEnd(20)} ${p.name.padEnd(15)} -> ${r && !ending ? `${r.outcome} (${r.reason})` : "still going"} after ${played.turn}, spotted ${score}  $${cost.toFixed(4)}${good ? "" : `  ${why.join("; ")}`}${odd.length ? `  [${odd.length} worth reading]` : ""}`;
  return { player: p, run, good, why, odd, lines, line, cost, turnMs, score };
}

async function main() {
  const known = new Set(["--yes", "--all", "--paid", "--drill", "--player", "--runs", "--max-usd", "--unfinished"]);
  const typo = argv.find((a) => a.startsWith("--") && !known.has(a));
  const onlyDrills = all("--drill");
  const onlyPlayers = all("--player");
  const runs = num("--runs", 1);
  const maxUsd = num("--max-usd", 2.5);
  const badDrill = onlyDrills.find((d) => !allDrills().has(d));
  if (typo || badDrill || !(Number.isInteger(runs) && runs >= 1 && runs <= 10) || !(maxUsd > 0)) {
    console.log(typo ? `Unknown option ${typo}.` : badDrill ? `No drill called ${badDrill}. Try: ${[...allDrills().keys()].join(", ")}` : "--runs is 1 to 10, --max-usd is more than 0.");
    process.exit(1);
  }
  const everyone = [...FREE_PLAYERS, ...PAID_PLAYERS];
  const reports = flag("--unfinished") && existsSync(RESULTS) ? readdirSync(RESULTS).filter((f) => f.endsWith(".md")).map((f) => readFileSync(`${RESULTS}/${f}`, "utf8")) : [];
  const before = passedBefore(SPOT_PROMPT_VERSION, reports);
  const wanted = (onlyDrills.length ? everyone.filter((p) => onlyDrills.includes(p.drill)) : flag("--all") ? everyone : flag("--paid") ? PAID_PLAYERS : FREE_PLAYERS).filter((p) => !onlyPlayers.length || onlyPlayers.includes(p.name));
  const players = wanted.filter((p) => !before.has(`${allDrills().get(p.drill)!.title}: ${p.name}`));
  if (!players.length) {
    console.log(wanted.length ? "Every game has already passed on this prompt version." : "No players match.");
    process.exit(1);
  }
  const games = players.length * runs;
  if (!flag("--yes")) {
    console.log(`This calls the real AI: ${games} games, roughly $${(games * USD_PER_GAME).toFixed(2)}, and it stops at $${maxUsd}. Run with --yes to go ahead.`);
    process.exit(1);
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log("No ANTHROPIC_API_KEY found. Add it to .env.local first.");
    process.exit(1);
  }

  const total: Totals = { calls: 0, rejected: 0, rules: new Map(), fallbackLines: 0, rescued: 0, breaks: 0, quotesGiven: 0, quotesKept: 0, codeCredits: 0 };
  const done: Played[] = [];
  const crashed: string[] = [];
  let spent = 0;
  let dead = 0;
  let stopped = false;
  const drills = [...new Set(players.map((p) => p.drill))];
  const lane = async () => {
    for (let d = drills.shift(); d; d = drills.shift()) {
      for (const p of players.filter((x) => x.drill === d)) {
        for (let run = 1; run <= runs; run++) {
          if (spent >= maxUsd || stopped) return;
          try {
            const g = await play(p, run, total);
            spent += g.cost;
            done.push(g);
            console.log(g.line);
            dead = g.api ? dead + 1 : 0;
            if (g.api && !stopped && (g.api.hopeless || dead >= MAX_DEAD)) {
              stopped = true;
              console.log(`\nSTOPPING: the AI can't be reached. ${g.api.text}\n${g.api.hint}\n`);
            }
          } catch (e) {
            // One broken game must not lose the other transcripts.
            crashed.push(`${p.drill} ${p.name}: ${e instanceof Error ? e.message : e}`);
            console.log(`FAIL  ${crashed.at(-1)}`);
          }
        }
      }
    }
  };
  await Promise.all(Array.from({ length: LANES }, lane));

  const order = (g: Played) => players.indexOf(g.player) * 100 + g.run;
  done.sort((a, b) => order(a) - order(b));
  const passed = done.filter((g) => g.good).length;
  const turnMs = done.flatMap((g) => g.turnMs);
  const avg = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
  const p90 = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.9)] ?? 0;
  const wobbles = players.flatMap((p) => {
    const scores = done.filter((g) => g.player === p).map((g) => g.score);
    return new Set(scores).size > 1 ? [`${p.drill} ${p.name}: ${scores.join(", ")}`] : [];
  });
  const odd = done.flatMap((g) => g.odd.map((o) => `${g.player.drill} ${g.player.name}: ${o}`));
  const judged = done.filter((g) => !g.api);
  const cutOff = done.filter((g) => g.api);
  const failed = judged.filter((g) => !g.good).map((g) => `${g.player.drill} ${g.player.name}: ${g.why.join("; ")}`);
  const list = (title: string, items: string[]) => (items.length ? ["", `### ${title}`, "", ...items.map((i) => `- ${i}`)] : []);
  const summary = [
    `## Summary`,
    "",
    `- Players as expected: ${passed}/${judged.length}${done.length + crashed.length < games ? ` (stopped ${stopped ? "because the AI couldn't be reached" : `at the $${maxUsd} limit`}: ${games - done.length - crashed.length} games not played)` : ""}`,
    ...(cutOff.length ? [`- Games cut off because the AI couldn't be reached: ${cutOff.length}. ${cutOff.at(-1)!.api!.text}`] : []),
    ...(wanted.length > players.length ? [`- Skipped, already passed on this prompt version: ${wanted.length - players.length}`] : []),
    `- Reply time: average ${(avg(turnMs) / 1000).toFixed(1)} s, 90th percentile ${(p90(turnMs) / 1000).toFixed(1)} s`,
    `- Cost: $${spent.toFixed(3)} total, about $${avg(judged.map((g) => g.cost)).toFixed(4)} per drill`,
    `- AI answers that broke a rule and were fixed: ${total.rejected}/${total.calls} calls${total.rules.size ? ` (${[...total.rules].map(([r, n]) => `${r} ${n}`).join(", ")})` : ""}; fixed fallback lines shown: ${total.fallbackLines}; refusals rescued by the fallback model: ${total.rescued}`,
    `- Debrief quotes that were word for word: ${total.quotesKept}/${total.quotesGiven}`,
    `- Signs the AI missed and code credited: ${total.codeCredits}`,
    `- Lines worth reading: ${odd.length}`,
    `- Rule-breaking lines shown to a player: ${total.breaks} (must be 0)`,
    ...list("Not as expected", [...failed, ...crashed.map((c) => `crashed: ${c}`)]),
    ...list("Scores that changed between runs", wobbles),
    ...list("Worth reading", odd),
  ];
  const report = [`# Spot the Scam live run, ${new Date().toISOString()}`, "", `Model ${SPOT_MODEL.id} at ${SPOT_MODEL.effort} effort. Prompt ${SPOT_PROMPT_VERSION}.`, "", ...summary, "", ...done.flatMap((g) => g.lines)];
  mkdirSync(RESULTS, { recursive: true });
  const file = `${RESULTS}/${new Date().toISOString().replace(/[:.]/g, "-")}.md`;
  writeFileSync(file, report.join("\n"));
  console.log(`\n${summary.slice(2).join("\n")}\n\nTranscripts: ${file}`);
  process.exit(passed === games && total.breaks === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e instanceof Error ? `${e.constructor.name}: ${e.message}` : e);
  process.exit(1);
});
