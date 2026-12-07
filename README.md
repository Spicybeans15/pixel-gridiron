# Pixel Gridiron

**8-bit pro football with a full franchise mode, in your browser.**

▶ **Play it:** https://spicybeans15.github.io/pixel-gridiron/

No install, no build step: it's plain HTML and JavaScript, so it runs in any modern browser on desktop. A controller works too.

## On the field

- Call plays from real playbooks, then control the action: pass, run, juke, stiff-arm, hurdle, dive
- Huddles, a 40-second play clock, pre-snap adjustments, penalties and coach's challenges
- Trick plays: flea flicker, hook & lateral, wildcat, fake punts and fake field goals
- Defensive ball skills: time a jump for the pick, or strip the ball carrier
- Momentum, clutch moments, "on fire" drives and TD celebrations (watch out for flags)
- Weather that changes mid-game, instant replays, a highlight reel and photo mode
- Pre-snap reads and tricks: a safety read (0, 1 or 2 deep), a hard count to draw the defense offsides, and a defender lock that follows the man you pick
- Mash to escape a sack, slip and tunnel screens, fatigue meters, and a CPU that manages the clock late and punishes constant blitzing

## Franchise mode

- Manage a team across seasons: depth chart, contracts, salary cap, free agency and the draft
- Weekly game plans, practice, training camp drills and the scouting combine
- A weekly schedule of practice, film and rest days. Film days break down your next opponent's plays and let you watch tape of them; your defense can then read those plays in the game
- Contract talks with agent counters, no-trade clauses and incentive packages
- Position-based contract incentives that unlock supermax deals, for your stars and the CPU's
- Trades and a trade wire; stars on losing teams ask out and come cheaper the worse it gets
- Owner goals, fan happiness, stadium upgrades, rebrands and relocation
- Sponsors and TV deals: weekly income, posters, banners and field logos in your stadium, your network's logo on the score bug, and an easier time landing free agents and trades. CPU teams sign their own deals
- Commercial breaks at timeouts and quarter breaks, starring the team's sponsors
- Rivalry trophy games, records and record watch, awards, the Hall of Fame and your Ring of Honor
- A season recap after every season

## Other modes

Quick play, exhibition, 2-player, daily challenge, arcade modes and practice, plus:

- **Tournament:** a 4- or 8-team single-elimination cup with a bracket
- **Fantasy draft:** take turns with a CPU GM drafting starters from every team, then play each other
- **My teams:** create up to 4 teams of your own for tournaments and quick games
- **Skills challenge:** playable QB accuracy and 40-yard dash, plus the kicking challenge
- **Classic games:** close, rivalry and playoff franchise games are saved; replay them or just the 4th quarter
- **Records and shop:** single-game records for every mode, and coins that buy turf colors and footballs
- **Online leaderboard:** post your daily challenge score with a free account (email and password). See `ONLINE_SETUP.md` to turn it on

## Controls

| Key | Action |
| --- | --- |
| Arrow keys / WASD | Move |
| Space | Snap, kick · on defense, switch to the player nearest the ball |
| 1–5 | Throw to a receiver (tap for a bullet, hold for a lob) |
| X | Throw it away · on defense, strip the ball carrier |
| Z | Sprint |
| F / H | Stiff-arm / hurdle |
| V | Dive |
| J | Jump for the ball (on defense) |
| C | Camera angle |
| Esc | Pause (P while paused: photo mode) |

The in-game **HOW TO PLAY** screen covers everything.

## Saves

Saves live in your browser's local storage. Use **SAVES** in the menu to back up, export or import a franchise.

## Running locally

Serve the folder with any static web server and open `index.html`, for example:

```
python -m http.server 8765
```

## Project layout

- `index.html`: the page, styles and screens
- `js/`: game code (`engine.js` gameplay, `render.js` graphics, `league.js` and `features.js` franchise, `ui.js` menus, `extras*.js` feature packs, `version.js`)
- `audio/`: crowd sound
- `tools/bump-version.ps1`: raises the version number before each release
- `js/online-config.js` and `ONLINE_SETUP.md`: connecting the online leaderboard
