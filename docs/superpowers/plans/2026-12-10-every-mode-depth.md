# Depth for Every Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the 15 phases (A1-A5, B1-B7, C1-C3) of the approved design so every mode of Pixel Gridiron gains depth, publishing each phase as its own version with no approval stops between phases.

**Architecture:** Each phase is one new file `js/extrasNN.js` (60-74) loaded after `extras59.js` in index.html, wrapping existing globals by reassignment (`const _x = fn; fn = function(){...}`). Shared contracts defined in early phases (ranked flag, seeded RNG, broadcast card queue, skip setting, stat memory) are reused by later ones. Tests are plain JS files in `tests/` that run inside the game page in a separate browser tab.

**Tech Stack:** Plain JavaScript, HTML canvas, localStorage, Supabase (publishable key only). No Node or Python.

**Spec:** `docs/superpowers/specs/2026-12-10-every-mode-depth-design.md`. Feature rows (A1.1 ...) and their simple builds are in `reports/Football features for every mode.md`; each task implements the rows it names, as that report describes them, with the spec's "Calls I made" applied.

## Global Constraints

- No play-by-play commentary.
- No EA, Madden, Retro Bowl, Hoop Land, Heisman or other trademarked names in game content.
- Canvas text charset: A-Z, 0-9 and `- . ! : ' / space ? + # & % < > · — ( ) ,` (no `$`, no emoji). x9Flash text max 26 characters, no `·`.
- HTML text may use only the symbols ◀ ▶ ▲ ▼ ✕ ✓ ★ ·
- Every new save field is optional with a default; old saves load unchanged.
- Every new interstitial (card, cutscene, preview) obeys the skip setting from Task A3 and skips on any key.
- Party features never apply in ranked games (see Task A1's `x60IsRanked`); in Daily, random rolls come from the day's seed.
- League-changing events (expansion, rule votes, relocation) happen only in Commissioner leagues.
- Online boards use only the publishable key `sb_publishable_wEWuXtb46HDIVYrgScpT7A_jeUlhb0_`; new SQL goes into `ONLINE_SETUP.md` for the owner to run; until it runs, scores save locally and the board says `ONLINE BOARD NOT SET UP YET`.
- Never touch the user's real saves in tests; never call `startFranchise` or `deleteSlot` in tests.
- Leave the user's own edits to `index.html` `?v=` numbers in place.

## Review Focus

1. **A save made before a phase** must load and sim a full week after it: each B-phase test builds a league, deletes that phase's new fields, then advances a week with no errors.
2. **A ranked game with every party option switched on** must play with none of them active: Tasks B3, B4, B5 and B6 each assert it.
3. **Supabase not migrated yet** (POST returns 400/404): posting a new board's score must not throw, must save locally and must show the not-set-up text: Tasks B5 and B6 assert it with a stubbed `fetch`.
4. **Skip setting OFF**: Quick Play must reach the first live snap with no key presses within 30 simulated seconds: Task A3 asserts it, and every later phase reruns it in its smoke test.
5. **New canvas strings outside the charset or over 26 characters for x9Flash**: `tests/lint.js` scans every new extras file; every task runs it.

---

## The standard phase loop (every task follows it)

Each task below lists its rows, files, interfaces and test assertions. Its steps are always:

- [ ] **Step 1: Write the failing test** `tests/<phase>.js` with the task's assertions (shape below).
- [ ] **Step 2: Run it, expect FAIL** (the new globals are undefined).
- [ ] **Step 3: Implement** the task's rows in its new file; add `<script src="js/extrasNN.js?v=N"></script>` after the previous extras file in index.html.
- [ ] **Step 4: Run the test, expect PASS**, then run `tests/lint.js` and `tests/smoke.js` (both PASS).
- [ ] **Step 5: Bug check**: follow superpowers:systematic-debugging for any error the smoke run or a live look at each touched mode shows; fix the root cause, rerun Step 4.
- [ ] **Step 6: Ship**: add a `patchnotes.js` entry (newest first, plain-language items), run `tools\bump-version.ps1`, then `git add -A; git commit -m "vX.YY: <phase title>"; git push`.

How to run a test: open the game in a **new** browser tab at `http://localhost:8766/index.html?t=<n>` (server: `tools/serve.ps1 -Port 8766`), then run in that tab:

```js
eval(await (await fetch('tests/_harness.js?'+Date.now())).text());
await runTest('tests/a1.js')   // → { pass: true|false, fails: [...], errs: [...] }
```

Close the tab when done.

Test file shape:

```js
// tests/a1.js
test('sell-out guess right gives a stop', async (t) => { ...; t.ok(cond, 'message'); });
```

---

### Task 0: Test harness

**Files:**
- Create: `tests/_harness.js`, `tests/lint.js`, `tests/smoke.js`

**Interfaces:**
- Produces: `runTest(path) -> Promise<{pass, fails, errs}>`; `test(name, fn)`; `t.ok(cond, msg)`; helpers `hx.stubSaves()`, `hx.mkCareer(pos)`, `hx.toSnap(wantOff, maxMs)`, `hx.step(frames, keys)`, `hx.playFull(mode, ms)`, `hx.newLeague()`, `hx.stripFields(obj, keys)`.
- `hx.stubSaves()` applies exactly: `x17Sess=()=>null; clearTimeout(_x45Timer); clearTimeout(_x27Timer); Storage.prototype.setItem=()=>{}; Storage.prototype.removeItem=()=>{}; LS.set=()=>true; xSave=()=>{}; x30Save=()=>{}; x31Save=()=>{}; saveLeague=()=>{};` plus an in-memory `LS.get` map.
- `hx.mkCareer`, `hx.toSnap` and `hx.step` are the helpers used in the v1.08 tests (`_mkCareer`, `_toSnap`, `_step`); `hx.playFull` is `_full` generalized to Quick Play, Exhibition, 2P, Daily, Arcade, Franchise, Career and College.
- `tests/lint.js`: fetches each `js/extras6*.js` and `js/extras7*.js` and fails on any `drawText(`, `floatText(` or `x9Flash(` string literal with a character outside the charset, or an `x9Flash` literal over 26 characters.
- `tests/smoke.js`: `hx.playFull` for 10 simulated seconds in each of the 8 modes; fails on any captured error or `console.warn`; also runs Review Focus 4 (first live snap in Quick Play within 30 simulated seconds, no keys).

- [ ] Steps 1-4 of the loop: the harness's own test is `tests/smoke.js`, which must PASS on v1.09 before any phase starts. No ship step (no game change); commit `tests/` with the design and plan.

---

## Track A: shared systems

### Task A1: On-field variety and rulebooks: `js/extras60.js`

**Rows:** A1.1-A1.12.

**Interfaces:**
- Produces:
  - `x60IsRanked() -> boolean`: true when `M.opts.daily`, `M.opts.arcadeRanked`, `M.opts.ladder` or `M.opts.ranked` is set. Every party feature in every later task checks it.
  - `x60IsParty() -> boolean`: true when `M.opts.party` is set; party games pay coins but feed no career highs, clubs, timeline, album or achievements.
  - `x60Rand() -> number in [0,1)`: in Daily it draws from a generator seeded by the day's seed; otherwise `rnd()`.
  - `SET.x60kickoff` (`'classic'|'modern'`, default `'classic'`), `SET.x60stars` (boolean, default false), `L.x60ot` (`'pro'|'untilwin'`, default `'pro'`).
  - Sell-out call (A1.1): keys 1-4 on defense pre-snap set `M.play.x60sell` to `'runL'|'runR'|'short'|'deep'`.
- Arcade challenges that post boards or award cups must set `opts.arcadeRanked = true` in their start call (edit `extras20.js` call sites).

**Test `tests/a1.js` asserts:**
- `x60IsRanked()` is true in a Daily start and false in Quick Play.
- With `x60sell = 'deep'` on a deep pass play, the defense's jump/pursuit bonus is applied (`M.play.x60sellHit === true`); with `'runL'` on that play, `M.play.x60sellHit === false` and a lane opens (`M.play.x60sellMiss === true`).
- College OT: from 3OT, a possession is a single 2-point try (`M.x60otMode === 'twoPt'`).
- Pro OT in Franchise: after the first-possession field goal, the other team gets the ball (`M.x60otPoss` has both sides).
- Each new penalty type in A1.4 can be produced by forcing its roll (`x60ForcePenalty(kind)`) and shows its flag text.
- Each A1.5 trick play name appears in the trick list and runs a snap without errors.
- `SET.x60stars = false` → no star power activates over 3 simulated games; `true` → at least one activation.
- In a Daily start, `STAR POWERS` and `CONDITION` are off even with the settings on.

### Task A2: A CPU that coaches like a person: `js/extras61.js`

**Rows:** A2.1-A2.9.

**Interfaces:**
- Consumes: `x60IsRanked()`.
- Produces: `x61PassWeight(ctx) -> number in [0,1]` where `ctx = {margin, secsLeft, down, dist, yardLine}`; `x61GoForIt(coach, ctx) -> boolean`; `x61Tell() -> string|null` (one line for film room and drive-starter cards); `SET.x61adapt` (`'off'|'normal'|'aggressive'`, default `'normal'`; forced `'normal'` in ranked games).
- Hooks: wraps `cpuOffPlay` and the CPU 4th-down decision.

**Test `tests/a2.js` asserts:**
- `x61PassWeight({margin:-2, secsLeft:240, down:1, dist:10, yardLine:40})` is between 0.4 and 0.65.
- `x61PassWeight({margin:-9, secsLeft:120, down:1, dist:10, yardLine:30})` > 0.8.
- Over 2,000 simulated 4th-and-1 decisions at midfield in the 2nd quarter across all CPU coaches, the go-for-it rate is between 0.6 and 0.8.
- After a CPU concept gains 8+ yards twice, the next call is the same concept flipped or from another formation in at least 40% of trials.
- After a sack, the next CPU call is a run or short pass.
- Play-action never increments the run-keying counter.

### Task A3: Broadcast package, no voice: `js/extras62.js`

**Rows:** A3.1-A3.14, plus the skip-all setting moved here from C1.2.

**Interfaces:**
- Produces:
  - `SET.x62skip` (`'full'|'short'|'off'`, default `'full'`); `x62Show(kind) -> boolean` (false when skipped).
  - `x62Card(kind, lines, ms)`: queues a lower-third; any key dismisses.
  - `x62Banner(text) -> boolean`: at most one storyline banner per quarter; returns false when rate-limited.
  - Drive log: `M.x62drive = {plays, yards, t0, marks: [...]}`.
- Coin toss (A3.5) runs itself: the visiting team calls; RECEIVE/DEFER is chosen by key within 3 seconds, or by the CPU.
- A3.14 win-probability strip: `SET.x62wp` (boolean, default false), replaces the momentum bar when on.

**Test `tests/a3.js` asserts:**
- After a scoring drive, a `drive` card was queued whose text matches `/DRIVE: \d+ PLAYS · -?\d+ YDS · \d+:\d\d/`.
- With `SET.x62skip = 'off'`, no cold open, coin toss or preview card is shown, and Quick Play reaches its first live snap within 1,800 frames with no key presses (Review Focus 4).
- Two `x62Banner` calls in one quarter: the first returns true, the second false.
- 3rd-and-12 shows `3RD & LONG`; 4th down inside the 10 with goal to go shows `4TH & GOAL`.
- A penalty shows the yellow FLAG slab, and the down-and-distance text color is not yellow.
- The two-minute warning card fires once per half.

### Task A4: Weather, stadiums, crowds, celebrations: `js/extras63.js`

**Rows:** A4.1-A4.15.

**Interfaces:**
- Consumes: `x62Banner`, `x62Card`, `x62Show`, `x60IsRanked`.
- Produces: `x63Stadium(team) -> {dome, turf, endArt, deck, crowd}`; `x63Wind() -> mph`; `x63FightSong(team) -> {key, bpm, motif}` (deterministic from team id); `x63Sfx(id)` with a per-id cooldown and 2-3 variants.

**Test `tests/a4.js` asserts:**
- At 25 mph wind, over 400 simulated 50-yard field goals the make rate is at least 8 points lower than at 0 mph; the run game's yards per carry changes by under 5%.
- Domes never get weather (`x63Stadium(t).dome` → weather `'clear'` in 50 starts).
- The pro crowd meter's home edge is smaller than the college one for equal fans.
- `x63FightSong(t)` returns the same value twice for one team and different values for two teams.
- `x63Sfx` called twice within its cooldown plays once.
- The cooler dump fires after a clinching win and not after an ordinary win.

### Task A5: Stats that remember: `js/extras64.js`

**Rows:** A5.1-A5.15.

**Interfaces:**
- Produces:
  - `X64_CLUBS`: an array of `{id, stat, min, label}` (1,000 rush, 1,000 rec, 4,000 pass, 5,000 pass, 2,000 rush, 10 sacks, 100 tackles, 15 TDs).
  - `L.x64clubs = {[id]: [{pid, season, value}]}`; `p.x64hi = {[stat]: value}` (career highs).
  - `x64Check(p, stat, value)`: fires the `JOINS THE CLUB` / `CAREER HIGH` banners through `x62Banner`.
  - `p.x64years = [{season, tid, stats}]`: follows the player across teams; Career athletes also carry high school and college rows.
  - `L.x64chains = {[recordId]: [{value, pid, season}]}`.
- Saved leagues only (Franchise, Commissioner, Career, College); party games (`x60IsParty()`) never write.

**Test `tests/a5.js` asserts:**
- A player who passes 1,000 rushing yards in a season is added to `L.x64clubs.rush1000` once (not again at 1,100).
- A traded player's `x64years` has rows for both teams, and the career totals equal the sum of the rows.
- Breaking a league record appends to `L.x64chains` and keeps the old holder.
- A league with no `x64*` fields (stripped) loads and advances a week without errors (Review Focus 1).
- A party game leaves `p.x64hi` unchanged.

---

## Track B: one phase per mode

Every B task's test also asserts Review Focus 1 (strip the phase's new fields and advance a week). B3-B6 also assert Review Focus 2 (a ranked game with all party toggles on has none active).

