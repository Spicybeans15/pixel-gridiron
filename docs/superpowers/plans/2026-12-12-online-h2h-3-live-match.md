# Online Head to Head, Part 3: Live Match — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** After a challenge is accepted, the two friends play a full live game on their own devices, the challenger's game as referee, with pause, forfeit and disconnect handling.

**Architecture:** `js/extras86.js` is the link: a direct WebRTC data channel set up through the challenge row (offer/answer polled every 1 s), or, if that fails within 15 s, a Supabase Realtime private channel spoken over a plain WebSocket (no library). `js/extras87.js` is the match: the referee runs the real engine as a 2-PLAYER game (`M.x5two`) with home = challenger, takes the guest's inputs as 2-PLAYER logical actions, and sends snapshots; the guest runs `startMatch` with the rosters the referee sent but replaces the engine's `update` with "apply the latest snapshot", and only sends inputs and play picks.

**Tech Stack:** plain browser JS (no build), RTCPeerConnection + RTCDataChannel, WebSocket (Phoenix channel protocol v1 JSON for Realtime), Supabase REST via `x17Api`, browser test harness `tests/_harness.js`.

**Spec:** `docs/superpowers/specs/2026-12-12-online-head-to-head-design.md` (sections "Connection", "The live match", "Decided with the owner: Leaving", "Calls made after the builder check").

## Global Constraints

- Only the publishable key `sb_publishable_wEWuXtb46HDIVYrgScpT7A_jeUlhb0_` and the player's own JWT. No secret or service_role key anywhere.
- Game traffic never goes through Supabase except in the one-match fallback ("SLOW CONNECTION MODE", 10 snapshots/s).
- Public STUN only: `stun:stun.l.google.com:19302`, `stun:stun1.l.google.com:19302`. No TURN.
- Referee = challenger = home. Guest = the friend who accepted = away.
- Guest inputs ~30/s using the 2-PLAYER logical actions `up down left right act sprint move spin t1 t2 t3 t4 t5`; referee snapshots ~20/s (10/s on the relay).
- Pause: either player, pauses both; max 3 per player per game, 60 s each; pause menu RESUME and FORFEIT.
- Leaving: FORFEIT = loss for the quitter. Link lost = both show "WAITING FOR PLAYER... 60"; back within 60 s resumes; not back = draw.
- Handshake: challenge row polled every 1 s while connecting; each side writes only its own columns (`offer`/`offer_ice` for the challenger, `answer`/`answer_ice` for the friend); direct-connection limit 15 s, then the fallback.
- Online games never count toward career, achievements or leaderboards (`M.x5two` already keeps them out; keep it set on both sides).
- Records are part 4: this part stores the result in `localStorage['pg_x87result']` and shows "Online records arrive in the next update."
- Canvas text charset: A-Z 0-9 and `- . ! : ' / space ? + # & % < > · — ( ) ,`. HTML symbols only ◀ ▶ ▲ ▼ ✕ ✓ ★ ·. No team or brand names from real leagues or other games.
- Offline players see no change: nothing in extras86/87 runs a timer, socket or peer connection until a match starts.
- Tests: browser harness, Supabase stubbed, `hx.stubSaves()`, never `startFranchise`/`deleteSlot`; test tabs muted.
- Publish as v1.51: `tools\bump-version.ps1`, `franchise.css?v=151` by hand, patch note, commit, push.

## Carried from part 2 (obligations)

- `x85OnMatch(row, side, oppName)` keeps its signature; this part replaces its body (it starts connecting).
- A challenger cancel must reach an accepted row: `x85Close(id, 'cancelled')` filters `status=in.(sent,accepted)`; `'expired'` keeps `status=eq.sent`.
- The friend's connect step watches the row and stops with "NAME cancelled the challenge." when it reads `cancelled`.

## Decisions this plan makes (the spec leaves them to the builder)

