// Who can read the whole Scam Radar: anyone with a plan, their own or their family's (lib/plan.ts).
// Everyone else gets the first story in full. The page leaves the rest out on the server, so it never reaches their browser.
import { currentPlan } from "../plan";

/** A preview, where Jamal reads a draft before it goes out, or a developer's own machine. Never the live site. */
export const isDraft = () => process.env.VERCEL_ENV === "preview" || (process.env.NODE_ENV !== "production" && process.env.RADAR_UNLOCK === "1");

export async function canReadAll(): Promise<boolean> {
  if (isDraft()) return true;
  return (await currentPlan()) !== null;
}
