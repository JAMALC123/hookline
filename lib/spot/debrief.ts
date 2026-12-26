// Spot the Scam: builds the debrief after a drill (plan step 3.5).
//
// The words come from the drill file ("Debrief" and "Debrief details"), written and checked by us. This file only
// picks the parts that fit what happened in this playthrough. The one AI-written line is the coaching note.
//
// Accuracy rules (why the code looks the way it does):
// - A sign is only described as "they said ..." when that quote is word for word in a message the player saw.
//   The AI proposes the quote, code checks it (cleanQuote). No match, no quote.
// - "What they'd have tried next" leaves out every step the scammer had already reached.
// - Signs that never came up are left out, and never counted against the player.
// - Player and scammer lines go back only to the browser that played the drill. They are never logged or stored.
import type { DrillResult, Reason } from "./engine";
import type { Drill, RedFlagSpec } from "./scenario";
import type { DrillState, LogTurn } from "./state";

export type Sign = {
  id: string;
  /** What the sign is, in a few words. */
  label: string;
  /** Why it matters. */
  why: string;
  spotted: boolean;
  /** Only came up in the scammer's last message, after the player's last reply. Not in the score. */
  late?: true;
  /** The scammer's own words that showed it, checked word for word. */
  quote?: string;
};

export type ReplayTurn = {
  /** The player's reply. Absent for the opening. */
  you?: string;
  /** Set when it was typed to the second sender. */
  to?: "second";
  /** The reply held real details, so it was thrown away. */
  removed?: true;
  /** Signs the player noticed with this reply. */
  noticed: string[];
  said: { from: "main" | "second"; text: string; signs: { label: string; quote: string }[] }[];
};

export type SpotDebrief = {
  /** The one line to take away. */
  remember: string;
  howYouPlayed: string;
  /** Signs that came up, in the drill file's order. */
  signs: Sign[];
  /** Wins and unfinished drills: the scammer's moves the player didn't get to see. */
  triedNext?: string[];
  /** Losses: what would have followed in real life. */
  ifReal?: string[];
  replay: ReplayTurn[];
  realLife: string[];
  /** For someone this has really happened to. */
  alreadyHappened: string[];
  whyItWorks: string;
  nextDrill: { id: string; title: string; why: string };
};

/** Drills that ended because of real trouble, misuse or our own fault get no debrief. */
const NO_DEBRIEF: ReadonlySet<Reason> = new Set<Reason>(["real_scam", "distress", "misuse", "engine_problem"]);

/**
 * What to do after a real scam: one action per step, in the order to do them. Drills add their own steps in between.
 *
 * The refund line says "usually" because there are exceptions: Payment Systems Regulator,
 * app-fraud-reimbursement-protections, checked 26 Dec 2026. It covers UK bank transfers, up to £85,000, reported within
 * 13 months. Not covered: gross negligence (a high bar), payments abroad and card payments. A bank may keep up to £100.
 */
const CALL_BANK = [
  "Paid, or typed in card or bank details? Call your bank now. Ring 159, or the number on the back of your card.",
  "Tell them it was a scam. Ask them to stop the payment and protect your account.",
];
const TRANSFER_REFUND = "Sent a bank transfer? Ask for your money back. UK banks usually have to refund scam victims, up to £85,000.";
const REPORT = "Report it. Call Report Fraud on 0300 123 2040. In Scotland, call the police on 101.";

/** Lines in "What to do in real life" that are for people who have already been caught. */
const ALREADY = /^If you (?:already|entered|shared)\b/;

// ---------- Family words ----------

/** The player never says who "it's me" is, so a coaching note mustn't decide. Fine if the player used the word. */
export function guessesRelation(note: string, playerLines: string[]): boolean {
  const said = playerLines.join(" ").toLowerCase();
  const named = note.toLowerCase().replace(/"[^"]*"|“[^”]*”/g, "").replace(/\b(?:grand)?(?:son or (?:grand)?daughter|daughter or (?:grand)?son)\b/g, "").match(/\b(?:grandson|granddaughter|grandchild|son|daughter|child|mum|dad|gran|grandad|brother|sister|cousin|friend|partner|husband|wife)\b/g) ?? [];
  return named.some((w) => !new RegExp(`\\b${w}\\b`).test(said));
}

// ---------- Quotes ----------

const plain = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"'); // same length, so positions match

/** The quote as it really appears in one of the texts, or null. Only curly quote marks may differ. */
export function cleanQuote(quote: string, texts: string[]): string | null {
  const q = plain(quote.trim());
  if (q.length < 4 || q.length > 200) return null;
  for (const t of texts) {
    const at = plain(t).indexOf(q);
    if (at >= 0) return t.slice(at, at + q.length);
  }
  return null;
}