### Task B1: Franchise front office: `js/extras65.js`

**Rows:** B1.1-B1.15.

**Interfaces:**
- Consumes: `x62Banner`, `X64_*`.
- Produces: `x65Needs(team) -> [pos]`; `x65PickValue(round, pick, yearsOut) -> number`; `x65TradeFair(sideA, sideB) -> {ratio, label}`, where label is `'FAIR'` within ±15% and `'LOPSIDED'` otherwise; `x65OwnerType(team) -> 'WIN-NOW'|'PROFIT-FIRST'|'PATIENT'|'MEDDLER'`; `x65Snapshot()` / `x65Undo() -> boolean` (one undo per week).

**Test `tests/b1.js` asserts:**
- Over 3 simulated drafts, no CPU team takes a 1st-rounder at a position where it already has a starter under 27 rated 80+.
- Every CPU-to-CPU trade over a simulated season has `x65TradeFair` ratio within 0.85-1.15 and fills a need.
- After a simulated season, at least 90% of CPU teams are under the cap with 5%+ room.
- `x65PickValue(1,1,0) > x65PickValue(1,24,0)`, and `x65PickValue(2,1,1) < x65PickValue(2,1,0)`.
- `x65Undo()` after a sim restores the week number and the standings; a second undo the same week returns false.
- A player facing his former team gets the `REVENGE GAME` tag.