- **Handshake format:** non-trickle. Each side waits for ICE gathering to finish (at most 3 s), then writes its whole SDP (candidates included) into `offer`/`answer`. `offer_ice`/`answer_ice` carry `{ fallback: true }` when that side gives up on direct, so the other side switches at once instead of waiting out its own 15 s.
- **Relay protocol:** the Realtime WebSocket `wss://<project>.supabase.co/realtime/v1/websocket?apikey=<publishable>&vsn=1.0.0`; join topic `realtime:h2h-<challenge id>` with `{ config: { broadcast: { self: false }, private: true }, access_token: <jwt> }`; send `{ topic, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: <msg> }, ref }`; heartbeat `{ topic: 'phoenix', event: 'heartbeat', payload: {}, ref }` every 25 s.
- **Messages** (JSON, one object per send, `t` = type): `hello` (referee → guest: teams, qlen, weather, light), `ready` (guest → referee), `in` (guest inputs), `pick` (a play choice), `snap` (snapshot), `ev` (sounds), `pause`/`resume`/`forfeit`, `bye` (final), `ping`/`pong` (every 1 s; 5 s silent = link lost).
- **Controls:** keyboard and gamepad on both sides (the usual single-player keys: arrows/WASD, SPACE or ENTER, Z, F, SHIFT, 1-5). Tap/drag on the field is not routed online in this part; on a device with no keyboard the challenge screens say "Online games need a keyboard or a gamepad." (ruling for the owner to see).
- **Special decisions** for the guest's team (accept/decline a penalty, onside or regular kickoff, kick or go for two, timeouts) are made by the AI in this part; 4th-down calls are part of the play-call screen and stay the guest's (ruling for the owner to see).
- **Pick limit:** the engine has no play clock on the play-call screen, so online games add one: 25 s, shown as "PICK IN 25"; at 0 the AI picks for whoever hasn't.
- **Two-tab local test mode:** with `?h2hlocal=1` in the URL, the challenge row lives in a `BroadcastChannel('pg-h2h-local')` store instead of Supabase, so two tabs on the local server can run the whole flow. Dev only; never reachable without the URL flag.

## Review Focus

1. The link drops mid-play (tab hidden, Wi-Fi blip) → both pause at once with "WAITING FOR PLAYER... 60", the referee's clock does not run, and a reconnect within 60 s resumes the same down; at 60 s both end with a draw.
2. The guest presses keys during the play-call screen, a banner, or a replay → nothing moves on the field and nothing is queued into the next play.
3. A snapshot arrives out of order or late (relay mode) → the guest never jumps backwards; it keeps the newest one.
4. One player forfeits from the pause menu while the other is also paused → exactly one result each: quitter loss, other win; no second pause dialog left open.
5. The referee's page reloads or closes → the guest sees "WAITING FOR PLAYER... 60" and then a draw; a reloaded referee page does not try to resume a match it no longer has.

Each line has its test in the task that owns the code (marked **RF1**–**RF5**).

---

### Task 1: Setup SQL for the fallback channel, and the part 2 obligations

**Files:**
- Modify: `ONLINE_SETUP.md` (append "## Online head to head, part 3: live games")
- Modify: `js/extras85.js` (`x85Close`)
- Test: `tests/d3.js` (new)

**Interfaces:**
- Produces: Realtime authorization for topics `h2h-<challenge id>`; `x85Close(id, status)` with the new filter.

- [ ] **Step 1: Write the failing tests** in `tests/d3.js` (copy `d2Fake` from `tests/d2.js` as `d3Fake`):

```js
test('setup guide has the part 3 SQL: private match channel for the two players only', async t => {
  const md = await (await fetch('ONLINE_SETUP.md?' + Date.now())).text();
  const p3 = md.split('## Online head to head, part 3')[1] || '';
  t.ok(p3, 'section heading');
  t.ok(/on realtime\.messages/.test(p3) && /realtime\.topic\(\)/.test(p3), 'policy on realtime.messages by topic');
  t.ok(/'h2h-'/.test(p3) && /auth\.uid\(\) in \(c\.from_id, c\.to_id\)/.test(p3), 'only the two players of that challenge');
  t.ok(/Allow public access/i.test(p3), 'says which Realtime switch to turn off');
  t.ok(!/service_role|sb_secret_/i.test(p3), 'no secret keys');
});
test('cancel reaches an accepted challenge, expiry does not', async t => {
  const f = d3Fake({ me: ME });
  await x85Close('c1', 'cancelled'); await x85Close('c2', 'expired');
  t.ok(/status=in\.\(sent,accepted\)/.test(f.calls[0].path), 'cancel: sent or accepted');
  t.ok(/status=eq\.sent/.test(f.calls[1].path), 'expire: sent only');
  f.restore();
});
```

