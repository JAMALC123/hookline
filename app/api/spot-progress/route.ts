// POST /api/spot-progress: keep a signed-in player's streak in their account. Logic: lib/spot/progress-api.ts.
import { namedLimiter } from "@/lib/ratelimit";
import { currentUser, sessionClient } from "@/lib/session";
import { asProgress } from "@/lib/spot/progress";
import { handleProgress, PROGRESS_PER_ADDRESS_PER_HOUR } from "@/lib/spot/progress-api";

export const maxDuration = 15;

/** Supabase's messages can quote the row, so only its error code goes any further. */
function dbError(code: string): Error {
  const e = new Error("database error");
  e.name = `db_${code || "unknown"}`;
  return e;
}

export async function POST(request: Request): Promise<Response> {
  return handleProgress(request, {
    limiter: namedLimiter("spot-progress", PROGRESS_PER_ADDRESS_PER_HOUR, 50_000),
    user: currentUser,
    load: async (userId) => {
      const sb = await sessionClient();
      if (!sb) return null;
      const { data, error } = await sb.from("spot_progress").select("last:last_day, days, best, beaten").eq("user_id", userId).maybeSingle();
      if (error) throw dbError(error.code);
      return asProgress(data);
    },
    save: async (userId, p) => {
      const sb = await sessionClient();
      const res = await sb?.from("spot_progress").upsert({ user_id: userId, last_day: p.last, days: p.days, best: p.best, beaten: p.beaten });
      if (res?.error) throw dbError(res.error.code);
    },
  });
}
