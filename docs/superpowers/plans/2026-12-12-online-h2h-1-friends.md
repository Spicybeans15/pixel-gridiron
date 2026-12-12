# Online Head to Head, Part 1: Friends — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Signed-in players can open ONLINE from the title screen, add friends by leaderboard name, accept or decline requests, remove friends, and see who is online or in a game.

**Architecture:** One new add-on file `js/extras84.js` (data calls + ONLINE pop-up + title button + heartbeat), loaded last like every other add-on. It talks to Supabase through the existing `x17Api` / `x17Fresh` (publishable key + the player's own token). Two new tables (`profiles`, `friends`) with row-level security, created by SQL the owner pastes from `ONLINE_SETUP.md`.

**Tech Stack:** Plain browser JS, no build step; Supabase REST (PostgREST) via `fetch`; in-page test harness `tests/_harness.js`.

**Spec:** `docs/superpowers/specs/2026-12-12-online-head-to-head-design.md` (this plan is build-order part 1 of 4).

## Global Constraints

- Only the publishable key in `js/online-config.js` is ever used. Never a secret or service_role key.
- Players who are not signed in send nothing online. The offline game must not slow down or break.
- Until the owner has run the SQL, ONLINE shows "Online play isn't set up yet" instead of failing.
- Everything follows the existing menu look. HTML may only use the symbols ◀ ▶ ▲ ▼ ✕ ✓ ★ · (no emoji; the online dot is a CSS dot).
- Online "Online" = `last_seen` within the last 75 s. Heartbeat every 30 s. Friends list refresh every 5 s while the ONLINE pop-up is open.
- Heartbeat carries a state: `menu`, or `game` while the `#game` screen is on. Friends in a game show "IN A GAME".
- Tests use `hx.stubSaves()` (the runner does it) and never touch real saves or the real Supabase project.
- No Retro Bowl, Hoop Land, Madden, EA, Heisman or NFL names.

## Rulings made while planning

- **SQL comes in one section per part** ("Online head to head, part 1 …", "part 2 …"), each pasted once when that part ships, rather than one block for all four parts now — so later parts' tables are designed when they are built. Cost: the owner pastes four times instead of once.
- **Names are not unique** (existing leaderboard names can repeat). ADD FRIEND lists every exact (case-insensitive) match with a short tag `#` + the first 4 characters of the user id, upper-case.
- **A cross request** (B sends to A while A's request to B is pending) accepts the pending one instead of failing.
- **The ONLINE button** is a full-width row (`.x84row`) placed directly after the row that holds 2-PLAYER.

## Review Focus

1. Owner hasn't pasted the SQL yet → "not set up" message, no thrown errors, no repeated heartbeat calls (test in Task 2).
2. Name search with `_`, `%`, different case, or two players sharing a name → exact case-insensitive matches only, each listed with its tag (test in Task 2).
3. Both players send each other a request → they become friends, no error shown (test in Task 2).
4. Signed out (or session expired) while the ONLINE pop-up is open → the pop-up shows the sign-in message on its next refresh and stops refreshing (test in Task 3).
5. Title screen shown again, or another add-on rebuilds the menu rows → exactly one ONLINE button (test in Task 3).

---

### Task 1: Setup SQL for profiles and friends

**Files:**
- Modify: `ONLINE_SETUP.md` (append a new section at the end)
- Test: `tests/d1.js` (create)

**Interfaces:**
- Produces: tables `public.profiles(user_id, name, last_seen, version, state)` and `public.friends(a, b, status, requested_by, created_at)` with the policies below. Later parts add their own sections.

- [ ] **Step 1: Write the failing test** in `tests/d1.js`

```js
// v1.49 online head to head, part 1: friends
test('setup guide has the part 1 SQL with row-level security and no secret keys', async t => {
  const md = await (await fetch('ONLINE_SETUP.md?' + Date.now())).text();
  t.ok(/## Online head to head, part 1/.test(md), 'section heading');
  for (const tb of ['profiles', 'friends']) {
    t.ok(md.includes('create table if not exists public.' + tb), tb + ' table');
    t.ok(md.includes('alter table public.' + tb + ' enable row level security'), tb + ' RLS');
  }
  t.ok(md.includes('grant update (status) on public.friends to authenticated'), 'only status is updatable');
  t.ok(!/service_role|sb_secret_/i.test(md.split('## Online head to head, part 1')[1] || ''), 'no secret keys');
});
```

- [ ] **Step 2: Run it and watch it fail** — in a muted test tab of `http://localhost:8766/index.html`: `eval(await (await fetch('tests/_harness.js')).text()); await runTest('tests/d1.js')`
Expected: `pass:false`, fails include `section heading`.

- [ ] **Step 3: Append the section to `ONLINE_SETUP.md`** — a short intro ("Paste this once in the Supabase SQL editor, then press RUN. It adds friends for online head to head."), then exactly this SQL:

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

- [ ] **Step 4: Run the test** — Expected: `pass:true`.
- [ ] **Step 5: Commit** — `git add ONLINE_SETUP.md tests/d1.js; git commit -m "Online H2H: setup SQL for profiles and friends"`

---

### Task 2: Friends data layer

**Files:**
- Create: `js/extras84.js`
- Modify: `index.html` (add `<script src="js/extras84.js?v=148"></script>` after the `extras83.js` tag, before `patchnotes.js`)
- Test: `tests/d1.js`

**Interfaces:**
- Consumes: `x17Api(path, {method, body, auth, prefer})`, `x17Fresh() → session {id, name, access_token} | null`, `x17Cfg()`, `GAME_VERSION_STR` (from `js/version.js`, e.g. "1.48").
- Produces (all `async` unless noted):
  - `x84Pair(id1, id2) → {a, b}` (sync): the two ids, smaller string first.
  - `x84Ready() → 'ok' | 'noconfig' | 'signedout' | 'nosetup'` — `nosetup` when the profiles query fails with status 404 (missing table). Caches `'ok'`/`'nosetup'` in `X84.ready` until `x84Reset()`.
  - `x84Beat()` — upserts the player's own profile row `{user_id, name, last_seen: now ISO, version: GAME_VERSION_STR, state}` with `prefer: 'resolution=merge-duplicates,return=minimal'`; state is `'game'` when `x83Cur() === 'game'`, else `'menu'`. Does nothing unless `x84Ready()` is `'ok'`.
  - `x84Find(name) → [{id, name, tag}]` — exact case-insensitive matches (query `profiles?name=ilike.<encoded>&select=user_id,name&limit=20`, then filter in JS with `toLowerCase() ===`), excluding the player; `tag = '#' + id.slice(0,4).toUpperCase()`.
  - `x84Friends() → [{id, name, tag, status: 'friend'|'incoming'|'outgoing', online: bool, state: 'menu'|'game'|'', version}]` — `friends?select=a,b,status,requested_by`, then one `profiles?user_id=in.(…)` call; `online` = `last_seen` within 75 000 ms of `Date.now()`. Sorted: incoming, then online friends, then offline friends, then outgoing; by name within each.
  - `x84Request(id) → 'sent' | 'accepted' | 'exists'` — if a pending row requested by the other player exists, accept it (`'accepted'`); if any row exists otherwise, `'exists'`; else insert `{a, b, status:'pending', requested_by: me}`.
  - `x84Accept(id)` — `PATCH friends?a=eq.…&b=eq.…` body `{status:'accepted'}`.
  - `x84Remove(id)` — `DELETE friends?a=eq.…&b=eq.…` (also used for decline and cancel).
  - Global state `X84 = {ready: null, timer: null, beatTimer: null, tab: 'friends', list: [], msg: null}`; `x84Reset()` clears `ready`.

- [ ] **Step 1: Write the failing tests** — append to `tests/d1.js` a fake-server helper and the tests:

```js
function d1Fake(db) { // a tiny stand-in for Supabase: records calls, answers from db
  const calls = [], keep = { api: x17Api, fresh: x17Fresh };
  x17Fresh = async () => db.me ? { id: db.me, name: db.myName || 'ME', access_token: 'tok' } : null;
  x17Api = async (path, o = {}) => {
    calls.push({ path, method: o.method || 'GET', body: o.body, prefer: o.prefer });
    if (db.nosetup) throw Object.assign(new Error('relation does not exist'), { status: 404 });
    return db.answer ? db.answer(path, o) : [];
  };
  return { calls, restore() { x17Api = keep.api; x17Fresh = keep.fresh; x84Reset(); } };
}
const ME = '22222222-0000-0000-0000-000000000000', LO = '11111111-0000-0000-0000-000000000000', HI = '33333333-0000-0000-0000-000000000000';

test('pairs are stored smaller id first', async t => {
  t.ok(x84Pair(ME, LO).a === LO && x84Pair(ME, LO).b === ME, 'lo first');
  t.ok(x84Pair(ME, HI).a === ME && x84Pair(ME, HI).b === HI, 'me first');
});
test('not set up yet: says so, never throws, heartbeat stays quiet', async t => {
  const f = d1Fake({ me: ME, nosetup: true });
  t.ok(await x84Ready() === 'nosetup', 'nosetup');
  const n = f.calls.length; await x84Beat(); await x84Beat();
  t.ok(f.calls.length === n, 'no heartbeat calls once known not set up');
  f.restore();
});
test('signed out: nothing is sent', async t => {
  const f = d1Fake({ me: null });
  t.ok(await x84Ready() === 'signedout', 'signedout'); await x84Beat();
  t.ok(f.calls.length === 0, 'no calls'); f.restore();
});
test('heartbeat upserts own profile with version and state', async t => {
  const f = d1Fake({ me: ME, myName: 'SPICY' }); await x84Beat();
  const c = f.calls.find(c => c.method === 'POST' && /\/rest\/v1\/profiles/.test(c.path));
  t.ok(c && c.body.user_id === ME && c.body.name === 'SPICY' && c.body.version === GAME_VERSION_STR && c.body.state === 'menu', 'row');
  t.ok(c && /merge-duplicates/.test(c.prefer), 'upsert'); f.restore();
});
test('find: exact name, any case, wildcards are literal, duplicates get tags', async t => {
  const f = d1Fake({ me: ME, answer: () => [{ user_id: LO, name: 'Big_Al' }, { user_id: HI, name: 'big_al' }, { user_id: '44440000-0000-0000-0000-000000000000', name: 'BigXAl' }, { user_id: ME, name: 'big_al' }] });
  const r = await x84Find('BIG_AL');
  t.ok(r.length === 2 && r.every(x => x.name.toLowerCase() === 'big_al'), 'only exact matches, not me');
  t.ok(r[0].tag === '#1111' && r[1].tag === '#3333', 'tags'); f.restore();
});
test('friends list: sorted, online by last seen, in-game state', async t => {
  const now = Date.now(), iso = ms => new Date(now - ms).toISOString();
  const P4 = '44440000-0000-0000-0000-000000000000';
  const f = d1Fake({ me: ME, answer: p => /friends\?/.test(p)
    ? [{ a: LO, b: ME, status: 'accepted', requested_by: LO }, { a: ME, b: HI, status: 'pending', requested_by: HI }, { a: ME, b: P4, status: 'pending', requested_by: ME }]
    : [{ user_id: LO, name: 'ZED', last_seen: iso(10000), state: 'game', version: '1.49' }, { user_id: HI, name: 'AMY', last_seen: iso(200000), state: 'menu', version: '1.49' }, { user_id: P4, name: 'BOB', last_seen: iso(1000), state: 'menu', version: '1.49' }] });
  const L = await x84Friends();
  t.ok(L.map(x => x.status).join() === 'incoming,friend,outgoing', 'order');
  t.ok(L[1].online === true && L[1].state === 'game', 'online, in a game');
  t.ok(L[0].online === false, '200 s ago is offline'); f.restore();
});
test('request: new, cross request accepts, existing is reported', async t => {
  let rows = [];
  const f = d1Fake({ me: ME, answer: (p, o) => (o.method || 'GET') === 'GET' ? rows : [] });
  t.ok(await x84Request(HI) === 'sent', 'sent');
  const ins = f.calls.find(c => c.method === 'POST' && /friends/.test(c.path));
  t.ok(ins && ins.body.a === ME && ins.body.b === HI && ins.body.requested_by === ME && ins.body.status === 'pending', 'insert body');
  rows = [{ a: LO, b: ME, status: 'pending', requested_by: LO }];
  t.ok(await x84Request(LO) === 'accepted', 'cross request accepts');
  t.ok(f.calls.some(c => c.method === 'PATCH' && c.body.status === 'accepted'), 'patched');
  rows = [{ a: ME, b: HI, status: 'pending', requested_by: ME }];
  t.ok(await x84Request(HI) === 'exists', 'already pending'); f.restore();
});
```

- [ ] **Step 2: Run and watch it fail** — Expected: fails/throws on `x84Pair is not defined`.
- [ ] **Step 3: Implement the interfaces above in `js/extras84.js`**, add the script tag. File header comment in the style of `extras17.js` ("extras84: online head to head, part 1: friends…"). `'use strict';`.
- [ ] **Step 4: Run** `tests/d1.js`, then `tests/lint.js` and `tests/smoke.js` — Expected: all `pass:true`.
- [ ] **Step 5: Commit** — `git add js/extras84.js index.html tests/d1.js; git commit -m "Online H2H: friends data layer"`

---

### Task 3: ONLINE button, pop-up and heartbeat

**Files:**
- Modify: `js/extras84.js`, `css/franchise.css` (append), `js/patchnotes.js`, `js/version.js` + `index.html` via `tools/bump-version.ps1`, `index.html` `franchise.css?v=`
- Test: `tests/d1.js`

**Interfaces:**
- Consumes: Task 2's functions; `modal(html, wide)`, `closeModal()`, `esc()`, `$()`, `x17Board()` (opens the existing sign-in / leaderboard pop-up), `screen()`, `x83Cur()`.
- Produces:
  - Title button: `<div class="x84row"><button class="btn" data-act="x84Open">ONLINE HEAD TO HEAD</button></div>` inserted right after the row containing `[data-act="x5Two"]`; function `x84Button()` adds it only if `#title [data-act="x84Open"]` is missing; called at load and from the existing `screen` wrapper chain (wrap `screen` like `extras83.js` does: call original, then `x84Button()` when the title is shown).
  - `x84Open()` — renders by `x84Ready()`:
    - `'noconfig'` / `'nosetup'`: `<h2>ONLINE</h2>` + "Online play isn't set up yet." + CLOSE.
    - `'signedout'`: "Sign in to play friends online. Use the same account as the leaderboard." + buttons SIGN IN (`data-act="x84SignIn"` → `closeModal(); x17Board();`) and CLOSE.
    - `'ok'`: header line `ONLINE · <name>`; tabs FRIENDS / REQUESTS / ADD FRIEND (`data-act="x84Tab" data-t="friends|requests|add"`); body `#x84Body`.
  - FRIENDS tab: one row per `status==='friend'`: CSS dot (`.x84dot.on` green / `.x84dot` grey), name, state text `ONLINE` / `IN A GAME` / `OFFLINE`, a disabled `CHALLENGE` button (`data-act="x84Chal"`, `disabled`, title "Coming in the next update"), and `REMOVE` (`data-act="x84Rm" data-id`; first click turns the label to `SURE?`, second click removes). Empty: "No friends yet. Add one by their leaderboard name."
  - REQUESTS tab: incoming rows with ACCEPT (`x84Ok`) / DECLINE (`x84Rm`); outgoing rows with CANCEL (`x84Rm`). Tab label shows a count when there are incoming requests: `REQUESTS (2)`.
  - ADD FRIEND tab: input `#x84Name` (maxlength 16) + FIND (`x84Find`); results list each `name tag` with ADD (`x84Add data-id`). Messages in `X84.msg`: `Request sent.`, `You're now friends.`, `Already a friend or already asked.`, `No player with that name.`
  - While the pop-up is open (`#modal` contains `.x84pop`), `X84.timer` refreshes the list every 5 000 ms and re-renders the current tab; it clears itself when the pop-up closes or `x84Ready()` stops being `'ok'` (then shows the signed-out view once).
  - Heartbeat: `X84.beatTimer = setInterval(x84Beat, 30000)` started at load, plus one immediate `x84Beat()` on load and when `x84Open` runs.
  - All action handlers in one `document.addEventListener('click', …)` listener keyed by `data-act`, the same pattern as `extras5.js:981`.
  - CSS (append to `css/franchise.css`): `.x84row` full width of the menu like the other rows; `.x84dot` 8×8 square, `#5fe08c` when `.on`, `#5f80ab` otherwise; rows use the existing `.tbl` look.

- [ ] **Step 1: Write the failing tests** — append to `tests/d1.js`:

```js
test('one ONLINE button on the title, after the 2-PLAYER row, even after re-showing the title', async t => {
  screen('title'); x84Button(); screen('title'); x84Button();
  const b = document.querySelectorAll('#title [data-act="x84Open"]');
  t.ok(b.length === 1, 'exactly one');
  const two = document.querySelector('#title [data-act="x5Two"]').parentElement;
  t.ok(b[0] && b[0].parentElement === two.nextElementSibling, 'right after the 2-PLAYER row');
});
test('ONLINE pop-up: not set up, signed out, and friends view', async t => {
  let f = d1Fake({ me: ME, nosetup: true }); await x84Open();
  t.ok(/isn't set up yet/.test($('#modal').textContent), 'not set up'); closeModal(); f.restore();
  f = d1Fake({ me: null }); await x84Open();
  t.ok(/Sign in to play friends online/.test($('#modal').textContent) && $('#modal [data-act="x84SignIn"]'), 'signed out'); closeModal(); f.restore();
  f = d1Fake({ me: ME, answer: p => /friends\?/.test(p) ? [{ a: LO, b: ME, status: 'accepted', requested_by: LO }] : [{ user_id: LO, name: 'ZED', last_seen: new Date().toISOString(), state: 'game', version: '1.49' }] });
  await x84Open();
  t.ok(/ZED/.test($('#modal').textContent) && /IN A GAME/.test($('#modal').textContent), 'friend row with state');
  t.ok($('#modal [data-act="x84Chal"]').disabled, 'challenge waits for part 2');
  t.ok(!/[\u{1F300}-\u{1FAFF}]/u.test($('#modal').innerHTML), 'no emoji');
  closeModal(); f.restore();
});
test('signed out while open: next refresh shows sign-in and stops refreshing', async t => {
  const db = { me: ME, answer: () => [] }, f = d1Fake(db); await x84Open();
  db.me = null; x84Reset(); await x84Refresh();
  t.ok(/Sign in to play friends online/.test($('#modal').textContent), 'signed-out view');
  t.ok(!X84.timer, 'timer stopped'); closeModal(); f.restore();
});
test('remove needs a second click', async t => {
  const f = d1Fake({ me: ME, answer: p => /friends\?/.test(p) ? [{ a: LO, b: ME, status: 'accepted', requested_by: LO }] : [{ user_id: LO, name: 'ZED', last_seen: new Date().toISOString(), state: 'menu', version: '1.49' }] });
  await x84Open(); const rm = () => $('#modal [data-act="x84Rm"]');
  rm().click(); await new Promise(r => setTimeout(r, 50));
  t.ok(/SURE\?/.test(rm().textContent) && !f.calls.some(c => c.method === 'DELETE'), 'asks first');
  rm().click(); await new Promise(r => setTimeout(r, 50));
  t.ok(f.calls.some(c => c.method === 'DELETE'), 'removed on second click'); closeModal(); f.restore();
});
```
(`x84Refresh()` is the timer's body, exposed so the test can call it: re-check `x84Ready()`, reload the list, re-render.)

- [ ] **Step 2: Run and watch it fail** — Expected: `x84Button is not defined`.
- [ ] **Step 3: Implement** the Produces list above in `js/extras84.js`, and the CSS.
- [ ] **Step 4: Run** `tests/d1.js`, `lint`, `smoke`, `z14` — Expected: all pass. Then check by eye in the muted test tab at desktop and the mobile preset: the ONLINE row fits, no sideways scroll (`scrollWidth === innerWidth` at 375).
- [ ] **Step 5: Publish** — run the full suite (31 files + `d1`), `powershell -NoProfile -ExecutionPolicy Bypass -File tools/bump-version.ps1`, set `franchise.css?v=149` in `index.html`, add the patch note `{ v: 149, … t: 'Online friends', items: ['New ONLINE HEAD TO HEAD button: add friends by their leaderboard name, accept requests and see who is online. Playing friends online comes in the next update.'] }`, commit `v1.49: Online friends (part 1 of online head to head)` and push to `main`.

---

## Owner steps after this part ships

1. Open the Supabase dashboard → SQL editor → paste the "Online head to head, part 1" block from `ONLINE_SETUP.md` → RUN.
2. Sign in on two accounts (two browsers or devices) and add each other.
