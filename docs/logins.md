# Logins by email link (step 4.1)

Type your email, get a link, press a button. No password. The first check and the two free drills work without an account (docs/check-api.md, "Free checks a month").

Files: `lib/auth-api.ts` (the logic), `lib/supabase-auth.ts` and `lib/session.ts` (the session), `proxy.ts` (keeps people signed in), `app/account`, `app/auth/confirm`, `app/api/sign-in`, `app/api/sign-out`. Emails: `supabase/templates/`. Tests: `npm run check:auth` (offline).

Logins need no table of their own: people live in Supabase's `auth.users`.

## How it works

1. `/account` posts the email to `/api/sign-in`. Supabase makes a one-time token and emails it.
2. The link opens `/auth/confirm`. Opening it does nothing.
3. The "Sign in" button posts the token to `/api/sign-in/confirm`. Supabase swaps it for a session, kept in cookies.
4. `proxy.ts` swaps the one-hour token for a new one when needed, on the pages in its list.

In later steps, `const user = await currentUser()` (from `lib/session.ts`) gives `{ id, email }` or null, in pages and API routes. Add each new signed-in page to `matcher` in `proxy.ts`. New tables should point at `auth.users(id)`, with RLS policies on `auth.uid()`.

## Security decisions

1. **A button, not an automatic sign-in.** Some email apps open every link to scan it. That would use up a one-time link before the person taps it.
2. **The browser can't read the session.** Cookies are HttpOnly, SameSite=Lax, and Secure in production. The browser never talks to Supabase; our server does.
3. **The secret key isn't used.** Logins use the publishable key, so the database treats each request as that person and RLS applies.
4. **The token's signature is checked every time** (`getClaims`). `getSession` doesn't check, so never use it to decide who someone is. A token lives up to an hour, so a user deleted in the dashboard can look signed in until it runs out.
5. **Same answer for known and unknown emails**, so nobody can look people up.
6. **Limits, all failing closed:** 10 sign-in links a day per network address (`SIGN_IN_PER_CONNECTION_PER_DAY`; stops one connection making lots of accounts), 5 emails an hour per inbox, counting `jane+1@` and Gmail dots as the same inbox (stops us being used to flood someone), 90 emails a day in total (`SIGN_IN_DAILY_CAP`), 30 link uses an hour per address.
7. **Logs hold outcomes only.** No email, token or IP. The token is in the link's address, so it can appear in Vercel's own request log. It works once and for an hour.

8. **Throwaway email services are refused** (`lib/same-inbox.ts`), so nobody collects free checks by the hundred. The list is a pinned package: update it now and then, then run `npm run check:free-limit`.

Known limits:

- **People sharing one connection share the 10 a day**: a care home, an office, or strangers on one mobile network. It counts every sign-in link, not only new people, because Supabase doesn't tell us which emails are new. People stay signed in, so links are rare after the first. Raise it if real people hit it (look for `limit_person` in the logs), above all once the captcha is in.
- Someone could send their own sign-in link to a victim, who would then be using the attacker's account. The account page shows which email is signed in.
- Someone with 9 or more network addresses could use up the 90 emails a day and block new sign-ins. A captcha (Supabase supports Cloudflare Turnstile) belongs on the pre-launch list.
- Supabase also limits by IP address, and it sees our server's address, not the person's. Its "IP address forwarding" setting fixes that and needs the secret key. Look at this before launch.
- There is no "Delete my account" button yet. Until then: Supabase, Authentication → Users → delete. Needed before launch.
- Some phone email apps open links in their own small browser. The person is then signed in there, not in Safari or Chrome. If testers trip over it, add a code to type.

## Which email gets sent

| | Supabase's built-in email | Our own email service (SMTP) |
| --- | --- | --- |
| Who can get it | Only members of our Supabase team | Anyone |
| How many | 2 an hour | 30 an hour to start; can be raised |
| Our own wording | No, on a free project created after 3 June 2026 | Yes |
| Email app scans the link first | Uses the link up | Fine |
| Link opened in a different browser | Refused, with a clear message | Works |

The code handles both, so testing can start on the built-in email. Real people need the second column, and that needs a domain. Checked 26 Dec 2026: [SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [limits](https://supabase.com/docs/guides/auth/rate-limits), [templates](https://supabase.com/docs/guides/auth/auth-email-templates), [free-plan change](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier).

## Dashboard steps

### Now, to test it yourself (5 minutes)

1. Supabase, `hookline` project: **Authentication → URL Configuration**.
   - **Site URL**: `https://hookline-gamma-two.vercel.app` (no slash at the end). Save.
   - **Redirect URLs → Add URL**: `https://hookline-gamma-two.vercel.app/auth/confirm`. For testing in a Codespace or locally, also add `http://localhost:3000/auth/confirm` or the Codespace's own `https://….app.github.dev/auth/confirm`.
2. Same area, **Sign In / Providers**: **Email** is on, **Confirm email** is on, and new sign-ups are allowed.
3. Vercel: **Settings → Environment Variables** should already have `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for Production. Nothing to add.

Then, on the live site after merging: open `/account` and use **the email address you log in to Supabase with**. Open the link in the same browser. You get 2 emails an hour. The email will have Supabase's name and wording on it.

### Before anyone else can log in

1. Buy the domain (plan step 7.2, after the name check in 7.1).
2. Make a [Resend](https://resend.com/pricing) account (free: 100 emails a day, 3,000 a month). Add the domain, and add the DNS records it shows (SPF, DKIM). Leave click and open tracking **off**: it rewrites links and breaks them.
3. Resend: make an API key that can only send, for that one domain. It goes into Supabase only, not our code or Vercel.
4. Supabase, **Authentication → Email (under Notifications) → SMTP Settings**: turn on custom SMTP. Host `smtp.resend.com`, port `465`, username `resend`, password = the API key, sender `login@` our domain, name `Hookline`.
5. **Authentication → Email → Templates**. Paste each file into the "Source" view and set its subject:

   | Template | File | Subject |
   | --- | --- | --- |
   | Confirm sign up (a new person's first email) | `supabase/templates/sign-up.html` | `Finish creating your Hookline account` |
   | Magic link or OTP (every email after that) | `supabase/templates/sign-in.html` | `Your Hookline sign-in link` |
6. When the site moves to the domain, change the Site URL and Redirect URL to match.
7. Test it with an email address that isn't in our Supabase team. Then Vercel → Settings → Environment Variables: `SIGN_UPS_OPEN` = `1`, and redeploy. That switches the free checks to the launch numbers (docs/check-api.md).
