-- Tries to break into another family (step 4.7). Paste into the Supabase SQL Editor after the family_hub migration, and Run.
-- It makes two pretend families, attacks one from the other, then undoes everything. Expect one row: "All … tests passed".
-- The first failure stops it with its name.
begin;

do $test$
declare
  -- Payers of two families, a member, a member who pauses sharing, a stranger, and someone whose plan has ended.
  ann uuid := gen_random_uuid(); mum uuid := gen_random_uuid(); dad uuid := gen_random_uuid();
  eve uuid := gen_random_uuid(); stranger uuid := gen_random_uuid(); lapsed uuid := gen_random_uuid();
  n int := 0;
  got text; j jsonb; mum_ref uuid; inv_ref uuid; u uuid; t text; i int;
begin
  insert into auth.users (id, email) select x, x || '@test.example' from unnest(array[ann, mum, dad, eve, stranger, lapsed]) x;
  insert into public.paid_plans values (ann, 'family', null), (eve, 'family', null), (lapsed, 'family', current_date - 1);
  insert into public.spot_progress values (mum, current_date, 1, 2, array['hi-mum', 'parcel-fee']), (dad, current_date, 1, 1, array['romance']);

  -- A normal family first.
  set local role authenticated;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ann, 'role', 'authenticated')::text, true);
  assert public.start_family('Ann') = 'ok', 'start'; n := n + 1;
  assert public.start_family('Ann') = 'in_family', 'one family each'; n := n + 1;
  assert public.invite_person('Mum', repeat('a', 64)) = 'ok', 'invite'; n := n + 1;
  assert public.invite_person('Dad', repeat('b', 64)) = 'ok', 'invite 2'; n := n + 1;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', mum, 'role', 'authenticated')::text, true);
  assert public.my_plan() is null, 'no plan before joining'; n := n + 1;
  assert public.join_family(repeat('a', 64), 'Mum') = 'ok', 'join'; n := n + 1;
  assert public.my_plan() = 'family', 'covered once joined'; n := n + 1;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', dad, 'role', 'authenticated')::text, true);
  assert public.join_family(repeat('a', 64), 'Dad') = 'gone', 'an invitation works once'; n := n + 1;
  assert public.join_family(repeat('b', 64), 'Dad') = 'ok', 'join 2'; n := n + 1;
  assert public.change_me(p_sharing => false) = 'ok', 'pause sharing'; n := n + 1;
  assert (public.my_family() #>> '{people,2,beaten}') = '1', 'you still see your own when paused'; n := n + 1;

  -- What the payer sees.
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ann, 'role', 'authenticated')::text, true);
  j := public.my_family();
  assert j #>> '{people,1,beaten}' = '2', 'payer sees how many drills'; n := n + 1;
  assert j #> '{people,2,beaten}' = 'null' and j #> '{people,2,last}' = 'null', 'paused: payer sees nothing'; n := n + 1;
  assert (select array_agg(k order by k) from jsonb_object_keys(j #> '{people,1}') k)
    = array['beaten', 'id', 'knows_word', 'last', 'me', 'name', 'payer', 'sharing'], 'nothing extra about a person'; n := n + 1;
  assert j::text not like '%' || mum || '%' and j::text not like '%@%' and j::text not like '%hi-mum%', 'no user id, email or drill name'; n := n + 1;
  mum_ref := (j #>> '{people,1,id}')::uuid;
  assert public.invite_person('Nan', repeat('c', 64)) = 'ok', 'invite 3'; n := n + 1;
  inv_ref := (public.my_family() #>> '{invites,0,id}')::uuid;

  -- Eve pays for her own family, and knows the ids. A stranger has no family. Mum is in the family but doesn't pay.
  foreach u in array array[eve, stranger, mum] loop
    perform set_config('request.jwt.claims', jsonb_build_object('sub', u, 'role', 'authenticated')::text, true);
    if u = eve then assert public.start_family('Eve') = 'ok', 'eve starts'; end if;
    if u <> mum then
      assert coalesce(public.my_family()::text, '') not like '%Ann%', 'another family can''t be read'; n := n + 1;
      assert public.remove_person(mum_ref) = 'gone', 'nor its people removed'; n := n + 1;
    end if;
    assert public.cancel_invite(inv_ref) = 'gone', 'nor its invitations cancelled'; n := n + 1;
    if u <> eve then assert public.invite_person('X', repeat('d', 64)) = 'not_yours', 'only the payer invites'; n := n + 1; end if;
    if u <> eve then assert public.close_family() = 'gone', 'only the payer closes it'; n := n + 1; end if;
  end loop;
  assert public.my_family() -> 'invites' = '[]', 'members don''t see invitations'; n := n + 1;
  assert public.remove_person(mum_ref) = 'gone', 'members can''t remove people'; n := n + 1;
  assert public.start_family('Mum') = 'no_plan', 'being in a family isn''t paying for one'; n := n + 1;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', eve, 'role', 'authenticated')::text, true);
  assert public.join_family(repeat('c', 64), 'Eve') = 'in_family', 'can''t be in two families'; n := n + 1;
  assert public.new_safe_word() = 'ok', 'eve clears her own family''s ticks'; n := n + 1;

  -- An ended plan.
  perform set_config('request.jwt.claims', jsonb_build_object('sub', lapsed, 'role', 'authenticated')::text, true);
  assert public.my_plan() is null and public.start_family('L') = 'no_plan', 'an ended plan opens nothing'; n := n + 1;

  -- Six places, counting open invitations. Ann has 3 people and 1 invitation.
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ann, 'role', 'authenticated')::text, true);
  assert public.look_at_invite(repeat('c', 64)) = '{"from": "Ann", "name": "Nan"}', 'the failed join didn''t use up the invitation'; n := n + 1;
  assert public.invite_person('Five', repeat('5', 64)) = 'ok' and public.invite_person('Six', repeat('6', 64)) = 'ok', 'room for six'; n := n + 1;
  assert public.invite_person('Seven', repeat('7', 64)) = 'full', 'no seventh'; n := n + 1;
  assert public.leave_family() = 'payer', 'the payer closes the family, not leaves'; n := n + 1;

  -- Names that could carry a scam.
  foreach t in array array['evil.shop', 'Ring 07700', 'a@b', '<b>', '', ' Mum', repeat('x', 31), E'a\nb', 'https://x', U&'a\202Eb'] loop
    begin
      perform public.change_me(p_name => t);
      raise exception 'TEST: name allowed: %', t;
    exception when check_violation then n := n + 1;
    end;
  end loop;
  foreach t in array array['Mum', 'Nan & Grandad', 'Zoë', 'O''Neill', 'St. John', 'মা'] loop
    assert public.change_me(p_name => t) = 'ok', 'name refused: ' || t; n := n + 1;
  end loop;

  -- Straight at the tables, with each key.
  foreach got in array array['authenticated', 'anon', 'service_role'] loop
    execute format('set local role %I', got);
    foreach t in array array['paid_plans', 'families', 'family_members', 'family_invites'] loop
      begin
        execute format('select count(*) from public.%I', t);
        raise exception 'TEST: % can read %', got, t;
      exception when insufficient_privilege then n := n + 1;
      end;
      begin
        execute format('delete from public.%I', t);
        raise exception 'TEST: % can delete from %', got, t;
      exception when insufficient_privilege then n := n + 1;
      end;
    end loop;
  end loop;
  begin
    set local role authenticated;
    insert into public.paid_plans (user_id, plan) values (stranger, 'family');
    raise exception 'TEST: anyone can give themselves a plan';
  exception when insufficient_privilege then n := n + 1;
  end;

  -- Signed out: only looking at an invitation, and only with its token.
  set local role anon;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  assert public.look_at_invite(repeat('0', 64)) is null, 'a wrong token shows nothing'; n := n + 1;
  foreach t in array array['my_family()', 'my_plan()', 'leave_family()', 'close_family()', 'new_safe_word()', 'change_me()', 'start_family(''x'')',
                           'join_family('''', ''x'')', 'invite_person(''x'', '''')', 'cancel_invite(null)', 'remove_person(null)'] loop
    begin
      execute 'select public.' || t;
      raise exception 'TEST: signed out can call %', t;
    exception when insufficient_privilege then n := n + 1;
    end;
  end loop;

  -- Out of date, removed, left, closed.
  reset role;
  update public.family_invites set expires_at = now() where token_hash = repeat('c', 64);
  set local role authenticated;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', stranger, 'role', 'authenticated')::text, true);
  assert public.look_at_invite(repeat('c', 64)) is null and public.join_family(repeat('c', 64), 'S') = 'gone', 'an old invitation is dead'; n := n + 1;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ann, 'role', 'authenticated')::text, true);
  assert public.remove_person(mum_ref) = 'ok', 'the payer removes someone'; n := n + 1;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', mum, 'role', 'authenticated')::text, true);
  assert public.my_family() is null and public.my_plan() is null, 'removed: sees nothing, covered by nothing'; n := n + 1;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', dad, 'role', 'authenticated')::text, true);
  assert public.leave_family() = 'ok', 'anyone can leave'; n := n + 1;
  assert public.my_family() is null, 'and then sees nothing'; n := n + 1;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ann, 'role', 'authenticated')::text, true);
  assert public.close_family() = 'ok', 'close'; n := n + 1;
  assert public.my_family() is null, 'closed'; n := n + 1;
  assert public.look_at_invite(repeat('5', 64)) is null, 'closing ends the invitations'; n := n + 1;

  reset role;
  perform set_config('hookline.passed', n::text, true);
end $test$;

select 'All ' || current_setting('hookline.passed') || ' tests passed' as result;
rollback;
