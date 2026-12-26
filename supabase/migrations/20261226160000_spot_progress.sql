-- The Spot the Scam streak and beaten drills, one row per signed-in person (after step 4.1).
--
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste this file -> Run. Safe to run again.
--
-- Who can do what:
--   anon                          nothing.
--   authenticated (signed in)     read, add and change their own row only.
--   service_role (secret key)     nothing.
-- Deleting the person in Authentication -> Users deletes their row too.
--
-- The numbers come from the player's own browser, so a player can fake their own streak.
-- Nothing paid may ever depend on this table.
-- Family hub (4.7): a payer may see progress, but through its own reviewed policy or view. Never widen these policies.

begin;

create table if not exists public.spot_progress (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  last_day date not null,                                   -- last day a drill was finished
  days     integer not null check (days between 1 and 99999),
  best     integer not null check (best between days and 99999),
  beaten   text[] not null default '{}' check (cardinality(beaten) <= 100 and char_length(array_to_string(beaten, ',')) <= 4100)
);

comment on table public.spot_progress is
  'Spot the Scam streak and beaten drill ids. Reported by the browser, so never use it for anything paid.';

alter table public.spot_progress enable row level security;
revoke all on table public.spot_progress from anon, authenticated, service_role, public;
grant select, insert, update on table public.spot_progress to authenticated;

drop policy if exists "read own progress" on public.spot_progress;
create policy "read own progress" on public.spot_progress
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "add own progress" on public.spot_progress;
create policy "add own progress" on public.spot_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "change own progress" on public.spot_progress;
create policy "change own progress" on public.spot_progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

commit;
