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