- [ ] **Step 2: Run** `runTest('tests/d3.js')` in the muted tab. Expected: both FAIL ("section heading", "cancel: sent or accepted").
- [ ] **Step 3:** Append the section. SQL: `create policy "h2h players read" on realtime.messages for select to authenticated using (...)` and `"h2h players send" ... for insert ... with check (...)`, both: `realtime.topic() like 'h2h-%' and exists (select 1 from public.challenges c where c.id::text = substr(realtime.topic(), 5) and auth.uid() in (c.from_id, c.to_id))`. Then plain steps: Supabase dashboard → Realtime → Settings → turn OFF "Allow public access", so only signed-in players of that match can join. Add one line on privacy: "A direct connection lets each player's browser see the other's IP address. You only ever connect to accepted friends." Change `x85Close` so `cancelled` uses `status=in.(sent,accepted)`.
- [ ] **Step 4: Run** d3, d2, d1, lint. Expected: all PASS.
- [ ] **Step 5: Commit** `Online H2H: setup SQL for live games`.

### Task 2: The link (direct, relay, local test store)

**Files:**
- Create: `js/extras86.js`; Modify: `index.html` (script tag after extras85)
- Test: `tests/d3.js`

**Interfaces:**
- Consumes: `x17Api`, `x17Cfg()`, `x84Me()`, `x85Get(id)`.
- Produces:
  - `x86Connect(row, role, onStatus) → Promise<Link>`; `role` is `'ref'` or `'guest'`; `onStatus(text)` receives `"CONNECTING..."`, `"SLOW CONNECTION MODE"`; rejects with an Error whose message is shown to the player (`"NAME cancelled the challenge."`, `"Couldn't connect. Try again in a minute."` after 30 s total).
  - `Link = { kind: 'direct'|'relay'|'local', send(obj), onmsg: fn(obj), onclose: fn(), close() }`.
  - `x86Row(id)` / `x86Patch(id, body)`: the challenge row read/write, routed to the local store when `?h2hlocal=1`.
  - `X86_STUN`, `X86_DIRECT_MS = 15000`, `X86_POLL_MS = 1000`.
- The referee sets the row to `status: 'started'` (PATCH filtered `status=eq.accepted`) once the link is open.

- [ ] **Step 1: Write the failing tests:**

```js
test('direct link: two peer connections in this page exchange messages through the row', async t => {
  const db = d3Row({ id: 'L1', status: 'accepted', from_id: ME, to_id: LO }); // fake x86Row/x86Patch over one object
  const [a, b] = await Promise.all([x86Connect(db.row, 'ref', () => {}), x86Connect(db.row, 'guest', () => {})]);
  const got = new Promise(r => b.onmsg = r); a.send({ t: 'ping', n: 7 });
  t.ok((await got).n === 7 && a.kind === 'direct', 'message arrives over the data channel');
  t.ok(db.row.status === 'started' && db.row.offer && db.row.answer, 'row carries both sides and is started');
  a.close(); b.close(); db.restore();
});
test('no answer in 15 s: the referee asks for the fallback and opens the relay', async t => {
  const db = d3Row({ id: 'L2', status: 'accepted' }), ws = d3FakeSocket(); // fake WebSocket class records sends
  const clock = d3Clock(); // fake Date.now/setTimeout/setInterval
  const p = x86Connect(db.row, 'ref', () => {}); clock.advance(15100);
  t.ok(db.row.offer_ice && db.row.offer_ice.fallback === true, 'fallback flag written');
  ws.open(); ws.reply({ event: 'phx_reply', payload: { status: 'ok' } });
  const L = await p; t.ok(L.kind === 'relay', 'relay');
  const join = ws.sent.find(m => m.event === 'phx_join');
  t.ok(join.topic === 'realtime:h2h-L2' && join.payload.config.private === true && join.payload.access_token, 'private join with the token');
  clock.restore(); ws.restore(); db.restore();
});
test('the friend stops connecting when the challenger cancels', async t => {
  const db = d3Row({ id: 'L3', status: 'accepted' }), clock = d3Clock();
  const p = x86Connect(db.row, 'guest', () => {}); db.row.status = 'cancelled'; clock.advance(1100);
  let msg = ''; try { await p; } catch (e) { msg = e.message; }
  t.ok(/cancelled the challenge/.test(msg), msg); clock.restore(); db.restore();
});
test('the local test store only exists with ?h2hlocal=1', async t => {
  t.ok(!x86Local(), 'off without the flag');
});
```

  `d3Row`, `d3FakeSocket`, `d3Clock` are small helpers in d3.js: `d3Row` replaces `x86Row`/`x86Patch` with reads/writes of one object (applying `status=eq.x` filters); `d3FakeSocket` swaps `window.WebSocket`; `d3Clock` swaps the timer functions and `Date.now`.
