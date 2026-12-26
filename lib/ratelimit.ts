// Rate limits for the free Check (plan step 2.6).
//
// Two limits, checked in this order:
//   1. Per person: 20 checks an hour (sliding window). "Person" = their network address,
//      because Check needs no account. Phones on 4G/5G share addresses, so this is generous on purpose.
//   2. Whole service: CHECK_DAILY_CAP checks a day (default 500). This caps the Anthropic bill
//      if someone rents thousands of addresses (a botnet or proxy pool) to get round limit 1.
//
// Security notes (for review):
// - We never store the raw IP. The key is HMAC-SHA256(IP, RATE_LIMIT_SECRET), cut to 128 bits.
//   Without the secret, the keys in Redis can't be turned back into addresses (IPv4 is only
//   4 billion values, so a plain unsalted hash could be brute-forced in minutes).
// - IPv6: a home or phone usually gets a whole /64 block, so one person could rotate through
//   billions of addresses. We limit the /64, not the single address.
// - Fails closed: if Redis is down, slow (over 1 s) or not set up, Check says "busy, try again"
//   rather than running unlimited. An open, unlimited AI endpoint is a bill waiting to happen.
//   Trade-off: an Upstash outage takes Check down. Revisit if that happens in practice.
// - Keys expire on their own (an hour for people, a day for the service total). Nothing else is stored.
// - The IP comes from x-real-ip / x-forwarded-for. Vercel sets these itself and overwrites what
//   the client sends, so they can be trusted there. On any other host they can be spoofed:
//   check this again if we ever move off Vercel.
import { createHmac } from "node:crypto";
import { isIPv4, isIPv6 } from "node:net";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export const PER_PERSON_PER_HOUR = 20;
export const DEFAULT_DAILY_CAP = 500;
const REDIS_TIMEOUT_MS = 1_000;

export type LimitResult =
  | { ok: true; remaining: number }
  | { ok: false; reason: "person"; retryAfterS: number }
  | { ok: false; reason: "service" | "unavailable"; retryAfterS: number };

export interface Limiter {
  check(personKey: string): Promise<LimitResult>;
}

// ---------- Who is asking ----------

/** Expand an IPv6 address and keep its first 64 bits (4 groups). */
function ipv6Prefix64(ip: string): string | null {
  const [head, tail, ...rest] = ip.toLowerCase().split("::");
  if (rest.length) return null;
  const h = head ? head.split(":") : [];
  const t = tail !== undefined && tail !== "" ? tail.split(":") : [];
  // An embedded IPv4 at the end (e.g. ::ffff:1.2.3.4) takes two groups.
  const last = (tail !== undefined ? t : h).at(-1);
  const v4tail = last && isIPv4(last) ? 1 : 0;
  const missing = 8 - (h.length + t.length + v4tail);
  if (tail === undefined && missing !== 0) return null;
  const groups = [...h, ...Array(Math.max(0, missing)).fill("0"), ...t];
  return groups.slice(0, 4).map((g) => g.padStart(4, "0")).join(":");
}

/** The network address to limit, from Vercel's headers. "unknown" if missing (all such requests share one bucket). */
export function clientAddress(headers: Headers): string {
  const raw = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0] ?? "";
  const ip = raw.trim();
  if (isIPv4(ip)) return ip;
  if (isIPv6(ip)) {
    const mapped = ip.toLowerCase().match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped && isIPv4(mapped[1])) return mapped[1];
    const p = ipv6Prefix64(ip);
    if (p) return `${p}::/64`;
  }
  return "unknown";
}

/** HMAC of the address, so Redis never holds a real IP. Returns null if the secret is missing in production. */
export function personKey(address: string, secret = process.env.RATE_LIMIT_SECRET): string | null {
  if (!secret) {
    if (process.env.NODE_ENV === "production") return null;
    secret = "dev-only-not-secret";
  }
  return createHmac("sha256", secret).update(address).digest("hex").slice(0, 32);
}

// ---------- Limiters ----------

type Window = "1 h" | "1 d";

const unavailable: Limiter = { check: async () => ({ ok: false, reason: "unavailable", retryAfterS: 60 }) };

