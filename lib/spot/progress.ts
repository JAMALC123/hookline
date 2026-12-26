// The player's streak and beaten drills (plan step 3.5). Kept on this device, and also in the account for
// people who are signed in (lib/spot/progress-api.ts saves it, syncProgress() below sends it).
//
// Privacy: only a date, two counts and drill ids. Never what anyone typed. Signed out, nothing is stored on our side.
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

/** Check that something is progress, and keep only the parts we know. Anything odd counts as none. */
export function asProgress(value: unknown): Progress | null {
  const p = value as Partial<Progress> | null | undefined;
  const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) < 100_000;
  if (!p || typeof p.last !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(p.last) || Number.isNaN(Date.parse(p.last))) return null;
  if (!whole(p.days) || !whole(p.best) || !Array.isArray(p.beaten)) return null;
  const beaten = p.beaten.filter((id): id is string => typeof id === "string" && /^[a-z-]{1,40}$/.test(id));
  return { last: p.last, days: p.days, best: Math.max(p.best, p.days), beaten: [...new Set(beaten)].slice(0, 100) };
}

/** Read saved progress. Anything odd counts as nothing saved. */
export function parseProgress(raw: string | null): Progress | null {
  try {
    return asProgress(JSON.parse(raw ?? "null"));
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

// ---------- Between devices ----------

/**
 * Join the progress of two devices. A streak is a run of days, so two runs that overlap or touch become one:
 * Monday and Tuesday on a phone plus Wednesday on a laptop is 3 days. Merging twice changes nothing.
 */
export function mergeProgress(a: Progress | null, b: Progress | null): Progress | null {
  if (!a || !b) return a ?? b;
  const [early, late] = a.last <= b.last ? [a, b] : [b, a];
  const gap = daysBetween(early.last, late.last);
  const days = gap <= late.days ? Math.max(late.days, early.days + gap) : late.days;
  return { last: late.last, days, best: Math.max(a.best, b.best, days), beaten: [...new Set([...a.beaten, ...b.beaten])].slice(0, 100) };
}

/** The streak as it stands today: 0 once a whole day has been missed. */
export function currentDays(p: Progress, now = new Date()): number {
  return daysBetween(p.last, dayOf(now)) <= 1 ? p.days : 0;
}

/**
 * Join this device's progress with the account's, and save the result in both. Signed out, it stays on the device.
 * Never throws: if anything fails, this device's own progress is returned, and the next drill tries again.
 */
export async function syncProgress(): Promise<{ progress: Progress | null; inAccount: boolean }> {
  const local = () => parseProgress(window.localStorage.getItem(KEY));
  let mine: Progress | null = null;
  try {
    mine = local();
    const res = await fetch("/api/spot-progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ progress: mine }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json()) as { ok?: boolean; signedIn?: boolean; progress?: unknown };
    if (!data.ok || !data.signedIn) return { progress: mine, inAccount: false };
    // Read this device again: another drill may have finished while we waited.
    const joined = mergeProgress(local(), asProgress(data.progress));
    if (joined) window.localStorage.setItem(KEY, JSON.stringify(joined));
    return { progress: joined, inAccount: true };
  } catch {
    return { progress: mine, inAccount: false };
  }
}

/** On sign-out: it's in the account, and must not end up in the next person's account on a shared device. */
export function forgetProgress(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked, so there's nothing there.
  }
}
