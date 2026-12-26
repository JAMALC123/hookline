// The login client and the current user, for pages and API routes (plan step 4.1).
// Later steps (free limit, family hub) start here: const user = await currentUser().
import { cookies } from "next/headers";
import { io } from "next/cache";
import { authClient, userFrom, type User } from "./supabase-auth";

export async function sessionClient() {
  const jar = await cookies();
  return authClient({
    getAll: () => jar.getAll(),
    setAll: (list) => {
      try {
        for (const { name, value, options } of list) jar.set(name, value, options);
      } catch {
        // Pages can't set cookies while they render. proxy.ts has already refreshed the session for them.
      }
    },
  });
}

/** Who is signed in, or null. Pages that call this must be listed in proxy.ts, so their session is kept fresh. */
export async function currentUser(): Promise<User | null> {
  await io(); // tells Next this is worked out per request: checking a token compares it with the clock
  return userFrom(await sessionClient());
}

/** Remove every login cookie from this browser, whatever state it is in. */
export async function clearSession(): Promise<void> {
  const jar = await cookies();
  for (const { name } of jar.getAll()) if (name.startsWith("sb-")) jar.delete(name);
}
