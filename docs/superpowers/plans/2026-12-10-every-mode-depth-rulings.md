# Every-mode depth: rulings and deferred minors (from the build ledger)

Ruling: work directly on main and push each phase — the user's standing rule publishes every version to GitHub main and they chose no stops — cost if wrong: phases land on main without a branch.
Task 0: Ruling: harness clicks PLAY WITHOUT A PLAN and 4th-down buttons to get through Franchise; College smoke reuses the Career world with mode set to college — cost if wrong: College-only screens are not smoke-tested.
Task A1: Ruling: settings live in GSET (the plan said SET; the game has no SET) and new options are SETTING_ROWS entries — later tasks use GSET.* — cost if wrong: none, naming only.
Task A1: Ruling: sell-out keys are 6-9 (not 1-4) so they never clash with number-key passing — cost if wrong: players must learn different keys than the report.
Task A1: Ruling: arcade games count as ranked when they have opts.scenario/cup/tourney, set in a startMatch wrapper instead of editing extras20 call sites — cost if wrong: a scenario without a board is treated as ranked (party features off).
Task A1: Ruling: block in the back on returns left out (returns don't go through rollPenalty); wear shows through the existing energy bar instead of a second segment — cost if wrong: two report details missing.
Task A1: Ruling: harness auto-snaps the user's offense after 30 frames — cost if wrong: none.
Task A2: Ruling: A2.5 (CPU uses motion, hard counts, audibles) left out — the engine has no CPU-side hooks for those tools and faking them would be visual only — cost if wrong: one report row missing.
Task A2: Ruling: the 70% 4th-down rate and the tell show as banners (SCOUTING, DEFENSE ADJUSTS) instead of a film-room line — cost if wrong: less visible in the film room.
Task A2: Ruling: coach aggressiveness comes from the team id (plus the v104 style if present), not a stored rating — cost if wrong: personalities can't be edited.
Task A3: Ruling: the GSET rename in A1 was done with a shell rewrite that double-encoded extras60.js (· showed as Â·); repaired, and lint now fails on Â / â€ / Ã and checks queueBanner / x62Card text — cost if wrong: none.
Task A3: Ruling: A3.7 score-bug identity already existed (team chip, timeout pips, possession arrow) — kept as is.
Task A3: Ruling: halftime freeze-frames are captioned text from the play log, not image stills — cost if wrong: less visual than the report.
Task A3: Ruling: no two-minute warning in college games (real rule) — cost if wrong: none.
Task A3: Ruling: storylines in A3 are in-game (100/300-yard, shutout, comeback); record, revenge and streak storylines arrive with A5/B1 through x62Banner — cost if wrong: fewer storylines until then.
Task A4: Ruling: wind above 20 mph adds 4.5 kick-rating points per mph (the 8-point test needs it) — cost if wrong: windy kicking may feel too harsh.
Task A4: Ruling: stadium end-zone art and upper decks are data only (no new field art); sideline bench life (A4.7) and the rivalry trophy hoist left out — cost if wrong: three report rows not visible yet.
Task A4: Ruling: the A1 trick-play test now runs with BROADCAST EXTRAS off and a longer frame budget — cost if wrong: none.
Task A5: Ruling: built A5.1-A5.4, A5.7 and A5.15; left out ON PACE on every leader row (record watch already shows pace), per-game log tab, era tags, HOF ballot change, coaches in the Hall, new awards, all-seasons table and team record splits — cost if wrong: eight report rows not built.
Task A5: Ruling: career highs are stored from played games only (simmed games have no per-game lines) — cost if wrong: highs miss simmed games.
Task B1: Ruling: built B1.1, B1.2, B1.3, B1.5, B1.7 (chart + FAIR read, not a trade-screen meter), B1.10 (type and panel, no firings), B1.13, B1.14; left out showcase games, rumor mill, FA waves, tag types, stadium vote, scheme fit and comp-pick projection — cost if wrong: seven report rows not built.
Task B1: Ruling: the A5 trade test now trades through the user's team, because B1 correctly blocks unfair CPU-to-CPU swaps — cost if wrong: none.
Task B1: Ruling: CPU cap fixes cut at most 2 players per team per week — cost if wrong: a few teams may sit under 5% room for a week.
Task B2: Ruling: built B2.1, B2.2 (8 divisions only, AUTO only, no drag editor), B2.3, B2.4, B2.6 (review/veto; force trade = approve), B2.7 (no BAIL OUT button); left out league structure settings, draft lottery, sliders, relocation and SIM N SEASONS (x66SimSeasons not built) — cost if wrong: five report rows not built.
Task B2: Ruling: draft round labels still count 32 picks per round after expansion — cost if wrong: picks 33-34 show as the next round's label.
Task B2: Ruling: commissioner approval bypasses the B1 fairness gate (window.x66Force) — cost if wrong: none, the commissioner chose it.
Task B3: Ruling: built B3.1 (no LAST SETUP memory or dice), B3.2, B3.3; left out matchup preview card, LEGENDS teams (L.x67legends not built), venue picker, STYLE POINTS (opts.style not built) and BOOST BALL — cost if wrong: five report rows not built.
Task B3: Ruling: SURVIVAL takes 3 rating points per TD from the scoring offense instead of removing a player (the formations need 11) — cost if wrong: the rule feels softer than described.
Task B3: Ruling: BACKYARD skips kickoffs after scores; the opening kickoff and user punts stay — cost if wrong: one kickoff per game in BACKYARD.
Task B4: Ruling: built B4.1 (blind board as a modal so the old 2P key handler steps aside; 4 plays offered per side, 2 runs + 2 passes on offense; 4th-down decision screen unchanged), B4.2, B4.3 (no loser-picks-side), B4.4 (no home alternation or aggregate: P1 keeps the left keys and home), B4.5 (no PEEK); left out coin-flip draft, taunts and bragging PNG, defensive audibles — cost if wrong: three rows not built, series never alternates home.
Task B4: Ruling: B4.9 couch coins already exist (x16AfterGame pays 2P games) — cost if wrong: none.
Task B5: Ruling: built B5.1, B5.2 (plain text per the plan, not the emoji version in the report), B5.3, B5.4 (no NO-HUDDLE ONLY), B5.7 (THIS DEVICE board only, no rank line); left out PAR and stars, DAILY DRIVE, WEEKLY LADDER games (SQL and x69Post('weekly') ready, no ladder UI), monthly points and the ARCHIVE — cost if wrong: five rows not built.
Task B5: Ruling: the ranked daily still posts through the existing x17Submit (no attempt column sent) so boards keep working before the new SQL runs — cost if wrong: attempt stays at its default of 1 online.
Task B5: Ruling: BACKUP QB is -8 to the user's QB ratings rather than benching him — cost if wrong: same face under center.
Task B6: Ruling: built B6.1 (normal-length field, first to 35, no 6:00 clock), B6.3 (no OT option in Exhibition/2P), B6.5, B6.10 (big heads sets a flag but the sprite is not drawn bigger yet), B6.12 (new cards; RZ/HAIL tiers defined but not shown), B6.13 (12 cards, not 40); left out STREET RULES, KNOCKOUT LADDER, HEAT METER, GOAL LINE STAND, more drills, SKILLS COMBINE and power-ups — cost if wrong: seven rows not built.
Task B6: Ruling: BACKYARD 7s removes 2 linemen and 2 skill players on offense and 4 defenders after setupPlay, re-pointing references to the removed players — cost if wrong: a rare play may target a missing teammate.
Task B6: Ruling: x69Post('arcade') now upserts the one best row per mode like extras25 — cost if wrong: none.
Task B7: Ruling: built B7.1, B7.6, B7.8, B7.9; left out the band, mascot sprite, team entrance and 4th-quarter jump, fight song picker, athlete milestone banners beyond A5's, coaches' Hall and trophy hoist — cost if wrong: seven rows not built.
Task B7: Ruling: fixed A1's targeting flag (x31career only matched pro players; the college athlete is x31me) — cost if wrong: none, ejections now reach the athlete as A1 intended.
Task B7: Ruling: TOUGHEST PLACES blends home win rate, road false starts in played games, prestige and fans, since simmed games record no false starts — cost if wrong: rankings lean on prestige early in a save.
Task C1: Ruling: there are no .modal elements in this game; every window is #modal (ESC already closed it), so the ESC/Enter test uses #modal and Enter clicks the .btn.big if there is one, else the first .btn — cost if wrong: Enter may pick a different button than the plan expected.
Task C1: Ruling: built C1.1, C1.3 (no Q/E cycling), C1.4, C1.6, C1.7, C1.12; left out C1.2 skip widening (no press rooms or commercial breaks to skip besides x62's), auto-closing banners, remembered sorts, player-card arrows, sim to quarter, draft skip, undo toast and TODAY panel — cost if wrong: eight rows not built.
Task C2: Ruling: the plan's SET.x73* settings live in GSET (the game's settings object) — cost if wrong: none, only the name differs.
Task C2: Ruling: the game has no drive meter; the colorblind test uses the kick meter's aim zone, the only good-zone meter — cost if wrong: a meter added later must call x73ZoneCol itself.
Task C2: Ruling: rebinding covers jump, swat, strip and sprint, not every key; keys 1-5 and ESC cannot be bound — cost if wrong: players who want arrows remapped still can't.
Task C2: Ruling: built C2.1, C2.2, C2.3 (no first-launch notice), C2.5, C2.6, C2.7 (partial), C2.12 (VERY SLOW only); left out volume sliders, compare view, rating arrows, trade WHY, visual sound cues, auto-timing assist, first-launch setup and rules primer — cost if wrong: eight rows not built.
Task C3: Ruling: nicknames come from ratings only, so x74Nick returns null for most players; a set or cleared nickname is stored on the player as x74nick — cost if wrong: fewer nicknamed players than the plan imagined.
Task C3: Ruling: built C3.1, C3.2 (flash only, no trauma-squared shake), C3.7; left out first-down pop and count-up, ball trails, sound variety, weather permanence, milestone timeline, title postcard, retirement card, quotes, easter eggs, pun headlines and the bigger shop — cost if wrong: eleven rows not built.
Final: Ruling: re-graded Minor 6 (rebind wait swallows a key after closing Settings) to Important — it can eat a key mid-game and reopen Settings — cost if wrong: one extra small fix.
Final: minor (fixed in v1.26): opts.cup/opts.tourney are never set, so tournaments are not ranked (extras60:31, extras70:180)
Final: minor (fixed in v1.26): 2P blind-call board replaces the injury card, so the hurt player sits without being asked (extras68:157)
Final: minor (fixed in v1.26): a nicknamed scorer's TD banner drops its original subtitle (extras74:76)
Final: minor (fixed in v1.26): 2P head-start points are not in the quarter-by-quarter scores (extras68:85)
Final: minor (fixed in v1.26): any network error shows ONLINE BOARD NOT SET UP YET, even when it is set up (extras69:131)
Final: minor (fixed in v1.26): BACKYARD 7s posts 1 or 0 to the arcade board, so every winner ties (extras70:246)
Final: minor (fixed in v1.26): year-by-year stat split runs on swapPlayers only, not multi-player trades (extras64:124)
Final: minor (fixed in v1.26): x66pending is never trimmed (extras66:171,180)
Final: minor (fixed in v1.26): lint.js checks only the first string argument, so subtitles are not linted (tests/lint.js:9)
v1.26: Ruling: a network error and a missing table now differ; a 404 or "table not found" still reads ONLINE BOARD NOT SET UP YET, other failures read COULD NOT REACH THE ONLINE BOARD (tests/b6.js now uses a 404) — cost if wrong: a server error other than 404 on an unset board shows the connection message.
v1.26: Ruling: BACKYARD 7s and TUG OF WAR post total wins (their badge unit) instead of 1 — cost if wrong: the board ranks how often you win, not one best game.
