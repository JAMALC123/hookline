// The free drill can be finished once (Jamal, 28 Dec 2026). After that, the paid plans.
//
// What is kept: one cookie, "hl_spot=1", set by the server when the drill ends. No id in it, and it says nothing about
// how the player did. It stays for 400 days, the longest browsers allow.
//
// Security note (for review): this is a nudge to buy, not a security control. A private window, another browser or
// cleared cookies gives another go. That's accepted, and testers use it. What protects the AI bill is the hourly limit
// per person and the daily cap (lib/spot/api.ts). The nine paid drills don't depend on this: the server refuses them.
import type { DrillResult } from "./engine";
import { counts } from "./progress";

const COOKIE = "hl_spot";
const COOKIE_S = 400 * 86_400;

/**
 * Did this game use up the free play? Only if the player said something and the drill ran to an ending. Blocking before
 * a single reply, a game we stopped (real details, someone who needs help) and our own failures don't count.
 */
export function usesFreePlay(result: DrillResult): boolean {
  return counts(result) && result.turns > 0;
}

/** Has this browser finished its free drill? */
export function playedFree(cookieHeader: string | null): boolean {
  return /(?:^|;\s*)hl_spot=1(?:;|$)/.test(cookieHeader ?? "");
}

/** Path=/ because the pages read it too, to show the right screen. */
export function freePlayCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=1; Path=/; Max-Age=${COOKIE_S}; HttpOnly; SameSite=Lax${secure}`;
}
