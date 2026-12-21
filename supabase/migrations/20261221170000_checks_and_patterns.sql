-- Step 2.9: privacy plumbing for the Check.
--
--   public.checks    raw checked messages and their verdicts. Deleted after 30 days by pg_cron.
--   public.patterns  anonymised signs only (scam type, code-made signal codes, domains, date). Kept.
--
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste this file -> Run.
-- It is safe to run again: every statement checks before it creates.
-- Needs the pg_cron extension (Integrations -> Cron -> Enable), see docs/storage.md.
--
-- Who can do what:
--   anon, authenticated (browser keys)  nothing. No grants, RLS on, no policies.
--   service_role (SUPABASE_SECRET_KEY)  INSERT only, on these two tables. It can't read, change or delete.
--   postgres (dashboard, pg_cron)       everything. The deletion job runs as postgres.
--
-- Family rule for later (Phase 4): if signed-in users ever read their own checks, the only policy
-- allowed is "user_id = auth.uid()". Never a policy that joins through family membership,
-- because a payer must never see what a family member checked. Patterns never get a user id.

begin;

-- ---------- checks: raw, short-lived ----------

create table if not exists public.checks (
  id             uuid primary key,                       -- same id as the request's log line
  created_at     timestamptz not null default now(),
  kind           text not null check (kind in ('text', 'screenshot')),
  channel        text check (channel in ('text', 'email', 'whatsapp', 'social_media', 'phone_call', 'letter', 'other')),
  sender         text check (char_length(sender) <= 200),
  message_text   text not null check (char_length(message_text) between 1 and 10000), -- screenshots: the text we read
  verdict        jsonb not null,
  verdict_level  text not null check (verdict_level in ('scam', 'suspicious', 'no_red_flags')),
  scam_type      text not null check (char_length(scam_type) <= 40),
  confidence     text not null check (confidence in ('low', 'medium', 'high')),
  decided_by     text not null check (decided_by in ('fast', 'strong', 'code')),
  prompt_version text not null check (char_length(prompt_version) <= 60)
);

comment on table public.checks is
  'Raw checked messages. Deleted after 30 days by the pg_cron job delete-old-checks. Server inserts only. Never add a family-wide read policy.';

-- Makes the hourly delete fast as the table grows.
create index if not exists checks_created_at_idx on public.checks (created_at);

-- ---------- patterns: anonymised, kept ----------

create table if not exists public.patterns (
  id             uuid primary key default gen_random_uuid(), -- random, so ids don't give away order
  day            date not null default (now() at time zone 'utc')::date, -- date only, no time
  kind           text not null check (kind in ('text', 'screenshot')),
  channel        text check (channel in ('text', 'email', 'whatsapp', 'social_media', 'phone_call', 'letter', 'other')),
  verdict_level  text not null check (verdict_level in ('scam', 'suspicious', 'no_red_flags')),
  scam_type      text not null check (char_length(scam_type) <= 40),
  confidence     text not null check (confidence in ('low', 'medium', 'high')),
  signals        text[] not null default '{}' check (cardinality(signals) <= 30),
  domains        text[] not null default '{}' check (cardinality(domains) <= 10),
  prompt_version text not null check (char_length(prompt_version) <= 60)
);

comment on table public.patterns is
  'Anonymised check patterns for Scam Radar and tuning. No message text, numbers, user ids or times. Server inserts only.';

create index if not exists patterns_day_idx on public.patterns (day);

-- ---------- Locks ----------

-- RLS on, and no policies: the Data API returns nothing to anon or authenticated, even if a grant slips in later.
alter table public.checks   enable row level security;
alter table public.patterns enable row level security;

-- No grants for the browser roles. (Auto-grant is off on this project, but be explicit.)
revoke all on table public.checks   from anon, authenticated, public;
revoke all on table public.patterns from anon, authenticated, public;

-- The server's secret key: insert only. A leaked key can add junk rows but can't read anyone's messages
-- through these tables. (It is still a powerful key elsewhere: keep rotating it if it leaks.)
revoke all on table public.checks   from service_role;
revoke all on table public.patterns from service_role;
grant insert on table public.checks   to service_role;
grant insert on table public.patterns to service_role;

commit;

-- ---------- The 30-day deletion (pg_cron) ----------
-- Runs every hour at 17 minutes past, so no message is kept more than 30 days and 1 hour.
-- cron.schedule() with an existing job name updates that job, so re-running is safe.

select cron.schedule(
  'delete-old-checks',
  '17 * * * *',
  $$ delete from public.checks where created_at < now() - interval '30 days' $$
);

-- pg_cron keeps a log of every run (no message text in it). Trim it weekly so it doesn't grow forever.
select cron.schedule(
  'trim-cron-history',
  '43 3 * * 0',
  $$ delete from cron.job_run_details where end_time < now() - interval '14 days' $$
);
