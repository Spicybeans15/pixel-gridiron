# Online Head to Head, Part 2: Challenges — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A player picks an online friend, chooses a team and quarter length, and sends a challenge; the friend gets a pop-up on any menu screen, picks a team and accepts or declines; when accepted, both players land on a "match ready" screen that part 3 will turn into the live game.

**Architecture:** New add-on `js/extras85.js` (challenge data calls, the challenger's setup and waiting pop-ups, the receiver's overlay, the ready hook). It reuses part 1's `x84Ready`, `x84Me`, `x84Friends` and `X84`. One new table `challenges`, guarded by row-level security plus a trigger that decides who may change which column, pasted by the owner from `ONLINE_SETUP.md`.

**Tech Stack:** Plain browser JS, Supabase REST via `x17Api`, in-page test harness.

**Spec:** `docs/superpowers/specs/2026-12-12-online-head-to-head-design.md` (build-order part 2 of 4). Part 1 plan: `docs/superpowers/plans/2026-12-12-online-h2h-1-friends.md`.

## Global Constraints

- Only the publishable key. Players not signed in send nothing.
- A challenge can only go to an accepted friend who is online, on a menu (`state` `menu`), and on the same game version (`GAME_VERSION_STR`). Mismatch message: `NAME is on version X and you're on Y. Whoever is behind should refresh the page.`
- Quarter lengths: 2, 3 or 5 minutes (`qlen` 120, 180, 300 seconds), default 3.
- Team picker shows only city, name and colors (from `TEAM_DATA`), never OVR. Teams are stored as their index in `TEAM_DATA`.
- Unanswered challenges expire after 60 s.
- Incoming challenges are checked every 5 s only while signed in, set up, and not in a game (`x83Cur() !== 'game'`). The challenger polls its own challenge every 1 s while waiting.
- Menu look and HTML symbols only ◀ ▶ ▲ ▼ ✕ ✓ ★ ·. No emoji.
- Tests never touch the real Supabase project (fake `x17Api` / `x17Fresh` as in `tests/d1.js`).

## Rulings made while planning

- **The handshake columns** (`offer`, `answer`, `offer_ice`, `answer_ice`) are created now with the rest of the table, so the owner pastes one block for parts 2 and 3. Part 3 only writes them.
- **The receiver's pop-up is its own overlay** (`#x85inc`), not `#modal`, so it never wipes a pop-up the player already has open.
- **Leaving the waiting pop-up** (CANCEL or ✕) cancels the challenge. A closed tab can't cancel; the receiver drops it at 60 s by age.
- **Both players challenging each other at once:** each sees the other's challenge; accepting it cancels your own outgoing one.
- **Expiry race:** the challenger marks its challenge `expired` with a PATCH filtered on `status=eq.sent`, then reads the row again; if the friend accepted in the meantime, the match goes ahead.
- **Part 2 ends at a ready screen:** `x85OnMatch(ch, side)` shows "MATCH READY" with both names, teams and the quarter length, plus "Live online games arrive in the next update." Part 3 replaces `x85OnMatch`.

## Review Focus

