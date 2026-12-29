// Free checks (plan step 4.2). There are two stages, and SIGN_UPS_OPEN=1 in Vercel moves from the first to the second:
//   1. Until our own sign-up emails work (docs/logins.md) only our Supabase team can make an account. So everyone
//      gets BETA_CHECKS_PER_MONTH, with or without one, and nobody is asked to sign up.
//   2. Sign-ups open: FREE_CHECKS_WITHOUT_ACCOUNT, once. Then sign up for FREE_CHECKS_PER_MONTH. Then a paid plan.
// Every number can be changed in Vercel too, using the same name.
//
// What is counted:
//   - this browser: a cookie such as "2026-12.1.1": the month, checks this month, and checks ever done without an
//     account. No id in it. It stays for 400 days, the longest browsers allow.
//   - the inbox, if signed in: a counter in Redis, so it follows the person between devices.
// Signed in, the higher of the two applies. So a second account in the same browser gets nothing more, and nor do
// jane+1@ and j.ane@, because we count the inbox, not the account (lib/same-inbox.ts).
//   - the connection, for checks without an account: a few a day, or a private window would give a new first check
//     every time. Past that we ask for a sign-up, so people sharing a connection are never shut out.
//
// Security notes (for review):
// - This is a nudge to buy, not a security control. Someone with several real email addresses and several devices
//   (or cleared cookies) gets a free check for each. Signing the cookie wouldn't help: deleting it does the same.
//   Throwaway email services and lots of sign-ins from one connection are refused in lib/auth-api.ts, and a captcha
//   comes before launch. What protects the AI bill is the hourly limit per address and the daily total (lib/ratelimit.ts).
// - Redis holds HMAC(email address) for about a month and HMAC(network address) for a day, each with a number.
//   Never what was checked.
// - If Redis is down, people get "busy", like the rate limit. Nobody gets unlimited checks.
import type { Redis } from "@upstash/redis";
import type { FreeLeft } from "./check-api";
import { clientAddress, envCap, personKey, redisFromEnv } from "./ratelimit";
import { inboxOf } from "./same-inbox";
import type { User } from "./supabase-auth";

export const BETA_CHECKS_PER_MONTH = 2;
export const FREE_CHECKS_WITHOUT_ACCOUNT = 1;
export const FREE_CHECKS_PER_MONTH = 1;
export const NO_ACCOUNT_CHECKS_PER_CONNECTION_PER_DAY = 5;

export type FreeLimits = { signUpsOpen: boolean; perMonth: number; withoutAccount: number };

/** The limits in force now. */
export function freeLimits(): FreeLimits {
  const signUpsOpen = process.env.SIGN_UPS_OPEN === "1";
  return {
    signUpsOpen,
    perMonth: signUpsOpen ? envCap("FREE_CHECKS_PER_MONTH", FREE_CHECKS_PER_MONTH) : envCap("BETA_CHECKS_PER_MONTH", BETA_CHECKS_PER_MONTH),
    withoutAccount: envCap("FREE_CHECKS_WITHOUT_ACCOUNT", FREE_CHECKS_WITHOUT_ACCOUNT),
  };
}

const COOKIE = "hl_checks";
const COOKIE_S = 400 * 86_400;
const MONTH_S = 40 * 86_400; // past the end of any month
const DAY_S = 86_400;

export type Allowance = (req: Request) => Promise<
  | { ok: true; free: FreeLeft; cookie: string; giveBack: () => Promise<void> }
  | { ok: false; reason: "used_up" | "sign_up"; free: FreeLeft }
  | { ok: false; reason: "unavailable"; free?: undefined }
  | undefined // no monthly limit: they have a plan
>;

export interface Counter {
  /** Add n and return the new total. The key goes ttlS after the last change. */
  add(key: string, n: 1 | -1, ttlS: number): Promise<number>;
}

/** The month in the UK, and the first day of the next one in words. */
export function ukMonth(now: Date): { month: string; resetsOn: string } {
  const [year, m] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit" }).format(now).split("-").map(Number);
  const next = new Date(Date.UTC(year, m, 1)); // months count from 0 here, so m is already the next one
  return { month: `${year}-${String(m).padStart(2, "0")}`, resetsOn: `1 ${next.toLocaleString("en-GB", { month: "long", timeZone: "UTC" })}` };
}

/** What this browser has used. The first number starts again each month, the second doesn't. Anything odd counts as none. */
export function usedInBrowser(cookieHeader: string | null, month: string): { thisMonth: number; withoutAccount: number } {
  const m = /(?:^|;\s*)hl_checks=(\d{4}-\d{2})\.(\d{1,4})\.(\d{1,4})(?:;|$)/.exec(cookieHeader ?? "");
  return { thisMonth: m && m[1] === month ? Number(m[2]) : 0, withoutAccount: m ? Number(m[3]) : 0 };
}

function redisCounter(redis: Redis): Counter {
  return {
    add: async (key, n, ttlS) => {
      const [total] = await redis.pipeline().incrby(key, n).expire(key, ttlS).exec<[number, number]>();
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
    const { signUpsOpen, perMonth, withoutAccount } = freeLimits();
    const at = now();
    const { month, resetsOn } = ukMonth(at);
    const cookies = req.headers.get("cookie");
    const browser = usedInBrowser(cookies, month);
    const usedUp = { ok: false, reason: "used_up", free: { limit: perMonth, left: 0, resetsOn } } as const;

    const who = /(^|;\s*)sb-/.test(cookies ?? "") ? await user() : null;
    const noAccount = signUpsOpen && !who;
    // Only offer a sign-up if it would get them something: not if this browser has used an account's checks already.
    const offer = noAccount && browser.thisMonth < perMonth ? { withAccount: perMonth } : {};
    const signUp = offer.withAccount ? ({ ok: false, reason: "sign_up", free: { limit: withoutAccount, left: 0, resetsOn, ...offer } } as const) : usedUp;

    const limit = noAccount ? withoutAccount : perMonth;
    const inBrowser = noAccount ? browser.withoutAccount : browser.thisMonth;
    const refused = noAccount ? signUp : usedUp;
    if (inBrowser >= limit) return refused;

    let used = inBrowser;
    let giveBack = async () => {};
    if (who || noAccount) {
      const id = personKey(who ? `free:${who.email ? inboxOf(who.email) : who.id}` : `conn:${clientAddress(req.headers)}`);
      if (!id || !counter) return { ok: false, reason: "unavailable" };
      const [key, ttlS] = who ? [`hl:free:${month}:${id}`, MONTH_S] : [`hl:first:${at.toISOString().slice(0, 10)}:${id}`, DAY_S];
      let before: number;
      try {
        // Add first, then look: two checks at the same moment can't both be the last one.
        before = (await counter.add(key, 1, ttlS)) - 1;
      } catch {
        return { ok: false, reason: "unavailable" };
      }
      giveBack = async () => {
        await counter.add(key, -1, ttlS).catch(() => {}); // at worst, one check too many is counted
      };
      if (who) used = Math.max(inBrowser, before);
      if (who ? used >= limit : before >= NO_ACCOUNT_CHECKS_PER_CONNECTION_PER_DAY) {
        await giveBack();
        return refused;
      }
    }

    const next = noAccount ? `${browser.thisMonth}.${used + 1}` : `${used + 1}.${browser.withoutAccount}`;
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    return {
      ok: true,
      free: { limit, left: limit - used - 1, resetsOn, ...offer },
      cookie: `${COOKIE}=${month}.${next}; Path=/api/check; Max-Age=${COOKIE_S}; HttpOnly; SameSite=Lax${secure}`,
      giveBack,
    };
  };
}
