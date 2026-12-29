# "Was this right?" and the admin page (steps 4.6 and 4.5)

Every verdict asks "Was this right?" with a thumbs up and down. Then it asks if we may keep a cleaned copy. Every "No, this was wrong" goes to the top of `/admin`, which only you can open.

Files: `app/was-this-right.tsx`, `lib/feedback-api.ts`, `app/admin/`, `lib/admin.ts`, `lib/admin-api.ts`, `lib/clean-message.ts`. SQL: `supabase/migrations/20261227090000_feedback_and_admin.sql`. Tests: `npm run check:admin` (offline).

## What the page shows

1. **Marked wrong**: every check someone said "No" to.
2. **Latest checks**: 25 at a time, newest first, with "Older".
3. **Waiting for the test set**: cleaned copies, ready to copy as CSV rows.

The Scam Radar draft isn't here: it's a pull request with a preview (docs/scam-radar.md).

## How it's locked to one person

1. **The database is the lock.** The page asks for data as the signed-in person. Row-level security returns rows only if their user id is the one in `admins`. A bug in the page shows an empty page, not messages.
2. **One admin, by design.** `admins` can hold one row. It can only be changed in the Supabase dashboard: no key our app holds can write to it.
3. **The secret key still can't read messages.** It gained two rights: adding votes and adding permissions. If it leaks, `checks` stays closed to it.
4. **Same answer for everyone else.** Signed out, or signed in as someone else, `/admin` says "Page not found". The page's code is no secret, only its data.
5. **Messages are shown as plain text.** No links, no HTML. An admin page that shows strangers' text is a classic target for stored XSS.
6. **Changes** need our own origin, JSON, a rate limit, and then the same database rules.

Known limits:

- **Your inbox is the key.** Anyone who can open your email can sign in as you. Keep two-step verification on it. An authenticator code for `/admin` (Supabase supports it) is worth adding before launch.
- Signing out ends the session, but a stolen token would work for up to an hour. To cut someone off at once, run `delete from public.admins;` in the SQL Editor.
- Anyone in our Supabase team can read everything in the dashboard, as before.
- Admin views aren't logged.

## Votes

- Previews and local copies don't save checks (docs/storage.md), so the question isn't shown there. Test votes on the live site.
- The verdict comes back with the check's random id. A vote is that id plus yes or no. No account, name or address is saved.
- Each question closes once it's answered and leaves one thank-you line, so a vote can't be changed on the page. After "Yes, you can" a small "Undo" takes the permission back.
- Votes are deleted with the check, within 30 days.
- After "No", the person is told not to act on the message yet. A vote never changes a verdict.

## Copies for the test set, and the 30-day rule

Messages go after 30 days. The test set is kept for good, in git. So a copy is kept **only if the person said yes**, and never the message itself (decided 28 Dec 2026).

After "Was this right?", the person is asked "Can we save this message to help our checker get better at spotting scam patterns?". No answer means no. Tapping "Undo" after a yes counts as no. Without a yes, `/admin` shows no "Add to test set" button and the server refuses. The answer is deleted with the check.

Then, for you:

1. It opens a **cleaned copy**. Code takes out email addresses, phone, card and account numbers, sort codes, postcodes, names after "Hi" or "Dear", and everything after the website name in links.
2. **You read it** and take out anything else personal. Code can't spot every name or story.
3. You choose scam or genuine, and the type. The server cleans the text again and saves it.

The copy has a date and nothing that points back to the check. So once you have saved it, we can't find it again if that person changes their mind. **The privacy notice (Phase 7) must say so.**

The copies are for testing. The AI doesn't learn from them by itself: we use them to find mistakes and improve the instructions, so never tell people otherwise.

To move copies into the test set: "Copy as CSV rows", paste them at the end of `tests/messages.csv`, run `npm run check:testset`, commit, then "Remove" them here.

## Set-up (about 5 minutes)

Do steps 1 and 2 **before** merging. The page's new "Was this right?" buttons need the table.

1. Supabase, `hookline` project: **SQL Editor → New query**. Paste the whole of `supabase/migrations/20261227090000_feedback_and_admin.sql`. **Run**. Expect "Success". (Ran it before 28 December? Run the new version too. It is safe to run again.)
2. New query. Put in the email you sign in to Hookline with, and **Run**:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = lower('YOUR EMAIL HERE')
   returning user_id;
   ```
   Expect one row. No rows means that email has never signed in at `/account`: do that first. An error about a duplicate key means there is already an admin.
3. Nothing to do in Vercel: no new environment variables.
4. After merging: sign in at `/account`, then open `/admin`. There's no link to it on the site, so bookmark it.

## Try to break in

In the SQL Editor, this acts as a signed-in stranger, then as the server's secret key. It changes nothing.

```sql
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}';
select (select count(*) from public.checks) as checks, (select count(*) from public.check_feedback) as votes, (select count(*) from public.check_permission) as permissions,
       (select count(*) from public.test_candidates) as copies, (select count(*) from public.admins) as admins;
rollback;
```

Expect five zeros. Then each of these should fail with "permission denied" or "violates row-level security policy":

```sql
begin; set local role service_role;  select message_text from public.checks; rollback;
begin; set local role anon;          select message_text from public.checks; rollback;
begin; set local role authenticated; insert into public.admins (user_id) values (gen_random_uuid()); rollback;
begin; set local role authenticated; insert into public.test_candidates (text, label, scam_type) values ('x', 'scam', 'other'); rollback;
```

Run them one line at a time. In a browser: open `/admin` in a private window, and again signed in with a different account.
