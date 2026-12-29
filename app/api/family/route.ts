// POST /api/family: everything the family hub changes (plan step 4.7). Logic and security notes: lib/family-api.ts.
import { FAMILY_PER_ADDRESS_PER_HOUR, handleFamily } from "@/lib/family-api";
import { familyRpc } from "@/lib/family-db";
import { namedLimiter } from "@/lib/ratelimit";
import { currentUser } from "@/lib/session";

export const maxDuration = 15;

export async function POST(request: Request): Promise<Response> {
  return handleFamily(request, { limiter: namedLimiter("family", FAMILY_PER_ADDRESS_PER_HOUR, 20_000), user: currentUser, rpc: familyRpc });
}
