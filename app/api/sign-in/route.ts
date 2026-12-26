// POST /api/sign-in: email someone a one-time sign-in link (plan step 4.1).
// Logic and security notes: lib/auth-api.ts.
import { handleSignIn, SIGN_IN_DAILY_CAP, SIGN_IN_PER_ADDRESS_PER_HOUR, SIGN_IN_PER_EMAIL_PER_HOUR } from "@/lib/auth-api";
import { envCap, namedLimiter } from "@/lib/ratelimit";
import { sessionClient } from "@/lib/session";

export const maxDuration = 15;

export async function POST(request: Request): Promise<Response> {
  const sb = await sessionClient();
  return handleSignIn(request, {
    addressLimiter: namedLimiter("sign-in", SIGN_IN_PER_ADDRESS_PER_HOUR, 2_000),
    emailLimiter: namedLimiter("sign-in-email", SIGN_IN_PER_EMAIL_PER_HOUR, envCap("SIGN_IN_DAILY_CAP", SIGN_IN_DAILY_CAP)),
    send: sb && (async (email, emailRedirectTo) => (await sb.auth.signInWithOtp({ email, options: { emailRedirectTo } })).error),
  });
}
