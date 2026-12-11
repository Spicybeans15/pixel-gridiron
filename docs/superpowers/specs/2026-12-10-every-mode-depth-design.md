# Depth for every mode: design

Source research: `reports/Football features for every mode.md` (the "report"). Feature IDs below (A1.1, B4.2, ...) refer to the rows of its phase tables; each row already gives the simple 8-bit build and an effort size.

## Intent and the why

The user's words: "Everything in the game feels thin, any feature you can, implement to all of the gamemodes." The research found the game already has almost every football lever. What is thin is the connective tissue: a CPU that coaches like a person, broadcast rituals, stats the game remembers, and reasons to come back to the short modes. This round adds that, in every mode.

## Goals

- Every mode (Franchise, Commissioner, Quick Play, Exhibition, 2-Player, Daily Challenge, Arcade, Career, College) gets depth it can feel within its first game.
- Work runs in the order the user chose: **Track A** (shared systems), then **Track B** (one phase per mode), then **Track C** (small touches everywhere).
- A bug check after each phase, and a full sweep at the end.

## Non-goals

- **No play-by-play commentary** (user excluded it).
- No repeat of the College roadmap's phases 5-10 (shipped as v94-v99).
- No online multiplayer, accounts or monetization changes.

## Anti-goals (would be a failure even if it works)

- Slower flow: every new screen, card or cutscene must be skippable or covered by the skip setting (C1.2), and none may add a click to the path into a game.
- Clutter: banners are rate-limited (at most one storyline banner per quarter, A3.6).
- Party rules leaking into ranked play: power-ups, handicaps, codes, boost ball and heat meter never apply to Daily Challenge, leaderboards, cups or records.
- Breaking existing saves: every new save field is optional with a default; old saves load unchanged.

## Constraints (project rules)

- Plain-JS globals; new work goes in new files `js/extras60.js` onward, loaded after `extras59.js` in index.html, wrapping functions by reassignment. Small engine.js edits only where a hook is needed.
- Canvas text uses the existing charset (A-Z, 0-9, `- . ! : ' / space ? + # & % < > · — ( ) ,`); x9Flash text max 26 chars. HTML uses only the symbols ◀ ▶ ▲ ▼ ✕ ✓ ★ ·. (So the Daily share card B5.2 uses plain characters, not emoji; see Calls.)
- No EA, Madden, Retro Bowl, Hoop Land, Heisman or other trademarked names in game content.
- No Node or Python; testing is in the browser in a separate tab with saving stubbed out.
- Every published version: run `tools/bump-version.ps1`, add a patch note, commit and push to GitHub only.

## Approaches

1. **A. Shared systems first, then each mode.** Every mode improves after the first phases; mode-specific phases build on them.
2. **B. Mode by mode.** Each mode gets a clear identity, but shared problems get solved several times.
3. **C. Wide and shallow.** Many small touches everywhere at once.

The user picked **all three, in order A → B → C**, run in stages. The report's suggested order (A3, A5, B4, B5 first) is not used; the user's order stands.

## The phases

Each phase ships as one or more versions. Within a phase, rows are built in the report's order (best depth per work first).

| Phase | Mode reach | Rows |
|---|---|---|
| **A1** On-field variety and rulebooks | all on-field modes | A1.1-A1.12 |
| **A2** A CPU that coaches like a person | all | A2.1-A2.9 |
| **A3** Broadcast package, no voice | all | A3.1-A3.14 |
| **A4** Weather, stadiums, crowds, celebrations | all | A4.1-A4.15 |
| **A5** Stats that remember | Franchise, Commissioner, Career, College (A5.2 career highs in every mode) | A5.1-A5.15 |
| **B1** Franchise front office | Franchise | B1.1-B1.15 |
| **B2** Commissioner reshapes the league | Commissioner | B2.1-B2.11 |
| **B3** Quick Play and Exhibition | Quick Play, Exhibition | B3.1-B3.8 |
| **B4** 2-Player couch rivalry | 2-Player | B4.1-B4.9 |
| **B5** Daily Challenge ritual | Daily | B5.1-B5.10 |
| **B6** Arcade small fields, big rules | Arcade | B6.1-B6.13 |
| **B7** Career and College pageantry | Career, College | B7.1-B7.11 |
| **C1** Fewer clicks | all menus | C1.1-C1.14 |
| **C2** Clarity and accessibility | all | C2.1-C2.14 |
| **C3** Juice and flavor | all | C3.1-C3.14 |

