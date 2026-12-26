// POST /api/feedback: "Was this right?" (plan step 4.6). Logic and security notes: lib/feedback-api.ts.
import { FEEDBACK_DAILY_CAP, FEEDBACK_PER_PERSON_PER_HOUR, handleFeedback } from "@/lib/feedback-api";
import { namedLimiter } from "@/lib/ratelimit";
import { saveFeedback } from "@/lib/store";

export const maxDuration = 15;

export async function POST(request: Request): Promise<Response> {
  return handleFeedback(request, {
    limiter: namedLimiter("feedback", FEEDBACK_PER_PERSON_PER_HOUR, FEEDBACK_DAILY_CAP),
    save: saveFeedback,
  });
}