// ---------- What the player really saw ----------

/**
 * Messages arrive one by one with typing dots. If the player blocks, hangs up or presses a button before the last
 * ones appear, the browser says how many it hadn't shown. Take them out, with the signs only they carried.
 */
export function dropUnseen(state: DrillState, unseen: number): DrillState {
  const log = state.log ?? [];
  const last = log.at(-1);
  const n = last ? Math.min(unseen, last.said.length) : 0;
  if (!last || n <= 0) return state;
  const seen: LogTurn = { ...last, said: last.said.slice(0, last.said.length - n) };
  delete seen.btn; // the button sits under the turn's last message
  const kept = [...log.slice(0, -1), seen];
  const texts = kept.flatMap((t) => t.said.map((m) => m.t));
  const q = (state.q ?? []).filter((e) => texts.some((t) => t.includes(e.quote)));
  const gone = new Set(last.new.filter((id) => !state.sp.includes(id) && !q.some((e) => e.id === id)));
  return { ...state, log: kept, q, fs: state.fs.filter((id) => !gone.has(id)) };
}

// ---------- Building it ----------

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

function howYouPlayed(drill: Drill, state: DrillState, reason: Reason): string {
  const got = state.sp.length;
  const call = drill.channel === "call";
  switch (reason) {
    case "walked_away": {
      const left = call ? "hung up" : "blocked them";
      if (state.turn === 0) return `They had no chance to trick you. To see how they do it, play again and ${call ? "talk to them" : "reply"}.`;
      return got
        ? `You noticed ${count(got, "sign")}, then ${left}. That's all you need to do.`
        : `You ${left}. You don't need to be sure it's a scam to do that.`;
    }
    case "pressed_button":
    case "agreed":
      return got
        ? `You noticed ${count(got, "sign")}. Next time, stop as soon as you notice one, and check.`
        : "Next time, ask yourself who contacted who. If they contacted you, check before you do anything.";
    case "spotted_it":
      return "They kept trying, and you didn't give them what they wanted.";
    case "real_details":
      return `You typed something that looked like a real detail, so we stopped and deleted it.`;
    default:
      return `A real scammer would keep trying. You can stop at any time: just ${call ? "hang up" : "block them"}.`;
  }
}

function seenStep(marks: string[], drill: Drill, state: DrillState): boolean {
  const said = (state.log ?? []).flatMap((t) => t.said);
  const buttons = (state.log ?? []).flatMap((t) => (t.btn ? [t.btn] : []));
  return marks.some((mark) => {
    if (mark === "second sender") return said.some((m) => m.f === "second");
    if (mark.startsWith("flag ")) return state.fs.includes(mark.slice(5)) || state.sp.includes(mark.slice(5));
    if (mark.startsWith("button ")) return buttons.includes(mark.slice(7));
    const words = mark.slice(5).toLowerCase(); // "says ..."
    // Whole words only, so "Gold" isn't found in "golden".
    return said.some((m) => {
      const t = plain(m.t).toLowerCase();
      for (let at = t.indexOf(words); at >= 0; at = t.indexOf(words, at + 1)) {
        if (!/[a-z0-9]/.test(t[at - 1] ?? "") && !/[a-z0-9]/.test(t[at + words.length] ?? "")) return true;
      }
      return false;
    });
  });
}

/**
 * How the player was caught, as a mark used in the drill file: a button name, "second sender" or "in words".
 * After "ok, I'll do it" there is no button to go by, so their last reply decides.
 */
function caughtBy(drill: Drill, state: DrillState, reason: Reason, action?: string): string | undefined {
  if (reason === "pressed_button") return action ?? "";
  if (reason !== "agreed") return undefined;
  const log = state.log ?? [];
  const last = log.at(-1);
  const you = last?.you ?? "";
  const second = log.some((t) => t.said.some((m) => m.f === "second")) && drill.details.ifReal.some((l) => l.when.includes("second sender"));
  if (second && (last?.to === "second" || /\b(?:call|ring|phon|dial)/i.test(you))) return "second sender";
  const link = drill.actions.includes("Tap link");
  if (link && /\b(?:tap|click|link)/i.test(you)) return "Tap link";
  // Nobody can hand over a code before they've been asked for one.
  if (link && drill.actions.includes("Send code") && !state.off.includes("Send code")) return "Tap link";
  return "in words";
}

/** The lesson that fits how the drill went. */
function lesson(drill: Drill, state: DrillState, caught?: string): { remember: string; whyItWorks: string } {
  const { other, remember } = drill.details;
  const cameUp = (id: string) => state.fs.includes(id) || state.sp.includes(id);
  if (other?.when.some((w) => (w.startsWith("no ") ? !cameUp(w.slice(3)) : w === caught))) return { remember: other.remember, whyItWorks: other.whyItWorks };
  return { remember, whyItWorks: drill.debrief.whyItWorks };
}

