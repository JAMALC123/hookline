-- Step 4.7: the family hub. Up to 6 people, each joins for themselves, and nobody ever sees what someone else checked.
--
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste this file -> Run. Safe to run again.
-- Then give yourself a plan: docs/family.md, "Set-up". Payments write to paid_plans in Phase 8. Until then only you can.
--
-- How it's locked (for review):
--   1. No key can touch the tables: RLS is on, with no policies, and nobody but postgres has a grant.
--   2. The functions below are the only way in. Each one works out who is asking from auth.uid(), then their family from
--      that. None takes a family id or a user id, so there's nothing to swap to reach another family.
--   3. my_family() is the only one that reads other people, and only from the caller's own family: name, drills beaten,
--      last day played, and "I know the word". It never touches public.checks, and never may.
--   4. Invitations are kept as a SHA-256 hash of a 128-bit random token. They work once, for 7 days.
--   5. The safe word itself has no column. We never ask for it.

begin;

-- ---------- Tables ----------

-- A name that can't carry a link, a number or hidden characters: strangers see it on an invitation.
do $$ begin
  create domain public.first_name as text check (
    char_length(value) between 1 and 30
    and value = btrim(value)
    and value !~ '[0-9@:/\\<>"[:cntrl:]]'
    and value !~ '\.\S'
    and value !~ U&'[\200B-\200F\2028-\202E\2060-\2069\FEFF]'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.paid_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan    text not null check (plan in ('personal', 'family')),
  until   date                                                 -- last day it works. Empty: no end date.
);
comment on table public.paid_plans is 'Who pays, and until when. Changed in the dashboard only, until payments exist (Phase 8).';

create table if not exists public.families (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
comment on table public.families is 'One per payer. Deleting the payer deletes the family.';

create table if not exists public.family_members (
  id         uuid primary key default gen_random_uuid(),       -- what the app calls this person. Never their user id.
  user_id    uuid not null unique references auth.users (id) on delete cascade, -- unique: one family each
  family_id  uuid not null references public.families (id) on delete cascade,
  name       public.first_name not null,
  sharing    boolean not null default true,                    -- false: nobody else sees their practice
  knows_word boolean not null default false,                   -- their own tick. Never the word.
  joined_at  timestamptz not null default clock_timestamp()
);
comment on table public.family_members is 'Who is in which family. Never add anything about what they checked, or the safe word.';
create index if not exists family_members_family_idx on public.family_members (family_id);

create table if not exists public.family_invites (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null references public.families (id) on delete cascade,
  name       public.first_name not null,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null default now() + interval '7 days'
);
comment on table public.family_invites is 'Open invitations. Deleted when used or cancelled. Holds a hash, so reading this table lets nobody in.';
create index if not exists family_invites_family_idx on public.family_invites (family_id);

alter table public.paid_plans     enable row level security;
alter table public.families       enable row level security;
alter table public.family_members enable row level security;
alter table public.family_invites enable row level security;
revoke all on table public.paid_plans, public.families, public.family_members, public.family_invites
  from anon, authenticated, service_role, public;

-- ---------- Plans ----------

-- Which plan covers the person asking: their own, or their family's.
create or replace function public.my_plan() returns text
language sql stable security definer set search_path = '' as $$
  select plan from (
    select plan from public.paid_plans
      where user_id = auth.uid() and (until is null or until >= current_date)
    union all
    select p.plan from public.family_members m
      join public.families f on f.id = m.family_id
      join public.paid_plans p on p.user_id = f.owner_id
      where m.user_id = auth.uid() and p.plan = 'family' and (p.until is null or p.until >= current_date)
  ) mine order by plan limit 1                                  -- 'family' before 'personal'
$$;

-- ---------- Reading ----------

-- The caller's own family, or null. The same view for everyone in it, except that only the payer sees invitations.
create or replace function public.my_family() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'mine', f.owner_id = me.user_id,
    'active', exists (select 1 from public.paid_plans p
                      where p.user_id = f.owner_id and p.plan = 'family' and (p.until is null or p.until >= current_date)),
    'people', (
      select jsonb_agg(jsonb_build_object(
               'id', m.id,
               'name', m.name,
               'payer', m.user_id = f.owner_id,
               'me', m.user_id = me.user_id,
               'sharing', m.sharing,
               'knows_word', m.knows_word,
               -- You always see your own. Paused, everyone else gets nothing.
               'beaten', case when m.sharing or m.user_id = me.user_id then coalesce(cardinality(s.beaten), 0) end,
               'last', case when m.sharing or m.user_id = me.user_id then s.last_day end
             ) order by m.joined_at, m.id)
      from public.family_members m
      left join public.spot_progress s on s.user_id = m.user_id
      where m.family_id = f.id),
    'invites', case when f.owner_id = me.user_id then (
      select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'until', i.expires_at) order by i.expires_at, i.id), '[]')
      from public.family_invites i
      where i.family_id = f.id and i.expires_at > now()) else '[]' end
  )
  from public.family_members me
  join public.families f on f.id = me.family_id
  where me.user_id = auth.uid()
$$;