### Task B2: Commissioner reshapes the league: `js/extras66.js`

**Rows:** B2.1-B2.11.

**Interfaces:**
- Produces: `x66Expand(n, protectN)`; `x66Realign(divisions)`; `x66RuleVote() -> [{rule, yes, no, passed}]`; `L.x66freeze` (boolean); `x66SimSeasons(n)`.
- League-changing events run only when `L.commish` is true (the extras29 flag).

**Test `tests/b2.js` asserts:**
- `x66Expand(2, 10)` makes 34 teams; each new team has a full roster drawn only from unprotected players and a top-3 pick.
- With `L.x66freeze = true`, a simulated offseason runs no rule vote, relocation or expansion.
- A plain Franchise league (`L.commish` false) never runs `x66RuleVote` over 3 simulated offseasons.
- A vetoed CPU trade leaves both rosters unchanged.

### Task B3: Quick Play and Exhibition: `js/extras67.js`

**Rows:** B3.1-B3.8.

**Interfaces:**
- Consumes: `x60IsParty`, `x60IsRanked`, `x63Stadium`.
- Produces: `X67_PRESETS = {nofl, longbomb, sudden, fourdowns, backyard, survival}`; each preset sets `opts.party = true`; `opts.firstTo` (number); `opts.style` (boolean); `L.x67legends` (frozen teams).

