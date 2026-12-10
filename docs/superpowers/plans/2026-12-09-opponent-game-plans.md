# Opponent Game Plans Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Computer teams play the user differently. They have coach styles, build a game plan against the user, adjust at halftime and show it on film (v1.04). Part 2 adds a new front, simulated pressures, Empty and Heavy formations, and disguised coverages (v1.05).

**Architecture:** Two new files wrap existing globals by reassignment, the project's pattern:
- `js/extras57.js` wraps `cpuOffPlay`, `cpuDefPlay`, `startMatch`, `setupPlay`, `GameUI.showHalftime`, `x14Room` and `x54RoomModal`. It turns the random pick into a weighted pick: down-and-distance × style × plan × halftime focus.
- `js/extras58.js` adds data (front, book, plays, formations) by mutating `FRONTS`, `FORMS`, `OFF_PLAYBOOKS` and `DEF_PLAYBOOKS` in place, plus a `setupPlay` post-step for sim-pressure and disguise alignments.

**Tech Stack:** Plain browser JS globals, no build step, no Node or Python. Tests are JS snippets run in a separate browser tab against `http://localhost:8766/index.html?t=<n>` with saving stubbed.

**Spec:** `docs/superpowers/specs/2026-12-09-opponent-game-plans-design.md`

## Global Constraints

- New files load after `js/extras56.js` in `index.html` as `js/extras57.js?v=<current>` and `js/extras58.js?v=<current>`.
- Canvas text charset: A-Z, 0-9 and `- . ! : ' / space ? + # & % < > · — ( ) ,`. No `$`, no lowercase in canvas banners.
- HTML symbols allowed: ◀ ▶ ▲ ▼ ✕ ✓ ★ ·
- No real team, coach, NFL, EA, Madden, Retro Bowl, Hoop Land or Heisman names in content.
- Every call keeps a weight floor of **0.15**, so nothing disappears.
- The computer must never read the user's current play call. The inputs are ratings, `team.x57tend`, and in-game yards from plays already run.
- Skip everything when `M.opts.x24` (the tutorial) is set. 2-Player (both sides `isUser`) gets no plan.
- Every publish: `tools\bump-version.ps1`, then a patch note in `js/patchnotes.js` (newest first), then commit and push to `Spicybeans15/pixel-gridiron`.
- Test stub, run first in every test tab:
  ```
  x17Sess=()=>null; try{clearTimeout(_x45Timer);clearTimeout(_x27Timer)}catch(e){} Storage.prototype.setItem=()=>{}; Storage.prototype.removeItem=()=>{}; LS.set=()=>{}; xSave=()=>{}; x30Save=()=>{}; x31Save=()=>{}; saveLeague=()=>{};
  ```
  Never call startFranchise or deleteSlot. Test in a new tab, never the user's tab, and close it afterwards.

## Review Focus

1. **An old save with no styles:** a team without `x57` loads and plays. Styles are derived lazily on first use and never throw. (Test in Task 1.)
2. **Exotic match setups:** CPU vs CPU watch/sim games, 2-Player, the tutorial and Practice must not throw from the wrappers, and the tutorial's play choice must be unchanged. (Test in Task 2.)
3. **Rebuilds:** audibles, U defensive audible and hot routes call `setupPlay` under `M.rebuild`. A disguise or sim-pressure must not re-roll or stack on a rebuild. (Test in Task 6.)
4. **Film honesty:** a studied call shown in the film room must be one the opponent can actually call, and FILM READ must still fire on disguised plays. (Test in Task 4 and Task 6.)
5. **Weights stay sane:** blowouts, 4th-quarter comebacks and 2-minute drills keep the existing late-game overrides from extras15 (sideline throws) and the prevent rule. The plan multiplies; it never replaces those branches. (Test in Task 2.)

---

### Task 1: Coach styles

**Files:**
- Create: `js/extras57.js`
- Modify: `index.html` (add the script tag after extras56)

