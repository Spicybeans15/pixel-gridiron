# CAREER MODE — Design Document

**Game:** Pixel Gridiron · **Mode:** CAREER MODE · **Status:** design draft (nothing built yet)

> "From a muddy high school field to a dynasty with your name on the stadium."

Career Mode is three connected chapters, plus a pro epilogue:

| # | Chapter | You play as | Length |
|---|---------|-------------|--------|
| 1 | **SENIOR NIGHT** | One high school athlete, one game | ~25 min |
| 2 | **ROAD TO GLORY** | That athlete through recruiting, college and the draft | 3–5 college seasons |
| — | **PRO EPILOGUE** | That athlete in **the franchise league already in the game** | 3–15 pro seasons |
| 3 | **COLLEGE MODE** | A head coach building a college program | Endless dynasty |

You can play the chapters in order as one life story, or start COLLEGE MODE on its own from the menu.

---

## THE FRANCHISE CONNECTION (read this first)

Career Mode does **not** invent a new pro league. The pro league is the 32-team league that Franchise Mode already uses. That league has two conferences, the **Liberty** and the **Frontier**. Each has four divisions (North, East, South, West). The league plays a 7-round draft and four playoff rounds: Wild Card, Divisional, Conference Championship and the **Championship Bowl**. Its teams include the Boston Harbor Hawks, Toronto Northmen, Honolulu Volcanoes, Anchorage Glaciers and the rest of `TEAM_DATA`.

### How the link works

**LINK screen.** When you start Career Mode, an 8-bit menu asks:

```
┌──────────────────────────────┐
│  CHOOSE YOUR PRO LEAGUE      │
│                              │
│ ▶ LINK TO FRANCHISE SLOT 1   │
│     TOR NORTHMEN · 2029 · 9-4│
│   LINK TO FRANCHISE SLOT 2   │
│     COMMISSIONER LEAGUE      │
│   LINK TO FRANCHISE SLOT 3   │
│     EMPTY                    │
│   FRESH PRO LEAGUE           │
└──────────────────────────────┘
```

**Linking a slot copies its league into the career save (a fork).** That copy brings along:
- every team name, color and roster;
- every Commissioner Mode edit;
- your created franchise team;
- the year's standings, champions and Hall of Fame.

The career never writes into the franchise save by accident.

**FRESH PRO LEAGUE** calls `newLeague()` and makes a clean 32-team league.

**The pro league lives on while you're in college.** Each college season, the forked league sims one pro season in the background using the existing franchise sim. Real things happen in it: players age, retire and get drafted, contracts run out, and coaches get fired. By the time your athlete declares, the league has moved on 3–5 years and looks like a living world.

**Scouts come from real teams.** Scouts at your college games wear the 32 teams' colors. The "Pro Interest" list in ROAD TO GLORY names actual franchise teams, and the teams that need your position most scout you hardest. That need uses the same `x18Needs()` logic Franchise Mode already uses for mock drafts.

**Draft day is the franchise draft.** The draft order comes from the linked league's standings. Your athlete joins that league's `draftClass` as a normal prospect, with the same 13 ratings, OVR and potential. CPU teams draft with the existing draft AI.

**You can send players back to Franchise Mode.** Three ways:
- **EXPORT ATHLETE:** at any point in the pro epilogue, or at retirement, you can drop your athlete into any franchise slot. They join their pro team there, or go to free agency.
- **SEND CLASS TO PROS:** after each College Mode season, your seniors and early entrants can go into a franchise slot's next draft class. Then you, as the franchise GM, can draft the players you coached in college.
- **PRO PIPELINE:** this College Mode screen reads from the linked league, so it shows exactly where your former players are now.

**Your custom teams appear too:**
- Teams from MY TEAMS show up as exhibition opponents in the Spring Game and the bowl "Pro Day".
- Your franchise team (if you linked a slot) gets a cutscene. Its GM calls your athlete's family table on draft day: "THE TORONTO NORTHMEN ARE ON THE CLOCK…"

### Shared data with Franchise Mode

| Concept | Franchise Mode today | Career Mode uses |
|---------|----------------------|------------------|
| Ratings | 13 attributes, 20–99 (`spd str agi awr cth thp tha blk tck cov prs kpw kac`) | The same 13. Menus show 4 core bars plus 2–3 position bars |
| OVR | `calcOvr(pos, a)` with `OVR_W` weights | The same formula, so a 78 in college is a 78 in the pros |
| Positions | QB RB WR TE OL DL LB CB S K P | The same, plus **ATH**, which picks a real position by year 2 |
| Personality | Team First, Competitor, Money Motivated, Diva, Steady | The same. You pick yours at creation |
| Contracts | `{yrs, sal, gtd, gpct}` | Pro epilogue contracts use the real cap and `marketValue()` |
| Awards | MVP, Rookie of the Year, Hall of Fame, Ring of Honor | The pro epilogue uses these directly |

**Why this is fun:** the pro league you already care about becomes the dream at the end of the road. A kid you recruited in College Mode can end up starting at QB for your franchise team.

---

## SECTION 0 — VISION AND TONE

- **Tone:** earnest, nostalgic and a little cheesy, like a sports movie told through pixel art. The story starts at a small-town Friday night under rusty lights and ends in 100,000-seat bowls.
- **Core fantasy:** become a legend twice, first as a player and then as the coach who builds the next generation.

**Pillars**

| Pillar | What it means in practice |
|--------|---------------------------|
| **Every game matters** | Every screen before kickoff shows a STAKES box: what this game changes, such as star rating, depth chart, bowl eligibility or job security |
| **Choices have consequences** | Promises, rivalries, reputation and broken commitments are saved and come back later |
| **Easy to learn, deep to master** | It uses the game's existing controls; the depth sits underneath in menus |
| **8-bit charm, modern depth** | NIL, the portal, dev traits and coordinators, all shown as pixel text boxes |

**Why this is fun:** one save file tells a whole football life, and each chapter makes the next one mean more.

---

## SECTION 1 — 8-BIT PRESENTATION RULES

Pixel Gridiron already renders a pixel-art field at a higher resolution. These rules cover Career Mode's **menus and cutscenes**, so the mode reads as a cartridge inside the game.

**Screen grid**
- Every career menu is laid out on a **256×240 virtual grid** made of 8×8 tiles (32×30 tiles), scaled up with nearest-neighbor.
- Content keeps a 2-tile safe border on every side.

**Cursor**
- A blinking ▶ arrow moves on a tile grid: 2 frames on, 2 off, at 4 Hz.
- Every list wraps.
- B always goes back one screen.

**Text boxes**
- Text sits in the bottom 6 tile rows, with a 1-tile white border on a black box.
- It types at 1 character per frame by default (text speed SLOW 2, NORMAL 1, FAST 0.5, INSTANT).
- Each character plays a pulse-wave blip; the pitch changes by speaker (coach low, reporter mid, mom high).
- A ▼ bobs when the box is waiting for a press.

**Palette**
- Up to **4 colors per sprite** and **13 colors per screen**, picked from a 54-color master NES-style palette.
- Each school has **2 uniform colors plus a helmet stripe color**, snapped to the master palette.
- Pro teams use their real `c1` and `c2` colors from `TEAM_DATA`, snapped the same way.

