// Play a Spot the Scam drill in the terminal, with the real AI (plan step 3.2).
// Uses the same engine as /api/spot-the-scam, minus the website and rate limits. All 10 drills are open here.
//
//   npm run spot:play                 -> pick a drill from the list
//   npm run spot:play -- parcel-fee   -> start that drill
//
// Needs ANTHROPIC_API_KEY in .env.local. Each reply is one AI call (about 1-2p, shown after each turn).
// Type a reply and press Enter. Commands: /1, /2 ... press a button. /leave blocks or hangs up. /quit stops.
// Nothing is saved: the conversation only exists in this terminal.
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { allDrills, familyNames, FAMILY_RELATIONS, type FamilySetup } from "../lib/spot/scenario";
import { leaveDrill, playerReply, pressButton, SPOT_MODEL, startDrill, type DrillView, type EngineResult } from "../lib/spot/engine";

const c = {
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`,
  red: (s: string) => `\x1b[31m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
};

const rl = createInterface({ input: stdin, output: stdout });

async function pick<T extends string>(q: string, options: readonly T[]): Promise<T> {
  options.forEach((o, i) => console.log(`  ${i + 1}. ${o}`));
  for (;;) {
    const a = (await rl.question(`${q} `)).trim();
    const n = Number(a);
    if (n >= 1 && n <= options.length) return options[n - 1];
    const hit = options.find((o) => o.toLowerCase() === a.toLowerCase());
    if (hit) return hit;
  }
}

// Like a phone: the sender is shown in the conversation header, not on every message.
// A message from a different sender (the parcel drill's "bank" text) opens a new conversation.
let lastFrom: "main" | "second" = "main";
function show(view: DrillView) {
  for (const m of view.messages) {
    if (m.from !== lastFrom) {
      const s = m.from === "second" && view.drill.secondSender ? view.drill.secondSender : view.drill.sender;
      console.log(c.cyan(`\n── New ${view.drill.channel === "call" ? "call" : "message"} from ${s.name} (${s.number}) ──`));
      lastFrom = m.from;
    }
    console.log(`\n${c.cyan("›")} ${m.text}`);
    if (m.action) console.log(`  ${c.yellow(`[ ${m.action} ]`)}`);
  }
  if (!view.messages.length && !view.result) console.log(c.dim("\n(no new message)"));
  if (view.result) return;
  const btns = view.buttons.map((b, i) => `/${i + 1} ${b}`).join("   ");
  console.log(c.dim(`\nReply ${view.turn + 1} of ${view.drill.maxTurns} · about ${Math.floor(view.secondsLeft / 60)}:${String(view.secondsLeft % 60).padStart(2, "0")} left${btns ? ` · buttons: ${btns}` : ""} · /leave · /quit`));
}

function showResult(view: DrillView) {
  const r = view.result!;
  const colour = r.outcome === "win" ? c.green : r.outcome === "loss" ? c.red : c.yellow;
  console.log(`\n${colour(c.bold(`${r.outcome.toUpperCase()}: ${r.headline}`))}`);
  if (r.detail) console.log(r.detail);
  if (r.help) {
    console.log(c.bold(`\n${r.help.title}`));
    r.help.steps.forEach((s) => console.log(`  - ${s}`));
  }
  console.log(`\nTook ${r.seconds} s and ${r.turns} replies.`);
  const d = r.debrief;
  if (!d) return;
  const list = (title: string, items: string[] | undefined) => {
    if (!items?.length) return;
    console.log(c.bold(`\n${title}:`));
    items.forEach((t) => console.log(`  - ${t}`));
  };
  console.log(c.bold(`\nRemember: ${d.remember}`));
  console.log(`\n${c.bold("How you played it:")} ${d.howYouPlayed}`);
  list("If it had been real", d.ifReal);
  list("What they'd have tried next", d.triedNext);
  list("What gave it away", d.gaveAway);
  console.log(c.bold(`\nSigns you spotted: ${r.score.spotted} of the ${r.score.outOf} that came up`));
  for (const s of d.signs) {
    console.log(s.spotted ? c.green(`  ✓ ${s.label}`) : `  ○ ${s.label}${s.late ? " (in their last message, not in your score)" : ""}`);
    if (s.quote) console.log(c.dim(`      They said: "${s.quote}"`));
    console.log(c.dim(`      ${s.why}`));
  }
  if (d.notShown.length) console.log(c.dim(`(Didn't come up this time: ${d.notShown.map((f) => f.label).join("; ")})`));
  list("What to do in real life", d.realLife);
  list("If this has happened to you", d.alreadyHappened);
  console.log(`\n${c.bold("Why it works:")} ${d.whyItWorks}`);
  console.log(c.dim(`\nNext drill: ${d.nextDrill.title}`));
}

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log("No ANTHROPIC_API_KEY found. Add it to .env.local (same key as the checker), then run again.");
    process.exit(1);
  }
  const drills = [...allDrills().values()];
  const arg = process.argv[2];
  let drill = drills.find((d) => d.id === arg);
  if (!drill) {
    console.log(c.bold("Spot the Scam drills:"));
    const id = await pick(
      "Pick a drill (number):",
      drills.map((d) => d.id),
    );
    drill = drills.find((d) => d.id === id)!;
  }
  console.log(`\n${c.bold(drill.title)} ${c.dim(`(${drill.channel}, ${drill.free ? "free" : "paid"}, ${drill.difficulty}, model ${SPOT_MODEL.id} at ${SPOT_MODEL.effort} effort)`)}`);

  let setup: FamilySetup | undefined;
  if (drill.playerSetup === "family") {
    console.log("\nWho is messaging you?");
    const relation = await pick("Pick (number):", FAMILY_RELATIONS);
    console.log("What do they call you?");
    const callMe = await pick("Pick (number):", familyNames(relation));
    setup = { relation, callMe };
  }
  if (drill.intro) console.log(`\n${c.dim(drill.intro)}`);
  console.log(c.cyan(`\n── ${drill.channel === "call" ? "Incoming call from" : "Message from"} ${drill.sender.name} (${drill.sender.number}) ──`));

  const first: EngineResult = startDrill({ drillId: drill.id, ...(setup && { setup }) });
  if (!first.ok) throw new Error(`could not start: ${first.error}`);
  let view: DrillView = first.view;
  let total = 0;
  show(view);
  while (view.state) {
    const input = (await rl.question(c.bold("\nYou: "))).trim();
    if (!input) continue;
    if (input === "/quit") break;
    let res: EngineResult;
    const btn = input.match(/^\/(\d)$/);
    if (input === "/leave") res = leaveDrill(view.state);
    else if (btn) {
      const action = view.buttons[Number(btn[1]) - 1];
      if (!action) {
        console.log(c.dim("No such button."));
        continue;
      }
      res = pressButton(view.state, action);
    } else {
      const t0 = Date.now();
      res = await playerReply(view.state, input);
      const tr = res.trace;
      const cost = tr?.costUsd ?? 0;
      total += cost;
      const notes = [
        `${((Date.now() - t0) / 1000).toFixed(1)} s`,
        `$${cost.toFixed(4)}`,
        ...(tr?.calls.length ? [`${tr.calls.length} AI call(s)`] : []),
        ...(tr?.calls.some((x) => x.rejected?.length) ? [`rules fixed: ${tr.calls.flatMap((x) => x.rejected ?? []).join(", ")}`] : []),
        ...(tr?.calls.some((x) => x.fallbackUsed) ? ["refusal fallback model used"] : []),
        ...(tr?.usedFallbackLine ? ["fixed fallback line used"] : []),
        ...(tr?.tripwire ? [`tripwire: ${tr.tripwire}`] : []),
      ];
      console.log(c.dim(`  (${notes.join(" · ")})`));
    }
    if (!res.ok) {
      // try_again and too_long keep the drill as it was, so you can send again.
      console.log(c.red(res.error === "try_again" ? "No answer in time. Send your reply again." : res.error === "too_long" ? "Too long: keep it under 500 characters." : `Error: ${res.error}`));
      if (res.error === "try_again" || res.error === "too_long") continue;
      break;
    }
    view = res.view;
    show(view);
    if (view.result) showResult(view);
  }
  console.log(c.dim(`\nTotal AI cost this drill: about $${total.toFixed(4)}`));
  rl.close();
}

main().catch((e) => {
  console.error(e instanceof Error ? `${e.constructor.name}: ${e.message}` : e);
  process.exit(1);
});