## Decided by the user

- Order A, then B, then C; stages allowed.
- No commentary.
- Bug check after the build.
- **New boards are online.** Daily rank and weekly ladder, Knockout Ladder, Goal Line Stand, new drills and Skills Combine post to Supabase. Each needs new SQL (new mode values, new tables), which I write into ONLINE_SETUP.md; the owner pastes it into the Supabase dashboard. Until it's run, those scores save locally and the board shows "ONLINE BOARD NOT SET UP YET". Only the publishable key is ever used.
- **No stops.** All 15 phases are built and published one after another without waiting for approval between them. Each phase still gets its own version, patch note and bug check.

## Calls I made (the user can overrule)

- **Rows marked *(verify)* in the report** are checked against the code first and dropped if they already exist.
- **B4.1 hidden picks** is built first in B4 and treated as a bug fix (the defense can currently see the offense's pick).
- **A1.6 modern kickoff** is an option, default off; the alignment is checked against the official rule explainer before building.
- **A1.7 STAR POWERS, A4.4 fog/heat, B3.8 BOOST BALL, B6.11 power-ups**: opt-in or kept mild, since the evidence for balance is weak.
- **B5.2 share card** uses text symbols, not emoji: e.g. `PIXEL GRIDIRON DAILY #214 W 24-21 | TD TD FG PUNT TO | STREAK 6`.
- **A3.14 win-probability strip** is a setting that replaces the momentum bar, default off.
- **Bug checks**: after each phase, a focused live test of that phase's features in every mode it touches, plus a smoke game in each mode; after C3, a full systematic sweep.
- **Versions**: roughly one version per phase; a big phase (A3, A4, A5, B1) may split into two.
- **Ranked vs party, one flag.** A single "ranked game" check is defined in A1 and used everywhere. Ranked = Daily Challenge (both the main game and B5.6 DAILY DRIVE), the existing arcade challenges that post to boards or award cups, the weekly ladder and any game that counts toward records. In ranked games, party features (heat meter, codes, power-ups, handicaps, boost ball, STAR POWERS, ADAPTIVE CPU, random CONDITION, fog/heat) are off, or fixed by the day's seed in Daily so every player gets the same game. New B6 rule modes (Backyard 7s, Street Rules, Tug of War, 3 Tries, Goal Line Stand) are party games unless they get their own board. Party games still pay coins but don't feed career highs, clubs, the milestone timeline, the card album or achievements.
- **Career highs and clubs live in saved leagues only** (Franchise, Commissioner, Career, College). Quick Play, Exhibition, 2P, Daily and Arcade show the CAREER HIGH banner only from the default-league players' saved bests, with no new device-wide stat store.
- **Pre-kickoff rituals are automatic and skippable.** The coin toss (A3.5) runs itself: the visiting team calls, and you press a key to choose RECEIVE or DEFER (the CPU chooses if you don't within 3 seconds). The cold open, matchup preview and coin flip draft each skip on any key. The C1.2 skip-all setting moves up into A3, so every new interstitial ships with it. 2P initials (B4.2) are asked once and remembered.
- **League-changing events (B2.1 expansion, B2.3 rule votes, B2.10 relocation) happen only in Commissioner leagues.** Plain Franchise saves never change under the player. The freeze switch lives in Commissioner settings.

## Left to the builder

Exact tuning numbers (weights, odds, timings) within the report's targets, file split between extras files, sprite pixel layouts, and screen layout within the existing UI style.
