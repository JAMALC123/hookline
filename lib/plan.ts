// Which paid plan covers the signed-in person: their own, or their family's (plan step 4.7). Server only.
//
// The database decides (my_plan() in supabase/migrations/20261228150000_family_hub.sql), asked as that person.
// Nothing here trusts the browser. If the question can't be answered, the answer is "no plan": the free limits apply.
// Today only the dashboard can give someone a plan. In Phase 8, payments will.
import { cookies } from "next/headers";
import { currentUser, sessionClient } from "./session";

export type Plan = "personal" | "family";

/** Pages that call this must be listed in proxy.ts, so their session is kept fresh. */
export async function currentPlan(): Promise<Plan | null> {
  // Most visitors aren't signed in: answer them without asking Supabase anything.
  if (!(await cookies()).getAll().some((c) => c.name.startsWith("sb-"))) return null;
  if (!(await currentUser())) return null;
  try {
    const { data, error } = (await (await sessionClient())?.rpc("my_plan")) ?? {};
    if (error) console.info(JSON.stringify({ evt: "plan", why: `db_${error.code || "unknown"}` }));
    return data === "personal" || data === "family" ? data : null;
  } catch (e) {
    console.info(JSON.stringify({ evt: "plan", why: e instanceof Error ? e.name : typeof e }));
    return null;
  }
}
