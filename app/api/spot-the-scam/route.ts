// /api/spot-the-scam: the Spot the Scam roleplay engine (plan steps 3.2 and 3.3).
// GET = drill list. POST = start, reply, press a button, leave. Logic and security notes: lib/spot/api.ts.
import { handleSpot, handleSpotList, SPOT_AI_DAILY_CAP, SPOT_AI_PER_PERSON_PER_HOUR, SPOT_PER_PERSON_PER_HOUR } from "@/lib/spot/api";
import { canPlayPaid } from "@/lib/spot/access";
import { envCap, namedLimiter } from "@/lib/ratelimit";

// Node.js runtime for node:crypto and the Anthropic SDK. A reply gives up by itself at 25 s;
// this is the platform's hard stop, a little later, so the player sees our "send it again" message.
export const maxDuration = 30;

export async function GET(): Promise<Response> {
  return handleSpotList(await canPlayPaid());
}

export async function POST(request: Request): Promise<Response> {
  return handleSpot(request, {
    limiter: namedLimiter("spot", SPOT_PER_PERSON_PER_HOUR, 50_000),
    aiLimiter: namedLimiter("spot-ai", SPOT_AI_PER_PERSON_PER_HOUR, envCap("SPOT_DAILY_CAP", SPOT_AI_DAILY_CAP)),
    canPlayPaid,
  });
}
