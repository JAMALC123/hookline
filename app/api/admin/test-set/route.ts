// POST /api/admin/test-set: keep or remove a cleaned test-set copy (plan step 4.5). Logic and security notes: lib/admin-api.ts.
import { isAdmin, mayKeepCheck } from "@/lib/admin";
import { ADMIN_PER_ADDRESS_PER_HOUR, handleTestSet } from "@/lib/admin-api";
import { namedLimiter } from "@/lib/ratelimit";
import { currentUser, sessionClient } from "@/lib/session";

export const maxDuration = 15;

export async function POST(request: Request): Promise<Response> {
  const sb = await sessionClient();
  const code = (error: { code?: string } | null) => (error ? String(error.code || "unknown") : null);
  return handleTestSet(request, {
    limiter: namedLimiter("admin", ADMIN_PER_ADDRESS_PER_HOUR, 5_000),
    isAdmin: async () => !!(await currentUser()) && (await isAdmin(sb)),
    mayKeep: async (id) => !!sb && (await mayKeepCheck(sb, id)),
    add: async (row) => (sb ? code((await sb.from("test_candidates").insert(row)).error) : "not_configured"),
    remove: async (id) => (sb ? code((await sb.from("test_candidates").delete().eq("id", id)).error) : "not_configured"),
  });
}
