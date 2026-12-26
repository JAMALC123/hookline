// One small helper for the login screens: send JSON to our own API, get back an error sentence or null.
import type { AuthApiResponse } from "@/lib/auth-api";

const OFFLINE = "We couldn't reach Hookline. Check your internet connection and try again.";
const BROKEN = "Something went wrong on our side. Please try again.";

export async function post(path: string, body: unknown = {}): Promise<{ error: string; code: string } | null> {
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  } catch {
    return { error: OFFLINE, code: "offline" };
  }
  const data = (await res.json().catch(() => null)) as AuthApiResponse | null;
  if (data?.ok) return null;
  return data ? { error: data.message, code: data.error } : { error: BROKEN, code: "error" };
}