- [ ] **Step 2: Run** d3. Expected: the four new tests FAIL (`x86Connect is not defined`).
- [ ] **Step 3: Implement** `js/extras86.js`. Direct: referee `createDataChannel('pg', { ordered: true })`, waits for `iceGatheringState === 'complete'` (3 s cap), PATCHes `offer`; guest polls until `offer`, answers, PATCHes `answer`; referee polls until `answer`. Relay: the protocol in "Decisions"; reply `phx_reply` with `status: 'ok'` = open; drop the socket and reject if not joined in 8 s. Both: JSON messages, `ping` every 1 s, `onclose` after 5 s without any message. Local store: `x86Local()` returns a store only when `new URLSearchParams(location.search).has('h2hlocal')`.
- [ ] **Step 4: Run** d3, d2, lint. Expected: PASS.
- [ ] **Step 5: Commit** `Online H2H: direct link with a fallback relay`.

### Task 3: Connecting screen and kickoff handshake

**Files:**
- Modify: `js/extras85.js` (`x85OnMatch` body)
- Create: `js/extras87.js`; Modify: `index.html`
- Test: `tests/d3.js`

**Interfaces:**
- Consumes: `x86Connect`, `xExTeams()`, `startMatch(opts)`.
- Produces:
  - `x87Begin(row, side, oppName, link)`: referee builds `home = xExTeams()[row.from_team]`, `away = xExTeams()[row.to_team]` (if equal ids, away = next team, as `x5StartTwo` does), sends `hello`; the guest waits for `hello` (10 s, else "Couldn't start the game.") and replies `ready`; the referee kicks off on `ready`.
  - `X87 = { role, link, opp, oppName, row, pauses: { home: 0, away: 0 }, ... }`, exposed on `M.x87` while the match runs.
  - `x87End()`: stops every timer and listener this match started, closes the link, clears `M.x87` and resets `X87` (Task 6 adds the result writing around it).
  - `x87TeamPack(team) → object` and `x87TeamUnpack(obj) → team`: JSON-safe copy of a team built by `xExTeams()` (players, playbooks, colors); what the referee sends in `hello`.
- `x85OnMatch` now shows `x85pop` "CONNECTING..." (then "SLOW CONNECTION MODE" when the relay opens) with CANCEL; CANCEL closes the link and, for the challenger, `x85Close(id, 'cancelled')`.

- [ ] **Step 1: Write the failing tests:**

```js
test('teams survive the trip to the guest', async t => {
  const tm = xExTeams()[5], back = x87TeamUnpack(JSON.parse(JSON.stringify(x87TeamPack(tm))));
  t.ok(teamRatings(back).ovr === teamRatings(tm).ovr && back.offPB === tm.offPB && back.abbr === tm.abbr, 'same team');
});
test('kickoff waits for the guest: hello, ready, then both games start as 2-PLAYER', async t => {
  hx.stubSaves(); const [a, b] = d3Pipe(); // two in-memory Links wired to each other
  const row = { id: 'K1', from_team: 2, to_team: 9, qlen: 120 };
  x87Begin(row, 'home', 'ZED', a);
  const hello = await d3Next(b, 'hello');
  t.ok(hello.qlen === 120 && hello.home.abbr === xExTeams()[2].abbr, 'hello carries the match');
  t.ok(!M || M.phase === undefined || !M.x87, 'referee has not kicked off yet');
  b.send({ t: 'ready' }); await d3Tick();
  t.ok(M && M.x5two && M.x87 && M.x87.role === 'ref' && M.T.home.team.abbr === hello.home.abbr, 'referee kicked off as home');
  stopMatch(); x87End(); hx.restoreSaves();
});
```

  `d3Pipe()` returns two `Link`s whose `send` calls the other's `onmsg` on the next microtask.
