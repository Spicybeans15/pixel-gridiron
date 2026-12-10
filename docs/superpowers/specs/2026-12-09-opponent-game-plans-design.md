# Opponents that play you differently: game plans, coach styles, new looks

Date: 2026-12-09 · Target: v1.04 (part 1) and v1.05 (part 2)

## Why

The player says games feel the same every time because **the other team plays them the same way every game**.

Today the computer has one offensive and one defensive playbook per team. It picks a random play from that book every snap, nudged only by down and distance (`cpuOffPlay` and `cpuDefPlay` in `js/engine.js:320`). A few patches add reactions:

- `js/extras9.js:195`: defense keys on a play you repeat.
- `js/extras15.js:172`: offense throws to the sideline late and goes quick against blitzes.
- `js/extras22.js:177`: QB sneaks.

Nothing gives a team an identity or a plan. Two teams with the same book are interchangeable, and Week 1 looks like Week 14.

**Success:** across a season, the player can tell opponents apart. Some come after them with blitzes, some sit in coverage, some load the box. An opponent changes its approach at halftime when the player is winning one way. The player can't always read the coverage before the snap.

## Goals

1. **Coach styles.** Every computer team has an offensive style and a defensive style, which set how it picks plays.
2. **Game plans.** Before each game, the opponent builds a plan against the player. It shifts its play weights toward stopping what the player does well.
3. **Halftime adjustments.** At halftime the opponent re-weights against what worked for the player in the first half, and says so on screen.
4. **Film shows the plan.** In Franchise, College and Career, the film room also shows the opponent's style and plan.
5. **New looks** (part 2):
   - a new defensive front (3-3-5 Stack) and its own defensive playbook
   - simulated pressures
   - new offensive formations (Empty, Heavy) with plays that use them
6. **Disguises** (part 2). The computer defense sometimes shows one safety shell before the snap and plays another after it.
7. **Every mode** that has a computer team calling plays.

## Non-goals

- The player's own play-call screen doesn't change, except that the new plays from part 2 appear in the shared playbooks and the player can call them too.
- The player can't disguise their own coverage. The computer offense has no way to read a disguise, so it would do nothing.
- No new controls or keys.

## Anti-goals (a failure even if it works)

- **Cheating.** The computer must not see the player's actual play call before the snap. Plans use ratings and the player's past tendencies only. The existing repeat-play keying stays as it is.
- **Unbeatable.** A plan shifts weights; it never removes plays. Every call in the book keeps at least a small chance.
- **Slower games.** The halftime notice is one banner of about 2 seconds, shown with the existing `queueBanner`. There are no new screens mid-game.
- **Broken saves or film.** Old saves load fine, and styles are derived when they're missing. Film's "studied calls" must come from the plan-weighted list so FILM READ stays honest.
- **A broken tutorial.** The guided play-through keeps its fixed behavior.

## Constraints

- Plain-JS globals wrapped by reassignment, as in the rest of the game. New code goes in `js/extras57.js` (part 1) and `js/extras58.js` (part 2), loaded after extras56 in `index.html`.
- Canvas text is limited to the game's charset (no `$`). HTML symbols are limited to ◀ ▶ ▲ ▼ ✕ ✓ ★ ·.
- No real team, coach, NFL or other trademarked names in new content.
- Every publish bumps the version and adds a patch note. Tests run in a separate tab with saving stubbed.

## Approaches considered

- **A. Game plans and coach styles only.** This fixes the choices but not the looks.
- **B. More plays and looks only.** The field looks fresher, but picks stay random, so it goes stale again.
- **C. Both, decisions first (chosen by the player).** Part 1 is A, which fixes the actual complaint. Part 2 adds the new looks and disguises so the same call doesn't always look the same before the snap.

## Design

### Part 1: decisions (v1.04)

**Styles.** Each computer team gets `x57` styles: offense and defense, each with a strength from 1 to 3.

| Defense style | What it does to play weights |
|---|---|
| BLITZ HAPPY | Blitz calls x2.5, Cover 0 and Cover 1 x1.5 |
| BEND DON'T BREAK | 2-high and Tampa calls x2, blitzes x0.4 |
| LOCKDOWN | Man calls x2, press shown more often |
| SWARM | Balanced, but adjusts twice as hard to the plan and at halftime |

| Offense style | What it does to play weights |
|---|---|
| AIR IT OUT | Pass share +15 points, deep concepts x2 |
| GROUND & POUND | Run share +20 points, play action x1.5 |
| BALANCED | No change |
| QUICK GAME | Quick drops and screens x2, deep x0.6 |

These reuse the existing College coordinator labels in `X36_OPB` and `X36_DPB` where they overlap.