**Test `tests/b3.js` asserts:**
- `RUN IT BACK` starts a game with the same two teams and the sides swapped.
- `firstTo: 21` ends the game when a team reaches 21.
- A LONG BOMB 40+ yard TD scores 9.
- A party game gives coins but leaves career highs unchanged.
- Review Focus 2.

### Task B4: 2-Player couch rivalry: `js/extras68.js`

**Rows:** B4.1-B4.9, B4.1 first.

**Interfaces:**
- Produces: `x68Record(a, b) -> {w, l, pts, longTD, streak}` keyed by sorted initials; P1 picks with keys `1-4`, P2 with `7-0`; nothing about a pick is drawn until both lock in; `opts.series` (`1|3|5`).

**Test `tests/b4.js` asserts:**
- After P1 locks a play, the page text and the canvas play-call region show no play name until P2 locks in (compare the DOM text before and after; only `READY ✓` appears).
- A best-of-3 ends after 2 wins.
- `x68Record('MJR','TOM')` equals `x68Record('TOM','MJR')` mirrored.
- Handicaps are off when TOURNAMENT RULES is on.

### Task B5: Daily Challenge ritual: `js/extras69.js`

**Rows:** B5.1-B5.10.

**Interfaces:**
- Consumes: `x60Rand`, the existing daily seed and the board client.
- Produces: `x69Streak() -> {streak, shields, lastDay}`; `x69Share(result) -> string`, plain text in the format `PIXEL GRIDIRON DAILY #214 W 24-21 | TD TD FG PUNT TO | STREAK 6`; `x69Post(board, row) -> Promise<'online'|'local'>`.
- SQL: append to `ONLINE_SETUP.md` a section "Daily ranked/practice, weekly ladder" with the `daily_scores` change (one ranked row per user per day plus an `attempt` column) and a `weekly_scores` table, both with read-all/insert-own RLS like the existing tables.