- [ ] **Step 2: Run** d3. Expected: new tests FAIL.
- [ ] **Step 3: Implement.** Referee `startMatch` options match `x5StartTwo` (`two: true, exhibition: true, difficulty: 0, light: 'night'`) plus `x87: true`; guest calls `startMatch` with the unpacked teams and `userSide: 'away'`, then `M.x87 = X87`. Show "Online games need a keyboard or a gamepad." in the challenge setup and incoming pop-ups when `matchMedia('(pointer: coarse)').matches && !navigator.getGamepads().some(Boolean)`.
- [ ] **Step 4: Run** d3, d2, smoke, lint. Expected: PASS.
- [ ] **Step 5: Commit** `Online H2H: connect and kick off`.

### Task 4: The referee runs the match

**Files:**
- Modify: `js/extras5.js` (pull `x5Act` out of `x5KeyEvent`, no behavior change)
- Modify: `js/extras87.js`
- Test: `tests/d3.js`

**Interfaces:**
- Produces:
  - `x5Act(side, lg, type, repeat)` in extras5: everything `x5KeyEvent` does after it has worked out `side` and `lg` (`type` is `'keydown'`/`'keyup'`). `x5KeyEvent` returns early when `M.x87` is set.
  - `X87_KEYS = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'act', Enter: 'act', z: 'sprint', f: 'move', Shift: 'spin', '1': 't1', '2': 't2', '3': 't3', '4': 't4', '5': 't5' }`.
  - Referee: a capture keydown/keyup listener sends local keys through `x5Act('home', ...)` (the same as P1 in 2-PLAYER); `in` messages go through `x5Act('away', ...)`; a gamepad branch in `xPadPoll` (one early line: `if (M.x87) return x87Pad(gp)`) turns the pad into the same actions for the local side.
  - `x87Snap() → object`: everything the guest needs to draw the frame and the HUD (Task 5 defines the format); the referee sends it every 50 ms (100 ms on the relay) and on every phase change.
  - Play calling: `M.x87.picks = { home, away }`. The referee shows its own play-call screen for home and waits for the guest's `pick`; when both are in, `setupPlay(op, dp)` with the offense's and defense's picks (strings `'fg'`/`'punt'` from the offense run `startKick`). 25 s limit → `cpuOffPlay()`/`cpuDefPlay()` for whoever is missing. A guest `pick` is accepted only if its `n` names a play in that team's offense or defense playbook, `TRICKS` or `FAKES`, or it is `'fg'`/`'punt'`; anything else gets the AI pick.
  - `x87Ev(name, args)`: the referee wraps the `SFX` methods so each sound also goes into the next `ev` message.

- [ ] **Step 1: Write the failing tests:**

