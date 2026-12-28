// Asks the database about the family hub, as the signed-in person (plan step 4.7). Server only. No secret key here.
import { sessionClient } from "./session";
import type { Family } from "./family";
import type { Rpc } from "./family-api";

/** Error code only: Supabase's messages can quote a row. */
export const familyRpc: Rpc = async (fn, args) => {
  const sb = await sessionClient();
  const { data, error } = sb ? await sb.rpc(fn, args) : { data: null, error: { code: "not_configured" } };
  if (error) {
    const e = new Error("database error");
    e.name = `db_${error.code || "unknown"}`;
    throw e;
  }
  return data;
};

/** The signed-in person's own family, or null. */
export const myFamily = async (): Promise<Family | null> => (await familyRpc("my_family")) as Family | null;
