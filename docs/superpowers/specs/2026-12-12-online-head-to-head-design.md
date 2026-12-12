# Online Head to Head — Design

Date: 2026-12-12 · Status: draft for approval

## Why

Players can already play 2-PLAYER on one keyboard. The owner wants anyone with an account to add friends and play them live, from their own devices, with the result counting toward an online record. Success: two friends on different devices finish a full game that feels like 2-PLAYER, and the result shows on both their records.

## Goals

1. **Friends:** send a friend request by leaderboard name; accept or decline; remove a friend. The friends list shows who is online now.
2. **Challenges:** pick an online friend, choose your team and the quarter length, send a challenge. The friend gets an in-game pop-up, picks their team, accepts or declines.
3. **Live match:** plays like 2-PLAYER (same rules, same controls per player, ball carrier on offense, a chosen defender on defense, the rest AI), but each person plays on their own device and controls only their own team.
4. **Records:** an online W-L-D overall and per friend, plus a disconnect count, shown on the friends list and the account profile.

## Non-goals

- Matching strangers (no random queue, no ranked ladder).
- Chat, spectators, replays shared online.
- Online franchise, career or college games.
- Online games do not count toward the career record, achievements, or any existing leaderboard (same rule as local 2-PLAYER today).

## Anti-goals (a failure even if it works)

