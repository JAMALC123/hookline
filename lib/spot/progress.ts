// The player's streak and beaten drills (plan step 3.5), kept on this device until accounts exist (4.1).
// Then the same shape can be saved in Supabase, one row per user.
//
// Privacy: only a date, two counts and drill ids. Never what anyone typed, and nothing leaves the device.
// Anyone can edit this in their own browser, so nothing paid or shared may ever depend on it.
import type { DrillResult } from "./engine";

const KEY = "hookline.spot.v1";

export type Progress = {
  /** Last day a drill was finished, YYYY-MM-DD on the player's own clock. */
  last: string;
  /** Days in a row, and the longest run so far. */
  days: number;
  best: number;
  /** Ids of drills beaten at least once. */
  beaten: string[];
};

/** Where it is kept. localStorage in the browser, a stand-in for tests. */
export type Store = Pick<Storage, "getItem" | "setItem">;

const pad = (n: number) => String(n).padStart(2, "0");
export const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Whole days from one date to another. Uses UTC so the clocks changing can't make a day 23 hours long. */
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** Read saved progress. Anything odd counts as nothing saved. */
export function parseProgress(raw: string | null): Progress | null {
  try {
    const p = JSON.parse(raw ?? "null") as Partial<Progress> | null;
    const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) < 100_000;
    if (!p || typeof p.last !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(p.last) || Number.isNaN(Date.parse(p.last))) return null;
    if (!whole(p.days) || !whole(p.best) || !Array.isArray(p.beaten)) return null;
    const beaten = p.beaten.filter((id): id is string => typeof id === "string" && /^[a-z-]{1,40}$/.test(id));
    return { last: p.last, days: p.days, best: Math.max(p.best, p.days), beaten: [...new Set(beaten)].slice(0, 100) };
  } catch {
    return null;
  }
}

/** Playing counts, winning or not. A drill that was stopped or broke doesn't. */
export function counts(result: DrillResult): boolean {
  return result.outcome !== "stopped" && result.reason !== "engine_problem";
}

/** Add one finished drill. Doing it twice for the same drill on the same day changes nothing. */
export function addPlay(old: Progress | null, drillId: string, won: boolean, today: string): Progress {
  const gap = old ? daysBetween(old.last, today) : null;
  const days = !old ? 1 : gap === 0 ? old.days : gap === 1 ? old.days + 1 : 1;
  const beaten = old?.beaten ?? [];
  return {
    last: today,
    days,
    best: Math.max(old?.best ?? 0, days),
    beaten: won && !beaten.includes(drillId) ? [...beaten, drillId] : beaten,
  };
}

/**
 * Save this drill and return the new progress, or null if it doesn't count. Never throws.
 * Blocking before a single reply is a win, but it doesn't tick the drill off: nothing was practised yet.
 */
export function recordPlay(result: DrillResult, drillId: string, store?: Store, now = new Date()): Progress | null {
  if (!counts(result)) return null;
  let old: Progress | null = null;
  try {
    store ??= window.localStorage;
    old = parseProgress(store.getItem(KEY));
  } catch {
    // Storage is blocked (private mode, strict settings): the debrief still works, the streak starts at 1.
  }
  const next = addPlay(old, drillId, result.outcome === "win" && result.turns > 0, dayOf(now));
  try {
    store?.setItem(KEY, JSON.stringify(next));
  } catch {
    // Full or blocked: nothing we can do, nothing lost but the streak.
  }
  return next;
}
