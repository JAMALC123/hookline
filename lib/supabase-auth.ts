// The Supabase client for logins (plan step 4.1). Server only: the browser never talks to Supabase.
//
// Security notes (for review):
// - Uses the publishable key, never SUPABASE_SECRET_KEY. A request made with this client has only the
//   signed-in person's own rights, so RLS policies like "user_id = auth.uid()" apply to it.
// - Session cookies are HttpOnly. @supabase/ssr leaves that off by default because its browser client reads
//   them; we have no browser client, so a script injected into a page can't steal a session.
// - SameSite=Lax: other sites can't make the browser send the session with a POST.
// - A new client for every request. Sharing one between requests could hand one person's session to another.
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const AUTH_TIMEOUT_MS = 10_000; // sending an email can take a few seconds

export type User = { id: string; email: string };

/** Null if the env vars are missing (a preview build, or a fresh checkout). */
export function authClient(cookies: CookieMethodsServer): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createServerClient(url, key, {
    cookies,
    cookieOptions: { path: "/", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(AUTH_TIMEOUT_MS) }) },
  });
}

/**
 * Who is signed in, or null. getClaims() checks the token's signature every time, so an edited cookie gets nowhere.
 * (getSession() doesn't check, so never use it to decide who someone is.)
 * A token lasts up to an hour, so someone deleted in the dashboard can still look signed in for that long.
 */
export async function userFrom(sb: SupabaseClient | null): Promise<User | null> {
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getClaims();
    const { sub, email } = data?.claims ?? {};
    return typeof sub === "string" && typeof email === "string" ? { id: sub, email } : null;
  } catch {
    return null; // a broken cookie counts as signed out
  }
}
