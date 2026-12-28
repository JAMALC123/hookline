// What the admin page reads (plan step 4.5). Every query runs as the signed-in person, so the database's own
// rules (supabase/migrations/20261227090000_feedback_and_admin.sql) decide what comes back. No secret key here.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TestRow } from "./clean-message";
import type { Verdict } from "./verdict";

export const PAGE_SIZE = 25;
const MAX_WRONG = 100;
const MAX_TEST_ROWS = 200;

export type AdminCheck = {
  id: string;
  created_at: string;
  kind: "text" | "screenshot";
  channel: string | null;
  sender: string | null;
  message_text: string;
  verdict: Verdict;
  decided_by: string;
  check_feedback: { was_right: boolean }[];
  check_permission: { may_keep: boolean }[];
};

const COLUMNS = "id, created_at, kind, channel, sender, message_text, verdict, decided_by, check_permission(may_keep)";

/** Error code only: Supabase's messages can quote a row. */
function must<T>({ data, error }: { data: T | null; error: { code?: string } | null }): T {
  if (error || data === null) {
    const e = new Error("database error");
    e.name = `db_${error?.code || "unknown"}`;
    throw e;
  }
  return data;
}

/** Is the signed-in person the admin? The `admins` table only ever shows someone their own row. */
export async function isAdmin(sb: SupabaseClient | null): Promise<boolean> {
  if (!sb) return false;
  const { data, error } = await sb.from("admins").select("user_id").limit(1);
  return !error && data.length === 1;
}

/** Did the person let us keep a cleaned copy? Only a yes, with no "no" after it, counts. */
export function mayKeep(answers: { may_keep: boolean }[]): boolean {
  return answers.length > 0 && answers.every((a) => a.may_keep);
}

/** The same, asked of the database just before a copy is saved. */
export async function mayKeepCheck(sb: SupabaseClient, checkId: string): Promise<boolean> {
  return mayKeep(must(await sb.from("check_permission").select("may_keep").eq("check_id", checkId)));
}

/** The time to page from, or null if the address holds anything else. */
export function pageStart(value: unknown): string | null {
  return typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,6})?(Z|[+-]\d\d:\d\d)$/.test(value) ? value : null;
}

/** The newest checks before a time, and where the next page starts. */
export async function latestChecks(sb: SupabaseClient, before: string | null): Promise<{ checks: AdminCheck[]; next: string | null }> {
  let query = sb.from("checks").select(`${COLUMNS}, check_feedback(was_right)`).order("created_at", { ascending: false }).limit(PAGE_SIZE + 1);
  if (before) query = query.lt("created_at", before);
  const rows = must(await query) as unknown as AdminCheck[];
  const checks = rows.slice(0, PAGE_SIZE);
  return { checks, next: rows.length > PAGE_SIZE ? checks[PAGE_SIZE - 1].created_at : null };
}

/** Checks someone said "No" to. */
export async function wrongChecks(sb: SupabaseClient): Promise<AdminCheck[]> {
  return must(
    await sb.from("checks").select(`${COLUMNS}, check_feedback!inner(was_right)`).eq("check_feedback.was_right", false).order("created_at", { ascending: false }).limit(MAX_WRONG),
  ) as unknown as AdminCheck[];
}

export async function testRows(sb: SupabaseClient): Promise<TestRow[]> {
  return must(await sb.from("test_candidates").select("id, text, label, scam_type").order("day").limit(MAX_TEST_ROWS)) as TestRow[];
}
