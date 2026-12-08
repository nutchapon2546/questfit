-- QuestFit: friends, coins and town game (run AFTER schema.sql)
-- Supabase Dashboard > SQL Editor > New query > paste > Run

-- ---------- Profile columns ----------
alter table public.profiles add column if not exists friend_code text unique;
alter table public.profiles add column if not exists coins int not null default 0;
alter table public.profiles add column if not exists shields int not null default 0;
alter table public.profiles add column if not exists pending_hammers int not null default 0;
alter table public.profiles add column if not exists referrals_used int not null default 0;
alter table public.profiles add column if not exists town_level int not null default 1;

-- 5-character friend code without confusing characters (no 0/O, 1/I/L)
create or replace function public.gen_friend_code() returns text language plpgsql as $$
declare chars text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text; i int;
begin
  loop
    c := '';
    for i in 1..5 loop c := c || substr(chars, 1 + floor(random() * length(chars))::int, 1); end loop;
    exit when not exists (select 1 from public.profiles where friend_code = c);
  end loop;
  return c;
end $$;

create or replace function public.set_friend_code() returns trigger language plpgsql as $$
begin
  if new.friend_code is null then new.friend_code := public.gen_friend_code(); end if;
  return new;
end $$;
drop trigger if exists profiles_friend_code on public.profiles;
create trigger profiles_friend_code before insert on public.profiles for each row execute function public.set_friend_code();
update public.profiles set friend_code = public.gen_friend_code() where friend_code is null;

-- Users may edit only their own descriptive fields; points/coins/game state change only through the functions below
revoke insert, update on public.profiles from authenticated;
grant insert (id, display_name, sex, birth_year, height_cm, baseline_weight_kg, baseline_met_min, study_start, consent, onboarded) on public.profiles to authenticated;
grant update (id, display_name, sex, birth_year, height_cm, baseline_weight_kg, baseline_met_min, study_start, consent, onboarded) on public.profiles to authenticated;

-- ---------- Tables ----------
create table if not exists public.friendships (
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);
create table if not exists public.town_buildings (
  user_id uuid not null references auth.users(id) on delete cascade,
  slot text not null check (slot in ('house','garden','court','tree','statue')),
  level int not null default 0 check (level between 0 and 3),
  disabled_until timestamptz,
  primary key (user_id, slot)
);
create table if not exists public.game_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  target_id uuid references auth.users(id) on delete set null,
  kind text not null,          -- add_points, redeem, spin, attack, upgrade, town_level_up
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists game_events_user on public.game_events(user_id, created_at);
create index if not exists game_events_target on public.game_events(target_id, created_at);

alter table public.friendships enable row level security;
alter table public.town_buildings enable row level security;
alter table public.game_events enable row level security;
drop policy if exists see_own_friendships on public.friendships;
create policy see_own_friendships on public.friendships for select using (auth.uid() in (user_a, user_b));
drop policy if exists see_own_buildings on public.town_buildings;
create policy see_own_buildings on public.town_buildings for select using (auth.uid() = user_id);
drop policy if exists see_own_events on public.game_events;
create policy see_own_events on public.game_events for select using (auth.uid() = user_id or auth.uid() = target_id);
grant select on public.friendships, public.town_buildings, public.game_events to authenticated;

-- ---------- Helpers ----------
create or replace function public.ensure_town(p_user uuid) returns void language sql security definer set search_path = public as $$
  insert into town_buildings (user_id, slot) select p_user, s from unnest(array['house','garden','court','tree','statue']) s
  on conflict do nothing;
$$;
revoke execute on function public.ensure_town(uuid) from public, anon, authenticated;

create or replace function public.are_friends(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where user_a = least(a, b) and user_b = greatest(a, b));
$$;

-- ---------- Earn points (exercise, check-in, weight, quest) ----------
create or replace function public.add_points(p_points int, p_reason text default null) returns int
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); newpts int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if p_points < 0 or p_points > 200 then raise exception 'invalid points'; end if;
  update profiles set points = points + p_points, coins = coins + p_points where id = uid returning points into newpts;
  insert into game_events (user_id, kind, detail) values (uid, 'add_points', jsonb_build_object('points', p_points, 'reason', p_reason));
  return newpts;
end $$;