```js
test('2-PLAYER still plays the same after x5Act is pulled out', async t => {
  t.ok(typeof x5Act === 'function', 'x5Act exists'); // the existing 2-PLAYER tests (b-series, c-series) run unchanged in step 4
});
test('referee: the guest moves its defender, the local keys move the carrier', async t => {
  const R = await d3Referee(); // kicks off with d3Pipe, fast-forwards to a live run play with home on offense
  R.guest.send({ t: 'in', a: [['right', 'keydown']] }); await d3Tick(); d3Run(10);
  t.ok(X5D.right === true, 'guest input reached the defender');
  t.ok(!KEYS.ArrowRight, 'guest input did not move the carrier');
  R.end();
});
test('RF2: guest keys between plays do nothing', async t => {
  const R = await d3Referee({ phase: 'playcall' });
  R.guest.send({ t: 'in', a: [['act', 'keydown'], ['up', 'keydown']] }); await d3Tick(); d3Run(10);
  t.ok(M.phase === 'playcall' && !X5D.up && !KEYS.ArrowUp, 'nothing moved or queued'); R.end();
});
test('play calling: both picks, then the snap; a made-up play gets the AI pick', async t => {
  const R = await d3Referee({ phase: 'playcall', poss: 'home' });
  callPlay(OFF_PLAYBOOKS[M.T.home.offPB].plays[0]); t.ok(M.phase === 'playcall', 'waits for the guest');
  R.guest.send({ t: 'pick', c: { n: 'NOT A PLAY', routes: [] } }); await d3Tick();
  t.ok(M.phase === 'presnap' && M.play && M.play.dp && M.play.dp.n !== 'NOT A PLAY', 'snapped with an AI defense'); R.end();
});
test('play calling: the 25 s limit picks for the missing player', async t => {
  const R = await d3Referee({ phase: 'playcall', poss: 'away' });
  callPlay(DEF_PLAYBOOKS[M.T.home.defPB].plays[0]); d3Run(60 * 26);
  t.ok(M.phase === 'presnap', 'AI picked the guest offense'); R.end();
});
test('referee snapshots go out about 20 times a second', async t => {
  const R = await d3Referee(); R.guest.got.length = 0; d3Run(60);
  const n = R.guest.got.filter(m => m.t === 'snap').length; t.ok(n >= 18 && n <= 22, n + ' snapshots in 1 s'); R.end();
});
```

  `d3Referee(opts)` starts a referee match over `d3Pipe` with the guest end recording into `R.guest.got`; `d3Run(n)` calls `update(DT)` n times (with the play-call and pick logic driven from `update`, not wall-clock timers, so the tests are deterministic).
- [ ] **Step 2: Run** d3. Expected: new tests FAIL.
- [ ] **Step 3: Implement** in extras5 and extras87. Online play calling, the pick limit and snapshot timing all run off `M.time` inside a wrapped `update`, not `setTimeout`. The play-call screen shows "PICK IN 25" counting down, then "WAITING FOR NAME..." once you've picked.
- [ ] **Step 4: Run** d3 and every 2-PLAYER test (b1-b7, c1-c3), smoke, lint. Expected: PASS.
- [ ] **Step 5: Commit** `Online H2H: referee runs the match`.

### Task 5: The guest draws the referee's game

**Files:**
- Modify: `js/extras87.js`
- Test: `tests/d3.js`

**Interfaces:**
- Produces:
  - `x87Snap()` (referee) / `x87Apply(snap)` (guest). Snapshot: `{ t: 'snap', n, time, phase, clock, qtr, score, poss, los, down, togo, ballY, camX, camY, twoPt, hype, hypeTeam, slowT, banner, alerts, ents: [...], ball, play: {...draw-relevant...}, x5d }`. Each entity: its own number/boolean/string fields (numbers rounded to 2 decimals), its player as `pid` (looked up in `M.T[side].Lfull` on the guest; fillers rebuilt with `filler(pos)`), its team as `'home'`/`'away'`, other entity references as `{ e: id }`. The executor fills in the draw-relevant `play` fields; the pixel test below is the judge.
  - Guest: `update` wrapper — when `M.x87.role === 'guest'`, run only `x87GuestTick(dt)`: keep a buffer of snapshots, draw 100 ms behind the newest, interpolate positions between the two around that time, never go back to an older `n` (RF3). The guest's own controlled player (its carrier on offense, `x5d` on defense) is moved locally from its own keys at the engine's speed and eased toward the referee's position by 20 % a frame.
  - Guest inputs: a capture listener maps `X87_KEYS` (and `x87Pad` for the gamepad) to `[lg, type]` pairs, sent in batches every 33 ms as `{ t: 'in', a: [...] }`; held directions are re-sent every 200 ms so a lost batch can't leave a key stuck.
  - Guest play calling: `callPlay` on the guest sends `{ t: 'pick', c }` and shows "WAITING FOR NAME..."; the guest shows the play-call screen when a snapshot's phase is `playcall` and hides it when it changes.
  - `ev` messages replay the sounds through `SFX` on the guest; banners and alerts come from the snapshot.

- [ ] **Step 1: Write the failing tests:**