/** The conversation again, with each sign marked at the first message that showed it. */
function replay(state: DrillState, labels: Map<string, string>, removed: boolean): ReplayTurn[] {
  const waiting = new Map((state.q ?? []).map((e) => [e.id, e.quote]));
  const turns: ReplayTurn[] = (state.log ?? []).map((t) => ({
    ...(t.you !== undefined && { you: t.you }),
    ...(t.to && { to: t.to }),
    noticed: t.got.flatMap((id) => labels.get(id) ?? []),
    said: t.said.map((m) => {
      const signs: { label: string; quote: string }[] = [];
      for (const [id, quote] of waiting) {
        const label = labels.get(id);
        if (!label || !m.t.includes(quote)) continue;
        signs.push({ label, quote });
        waiting.delete(id);
      }
      return { from: m.f, text: m.t, signs };
    }),
  }));
  if (removed) turns.push({ removed: true, noticed: [], said: [] });
  return turns;
}

/** Signs that first came up in the scammer's last message. The player had no reply left, so they can't have missed them. */
function lateSigns(state: DrillState): Set<string> {
  const log = state.log ?? [];
  const last = log.at(-1);
  if (!last || last.you === undefined) return new Set();
  // The AI sometimes reports a sign a turn late. If its quote is in an earlier message, it isn't late.
  const earlier = log.slice(0, -1).flatMap((t) => t.said.map((m) => m.t));
  const quotedEarlier = new Set((state.q ?? []).filter((e) => earlier.some((t) => t.includes(e.quote))).map((e) => e.id));
  return new Set(last.new.filter((id) => !state.sp.includes(id) && !quotedEarlier.has(id)));
}

/**
 * The drill's red flags that came up, and the score. `scammerHadLastWord`: the drill ended
 * with the scammer's answer, so signs that were new in it aren't scored. If the player ended it (a button, or
 * leaving), they had seen everything, so all signs count.
 */
export function flagsFrom(drill: Drill, state: DrillState, scammerHadLastWord = false): { cameUp: RedFlagSpec[]; late: Set<string>; score: DrillResult["score"] } {
  const spotted = new Set(state.sp);
  const shown = new Set([...state.fs, ...state.sp]);
  const cameUp = drill.redFlags.filter((f) => shown.has(f.id));
  const late = scammerHadLastWord ? lateSigns(state) : new Set<string>();
  const scored = cameUp.filter((f) => !late.has(f.id));
  return { cameUp, late, score: { spotted: scored.filter((f) => spotted.has(f.id)).length, outOf: scored.length } };
}

export function buildDebrief(drill: Drill, state: DrillState, reason: Reason, extra: { nextTitle: string; action?: string; coachNote?: string; scammerHadLastWord?: boolean }): SpotDebrief | undefined {
  if (NO_DEBRIEF.has(reason)) return undefined;
  const { cameUp, late } = flagsFrom(drill, state, extra.scammerHadLastWord);
  const quotes = new Map((state.q ?? []).map((e) => [e.id, e.quote]));
  const label = (f: RedFlagSpec) => f.label.charAt(0).toUpperCase() + f.label.slice(1);
  const why = (f: RedFlagSpec) => drill.details.why[f.id].text;
  const lost = reason === "pressed_button" || reason === "agreed";
  const real = drill.debrief.realLife;
  const caught = caughtBy(drill, state, reason, extra.action);
  return {
    ...lesson(drill, state, caught),
    howYouPlayed: extra.coachNote ?? howYouPlayed(drill, state, reason),
    signs: cameUp.map((f) => ({ id: f.id, label: label(f), why: why(f), spotted: state.sp.includes(f.id), ...(late.has(f.id) && { late: true as const }), ...(quotes.has(f.id) && { quote: quotes.get(f.id) }) })),
    ...(lost && { ifReal: drill.details.ifReal.filter((l) => !l.when.length || l.when.includes(caught!)).map((l) => l.text) }),
    ...(!lost && reason !== "real_details" && { triedNext: drill.details.triedNext.filter((s) => !seenStep(s.seen, drill, state)).map((s) => s.text) }),
    replay: replay(state, new Map(drill.redFlags.map((f) => [f.id, label(f)])), reason === "real_details"),
    realLife: real.filter((l) => !ALREADY.test(l)),
    alreadyHappened: [...CALL_BANK, ...(drill.actions.includes("Make transfer") ? [TRANSFER_REFUND] : []), ...real.filter((l) => ALREADY.test(l)), REPORT],
    nextDrill: { id: drill.nextDrillId, title: extra.nextTitle, why: drill.debrief.nextDrill },
  };
}
