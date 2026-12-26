// Free checks per month (plan step 4.2). To change the number, change FREE_CHECKS_PER_MONTH.
//
// Checking needs no account, so there are two counts, and the higher one applies:
//   - this browser: a cookie holding only the month and a number, e.g. "2026-12.3". It has no id in it.
//   - the account, if signed in: a counter in Redis, so it follows the person between devices.
// Using the higher one means signing in or out doesn't hand out a new set of free checks.
//
// Security notes (for review):
// - This is a nudge to buy, not a security control. Someone can clear the cookie, use a private window or make
//   another account. Signing the cookie wouldn't help: deleting it does the same as editing it.
//   What protects the AI bill is the hourly limit per address and the daily total (lib/ratelimit.ts).
// - We don't count by network address: thousands of people on one mobile network can share one, and 4 a month
//   between them would lock out strangers.
// - Redis holds HMAC(user id) and a number, gone after about a month. Never what was checked.
// - If Redis is down, signed-in people get "busy", like the rate limit. Nobody gets unlimited checks.
import type { Redis } from "@upstash/redis";
import type { FreeLeft } from "./check-api";
import { envCap, personKey, redisFromEnv } from "./ratelimit";
import type { User } from "./supabase-auth";

export const FREE_CHECKS_PER_MONTH = 4;

/** The limit in force. FREE_CHECKS_PER_MONTH in the environment overrides it, for testing or the beta. */
export const freeLimit = () => envCap("FREE_CHECKS_PER_MONTH", FREE_CHECKS_PER_MONTH);

const COOKIE = "hl_checks";
const KEEP_S = 40 * 86_400; // past the end of any month

export type Allowance = (req: Request) => Promise<
  | { ok: true; free: FreeLeft; cookie: string; giveBack: () => Promise<void> }
  | { ok: false; reason: "used_up"; free: FreeLeft }
  | { ok: false; reason: "unavailable"; free?: undefined }
>;

export interface Counter {
  /** Add n and return the new total. */
  add(key: string, n: 1 | -1): Promise<number>;
}

/** The month in the UK, and the first day of the next one in words. */
export function ukMonth(now: Date): { month: string; resetsOn: string } {
  const [year, m] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit" }).format(now).split("-").map(Number);
  const next = new Date(Date.UTC(year, m, 1)); // months count from 0 here, so m is already the next one
  return { month: `${year}-${String(m).padStart(2, "0")}`, resetsOn: `1 ${next.toLocaleString("en-GB", { month: "long", timeZone: "UTC" })}` };
}

/** Checks used in this browser this month. Another month, or anything odd, counts as none. */
export function usedInBrowser(cookieHeader: string | null, month: string): number {
  const m = /(?:^|;\s*)hl_checks=(\d{4}-\d{2})\.(\d{1,4})(?:;|$)/.exec(cookieHeader ?? "");
  return m && m[1] === month ? Number(m[2]) : 0;
}

function redisCounter(redis: Redis): Counter {
  return {
    add: async (key, n) => {
      const [total] = await redis.pipeline().incrby(key, n).expire(key, KEEP_S).exec<[number, number]>();
      return total;
    },
  };
}

/** For local development and tests: forgotten on restart. */
export function memoryCounter(): Counter {
  const totals = new Map<string, number>();
  return {
    add: async (key, n) => {
      const total = (totals.get(key) ?? 0) + n;
      totals.set(key, total);
      return total;
    },
  };
}

let shared: Counter | null | undefined;
function getCounter(): Counter | null {
  if (shared !== undefined) return shared;
  const redis = redisFromEnv();
  return (shared = redis ? redisCounter(redis) : process.env.NODE_ENV === "production" ? null : memoryCounter());
}

export function freeAllowance(user: () => Promise<User | null>, counter: Counter | null = getCounter(), now = () => new Date()): Allowance {
  return async (req) => {
    const limit = freeLimit();
    const { month, resetsOn } = ukMonth(now());
    const cookies = req.headers.get("cookie");
    const inBrowser = usedInBrowser(cookies, month);
    const usedUp = { ok: false, reason: "used_up", free: { limit, left: 0, resetsOn } } as const;
    if (inBrowser >= limit) return usedUp;

    let used = inBrowser;
    let giveBack = async () => {};
    const who = /(^|;\s*)sb-/.test(cookies ?? "") ? await user() : null;
    if (who) {
      const id = personKey(`free:${who.id}`);
      if (!id || !counter) return { ok: false, reason: "unavailable" };
      const key = `hl:free:${month}:${id}`;
      try {
        // Add first, then look: two checks at the same moment can't both be the last one.
        used = Math.max(inBrowser, (await counter.add(key, 1)) - 1);
      } catch {
        return { ok: false, reason: "unavailable" };
      }
      giveBack = async () => {
        await counter.add(key, -1).catch(() => {}); // at worst, one check too many is counted
      };
      if (used >= limit) {
        await giveBack();
        return usedUp;
      }
    }

    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    return {
      ok: true,
      free: { limit, left: limit - used - 1, resetsOn },
      cookie: `${COOKIE}=${month}.${used + 1}; Path=/api/check; Max-Age=${KEEP_S}; HttpOnly; SameSite=Lax${secure}`,
      giveBack,
    };
  };
}
