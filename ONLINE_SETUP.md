# Turning on the online leaderboard

The online leaderboards (the daily challenge, plus all-time boards for Red Zone Rush, Hail Mary,
the two-minute drill, kicking, QB accuracy, the 40-yard dash and franchise titles) use a free [Supabase](https://supabase.com) project for
accounts (email + password) and scores. GitHub Pages only serves files, so it can't store
accounts by itself. Until you do this, the game works normally and the LEADERBOARD screen
says it isn't connected.

## 1. Create the project

1. Sign up at https://supabase.com and click **New project**. Any name and region; pick a
   strong database password (you won't need it in the game).
2. When it's ready, open **Project Settings** and copy:
   - the **Project URL** (under **Data API**; looks like `https://abcdefghijkl.supabase.co`)
   - the **publishable** key (under **API Keys**; starts with `sb_publishable_`). Older projects
     show a **legacy anon** key starting `eyJ...` instead; that works too.
   - Never use the **secret** or **service_role** key in the game.

## 2. Create the scores table

Open **SQL Editor → New query**, paste this, and click **Run**:

```sql
create table public.daily_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  name text not null check (char_length(name) between 2 and 16),
  score integer not null check (score between 0 and 100000),
  won boolean not null default false,
  goal boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, day)
);

alter table public.daily_scores enable row level security;

-- anyone can read the board; players can only add or change their own row
create policy "read scores"   on public.daily_scores for select using (true);
create policy "insert own"    on public.daily_scores for insert with check (auth.uid() = user_id);
create policy "update own"    on public.daily_scores for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- all-time bests for the arcade boards: one row per player per mode
create table public.arcade_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mode text not null check (mode in ('rz', 'hail', 'drill', 'kick', 'qb', 'dash', 'titles')),
  name text not null check (char_length(name) between 2 and 16),
  score integer not null,
  created_at timestamptz not null default now(),
  unique (user_id, mode),
  -- each mode has a realistic range, so obviously fake scores are refused
  check (case mode
    when 'rz'     then score between 1 and 300     -- points in one Red Zone Rush
    when 'hail'   then score between 1 and 500     -- Hail Mary streak
    when 'drill'  then score between 1 and 10000   -- two-minute drill score
    when 'kick'   then score between 1 and 99      -- longest field goal (yards)
    when 'qb'     then score between 1 and 20      -- QB accuracy points
    when 'dash'   then score between 350 and 1500  -- 40-yard dash in hundredths of a second
    when 'titles' then score between 1 and 200     -- championships with one franchise
  end)
);

alter table public.arcade_scores enable row level security;

create policy "read arcade"        on public.arcade_scores for select using (true);
create policy "insert own arcade"  on public.arcade_scores for insert with check (auth.uid() = user_id);
create policy "update own arcade"  on public.arcade_scores for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- newer projects don't open new tables to the API by default: let everyone read,
-- and signed-in players add and update (the policies above still limit them to their own rows)
grant select on public.daily_scores, public.arcade_scores to anon, authenticated;
grant insert, update on public.daily_scores, public.arcade_scores to authenticated;
grant usage, select on all sequences in schema public to authenticated;
```

### Cloud saves (franchises on every device)

Run this too, so signed-in players can keep their 3 franchise slots in their account. Each
player can only ever see and change their own saves.

```sql
create table public.franchise_saves (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  slot smallint not null check (slot between 1 and 3),
  saved bigint not null,
  deleted boolean not null default false,
  meta jsonb,
  data text check (data is null or char_length(data) < 4000000),
  primary key (user_id, slot)
);

alter table public.franchise_saves enable row level security;

create policy "own saves only" on public.franchise_saves for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.franchise_saves to authenticated;
```

### Cloud saves for College Mode and Career Mode

Run this to let signed-in players keep their 5 College Mode and 5 Career Mode slots in their
account. It works like `franchise_saves`, with one extra `mode` column, and each player can
only ever see and change their own saves.

```sql
create table public.mode_saves (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mode text not null check (mode in ('coach', 'career')),  -- 'coach' = College Mode
  slot smallint not null check (slot between 1 and 5),
  saved bigint not null,                                   -- last save time (ms), newest copy wins
  deleted boolean not null default false,                  -- deleted on one device = deleted everywhere
  meta jsonb,                                              -- the slot card: name, team, colors
  data text check (data is null or char_length(data) < 4000000),
  primary key (user_id, mode, slot)
);

alter table public.mode_saves enable row level security;

create policy "own mode saves only" on public.mode_saves for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.mode_saves to authenticated;
```

Already set up the daily board before? Run only the `arcade_scores` part (from
`create table public.arcade_scores` down).

## 3. Email settings

In **Authentication → Sign In / Providers → Email**, email sign-up is on by default.
"Confirm email" is also on by default: new players get a confirmation link before they can
sign in, which is recommended. In **Authentication → URL Configuration**, set the
**Site URL** to `https://spicybeans15.github.io/pixel-gridiron/` so confirmation and
password-reset links come back to the game.

Supabase's built-in email sender is rate-limited and meant for testing. For a real
audience, add your own SMTP sender under **Authentication → Emails → SMTP Settings**.

## 4. Connect the game

Edit `js/online-config.js`:

```js
window.PG_ONLINE = {
  url: 'https://abcdefghijkl.supabase.co',
  anonKey: 'sb_publishable_...',
};
```

Commit and push. The publishable (anon) key is designed to be public; the row-level security rules
above are what protect the data. **Never** put the `service_role` key in the game.

## Notes

- Passwords are stored and checked by Supabase Auth (hashed). The game only keeps the
  login session tokens in the browser's local storage.
- Only the leaderboard name is shown publicly, never the email.
- Scores are sent by the player's browser, so a determined player could post a fake score.
  The table limits scores to 0–100,000 and one row per player per day. If cheating becomes
  a problem, scores would need to be checked on a server.
- Collecting emails means you're responsible for them: consider a short privacy note, and
  if kids play, check the rules where you live (for example COPPA in the US).

### Daily ranked/practice, weekly ladder

Pixel Gridiron 1.19 posts only your **first** finished Daily Challenge each day (later runs are
practice and stay on your device), and adds a weekly ladder board. Run this in **SQL Editor →
New query** to turn both on. Until you do, the game keeps scores on each player's device and
shows "ONLINE BOARD NOT SET UP YET".

```sql
-- which attempt of the day a daily row came from (the game posts attempt 1 only)
alter table public.daily_scores add column if not exists attempt smallint not null default 1 check (attempt between 1 and 50);

-- one row per player per week: the weekly ladder
create table if not exists public.weekly_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week date not null,
  name text not null check (char_length(name) between 2 and 16),
  score integer not null check (score between 0 and 100000),
  created_at timestamptz not null default now(),
  unique (user_id, week)
);

alter table public.weekly_scores enable row level security;

create policy "read weekly"        on public.weekly_scores for select using (true);
create policy "insert own weekly"  on public.weekly_scores for insert with check (auth.uid() = user_id);
create policy "update own weekly"  on public.weekly_scores for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select on public.weekly_scores to anon, authenticated;
grant insert, update on public.weekly_scores to authenticated;
grant usage, select on all sequences in schema public to authenticated;
```

### New arcade boards

Pixel Gridiron 1.20 adds BACKYARD 7s, TUG OF WAR and 3 TRIES FOR 20 (plus room for the drills
that come later). Run this so the arcade board accepts the new modes. Until you do, those
scores stay on each player's device and the board shows "ONLINE BOARD NOT SET UP YET".

```sql
alter table public.arcade_scores drop constraint if exists arcade_scores_mode_check;
alter table public.arcade_scores add constraint arcade_scores_mode_check check (mode in (
  'rz', 'hail', 'drill', 'kick', 'qb', 'dash', 'titles',
  'backyard7', 'tugofwar', 'three20',
  'knockout', 'goalline', 'puntpin', 'gauntlet', 'hands', 'returnduel', 'combine'
));
```

## Online head to head, part 1: friends

Paste this once in the Supabase SQL editor, then press RUN. It adds friends for online head to head:
a public profile for each signed-in player (their leaderboard name, when they were last online, which
game version they run) and the friend list. Players can only change their own profile, only send
requests as themselves, and only the person who received a request can accept it.

If an earlier build of this section left a `friends` table with `owner_id` and `friend_id`
columns, that table no longer matches the game client. Run the repair block at the top of
`ONLINE_H2H_COMPLETE.sql` once; it replaces that table with the shape below.

```sql
-- Online head to head, part 1: profiles and friends
create table if not exists public.profiles (
  user_id   uuid primary key references auth.users(id) on delete cascade,
  name      text not null check (char_length(name) between 2 and 16),
  last_seen timestamptz not null default now(),
  version   text not null default '',
  state     text not null default 'menu' check (state in ('menu', 'game'))
);
alter table public.profiles enable row level security;
create policy "profiles readable when signed in" on public.profiles for select to authenticated using (true);
create policy "insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = user_id);
create policy "update own profile" on public.profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists profiles_lname on public.profiles (lower(name));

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
create policy "see own friendships" on public.friends for select to authenticated using (auth.uid() in (a, b));
create policy "send a request" on public.friends for insert to authenticated with check (requested_by = auth.uid() and status = 'pending');
create policy "accept a request" on public.friends for update to authenticated using (auth.uid() in (a, b) and auth.uid() <> requested_by) with check (status = 'accepted');
create policy "remove a friend" on public.friends for delete to authenticated using (auth.uid() in (a, b));
revoke update on public.friends from authenticated, anon;
grant update (status) on public.friends to authenticated;
```

## Online head to head, part 2: challenges

Paste this once in the Supabase SQL editor, then press RUN. It adds challenges between friends; part 3 uses
the same table to connect the two games. Only friends can be challenged, only the challenged player can
accept or decline, only the challenger can cancel, and nobody can change the other side's choices.

```sql
-- Online head to head, part 2: challenges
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
create policy "players see their challenges" on public.challenges for select to authenticated using (auth.uid() in (from_id, to_id));
create policy "challenge a friend" on public.challenges for insert to authenticated with check (
  from_id = auth.uid() and status = 'sent' and to_team is null and answer is null and answer_ice is null
  and exists (select 1 from public.friends f where f.status = 'accepted' and f.a = least(from_id, to_id) and f.b = greatest(from_id, to_id)));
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
```

## Online head to head, part 3: live games

Paste this once in the Supabase SQL editor, then press RUN. It lets the two players of a match join
a private Realtime channel, `h2h-<challenge id>`. That channel is only the fallback when a direct
connection cannot be made; normal games go straight between the two browsers. Then open
**Realtime → Settings** and turn **OFF** "Allow public access", so a private channel can only be
joined by the two signed-in players in that challenge.

A direct connection lets each player's browser see the other's IP address. You only ever connect to
accepted friends.

```sql
-- Online head to head, part 3: the private fallback channel
create policy "h2h players read" on realtime.messages for select to authenticated using (
  realtime.topic() like 'h2h-%' and exists (
    select 1 from public.challenges c
    where c.id::text = substr(realtime.topic(), 5) and auth.uid() in (c.from_id, c.to_id)
  )
);
create policy "h2h players send" on realtime.messages for insert to authenticated with check (
  realtime.topic() like 'h2h-%' and exists (
    select 1 from public.challenges c
    where c.id::text = substr(realtime.topic(), 5) and auth.uid() in (c.from_id, c.to_id)
  )
);
```

## Online head to head, part 4: records

Paste this once in the Supabase SQL editor, then press RUN. Each player reports the final score. When
both reports are in, a database function writes the win, loss, draw and disconnect totals for both
players. If the two reports disagree, the challenger's report (the game that ran the match) is the
one recorded. A match where only one player ever reports is settled as a draw ten minutes later, and
the player who never reported is charged a disconnect; the friends list does that settling the next
time it loads records. Players can read their own records but cannot write them directly.

```sql
-- Online head to head, part 4: results and records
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
create policy "see own match reports" on public.match_reports for select to authenticated using (auth.uid() = user_id);
revoke insert, update, delete on public.match_reports from authenticated, anon;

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
```