1. A challenge arrives while the receiver is in a game → nothing shows during the game; after the game it shows only if it is still under 60 s old (test in Task 4).
2. Both friends challenge each other at the same moment → no stuck waiting screen; accepting one cancels the other (test in Task 4).
3. The friend accepts in the last second while the challenger's 60 s runs out → both reach the ready screen, not "expired" on one side and "ready" on the other (test in Task 3).
4. Version mismatch, friend offline, or friend in a game → CHALLENGE is disabled with the reason as its tooltip, and sending is refused (test in Task 2).
5. A row edited by hand through the API (a player trying to change the other side's team, accept their own challenge, or revive an expired one) → refused by the database (checked by reading the SQL in Task 1; the reviewer must check the trigger).

---

### Task 1: Setup SQL for challenges

**Files:**
- Modify: `ONLINE_SETUP.md` (append)
- Test: `tests/d2.js` (create)

**Interfaces:**
- Produces: `public.challenges(id uuid, from_id, to_id, from_team int, to_team int, qlen int, status text, offer text, answer text, offer_ice jsonb, answer_ice jsonb, created_at, updated_at)`.

- [ ] **Step 1: Write the failing test** `tests/d2.js`:

```js
// v1.50 online head to head, part 2: challenges
test('setup guide has the part 2 SQL: challenges, RLS, guard trigger, no secrets', async t => {
  const md = await (await fetch('ONLINE_SETUP.md?' + Date.now())).text();
  const p2 = md.split('## Online head to head, part 2')[1] || '';
  t.ok(p2, 'section heading');
  t.ok(p2.includes('create table if not exists public.challenges'), 'table');
  t.ok(p2.includes('alter table public.challenges enable row level security'), 'RLS');
  t.ok(/create trigger challenges_guard before update on public\.challenges/.test(p2), 'guard trigger');
  t.ok(/f\.status = 'accepted'/.test(p2), 'only friends can be challenged');
  t.ok(!/service_role|sb_secret_/i.test(p2), 'no secret keys');
});
```

- [ ] **Step 2: Run, watch it fail** — muted test tab: `await runTest('tests/d2.js')`. Expected: fails on `section heading`.
- [ ] **Step 3: Append** a section `## Online head to head, part 2: challenges` with a two-line intro ("Paste once, press RUN. Adds challenges between friends; part 3 uses the same table to connect the two games.") and exactly:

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

- [ ] **Step 4: Run** — Expected: pass.
- [ ] **Step 5: Commit** — `Online H2H: setup SQL for challenges`

---

### Task 2: Challenge data layer and the CHALLENGE button

**Files:**
- Create: `js/extras85.js`; Modify: `index.html` (script tag after `extras84.js`), `js/extras84.js` (the CHALLENGE button)
- Test: `tests/d2.js`

**Interfaces:**
- Consumes: `x84Ready()`, `x84Me()`, `x84Friends()` (friend objects `{id, name, tag, status, online, state, version}`), `X84`, `x84Reset()`, `x17Api`.
- Produces:
  - `X85 = {out: null, poll: null, incPoll: null, inc: null, seen: {}}`.
  - `x85CanChallenge(f) → {ok: bool, why: string}` (sync) — `why` is `'NAME is offline.'`, `'NAME is in a game.'`, the version message from Global Constraints, or `''`.
  - `x85Send(toId, team, qlen) → challenge row` — POST `/rest/v1/challenges` body `{from_id: me, to_id, from_team: team, qlen}` with `prefer: 'return=representation'`; returns the first row.
  - `x85Get(id) → row | null`.
  - `x85Incoming() → row | null` — GET `challenges?to_id=eq.<me>&status=eq.sent&order=created_at.desc&limit=5`, first row whose age by `created_at` is under 60 000 ms and whose id is not in `X85.seen`.
  - `x85Answer(id, accept, team)` — PATCH `challenges?id=eq.<id>&status=eq.sent`, body `{status: 'accepted', to_team: team}` or `{status: 'declined'}`, `prefer: 'return=representation'`; returns the updated row or `null` if nothing matched (already cancelled or expired).
  - `x85Close(id, status)` — PATCH `challenges?id=eq.<id>&status=eq.sent` body `{status}` (`'cancelled'` or `'expired'`).
  - In `extras84.js`, the FRIENDS row's CHALLENGE button becomes `data-act="x85Chal" data-id="<id>"`, disabled when `!x85CanChallenge(f).ok`, with `title` = the reason.

- [ ] **Step 1: Write the failing tests** — append to `tests/d2.js` (reuse the `d1Fake` helper by copying it into `d2.js` under the name `d2Fake`, same body):

```js
const ME = '22222222-0000-0000-0000-000000000000', LO = '11111111-0000-0000-0000-000000000000';
const fr = o => Object.assign({ id: LO, name: 'ZED', tag: '#1111', status: 'friend', online: true, state: 'menu', version: GAME_VERSION_STR }, o);
test('who can be challenged', async t => {
  t.ok(x85CanChallenge(fr()).ok, 'online, menu, same version');
  t.ok(!x85CanChallenge(fr({ online: false })).ok && /offline/.test(x85CanChallenge(fr({ online: false })).why), 'offline');
  t.ok(/in a game/.test(x85CanChallenge(fr({ state: 'game' })).why), 'in a game');
  const v = x85CanChallenge(fr({ version: '0.01' }));
  t.ok(!v.ok && v.why.includes('0.01') && v.why.includes(GAME_VERSION_STR) && /refresh/.test(v.why), 'version mismatch');
});
test('send, read, incoming filters old and seen, answer only while sent', async t => {
  const now = Date.now(), iso = ms => new Date(now - ms).toISOString();
  const f = d2Fake({ me: ME, answer: (p, o) => (o.method || 'GET') === 'POST' ? [{ id: 'c1', status: 'sent' }]
    : (o.method || 'GET') === 'PATCH' ? (/c-gone/.test(p) ? [] : [{ id: 'c2', status: 'accepted', to_team: 4 }])
    : [{ id: 'old', created_at: iso(70000) }, { id: 'c2', created_at: iso(5000) }] });
  const r = await x85Send(LO, 3, 180);
  const post = f.calls.find(c => c.method === 'POST');
  t.ok(r.id === 'c1' && post.body.from_id === ME && post.body.to_id === LO && post.body.from_team === 3 && post.body.qlen === 180, 'send');
  t.ok((await x85Incoming()).id === 'c2', 'skips 70 s old');
  X85.seen.c2 = true; t.ok(await x85Incoming() === null, 'skips seen'); delete X85.seen.c2;
  t.ok((await x85Answer('c2', true, 4)).status === 'accepted', 'accept');
  t.ok(f.calls.some(c => c.method === 'PATCH' && /status=eq\.sent/.test(c.path) && c.body.to_team === 4), 'only while sent');
  t.ok(await x85Answer('c-gone', true, 4) === null, 'too late returns null');
  f.restore();
});
test('CHALLENGE button follows who can be challenged', async t => {
  const f = d2Fake({ me: ME, answer: p => /friends\?/.test(p) ? [{ a: LO, b: ME, status: 'accepted', requested_by: LO }] : [{ user_id: LO, name: 'ZED', last_seen: new Date().toISOString(), state: 'game', version: GAME_VERSION_STR }] });
  await x84Open(); const b = $('#modal [data-act="x85Chal"]');
  t.ok(b && b.disabled && /in a game/.test(b.title), 'disabled with reason');
  closeModal(); f.restore();
});
```

- [ ] **Step 2: Run, watch it fail** — Expected: `x85CanChallenge is not defined`.
- [ ] **Step 3: Implement** the Produces list.
- [ ] **Step 4: Run** `d2`, `d1`, `lint`, `smoke` — Expected: all pass.
- [ ] **Step 5: Commit** — `Online H2H: challenge data layer`

---

### Task 3: Sending a challenge and waiting

**Files:** Modify `js/extras85.js`, `css/franchise.css`; Test `tests/d2.js`

**Interfaces:**
- Consumes: Task 2.
- Produces:
  - Click `x85Chal` → `x85Setup(friendId)`: pop-up (`.x85pop`) `CHALLENGE NAME`, team picker (`select#x85Team`, one option per `TEAM_DATA` entry, text `CITY NAME`, default the player's last pick stored with `xSave('pg_x85team', i)` / `xLoad`), quarter picker (`select#x85Q`: 2, 3 (selected), 5 minutes), SEND CHALLENGE (`x85Go`) and BACK (`x84Open`).
  - `x85Go()` → `x85Send(...)` → `x85Wait(row, friend)`: pop-up `WAITING FOR NAME...` with a seconds counter from 60 and CANCEL (`x85Cancel`). `X85.out = {id, friend, t0: Date.now()}`; `X85.poll` every 1 000 ms runs `x85WaitTick()`.
  - `x85WaitTick()`: reads the row. `accepted` → stop polling, `x85OnMatch(row, 'home')`. `declined` → `NAME said no this time.` + BACK. `cancelled` → stop. At 60 s still `sent` → `x85Close(id, 'expired')`, read again: `accepted` → `x85OnMatch(row, 'home')`, else `NAME didn't answer.` + BACK.
  - CANCEL, ✕, or any other pop-up replacing the waiting one → `x85Close(id, 'cancelled')` and stop polling (check `#modal .x85wait` each tick).
  - `x85OnMatch(row, side)` (part 2 version): pop-up `MATCH READY`, line `YOU (TEAM) vs NAME (TEAM) · N-MIN QUARTERS`, note `Live online games arrive in the next update.`, CLOSE. Part 3 replaces this function.

- [ ] **Step 1: Write the failing tests** — append:

```js
test('waiting: accepted goes to the ready screen', async t => {
  let row = { id: 'w1', status: 'sent', from_team: 0, to_team: null, qlen: 180, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: () => [row] });
  x85Wait(row, fr()); row = Object.assign({}, row, { status: 'accepted', to_team: 5 });
  await x85WaitTick();
  t.ok(/MATCH READY/.test($('#modal').textContent) && !X85.poll, 'ready, polling stopped');
  closeModal(); f.restore();
});
test('waiting: friend accepts in the last second, expiry still lets the match go ahead', async t => {
  let row = { id: 'w2', status: 'sent', from_team: 0, qlen: 180, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: (p, o) => { if (o.method === 'PATCH') { row = Object.assign({}, row, { status: 'accepted', to_team: 2 }); return []; } return [row]; } });
  x85Wait(row, fr()); X85.out.t0 = Date.now() - 61000;
  await x85WaitTick();
  t.ok(/MATCH READY/.test($('#modal').textContent), 'ready, not expired');
  closeModal(); f.restore();
});
test('waiting: closing the pop-up cancels the challenge', async t => {
  const row = { id: 'w3', status: 'sent', from_team: 0, qlen: 180, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: () => [row] });
  x85Wait(row, fr()); closeModal(); await x85WaitTick();
  t.ok(f.calls.some(c => c.method === 'PATCH' && c.body.status === 'cancelled') && !X85.poll, 'cancelled');
  f.restore();
});
test('setup pop-up: teams show no ratings, 3 minutes by default', async t => {
  x85Setup(LO);
  t.ok($('#x85Team').options.length === TEAM_DATA.length && !/\(\d+\)/.test($('#x85Team').textContent), 'teams without OVR');
  t.ok($('#x85Q').value === '180', '3-minute default'); closeModal();
});
```

- [ ] **Step 2: Run, watch it fail** — Expected: `x85Wait is not defined`.
- [ ] **Step 3: Implement** the Produces list (`x85Setup` finds the friend in `X84.list`).
- [ ] **Step 4: Run** `d2`, `d1`, `lint`, `smoke` — Expected: all pass.
- [ ] **Step 5: Commit** — `Online H2H: send a challenge and wait for an answer`

---

### Task 4: Receiving a challenge

**Files:** Modify `js/extras85.js`, `css/franchise.css`; Test `tests/d2.js`

**Interfaces:**
- Consumes: Tasks 2-3.
- Produces:
  - `x85IncTick()` — returns at once unless `x84Ready()` is `'ok'`, `x83Cur() !== 'game'`, and no `#x85inc` is showing; then `x85Incoming()`; if a row, look up the sender's name with one `profiles?user_id=eq.<from_id>&select=name` call and `x85ShowInc(row, name)`.
  - `X85.incPoll = setInterval(x85IncTick, 5000)` started at load.
  - `x85ShowInc(row, name)`: overlay `div#x85inc` (fixed, centered, above `#modal`) with `NAME CHALLENGES YOU · N-MIN QUARTERS`, a seconds counter from `60 - age`, `select#x85IncTeam` (same team list and saved default), ACCEPT (`x85Yes`) and DECLINE (`x85Nope`). At 0 s it removes itself and marks the id seen.
  - ACCEPT → `x85Answer(id, true, team)`; `null` → `That challenge isn't there any more.`; else if `X85.out` is waiting on the same friend, `x85Close(X85.out.id, 'cancelled')` and stop that wait; then `x85OnMatch(row, 'away')`. DECLINE → `x85Answer(id, false)`, mark seen, remove overlay.
  - CSS: `#x85inc` uses the menu card look (navy, gold frame), max-width `calc(100vw - 24px)`.

- [ ] **Step 1: Write the failing tests** — append:

```js
test('incoming: nothing during a game, shown on a menu', async t => {
  const row = { id: 'i1', from_id: LO, to_id: ME, status: 'sent', from_team: 1, qlen: 300, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: p => /challenges\?/.test(p) ? [row] : /profiles\?user_id=eq/.test(p) ? [{ name: 'ZED' }] : [] });
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 'game'));
  await x85IncTick(); t.ok(!$('#x85inc'), 'not during a game');
  screen('title'); await x85IncTick();
  t.ok($('#x85inc') && /ZED CHALLENGES YOU/.test($('#x85inc').textContent) && /5-MIN/.test($('#x85inc').textContent), 'shown on the title');
  $('#x85inc').remove(); f.restore();
});
test('incoming: accepting a friend you are also waiting on cancels your own challenge', async t => {
  const mine = { id: 'mine', status: 'sent', from_team: 0, qlen: 180, created_at: new Date().toISOString() };
  const theirs = { id: 'theirs', from_id: LO, to_id: ME, status: 'sent', from_team: 1, qlen: 180, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: (p, o) => o.method === 'PATCH' ? (/theirs/.test(p) ? [Object.assign({}, theirs, { status: 'accepted', to_team: 2 })] : []) : [mine] });
  x85Wait(mine, fr()); x85ShowInc(theirs, 'ZED'); $('#x85IncTeam').value = '2';
  $('#x85inc [data-act="x85Yes"]').click(); await new Promise(r => setTimeout(r, 60));
  t.ok(f.calls.some(c => c.method === 'PATCH' && /mine/.test(c.path) && c.body.status === 'cancelled'), 'own challenge cancelled');
  t.ok(!X85.poll && /MATCH READY/.test($('#modal').textContent) && !$('#x85inc'), 'ready');
  closeModal(); f.restore();
});
test('incoming: declining marks it seen and sends declined', async t => {
  const row = { id: 'i3', from_id: LO, to_id: ME, status: 'sent', from_team: 1, qlen: 180, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: () => [Object.assign({}, row, { status: 'declined' })] });
  x85ShowInc(row, 'ZED'); $('#x85inc [data-act="x85Nope"]').click(); await new Promise(r => setTimeout(r, 60));
  t.ok(f.calls.some(c => c.method === 'PATCH' && c.body.status === 'declined') && X85.seen.i3 && !$('#x85inc'), 'declined');
  f.restore();
});
```

- [ ] **Step 2: Run, watch it fail** — Expected: `x85IncTick is not defined`.
- [ ] **Step 3: Implement** the Produces list.
- [ ] **Step 4: Run** `d2`, `d1`, `lint`, `smoke`, `z14`; check by eye at desktop and 375 px (overlay fits, no sideways scroll).
- [ ] **Step 5: Publish** (after the final review) — full suite + `d1` + `d2`, `tools/bump-version.ps1`, `franchise.css?v=150`, patch note `{ v: 150, t: 'Online challenges', items: ['Challenge an online friend from ONLINE HEAD TO HEAD: pick your team and quarter length, and they get a pop-up to accept. Live online games come in the next update.'] }`, commit `v1.50: Online challenges (part 2 of online head to head)`, push.

## Owner steps after this part ships

1. Supabase → SQL editor → paste the "Online head to head, part 2" block from `ONLINE_SETUP.md` → RUN.
2. On two signed-in accounts that are friends, send a challenge and accept it; both should reach MATCH READY.
