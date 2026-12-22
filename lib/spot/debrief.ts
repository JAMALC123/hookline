// Spot the Scam: builds the debrief after a drill (plan step 3.5).
//
// The words come from the drill file ("Debrief" and "Debrief details"), written and checked by us. This file only
// picks the parts that fit what happened in this playthrough. The one AI-written line is the coaching note.
//
// Accuracy rules (why the code looks the way it does):
// - A sign is only described as "they said ..." when that quote is word for word in a message the player saw.
//   The AI proposes the quote, code checks it (cleanQuote). No match, no quote.
// - "What they'd have tried next" leaves out every step the scammer had already reached.
// - Signs that never came up are listed apart and never counted against the player.
// - Player and scammer lines go back only to the browser that played the drill. They are never logged or stored.
import type { DrillResult, Reason } from "./engine";
import type { Drill, FamilySetup, RedFlagSpec } from "./scenario";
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
  /** Signs this scam often has that didn't come up this time. */
  notShown: { label: string; why: string }[];
  /** The drill's give-aways that came up in this playthrough, each only if every sign it describes did. */
  gaveAway: string[];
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

/** Payment Systems Regulator, app-fraud-reimbursement-protections, checked 22 Dec 2026. Limit £85,000; some exceptions. */
const TRANSFER_REFUND =
  "If you sent a bank transfer, ask your bank about getting your money back. UK banks must refund many scam victims, up to £85,000. Report it as soon as you can.";

/** Lines in "What to do in real life" that are for people who have already been caught. */
const ALREADY = /^If you (?:already|entered|shared)\b/;

// ---------- Family words ----------

/** Fill in who the player chose ("grandson"). The AI's copy and drills without a choice say "child". */
export function fillRelation(text: string, setup?: FamilySetup): string {
  return text.replaceAll("{relation}", setup?.relation ?? "child");
}

/** Does a coaching note name a different family member from the one the player picked? */
export function wrongRelation(note: string, setup?: FamilySetup): boolean {
  if (!setup) return false;
  const named = note.toLowerCase().match(/\b(?:grandson|granddaughter|grandchild|son|daughter|child)\b/g) ?? [];
  const fine = new Set<string>([setup.relation, setup.relation.startsWith("grand") ? "grandchild" : "child"]);
  return named.some((w) => !fine.has(w));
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
      if (state.turn === 0) return `You ${left} without ${call ? "saying a word" : "sending a single reply"}. That gave them nothing to work with.`;
      return got
        ? `You noticed ${count(got, "sign")}, then ${left}. You don't have to win the argument. You only have to leave it.`
        : `You ${left} after ${count(state.turn, "reply").replace("replys", "replies")}. You don't have to prove it's a scam before you leave.`;
    }
    case "pressed_button":
    case "agreed":
      return got
        ? `You'd already noticed ${count(got, "sign")}. Next time, trust that feeling: one sign is enough to stop and check.`
        : "Next time, stop before you act and ask who started this conversation. If it was them, check it yourself first.";
    case "spotted_it":
      return "They pushed, and you didn't give them what they wanted. That is what beats a scam.";
    case "real_details":
      return `You typed something that looked like a real detail, so we stopped and threw it away. If a stranger's message ever gets you that far, stop and check before you send anything.`;
    default:
      return `You didn't fall for it, but they were still talking. You're allowed to stop replying. ${call ? "Hang up" : "Block them"}, then check for yourself.`;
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

/** Which "If it had been real" lines fit this loss. */
function ifReal(drill: Drill, state: DrillState, reason: Reason, action?: string): string[] {
  const second = (state.log ?? []).some((t) => t.said.some((m) => m.f === "second"));
  const has = (w: string) => drill.details.ifReal.some((l) => l.when.includes(w));
  const route = reason === "pressed_button" ? (action ?? "") : second && has("second sender") ? "second sender" : "in words";
  return drill.details.ifReal.filter((l) => !l.when.length || l.when.includes(route)).map((l) => l.text);
}

