// Who can read the whole Scam Radar: anyone with a plan, their own or their family's (lib/plan.ts).
// Everyone else gets the first story in full. The page leaves the rest out on the server, so it never reaches their browser.
import { currentPlan } from "../plan";

export async function canReadAll(): Promise<boolean> {
  // A preview is where Jamal reads a draft before it goes out. Nothing in it is private, and its address isn't public.
  if (process.env.VERCEL_ENV === "preview") return true;
  // Local testing only.
  if (process.env.NODE_ENV !== "production" && process.env.RADAR_UNLOCK === "1") return true;
  return (await currentPlan()) !== null;
}