```js
test('a snapshot draws the same picture on the guest', async t => {
  const R = await d3Referee(); d3Run(90); // mid-play
  const s = JSON.parse(JSON.stringify(x87Snap()));
  const ref = d3Pixels(); // renderMatch into a canvas, returns a hash of getImageData
  const keep = M; M = d3GuestMatch(R.hello); x87Apply(s); M.time = keep.time; // guest-side M built from the same hello
  t.ok(d3Pixels() === ref, 'same pixels'); M = keep; R.end();
});
test('RF3: a late snapshot never moves the guest backwards', async t => {
  const G = await d3Guest(); G.feed({ n: 5, ents: [d3E(1, 40)] }); G.feed({ n: 4, ents: [d3E(1, 30)] }); d3Run(10);
  t.ok(M.ents[0].x >= 39.9, 'kept the newest'); G.end();
});
test('guest inputs go out about 30 times a second and keys held are re-sent', async t => {
  const G = await d3Guest(); d3Key('ArrowUp', 'keydown'); d3Run(60);
  const batches = G.sent.filter(m => m.t === 'in'); t.ok(batches.length >= 25 && batches.length <= 35, batches.length + ' batches');
  t.ok(batches.filter(b => b.a.some(x => x[0] === 'up' && x[1] === 'keydown')).length >= 5, 'held key repeated'); G.end();
});
test('guest picks a play: it is sent, nothing runs locally', async t => {
  const G = await d3Guest({ phase: 'playcall' }); callPlay(DEF_PLAYBOOKS[M.T.away.defPB].plays[0]);
  t.ok(G.sent.some(m => m.t === 'pick' && m.c.n) && M.phase === 'playcall', 'sent, still waiting'); G.end();
});
```

- [ ] **Step 2: Run** d3. Expected: new tests FAIL.
- [ ] **Step 3: Implement.** Grow the snapshot field list until the pixel test passes (also compare `#hud` innerHTML after `GameUI.hud()`); then measure one snapshot's JSON size and write it in the commit message (target under 6 KB).
- [ ] **Step 4: Run** d3, b/c series, smoke, lint. Expected: PASS.
- [ ] **Step 5: Commit** `Online H2H: guest draws the referee's game`.

### Task 6: Pause, forfeit, disconnect, end of game

**Files:**
- Modify: `js/extras87.js`, `css/franchise.css`
- Test: `tests/d3.js`

**Interfaces:**
- Produces:
  - `GameUI.pause` wrapper while `M.x87`: a local pause request becomes `x87Pause()` (refused with a short alert "NO PAUSES LEFT" after 3), sends `pause`; both sides show `#x87pause` "PAUSED BY NAME · 60" with RESUME and FORFEIT; at 60 s both resume. The referee's clock and play don't run while paused (`M.paused`).
  - `x87Forfeit()`: sends `forfeit`, ends both games: quitter `outcome: 'loss', quit: true`, other `outcome: 'win'`.
  - Link lost (`onclose`): both show "WAITING FOR PLAYER... 60" and pause. The referee re-runs `x86Connect(row, 'ref')` with a fresh offer on the same row; the guest polls the row for a new `offer` (different from the last it answered) and answers it. Reconnecting keeps retrying `x86Connect` until the 60 s run out. Back within 60 s → resume; the referee's first message is a full snapshot. Not back → both end with `outcome: 'draw', disconnect: true`.
  - End: at `M.phase === 'final'` the referee sends `bye` with the final score; both write `localStorage['pg_x87result'] = JSON.stringify({ match_id, my_score, their_score, outcome, quit, disconnect, at })` and the final screen adds "Online records arrive in the next update."
  - `x87End()` (from Task 3) is called after the result is written.

- [ ] **Step 1: Write the failing tests:**