-- ---------- Friend code ----------
create or replace function public.redeem_friend_code(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); owner record; me record; bonus int := 100;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into me from profiles where id = uid for update;
  select id, display_name into owner from profiles where friend_code = upper(trim(p_code));
  if owner.id is null then return jsonb_build_object('ok', false, 'error', 'ไม่พบรหัสนี้'); end if;
  if owner.id = uid then return jsonb_build_object('ok', false, 'error', 'ใส่รหัสของตัวเองไม่ได้'); end if;
  if are_friends(uid, owner.id) then return jsonb_build_object('ok', false, 'error', 'เป็นเพื่อนกันอยู่แล้ว'); end if;
  if me.referrals_used >= 3 then return jsonb_build_object('ok', false, 'error', 'ใส่รหัสครบ 3 คนแล้ว'); end if;
  insert into friendships (user_a, user_b, created_by) values (least(uid, owner.id), greatest(uid, owner.id), uid);
  update profiles set referrals_used = referrals_used + 1, points = points + bonus, coins = coins + bonus where id = uid;
  update profiles set points = points + bonus, coins = coins + bonus where id = owner.id;
  insert into game_events (user_id, target_id, kind, detail) values (uid, owner.id, 'redeem', jsonb_build_object('bonus', bonus));
  return jsonb_build_object('ok', true, 'friend', owner.display_name, 'bonus', bonus);
end $$;

