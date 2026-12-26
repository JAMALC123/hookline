// POST /api/sign-in/confirm: use a sign-in link and set the session cookies (plan step 4.1).
// Called by the button on /auth/confirm, never by opening the link. Logic: lib/auth-api.ts.
import { CONFIRM_PER_ADDRESS_PER_HOUR, handleConfirm } from "@/lib/auth-api";
import { namedLimiter } from "@/lib/ratelimit";
import { sessionClient } from "@/lib/session";

export const maxDuration = 15;

export async function POST(request: Request): Promise<Response> {
  const sb = await sessionClient();
  return handleConfirm(request, {
    limiter: namedLimiter("sign-in-confirm", CONFIRM_PER_ADDRESS_PER_HOUR, 5_000),
    confirm:
      sb &&
      (async (proof) => {
        const { error } =
          "tokenHash" in proof
            ? await sb.auth.verifyOtp({ token_hash: proof.tokenHash, type: "email" })
            : await sb.auth.exchangeCodeForSession(proof.code);
        return error;
      }),
  });
}