- The guest can claim a win the referee's game didn't see (the referee's report wins any disagreement).
- Quitting while losing protects a record.
- Online moves eat the Supabase free plan (the live game must not run through Supabase).
- The offline game gets slower or breaks for people who never sign in.
- Any secret key in the game. Only the existing publishable key is ever used.

## Decided with the owner

- **Who:** anyone with a game account (the existing LEADERBOARD sign-in, `js/extras17.js`: email + password, a 2-16 character name). No new sign-up.
- **Records count:** online W-L-D, separate from career.
- **Leaving:** QUIT/FORFEIT from the pause menu = loss for the quitter, win for the other. Connection lost = both games pause with "WAITING FOR PLAYER... 60"; back within 60 s and the game resumes where it stopped; not back = draw. Disconnects are counted and shown on the profile ("W-L-D · 4 disconnects").
- **Connection (approach A):** direct player to player (WebRTC data channel). Supabase only introduces the players and keeps friends, challenges and records. One player's game is the referee.

## Approaches considered

| | How | Trade-off | Verdict |
|---|---|---|---|
| **A** | WebRTC direct between browsers; Supabase for friends, presence, challenges, the connection handshake and records | Lowest delay, free, game traffic never touches Supabase. Most work. A few networks block direct connections. | **Picked** |
| B | Every game update relayed through Supabase Realtime | Simpler; more delay; ~35,000 messages per 10-minute game would exhaust the free plan's ~2 million messages a month after about 50 games | Only as the fallback for one match when A cannot connect |
| C | Own paid game server | Steady, but monthly cost plus an account the owner must create and run | Dropped |

## How it works

### Accounts and the one-time setup

- New tables live in the existing Supabase project. The owner pastes one SQL block (added to `ONLINE_SETUP.md`, new section "Online head to head") into the Supabase SQL editor. Claude writes it; Claude cannot run it.
- Row-level security on every new table, same pattern as `daily_scores`: anyone signed in may read what they need; a player may only write rows that are theirs.
- Until the tables exist, the ONLINE button shows "Online play isn't set up yet" instead of failing.

### Data (Supabase)

- `profiles(user_id pk, name, last_seen timestamptz, version text)` — public name and heartbeat. Written by its owner only.
- `friends(a uuid, b uuid, status 'pending'|'accepted', requested_by uuid, created_at)` — one row per pair, `a < b`. Either player in the pair may read and delete it; only the non-requester may set `accepted`.
- `challenges(id, from_id, to_id, from_team, to_team, qlen, status 'sent'|'accepted'|'declined'|'cancelled'|'started'|'expired', offer text, answer text, ice jsonb, created_at)` — also carries the WebRTC handshake. Only the two players may read or write their row. Unanswered challenges expire after 60 s.
- `match_reports(match_id, user_id, my_score, their_score, outcome 'win'|'loss'|'draw', quit bool, disconnect bool)` — each player reports their own view.
- `h2h_records(user_id, opp_id, w, l, d, disconnects)` — written only by a database function, never directly by a player.
- A `security definer` function `h2h_finalize(match_id)` writes records when the two reports agree (scores mirror each other and outcomes match: win/loss pair or draw/draw). When the two reports disagree, the referee's report (the challenger's game, which ran the match) is the one recorded (owner's decision). A match with only one report after 10 minutes finalizes as a draw with a disconnect charged to the player who never reported.

### Presence and challenges

- While the game is open and signed in, it updates `profiles.last_seen` every 30 s. "Online" = seen within the last 75 s.
- The friends screen and the incoming-challenge check poll every 5 s while the game is on a menu screen, and stop during single-player games (no background traffic in offline play).
- Both players must be on the same game version (`profiles.version` vs `GAME_VERSION`). A mismatch shows "Your friend is on version X. Refresh to update." and blocks the challenge.

### Connection

- Challenger creates the WebRTC offer and writes it to the challenge row; the friend writes the answer; ICE candidates go in `ice`. Public STUN servers only (no paid TURN).
- If the direct connection fails within 10 s, the match falls back to Supabase Realtime broadcast on a private channel for that match, at a reduced update rate (10 snapshots/s). The players see "SLOW CONNECTION MODE".
- Privacy note: a direct connection lets each player's browser see the other's IP address. Acceptable because players only connect to accepted friends; the help text says so.

### The live match (referee model)

- The engine (`js/engine.js`) runs on a variable frame time and uses randomness, so both games cannot simply run the same simulation in step. The **challenger's game is the referee**: it runs the real match exactly as 2-PLAYER does, with home = challenger.
- The guest's game sends its inputs (the same logical actions 2-PLAYER maps: up/down/left/right, act, sprint, move, spin, t1-t5) ~30 times a second, plus play-call picks between plays.
- The referee sends snapshots ~20 times a second: every player's position, facing and animation state, the ball, clock, score, down and distance, phase, alerts.
- The guest draws the snapshots slightly behind real time and smooths between them. The guest's own controlled player is predicted locally so it responds to keys at once, then eased toward the referee's position.
- Sounds and on-screen banners play on both sides from the snapshot events.
- Play calling: each player picks on their own screen; the snap waits for both picks (with the existing play-clock limit, after which the AI picks).
- Pause: either player may pause; it pauses both. Max 3 pauses per player per game, 60 s each; the pause menu has RESUME and FORFEIT.
- End: both games report to `match_reports`, then show the final score and the updated record vs that friend.

### Screens

- Title screen: new **ONLINE** button in the mode rows (same navy style). Not signed in → the existing sign-in pop-up first.
- Online screen: tabs **FRIENDS** (list with online dot, record vs each, CHALLENGE / REMOVE), **REQUESTS** (incoming accept/decline, outgoing cancel), **ADD FRIEND** (type a name, send). Profile line at the top: "ONLINE RECORD 7-3-1 · 1 DISCONNECT".
- Challenge flow: pick team and quarter length → "WAITING FOR NAME... 60" → connecting → kickoff.
- Incoming challenge pop-up on any menu screen (not during a game): "NAME CHALLENGES YOU · 3-MIN QUARTERS", team picker, ACCEPT / DECLINE.
- Everything follows the existing menu look and charsets (canvas text: A-Z 0-9 and the listed punctuation; HTML symbols only ◀ ▶ ▲ ▼ ✕ ✓ ★ ·).

## Build order (each part usable before the next)

1. Friends and friend requests (+ the SQL setup section).
2. Presence, version check and challenges (ends at both players reaching a "ready" screen).
3. The live match (direct connection, referee model, fallback, pause, disconnect handling).
4. Records, forfeits, disconnect draws and the profile line.

## Testing

- Each part ships with browser-harness tests (`tests/`), Supabase calls stubbed, saves stubbed with `hx.stubSaves()`.
- The live match is tested with two game instances in two tabs on the local server talking to each other (a loopback connection), checking: inputs reach the referee, snapshots reach the guest, forfeit, 60 s disconnect → draw, reconnect resumes.
- A real two-device test needs the owner's SQL setup and two accounts; Claude will say what it could and couldn't verify.

## Left to the builder

- Snapshot format and compression, interpolation delay, prediction tuning.
- How the fallback relay talks to Supabase Realtime (a copy of the Realtime client saved in the repo is fine; no script loaded from another site at runtime).
- File layout (new `js/extrasNN.js` files, as the project does).
- Exact table indexes and polling back-off.

## Calls made after the builder check (Claude's calls, for the owner to check)

- **Tab-closing while losing:** stays a draw plus the public disconnect count. The owner chose this knowingly when offered a harsher rule.
- **Disconnect charge:** each game that stays connected reports "opponent disconnected". The player whose game never reports (or reports only a disconnect after the other already reported) is charged the disconnect. If both games report a disconnect (the link itself broke), the match is a draw and nobody is charged.
- **Finalizing:** the second report's insert triggers `h2h_finalize`. A match with only one report is settled lazily: any read of records first finalizes that player's matches older than 10 minutes. No `pg_cron`, no extension to enable.
- **Handshake:** while connecting, the challenge row is polled every 1 s (not 5 s). Each side gathers all its connection candidates first and writes them in one go into its own column (`offer_ice`, `answer_ice`), so the two never overwrite each other. Time limit for the direct connection: 15 s, then the fallback.
- **Fallback channel:** a private Realtime channel per match; its authorization policy on `realtime.messages` goes in the same SQL block, and the setup steps say which dashboard switch to turn on.
- **Teams:** both players pick by team id. At kickoff the referee sends the guest the full rosters and playbooks it built, and the guest uses those (including its play list). The picker shows only city, name and colors, not OVR, so nothing shown can disagree.
- **Guest controls:** each player uses the normal single-player controls on their own device (keyboard, gamepad or touch), not the P1/P2 split layout.
- **Play calling:** both pick at the same time on their own screens; the snap waits for both or the play clock.
- **Presence:** the heartbeat keeps running while signed in, and carries a status: MENU or IN A GAME. Friends in a game show "IN A GAME" and can't be challenged. Players who aren't signed in send nothing.