**Interfaces:**
- Produces:
  - `X57_DSTY = ['BLITZ HAPPY', "BEND DON'T BREAK", 'LOCKDOWN', 'SWARM']`
  - `X57_OSTY = ['AIR IT OUT', 'GROUND & POUND', 'BALANCED', 'QUICK GAME']`
  - `x57Style(team) -> { d: string, o: string, str: 1|2|3 }`, cached on `team.x57`
  - `x57IsBlitz(dp) -> bool`: use the same rule as `x54Tend`'s blitz
  - `x57IsDeep(op) -> bool`: any route in `['go','post','seam','fade','corner','deepOver','glance','sail','wheel']`

- [ ] **Step 1: Write the test** (run in a test tab after the stub)
  ```js
  const L = newLeague(4); window.LEAGUE = L;
  const s = L.teams.map(t => x57Style(t));
  console.assert(s.every(x => X57_DSTY.includes(x.d) && X57_OSTY.includes(x.o) && x.str >= 1 && x.str <= 3), 'valid styles');
  console.assert(new Set(s.map(x => x.d)).size >= 3, 'variety across league');
  const t = L.teams[0]; const a = JSON.stringify(x57Style(t)); delete t.x57; console.assert(JSON.stringify(x57Style(t)) === a, 'deterministic');
  const W = x30NewWorld(2026); console.assert(W.schools.every(t => x57Style(t).d), 'college schools get styles');
  ```
