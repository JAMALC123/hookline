// Saving checks (plan step 2.9).
//
// Two tables, written by the server only (migration: supabase/migrations/20261221170000_checks_and_patterns.sql):
//   checks    the raw message and its verdict. pg_cron deletes every row older than 30 days, hourly.
//   patterns  anonymised signs only (see lib/patterns.ts). Kept. No link back to a check or a person.
//
// Security notes (for review):
// - Uses SUPABASE_SECRET_KEY (server only, never NEXT_PUBLIC_). In the database that key can only
//   INSERT into these two tables: it can't read, change or delete them (see the migration's grants).
// - Nobody else can touch the tables, except that the one admin can read `checks` (docs/admin.md).
// - Card numbers (13 to 19 digits that pass the Luhn check) are replaced before saving, in the message,
//   the sender and the verdict's quotes. We never want card data at rest (PCI DSS).
// - Saving never blocks or changes a verdict. It runs after the response (next/server after()), and a
//   failure is logged as an error code only. Supabase error messages can quote the row, so they are never logged.
// - No IP address, rate-limit key, user id or image is saved. Screenshots: only the text we read.
// - Without the env vars (local dev, Preview), nothing is saved and the log says so.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { CheckInput } from "./prompt";
import type { CheckResult } from "./check";
import { domainsToKeep } from "./patterns";
import type { Verdict } from "./verdict";

export const STORE_VERSION = 1;
export const MAX_STORED_TEXT = 10_000; // matches the column check in the migration
const MAX_STORED_SENDER = 200;

// ---------- Card numbers ----------

function luhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

// 13 to 19 digits, optionally split by single spaces or dashes. Bounded, so no slow regex on crafted input.
const CARD_RE = /(?<![\d])\d(?:[ -]?\d){12,18}(?![\d])/g;
export const CARD_MASK = "[card number removed]";

/** Replace anything that looks like a real card number. Other digits (phone numbers, amounts) are left alone. */
export function redactCards(text: string): string {
  return text.replace(CARD_RE, (m) => {
    const digits = m.replace(/[ -]/g, "");
    return digits.length >= 13 && digits.length <= 19 && luhn(digits) ? CARD_MASK : m;
  });
}

function redactVerdict(v: Verdict): Verdict {
  return {
    ...v,
    red_flags: v.red_flags.map((f) => ({ ...f, flag: redactCards(f.flag), evidence: redactCards(f.evidence) })),
    what_to_do: v.what_to_do.map(redactCards),
  };
}

const cap = (s: string, n: number) => {
  const chars = [...s];
  return chars.length > n ? chars.slice(0, n).join("") : s;
};

// ---------- Rows ----------

export type CheckRow = {
  id: string; // same id as the request's log line, so a log line can be matched to its row while it exists
  kind: "text" | "screenshot";
  channel: string | null;
  sender: string | null;
  message_text: string; // for screenshots, the text we read
  verdict: Verdict;
  verdict_level: Verdict["verdict"];
  scam_type: string;
  confidence: Verdict["confidence"];
  decided_by: CheckResult["trace"]["decidedBy"];
  prompt_version: string;
};

export type PatternRow = {
  day: string; // YYYY-MM-DD (UTC). Date only: a time would make it easier to match to a check.
  kind: "text" | "screenshot";
  channel: string | null;
  verdict_level: Verdict["verdict"];
  scam_type: string;
  confidence: Verdict["confidence"];
  signals: string[];
  domains: string[];
  prompt_version: string;
};

export type StoredCheck = { check: CheckRow; pattern: PatternRow };

export function buildRecords(id: string, kind: "text" | "screenshot", input: CheckInput, result: CheckResult, now = new Date()): StoredCheck {
  const v = result.verdict;
  const sender = input.sender ? cap(redactCards(input.sender), MAX_STORED_SENDER) : null;
  return {
    check: {
      id,
      kind,
      channel: input.channel ?? null,
      sender,
      message_text: cap(redactCards(input.text), MAX_STORED_TEXT),
      verdict: redactVerdict(v),
      verdict_level: v.verdict,
      scam_type: v.scam_type,
      confidence: v.confidence,
      decided_by: result.trace.decidedBy,
      prompt_version: result.trace.prompt,
    },
    pattern: {
      day: now.toISOString().slice(0, 10),
      kind,
      channel: input.channel ?? null,
      verdict_level: v.verdict,
      scam_type: v.scam_type,
      confidence: v.confidence,
      signals: result.signals.codes,
      domains: domainsToKeep(v.verdict, result.signals),
      prompt_version: result.trace.prompt,
    },
  };
}

// ---------- Saving ----------

export type SaveOutcome = { ok: true } | { ok: false; skipped: "not_configured" } | { ok: false; table: "checks" | "patterns"; errorCode: string };

let client: SupabaseClient | null = null;

function getClient(): SupabaseClient | null {
  // The URL is public anyway; the secret key must never be NEXT_PUBLIC_.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return (client ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }));
}

/** False in previews and local dev, which don't have the secret key. */
export const canSave = (): boolean => getClient() !== null;

/** Insert both rows. Never throws. Returns error codes only (Postgres codes like "42501"), never messages. */
export async function saveCheck(rec: StoredCheck, sb: SupabaseClient | null = getClient()): Promise<SaveOutcome> {
  if (!sb) return { ok: false, skipped: "not_configured" };
  try {
    // insert() without select() asks for no data back, so the key only needs INSERT rights.
    const [c, p] = await Promise.all([sb.from("checks").insert(rec.check), sb.from("patterns").insert(rec.pattern)]);
    if (c.error) return { ok: false, table: "checks", errorCode: String(c.error.code || "unknown") };
    if (p.error) return { ok: false, table: "patterns", errorCode: String(p.error.code || "unknown") };
    return { ok: true };
  } catch (e) {
    return { ok: false, table: "checks", errorCode: e instanceof Error ? e.constructor.name : "unknown" };
  }
}

/** Add an answer from under a verdict (step 4.6). Gives back null, or an error code: never the database's message. */
export async function saveFeedback(checkId: string, question: "right" | "keep", yes: boolean, sb: SupabaseClient | null = getClient()): Promise<string | null> {
  if (!sb) return "not_configured";
  const { error } =
    question === "right"
      ? await sb.from("check_feedback").insert({ check_id: checkId, was_right: yes })
      : await sb.from("check_permission").insert({ check_id: checkId, may_keep: yes });
  return error ? String(error.code || "unknown") : null;
}