-- ---------- Friend list (no health data shared) ----------
create or replace function public.get_friends() returns table (
  id uuid, display_name text, friend_code text, points int, town_level int, week_sessions int, quest_frequency int, buildings jsonb
) language sql stable security definer set search_path = public as $$
  with f as (
    select case when user_a = auth.uid() then user_b else user_a end as fid
    from friendships where auth.uid() in (user_a, user_b)
  ), wk as (select date_trunc('week', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok' as ws)
  select p.id, p.display_name, p.friend_code, p.points, p.town_level,
    (select count(*)::int from activity_sessions s, wk where s.user_id = p.id and s.completion <> 'nope' and s.started_at >= wk.ws),
    (select q.frequency from quests q where q.user_id = p.id order by q.week_start desc limit 1),
    coalesce((select jsonb_agg(jsonb_build_object('slot', b.slot, 'level', b.level, 'disabled', b.disabled_until > now()))
              from town_buildings b where b.user_id = p.id), '[]'::jsonb)
  from f join profiles p on p.id = f.fid
  order by p.points desc;
$$;

-- ---------- My town ----------
create or replace function public.my_town() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); res jsonb;
begin
  if uid is null then raise exception 'not signed in'; end if;
  perform ensure_town(uid);
  select jsonb_build_object(
    'coins', p.coins, 'points', p.points, 'shields', p.shields, 'pending_hammers', p.pending_hammers,
    'town_level', p.town_level, 'friend_code', p.friend_code, 'referrals_used', p.referrals_used,
    'buildings', (select jsonb_agg(jsonb_build_object('slot', b.slot, 'level', b.level, 'disabled_until', b.disabled_until) order by b.slot) from town_buildings b where b.user_id = uid),
    'attacks', coalesce((select jsonb_agg(jsonb_build_object('by', a.display_name, 'at', e.created_at, 'detail', e.detail) order by e.created_at desc)
                from game_events e join profiles a on a.id = e.user_id
                where e.target_id = uid and e.kind = 'attack' and e.created_at > now() - interval '48 hours'), '[]'::jsonb)
  ) into res from profiles p where p.id = uid;
  return res;
end $$;

-- ---------- Upgrade a building ----------
create or replace function public.upgrade_building(p_slot text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); b record; me record; cost int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  perform ensure_town(uid);
  select * into me from profiles where id = uid for update;
  select * into b from town_buildings where user_id = uid and slot = p_slot for update;
  if b.slot is null then return jsonb_build_object('ok', false, 'error', 'ไม่พบสิ่งก่อสร้าง'); end if;
  if b.level >= 3 then return jsonb_build_object('ok', false, 'error', 'ระดับสูงสุดแล้ว'); end if;
  cost := (array[50, 100, 200])[b.level + 1] * me.town_level;
  if me.coins < cost then return jsonb_build_object('ok', false, 'error', 'เหรียญไม่พอ'); end if;
  update profiles set coins = coins - cost where id = uid;
  update town_buildings set level = level + 1, disabled_until = null where user_id = uid and slot = p_slot;
  insert into game_events (user_id, kind, detail) values (uid, 'upgrade', jsonb_build_object('slot', p_slot, 'cost', cost));
  if not exists (select 1 from town_buildings where user_id = uid and level < 3) then
    update profiles set town_level = town_level + 1 where id = uid;
    update town_buildings set level = 0, disabled_until = null where user_id = uid;
    insert into game_events (user_id, kind, detail) values (uid, 'town_level_up', jsonb_build_object('level', me.town_level + 1));
    return jsonb_build_object('ok', true, 'cost', cost, 'level_up', true);
  end if;
  return jsonb_build_object('ok', true, 'cost', cost, 'level_up', false);
end $$;

-- ---------- Lucky wheel (costs 20 coins) ----------
create or replace function public.spin_wheel() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me record; r float := random(); outcome text; amount int := 0; has_friends boolean;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into me from profiles where id = uid for update;
  if me.coins < 20 then return jsonb_build_object('ok', false, 'error', 'เหรียญไม่พอ (ต้องใช้ 20)'); end if;
  update profiles set coins = coins - 20 where id = uid;
  has_friends := exists (select 1 from friendships where uid in (user_a, user_b));
  if r < 0.45 then outcome := 'coins'; amount := 10 + floor(random() * 51)::int;
  elsif r < 0.70 then
    if has_friends then outcome := 'hammer'; else outcome := 'coins'; amount := 30; end if;
  elsif r < 0.85 then
    if me.shields < 3 then outcome := 'shield'; else outcome := 'coins'; amount := 20; end if;
  else outcome := 'gift'; amount := 80 + floor(random() * 71)::int;
  end if;
  if outcome in ('coins', 'gift') then update profiles set coins = coins + amount where id = uid;
  elsif outcome = 'hammer' then update profiles set pending_hammers = pending_hammers + 1 where id = uid;
  elsif outcome = 'shield' then update profiles set shields = shields + 1 where id = uid;
  end if;
  insert into game_events (user_id, kind, detail) values (uid, 'spin', jsonb_build_object('outcome', outcome, 'amount', amount));
  return jsonb_build_object('ok', true, 'outcome', outcome, 'amount', amount);
end $$;

-- ---------- Use a hammer on a friend's town: a building stops working for 24 h ----------
create or replace function public.attack_friend(p_friend uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me record; target record; b record; reward int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into me from profiles where id = uid for update;
  if me.pending_hammers < 1 then return jsonb_build_object('ok', false, 'error', 'ไม่มีค้อน'); end if;
  if not are_friends(uid, p_friend) then return jsonb_build_object('ok', false, 'error', 'ไม่ใช่เพื่อน'); end if;
  perform ensure_town(p_friend);
  update profiles set pending_hammers = pending_hammers - 1 where id = uid;
  select * into target from profiles where id = p_friend for update;
  if target.shields > 0 then
    update profiles set shields = shields - 1 where id = p_friend;
    reward := 10;
    update profiles set coins = coins + reward where id = uid;
    insert into game_events (user_id, target_id, kind, detail) values (uid, p_friend, 'attack', jsonb_build_object('result', 'blocked', 'reward', reward));
    return jsonb_build_object('ok', true, 'result', 'blocked', 'reward', reward, 'friend', target.display_name);
  end if;
  select * into b from town_buildings where user_id = p_friend and level > 0 and (disabled_until is null or disabled_until < now())
    order by random() limit 1;
  reward := 40;
  update profiles set coins = coins + reward where id = uid;
  if b.slot is null then
    insert into game_events (user_id, target_id, kind, detail) values (uid, p_friend, 'attack', jsonb_build_object('result', 'empty', 'reward', reward));
    return jsonb_build_object('ok', true, 'result', 'empty', 'reward', reward, 'friend', target.display_name);
  end if;
  update town_buildings set disabled_until = now() + interval '24 hours' where user_id = p_friend and slot = b.slot;
  insert into game_events (user_id, target_id, kind, detail) values (uid, p_friend, 'attack', jsonb_build_object('result', 'hit', 'slot', b.slot, 'reward', reward));
  return jsonb_build_object('ok', true, 'result', 'hit', 'slot', b.slot, 'reward', reward, 'friend', target.display_name);
end $$;

grant execute on function public.add_points(int, text), public.redeem_friend_code(text), public.get_friends(), public.my_town(),
  public.upgrade_building(text), public.spin_wheel(), public.attack_friend(uuid) to authenticated;
revoke execute on function public.add_points(int, text), public.redeem_friend_code(text), public.get_friends(), public.my_town(),
  public.upgrade_building(text), public.spin_wheel(), public.attack_friend(uuid) from anon;
