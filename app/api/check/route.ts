// POST /api/check: the free Check (plan step 2.6).
// Send JSON { text, channel?, sender? } or multipart/form-data with one "image" field.
// All the logic and the security notes are in lib/check-api.ts and lib/ratelimit.ts.
import { handleCheck } from "@/lib/check-api";
import { checkMessage } from "@/lib/check";
import { checkScreenshot } from "@/lib/screenshot";
import { getLimiter } from "@/lib/ratelimit";

// Node.js runtime (default) for node:crypto and the Anthropic SDK.
// The check gives up at 10 s by itself; this is the platform's hard stop, a little later,
// so the person sees our "try again" message rather than a platform error page.
export const maxDuration = 15;

export async function POST(request: Request): Promise<Response> {
  return handleCheck(request, {
    limiter: getLimiter(),
    checkText: (input, opts) => checkMessage(input, opts),
    checkImage: (image, opts) => checkScreenshot(image, opts),
  });
}
