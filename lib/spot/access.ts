// Who can open the paid Spot the Scam drills. One place, used by the API and the pages, so they can't disagree.
// The API is what enforces it; the pages only use this to show a lock.

/**
 * Paid drills stay locked until accounts (Phase 4) and payments (Phase 8) exist.
 * For local testing only, SPOT_UNLOCK_PAID=1 opens them outside production.
 */
export function canPlayPaid(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.SPOT_UNLOCK_PAID === "1";
}