**Sprites**
- Players on menus are 16×24 and on the field 16×16.
- Jersey numbers appear only on menu cards and replays.

**Audio**
- One chiptune theme per chapter:
  - SENIOR NIGHT: a marching-band lead.
  - ROAD TO GLORY: a driving square-wave theme.
  - COLLEGE MODE: a brass-style fanfare.
  - PRO EPILOGUE: a remix of the existing title music.
- Every school has a 4-bar fight-song jingle, made from a seeded melody generator so all 72 are original.
- Crowd noise is filtered white noise that swells on 3rd down and big plays.
- Touchdowns get a big major-chord sting.

**Cutscenes**
- Cutscenes are still panels, each 1 background plus up to 4 animated sprites, with a text box.
- Panels: locker room, coach's office, kitchen table, signing day, draft stage, trophy stage and press room.

**Newspaper screen**
- Full screen, styled like a 2-color newsprint page. It has a masthead, a **headline that types in big 16×16 letters**, a pixel photo of the play and 3 lines of copy.
- The local paper is the ***Millbrook Ledger***. Your recurring reporter is **Dot Kowalski**.

**Box scores**
- A scrolling 2-column table that auto-scrolls 1 tile row every 8 frames; hold A to speed it up.

**Saves**
- "Battery backup" style: **3 career slots**, kept separate from the 3 franchise slots.
- Each slot card shows a pixel helmet in the athlete's or school's colors, the chapter and the year.
- **Password easter egg:** a 16-character code (A–Z, 0–9) on a PASSWORD screen restores a *Senior Night* start with a chosen star rating. It's a novelty, not a real save.

**Accessibility**
- Game speed from 50% to 150%.
- Colorblind palette: swaps red/green for orange/blue and adds patterns to the depth-chart arrows.
- Text speed setting, and play-call assist (highlights the best call against the shown look).
- Every menu works with keyboard, controller or mouse.

**Why this is fun:** strict limits make every screen readable at a glance and give the mode a strong look of its own.

---

## SECTION 2 — CHARACTER CREATION

**Screen flow (6 screens, cursor on the left column):**
1. NAME, JERSEY NUMBER, HANDEDNESS.
2. FACE: 6 skin tones, 10 hair styles, 4 face shapes, eye black on or off.
3. HOMETOWN.
4. POSITION.
5. ARCHETYPE.
6. BACKGROUND TRAIT, then a CONFIRM card that shows the rating bars.

**Hometown**

| Type | Examples (fictional) | Starting fanbase | Recruiting attention |
|------|---------------------|------------------|----------------------|
| Small town | Millbrook, Dry Creek, Cobalt Falls | 300 | −1 interested school, +10% hometown love |
| Suburb | Westfield Glen, Maple Hollow | 600 | Normal |
| Big city | Port Calder, New Ashby | 1,200 | +1 interested school, scouts expect more (goals +10%) |

**Positions:** QB, RB, WR, TE, OL, DL, LB, CB, S, K, P, plus **ATH**.

**ATH (athlete)**
- In high school you play both ways, for example RB and CB.
- At the end of your freshman college year your coach makes you choose a side. The other side's ratings stop growing, but they stay on your card.

**Archetypes:** each one adds +6 to two ratings and +3 to one.

