// Keeps people signed in (plan step 4.1). Runs before the pages in `matcher` and nowhere else.
//
// A login token lasts an hour. Pages can't save cookies while they render, so this swaps an old token for
// a new one first and saves it. It doesn't decide who may see what: each page and API route checks that itself.
import { NextResponse, type NextRequest } from "next/server";
import { authClient, userFrom } from "./lib/supabase-auth";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  await userFrom(
    authClient({
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        // On the request, so the page sees the new token now. On the response, so the browser keeps it.
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        // "Don't cache": a cached copy could hand this person's session to someone else.
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    }),
  );
  return response;
}

// Add every new page that shows something to signed-in people.
export const config = { matcher: ["/", "/account", "/admin", "/family/:path*", "/radar/:path*", "/spot-the-scam/:path*"] };