/** The conversation again, with each sign marked at the first message that showed it. */
function replay(state: DrillState, labels: Map<string, string>, removed: boolean): ReplayTurn[] {
  const waiting = new Map((state.q ?? []).map((e) => [e.id, e.quote]));
  const turns: ReplayTurn[] = (state.log ?? []).map((t) => ({
    ...(t.you !== undefined && { you: t.you }),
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
 * Sort the drill's red flags into came up (spotted or not) and never came up. `scammerHadLastWord`: the drill ended
 * with the scammer's answer, so signs that were new in it aren't scored. If the player ended it (a button, or
 * leaving), they had seen everything, so all signs count.
 */
export function flagsFrom(drill: Drill, state: DrillState, scammerHadLastWord = false): { cameUp: RedFlagSpec[]; notShown: RedFlagSpec[]; late: Set<string>; score: DrillResult["score"] } {
  const spotted = new Set(state.sp);
  const shown = new Set([...state.fs, ...state.sp]);
  const cameUp = drill.redFlags.filter((f) => shown.has(f.id));
  const late = scammerHadLastWord ? lateSigns(state) : new Set<string>();
  const scored = cameUp.filter((f) => !late.has(f.id));
  return { cameUp, notShown: drill.redFlags.filter((f) => !shown.has(f.id)), late, score: { spotted: scored.filter((f) => spotted.has(f.id)).length, outOf: scored.length } };
}

export function buildDebrief(drill: Drill, state: DrillState, reason: Reason, extra: { nextTitle: string; action?: string; coachNote?: string; scammerHadLastWord?: boolean }): SpotDebrief | undefined {
  if (NO_DEBRIEF.has(reason)) return undefined;
  const say = (s: string) => fillRelation(s, state.setup);
  const { cameUp, notShown, late } = flagsFrom(drill, state, extra.scammerHadLastWord);
  const ids = new Set(cameUp.map((f) => f.id));
  const quotes = new Map((state.q ?? []).map((e) => [e.id, e.quote]));
  const label = (f: RedFlagSpec) => say(f.label.charAt(0).toUpperCase() + f.label.slice(1));
  const why = (f: RedFlagSpec) => say(drill.details.why[f.id].text);
  const lost = reason === "pressed_button" || reason === "agreed";
  const real = drill.debrief.realLife.map(say);
  return {
    remember: say(drill.details.remember),
    howYouPlayed: extra.coachNote ?? howYouPlayed(drill, state, reason),
    signs: cameUp.map((f) => ({ id: f.id, label: label(f), why: why(f), spotted: state.sp.includes(f.id), ...(late.has(f.id) && { late: true as const }), ...(quotes.has(f.id) && { quote: quotes.get(f.id) }) })),
    notShown: notShown.map((f) => ({ label: label(f), why: why(f) })),
    gaveAway: drill.debrief.gaveAway.filter((g) => g.flags.every((id) => ids.has(id))).map((g) => say(g.text)),
    ...(lost && { ifReal: ifReal(drill, state, reason, extra.action).map(say) }),
    ...(!lost && reason !== "real_details" && { triedNext: drill.details.triedNext.filter((s) => !seenStep(s.seen, drill, state)).map((s) => say(s.text)) }),
    replay: replay(state, new Map(drill.redFlags.map((f) => [f.id, label(f)])), reason === "real_details"),
    realLife: real.filter((l) => !ALREADY.test(l)),
    alreadyHappened: [...real.filter((l) => ALREADY.test(l)), ...(drill.actions.includes("Make transfer") ? [TRANSFER_REFUND] : [])],
    whyItWorks: say(drill.debrief.whyItWorks),
    nextDrill: { id: drill.nextDrillId, title: extra.nextTitle, why: say(drill.debrief.nextDrill) },
  };
}