| Pos | Archetypes |
|-----|-----------|
| QB | Field General (awr, tha), Scrambler (spd, agi), Strong Arm (thp, tha) |
| RB | Power Back (str, blk), Elusive Back (agi, spd), Receiving Back (cth, agi) |
| WR | Deep Threat (spd, cth), Route Runner (agi, awr), Possession (cth, str) |
| TE | Vertical (spd, cth), Blocking (blk, str), Hybrid (cth, blk) |
| OL | Pass Pro (blk, awr), Road Grader (str, blk), Agile (agi, blk) |
| DL | Speed Rusher (spd, prs), Power Rusher (str, prs), Run Stopper (str, tck) |
| LB | Run Stopper (tck, str), Coverage (cov, spd), Pass Rusher (prs, spd) |
| CB | Man Lockdown (cov, spd), Zone Ballhawk (awr, cth), Slot (agi, cov) |
| S | Enforcer (tck, str), Centerfield (cov, spd), Hybrid (tck, cov) |
| K / P | Accurate (kac, awr), Big Leg (kpw, kac) |
| ATH | Playmaker (spd, agi), Two-Way (one point to each side's main rating, chosen) |

**Ratings shown as 8-bit bars from 1 to 99**
- Always shown: **Speed, Strength, Agility, Awareness**.
- 2–3 position bars, for example QB: Throw Power, Throw Accuracy; WR: Catch, plus Route (shown as Agility, renamed on the card); OL: Block.
- The engine stores all 13 attributes, the same object Franchise Mode uses, so the athlete can drop straight into the pro league.

**Background trait (pick one)**

| Trait | Effect |
|-------|--------|
| Coach's Kid | +6 Awareness, coach trust starts +10 |
| Farm Strong | +6 Strength, −10% injury chance |
| Track Star | +5 Speed, 40-yard dash mini-game is easier |
| Film Rat | +20% skill points from Film Study |
| Hometown Hero | Fanbase ×2, NIL offers start 1 tier higher |

**Starting OVR:** base ratings come from `makePlayer(pos, 58)`. Then the archetype and trait are added, and OVR is clamped to **60–72**. The CONFIRM card shows "OVR 66 · POT ???". Potential stays hidden until the first college season.

**Why this is fun:** a few readable choices produce real differences in how you play, without a 40-slider screen.

---

## SECTION 3 — CHAPTER 1: SENIOR NIGHT

**Setting**
- **Millbrook Miners** vs. the **Dry Creek Rattlers** (or your hometown school, renamed to match).
- Friday night, district title on the line, and the final playoff spot.

### Pre-game (3 panels, about 60 seconds, skippable)
1. **Locker room.** Coach **Hank Purdy** stands in front of a chalkboard: "Forty-eight minutes, boys. Then it's the rest of your lives."
2. **Stands.** Your mom holds a sign, your little sibling waves a foam finger, and 3 to 6 **scouts** sit in the bleachers as clipboard sprites in their school colors.
3. **Radio booth.** "WMLB 1340" announcer **Earl Gaines**: "Number 7… a lotta folks came a long way to see this kid."

**Recruiting status going in**
- A star rating from 1 to 5, set by OVR at creation: 60–63 is 2★, 64–67 is 3★, 68–70 is 4★, 71–72 is 4★ with a 5★ "watch list" flag.
- 3 to 6 interested schools, based on hometown and stars.
- This game can move you **up or down 1.5 stars**.

### Gameplay
- It's a full game with 4-minute quarters, on the existing engine (`startMatch`).
- **Camera option:** PLAYER-LOCKED (you control only your athlete, the rest is AI) or TEAM (the normal game).
- **Opponent strength:** Dry Creek OVR = your team OVR + 2, so it's tough but winnable.

**Tutorial woven into the story**

| When | Text box | Teaches |
|------|----------|---------|
| Drive 1 | "Coach Purdy: Let's start simple. Pick a play, hike it." | Play call, snap, movement, passing or tackling |
| Q2 | "You feel it. Hold SPACE to burst." | Your first ability (archetype Bronze) |
| Halftime | Adjustments screen | Halftime speech plus 1 adjustment |
| Q4 | Clutch moment | Pressure and the hot-streak meter |

**SCOUT GOALS**
- Each goal pops up in a text box with a scout portrait.
- Up to 3 are active at once, picked from a position pool.
- Each one completed adds **+15 interest** with that scout's school and **+5 Senior Night grade points**.

| Position | Example goals |
|----------|---------------|
| QB | Throw for 250 yds · No INTs in the 2nd half · 3 TD passes |
| RB | 120 rush yds · Break 3 tackles on one run · 20+ yd run |
| WR/TE | 100 rec yds · Catch a contested ball · 2 TDs |
| OL | Allow 0 sacks (PFF-style block grade B+) |
| DL/LB | 2 sacks · 10 tackles · 4th-quarter stop |
| CB/S | Hold your man under 50 rec yds · Interception · Break up 3 passes |
| K/P | 45+ yd FG · Punts inside the 10 |

**Clutch moment**
- The game always guarantees one scripted high-pressure moment in the 4th quarter. The type depends on the score:

| Score with 3:00 left | Scenario |
|----------------------|----------|
| Behind by 1–8 | Game-winning drive: ball at your 25, 2:00 left, 1 timeout |
| Tied or ahead by 1–3 | Goal-line stand: they're at your 4, 1:10 left |
| Ahead by 4+ | They score and recover an onside kick; you defend the last drive |
| Behind by 9+ | The game "tightens": they fumble, you're down 7 with the ball at midfield, 1:30 left |
| K/P | Last-second FG of 38–46 yds, chosen to match your kick power |

- The AI is tuned so the clutch moment succeeds **about 55%** of the time with average play.

**Halftime speech**

| Speech | Effect (2nd half) |
|--------|-------------------|
| FIRE UP | +4 Strength and Speed for the team in Q3, −2 Awareness |
| STAY CALM | +4 Awareness, fumbles and drops −25% |
| LEAD BY EXAMPLE | +3 to your athlete's ratings, +2 to teammates at your position group |

### Outcomes

**Win:** district title panel (a trophy lift, confetti), then the *Ledger* headline "MINERS STRIKE GOLD! #7 LEADS COMEBACK" and **+0.5★**.

**Loss:** quiet locker room panel, where Coach Purdy sits next to you. The headline: "EVEN IN DEFEAT, #7 SHOWED HE BELONGS." **+0★**, but goals still count.

**Senior Night grade (A+ to F)**
```
score = 40 × (your stat line ÷ position par)   // capped at 1.25
      + 5 per scout goal (max 30)
      + 15 if win
      + 10 if clutch moment succeeded
      − 5 per turnover / missed assignment

A+ 95+ (+1★) · A 85 (+0.5★) · B 70 (+0) · C 55 (−0.5★) · D 40 (−1★) · F <40 (−1.5★)
```

The final star rating sets the offer list: 5★ gets 6 offers including two 5★ programs, and 1★ gets 2 offers plus the walk-on option.

**Why this is fun:** a tutorial that feels like the climax of a movie, where your first game decides your future.

---

## SECTION 4 — RECRUITMENT AND COMMITMENT

**RECRUITING HUB: a pixel corkboard**
```
┌────────────────────────────────┐
│ ✪ YOUR STOCK: ★★★★☆  GRADE B+ │
│  ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐│
│  │SVU│ │CRT│ │LKS│ │RVN│ │TMB││   ← pennants
│  └───┘ └───┘ └───┘ └───┘ └───┘│
│ ▶ SILVER VALLEY  ★★★★☆         │
│   DEPTH: #2 QB (STARTER SR)    │
│   CONF: MOUNTAIN PACIFIC       │
│   HOME: 340 MI · CAMPUS B+     │
│   ACADEMIC A- · COACH STABLE   │
│   NIL $$$ · PRO PIPELINE A     │
│ [VISIT] [COMPARE] [COMMIT]     │
└────────────────────────────────┘
```

**Each school shows:**
- Prestige (1–5★) and conference.
- Where you'd be on the depth chart ("#1", "#2 behind a SR", "#4").
- Distance from home, plus Campus, Academic and Coach Stability grades.
- NIL potential ($ to $$$$).
- Pro pipeline grade. This counts players from the school on rosters in the **linked franchise league**.

**Official visits (up to 3)**
- Each visit is a 4-panel cutscene: stadium, facilities, dinner with the coach, and a dorm hangout.
- You make one dialogue choice per visit:
  - "Will I play right away?"
  - "What's the NIL plan?"
  - "Why did your last QB transfer?"
- The answer reveals the school's honesty score:
  - **Honest (70%):** the answer is accurate.
  - **Salesman (30%):** the answer is optimistic. You can spot it with a Film Rat or Coach's Kid perception check (a green "?" icon).

**Promises**
- A school can make up to 2: **Start as a freshman**, **Featured in the offense** (15+ touches or targets per game, or 60% snaps on defense), or **NIL deal** ($X in year 1).
- The career tracks them, and a promise counts as **broken** if it's missed by Week 6 of year 1.
- A broken promise:
  - unlocks the transfer portal mid-year;
  - gives −15 morale;
  - gives the school −10 recruiting trust for 2 seasons. That penalty carries into College Mode if you ever coach against them.

**Signing day**
- The kitchen table at the Millbrook gym, with three pixel hats for your top 3 finalists.
- The cursor picks a hat, and the sprite puts it on with a 6-frame animation.
- The crowd cheers, and a rival town booes if you pick their school.

**Walk-on option**
- At 2★ or lower: **WALK ON** at a 4–5★ program (bottom of the depth chart, no NIL, +20% skill points from practice because "nothing to lose"), or **START NOW** at a 1–2★ program.

**Why this is fun:** a big, personal choice with real trade-offs, where the hat ceremony pays it off.

---

## SECTION 5 — ROAD TO GLORY (COLLEGE PLAYER CAREER)

### 5.1 Weekly loop
- **Energy:** 10 per week, or 12 with an equipment upgrade.

| Activity | Cost | Effect |
|----------|------|--------|
| Training (pick a rating) | 2 | +1 skill point toward that rating, plus a mini-game bonus of 0–2 |
| Film study | 2 | +1 Awareness progress, unlocks 1 pre-snap read icon (for example, it shows blitzers next game) |
| Academics | 1 | +8 GPA progress. Below a 2.0 GPA at midterm (Week 7) means a 1-game suspension |
| Social and brand | 1 | +3% fanbase, +NIL value |
| Rest | 1 | −5% injury chance this week, +10 stamina |

- **Trade-off:** 10 energy covers only about 4 activities, so you can't keep academics, training and brand all maxed.

**Practice mini-games**
- These are quick 8-bit drills of about 30 seconds each, scored 0–100.
- Skill points: 0 for under 40, 1 for 40–69, 2 for 70–89, 3 for 90+.

| Drill | Pos | How it plays |
|-------|-----|--------------|
| Target Toss | QB | Hit moving tires in 30 s with the existing throw meter |
| Cone Weave | RB | Steer through cones; touching a cone costs time |
| Mirror Drill | CB/S | Match a WR's moves; scored by how far you drift |
| Push Sled | OL/DL | Rhythm presses on the beat |
| Hands Machine | WR/TE | JUGS balls at random speeds |
| Bulls-eye | K/P | Wind changes each kick |

### 5.2 Depth chart battles
- **Coach trust (0–100)**, starting at 40, or 60 if promised the start.

| Event | Trust |
|-------|-------|
| Practice score 70+ | +2 |
| Game grade B or better | +4 |
| Ran the called play / assignment | +1 per drive |
| Turnover | −6 |
| Missed assignment | −3 |
| Freelancing (left the called route, broke from the gap) | −4 |

- **You start when** `your OVR + trust/10 ≥ starter OVR + starter trust/10 + 2`. The check runs every Monday.
- At fall camp the check is free, with no +2 margin needed.

### 5.3 Games
- **Player-locked:** you play only your snaps. When your unit is off the field, choose **SIM TO MY NEXT SNAP**, which runs the drive on a pixel scoreboard ticker.
- **Play grades:** a letter from A to F pops over your sprite for 30 frames after each play. It's based on assignment, result and difficulty.
- **Big moments:** a 3rd-and-long, red zone or rivalry game triggers a text box ("THE CROWD IS ON ITS FEET") and a crowd swell.

### 5.4 Progression and abilities

**Skill points**
- Points come from games (1 per B grade, 2 per A), practice, goals and milestones.
- Each point adds **+1 to a rating** until that rating hits 80. From 80 to 89 it costs 2 points, and from 90 to 99 it costs 3.
- Your **OVR is still `calcOvr`**, so pumping a rating that doesn't count for your position won't raise it.

**Ability tree:** 3 tiers per archetype plus a capstone.

| Pos | Bronze (5 SP) | Silver (10 SP) | Gold (18 SP) | SUPERSTAR (30 SP, OVR 85+) |
|-----|---------------|----------------|--------------|----------------------------|
| QB | Pocket Radar (blitzers flash 0.4 s earlier) | Dime Dropper (deep throw accuracy +12%) | Ice Veins (no pressure penalty in Q4) | **Field Marshal** (see all routes' leverage pre-snap) |
| RB | Juke Box (+4 juke invulnerability frames) | Bulldozer (arm tackles break 35% of the time) | Second Wind (+5 speed after 20 yds) | **Freight Train** (stiff arms knock defenders down) |
| WR | Sure Hands (drops −40%) | Route Artist (+1.5 yd separation on cuts) | **Skywalker** (wins 60% of jump balls) | **Mismatch** (always draws the weakest defender) |
| TE | Safety Valve | Seam Runner | Big Body | **Unguardable** |
| OL | Anchor | Pull Master | Brick Wall | **Blindside Bodyguard** |
| DL | Get Off (faster first step) | Edge Threat | Run Stuffer | **Quarterback Hunter** |
| LB | Diagnose | Run Stuffer | Sideline to Sideline | **Field General D** |
| CB/S | Ball Hawk | Lockdown | Pick Six | **No-Fly Zone** |
| K/P | Steady Plant | Wind Reader | Big Leg | **Automatic** |

**ZONE ability**
- Unlocks at OVR 85.
- Turns on after **3 positive-grade plays in a row**.
- Turns off after an F grade or a turnover.
- While it's on:
  - the sprite gets a flashing 1-pixel outline in your school's stripe color;
  - the music switches to the "ZONE" variation (+1 octave lead);
  - your Gold ability gets twice as strong.

### 5.5 NIL and brand
```
NIL value ($/season) = 2,000 × stars
                     + 150 × fanbase/100
                     + 4,000 × (awards this season)
                     + 500 × (social activity weeks)
                     × prestige multiplier (1★ 0.6 … 5★ 1.6)
```

**Mailbox deals**
- Deals arrive as pixel letters, up to 3 active at once.

| Sponsor | Requirement | Reward |
|---------|-------------|--------|
| Tony's Pizza Barn | Score a TD at home | $1,500 + "Pizza Barn" sticker cosmetic |
| Ridgeway Motors | 3 social weeks this month | $4,000 |
| Bolt Sneakers | 100+ yds in a rivalry game | Gold cleats (+1 Speed cosmetic boost) |
| Pixel Palace Games | Win Player of the Week | $2,500 + fanbase +5% |

**What cash buys**

| Item | Price | Effect |
|------|-------|--------|
| Home gym | $8,000 | +2 energy per week |
| Nutrition plan | $5,000 | +25% stamina recovery |
| Private QB/WR/etc. coach | $6,000 | +3 to one rating, once per season |
| Massage therapist | $4,000 | −15% injury length |

### 5.6 Awards and milestones
- **Weekly:** Conference Player of the Week.
- **Season:** All-Conference, All-American (1st and 2nd team), Conference Player of the Year.
- **National:** **The Golden Helmet** (best player). There are also position awards: **The Iron Arm** (QB), **The Breakaway** (RB), **The Clamp** (DB) and **The Anvil** (lineman).
- **Golden Helmet ceremony:** three finalists in pixel suits on a stage with spotlights. The winner's name types out letter by letter.
- **Milestone banners:** 1,000-yard season, 10-sack season, school record broken. Each one shows a full-width banner sprite and plays a jingle.

### 5.7 Transfer portal
- **It opens when:**
  - a promise is broken;
  - you lose your starting job for 3 or more games;
  - your head coach is fired;
  - the season ends (you can choose to enter).
- **The portal screen:**
  - 3 to 8 interested schools, each with your projected role and an NIL offer;
  - your fit grade with each school's scheme.
- **The cost of transferring:**
  - Awareness −4 for 4 weeks while you learn a new playbook;
  - coach trust resets to 40;
  - team chemistry starts at 50.
- **Limit:** 1 transfer, or 2 if one was forced by a coaching change.

### 5.8 Declaring for the draft
- **When:** after your junior year or later (or after your redshirt sophomore year), choose DECLARE or RETURN.

**Draft stock meter**
- The meter shows a projected round from 1 to 7, or UDFA.
- It uses the linked league's real need and value math:
```
stock = OVR × 1.0 + (POT − OVR) × 0.35
      + 3 × All-American + 6 × Golden Helmet
      + combine score/10
      − 4 × games missed to injury this year
      − 2 × age over 22
```
- Projected round is set from where you fall among that year's linked-league draft class, using the existing `draftValue()`.

**Combine:** 4 mini-games.

| Event | How it plays | Result |
|-------|--------------|--------|
| 40-yard dash | Alternate A and B **on the beat** (rhythm mashing) | 4.28–5.40 s, based on Speed and rhythm accuracy |
| Bench press | Hold the bar in a moving green zone | Reps 8–40 |
| Vertical | Time a single press at the peak of a bouncing meter | 26"–44" |
| Position drill | Reuses the practice mini-game | Score 0–100 |

**Draft day**
- **Setting:** a pixel stage with the league commissioner sprite at a podium under the Pixel Gridiron league logo.
- **Your family's table** (mom, sibling, Coach Purdy) is shown in a split panel.
- **The draft itself** is the **real linked-league draft**:
  - the actual 32 teams, in the order from that league's standings;
  - picks scroll by, with their team colors;
  - when a team that needs your position is on the clock, the phone sprite on your table shakes.
- **When you're picked:**
  - the commissioner reads it out: "WITH THE 14TH PICK… THE LAS VEGAS JACKPOTS SELECT…";
  - the round, pick and team logo appear one at a time;
  - the screen cuts to a hat panel in that team's colors.
- **If you go undrafted,** the UDFA screen shows 3 real teams offering camp invites.

**Why this is fun:** a weekly loop with real trade-offs, a visible path to the starting job, and a draft into the league you already know.

---

## SECTION 6 — PRO EPILOGUE (IN THE FRANCHISE LEAGUE)

**The league:** the linked franchise league, or a fresh one. It has 32 teams in the Liberty and Frontier conferences, a 53-man roster, a salary cap, and the existing season, playoff and Championship Bowl structure. **No new teams are invented.**

**Rookie contract**
- Uses the league's real rookie scale, the same contract `signDraftPick` would write for that pick slot.
- Your athlete is a normal `p` object on a real roster.

**Weekly loop:** the same as college, plus two new systems:
- **Team chemistry (0–100):** goes up with wins, Team First personality and time on the team. At 70+, each starter gets +2 Awareness.
- **Veteran mentor:** a real veteran on your roster at your position group, from the existing extras18 mentor system. Your athlete gains +1 skill point every 2 weeks while paired, and the mentor gains morale.

**Pro abilities**
- Your Superstar ability carries over.
- **X-FACTOR** unlocks at OVR 90 and turns on after 4 good plays in a row. It's stronger than Zone (for example, *Field Marshal X*: every read is revealed and pressure can't affect accuracy), but it turns off after any C grade.

**Contracts and free agency**
- The 3-option offer screen uses the real `marketValue()` and `evalOffer()`:

```
┌───────────────────────────────┐
│ CONTRACT TALKS · LV JACKPOTS  │
│ ▶ TEAM FRIENDLY  $18.2M × 5   │
│     +10 chemistry, +fan love  │
│   FAIR           $24.0M × 4   │
│   MAX MONEY      $31.5M × 3   │
│     −5 chemistry, cap strain  │
└───────────────────────────────┘
```

- In free agency, the bidders are the real CPU teams, ranked with the existing `faChances()` odds.

**Legacy score**
```
legacy = career AV-style points
       + 50 × Championship Bowl rings
       + 30 × MVP + 15 × All-Pro
       + 10 × records held + 5 × Pro Bowl-style "Pixel Bowl" picks
```

**Hall of Fame and retirement**
- At legacy 400+ and 5 or more years retired, your athlete goes into the linked league's **existing Hall of Fame**, with an induction cutscene: a gold jacket and a bust sprite.
- Your pro team can add you to its **Ring of Honor** using the existing extras12 system.

**Retirement**
- Retiring opens COLLEGE MODE right away, with your former athlete as the coach (Section 7.1).
- Your legacy score becomes a recruiting bonus.
- Your athlete is written back into the linked league's retired list.
- If you choose **EXPORT ATHLETE**, your athlete can return to Franchise Mode at any time before retiring.

**Why this is fun:** your athlete becomes a real part of the league you play in Franchise Mode, with a Hall of Fame plaque next to the players you've been drafting for years.

---

## SECTION 7 — COLLEGE MODE (BUILD A POWERHOUSE)

### The college world (all original)

**72 schools in 6 conferences of 12, plus 2 independents.**

| Conference | Prestige | Example schools |
|------------|----------|-----------------|
| **Big Prairie** | ★★★★★ | Plainsfield State Stampede, Kearney Tech Engineers, Red Mesa Coyotes |
| **Atlantic Shore** | ★★★★★ | Bayport Mariners, Calder University Lions, Saltmarsh A&M Herons |
| **Mountain Pacific** | ★★★★ | Silver Valley Prospectors, Timberline Lumberjacks, Cascade State Ravens |
| **Gulf Coast** | ★★★★ | Bayou Tech Gators, Palmetto State Pelicans, Delta Christian Crusaders |
| **Heartland** | ★★★ | Lakeshore Muskies, Rivermont Ramblers, Ozark State Hillcats |
| **Rust Belt** | ★★ | Ironton State Smelters, Canal City Lockkeepers, Millrace College Owls |
| Independents | ★★★–★★★★ | St. Ambrose Friars, Northgate Military Cadets |

**Rivalry trophies:**
- **The Rusty Lantern** (Ironton State vs. Canal City)
- **The Old Iron Skillet** (Ozark State vs. Rivermont)
- **The Copper Kettle** (Silver Valley vs. Timberline)
- **The Governor's Boot**
- **The Lighthouse Bell**

**Bowls (14):**

| Tier | Bowls |
|------|-------|
| Playoff hosts | **Sun Harbor Bowl**, **Evergreen Bowl**, **Crown Jewel Bowl**, **Lone Star Classic** |
| Big bowls | **Golden Gate Citrus Bowl**, **Bluegrass Bowl**, **Desert Mirage Bowl** |
| Mid bowls | **Riverboat Bowl**, **Maple Leaf Bowl**, **Frostbite Bowl**, **Cactus Bowl** |
| Fun bowls | **Pizza Barn Bowl**, **Lumberyard Bowl**, **Corn Palace Bowl** |

**Title game:** the national championship is the **Grand Gridiron Classic**. The winner lifts the **Liberty Cup**. That trophy is named for the old league founders, and its winner gets a cameo in the Liberty Conference's pro intro.

### 7.1 Starting College Mode

**Entry points**
1. **From the story:** your retired pro athlete becomes the coach.
   - At your **alma mater:** "Hometown Legend", which gives +1 prestige for recruiting in year 1 and +20 job security.
   - **Elsewhere:** "Famous Name", which gives +10% interest with every recruit, plus a bonus equal to legacy/100.
2. **From the main menu:** create a coach.

**Coach backgrounds**

| Background | Starting perk |
|------------|---------------|
| Former Player | +10% player morale, +1 Motivator tree point |
| Offensive Guru | Free Tactician point, offensive scheme fit +10% |
| Defensive Mastermind | Free Tactician point, defensive scheme fit +10% |
| Recruiter | +15% weekly recruiting points |
| Program Builder | Facility upgrades cost −15% |

**Job offers**
- New coaches (prestige 1–2) get 3 offers from 1–2★ programs.
- Story coaches with legacy over 400 can get 4★ offers.

**REBUILD CHALLENGE**
- Pick the lowest-rated program.
- Rewards: 2× coach XP, plus a special banner "FROM WORST TO FIRST" if you win the conference within 6 seasons.

### 7.2 Program structure

| Field | Range | Notes |
|-------|-------|-------|
| Prestige | 1–6★ | 6★ is "Blue Blood", reachable only through sustained titles |
| Facilities | Stadium, Weight Room, Practice Field, Film Room, Dorms; each Lv 1–5 | Each level costs `$1.5M × level²` and takes 1 offseason |
| Fanbase | 5,000–110,000 | Stadium capacity caps attendance |
| Fan mood | 0–100 | Home-field bonus and booster money |
| Booster wallet | $ | Pays for facilities and feeds the NIL collective |
| Academic rep | C–A+ | Affects eligibility and the Academic pitch grade |
| Rivals | 1–3 | Each with a trophy |
| Conference | id | Its prestige affects the playoff selection weight |
| AD goals | 2–3 per season | e.g. "Win 6", "Beat Ironton State", "Reach a bowl" |
| Job security | 0–100 | Fired below 15 at season's end |

### 7.3 Coaching staff
- **Coordinators:** OC, DC and STC. Each has:
  - a scheme;
  - a region bonus (+10% recruiting in one region);
  - a 6-node skill tree;
  - a "poach risk" that goes up with team wins.
- **Poaching:** after a 9+ win season, each coordinator has a `20% + 3% × (wins−9)` chance of leaving.
- **Replacing a coordinator:** promote from within (an analyst at 70% skill) or hire from a pool of 8.

**Head coach skill tree**
- You get 5 branches, with 1 point per coach level.
- **Coach XP:** 100 per win, 300 per bowl win, 500 per conference title, 1,000 per national title, plus 50 per recruit signed above 3★.

| Branch | Sample nodes |
|--------|--------------|
| Recruiting | +10% weekly points · Gem Finder (scouting reveals the dev trait) · Pipeline Builder (pipelines grow 2×) |
| Program Builder | Facilities −10% cost · Booster Whisperer (+15% booster money) |
| Motivator | Halftime speech ×1.5 · Players' Coach (portal risk −20%) |
| Tactician | +3 plays per formation · Halftime adjustments 2→3 |
| Developer | +15% progression · Redshirt year gives +2 extra OVR |

### 7.4 Schemes and playbooks
- **Offense:** Spread, Air Raid, Option, Pro Style, Power Run, Run and Shoot. These map onto the game's existing `OFF_PLAYBOOKS` plus new college packages.
- **Defense:** 4-3, 3-4, 4-2-5, 3-3-5, Multiple. These map onto `DEF_PLAYBOOKS`.

**Scheme fit (A–F)**
- Fit is set by the ratings that matter most for the scheme, for example Air Raid WRs need agi and cth.
- A-fit players progress **+20%** faster, and F-fit players **−15%**.

**Play call**
- The play-call screen is the existing one, limited to **6–9 plays per formation** on a 3×3 grid of pixel diagrams.

### 7.5 Recruiting

**National map**
- The pixel map has 8 regions: Northeast, Mid-Atlantic, Southeast, Gulf, Midwest, Plains, Mountain and Pacific.
- Each region glows from dim to bright based on how much talent it has this year.

**The board:** up to 30 targets at a time.

**Weekly points:** 50 base, plus Recruiting tree bonuses, plus 10 for a winning streak.

| Action | Cost | Effect |
|--------|------|--------|
| Scout (Lv 1/2/3) | 5 / 10 / 20 | Lv1 shows true ratings ±5 · Lv2 ±2 · Lv3 shows the dev trait and gem or bust |
| Call / message | 3 | +4 interest |
| Home visit (HC only, max 3/week) | 15 | +18 interest, reveals all 3 dealbreakers |
| Campus visit (game day) | 10 | +12 interest; ×1.5 after a home win, ×2 for a rivalry win |
| Hard sell | ×1.5 points on any action | Big gain, −10 interest if the recruit's dealbreaker is graded C or worse |
| Soft sell | ×0.8 points | Safe, slow |

**Dealbreakers**
- Each recruit has 3, drawn from 10: Playing Time, Proximity, Prestige, Coach Stability, Contender, Pro Potential, Academics, Campus Life, NIL, Brand Exposure.
- **Pitch grades** run from A+ to F for each one.

**Interest formula**
```
Δinterest = base(action)
          × (1 + Σ pitchBonus(dealbreaker))   // A+ +0.30, A +0.20, B +0.10, C 0, D −0.15, F −0.30
          × pipelineMult (1.0 / 1.15 / 1.3)
          × (prestigeYou ÷ prestigeTopRival)^0.5
```

- **Commit:** a recruit commits at **interest ≥ 100** with a lead of **15+ over the next school**.
- **Pipelines:** sign 2+ recruits from a region in a season to raise its pipeline a level (max 3). A region's pipeline drops one level after 2 seasons with no signees.
- **Hidden potential:** star rating is about potential ±1. Scouting reveals **gems** (pot +8 or more) and **busts** (pot −8 or more).

**Signing periods**
- **Early Signing Day** (Week 14) and **National Signing Day** (offseason).
- Each is a cutscene of fax machines spitting paper, with letterheads sliding in.

**Rankings and flips**
- The national class rankings update every week.
- **Commit flips:** each week, rival schools have a `5% × (rival prestige − yours)` chance to target a commit.
  - The commit's interest in you drops 10–25 a week until you defend it, which costs 8 points per week.

### 7.6 NIL collective and boosters
```
collective/season = $250K × prestige² + $5 × fanbase + $400K × (conf title) + $1M × (playoff)
```

- **Allocate** money to recruits (as a pitch boost: +1 NIL grade per $100K) and to current players (to retain them).
- **Rule:** spending more than 40% of the collective on one player gives −8 morale to every other starter.
- **Booster events:** 2–4 a season. Examples:
  - "Boosters want a new scoreboard." Pay $1.2M for +5 fan mood, or decline for −5 security.
  - "Booster scandal rumor." Investigate for −$500K but no risk, or ignore for a 25% chance of a −1 prestige hit.

### 7.7 Transfer portal (coach side)

**Who enters**
```
risk = 10% base + 25% if snaps < 20% + 15% if NIL below value + 20% if coach changed + 10% if losing season
       − 10% if Team First − 5% × chemistry/20
```

- **Retention screen:** each at-risk player shows a % bar. Promising playing time cuts the risk by half and becomes a tracked promise. Paying NIL cuts it by $1 for $1.
- **Portal recruiting:** a 3-week cycle. Portal players commit at interest 70.

### 7.8 Player development
- **Practice focus:** set the team focus (Offense, Defense, Fundamentals, Conditioning) plus 5 focus players, who get +50% XP.
- **Redshirts:** a player can play in up to 4 games and keep the redshirt. A redshirt year gives +1 OVR, or +3 with the Developer tree.

**Dev traits:** hidden until 8 games played or a level-3 scout.

| Trait | Yearly OVR gain (age ≤ 22) |
|-------|---------------------------|
| Normal | +2 to +4 |
| Impact | +3 to +6 |
| Star | +5 to +8 |
| Elite | +7 to +11 |

- **Offseason progression screen:** green ▲ and red ▼ pixel arrows next to each player, sorted by change.
- **Morale and chemistry:** these use the same morale system as the franchise (`mor` 0–100), with chemistry as a team meter.
- **Academic eligibility:** each player has a `max(0, 6% − 1.5% × academicSupportLevel)` chance of being ruled ineligible for the season.

### 7.9 Season structure
- **Preseason:** depth chart, 3 captains (+5 chemistry), and season goals from the AD.
- **Regular season:** 12 games, with 9 conference games. Rivalry week gets:
  - the rivalry trophy sprite on the sideline;
  - a different crowd loop;
  - a "THE RUSTY LANTERN" title card.
- **Conference championships:** the top 2 in each conference.
- **Postseason:**
  - **12-team playoff:** 6 conference champions plus 6 at-large teams. The top 4 get byes.
  - Other bowl-eligible teams (6+ wins) fill the remaining bowls by ranking.
- **Grand Gridiron Classic:**
  - confetti sprites in school colors;
  - the Liberty Cup lift, 8 frames;
  - the *Ledger* front page in full color, the only full-color newspaper in the game.

### 7.10 Gameplay options for coaches
- **PLAY EVERY SNAP**, **KEY MOMENTS** (red zone, the 4th quarter if within 14, and overtime), or **SIM** with a live ticker.
- **Coach Mode:** call the plays and watch them run. This reuses the existing v0.68 coach mode.
- **Momentum meter (−5 to +5):** big plays add ±1 or ±2.
  - Home crowd: `+1 × (stadium Lv ÷ 2) × fan mood/100`.
  - Each point of momentum is worth **±1.5 team OVR**.
- **Halftime:** pick 1–2 adjustments (Double WR1, More Blitzes, Run Heavy, Protect the QB, Prevent). Each one swaps the CPU tendency weights for the 2nd half.

### 7.11 Offseason phases (in order)
1. **Awards and season review:** *Ledger* recap and awards stage.
2. **Coaching carousel:** coordinators get poached, and other schools may offer you jobs.
3. **Players leaving:** graduates and early draft entries. **SEND CLASS TO PROS** goes here (see the Franchise connection).
4. **Transfer portal**
5. **Retention and NIL allocation**
6. **Facilities and booster spending**
7. **Training results and progression**
8. **Spring game** (optional exhibition; MY TEAMS can be the opponent for fun)
9. **Recruiting continues** (the board carries over year-round)

### 7.12 Building a powerhouse

**Dynasty milestones:** each one adds a banner to the **Program Legacy Wall** (a pixel hallway).
- first winning season, first bowl win, first conference title, first playoff, first national title;
- back-to-back titles and a three-peat.

**Retired jerseys** are pixel frames on the wall.

**Pro Pipeline screen**
- It reads the **linked franchise league** live: every former player on a pro roster, their team, OVR and awards.
- Each former player who is drafted adds **+1 to the Pro Potential pitch grade score**. 10 drafted players means an A.

**Coach legacy**
- A statue at legacy 1,000.
- At 1,500, the field is renamed "*[Coach Name] Field at [Stadium]*", and the field graphic changes.

**Dynamic world**
- Every season, CPU programs' prestige drifts ±1★ with results. Coaches are fired below 4 wins two years in a row.
- **Every 5 seasons**, up to 2 schools switch conferences in a realignment news event.

### 7.13 Difficulty and balance

| Difficulty | Gameplay (maps to existing DIFFS) | Management |
|------------|-----------------------------------|------------|
| Rookie | Rookie | +25% recruiting points, no firing in year 1–3 |
| Varsity | Pro | Normal |
| All-American | All-Pro | −15% points, rivals flip commits 2× as often |
| **Legend** | Hall of Fame | −25% points, fired after 2 missed seasons |

**Balance targets**
- A 1★ program reaches contender status (8+ wins, ranked) in **4–6 seasons**, and powerhouse status (5★, playoff regular) in **8–10**.

**Anti-snowball**
- Facilities decay one level every 4 seasons unless maintained, at 30% of the upgrade cost.
- Coordinators get poached.
- At 5★ and up, the NIL collective grows more slowly (the prestige² formula is capped at 5).
- Elite recruits have a 15% "wants to be the guy" penalty at schools with 3+ players at their position rated 85+.

**Why this is fun:** College Mode is about long-term planning. Every season you have something to build, something to defend and a rival to beat, and the pros show off your work.

---

## SECTION 8 — STORY AND PERSONALITY

**Recurring cast**

| Character | Role |
|-----------|------|
| **Coach Hank Purdy** | Your HS coach and mentor. He calls on signing day, draft day and your first day as head coach |
| **Rhett Calloway** | The Dry Creek QB from Senior Night. He plays for a rival college, gets drafted, and later coaches your College Mode rival |
| **Dot Kowalski** | Sports reporter for the *Millbrook Ledger*. She writes every headline, then joins a national outlet when you go pro |
| **Mom, and your sibling Jamie** | Always at the family table on draft day. Jamie can become a 4★ recruit in College Mode year 3 |

**Story beats** (one cutscene each): commitment, first college start, first big loss, draft day, first pro TD, retirement, first day as head coach, first rivalry win, first title.

**Random events** (with choices)
- **"Star WR missed curfew."** Suspend him for 1 game (+5 chemistry), or keep it quiet (+0, but a 20% chance it leaks for −10 security).
- **"Top recruit's mom wants a sit-down."** It costs a home visit; if you go, that recruit's interest gains are doubled for 2 weeks.
- **"Booster scandal rumor."** See 7.6.
- **Weather games:** snow (blue-white tiles, fumbles +20%) and rain (puddle sprites, passing accuracy −8%).

**Why this is fun:** familiar faces make the long timeline feel like one connected story.

---

## SECTION 9 — MENUS AND SCREEN FLOW

**Rule:** every screen is at most **3 presses from the hub**.

**CAREER HUB**
```
┌────────────────────────────────┐
│ SVU PROSPECTORS  6-2  #14      │
│ WK 9 · VS IRONTON ST (HOME)    │
│ STAKES: WIN → BOWL ELIGIBLE    │
├────────────────────────────────┤
│ ▶ PLAY GAME     RECRUITING     │
│   DEPTH CHART   STAFF / SKILLS │
│   FACILITIES    TROPHY CASE    │
│   NEWSPAPER     SAVE           │
├────────────────────────────────┤
│ ENERGY ■■■■■■□□□□  (player)   │
│ «NEWS: CALLOWAY'S RAVENS UPSET…»│ ← news ticker scrolls
└────────────────────────────────┘
```

| Screen | Layout | Cursor |
|--------|--------|--------|
| **Recruiting board** | 30-row list on the left (name, pos, ★, interest bar), action menu on the right | ▲▼ rows · A opens actions · SELECT toggles to the map |
| **Recruiting map** | Map with 8 glowing regions; pipeline dots | ◀▶ regions · A filters the board |
| **Depth chart** | Position tabs on top, a 4-deep list | ◀▶ position · A picks, A again swaps |
| **Coach skill tree** | 5 vertical branches as tile columns | Move freely, A buys |
| **Facilities** | 5 building sprites with Lv pips and cost | ◀▶ building, A upgrades |
| **Trophy case** | 4×3 shelf grid of trophy sprites | A shows that season's story text |
| **Newspaper** | Full screen; ◀▶ flips weeks | B back |
| **Playoff bracket** | 12-team pixel bracket; your path blinks | A on a game shows its box score |
| **Save / load** | 3 battery slots with helmet icons | A saves or loads, SELECT deletes |

**Why this is fun:** fast menus keep you in the season, not lost in screens.

---

## SECTION 10 — DATA AND SYSTEMS

### Core data structures

These **extend Franchise Mode's player object** so players can move between modes without conversion.

```js
// Player (same base as franchise: id, fn, ln, pos, age, num, a{13}, ovr, pot, pers, mor, inj, contract)
Player = {
  ...franchisePlayer,
  arch: 'Field General', ath2: null,          // archetype, ATH second position
  cls: 'SO', rs: false, rsGames: 0,           // class year, redshirt
  dev: 'Star', devKnown: false,
  sp: 12, abil: ['pocketRadar', 'dimeDropper'], zone: 0,
  trust: 62, gpa: 3.1, nil: 18000, fans: 4200,
  promises: [{ k: 'start', by: 6, kept: null }],
  career: { seasons: [], awards: [], milestones: [] },
}
Recruit = { ...Player, stars: 4, region: 'Gulf', hs: 'Palmetto Prep',
  deal: ['NIL', 'Proximity', 'Contender'], interest: { [schoolId]: 0-140 },
  scoutLv: 0, commit: null, flipRisk: 0 }
Coach = { id, fn, ln, bg: 'Recruiter', lvl, xp, tree: { rec: 3, build: 1, mot: 0, tac: 2, dev: 1 },
  legacy, record: { w, l, t }, titles: [], schoolId, security }
School = { id, name, mascot, c1, c2, stripe, conf, prestige, fac: { stad, wt, prac, film, dorm },
  fans, mood, wallet, nil, acad, rivals: [{ id, trophy }], pipelines: { Gulf: 2 },
  roster: [], staff: { oc, dc, stc }, adGoals: [], history: [] }
Conference = { id, name, prestige, schools: [ids], champs: [] }
Season = { year, week, phase, schedule: [], standings: {}, rankings: [], bowls: [], bracket: null }
CareerSave = {
  v: 1, chapter: 'college-coach', athlete: Player, coach: Coach,
  world: { schools, confs, season },
  pro: { linkedSlot: 2, league: /* forked franchise LEAGUE */ },
  story: { flags: {}, rhett: {...}, jamie: {...} }, settings: {}
}
```

### Key formulas

**Rating progression**
```
cost(r) = r < 80 ? 1 : r < 90 ? 2 : 3       // skill points per +1
```

**Recruiting interest:** see 7.5.

**Prestige change (end of season)**
```
pScore = wins×1 + confTitle×3 + playoffWin×2 + natTitle×6 + classRank top10 ×2 − losses×0.6
Δprestige = pScore ≥ 14 ? +1 : pScore ≤ 3 ? −1 : 0     (cap ±1 per season; 6★ needs 2 titles in 4 yrs)
```

**NIL value:** see 5.5 and 7.6.

**Job security**
```
Δsec = +12 per AD goal met − 15 per goal missed + 8 rival win − 6 rival loss + 10 bowl win
       + legacy bonus (year 1 only)
fired if sec < 15 at season end (Legend: sec < 30 after 2nd miss)
```

**Injury chance (per game)**
```
p = 2.5% × (1 − rest bonus) × (1 + 0.3 × fatigue) × (Farm Strong ? 0.9 : 1)
```
Severity uses the franchise's existing injury table.

### Sim engine (college)
```
teamRating = 0.55 × offense OVR + 0.45 × defense OVR (starters, from calcOvr)
edge = (home − away) + homeField + momentum×1.5 + schemeFitBonus + coachTactician
homeField = 1 + stadiumLv × 0.5 × fanMood/100            (max +3.5)
P(home win) = 1 / (1 + e^(−edge/6))
score: each team gets drives = 11 ± 2; per drive P(TD) = 0.22 + edge/120, P(FG) = 0.12
noise: N(0, 3) on edge per game
```
The pro league keeps using the existing `simFranchiseGame` and season sim.

### Memory-conscious notes
- **Roster cap:** 70 per college team, 53 in the pros. The recruiting board holds 30 targets, and each recruiting class has 1,200 recruits nationally.
- **Compact ratings:** 13 attributes × 7 bits fit in 12 bytes, so a full player is about 32 bytes in a packed form.
  - 72 teams × 70 players × 32 B is about 160 KB raw, roughly 40 KB gzipped. That's well inside the browser save limit.
  - The existing save code already gzips (`gzEncode`).
- **Lazy rosters:** full rosters are kept only for **your team, this week's opponent and ranked teams**.
  - Every other team is stored as a 6-number summary (off, def, st, depth, scheme, morale).
  - That summary is expanded into a real roster only when you play them.
- **Unbounded history** is trimmed to the last 30 seasons of stats. Awards and records are kept forever.
- **The forked pro league** is stored once in the career save, and each background season trims news to 60 items, the same as `saveLeague`.

---

## SECTION 11 — REPLAYABILITY AND EXTRAS

**Unlockables**
- Retro uniforms: 1890s leather helmet, a '70s mesh jersey.
- Classic stadiums: Millbrook Field (dirt), and Old Bayport Bowl with wooden bleachers.
- A secret team, the **1961 Ironton Smelters "Iron Eleven"**, which unlocks after a 3-peat.

**Code screen**
- Codes are entered on a pixel keypad. For example:
  - `MUDBOWL`: always rains.
  - `BIGHEAD`: big-head sprites.
  - `PURDYPRIDE`: Coach Purdy coaches your OL.
  - `RUSTYLAMP`: every game is a rivalry game.

**Challenges** (each awards a trophy-case item)
- **Walk-On to Legend:** start at 1★, win the Golden Helmet.
- **Rebuild the Worst Program:** win a national title within 10 seasons.
- **No Blue Chips:** win a conference title without signing any 4★ or 5★ recruit.
- **Hometown Hero:** win a title at your alma mater with 10 or more starters from your home region.

**Leaderboards**
- Single-season and career leaderboards: yards, TDs, sacks, picks, coach wins and titles.
- If signed in, the existing online leaderboard gets a **CAREER LEGACY** board.

**Hardcore settings**
- Injuries can be permanent (a rating loss of −3 to −8).
- One save slot, with auto-saves only.
- **Hot seat:** you can be fired after one missed season.

**Why this is fun:** challenges and unlocks give you a reason to start over with a new hometown, position or school.

---

## DEVELOPMENT ROADMAP

### Phase 1 — Vertical slice (Senior Night plus one College Mode season)
1. A Career save slot system (3 slots, separate keys) and the **LINK screen**, which forks the chosen franchise league or makes a fresh one.
2. Character creation (all 6 screens, using `makePlayer`, `calcOvr`).
3. **Senior Night:** cutscene panels, a text-box system with typing and blips, scout goals, the clutch-moment script, the grade screen and the *Ledger* screen. It runs on the existing `startMatch`.
4. **College Mode, one season:**
   - coach creation, 24 schools in 2 conferences;
   - a recruiting board (calls, visits and scouting only);
   - depth chart, a 12-game schedule with play and sim, one rivalry week;
   - the conference title game and one bowl.
5. The hub and the newspaper screen.

### Phase 2 — The full life story
1. Recruiting for your athlete (corkboard, visits, promises, hats).
2. ROAD TO GLORY: the weekly energy loop, 3 practice mini-games, coach trust, abilities through Gold, NIL mailbox and awards.
3. **Background pro-league sims** and **draft day inside the linked franchise league**.
4. The pro epilogue: contracts, chemistry and mentor, a Hall of Fame and Ring of Honor hookup, and **EXPORT ATHLETE** to a franchise slot.
5. College Mode at full size: 72 schools and 6 conferences, the full recruiting system (dealbreakers, pipelines, flips), the 12-team playoff and all 14 bowls.

### Phase 3 — Depth
1. Coordinators and the full head-coach tree, NIL collective, boosters and the portal on both sides.
2. Dev traits, redshirts, the offseason progression screen and academic eligibility.
3. **SEND CLASS TO PROS** and the **Pro Pipeline** screen.
4. Story beats with Rhett Calloway, Dot Kowalski and Jamie; random events and weather.

### Stretch goals
- Conference realignment, the program Legacy Wall, the statue and field naming.
- Zone and X-Factor music variations, plus the 72 seeded fight songs.
- Codes, the secret team, challenges, hardcore settings and online Career Legacy leaderboards.
- The password-screen easter egg.