**Test `tests/b5.js` asserts:**
- Days 1, 2, 3 completed → streak 3; skipping day 4 with a shield → streak continues; without a shield → streak 1.
- `x69Share` output contains no emoji and matches the format above.
- The second finished attempt in a day is marked `PRACTICE` and not posted to the ranked board.
- With `fetch` stubbed to return 400, `x69Post` resolves `'local'`, throws nothing, and the board shows `ONLINE BOARD NOT SET UP YET` (Review Focus 3).
- The daily modifier is the same for two runs of one date and differs across 7 dates.
- Review Focus 2.

### Task B6: Arcade, small fields and big rules: `js/extras70.js`

**Rows:** B6.1-B6.13.

**Interfaces:**
- Consumes: `x60IsRanked`, `x60IsParty`, `x69Post`.
- Produces: arcade cards `backyard7`, `street`, `tugofwar`, `knockout`, `three20`, `goalline`, `punt pin`, `gauntlet`, `hands`, `returnduel`, `combine`; `x70Badge(card) -> tier 0-5`; `L`-free album `LS 'pg_x70album'`.
- SQL: append to `ONLINE_SETUP.md` the new `arcade_scores` mode values (`knockout`, `goalline`, `puntpin`, `gauntlet`, `hands`, `returnduel`, `combine`) by replacing its CHECK constraint.

