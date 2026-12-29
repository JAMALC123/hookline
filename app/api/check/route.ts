// POST /api/check: the free Check (plan step 2.6).
// Send JSON { text, channel?, sender? } or multipart/form-data with one "image" field.
// All the logic and the security notes are in lib/check-api.ts and lib/ratelimit.ts.
import { handleCheck } from "@/lib/check-api";
import { checkMessage } from "@/lib/check";
import { checkScreenshot } from "@/lib/screenshot";
import { getLimiter } from "@/lib/ratelimit";
import { freeAllowance } from "@/lib/free-limit";
import { currentPlan } from "@/lib/plan";
import { currentUser } from "@/lib/session";
import { canSave, saveCheck } from "@/lib/store";
import { after } from "next/server";

// Node.js runtime (default) for node:crypto and the Anthropic SDK.
// The check gives up at 10 s by itself; this is the platform's hard stop, a little later,
// so the person sees our "try again" message rather than a platform error page.
export const maxDuration = 15;

export async function POST(request: Request): Promise<Response> {
  return handleCheck(request, {
    limiter: getLimiter(),
    // Step 4.2: free checks a month. People with a plan, their own or their family's, have no monthly limit.
    allowance: async (req) => ((await currentPlan()) ? undefined : freeAllowance(currentUser)(req)),
    checkText: (input, opts) => checkMessage(input, opts),
    checkImage: (image, opts) => checkScreenshot(image, opts),
    // Step 2.9: save after the response is sent, so the person never waits for the database.
    // The log line holds the outcome and an error code only, never the row.
    // Left out in previews: nothing is saved there, so the page doesn't ask "Was this right?".
    ...(canSave() && {
      save: (rec) =>
        after(async () => {
          const res = await saveCheck(rec);
          console.info(JSON.stringify({ evt: "store", id: rec.check.id, ...res }));
        }),
    }),
  });
}
