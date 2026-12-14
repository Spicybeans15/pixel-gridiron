// ===================== patch notes: a corner button on the title screen =====================
// Newest version first. Add an entry here with each update.
'use strict';
const PATCH_NOTES = [
  { v: 158, d: '2026-12-13', t: 'No more frame drops after visiting more than one mode', items: [
    'Fixed the slowdown you could feel after opening a second mode: franchise, then college, and the match runs choppy. Every menu visit left the title screen\'s stadium backdrop loop running forever, so each mode you opened added another background redraw on top of the last one.',
    'A screen change that restarts the backdrop now retires the previous loop instead of letting it come back, so there is exactly one running no matter how many modes you open and exit.',
    'Match frame rate now holds at 60 fps after visiting franchise, college and back again.',
  ] },
  { v: 157, d: '2026-12-13', t: 'Fixed: a winning team could still say a player wants out', items: [
    'Bug fix: a player on a winning team no longer says he wants out. The WANTS OUT line was left over from when the team was losing; it now checks the record before it shows, so a team at .450 or better has the request dropped.',
    'When the request is dropped, its trade-block listing and the discount on his card go with it.',
    'A request that is still real is repriced from the current record, so a card can no longer show an old 21% discount from when the team was losing.',
    'Old saves settle the same way the moment they load, so a team that is already 2-0 clears the stale message without advancing a week. The inbox message is marked WITHDRAWN.',
    'Fixed the sentence itself: it now names the team ("The Breakers are 2-0") instead of "NO are 2-0", and the inbox message reads the same way.',
  ] },
  { v: 156, d: '2026-12-13', t: 'The "wants out" story clears when you open the save', items: [
    'A trade request on a winning team is now withdrawn the moment the save loads, not only when you advance a week. Open your franchise and the locker-room card, player card and inbox message all update right away.',
    'The inbox message that announced a trade request is marked WITHDRAWN instead of staying as an open item, and a denied request is dropped too once the team starts winning.',
    'Losing teams are unchanged: unhappy players can still ask out.',
  ] },
  { v: 155, d: '2026-12-13', t: 'Winning teams keep their locker room', items: [
    'Players on a winning team no longer ask for a trade, and any trade request already on the books is withdrawn the next time you advance a week, with a line in the news feed.',
    'The "Team is winning" morale boost now starts at 2-0 instead of waiting three games, so a hot start actually settles the locker room. Losing teams can still have unhappy players ask out.',
  ] },
  { v: 153, d: '2026-12-13', t: 'Personas, wear and everything Madden and CFB do', items: [
    'Personality tags: every player now has a persona (IRONMAN, PRIMADONNA, MENTOR, GRINDER, CLUTCH, VOLATILE, CLASS ACT) built from his existing personality. The tag shows on his card and moves his morale each week.',
    'Negotiation meters: when you haggle with an agent you can see his PATIENCE and his INTEREST in your offer move as you drag the sliders. Lowball him and patience drains; run it out and he refuses to talk again until next week.',
    'Wear and tear: snaps, hits and age build up on every player all season at a different rate by position. Heavy wear raises injury risk. Open a player card and REST him for a week to bring it back down.',
    'Free Agent Frenzy: free agency now runs in visible bidding rounds. See the top names on the board, place your offers, then RUN BIDDING ROUND to watch the league make its pitches.',
    'Camp position battles: when two starters at the same spot are within six overall points in camp, run the rep. The winner takes a practice bump and the locker room notices.',
    'Draft ticker: a THE PICK IS IN strip runs across the top of the draft board with the latest picks.',
    'Commissioner toggles: set INJURIES, NIL OFFERS and the TRANSFER PORTAL on or off beside the conference editor in a college dynasty.',
    'Weekly studio show: a named host recaps the week\'s top stories on your hub every week, plus a coaching agenda where staff trust earns you weekly actions (film study, recovery day, media day).',
    'Trophy grid: fourteen new milestones in the trophy room, from a first win to a dynasty.',
    'Replay frame control: press P in a replay to pause and frame-step with [ and ] (or the comma and period keys), and press N to drop a note on the timeline.',
    'Seasonal broadcast packages brand the big weeks — Kickoff Classic, Thanksgiving, Week 18, the playoffs and the Super Bowl, plus kickoff weekend, rivalry week and the CFP in college — and player cards get Bronze, Silver, Gold and Elite ability tiers.',
  ] },
  { v: 152, d: '2026-12-13', t: 'Refs, a 12-team playoff and college Saturdays', items: [
    'Officials: the referee announces penalties through the mic, a broadcast-style overlay measures close spots, and replay reviews use the real verdict language ("the ruling on the field is overturned").',
    'College: the playoff is now the 12-team format by default — top 4 seeds get byes, seeds 5-12 play on campus, and the quarterfinals land at the New Year\'s Six bowls. Choose 4, 8, 12 or 24 teams in the league screen.',
    'Every school now has a stadium tradition that fires during home games (the Whiteout, the Twelfth Man, the Tortilla Toss, the Hedge Walk and more), with its own crowd boost and a line on the game card.',
    'Franchise: kickoffs use the real pro formation with the landing-zone overlay, and ONSIDE KICK can be set to ANY TIME in settings.',
    'New Next Gen Stats card after plays (EPA, win probability, completion probability, separation and top speed), toggled in settings.',
    'Cause weeks follow the calendar: Crucial Catch in October, Salute to Service in November, My Cause My Cleats in early December, Inspire Change in January. Alternate and throwback uniforms come out on set weeks, and pro players wear Guardian Caps in practice.',
    'College desk: weekly CFP rankings from week 9, Heisman finalists and a ceremony, a bowl gift suite screen, senior day, and a spring game in the offseason.',
  ] },
  { v: 151, d: '2026-12-12', t: 'Online games', items: [
    'Play a friend live: after they accept your challenge, the two games connect directly and kick off. Each player uses the normal keyboard or gamepad controls on their own device.',
    'Both players pick their play on their own screen; the snap waits for both, with a 25-second pick clock. Field goals, punts and fourth-down calls stay yours.',
    'Press ESC to pause (3 times each, up to 60 seconds). FORFEIT counts as a loss. If the link drops, both games wait 60 seconds and reconnect to the same down; if it does not come back it is a draw.',
    'Your online win-loss-draw record and disconnect count now show on the friends list. Run the new part 3 and part 4 SQL in ONLINE_SETUP.md first.',
    'A slow network falls back to a private Realtime channel and shows SLOW CONNECTION MODE.',
  ] },
  { v: 150, d: '2026-12-12', t: 'Online challenges', items: [
    'Challenge an online friend: pick your team and quarter length, then wait up to 60 seconds for their answer.',
    'When a friend challenges you, a pop-up shows on any menu screen with ACCEPT and DECLINE. It never shows during a game.',
    'CHALLENGE is greyed out when your friend is offline, in a game, or on a different version, and tells you why.',
    'Live online games come in the next update. For now an accepted challenge shows MATCH READY.',
  ] },
  { v: 149, d: '2026-12-12', t: 'Online friends', items: [
    'New ONLINE HEAD TO HEAD button on the title screen: add friends by their leaderboard name, accept or decline requests, and see who is online or in a game. Playing friends online comes in a later update.',
    'Being offline when your sign-in needs refreshing no longer signs you out.',
  ] },
  { v: 148, d: '2026-12-12', t: 'Gold frames on the title screen', items: [
    'Title screen buttons and the two MODE IS HERE banners now have white text and a gold frame. Hovering a button turns its text gold and its frame white.',
  ] },
  { v: 147, d: '2026-12-12', t: 'Title screen all in navy', items: [
    'Every button on the title screen now has the navy menu look: navy with a white frame and gold text, matching the scoreboard card and the other menus.',
  ] },
  { v: 146, d: '2026-12-12', t: 'One gold for the title buttons', items: [
    'ARCADE MODES on the title screen is now the same gold as every other title button instead of a brighter yellow.',
  ] },
  { v: 145, d: '2026-12-12', t: 'Title screen polish', items: [
    'The framed title-screen buttons press down properly, the scoreboard card is solid navy all the way to its title, and screen readers no longer read the card title as a heading.',
  ] },
  { v: 144, d: '2026-12-12', t: 'Title screen gets a scoreboard', items: [
    'The PIXEL GRIDIRON logo now sits on a framed navy scoreboard card: WELCOME TO THE STADIUM. The two MODE IS HERE signs are straight framed banners, and the small buttons and corner buttons get white frames. The gold menu buttons and the live stadium stay the same.',
  ] },
  { v: 143, d: '2026-12-12', t: 'Shaky play art in loud stadiums', items: [
    'Career: when a road crowd gets too loud to hear the call, the play pictures no longer go blank. They blur, fade and shake instead, so you can barely make out the routes.',
  ] },
  { v: 142, d: '2026-12-12', t: 'Full-game stats when you play the 4th quarter', items: [
    'Career: playing only the 4th quarter now counts your player\'s stats from the whole game. The first three quarters are added at kickoff, so the box score, the final screen, your game grade and your season totals all show the full game.',
  ] },
  { v: 141, d: '2026-12-12', t: 'Classic main menu buttons', items: [
    'The main menu keeps its classic gold buttons over the live stadium. Every other menu and pop-up keeps the new navy framed look.',
  ] },
  { v: 140, d: '2026-12-12', t: 'A new look for every menu', items: [
    'Every menu has a bold new 8-bit look: navy cards with double white frames, white-framed tabs and buttons, gold calls to action, with the title screen\'s live stadium crowd playing behind it all.',
    'The main menu sits on a framed card of white-framed navy buttons that light up gold. Exhibition, team select, Career and College, every franchise tab and every pop-up wear the same frames.',
    'Pixel helmets in team colors sit next to your team name, on the next-opponent line and face to face on the game card. TO DO has a clipboard, the trophy case shows its trophies, and a sideline snapshot shows your head coach next to your best player.',
    'The pause menu and in-game pop-ups like Game Settings wear the same frames. The game field itself looks the same as before.',
  ] },
  { v: 139, d: '2026-12-11', t: 'The whole league looks real', items: [
    '520 more lookalikes now match the real player they are based on: skin tone, hairstyle, facial hair and hair color, taken from photos. That makes 625 of the league\'s 685 lookalikes.',
    'Look for the dyed blond twists, the red beards, the bald heads with big beards and the long hair under the helmet, on face cards and on the field.',
    'The 60 players with no free photo anywhere keep their rolled look. Your saves pick up the new looks the next time you load, and any look you already changed stays yours.',
  ] },
  { v: 138, d: '2026-12-11', t: 'Stars look like the real thing', items: [
    'All 64 quarterbacks and the league\'s best 41 players now have the skin tone, hairstyle, facial hair and hair color of the real player each lookalike is based on, matched from photos. Look for the long blond hair, the mullet, the red beards and the braids.',
    'New franchises and exhibitions get the looks right away. Your current saves get them the next time you load, and any player whose look you already changed keeps yours.',
    'You can still restyle anyone in PLAYER LOOK. The rest of the league keeps rolled looks for now.',
  ] },
  { v: 137, d: '2026-12-11', t: 'Realistic players on the field', items: [
    'Players on the field are built like real athletes: longer legs and torso with the same size helmet, wide shoulder pads tapering to a narrower waist (linemen stay thick through the middle).',
    'Short sleeves over the pads with bare biceps and forearms, a sleeve stripe, light on the front of the thighs, a stripe at the top of the socks and cleats with a sole.',
    'Every player wears his own gear the same way every game: some have arm sleeves (black, white or team color), wrist tape, white cleats, a dark or clear visor, or a towel tucked in the front of the pants.',
    'PLAYER LOOK now has a SKIN TONE row, and you can edit the look of any player in the league, not just your own roster. Make the lookalikes look the way you want; changes save with your league.',
  ] },
  { v: 136, d: '2026-12-11', t: 'Lifelike face cards', items: [
    'Face cards now look like real studio headshots: soft lighting from one side, shaded skin, cheekbones, a real jawline and chin, proper ears, and a neck that runs into shoulder pads and a V-neck collar.',
    'Every player has his own face: wide or narrow, round or square jaw, pointed or broad chin, eye color, eyebrow shape, nose width, lip size and expression (straight face, slight smile or a grin). It is the same every time you see him.',
    'Big men look the part: linemen and tight ends get wider faces and thicker necks. Veterans past 30 show some lines, and some older players have a receding hairline.',
    'Every hairstyle and beard from the PLAYER LOOK editor was redrawn to match, with highlights and shadows. Long hair falls naturally past the shoulders, and beards follow the jaw.',
    'His number is on the shoulders, and the backdrop is lit in his team colors. The new faces show everywhere: player cards, the tutorial guide, the jumbotron and player of the game.',
  ] },
  { v: 135, d: '2026-12-11', t: 'Deep coverage and tough coaches', items: [
    'Career: bad games now hurt with the head coach. A D game costs 5 relationship and 1 trust, an F costs 10 and 2, and a disaster (3+ turnovers) costs 15 and 4. The recap shows what he said.',
    'Man coverage: a defender on a receiver going deep now stays on top of him instead of chasing from behind. SOFT cushion gives him the most room, PRESS the least.',
    'Zone coverage: each deep defender takes the deepest receiver in his own area instead of drifting across the field, and underneath defenders drop with vertical routes until the deep help takes over. Against four verticals, Cover 3 now gives up about 2.8 yards of space instead of 3.7.',
    'A deep ball with a defender in position is now always a fight for the ball, so fewer deep passes are caught over tight coverage. A well-thrown ball to a receiver who beat his man still gets caught.',
  ] },
  { v: 134, d: '2026-12-11', t: 'Career: big games win the head coach over', items: [
    'Career: an A game now adds +10 to your head coach relationship instead of +3, plus +3 coach trust.',
    'Bigger games count for more: a big game adds +15 and +5 trust, and a monster game (like 400 passing yards and 4 touchdowns) adds +20 and +8 trust.',
    'The game recap shows what your head coach said about it.',
  ] },
  { v: 133, d: '2026-12-11', t: 'Smarter CPU quarterbacks', items: [
    'Fixed: in COACH MODE, screens now go to the screen man. Before, your QB ignored the screen and threw deep, even into coverage.',
    'Every CPU-run quarterback (CPU teams, COACH MODE, watch mode and the snaps the CPU plays for you in Career) throws screens to the screen man or throws it away. He no longer looks deep on a screen.',
    'CPU quarterbacks want more space before they throw deep. A deep receiver with a defender on him isn\'t worth the risk anymore, so they check it down or throw it away. A wide-open deep man still gets the ball.',
  ] },
  { v: 132, d: '2026-12-11', t: 'Career: fewer picks for your QB', items: [
    'Career QB: about two of every three passes that would have been intercepted now fall incomplete instead. The defender gets a hand on it but can\'t hang on.',
    'This covers every kind of pick (contested catches, overthrows, tipped balls and jump balls), on the snaps you play and the ones the CPU plays for you in PLAY KEY SNAPS.',
    'Other modes and the other team\'s quarterback are unchanged.',
  ] },
  { v: 131, d: '2026-12-11', t: 'Faster lobs and bullets', items: [
    'Lob passes travel faster: a 40-yard lob now hangs about 1.9 seconds instead of 2.5, so a defender from across the field can no longer run it down. Lobs still float the highest.',
    'Bullet passes are faster too: a 20-yard bullet arrives in about 0.6 seconds instead of 0.8.',
    'Applies to every mode, and to CPU quarterbacks as well as yours.',
  ] },
  { v: 130, d: '2026-12-11', t: 'Career: the coach makes the subs', items: [
    'Career: you can no longer sub players in or out. The energy panel still shows who\'s tired, but the REST and PUT IN buttons are gone.',
    'Career: the coach rests tired starters himself before the snap when a fresh backup is ready, and they come back in after a few plays. He never benches your own athlete.',
  ] },
  { v: 129, d: '2026-12-11', t: 'Career: key snaps and fair grades', items: [
    'Career: SIM REST OF GAME is now in the pause menu, even after you\'ve played some snaps. Your athlete gets his share of the stats for the part that\'s simmed.',
    'Career: new PLAY KEY SNAPS button on the game card (high school and college). You play the snaps that matter: 3rd and 4th downs, the red zone, two-point tries, the 2-minute drill, a close 4th quarter, plus a few featured snaps. The CPU plays the rest at speed while you watch, and your athlete stays on the field.',
    'Career: game grades are now fair when you barely play. You\'re graded on your pace per snap, a game where you never got in counts as a C, and a quiet game with only a few snaps and no turnovers is never worse than a C.',
    'Career: a backup who sits the whole game still gets his share of the snaps in the box score.',
  ] },
  { v: 128, d: '2026-12-11', t: 'Timeouts and the clock', items: [
    'Press T at any time to call a timeout. Between plays the clock stops right away; during a play it stops at the whistle.',
    'CPU teams now call timeouts in every mode: late in the 2nd quarter to drive for points, and late in the 4th when they\'re behind (on offense to save time, on defense to get the ball back).',
    'More time comes off the clock between plays, and more the longer your quarters: about 7 seconds with 2-minute quarters, 9 with 3, 13 with 5 and 19 with 8. Hurry-up takes less; a team protecting a late lead takes more.',
  ] },
  { v: 127, d: '2026-12-11', t: 'Career: play your position', items: [
    'Fixed: the $400M salary cap now carries into every new season. Next season\'s projection on CONTRACTS shows $400M, and leagues that had dropped back to $301.2M get $400M again.',
    'Career QB: after a handoff or a catch, the ball carrier runs on his own. You only control your quarterback (and he chases after a turnover).',
    'Career: the CPU times the jump for teammates on jump balls and for kick blocks. The J meter only shows when the ball is coming to you.',
    'Career QB: the coach decides 4th down: punt, field goal or go for it.',
    'Career: the coach also accepts or declines penalties, ices the kicker and throws challenge flags.',
  ] },
  { v: 126, d: '2026-12-11', t: 'Small fixes', items: [
    'Fixed: Tournament games now count as ranked, so STAR POWERS and cheat codes stay off in them.',
    'Fixed: in 2-Player, the blind play-call board waits until you answer a QUESTIONABLE injury card instead of covering it.',
    'Fixed: touchdown banners with a nickname keep the team name too.',
    'Fixed: 2-Player head-start points now show in the 1st-quarter score.',
    'Fixed: when the online board can\'t be reached, it now says COULD NOT REACH THE ONLINE BOARD instead of NOT SET UP YET.',
    'Fixed: BACKYARD 7s and TUG OF WAR now post your total wins to the arcade board, so winners no longer all tie.',
    'Fixed: players moved in multi-player trades now keep a separate stat line for each team they played for that season.',
    'Fixed: Commissioner TRADES WAITING drops deals from past seasons and deals whose players have moved on.',
  ] },
  { v: 125, d: '2026-12-11', t: 'Bug sweep', items: [
    'Fixed: UNDO LAST SIM could show up in a different save and copy the wrong league over it. It now only works in the league it came from.',
    'Fixed: pressing Enter on an ARE YOU SURE? window no longer confirms it. Click YES yourself.',
    'Fixed: Tournament, Fantasy and other cup games no longer offer RUN IT BACK, which could skip or flip a bracket result.',
    'Fixed: the CPU offense again throws to the sideline when it trails late, quick-throws against blitzes, sneaks on short yardage and follows its coach\'s style.',
    'Fixed: a RECENT play button could call a play from a different team\'s playbook.',
    'Fixed: closing Settings while REBIND KEYS was waiting for a key no longer grabs your next key press.',
  ] },
  { v: 124, d: '2026-12-11', t: 'Hits you can feel', items: [
    'HIT-STOP: big hits and sacks freeze the action for a split second. REDUCE MOTION turns it off.',
    'On a big hit, both players flash white for a moment.',
    'NICKNAMES: standout players earn one from their ratings, like JETS, ICE, BIG RIG, LOCKDOWN or GLUE. Change one or clear it on the player card.',
    'Touchdown banners show the scorer\'s nickname.',
  ] },
  { v: 123, d: '2026-12-11', t: 'Easier to read, easier to play', items: [
    'Hover over an abbreviation like OVR, POT, COV or GTD to see what it means. HELP now has a searchable GLOSSARY.',
    'New REDUCE MOTION setting turns off camera shake, slow motion, confetti and flashes.',
    'New COLORBLIND METERS setting: kick meter zones use blue and orange stripes instead of green. Every good zone now has ▼ markers.',
    'New TEXT SIZE setting for menus and windows: NORMAL, LARGE or X-LARGE.',
    'New VERY SLOW game speed.',
    'REBIND KEYS in Settings lets you move jump, swat, strip and sprint to any key. RESET KEYS puts them back.',
  ] },
  { v: 122, d: '2026-12-11', t: 'Fewer clicks', items: [
    'CONTINUE on the title screen picks up whatever you played last: Franchise, Commissioner, Career or College.',
    'Press Enter to hit a window\'s main button. ESC still closes it.',
    'Hold TAB to fast-forward CPU drives, kickoffs and replays at 3x.',
    'Press G on the play-call screen to run your last play again. Your last 3 calls show up as quick picks.',
    'In Franchise, number keys 1-9 jump straight to the tabs. Press / or Ctrl+K to search for a screen.',
  ] },
  { v: 121, d: '2026-12-11', t: 'Storm the field', items: [
    'FIELD STORM: when a home team upsets a ranked opponent in College or Career, the students pour onto the field and the screen reads UPSET!',
    'CAREER LINE on MY PLAYER: your athlete\'s high school game, every college season and the draft in one table.',
    'TARGETING now follows the real ladder: a Career athlete ejected in the 2nd half sits the 1st half of the next game.',
    'TOUGHEST PLACES TO PLAY on the CAREER tab ranks every stadium by home record and road false starts.',
  ] },
  { v: 120, d: '2026-12-11', t: 'Small fields, big rules', items: [
    'BACKYARD 7s: seven a side, no punts or field goals, every drive from the 25, first to 35.',
    'TUG OF WAR: one play each from wherever the ball stops. Every 5 sets both end zones grow 10 yards. First score wins.',
    '3 TRIES FOR 20: 1st and 20 with three downs. Every first down is worth 2 points. Throw a pick and the run is over.',
    'BADGES on every new arcade card, from BRONZE to DIAMOND, with what you need for the next one.',
    'ALBUM: a card for each first-time feat, like a 90-yard touchdown, a pick-six or a 50-point game.',
    'CODES on the arcade screen. Try 200, 111 and 404. They never work in ranked games.',
    'If the online board isn\'t set up for the new modes yet, your scores are kept on this device.',
  ] },
  { v: 119, d: '2026-12-11', t: 'The daily habit', items: [
    'DAILY STREAK with a 7-day strip. Every 7 days in a row earns a STREAK SHIELD that covers one missed day.',
    'COPY RESULT on the final screen: a one-line card with your score, every drive (TD, FG, PUNT, TO) and your streak. It never gives away the matchup.',
    'Your first finished Daily Challenge each day is your RANKED attempt. Play it again as much as you like; those runs are PRACTICE and never post.',
    'A DAILY MODIFIER each day: SNOW GAME, WINDY, BACKUP QB, NO TIMEOUTS or KICKER HURT.',
    'If the online board isn\'t set up (or refuses a score), your scores are kept on this device and the board says so.',
  ] },
  { v: 118, d: '2026-12-11', t: 'Couch rivals', items: [
    'BLIND PLAY CALLS in 2-Player: both players pick at the same time (P1 uses 1-4, P2 uses 7-0). The board only shows READY ✓ until both lock in, and there\'s a 10-second timer. No more looking away.',
    'Type your 3-letter initials and the game keeps your all-time head-to-head record: wins, points, longest touchdown and who\'s on a streak.',
    'BEST OF 3 and BEST OF 5 series, with the score shown between games.',
    'HANDICAPS: give either player +5 or +10 OVR or a 7 or 14-point head start. TOURNAMENT RULES turns them all off.',
    'REMATCH and SWAP TEAMS buttons on the final screen.',
  ] },
  { v: 117, d: '2026-12-11', t: 'Party rules', items: [
    'Exhibition has PARTY RULES: NO FLAGS, LONG BOMB (40+ yard touchdowns score 9), SUDDEN DEATH, 4 DOWNS ALWAYS, BACKYARD (no kickoffs, every drive starts at the 25) and SURVIVAL (every touchdown tires out the team that scored).',
    'New win conditions: FIRST TO 21 and FIRST TO 3 TDs. The clock stays off.',
    'RUN IT BACK on the final screen replays the same two teams with home and away swapped. NEW MATCHUP picks you a fresh opponent.',
    'Party games still give coins, but never change records or career highs.',
  ] },
  { v: 116, d: '2026-12-11', t: 'The league office', items: [
    'Commissioner Mode has a new LEAGUE OFFICE tab.',
    'EXPANSION: add 2 or 4 new teams in the offseason. Every club protects 30 players, the new clubs draft from the rest, and they pick in the top 3 of the next draft.',
    'AUTO REALIGN rebuilds the 8 divisions after the league grows.',
    'RULE VOTES each offseason (cap changes, trade deadline, injuries and more). Needs 3/4 of the owners to pass, and you can VETO anything that passes.',
    'REVIEW CPU TRADES: turn it on and every CPU-to-CPU trade waits for your ✓ or ✕.',
    'FREEZE HISTORY stops the votes when you want the league left alone.',
    'FINANCE MONITOR: every team\'s fans, cap room and dead money in one table.',
  ] },
  { v: 115, d: '2026-12-11', t: 'A smarter front office', items: [
    'CPU teams draft smarter: no first-round pick at a spot where they already have a young star starter.',
    'CPU-to-CPU trades now have to be fair and fill a need. The trade wire says why ("needed a CB").',
    'CPU teams keep some cap room by letting older, overpaid veterans go.',
    'REVENGE GAME: a player facing a team he used to play for gets a boost and a banner.',
    'Your owner has a type (WIN-NOW, PROFIT-FIRST, PATIENT or MEDDLER), shown in a new FRONT OFFICE panel on HOME.',
    'DYNASTY WATCH counts your titles in the last 5 and 10 years.',
    'UNDO LAST SIM: changed your mind after simming a week? Undo it once per week from HOME.',
  ] },
  { v: 114, d: '2026-12-11', t: 'Stats that remember', items: [
    'CLUBS: 1,000-yard rushers and receivers, 2,000-yard rushers, 4,000 and 5,000-yard passers, 10-sack, 100-tackle and 15-touchdown seasons. When a player gets there mid-game you see JOINS THE CLUB, and HOME lists this season\'s members.',
    'CAREER HIGH: when a player passes his best single game, the broadcast tells you.',
    'MILESTONE WATCH on HOME for players close to big career marks (10,000 rush yards, 300 pass TDs, 100 sacks and more), with a banner in the game they get there.',
    'Player cards now have a YEAR BY YEAR table that follows the player across teams. A midseason trade splits the season into a row for each team.',
    'The record book remembers every holder of every season record, not just the current one.',
    'Weekly POWER RANKINGS in the Franchise news, with arrows for who\'s rising and falling.',
    'All of this is saved with Franchise, Commissioner, College and Career. Party games never change it.',
  ] },
  { v: 113, d: '2026-12-11', t: 'Stadiums, weather and the crowd', items: [
    'Wind matters: above 20 mph, long field goals and deep throws get much harder. The run game doesn\'t care.',
    'Every team has its own stadium: dome or open air, grass or turf, its own crowd colours. Domes never get weather.',
    'Heat games early in the season in warm cities (players tire faster, less so if they\'re used to it) and the odd FOG game that hides the far end of the field.',
    'Teams used to snow and rain hold on to the ball a little better in it.',
    'Pro home crowds now have a CROWD meter. A loud crowd rattles the road offense on 3rd down and in the red zone, a little less than in college.',
    'Group TD celebrations (BOWLING, TEAM PHOTO, BOBSLED, JUMP SHOT), THE LEAP into the stands, snow angels, sack flexes and pick-six poses.',
    'Win a title and the coach gets the COOLER DUMP.',
    'Pregame rituals for every home team, a fight song for every team, a score horn after home TDs, 3rd-down claps, DE-FENSE stomps, groans after a late home miss, and a quiet stadium when the road team breaks a long one. Sounds no longer repeat too often.',
    'Night games: camera flashes in the stands on big plays. Playoffs: a WIN OR GO HOME card and confetti in the winner\'s colours.',
  ] },
  { v: 112, d: '2026-12-10', t: 'The broadcast package', items: [
    'COIN TOSS: the visitors call it. If you win, press R to receive or D to defer (3 seconds, then you defer). CPU coaches defer most of the time.',
    'A short cold open before kickoff: the matchup, the weather and a tale of the tape. Any key skips it.',
    'Drive summary after every score and change of possession: plays, yards and time, with a strip of green, red and yellow (flag) marks.',
    'Down tags on the score bug: 3RD & LONG, & INCHES, GOAL TO GO, 4TH & GOAL. The bug edge flashes red in the red zone.',
    'Down and distance are white now. Yellow means a flag: a yellow FLAG slab slides out of the bug when one is thrown.',
    'Pro games get a TWO-MINUTE WARNING in each half that stops the clock and shows timeouts and what the trailing team needs. Quarter breaks show a line score.',
    'Storylines (at most one a quarter): 100-yard watch, 300-yard watch, shutout watch, comeback watch. In the huddle you\'ll see 3rd-down, red-zone and time-of-possession inserts.',
    'Replays draw the ball\'s path and circle the key player. Halftime shows the first half in review. The final screen adds THREE STARS and the key stat.',
    'Night games and big games get their own score-bug edge, and playoff games show the round.',
    'New settings: BROADCAST EXTRAS (full, short or off) and an optional WIN PROBABILITY strip.',
    'Fixed: the GAME-DAY CONDITION banner showed a broken symbol between names.',
  ] },
  { v: 111, d: '2026-12-10', t: 'A smarter CPU coach', items: [
    'The CPU now calls plays by the situation: balanced when it\'s close, throwing when it\'s down big late, running the clock when it\'s ahead.',
    'Every CPU coach has a 4th-down personality. Across the league they go for it on 4th and short about 70% of the time, like real coaches today.',
    'The CPU goes back to a play that worked twice, and plays it safe for a snap or two after a sack or an interception.',
    'Before a drive, the CPU looks for its best matchup against you, and a SCOUTING banner sometimes tells you what it\'s attacking.',
    'ADAPTIVE CPU in Settings (off, normal, aggressive): the defense learns your run/pass habits by down, and at halftime tells you what it has seen.',
    'Play-action never counts as a run, and it gets a small boost against a defense sitting on the run.',
    'Now and then a CPU sideline makes a human mistake, like wasting a timeout.',
  ] },
  { v: 110, d: '2026-12-10', t: 'New rules and big plays', items: [
    'SELL-OUT CALL: on defense, guess the play before the snap (6 run left, 7 run right, 8 short, 9 deep). Guess right and your defense flies to the ball. Guess wrong and a lane opens.',
    'College overtime: each team gets the ball at the 25. From the 2nd overtime you must go for two, and from the 3rd it\'s a two-point shootout.',
    'Pro overtime in Franchise: both teams get the ball, so a field goal on the first drive no longer ends it.',
    'New flags: roughing the passer, facemask, intentional grounding, too many men and encroachment. College games add targeting, with a replay review and an ejection.',
    'Five new trick plays: TE throwback, double pass, statue of liberty, swinging gate, and the fumblerooski in college games.',
    'A player with 3 big plays in a game catches fire (+3 until he\'s stopped). Optional STAR POWERS in Settings give each team\'s top 2 players a power after 2 big plays.',
    'Wear: hits add up and lower a player\'s energy cap until a timeout, the quarter break or halftime.',
    'When one of your starters gets hurt, you choose: sit him, or put him back in and risk worse.',
    'Quick Play, Exhibition and arcade games roll game-day condition: a few players have a peak day or an off day.',
    'Optional MODERN KICKOFF in Settings: coverage lines up at the receivers\' 40 and nobody moves until the catch.',
  ] },
  { v: 109, d: '2026-12-10', t: 'Route assist', items: [
    'Career Mode: when you aren\'t steering, your receiver, tight end or back jogs his route at about half speed. Steer to run it at full speed or break it off.',
    'Once you\'ve steered well off the route, he stays where you leave him instead of jogging back to it.',
  ] },
  { v: 108, d: '2026-12-10', t: 'You play your position', items: [
    'Career Mode: with Player Lock on, your athlete no longer plays himself. After the snap he moves only when you move him, at every position.',
    'Receivers, tight ends and backs: run your own route (yellow dots show the play\'s route) and press SPACE to call for the ball. If you\'re open, the QB throws it to you. If you\'re covered, he tells you.',
    'Blocking: linemen, and anyone blocking on a run, steer into a defender to lock on. SPACE while blocking is a timing meter: hit the green to drive him back, or pancake him.',
    'Defenders: you steer your man the whole play, with shed, jump, swat, strip and dive. Running backs still take the handoff on their own, then the run is yours.',
    'Stars on losing teams no longer ask out after 3 games. Trade requests now come in the last 2 weeks before the trade deadline, and a little less often.',
  ] },
  { v: 107, d: '2026-12-10', t: 'Bug sweep', items: [
    'College and Career: the season rules you lock in (fumbles, penalties, injuries, interceptions, momentum and the rest) now really apply in the games you play. Before, played games quietly went back to your normal settings.',
    'College and Career: during a game, SETTINGS now shows the locked season rules as locked.',
    'If your browser storage is full when a league moves into a save slot (going pro in Career, for example), you now get a message instead of a button that does nothing.',
  ] },
  { v: 106, d: '2026-12-10', t: 'Game plan fixes', items: [
    'College and Career: opposing coaches now use their real college coach rating for how hard they stick to their style, and the film room shows the same game plan the opponent actually brings to kickoff.',
    'College Mode: your own program\'s style follows your coordinators as soon as you change them.',
    'Simulated pressures no longer count as blitzes: not in the film room\'s blitz percentage, and not when the computer offense decides whether you\'re blitzing too much.',
    'Your play-calling habits are now always remembered after a game for the next opponent\'s plan.',
  ] },
  { v: 105, d: '2026-12-09', t: 'New looks', items: [
    'New defensive playbook: the 3-3-5 STACK. Three down linemen, three stacked linebackers and five defensive backs, with 8 calls from Stack Quarters to Stack Zero. New leagues and new College worlds can hand it to computer teams, and you can pick it too.',
    'SIMULATED PRESSURES in every defensive playbook (Sim Cross, Creeper, Tampa Sim, Nickel Creeper, Bear Sim, Dime Sim, Stack Sim): linebackers walk up like a blitz, then drop into coverage while only 4 rush.',
    'New formations: SHOTGUN EMPTY (5 receivers, nobody in the backfield) and I-FORM HEAVY (2 tight ends and a fullback), with 12 new plays spread across the offensive playbooks.',
    'DISGUISES now depend on the coach: BEND DON\'T BREAK defenses show you a fake safety look almost half the time, LOCKDOWN about a third, BLITZ HAPPY the least. Studied film still sees through them: a FILM READ shows the real coverage.',
    'Fixes for v1.04: the film room and the game now agree on which of their calls you studied in College and Career, and the THEY\'RE ADJUSTING flash no longer gets cut off.',
  ] },
  { v: 104, d: '2026-12-09', t: 'They have a plan for you', items: [
    'Every computer team now has a coach style on each side of the ball. Defense: BLITZ HAPPY, BEND DON\'T BREAK, LOCKDOWN or SWARM. Offense: AIR IT OUT, GROUND & POUND, BALANCED or QUICK GAME. Two teams with the same playbook can play you very differently.',
    'Before each game they build a GAME PLAN against you from your ratings and how you played your last 3 games. Run a lot and they load the box. Throw deep and they sit back. A weak line gets blitzed.',
    'At halftime they adjust to whatever is working for you. Watch for THEY\'RE ADJUSTING on the halftime screen and at the start of the 3rd quarter.',
    'Better coaches stick to their style and plan harder. Every call stays possible: a plan changes their odds, never the whole book, and they never see your play call.',
    'Film rooms (Franchise, College and Career) now show THEIR GAME PLAN: their styles, their plan against you and the calls they lean on. The calls they lean on are studied first.',
    'Works in every mode with a computer opponent. The tutorial is unchanged.',
  ] },
  { v: 103, d: '2026-12-09', t: 'Other teams are calling', items: [
    'Franchise: after every owner review, up to 3 teams offer you a job: struggling teams that want a fresh start, and after a winning season a contender too. The offers show on the owner review and on HOME during the offseason.',
    'Take a job to start fresh with a new roster, a new owner and new goals, or press STAY to keep your team. Staying earns +4 job security for your loyalty.',
    'College Mode: offers now come after any decent season, not just great ones. A winning year brings offers from programs your size or bigger, a .500 year brings sideways moves, and a rough year may still bring one program that just fired its coach.',
    'College Mode: a new STAY button under the offers. Turn them down and get +4 job security.',
  ] },
  { v: 102, d: '2026-12-09', t: 'Team pages in College and Career', items: [
    'College and Career: click any school\'s logo, or its row in the standings, polls or schedule, to open its team page, like in Franchise.',
    'The team page shows the ranking, record, conference, prestige, head coach and playbooks, 8 team ratings, and the full roster with class, OVR, dev trait and key ratings. Filter by ALL, OFF, DEF or ST.',
  ] },
  { v: 101, d: '2026-12-09', t: 'Real schools, film and defense at the line', items: [
    'College and Career: the 32 schools are now real programs with mascots of their own (the Ohio State Stags, Alabama Thunder, Texas Steers and more), rivals paired up, in 4 conferences of 8.',
    'Each school starts with lookalike versions of its best-known 2026 players (about 330 in all) and its head coach. Everyone else is generated as before.',
    'Pro league: all 32 teams now start with a lookalike version of their head coach.',
    'These changes are for NEW College, Career and Franchise games. Your saves keep their schools, teams and coaches.',
    'FILM ON THEIR DEFENSE: study your next opponent\'s defensive calls. Franchise: film days now break down their defense in the FILM ROOM too. College: a new FILM row in STAFF HOURS and a FILM ROOM button. Career: put points into FILM in your weekly plan, then open FILM.',
    'When the opponent calls a defense you studied, your offense may get a FILM READ: the coverage is shown before the snap (MAN, ZONE or DEEP over their defensive backs) and your offense gets +3 that play.',
    'Defense at the line: press U to AUDIBLE to another defensive call (1-4), and Y to set your corners\' CUSHION: NORMAL, PRESS (up on the line) or SOFT (off, playing deep). Your cushion stays set from play to play.',
  ] },
  { v: 100, d: '2026-12-09', t: 'A whole new league', items: [
    'The pro league now plays in 32 real pro football cities, each with a brand-new team name: the Buffalo Blizzard, Kansas City Pioneers, Philadelphia Founders and the rest.',
    'Every team starts with its 2026 starters and key backups: about 685 players with lookalike names (and ratings to match). The rest of each roster is generated as before.',
    'The salary cap is now $400M, but contracts are paid on the same scale as before, so every team starts with plenty of cap room.',
    'The new league is for NEW franchises and exhibitions. Your franchise saves keep their teams, players and cap.',
    'College and Career: like Franchise, you pick difficulty, quarter length and the other game rules before each season, and they stay locked until the next one. Mode rules (progression speed, league rules, athlete and program money options) can only be changed between seasons.',
    'Fixed: the ceiling builder at Career creation no longer overlaps, and the MY PLAYER rating rows show their full numbers with normal-sized + buttons.',
  ] },
  { v: 99, d: '2026-12-09', t: 'Running the program', items: [
    'College Mode: a SEASON BUDGET on the PROGRAM tab splits the booster wallet between staff, facilities, recruit NIL and roster NIL. Stick to it and the boosters give 10% more; every line you blow costs 8%. AUTO picks a split for your coaching style.',
    'SUPPORT STAFF: one slot per prestige star. Hire a quality control coach, recruiting analyst, strength coach, head trainer or donor relations lead at Bronze, Silver or Gold before the season.',
    'FACILITY UPKEEP at season end. If you can\'t pay, facilities slip a level, and rebuilding a level you already had costs half. You can turn upkeep and the budget review off in SETTINGS.',
    'The JOB MARKET: in bowl season, flag interest in up to 3 hot-seat jobs. If one opens, it calls you first. But recruits notice your COACH STABILITY grade drop, and your school may answer with an extension.',
    'COACH PAGES for every head coach: record, stops and titles. Coordinators who leave really become head coaches, and they show up in YOUR COACHING TREE.',
    'STADIUM IDENTITY: pick a WHITE OUT, BLACK OUT or COLOR RUSH crowd, choose when it happens, and write 3 student-section chants.',
    'Career Mode: the pro chapter adds an AROUND THE LEAGUE scoreboard, league news and a MARKET VALUE tracker.',
  ] },
  { v: 98, d: '2026-12-09', t: 'Your ceiling, your legacy', items: [
    'Career Mode: build your athlete. Height and weight move your ratings and your rating CEILINGS, and 14 ceiling points raise the ones you care about. Your archetype follows your build.',
    'LEGACY: earn it with A and B games, rival wins, awards, titles and degrees. Climb from LOCAL HERO to ALL-TIME GREAT.',
    'CEILING RAISERS from big awards and every new legacy tier: +2 to any rating\'s ceiling.',
    'OVR CEILING MODE (in SETTINGS, off by default): your OVR is capped at 85, 90, 95, then 99 as your legacy grows.',
    'A YEAR-END REVIEW in the coach\'s office grades your field, classroom and practice. It renews a perk for next season, names TEAM CAPTAINS, and warns you before it pulls your scholarship. Lose it and you can transfer (it won\'t use your one transfer) or stay as a walk-on.',
    'In games: an ON PACE FOR grade on the play-call screen. Two disastrous quarters (2 picks, 2 sacks allowed or 2 missed kicks each) and you sit for a quarter. Turn BENCHING off in SETTINGS.',
    'Midterms and finals can be 5 questions from your major. Study enough and your notes rule out a wrong answer.',
    'Pick 3 OFF-FIELD ABILITIES (academics, leadership, brand) like CLUTCH, ROAD DOG and WEATHERPROOF. Each sleeps while its meter is low.',
  ] },
  { v: 97, d: '2026-12-09', t: 'Game day you can feel', items: [
    'College and Career games: some players start HOT (+3, a flame over his head) or COLD (-3, a snowflake) from composure, rivalry games, senior day, big stages, the road and bad weather.',
    'A big play warms a cold team back up. Or use SETTLE DOWN on the play-call screen to talk a cold player back to normal, 3 times a game.',
    'The CROWD METER: road crowds get louder on third down and late in close games. Past the red line you get false starts, and the play art on your call sheet goes dark because nobody can hear the call.',
    'QUICK ADJUST on the play-call screen: STOP RUN, NO DEEP BALLS, SPY QB and SEND HEAT on defense; QUICK GAME, GO DEEP, RUN HEAVY and PROTECT on offense. Each lasts one snap, 6 per half.',
    'A weather FORECAST on every College game card. The weather can still change during the game.',
    'Broadcast touches: drive-starter matchup cards, WHITE OUT, BLACK OUT and COLOR RUSH crowds for big games, and a turnover prop passed down the sideline.',
    'College Mode: CALL PLAYS ONLY plays one game in coach mode. You call every play and the players run them.',
  ] },
  { v: 96, d: '2026-12-09', t: 'Recruiting that makes sense', items: [
    'College Mode: CPU schools now recruit to their needs, stop when their class is full, and back off positions where they already have two blue-chip commits. No school can hoard five-stars.',
    'Every recruit signs somewhere. Signing Day and the transfer portal place leftover players at schools that need them, with a WHERE THEY LANDED list and a count that adds up.',
    'Recruit PROFILES: hometown, senior-season stats, a scouting report, what he wants, and a log of why his interest went up or down. Lose a recruit and the news tells you why.',
    'A RETENTION BOARD in the offseason shows who might enter the portal and why. Spend booster money on a retention NIL deal to keep him.',
    'LEAGUE RULES in SETTINGS: verbal flips on or off, how firmly verbals hold, CPU recruiting aggression, recruit class quality and injury frequency.',
    'Edit any player\'s or recruit\'s name, and your players\' jersey numbers.',
    'Career Mode: a DRAFT STOCK graph on MY PLAYER tracks your projected round every week, with milestones marked.',
    'Career Mode: transfer offers now sit side by side: depth chart, team OVR, NIL, academics and a signing perk.',
  ] },
  { v: 95, d: '2026-12-09', t: 'A living world', items: [
    'College and Career Mode: a new SCORES tab with every game of every week: ranks at kickoff, UPSET tags and a box score for each final.',
    'A new NEWS tab: next week\'s top games, the big results, players of the week (offense, defense, special teams), poll movers and a hot seat watch.',
    'AROUND THE NATION: at halftime of your live college games, see the halftime scores of the biggest games.',
    'College Mode: recruits on a game-day visit are listed on the game card, and each one reacts after the game.',
    'Every finished season goes into a SEASON ARCHIVE: final top 10, conference champions, the national champion and every school\'s record.',
    'PROGRAM PAGES for every school: all-time record, titles, playoff trips, bowl record, weeks ranked and at #1, pros produced and recent seasons. (College: HISTORY tab. Career: NEWS tab.)',
  ] },
  { v: 94, d: '2026-12-09', t: 'Respect your time', items: [
    'College and Career Mode: a new SETTINGS button. Pick your progression speed: skill points from 0.75x to 3x, player growth and coach XP up to FASTEST.',
    'STORY SCENES: FULL, SHORT (just the last panel) or OFF.',
    'SIM TO: sim to the next big game, the end of the regular season, the end of the season or the next decision. You get a one-screen digest of what happened.',
    'Before you advance, a short checklist shows only what still needs you: unused energy, skill points, an exam, staff hours or recruiting points. Turn it off any time.',
    'College Mode: a RECRUITING COORDINATOR can spend your weekly points for you: offers at need positions, visits to your closest targets, then calls.',
    'Career Mode: save up to 3 weekly plan presets and load them in one click.',
    'Fresher weeks: event cards wait about two seasons before repeating, new cards come first, and there are new 3-part stories in both modes.',
    'Saves now carry a version number, so future updates can upgrade old saves safely.',
  ] },
  { v: 93, d: '2026-12-09', t: 'Academics', items: [
    'Career Mode: pick a college MAJOR (General Studies, Communications, Business, Kinesiology or Engineering). Harder majors have tougher grades but better perks.',
    'Career Mode: you take 4 real classes each season, each with its own letter grade. Your weekly ACADEMICS energy is your study time, and your GPA comes from your classes.',
    'Career Mode: MIDTERMS in week 6 and FINALS in week 12. Study the weeks before and the exam meter slows down. Or skip class for +2 energy, if your grades can take it.',
    'Career Mode: Dean\'s List, Academic All-American and a degree as season honors. Finish below a 2.00 and you\'re on academic probation (-2 energy a week).',
    'College Mode: spend 20 STAFF HOURS a week on practice, recruiting, academics and boosters (+2 hours every 5 coach levels).',
    'College Mode: a season-end academic report. A team GPA below 2.50 costs recruiting points next season; 3.20+ earns an academic honor and job security.',
  ] },
  { v: 92, d: '2026-12-09', t: 'Cloud saves for College and Career Mode', items: [
    'Signed in? Your 5 College Mode and 5 Career Mode slots now sync to your account, so you can keep playing them on any device.',
    'The newest copy of each slot wins. A slot replaced from the cloud keeps this device\'s copy as a backup, and the game you\'re playing is never replaced mid-session.',
    'Deleting a College or Career game deletes it on every device. The slot pickers show the sync status and a SYNC NOW button.',
  ] },
  { v: 91, d: '2026-12-09', t: 'The pro chapter, and league and legacy', items: [
    'Career Mode: play your pro games as your athlete. When his franchise team plays, you can turn on player lock and play only his snaps.',
    'Career Mode: a FORM score from your last 3 pro games, and a PRO LADDER (starter, captain, pro bowler, All-Pro, champion, legend) with a comeback chapter if you lose your job.',
    'Career Mode: an agent who can ask for a contract extension or push for a trade, plus a legacy timeline of every pro season.',
    'Career Mode: more Combine Day events, a bench press and a football IQ test, that raise your draft stock.',
    'College Mode: the coach skills are now a tree with 3 tracks and 4 tiers each, including 4 new skills.',
    'College Mode: a COACHES POLL next to the media poll, head-to-head tiebreakers, and an optional 8-team playoff.',
    'College Mode: a conference editor in the offseason and a school editor for your program\'s name and colors.',
    'College Mode: NIL offers to recruits, paid from the booster wallet on Signing Day.',
    'College Mode: 13 achievements, and 2 harder challenges they unlock (HOT SEAT and DYNASTY KILLER).',
    'College Mode: win a national title or reach coach level 8 and you can take a pro head-coach job in a new Franchise.',
  ] },
  { v: 90, d: '2026-12-09', t: 'High school recruiting and recruiting battles', items: [
    'Career Mode: a HIGHLIGHT TAPE. Every high school game cuts clips (SPEED, POWER, CLUTCH, FOOTBALL IQ), and each college looks for different ones. Run a weekly CLUTCH REP to add a clip.',
    'Career Mode: colleges now offer during your senior season when they like your tape, and a national position ranking moves every week.',
    'Career Mode: verbally commit to an offer to lock it in, even if Senior Night goes badly. A bigger school may try to flip you. Flipping is allowed, but your new coaches hear about it.',
    'Career Mode: every offer comes with a signing perk, like early enrollment, a strength plan, an NIL starter deal or family season tickets.',
    'College Mode: 3 CPU schools bid on every recruit, and the board shows each recruit\'s top 3. When you and the leader are close, it\'s a RECRUITING BATTLE and he needs 120 interest to commit.',
    'College Mode: commits are verbal until Signing Day. Keep calling yours or a rival can flip him, and you can flip other schools\' verbals too.',
    'College Mode: dealbreakers (a recruit won\'t pick a school below a grade in one area), and GEM and BUST labels that scouting reveals.',
    'College Mode: junior college players who join as sophomores, walk-on tryouts on Signing Day, and coordinators who may not follow you when you take a new job.',
  ] },
  { v: 89, d: '2026-12-08', t: 'Control and roster decisions', items: [
    'Career Mode: a weekly practice drill on the PRACTICE FIELD. Stop the meter 3 times for a GOLD, SILVER or BRONZE medal: skill points, a rating bump and coach trust.',
    'Career Mode: the trust ladder. Quarterbacks start on the coach\'s call, then pick 1 of 3 plays (45 trust), then the full playbook (65), then audibles (85). Other positions earn a 3-play shortlist at 75 trust.',
    'Career Mode: position battles. If you\'re close to the starter, challenge him to a 3-rep duel. Win 2 and you move up the depth chart for the rest of the season.',
    'Career Mode: relationship meters for your head coach, position coach, roommate, position rival and family, with a WHY? breakdown. Events, games and drills move them, and each one has real effects. Call home once a week.',
    'Career Mode: a health pool. Games and hard training wear you down, rest brings you back, and playing worn out raises your injury risk.',
    'Career Mode: offensive linemen time a punch at the snap (space, Enter or tap). Punch on time for a stronger block; hit 70% on time for a better game grade.',
    'Career Mode: pick your skin and hair on MY PLAYER, and a home region. Play for a school there to become a HOMETOWN HERO.',
    'College Mode: a weekly practice plan per unit (FULL PADS, LIGHT or REST) that trades player growth against injuries and mood.',
    'College Mode: redshirt freshmen from the player card. They keep a year of eligibility unless they play more than 4 games.',
    'College Mode: every player has a GPA. Below 2.00 at midterms means a one-game suspension. Hire tutors from the ROSTER tab.',
    'College Mode: try to talk early declarers into staying (2 tries each offseason), new Academic Center, Medical Center and Film Room facilities, and mood reasons on every player card.',
  ] },
  { v: 88, d: '2026-12-08', t: 'Every week is different', items: [
    'Career Mode: off-field decisions. About 40 events can come up between games: parties, midterms, a feud with the guy ahead of you on the depth chart, a man with an envelope, shoe deals, family news and more. Some choices come back weeks later.',
    'Career Mode: a WEEKLY SPOTLIGHT on every game, with 2 goals and a theme like a rain game, homecoming, national TV, a trap game or pro scouts. Hit the goals for skill points, trust and fans.',
    'Career Mode: a press room after big games, standout games and ugly losses. Answer humble, confident or fiery to build your press reputation. Your hometown paper prints a headline after every game.',
    'Career Mode: a fan feed, 14 new NIL deals, and up to 3 deal slots as your fan count grows.',
    'College Mode: program decisions and press conferences after big games, plus THE COLLEGE GAZETTE on the home page with upsets and rivalry results every week.',
    'College Mode: school and national record books with a RECORD! splash when one of your players breaks a mark.',
    'College Mode: awards night after every season, with Golden Helmet finalists, All-Americans and Coach of the Year. The HISTORY tab now has a trophy shelf, the record books and a program Hall of Fame.',
    'College Mode: athletic director goals are FIRM or STRETCH, every AD is patient, balanced or impatient, and new hires get a 2-season grace period. Press WHY? to see exactly what is moving your job security.',
  ] },
  { v: 87, d: '2026-12-08', t: 'Career and College cleanup', items: [
    'College Mode: the Rebuild Challenge really gives double XP now, and players get hurt on every team. Injured players sit out and show up in an injury report on the ROSTER tab.',
    'College Mode: coordinator schemes matter. Each one runs its own playbook in games you play, and a scheme that fits your roster wins you a few extra simmed games. See the new SCHEMES panel on the PROGRAM tab.',
    'College Mode: click any player name on the roster or depth chart for a player card with ratings, depth, mood, injuries and season stats.',
    'Tied games you play keep going into overtime until somebody wins, and college games can kick off in the day, at dusk or at night.',
    'Career Mode: kickers and punters get Player Lock. You take your own kicks with the kick meter while the coach runs the offense.',
    'Career Mode: pick a TRAINING FOCUS on the weekly plan; every 2 training sessions add a point to that rating. Punters now aim to pin a punt inside the 20.',
    'Career Mode: every career gets its own high school coach, Senior Night rival and hometown paper. The Senior Night screen explains Player Lock, and the home tab reads LEGACY after you retire.',
  ] },
  { v: 86, d: '2026-12-08', t: 'Story scenes with real people', items: [
    'Every Career Mode and College Mode story scene is redrawn in detailed pixel art: real people with faces, hair, uniforms and props in a locker room, packed stands, a Friday-night field, a signing-day gym and a stage.',
    'Your athlete shows up in the scenes with their own skin tone and jersey number. Your mom holds a GO sign and your kid sister waves a foam finger.',
    'Fixed: the UNDER 26 age filter (it showed a broken symbol), and the half stars in college recruit ratings.',
    'The Commissioner, Career and College buttons drop their stars.',
  ] },
  { v: 85, d: '2026-12-08', t: 'Early development notice', items: [
    'A heads-up pop-up explains that Career Mode and College Mode are still in very early development, and that Franchise Mode is up and running as normal.',
    'It shows once after each update, and before you open Career or College Mode for the first time in a session.',
  ] },
  { v: 84, d: '2026-12-08', t: 'Play only your position', items: [
    'CAREER: with Player Lock on, you only play your own position. Unless you\'re the quarterback, you never see the play-call screen: the coach calls every play (a COACH\'S CALL banner shows it) and the ball is snapped for you.',
    'CAREER: kicks, punts, extra points, 2-point tries and onside kicks are the coach\'s call too, and there is no kick meter unless you\'re returning the kick yourself.',
    'CAREER: as a backup, a live game now sims drive by drive while you watch from the sideline, instead of handing you the whole team.',
    'CAREER: the controls hint shows what your player can do (steer your route, sprint, tackle), not quarterback throwing controls.',
    'Simulated drives now show whole yards.',
  ] },
  { v: 83, d: '2026-12-08', t: 'Matching menu buttons', items: [
    'The Commissioner Mode, Career Mode and College Mode buttons on the title screen are now the same yellow as New Franchise.',
  ] },
  { v: 82, d: '2026-12-08', t: 'Beta tags', items: [
    'Career Mode and College Mode are marked BETA: a tag sits in the corner of their screens and on their title-screen buttons. They are still being tuned, so expect changes.',
  ] },
  { v: 81, d: '2026-12-08', t: 'Fixes', items: [
    'Fixed a crash where Senior Night could be graded a second time after you had already picked a college.',
    'FINISH GAME now only counts a game once in every mode, even if the button is clicked again.',
    'College Mode: the signing-day show now counts recruits who sign on the day itself, so your class and pipelines show up right.',
    'College Mode: small schools have a fairer shot at transfers from bigger programs.',
    'College Mode: pipelines that fade away are removed from the list.',
  ] },
  { v: 80, d: '2026-12-08', t: 'Bigger Career and College', items: [
    'CAREER: play as only your athlete. A WR runs his route while the CPU quarterback reads and throws; when your unit is off the field, the drive sims. You can switch the lock off any week.',
    'CAREER: a 4-game high school senior season before Senior Night. Big games add stars.',
    'CAREER: promises matter now. If a coach said you would start and you don\'t, you can transfer without using up your one transfer.',
    'CAREER: redshirt your freshman year, rivalry and big-game scenes with bonus goals, teammates and a position coach in the locker room, the Golden Helmet race, stat leaders and a trophy case.',
    'CAREER: a draft lead-up with a mock draft and team interviews, then a pro chapter: train, sign endorsements, chase the Hall of Fame and retire on your terms.',
    'COLLEGE: a coaching carousel. Other coaches get fired, bigger schools offer you jobs, and your coordinators can be hired away.',
    'COLLEGE: a transfer portal in the offseason, player morale for backups, and a depth chart you set yourself.',
    'COLLEGE: game-day recruit visits, recruiting pipelines by region, position needs, and a signing-day show with last-minute flips.',
    'COLLEGE: hire coordinators, learn coach skills, change your non-conference schedule, and watch conferences realign every 4 years.',
    'COLLEGE: ranking arrows, a game of the week, stat leaders, the Golden Helmet watch and a program history page.',
  ] },
  { v: 79, d: '2026-12-08', t: 'More save slots', items: [
    'Franchise and Commissioner games now have 10 save slots instead of 3.',
    'Career Mode and College Mode each have 5 save slots: play several athletes and several coaches at once.',
    'Saves now use the browser\'s bigger IndexedDB storage, so a full set of slots no longer runs out of room. Your existing saves move over automatically.',
    'Cloud saves still sync franchise slots 1-3 to your account.',
  ] },
  { v: 78, d: '2026-12-08', t: 'Career Mode and College Mode', items: [
    'CAREER MODE is here: create one athlete and play Senior Night, pick a college on recruiting day, then play college seasons with a weekly energy plan, coach trust, skill points, abilities, NIL deals and awards.',
    'Declare for the draft, run the combine, and get drafted by one of the 32 teams in your own franchise save (or a fresh league). He joins the roster with a rookie deal and plays on in Franchise Mode.',
    'COLLEGE MODE is here: coach a program in a 32-school league with rivalry trophies, title games, a 4-team playoff and bowls. Recruit against every other school and hit your goals or get fired.',
    'Players leaving your college program can join a franchise save\'s draft class. Retire from Career Mode to coach at your alma mater.',
  ] },
  { v: 77, d: '2026-12-08', t: 'Career Mode is on the way', items: [
    'The full plan for CAREER MODE is done: Senior Night (your last high school game), recruiting, a college career, the pro draft and College Mode as a head coach.',
    'Your pro career will happen in your own franchise league: link a franchise save and the 32 teams you know, Commissioner edits included, are the teams that draft you.',
    'Career Mode is not playable yet. It is coming in a future update.',
  ] },
  { v: 76, d: '2026-12-08', t: 'Commissioner mode', items: [
    'A new COMMISSIONER MODE button under NEW FRANCHISE on the title screen. It plays like a franchise, but you run the whole league.',
    'The ★ COMMISSIONER tab: edit any player\'s name, position, age, every rating, potential, morale, contract and team. Every player card gets an EDIT button.',
    'Edit any team\'s name, colors, record, fans and funds, or take control of a different team.',
    'Set the salary cap and turn on rules like no cap for your team, CPU teams accepting any trade, no trade deadline, players accepting any offer and no injuries.',
    'Create new players at any position and rating, and put them on a team, in free agency or in the draft class.',
  ] },
  { v: 75, d: '2026-12-07', t: 'Account button', items: [
    'A new account button in the bottom-right corner of the title screen. CREATE ACCOUNT gets you online leaderboards and cloud saves; once you\'re signed in it says LEADERBOARD.',
    'The leaderboard moved out of ARCADE MODES to that button.',
  ] },
  { v: 74, d: '2026-12-07', t: 'Clearer cloud saves', items: [
    'The SAVES screen shows how many franchises are on this device and how many are in your account, so you can see where your saves are.',
    'SYNC NOW says what it did: how many franchises it uploaded, or where to sync from if there\'s nothing to upload yet.',
  ] },
  { v: 73, d: '2026-12-07', t: 'Cloud saves', items: [
    'Sign in on the LEADERBOARD and your franchise saves sync to your account. Sign in on another device and the same franchises are there, ready to play.',
    'Every autosave uploads on its own. The newest copy of each slot wins, and the copy it replaces is kept as that slot\'s backup.',
    'Deleting a franchise deletes it on every device. The SAVES screen shows the cloud status and a SYNC NOW button.',
  ] },
  { v: 72, d: '2026-12-07', t: 'Your career stats stick', items: [
    'Your career record, titles and achievements on the title screen now always save, even after you end or delete a franchise.',
    'Fixed: classic-game replays could fill the browser\'s storage so career stats and achievements quietly stopped saving. Old replays now make room instead.',
    'Franchise championships count toward your career titles whether you play, watch or sim the title game.',
    'The FRANCHISE TITLES leaderboard counts every title across all your franchises, deleted ones included.',
    'Signed in? Your career stats and achievements are backed up to your online account and come back on any device you sign in on.',
  ] },
  { v: 71, d: '2026-12-07', t: 'Leaderboards are live', items: [
    'The online leaderboards are switched on. Open LEADERBOARD (in ARCADE MODES or on the daily challenge), create a free account, and your bests post on their own.',
  ] },
  { v: 70, d: '2026-12-07', t: 'Online leaderboards', items: [
    'The LEADERBOARD now has a tab for every arcade mode: Red Zone Rush, Hail Mary, the two-minute drill, kicking, QB accuracy, the 40-yard dash and franchise titles, next to the daily challenge.',
    'Sign in once with a free account and your new bests post on their own after each game. Bests you already earned on this device post the first time you sign in.',
    'The TUTORIAL button moved to the bottom-left corner of the title screen.',
  ] },
  { v: 69, d: '2026-12-07', t: 'Salary cap fix and a guided tutorial', items: [
    'New GUIDED PLAY-THROUGH (TUTORIAL on the title screen, or under HELP): a practice game where a coach walks you through passing, motion, jump balls, running moves, a QB sneak, defense and a field goal. Each step only checks off when you actually do it.',
    'The franchise tour now covers everything added lately: weekly decisions, holdouts, breaking news, contract tools, personalities, RELEASE and PRESS grades, motion, jump balls, short yardage, special teams, defense extras and coach mode.',
    'The salary cap stays at its set amount every season instead of growing, so contracts no longer inflate over time.',
    'Franchises where the cap had already grown are adjusted once: the cap goes back to its set amount and every contract shrinks by the same ratio, so your cap room is unchanged relative to the cap.',
  ] },
  { v: 68, d: '2026-12-07', t: 'Line battles and the front office', items: [
    'Release battles at the line: strength decides most of it. A strong corner holds a weak receiver up longer; a strong receiver blows right past a weak corner.',
    'RELEASE (receivers, tight ends) and PRESS (corners, safeties) grades on player cards and in scouting.',
    'QB SNEAK and QB PUSH on short yardage, with a timing meter: press Space in the green to surge, or to anchor on defense.',
    'Coach mode: call the plays and make pre-snap changes, and your players run them. In Settings or on the play-call screen.',
    'Holdouts: unhappy, underpaid stars can hold out. Negotiate, talk to him, wait, or trade him. After three weeks he demands a trade.',
    'A decision in the inbox every week, with the staff\'s plan if you don\'t answer.',
    'BREAKING news alerts for big stories.',
    'Personalities change over a career.',
    'Jump balls: the green zone on the J meter is smaller.',
  ] },
  { v: 67, d: '2026-12-07', t: 'Kickoffs and motion', items: [
    'The kicker signals, runs up and kicks the ball off the tee.',
    'Motion (E) follows a set path drawn before the snap: short motion on passes, jet motion on runs. No more running into the linemen.',
  ] },
  { v: 66, d: '2026-12-07', t: 'Arcade Modes', items: [
    'New Arcade Modes hub with every challenge, cup and skills game.',
    'RED ZONE RUSH: 3:00 at their 20, score all you can.',
    'HAIL MARY: one heave from midfield, build a streak.',
    'A cleaner title screen.',
  ] },
  { v: 65, d: '2026-12-07', t: 'Jump balls', items: [
    'Press J to high-point a catch on offense, not just to jump a route on defense.',
    'A wider green zone for shedding blocks.',
  ] },
  { v: 64, d: '2026-12-07', t: 'Front office and special teams', items: [
    'Franchise tag, contract restructures, rookie deals with a 5th-year option, and compensatory picks.',
    'Waiver wire, veteran mentors, position changes, a media big board and mock drafts.',
    'Contract-year players and off-field events.',
    'Block kicks, squib and pooch kickoffs, icing the kicker, and wall returns.',
    'Laterals at any time, and taking control of a blocker on run plays.',
  ] },
  { v: 63, d: '2026-12-07', t: 'More ways to play', items: [
    'Tournaments, fantasy draft, my teams, skills challenge and classic games.',
    'Records, a coin shop and an online leaderboard for the daily challenge.',
    'Hard counts, sack escapes, screens, safety reads, defender lock, fatigue meters and smarter CPU clock management.',
  ] },
  { v: 62, d: '2026-12-07', t: 'Weekly schedule', items: [
    'A weekly schedule of practice, film and rest days. Film days break down your next opponent.',
    'Receivers stay in bounds on their routes.',
  ] },
  { v: 61, d: '2026-12-07', t: 'Supermax', items: ['CPU teams hand out supermax contracts too.'] },
  { v: 60, d: '2026-12-06', t: 'Sponsors on the field', items: [
    'CPU teams sign sponsors, sponsor logos on the field, and commercial breaks.',
    'Sharper camera angles.',
  ] },
  { v: 59, d: '2026-12-06', t: 'Sponsors and TV deals', items: ['Sponsors and TV deals bring in weekly income and help you land free agents and trades.'] },
  { v: 58, d: '2026-12-06', t: 'Unhappy stars', items: [
    'Stars on losing teams ask to be traded and come cheaper the worse it gets.',
    'Stats from simmed games count.',
  ] },
  { v: 57, d: '2026-12-06', t: 'First public beta', items: ['Pixel Gridiron goes live.'] },
];
const PN_KEY = 'pixelGridiron.pnSeen';
function pnSeen() { try { return +(localStorage.getItem(PN_KEY) || 0); } catch (e) { return 0; } }
function pnRefresh() {
  const b = document.querySelector('.pnBtn'); if (!b) return;
  b.classList.toggle('new', pnSeen() < PATCH_NOTES[0].v);
}
function showPatchNotes() {
  const cur = typeof GAME_VERSION !== 'undefined' ? GAME_VERSION.n : PATCH_NOTES[0].v;
  modal(`<h2>PATCH NOTES</h2><p class="small muted">What changed in each update. You're on version ${gameVerStr(cur)}.</p>
    <div class="pnList">${PATCH_NOTES.map((n, i) => `<div class="panel pnEntry ${i ? '' : 'latest'}">
      <h3>VERSION ${gameVerStr(n.v)}${i ? '' : ' <span class="badge g">LATEST</span>'} <small class="muted">${n.d}</small></h3>
      <p class="pnT">${esc(n.t)}</p><ul>${n.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
  try { localStorage.setItem(PN_KEY, String(PATCH_NOTES[0].v)); } catch (e) { }
  pnRefresh();
}
(function () {
  const st = document.createElement('style');
  st.textContent = `.btn.pnBtn,.btn.pnBtn:active{position:absolute;top:12px;left:12px;z-index:5}.btn.pnBtn:active{transform:translateY(3px)}
  .pnBtn.new::after{content:'NEW';margin-left:6px;padding:1px 4px;background:#ff3b4e;color:#fff;font-size:8px}
  .pnList{max-height:60vh;overflow:auto;padding-right:4px}
  .pnEntry h3{margin:0 0 2px}.pnEntry .pnT{margin:0 0 4px;color:#ffd000}
  .pnEntry ul{margin:0;padding-left:16px}.pnEntry li{margin:2px 0;font-size:10px;line-height:1.5}
  .pnEntry.latest{border-color:#62ff8a}`;
  document.head.appendChild(st);
  const t = document.getElementById('title'); if (!t) return;
  t.insertAdjacentHTML('afterbegin', '<button class="btn sm pnBtn" data-act="pnShow">PATCH NOTES</button>');
  pnRefresh();
})();
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act="pnShow"]'); if (!b) return;
  ev.stopPropagation(); showPatchNotes();
});
