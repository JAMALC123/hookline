// Who can open the paid Spot the Scam drills. One place, used by the API and the pages, so they can't disagree.
// The API is what enforces it; the pages only use this to show a lock.

import { currentPlan } from "../plan";

/**
 * Paid drills open for anyone with a plan, their own or their family's (lib/plan.ts).
 * For local testing only, SPOT_UNLOCK_PAID=1 opens them outside production.
 */
export async function canPlayPaid(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production" && process.env.SPOT_UNLOCK_PAID === "1") return true;
  return (await currentPlan()) !== null;
}