-- Who an invitation is from. Works signed out, because people should know that before they sign in.
-- The token is 128 random bits, so there's nothing to guess.
create or replace function public.look_at_invite(p_hash text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('from', o.name, 'name', i.name)
  from public.family_invites i
  join public.families f on f.id = i.family_id
  join public.family_members o on o.family_id = f.id and o.user_id = f.owner_id
  where i.token_hash = p_hash and i.expires_at > now()
$$;

-- ---------- Changing things: each gives back 'ok', or why not ----------

create or replace function public.start_family(p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare fam uuid;
begin
  if not exists (select 1 from public.paid_plans
                 where user_id = auth.uid() and plan = 'family' and (until is null or until >= current_date)) then
    return 'no_plan';
  end if;
  if exists (select 1 from public.family_members where user_id = auth.uid()) then return 'in_family'; end if;
  insert into public.families (owner_id) values (auth.uid()) returning id into fam;
  insert into public.family_members (user_id, family_id, name) values (auth.uid(), fam, p_name);
  return 'ok';
exception when unique_violation then return 'in_family';        -- two taps at once
end $$;

create or replace function public.invite_person(p_name text, p_hash text) returns text
language plpgsql security definer set search_path = '' as $$
declare fam uuid;
begin
  -- The lock makes invitations for one family take turns, so two at once can't both take the last place.
  select id into fam from public.families where owner_id = auth.uid() for update;
  if fam is null then return 'not_yours'; end if;
  if public.my_plan() is distinct from 'family' then return 'no_plan'; end if;
  delete from public.family_invites where family_id = fam and expires_at <= now();
  if (select count(*) from public.family_members where family_id = fam)
   + (select count(*) from public.family_invites where family_id = fam) >= 6 then return 'full'; end if;
  insert into public.family_invites (family_id, name, token_hash) values (fam, p_name, p_hash);
  return 'ok';
end $$;

create or replace function public.cancel_invite(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.family_invites i using public.families f
    where i.id = p_id and f.id = i.family_id and f.owner_id = auth.uid();
  return case when found then 'ok' else 'gone' end;
end $$;

-- An open invitation already holds a place, so there is always room for the person it lets in.
create or replace function public.join_family(p_hash text, p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare fam uuid;
begin
  if exists (select 1 from public.family_members where user_id = auth.uid()) then return 'in_family'; end if;
  -- Deleting it is what uses it up, so two people tapping at once can't both get in.
  delete from public.family_invites i using public.families f, public.paid_plans p
    where i.token_hash = p_hash and i.expires_at > now()
      and f.id = i.family_id and p.user_id = f.owner_id and p.plan = 'family' and (p.until is null or p.until >= current_date)
    returning i.family_id into fam;
  if fam is null then return 'gone'; end if;
  insert into public.family_members (user_id, family_id, name) values (auth.uid(), fam, p_name);
  return 'ok';
exception when unique_violation then return 'in_family';        -- undoes the delete too
end $$;

create or replace function public.remove_person(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.family_members m using public.families f
    where m.id = p_id and f.id = m.family_id and f.owner_id = auth.uid() and m.user_id <> auth.uid();
  return case when found then 'ok' else 'gone' end;
end $$;

create or replace function public.leave_family() returns text
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.families where owner_id = auth.uid()) then return 'payer'; end if;
  delete from public.family_members where user_id = auth.uid();
  return case when found then 'ok' else 'gone' end;
end $$;

create or replace function public.close_family() returns text
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.families where owner_id = auth.uid();
  return case when found then 'ok' else 'gone' end;
end $$;

-- Your own row only. Leave one empty to keep it as it is.
create or replace function public.change_me(p_name text default null, p_sharing boolean default null, p_knows_word boolean default null) returns text
language plpgsql security definer set search_path = '' as $$
begin
  update public.family_members
    set name = coalesce(p_name, name), sharing = coalesce(p_sharing, sharing), knows_word = coalesce(p_knows_word, knows_word)
    where user_id = auth.uid();
  return case when found then 'ok' else 'gone' end;
end $$;

-- "We've chosen a new word": clears everyone's tick. Anyone in the family can, because anyone may have let it slip.
create or replace function public.new_safe_word() returns text
language plpgsql security definer set search_path = '' as $$
begin
  update public.family_members set knows_word = false
    where family_id = (select family_id from public.family_members where user_id = auth.uid());
  return case when found then 'ok' else 'gone' end;
end $$;

-- ---------- Who may call them ----------

-- Postgres lets everyone call a new function unless told otherwise.
revoke all on function public.my_plan(), public.my_family(), public.look_at_invite(text), public.start_family(text),
  public.invite_person(text, text), public.cancel_invite(uuid), public.join_family(text, text), public.remove_person(uuid),
  public.leave_family(), public.close_family(), public.change_me(text, boolean, boolean), public.new_safe_word()
  from public, anon, authenticated, service_role;
grant execute on function public.my_plan(), public.my_family(), public.look_at_invite(text), public.start_family(text),
  public.invite_person(text, text), public.cancel_invite(uuid), public.join_family(text, text), public.remove_person(uuid),
  public.leave_family(), public.close_family(), public.change_me(text, boolean, boolean), public.new_safe_word()
  to authenticated;
grant execute on function public.look_at_invite(text) to anon;

commit;

-- Tell the Data API about the new functions straight away.
notify pgrst, 'reload schema';