```js
test('pause: both pause, 3 each, and 60 s resumes', async t => {
  const R = await d3Referee(); GameUI.pause(true);
  t.ok(M.paused && R.guest.got.some(m => m.t === 'pause') && $('#x87pause'), 'paused both');
  d3Run(60 * 61); t.ok(!M.paused && !$('#x87pause'), 'resumed at 60 s');
  GameUI.pause(true); GameUI.pause(false); GameUI.pause(true); GameUI.pause(false); GameUI.pause(true);
  t.ok(!M.paused && /NO PAUSES LEFT/.test(d3Alerts()), 'fourth refused'); R.end();
});
test('RF4: forfeit while both are paused ends once, loss for the quitter', async t => {
  const R = await d3Referee(); GameUI.pause(true); R.guest.send({ t: 'pause' }); await d3Tick();
  x87Forfeit(); await d3Tick();
  const res = JSON.parse(localStorage.getItem('pg_x87result'));
  t.ok(res.outcome === 'loss' && res.quit === true && document.querySelectorAll('#x87pause').length === 0, 'one result, no pause left');
  R.end();
});
test('RF1: link lost pauses both and freezes the clock; back in time resumes the same down', async t => {
  const R = await d3Referee(); const clk = M.clock, down = M.down;
  R.cut(); d3Run(60 * 6); t.ok(M.paused && /WAITING FOR PLAYER/.test($('#x87pause').textContent) && M.clock === clk, 'waiting, clock frozen');
  await R.reconnect(); d3Run(5); t.ok(!M.paused && M.down === down, 'resumed'); R.end();
});
test('RF1/RF5: not back in 60 s is a draw with a disconnect', async t => {
  const R = await d3Referee(); R.cut(); d3Run(60 * 66);
  const res = JSON.parse(localStorage.getItem('pg_x87result'));
  t.ok(res.outcome === 'draw' && res.disconnect === true && !M.x87, 'draw'); R.end();
});
test('RF5: a page that loads with no match in memory does not try to resume', async t => {
  t.ok(!X87.role && !X87.link, 'nothing running at load');
});
test('end of game: both store the result and the final screen says records come next', async t => {
  const R = await d3Referee(); M.score.home = 21; M.score.away = 14; M.clock = 0; M.qtr = 4; d3Run(600);
  const res = JSON.parse(localStorage.getItem('pg_x87result'));
  t.ok(res.outcome === 'win' && res.my_score === 21 && R.guest.got.some(m => m.t === 'bye'), 'win stored, bye sent');
  t.ok(/Online records arrive in the next update/.test(document.body.textContent), 'note shown'); R.end();
});
```

  `R.cut()` silences the pipe both ways; `R.reconnect()` wires a new pipe in through the same handshake code. Tests that write `pg_x87result` run under `hx.stubSaves()`.
- [ ] **Step 2: Run** d3. Expected: new tests FAIL.
- [ ] **Step 3: Implement.** `#x87pause` uses the same overlay style as `#x85inc` (navy, gold frame), centered.
- [ ] **Step 4: Run** the full suite. Expected: all PASS (a1, a3, a4, z11 are random sims: re-run alone if they fail).
- [ ] **Step 5: Commit** `Online H2H: pause, forfeit and disconnects`.

### Task 7: Two-tab test and publish 1.51

**Files:**
- Modify: `js/patchnotes.js`, `index.html`, `js/version.js` (via the script)

- [ ] **Step 1: Two-tab run.** Open `http://localhost:8766/index.html?h2hlocal=1` in two muted tabs (tab A plays as one fake account, tab B as another: the local store also fakes `x84Me()` and the friend list, using `?h2hlocal=1&me=A` / `&me=B`). Challenge from A, accept in B, play to the first snap, run a play from each side, pause from B, resume, cut the link (close tab B's channel from the console), reopen within 60 s, then forfeit from A. Expected: B sees the same score and field as A at every step; A's result is a loss, B's a win. Write what you saw in the ledger.
- [ ] **Step 2: Bump.** `tools\bump-version.ps1`; `franchise.css?v=151`; patch note `{ v: 151, d: <today>, t: 'Online games', items: [...] }` (play a friend live; pause 3 times each, 60 s; FORFEIT counts as a loss; a dropped connection waits 60 s, then it's a draw; slow connection mode; records next update; run the new setup step in ONLINE_SETUP.md).
- [ ] **Step 3: Run** the full suite. Expected: all PASS.
- [ ] **Step 4: Commit and push** `v1.51: Online games (part 3 of online head to head)`.
- [ ] **Step 5: Tell the owner** what could not be checked here: a real two-device game over the internet, the relay against the real Realtime server, and that the part 3 SQL and the Realtime switch must be set first.