function upstashLimiter(redis: Redis, name: string, perPerson: number, dailyCap: number, per: Window): Limiter {
  const common = { redis, timeout: REDIS_TIMEOUT_MS, analytics: false, ephemeralCache: new Map<string, number>() };
  const person = new Ratelimit({ ...common, prefix: `hl:${name}:person`, limiter: Ratelimit.slidingWindow(perPerson, per) });
  const service = new Ratelimit({ ...common, prefix: `hl:${name}:service`, limiter: Ratelimit.fixedWindow(dailyCap, "1 d") });
  const secs = (reset: number) => Math.max(1, Math.ceil((reset - Date.now()) / 1000));

  return {
    async check(key) {
      try {
        const p = await person.limit(key);
        // On a timeout the library lets the request through. We don't: fail closed.
        if (p.reason === "timeout") return { ok: false, reason: "unavailable", retryAfterS: 60 };
        if (!p.success) return { ok: false, reason: "person", retryAfterS: secs(p.reset) };
        const s = await service.limit("all");
        if (s.reason === "timeout") return { ok: false, reason: "unavailable", retryAfterS: 60 };
        if (!s.success) return { ok: false, reason: "service", retryAfterS: secs(s.reset) };
        return { ok: true, remaining: p.remaining };
      } catch {
        return { ok: false, reason: "unavailable", retryAfterS: 60 };
      }
    },
  };
}

/** In-memory limiter for local development and tests only. Not shared between server instances. */
export function memoryLimiter(perPerson = PER_PERSON_PER_HOUR, dailyCap = DEFAULT_DAILY_CAP, now = () => Date.now(), per: Window = "1 h"): Limiter {
  const windowMs = per === "1 d" ? 86_400_000 : 3_600_000;
  const hits = new Map<string, number[]>();
  let day = { start: now(), count: 0 };
  return {
    async check(key) {
      const t = now();
      const recent = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
      if (recent.length >= perPerson) {
        hits.set(key, recent);
        return { ok: false, reason: "person", retryAfterS: Math.ceil((recent[0] + windowMs - t) / 1000) };
      }
      if (t - day.start >= 86_400_000) day = { start: t, count: 0 };
      recent.push(t);
      hits.set(key, recent);
      if (day.count >= dailyCap) return { ok: false, reason: "service", retryAfterS: Math.ceil((day.start + 86_400_000 - t) / 1000) };
      day.count++;
      return { ok: true, remaining: perPerson - recent.length };
    },
  };
}

/** Redis from the env vars, or null if they aren't set. */
export function redisFromEnv(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? new Redis({ url, token, retry: false, signal: () => AbortSignal.timeout(REDIS_TIMEOUT_MS) }) : null;
}

const shared = new Map<string, Limiter>();

/**
 * A named limiter: `perPerson` an hour, or a day, for each person (sliding window) and `dailyCap` for the whole service (fixed day).
 * Upstash in production (env vars set by the Vercel Upstash integration:
 * KV_REST_API_URL + KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN).
 * Memory locally if those aren't set. In production with no Redis, every request is refused (fails closed).
 * Each name has its own Redis keys (hl:<name>:person, hl:<name>:service), so Check and Spot the Scam
 * never use up each other's allowance.
 */
export function namedLimiter(name: string, perPerson: number, dailyCap: number, per: Window = "1 h"): Limiter {
  const key = `${name}:${perPerson}:${dailyCap}:${per}`;
  const have = shared.get(key);
  if (have) return have;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  let lim: Limiter;
  if (url && token) lim = upstashLimiter(new Redis({ url, token, retry: false }), name, perPerson, dailyCap, per);
  else if (process.env.NODE_ENV !== "production") lim = memoryLimiter(perPerson, dailyCap, undefined, per);
  else lim = unavailable;
  shared.set(key, lim);
  return lim;
}

/** A positive whole number from an env var, or the default. */
export function envCap(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return n > 0 ? Math.floor(n) : fallback;
}

/** The limiter the Check route uses: 20 an hour per person, CHECK_DAILY_CAP (default 500) a day overall. */
export function getLimiter(): Limiter {
  return namedLimiter("check", PER_PERSON_PER_HOUR, envCap("CHECK_DAILY_CAP", DEFAULT_DAILY_CAP));
}