**Where styles come from:**

- **College:** from the coordinator traits where a school has them. Otherwise derived from the playbook (`46 Bear` → BLITZ HAPPY, `Tampa 2` → BEND DON'T BREAK, and so on).
- **Pro teams (Franchise, Commissioner, Quick Play, Exhibition, Daily, Arcade):** derived from the playbook plus a deterministic hash of team id and head coach name, so a team keeps its identity between seasons.
- **Strength:** comes from coach rating, using the pro HC ovr or the college coach rating, with 2 as the default.

**Game plan.** Built at `startMatch` for the computer side and stored as `M.x57plan`:

- *Against the player's offense:*
  - Compare the player's passing rating and rushing rating with `teamRatings`.
  - In Franchise, College and Career, also use a rolling run/pass share from the player's last 3 games, stored on the save as `x57tend`.
  - The output is one focus: STOP THE RUN, TAKE AWAY DEEP, PRESSURE THE QB or KEEP IT IN FRONT. Each focus is a weight multiplier set on the defensive calls.
- *Against the player's defense:*
  - Compare the player's pass D and run D ratings.
  - The output is one focus: RUN AT THEM, ATTACK DEEP, GET IT OUT QUICK or BALANCED.
- **Final weights:** base down-and-distance weight × style × plan focus × strength. Every call keeps a floor of 0.15 so nothing disappears.

**Halftime adjustment:**

- During the game, track the player's yards per play by bucket: run, short pass and deep pass on offense; and the same buckets allowed on defense.
- At halftime, the bucket hurting the computer most becomes a second focus, applied at 1.5x for SWARM and 1x for the other styles.
- A banner shows the change, e.g. "THEY'RE ADJUSTING · MORE DEEP ZONE" or "THEY'RE ADJUSTING · LOADING THE BOX".

**Visibility:**

- The pregame card shows the opponent's two styles.
- The film room (all three film modes) adds a THEIR GAME PLAN line with the style, the plan focus and which calls they favor. The defensive call list and FILM READ draw from the plan-weighted list.
- With no film studied, the plan focus shows as "?".

**Modes:**

- The wrappers sit on `cpuOffPlay` and `cpuDefPlay`, so every mode with a computer team gets this automatically: Franchise, Commissioner, College, Career, Quick Play, Exhibition, Daily Challenge, Arcade modes and Practice.
- In Career, the computer also calls plays for the player's own team when the player isn't the QB. That team uses its own coach's style but no plan against itself, so it plays like a real team.
- The tutorial is skipped by a guard flag.
- 2-Player has no computer play caller, so only the part 2 content reaches it.

### Part 2: new looks (v1.05)

**New front and book:**
- `FRONTS['335']`, a 3-3-5 Stack: 3 DL, 3 stacked LBs at about 4.5 yards, and a third CB as a hybrid.
- A new `3-3-5 Stack` defensive playbook with about 8 calls.
- Its style mapping is BLITZ HAPPY or SWARM.

**Simulated pressures:** about 6 calls spread across the existing books. Two LBs walk up as if blitzing (pre-snap spot at about 1.5 yards), then one drops. Four still rush, using the existing `rush` and `drop` fields.

**New formations:**
- `FORMS.empty`: shotgun, 5 receivers, no back.
- `FORMS.heavy`: I-formation with 2 TE and a FB.
- About 12 new offensive plays across the existing books that use them.
- GROUND & POUND favors Heavy; AIR IT OUT and QUICK GAME favor Empty.
- Running backs line up wide on Empty plays.

**Disguises:**
- After `setupPlay`, when the computer is on defense and not in a rebuild, roll a disguise chance: BEND DON'T BREAK 35%, LOCKDOWN 25%, the others 20%.
- The safeties' pre-snap spots move to the opposite shell: a 2-high play shows 1-high, and a 1-high play shows 2-high.
- After the snap, their existing assignments carry them to the real landmarks.
- FILM READ (`P.x54Read`) still tells the truth. That's the reward for studying film.

## Left to the builder

- Exact multipliers, the plan thresholds and the yards-per-play buckets, tuned so no single focus decides a game.
- The exact new plays and their route combos, fitting each book's identity.
- Where to hook halftime: find the existing halftime point in the engine.
- Confirming that the safeties' movement after the snap doesn't depend on `homeX`/`homeY`. If it does, reset home spots at the snap for disguised safeties.
- Test plan: simulate a College season and a Franchise season and log per-team call mixes, to show that different styles produce visibly different blitz and coverage rates and that the halftime banner fires. Play one live snap with a disguise and check that the safeties rotate.
