// POST /api/sign-out: end the session on this device (plan step 4.1). Logic: lib/auth-api.ts.
import { CONFIRM_PER_ADDRESS_PER_HOUR, handleSignOut } from "@/lib/auth-api";
import { namedLimiter } from "@/lib/ratelimit";
import { clearSession, sessionClient } from "@/lib/session";

export const maxDuration = 15;

export async function POST(request: Request): Promise<Response> {
  return handleSignOut(request, {
    limiter: namedLimiter("sign-out", CONFIRM_PER_ADDRESS_PER_HOUR, 5_000),
    endSession: async () => {
      const sb = await sessionClient();
      await sb?.auth.signOut({ scope: "local" }); // this device only
    },
    clearCookies: clearSession,
  });
}