**Test `tests/b6.js` asserts:**
- BACKYARD 7s puts 7 players per side on the field and has no punts or FGs.
- TUG OF WAR's end zones grow 10 yards after 5 sets.
- 3 TRIES FOR 20: an interception ends the run.
- Codes `200` / `111` / `404` set big heads / tournament rules / no punts, and no code takes effect in a ranked arcade game.
- Board posts with `fetch` stubbed to 400 save locally (Review Focus 3).
- A first-time feat adds exactly one album card; repeating it adds none.
- Review Focus 2.

### Task B7: Career and College pageantry: `js/extras71.js`

**Rows:** B7.1-B7.11.

**Interfaces:**
- Consumes: `x62Show`, `x63FightSong`, `X64_*`, `p.x64years`, the A1 overtime and targeting rules.
- Produces: `x71Toughest(W) -> [{tid, score}]`, ranked by road false starts and home win rate.

**Test `tests/b7.js` asserts:**
- A home upset of a ranked team triggers the field-storm state (`M.x71storm === true`), and a home win over an unranked team doesn't.
- The Career athlete's MY PLAYER table has high school, college and pro rows after a simulated move to the pros.
- An ejected Career athlete (targeting) is out for the next half.
- `x71Toughest` returns every school, sorted.

---

## Track C: small touches everywhere

### Task C1: Fewer clicks: `js/extras72.js`

**Rows:** C1.1-C1.14. C1.2 extends `SET.x62skip` to press rooms, commercial breaks and kickoff walk-ups.

**Interfaces:**
- Produces: `x72LastSave() -> {mode, slot}|null`; `x72Recent() -> [playId]`, the last 3 calls; same-play key `G`; hold `Tab` to run at 3× during CPU possessions, kickoffs and replays; number keys `1-9` for hub tabs; `/` or `Ctrl+K` opens the jump palette.

**Test `tests/c1.js` asserts:**
- CONTINUE resumes the most recently played mode.
- ESC closes every open modal type found by `document.querySelectorAll('.modal')`; Enter fires its first `.btn`.
- Holding Tab advances game time about 3× per frame during a CPU drive and 1× during a user drive.
- `G` re-calls the last play.

### Task C2: Clarity and accessibility: `js/extras73.js`

**Rows:** C2.1-C2.14.

**Interfaces:**
- Produces: `X73_GLOSSARY = {[abbr]: text}`; `SET.x73motion`, which overrides the shake, slow-mo, flash and confetti settings when on; `SET.x73cb` (`'off'|'protan'|'deutan'|'tritan'`); `SET.x73text` (`1|1.5|2`); `SET.x73keys` (key map); volume settings `SET.x73vol = {master, music, sfx, crowd}`.

**Test `tests/c2.js` asserts:**
- Every abbreviation found in the roster table headers has a glossary entry.
- With `x73motion` on, a big hit causes no camera shake.
- With `x73cb = 'deutan'`, the drive-meter good-zone color is not green, and the zone has ▼ brackets.
- A remapped jump key triggers a jump, and the old key no longer does.

### Task C3: Juice and flavor: `js/extras74.js`

**Rows:** C3.1-C3.14.

**Interfaces:**
- Consumes: `SET.x73motion`.
- Produces: `x74HitStop(ms)`, which pauses `update` and keeps rendering; `x74Nick(p) -> string|null`, deterministic per player.

**Test `tests/c3.js` asserts:**
- `x74HitStop(80)` pauses the play clock for 4-6 frames while `renderMatch` still runs; with `x73motion` on, it pauses for none.
- `x74Nick(p)` is stable across calls and uses only the canvas charset.

### Task Z: Final sweep

- [ ] Run every `tests/*.js` in one tab; all PASS.
- [ ] Use superpowers:systematic-debugging across all modes, as in the v1.07 bug sweep: play each mode live, check console errors, saves that load, and the skip settings.
- [ ] Ship a "Bug sweep" version as in the loop's Step 6.
