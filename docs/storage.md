# Storing checks (step 2.9)

Files: `supabase/migrations/20261221170000_checks_and_patterns.sql`, `lib/store.ts`, `lib/patterns.ts`. Tests: `npm run check:store` (offline) and the saving tests in `npm run check:route`.

## What is kept, and for how long

| Table | What | How long | Who can read it |
| --- | --- | --- | --- |
| `checks` | The message (for screenshots, the text we read), sender, channel, the verdict shown | 30 days, then deleted by `pg_cron` every hour | Only you, in the Supabase dashboard or on `/admin` |
| `patterns` | Date, kind, channel, verdict, scam type, confidence, signal codes, link and email domains | Kept | Only you, in the Supabase dashboard |

Never kept anywhere: the screenshot image, IP address, rate-limit key, user id, AI red-flag labels in `patterns`, phone numbers, amounts or full links in `patterns`.

## Security decisions, in plain English

1. **Only the server writes, and it can only add rows.** The secret key gets `INSERT` on these two tables and nothing else. If it leaks, someone can add junk rows, but can't read anyone's messages from these tables. Reading is done by you, in the dashboard or signed in on `/admin` (docs/admin.md).
2. **The browser keys get nothing.** RLS is on with no policies, and `anon` and `authenticated` have no grants. (Step 4.5 adds one read policy on `checks`, for the admin only.) Two locks, so one mistake later doesn't open the table.
3. **Deletion is in the database, not in our app.** A `pg_cron` job deletes `checks` rows older than 30 days every hour. It runs even if the app is down or a deploy breaks. Nothing is ever older than 30 days and 1 hour.
4. **Patterns can't be traced back.** No check id, no user id, date but not time, random ids. Signals are fixed codes made by code (`shortener`, `new_domain`, `phone_premium_rate`), never words from the message or from the AI. AI flag labels are left out because they can repeat a name or an amount. Domains are the registered part only (`evil.shop`, never the path, which can hold someone's id), and only for scam or suspicious verdicts, because a genuine message might link to a small personal website.
5. **No card numbers at rest.** Anything that looks like a real card number (13 to 19 digits passing the Luhn check) is replaced with `[card number removed]` before saving, in the message, sender and quotes. The person still sees their verdict unchanged.
6. **Saving never gets in the way of the verdict.** It runs after the answer is sent (`after()` in Next.js). If Supabase is down, the person still gets their verdict, and the log says `"evt":"store","ok":false` with a Postgres error code only.
7. **Nothing raw in logs.** Supabase error messages can quote the row ("Failing row contains ..."), so we log the error code only. Our code caps every field below the database limits, so those errors shouldn't happen anyway.
8. **A payer never sees a family member's checks.** Checks have no user id today. When accounts arrive (Phase 4), the only other read policy allowed on `checks` is `user_id = auth.uid()`. Never one that goes through family membership. The table comment says so too.
9. **The Check page tells people.** One line under the heading says we keep the message for up to 30 days and may read it, and asks them not to paste passwords or card numbers.

Still true outside our database, for the privacy policy (Phase 7): the message is also sent to Anthropic for the check, and Supabase keeps backups for a while (how long depends on the plan: check before writing the policy). Deleted rows disappear from backups once those expire.

## Steps in the Supabase dashboard (about 10 minutes)

1. Open the `hookline` project. Go to **Integrations**, find **Cron**, and click **Enable** (this turns on `pg_cron`).
2. Go to **SQL Editor**, click **New query**, paste the whole of `supabase/migrations/20261221170000_checks_and_patterns.sql`, and click **Run**. Expect "Success" and two result rows from `cron.schedule`. It can be run again, but it takes back the right that `/admin` uses to read checks, so run the 4.5 file (`supabase/migrations/20261227090000_feedback_and_admin.sql`) straight after it.
3. Check the locks. In a new query, run:
   ```sql
   select relname, relrowsecurity from pg_class where relname in ('checks', 'patterns');
   select grantee, table_name, privilege_type from information_schema.role_table_grants
   where table_name in ('checks', 'patterns') order by 1, 2;
   select jobname, schedule, command from cron.job;
   ```
   You want: `relrowsecurity` true for both; `service_role` has INSERT only, `anon` and `authenticated` don't appear at all, except that after step 4.5 `authenticated` has SELECT on `checks`, which row-level security limits to the admin (`postgres` and Supabase's own admin roles may also be listed: that's normal); two jobs, `delete-old-checks` and `trim-cron-history`.
4. Test the deletion. Run:
   ```sql
   insert into public.checks (id, created_at, kind, message_text, verdict, verdict_level, scam_type, confidence, decided_by, prompt_version)
   values (gen_random_uuid(), now() - interval '31 days', 'text', 'deletion test', '{}', 'scam', 'other', 'low', 'code', 'test');
   ```
   Wait until 17 minutes past the hour, then run `select count(*) from public.checks where message_text = 'deletion test';`. You want 0. Run `select status, return_message, start_time from cron.job_run_details order by start_time desc limit 3;` to see it ran.
5. After the PR is deployed, do one check on the live site, then look in **Table Editor**: one row in `checks`, one in `patterns`. In Vercel **Logs**, the request should show a line with `"evt":"store","ok":true`.

## Environment variables

No new ones. Production already has `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY`. Without them nothing is saved, and "Was this right?" isn't shown.

### Preview deployments (Vercel, carry-over)

Preview deployments (every branch and PR) only get env vars ticked for Preview. Without them the Check fails there. In Vercel: **Project → Settings → Environment Variables**, and for each of these, tick **Preview** as well as Production:

- `ANTHROPIC_API_KEY`, `WEB_RISK_API_KEY`, `RATE_LIMIT_SECRET`, `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `NEXT_PUBLIC_SUPABASE_URL`

Leave `SUPABASE_SECRET_KEY` **Production only**. That way test checks from a branch never land in the real database (they just skip saving). If we ever want saving in Preview, make a second Supabase project for it rather than share the production key. Redeploy the preview after adding them.

Preview checks share production's rate limits and daily cap, because they use the same Redis. That's fine at this size.
