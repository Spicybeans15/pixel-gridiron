# Turning on the online leaderboard

The daily challenge leaderboard uses a free [Supabase](https://supabase.com) project for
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
```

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