- [ ] **Step 2: Run it.** Expected: `x57Style is not defined`.
- [ ] **Step 3: Implement `x57Style(team)`**
  - **Base defense style:** from `team.defPB`: `46 Bear` → BLITZ HAPPY, `Tampa 2` → BEND DON'T BREAK, `Nickel 4-2-5` → LOCKDOWN, `4-3 Over` → SWARM, `3-4 Odd` → BLITZ HAPPY, `Dime 4-1-6` → BEND DON'T BREAK, `3-3-5 Stack` → SWARM (Task 5).
  - **Base offense style:** `Air Raid` and `Air Coryell` → AIR IT OUT, `Shanahan Wide Zone` → GROUND & POUND, `West Coast` → QUICK GAME, `Erhardt-Perkins` → BALANCED, `Spread RPO` → GROUND & POUND.
  - **College:** when `X30UI.W` holds the team and `x36Schemes`-style traits exist on CPU coordinators, prefer `X36_DPB` and `X36_OPB` reverse lookups (BLITZ HAPPY, BEND DON'T BREAK, LOCKDOWN and SWARM map 1:1; AIR RAID → AIR IT OUT, GROUND & POUND → GROUND & POUND, BALANCED → BALANCED, SPREAD → QUICK GAME).
  - **Variety:** a deterministic hash of `team.abbr + (HC name)` moves 1 in 3 teams to a neighbouring style in the list, so two teams with the same book can differ.
  - **Strength:** HC ovr from `team.coaches.HC.ovr` (pro) or `x33Hc(W)[team.id].r` (college). Under 70 → 1, 70-84 → 2, 85 and up → 3. Default 2.
- [ ] **Step 4: Add the script tag. Reload the tab, run the test.** Expected: no assertion failures, no console errors.
- [ ] **Step 5: Commit** `git add js/extras57.js index.html; git commit -m "x57: coach styles"`

### Task 2: Weighted play calling with style and plan

**Files:** Modify `js/extras57.js`

**Interfaces:**
- Consumes: `x57Style`, `x57IsBlitz`, `x57IsDeep`
- Produces:
  - `M.x57 = { home: {sty, plan, half}, away: {...} }`, built in a `startMatch` wrapper. `plan` is a focus string or null, and `half` is a focus string or null.
  - Defensive focuses: `'STOP THE RUN'`, `'TAKE AWAY DEEP'`, `'PRESSURE THE QB'`, `'KEEP IT IN FRONT'`
  - Offensive focuses: `'RUN AT THEM'`, `'ATTACK DEEP'`, `'GET IT OUT QUICK'`, `'BALANCED'`
  - `x57DefMult(dp, sty, focus) -> number`
  - `x57OffMult(op, sty, focus) -> number`
  - `x57Plan(cpuTeam, userTeam) -> { d: focus, o: focus }`
  - `team.x57tend = [{ r: runPlays, p: passPlays }]`, the user team's last 3 games, pushed in the `startMatch` `onEnd` path

- [ ] **Step 1: Write the test**
  ```js
  // build a match without opening a game screen: call x57Plan + mults directly
  const L = newLeague(4); window.LEAGUE = L; const u = L.teams[4];
  const blitz = DEF_PLAYBOOKS['46 Bear'].plays.find(x57IsBlitz), soft = DEF_PLAYBOOKS['Tampa 2'].plays.find(p => p.cov === 't2');
  console.assert(x57DefMult(blitz, {d:'BLITZ HAPPY',str:2}, null) > x57DefMult(blitz, {d:"BEND DON'T BREAK",str:2}, null), 'style changes blitz weight');
  console.assert(x57DefMult(soft, {d:'BLITZ HAPPY',str:2}, null) >= 0.15, 'floor');
  u.x57tend = [{r:40,p:10},{r:38,p:12},{r:41,p:9}];
  console.assert(x57Plan(L.teams[0], u).d === 'STOP THE RUN', 'run-heavy user gets STOP THE RUN');
  // a pick distribution differs by style
  const cnt = sty => { let b = 0; for (let i = 0; i < 400; i++) { const w = DEF_PLAYBOOKS['4-3 Over'].plays.map(p => x57DefMult(p, sty, null)); let r = Math.random() * w.reduce((a,c)=>a+c,0), k = 0; while ((r -= w[k]) > 0) k++; b += x57IsBlitz(DEF_PLAYBOOKS['4-3 Over'].plays[k]) ? 1 : 0; } return b / 400; };
  console.assert(cnt({d:'BLITZ HAPPY',str:3}) - cnt({d:"BEND DON'T BREAK",str:3}) > 0.2, 'blitz rate gap > 20 points');
  ```
  Also in this test: start a Quick Play match against the CPU, then a tutorial match (`x24` path through its own start button), and call `cpuDefPlay()` and `cpuOffPlay()` 50 times each in both. Expect no throws. In the tutorial, `M.x57` is undefined.
- [ ] **Step 2: Run it.** Expected: `x57DefMult is not defined`.
- [ ] **Step 3: Implement**
  - **Style multipliers:** use the values in the spec's tables. Scale by strength: `1 + (mult - 1) * [0.6, 1, 1.3][str-1]`.
  - **Plan multipliers (defense):**
    - STOP THE RUN: calls in `46` or `335` fronts, or with any rush, ×1.8; Dime ×0.5.
    - TAKE AWAY DEEP: c2, t2, c4, c6, c2i ×1.8; c0 ×0.4.
    - PRESSURE THE QB: blitzes ×1.8.
    - KEEP IT IN FRONT: c3, c4, c6 ×1.6; c0 ×0.5.
  - **Plan multipliers (offense):**
    - RUN AT THEM: runs ×1.8.
    - ATTACK DEEP: `x57IsDeep` ×1.8.
    - GET IT OUT QUICK: `drop==='q'` or screen ×1.8.
  - **Choosing the plan (`x57Plan`):**
    - Run share = sum of r / (r + p) over `userTeam.x57tend`. When there's no history, use `teamRatings(user).run` vs `.pass`.
    - Defense: run share > 0.55 → STOP THE RUN. Pass rating ≥ 80 and pass share > 0.55 → TAKE AWAY DEEP. Pass protection weak (user OL avg ovr < 70) → PRESSURE THE QB. Otherwise KEEP IT IN FRONT.
    - Offense: user `rdef < pdef - 4` → RUN AT THEM. User `pdef < rdef - 4` → ATTACK DEEP. User defense blitz-heavy in `team.x57tend` (store `b`, blitz calls, too) → GET IT OUT QUICK. Otherwise BALANCED.
  - **Wrapping `cpuDefPlay`:**
    - If `!M.x57 || x24On()`, return the original.
    - Keep the original's special branches by calling it first. If it returned from the extras9 keyed branch (`M.x9 && M.x9.keyed && offC().isUser`), return it untouched.
    - Otherwise re-pick: weight each play in the book by `engine base weight × x57DefMult(p, sty, plan) × (half ? x57DefMult(p, sty, half) : 1)`, with a floor of 0.15. The engine base weight is copied from `engine.js:331-338` into `x57BaseDef(p)`.
  - **Wrapping `cpuOffPlay`:**
    - Call the original first. If the result came from the extras15 late-game or anti-blitz branches, or from the extras22 sneak, keep it.
    - Detect those branches by checking whether `M.qtr>=4&&M.clock<150&&scoreDiff()<0`, `M.x15Beat` was just set, or the result has no `f`.
    - Otherwise re-pick with `runP` adjusted by style (AIR IT OUT −0.15, GROUND & POUND +0.20) and the plan (RUN AT THEM +0.15), clamped to 0.05-0.85. Then pick within the type by `x57OffMult`.
  - **Recording tendencies:** in the `startMatch` wrapper, wrap `opts.onEnd`. Before calling it, push `{ r, p, b }` for the user team onto `userTeam.x57tend` and keep the last 3. Counts come from a `setupPlay` wrapper that tallies `op.t` on user offense and `x57IsBlitz(dp)` on user defense into `M.x57count`.
- [ ] **Step 4: Run the test.** Expected: all asserts pass, no console errors.
- [ ] **Step 5: Commit** `git commit -am "x57: weighted CPU play calling by style and game plan"`

### Task 3: Halftime adjustment

**Files:** Modify `js/extras57.js`

**Interfaces:**
- Consumes: `M.x57`
- Produces:
  - `M.x57yds = { home: {run:[yds,n], short:[...], deep:[...]}, away: {...} }`, keyed by the side that had the ball
  - `x57Half()`, called from a `GameUI.showHalftime` wrapper; sets `M.x57[cpuSide].half` and `M.x57msg`

- [ ] **Step 1: Write the test**
  ```js
  // in a live Quick Play match after the stub:
  M.x57yds = { home: { run:[10,10], short:[20,10], deep:[120,6] }, away: { run:[60,10], short:[30,10], deep:[0,2] } };
  x57Half(); const cpu = M.T.home.isUser ? 'away' : 'home';
  console.assert(M.x57[cpu].half === 'TAKE AWAY DEEP' || M.x57[cpu].half === 'STOP THE RUN', 'a defensive half focus');
  console.assert(/^THEY'RE ADJUSTING · /.test(M.x57msg), 'message set');
  ```
  The expected focus is whichever user-offense bucket has the highest yards per play: deep (20 ypp) → TAKE AWAY DEEP when the user is home.
- [ ] **Step 2: Run it.** Expected: `x57Half is not defined`.
- [ ] **Step 3: Implement**
  - **Tracking:** in the `setupPlay` wrapper, before the original runs, close the previous play. Add `M.ts[prevPoss].yds - prevYds` to the bucket of the previous `op` (`run`, or `x57IsDeep` → `deep`, else `short`), then snapshot the current play's values.
  - **`x57Half()`:**
    - For the CPU defense, take the user-offense bucket with the highest yards per play (min 3 plays) and map it: run → STOP THE RUN, deep → TAKE AWAY DEEP, short → KEEP IT IN FRONT.
    - For the CPU offense, take the user-defense bucket with the highest yards per play allowed and map it: run → RUN AT THEM, deep → ATTACK DEEP, short → GET IT OUT QUICK.
    - SWARM applies the half focus at ×1.5 strength. Implement this by passing `str+1` capped at 3 into the multiplier scaling.
  - **Display:**
    - Set `M.x57msg` to `THEY'RE ADJUSTING · ` plus the label: `MORE DEEP ZONE`, `LOADING THE BOX`, `KEEPING IT IN FRONT`, `RUNNING AT YOU`, `TAKING SHOTS DEEP` or `GETTING IT OUT QUICK`.
    - Insert it as a `<p class="y">` in the halftime panel.
    - Queue `queueBanner("THEY'RE ADJUSTING", label, 2, '#ff9a3c')` on the first `setupPlay` of Q3, once.
- [ ] **Step 4: Run the test, then sim a full Quick Play game with `window._adv`.** Expected: the banner appears in the Q3 pbp/banner queue, no errors.
- [ ] **Step 5: Commit** `git commit -am "x57: halftime adjustments"`

### Task 4: Show the plan (pregame and film)

**Files:** Modify `js/extras57.js`

**Interfaces:**
- Consumes: `x57Style`, `x57Plan`, `x54Ctx`, `x14Opp`, `x54Seen`, `x54Order`
- Produces: `x57PlanHtml(team, userTeam, studied: bool) -> string`

- [ ] **Step 1: Write the test**
  ```js
  // College world, coach mode, FILM hours 4 (see extras54 x46H): open the film room
  x54RoomModal(); console.assert(/THEIR GAME PLAN/.test($('#modal').textContent), 'plan in film room');
  console.assert(/BLITZ HAPPY|BEND DON'T BREAK|LOCKDOWN|SWARM/.test($('#modal').textContent), 'style shown');
  // with 0 film hours the focus shows as ?
  ```
  Also test that every name in `x54Order(...)` for that team exists in its current `DEF_PLAYBOOKS[team.defPB].plays`.
- [ ] **Step 2: Run it.** Expected: no THEIR GAME PLAN text.
- [ ] **Step 3: Implement**
  - **Film room:** wrap `x54RoomModal` and `x14Room` and insert `x57PlanHtml` before the play cards. Its content: `THEIR GAME PLAN: <b>STYLE</b> defense · <b>STYLE</b> offense · plan: <b>FOCUS</b> (or ?)` plus `They lean on: ` and the top 3 weighted calls by name, only when studied.
  - **Film order:** change film's studied order to plan weight. Wrap `x54Order(plays, key)` so it sorts by `x57DefMult` weight × the existing hash, so the most likely calls are studied first. Keep it deterministic for a given key.
  - **Pregame:** add an alert line in the `startMatch` wrapper via `M.alerts.push({txt: 'Their coach: STYLE defense, STYLE offense.'})` for every mode with a CPU opponent.
- [ ] **Step 4: Run the test.** Expected: pass. Open the Franchise film room (`x14Room`) too and check the line is there.
- [ ] **Step 5: Bump, patch note v104** ("They have a plan for you"), commit and push. Close the test tab.

### Task 5: New front, book, sim pressures and formations

**Files:**
- Create: `js/extras58.js`
- Modify: `index.html`

**Interfaces:**
- Produces:
  - `FRONTS['335'] = { name: '3-3-5 Stack', ids: {DL:3, LB:3, CB:3, S:2}, DL: [[1,-2.6],[1,0],[1,2.6]], LB: [[4.5,-3.2],[4.5,0],[4.5,3.2]] }`
  - `DEF_PLAYBOOKS['3-3-5 Stack']`, `FORMS.empty`, `FORMS.heavy`
  - The `sim: 1` flag on defensive plays

- [ ] **Step 1: Write the test**
  ```js
  console.assert(FRONTS['335'] && DEF_PLAYBOOKS['3-3-5 Stack'].plays.length === 8, 'new book');
  console.assert(Object.values(DEF_PLAYBOOKS).flatMap(b => b.plays).filter(p => p.sim).length >= 6, 'sim pressures');
  const offN = Object.values(OFF_PLAYBOOKS).flatMap(b => b.plays).filter(p => p.f === 'empty' || p.f === 'heavy').length; console.assert(offN >= 12, 'new formation plays');
  // every new play sets up: loop each new play through a Quick Play setupPlay without throwing
  ```
- [ ] **Step 2: Run it.** Expected: the asserts fail.
- [ ] **Step 3: Implement**
  - `FORMS.empty = { name: 'Shotgun Empty', qb: [-5,0], skill: [['WR',-0.5,-19],['WR',-1.5,-11],['RB',-1.5,-4.5],['WR',-1.5,11],['WR',-0.5,19]] }`
  - `FORMS.heavy = { name: 'I-Form Heavy', qb: [-1.2,0], skill: [['TE',-1,-3.8],['TE',-1,3.8],['WR',-0.5,19],['FB',-4.2,0],['RB',-7,0]] }`
  - **3-3-5 Stack book, 8 calls:**
    - Stack Cover 3 (c3)
    - Stack Quarters (c4)
    - Stack Cover 1 (c1, rush LB2)
    - Stack Fire (c3, rush LB1+LB3, drop DL1)
    - Stack Zero (c0, rush LB1, LB2, LB3)
    - Stack Cover 6 (c6)
    - Stack Sim (c3, rush CB3, drop DL3, sim 1)
    - Stack 2-Man (2m)
  - **Sim pressures:** add 6 calls with `sim:1`, each with rush 1 LB and drop 1 DL, so 4 still rush:
    - 4-3 Over: Sim Cross
    - 3-4 Odd: Creeper
    - Tampa 2: Tampa Sim
    - Nickel 4-2-5: Nickel Creeper
    - 46 Bear: Bear Sim
    - Dime 4-1-6: Dime Sim
  - **About 12 offensive plays across the 6 books using empty or heavy,** each fitting its book: Empty quick game in West Coast and Air Raid, Empty verticals in Air Coryell, Heavy power and PA in Shanahan, Erhardt-Perkins and Spread RPO. Use only existing route names.
  - **The 335 front in other systems:** `x57Style` maps `3-3-5 Stack` → SWARM. College and pro team generation must be able to pick the new book: check where `defPB` is randomly assigned and add it to that pool only if it's a list built from `Object.keys(DEF_PLAYBOOKS)`; otherwise leave it user-selectable only.
- [ ] **Step 4: Run the test.** Expected: pass. Draw a diagram for a new play in the playbook screen (`drawAllDiagrams`) with no errors.
- [ ] **Step 5: Commit** `git commit -am "x58: 3-3-5 Stack, sim pressures, Empty and Heavy"`

### Task 6: Sim-pressure alignment and disguises

**Files:** Modify `js/extras58.js`

**Interfaces:**
- Consumes: `x57Style`, `M.play`, `M.rebuild`, `P.x54Read`
- Produces: `M.play.x58Dis` (the shell shown, `'1H'` or `'2H'`) or undefined

- [ ] **Step 1: Write the test**
  ```js
  // live Quick Play, user on offense, CPU defense: force a disguise
  const d = DEF_PLAYBOOKS['Tampa 2'].plays.find(p => p.cov === 't2'); window._x58Force = 1; setupPlay(M.play.op, d);
  const ss = M.ents.filter(e => e.side === 'def' && e.pos === 'S');
  console.assert(M.play.x58Dis === '1H' && Math.abs(ss[0].y - ss[1].y) < 6, '2-high shown as 1-high');
  const before = ss.map(e => e.x + ',' + e.y).join('|'); M.rebuild = true; setupPlay(M.play.op, d); M.rebuild = false;
  console.assert(M.play.x58Dis === '1H', 'rebuild keeps the same disguise');
  // snap and step 60 frames: safeties end up wide apart (real Tampa 2 halves)
  snapBall(); for (let i = 0; i < 90; i++) update(1/60); console.assert(Math.abs(ss[0].y - ss[1].y) > 12, 'rotated to real shell');
  // sim pressure: a sim:1 play shows its dropping LB at <= 2.5 yds pre-snap
  ```
- [ ] **Step 2: Run it.** Expected: `x58Dis` is undefined.
- [ ] **Step 3: Implement**
  - Add a `setupPlay` wrapper after extras57's.
  - **Sim pressure:** if `dp.sim`, walk every LB in `P.cov` up to `los + 1.6` and set `homeX`.
  - **Disguise:** if the CPU is on defense and not the tutorial, roll by style: BEND DON'T BREAK 0.35, LOCKDOWN 0.25, others 0.20 (`window._x58Force` forces it for tests).
    - On a rebuild with the same `dp`, reuse the last result.
    - A 2-high coverage (c2, t2, c4, c6, c2i, 2m) shows 1-high: one safety at `los+13, MID_Y`, the other at `los+7` over the strong side.
    - A 1-high coverage (c1, c3) shows 2-high: safeties at `los+12, MID_Y±9`.
    - Set `homeX` and `homeY` to the shown spot. Verify in the engine's update loop that coverage movement steers to `assign` landmarks, not home. If it uses home, restore the real home at `snapBall` through a `snapBall` wrapper.
  - **FILM READ:** if `P.x54Read`, the existing MAN/ZONE/DEEP tags stay on.
  - **Tests:** add the "safeties rotate" assertion from Step 1.
- [ ] **Step 4: Run the test, then play 20 snaps with `window._adv`.** Expected: no errors, and at least one disguise logged.
- [ ] **Step 5: Bump, patch note v105** ("New looks"), commit and push. Close the test tab.
