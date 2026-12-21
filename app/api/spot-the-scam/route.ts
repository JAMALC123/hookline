// /api/spot-the-scam: the Spot the Scam roleplay engine (plan steps 3.2 and 3.3).
// GET = drill list. POST = start, reply, press a button, leave. Logic and security notes: lib/spot/api.ts.
import { handleSpot, handleSpotList, SPOT_AI_DAILY_CAP, SPOT_AI_PER_PERSON_PER_HOUR, SPOT_PER_PERSON_PER_HOUR } from "@/lib/spot/api";
import { envCap, namedLimiter } from "@/lib/ratelimit";

// Node.js runtime for node:crypto and the Anthropic SDK. A reply gives up by itself at 25 s;
// this is the platform's hard stop, a little later, so the player sees our "send it again" message.
export const maxDuration = 30;

/**
 * Paid drills stay locked until accounts (Phase 4) and payments (Phase 8) exist.
 * For local testing only, SPOT_UNLOCK_PAID=1 opens them outside production.
 */
function canPlayPaid(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.SPOT_UNLOCK_PAID === "1";
}

export async function GET(): Promise<Response> {
  return handleSpotList(canPlayPaid());
}

export async function POST(request: Request): Promise<Response> {
  return handleSpot(request, {
    limiter: namedLimiter("spot", SPOT_PER_PERSON_PER_HOUR, 50_000),
    aiLimiter: namedLimiter("spot-ai", SPOT_AI_PER_PERSON_PER_HOUR, envCap("SPOT_DAILY_CAP", SPOT_AI_DAILY_CAP)),
    canPlayPaid,
  });
}
