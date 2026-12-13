-- ============================================================
-- PIXEL GRIDIRON ONLINE H2H - COMPLETE DATABASE SETUP
-- Run once in the Supabase SQL Editor; the whole paste is one transaction.
-- Repairs Part 1 (friends table shape + missing GRANTs), then adds Parts 2, 3, 4.
-- Safe to run again if anything fails: nothing is half-applied.
-- ============================================================

-- ============================================================
-- MISSING GRANTS FROM PART 1 (profiles)
-- ============================================================
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ============================================================
-- PART 1 REPAIR: FRIENDS TABLE SHAPE
-- An older build made public.friends with owner_id / friend_id columns. The game
-- client reads a, b, status, requested_by, and the challenges policy below matches
-- on a and b. If the old shape is there it is replaced once here; requests in it
-- could never be read by this client, so they are dropped with it.
-- A correct friends table (the a/b shape) is left alone; its policies are re-made.
-- ============================================================
do $$
begin
  if exists (select 1 from information_schema.tables
             where table_schema = 'public' and table_name = 'friends')
     and not exists (select 1 from information_schema.columns
                     where table_schema = 'public' and table_name = 'friends' and column_name = 'a') then
    drop table public.friends;
  end if;
end $$;

create table if not exists public.friends (
  a            uuid not null references auth.users(id) on delete cascade,
  b            uuid not null references auth.users(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending', 'accepted')),
  requested_by uuid not null,
  created_at   timestamptz not null default now(),
  primary key (a, b),
  check (a < b),
  check (requested_by in (a, b))
);
alter table public.friends enable row level security;
drop policy if exists "see own friendships" on public.friends;
create policy "see own friendships" on public.friends for select to authenticated using (auth.uid() in (a, b));
drop policy if exists "send a request" on public.friends;
create policy "send a request" on public.friends for insert to authenticated with check (requested_by = auth.uid() and status = 'pending');
drop policy if exists "accept a request" on public.friends;
create policy "accept a request" on public.friends for update to authenticated using (auth.uid() in (a, b) and auth.uid() <> requested_by) with check (status = 'accepted');
drop policy if exists "remove a friend" on public.friends;
create policy "remove a friend" on public.friends for delete to authenticated using (auth.uid() in (a, b));
revoke update on public.friends from authenticated, anon;
grant select on public.friends to authenticated;
grant insert, update (status), delete on public.friends to authenticated;

-- ============================================================
-- PART 2: CHALLENGES
-- ============================================================
create table if not exists public.challenges (
  id         uuid primary key default gen_random_uuid(),
  from_id    uuid not null references auth.users(id) on delete cascade,
  to_id      uuid not null references auth.users(id) on delete cascade,
  from_team  int  not null check (from_team between 0 and 63),
  to_team    int  check (to_team between 0 and 63),
  qlen       int  not null check (qlen in (120, 180, 300)),
  status     text not null default 'sent' check (status in ('sent', 'accepted', 'declined', 'cancelled', 'expired', 'started')),
  offer      text, answer text, offer_ice jsonb, answer_ice jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (from_id <> to_id),
  check (status in ('sent', 'declined', 'cancelled', 'expired') or to_team is not null)
);
alter table public.challenges enable row level security;
create index if not exists challenges_to on public.challenges (to_id, status, created_at);
drop policy if exists "players see their challenges" on public.challenges;
create policy "players see their challenges" on public.challenges for select to authenticated using (auth.uid() in (from_id, to_id));
drop policy if exists "challenge a friend" on public.challenges;
create policy "challenge a friend" on public.challenges for insert to authenticated with check (
  from_id = auth.uid() and status = 'sent' and to_team is null and answer is null and answer_ice is null
  and exists (select 1 from public.friends f where f.status = 'accepted' and f.a = least(from_id, to_id) and f.b = greatest(from_id, to_id)));
drop policy if exists "players update their challenges" on public.challenges;
create policy "players update their challenges" on public.challenges for update to authenticated using (auth.uid() in (from_id, to_id)) with check (auth.uid() in (from_id, to_id));

create or replace function public.challenges_guard() returns trigger language plpgsql as $$
begin
  if new.id <> old.id or new.from_id <> old.from_id or new.to_id <> old.to_id or new.from_team <> old.from_team
     or new.qlen <> old.qlen or new.created_at <> old.created_at then
    raise exception 'that part of a challenge cannot change';
  end if;
  if auth.uid() = old.to_id then
    if new.offer is distinct from old.offer or new.offer_ice is distinct from old.offer_ice then raise exception 'not your side'; end if;
    if new.to_team is distinct from old.to_team and old.status <> 'sent' then raise exception 'team already picked'; end if;
    if new.status <> old.status and not (old.status = 'sent' and new.status in ('accepted', 'declined')) then raise exception 'not allowed'; end if;
  elsif auth.uid() = old.from_id then
    if new.answer is distinct from old.answer or new.answer_ice is distinct from old.answer_ice or new.to_team is distinct from old.to_team then raise exception 'not your side'; end if;
    if new.status <> old.status and not ((old.status = 'sent' and new.status in ('cancelled', 'expired'))
       or (old.status = 'accepted' and new.status in ('started', 'cancelled'))) then raise exception 'not allowed'; end if;
  else
    raise exception 'not your challenge';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists challenges_guard on public.challenges;
create trigger challenges_guard before update on public.challenges for each row execute function public.challenges_guard();

-- GRANTS for challenges
grant select on public.challenges to anon, authenticated;
grant insert, update on public.challenges to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ============================================================
-- PART 3: LIVE GAMES (PRIVATE REALTIME CHANNEL)
-- ============================================================
-- Run this, THEN go to Supabase Dashboard → Realtime → Settings → turn OFF "Allow public access"
drop policy if exists "h2h players read" on realtime.messages;
create policy "h2h players read" on realtime.messages for select to authenticated using (
  realtime.topic() like 'h2h-%' and exists (
    select 1 from public.challenges c
    where c.id::text = substr(realtime.topic(), 5) and auth.uid() in (c.from_id, c.to_id)
  )
);
drop policy if exists "h2h players send" on realtime.messages;
create policy "h2h players send" on realtime.messages for insert to authenticated with check (
  realtime.topic() like 'h2h-%' and exists (
    select 1 from public.challenges c
    where c.id::text = substr(realtime.topic(), 5) and auth.uid() in (c.from_id, c.to_id)
  )
);

-- ============================================================
-- PART 4: MATCH REPORTS & H2H RECORDS
-- ============================================================
create table if not exists public.match_reports (
  match_id    uuid not null,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  opp_id      uuid not null,
  my_score    int not null check (my_score between 0 and 500),
  their_score int not null check (their_score between 0 and 500),
  outcome     text not null check (outcome in ('win', 'loss', 'draw')),
  quit        boolean not null default false,
  disconnect  boolean not null default false,
  finalized   boolean not null default false,
  created_at  timestamptz not null default now(),
  primary key (match_id, user_id),
  check (user_id <> opp_id)
);
alter table public.match_reports enable row level security;
drop policy if exists "see own match reports" on public.match_reports;
create policy "see own match reports" on public.match_reports for select to authenticated using (auth.uid() = user_id);
revoke insert, update, delete on public.match_reports from authenticated, anon;
grant select on public.match_reports to authenticated;

create table if not exists public.h2h_records (
  user_id     uuid not null references auth.users(id) on delete cascade,
  opp_id      uuid not null references auth.users(id) on delete cascade,
  w           int not null default 0 check (w >= 0),
  l           int not null default 0 check (l >= 0),
  d           int not null default 0 check (d >= 0),
  disconnects int not null default 0 check (disconnects >= 0),
  primary key (user_id, opp_id)
);
alter table public.h2h_records enable row level security;
drop policy if exists "see own online record" on public.h2h_records;
create policy "see own online record" on public.h2h_records for select to authenticated using (auth.uid() = user_id);
revoke insert, update, delete on public.h2h_records from authenticated, anon;
grant select on public.h2h_records to authenticated;

create or replace function public.h2h_finalize(p_match uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  chal uuid;
  r record;
  o record;
  r_dc int := 0;
  o_dc int := 0;
begin
  select from_id into chal from public.challenges where id = p_match;
  select * into r from public.match_reports where match_id = p_match and user_id = coalesce(chal, auth.uid());
  if r is null then select * into r from public.match_reports where match_id = p_match order by created_at, user_id limit 1; end if;
  if r is null then return; end if;
  select * into o from public.match_reports where match_id = p_match and user_id <> r.user_id order by created_at, user_id limit 1;

  if o is null then
    -- one report only: a draw, and the player who never reported is charged a disconnect
    insert into public.h2h_records as h (user_id, opp_id, w, l, d, disconnects)
    values
      (r.user_id, r.opp_id, 0, 0, 1, 0),
      (r.opp_id, r.user_id, 0, 0, 1, 1)
    on conflict (user_id, opp_id) do update set
      d = h.d + excluded.d, disconnects = h.disconnects + excluded.disconnects;
    return;
  end if;

  -- a lone "they disconnected" report that lands after the other player's report is charged;
  -- two disconnect reports (the link itself broke) charge nobody
  if r.disconnect and not o.disconnect and r.created_at > o.created_at then r_dc := 1; end if;
  if o.disconnect and not r.disconnect and o.created_at > r.created_at then o_dc := 1; end if;

  -- the referee's report wins any disagreement; records mirror each other
  insert into public.h2h_records as h (user_id, opp_id, w, l, d, disconnects)
  values
    (r.user_id, r.opp_id, (r.outcome = 'win')::int, (r.outcome = 'loss')::int, (r.outcome = 'draw')::int, r_dc),
    (o.user_id, o.opp_id, (r.outcome = 'loss')::int, (r.outcome = 'win')::int, (r.outcome = 'draw')::int, o_dc)
  on conflict (user_id, opp_id) do update set
    w = h.w + excluded.w, l = h.l + excluded.l, d = h.d + excluded.d,
    disconnects = h.disconnects + excluded.disconnects;
end $$;
revoke all on function public.h2h_finalize(uuid) from public, anon, authenticated;

create or replace function public.h2h_report(
  p_match uuid, p_opp uuid, p_my int, p_their int,
  p_outcome text, p_quit boolean, p_disconnect boolean
) returns void language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  reports int;
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_match is null or p_opp is null or p_opp = me then raise exception 'bad match'; end if;
  if p_outcome not in ('win', 'loss', 'draw') then raise exception 'bad outcome'; end if;

  -- a report has to come from a real challenge between the two players
  if not exists (
    select 1 from public.challenges
    where id = p_match and me in (from_id, to_id) and p_opp in (from_id, to_id)
  ) then raise exception 'not your match'; end if;

  insert into public.match_reports (match_id, user_id, opp_id, my_score, their_score, outcome, quit, disconnect)
  values (p_match, me, p_opp, p_my, p_their, p_outcome, coalesce(p_quit, false), coalesce(p_disconnect, false))
  on conflict (match_id, user_id) do nothing;

  select count(*) into reports from public.match_reports where match_id = p_match and user_id in (me, p_opp);
  if reports < 2 then return; end if;

  -- only one call may write the records for this match
  update public.match_reports set finalized = true where match_id = p_match and finalized = false;
  if not found then return; end if;

  perform public.h2h_finalize(p_match);
end $$;
revoke all on function public.h2h_report(uuid, uuid, int, int, text, boolean, boolean) from public, anon;
grant execute on function public.h2h_report(uuid, uuid, int, int, text, boolean, boolean) to authenticated;

-- Settle this player's matches that still have only one report after ten minutes.
create or replace function public.h2h_settle()
returns int language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  m record;
  done int := 0;
begin
  if me is null then raise exception 'sign in first'; end if;
  for m in
    select distinct match_id from public.match_reports
    where (user_id = me or opp_id = me) and finalized = false
      and created_at < now() - interval '10 minutes'
  loop
    update public.match_reports set finalized = true where match_id = m.match_id and finalized = false;
    if found then
      perform public.h2h_finalize(m.match_id);
      done := done + 1;
    end if;
  end loop;
  return done;
end $$;
revoke all on function public.h2h_settle() from public, anon;
grant execute on function public.h2h_settle() to authenticated;