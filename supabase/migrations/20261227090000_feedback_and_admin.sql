-- Steps 4.5 and 4.6: "Was this right?" votes, and the private admin page.
--
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste this file -> Run. Safe to run again.
-- Then make yourself the admin: docs/admin.md, "Set-up". Until you do, nobody is.
--
-- Who can do what after this:
--   anon                          nothing.
--   authenticated, not the admin  nothing: every policy below comes out false, so they get no rows.
--   authenticated, the admin      read checks, votes and permissions; read, add and remove test-set copies.
--   service_role (secret key)     add votes and permissions only. It still can't read anyone's message.
--   postgres (dashboard)          everything. The only way to choose or change the admin.
--
-- checks gets its first read policy here. The family rule still stands: the only other policy ever allowed
-- on checks is "user_id = auth.uid()". Never one that goes through family membership.

begin;

-- ---------- Who the admin is ----------

create table if not exists public.admins (
  only_one boolean primary key default true check (only_one),   -- the table can hold one row, so one admin
  user_id  uuid not null references auth.users (id) on delete cascade
);
comment on table public.admins is 'The one person who can open /admin. Changed in the dashboard only.';

alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated, service_role, public;
grant select on table public.admins to authenticated;

-- You can only ask "is it me?". Everyone else sees an empty table.
drop policy if exists "see own admin row" on public.admins;
create policy "see own admin row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------- Votes ----------

-- One row per answer, so someone who taps the wrong button can tap the other one.
-- No user id, no address. Deleted with the check, so within 30 days.
create table if not exists public.check_feedback (
  check_id   uuid not null references public.checks (id) on delete cascade,
  was_right  boolean not null,
  created_at timestamptz not null default now(),
  primary key (check_id, was_right)
);
comment on table public.check_feedback is '"Was this right?" votes. Deleted with the check. Server inserts only.';

alter table public.check_feedback enable row level security;
revoke all on table public.check_feedback from anon, authenticated, service_role, public;
grant insert on table public.check_feedback to service_role;
grant select on table public.check_feedback to authenticated;

drop policy if exists "admin reads votes" on public.check_feedback;
create policy "admin reads votes" on public.check_feedback
  for select to authenticated using (exists (select 1 from public.admins where user_id = (select auth.uid())));

-- ---------- Permission to keep a cleaned copy ----------

-- "Can we use this message to improve our scam checker?" No row means nobody said yes, so nothing may be kept.
-- One row per answer, like votes: someone who says yes can still tap "No thanks", and any no wins.
create table if not exists public.check_permission (
  check_id   uuid not null references public.checks (id) on delete cascade,
  may_keep   boolean not null,
  created_at timestamptz not null default now(),
  primary key (check_id, may_keep)
);
comment on table public.check_permission is 'Did the person let us keep a cleaned copy? Any "no" wins. Deleted with the check. Server inserts only.';

alter table public.check_permission enable row level security;
revoke all on table public.check_permission from anon, authenticated, service_role, public;
grant insert on table public.check_permission to service_role;
grant select on table public.check_permission to authenticated;

drop policy if exists "admin reads permissions" on public.check_permission;
create policy "admin reads permissions" on public.check_permission
  for select to authenticated using (exists (select 1 from public.admins where user_id = (select auth.uid())));

-- ---------- The admin reads checks ----------

grant select on table public.checks to authenticated;
drop policy if exists "admin reads checks" on public.checks;
create policy "admin reads checks" on public.checks
  for select to authenticated using (exists (select 1 from public.admins where user_id = (select auth.uid())));

-- ---------- Test-set copies ----------

-- Only from checks where the person said yes (the app checks that: lib/admin-api.ts).
-- Messages with the personal details taken out, waiting to go into tests/messages.csv. These are kept, so
-- nothing here points back to the check: no check id, no sender, and the date without a time.
create table if not exists public.test_candidates (
  id        uuid primary key default gen_random_uuid(),
  day       date not null default (now() at time zone 'utc')::date,
  text      text not null check (char_length(text) between 1 and 10000),
  label     text not null check (label in ('scam', 'genuine')),
  scam_type text not null check (char_length(scam_type) <= 40),
  check ((label = 'genuine') = (scam_type = 'none'))
);
comment on table public.test_candidates is
  'Cleaned copies for the test set, added by the admin. Kept past 30 days, so never add a check id or sender.';

alter table public.test_candidates enable row level security;
revoke all on table public.test_candidates from anon, authenticated, service_role, public;
grant select, insert, delete on table public.test_candidates to authenticated;

drop policy if exists "admin reads test copies" on public.test_candidates;
create policy "admin reads test copies" on public.test_candidates
  for select to authenticated using (exists (select 1 from public.admins where user_id = (select auth.uid())));
drop policy if exists "admin adds test copies" on public.test_candidates;
create policy "admin adds test copies" on public.test_candidates
  for insert to authenticated with check (exists (select 1 from public.admins where user_id = (select auth.uid())));
drop policy if exists "admin removes test copies" on public.test_candidates;
create policy "admin removes test copies" on public.test_candidates
  for delete to authenticated using (exists (select 1 from public.admins where user_id = (select auth.uid())));

commit;

-- Tell the Data API about the new tables straight away.
notify pgrst, 'reload schema';
