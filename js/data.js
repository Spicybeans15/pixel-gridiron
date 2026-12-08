// ===================== PIXEL GRIDIRON — static data =====================
'use strict';

// ---- League economics (all money in $ millions) ----
const CAP_START = 301.2;        // 2026 salary cap (approx. NFL figure)
const CAP_GROWTH = 0;           // the cap stays at its set amount every season (no yearly growth)
const MIN_SALARY = 0.885;       // 2026 rookie minimum
const ROSTER_MAX = 53;
const COACH_BUDGET = 42;        // coaching staff budget (not counted against the cap)
const START_SEASON = 2026;

// Top-of-market AAV by position (what a 99 OVR player commands)
const TOP_AAV = { QB: 64, RB: 22.5, WR: 42, TE: 19.5, OL: 31, DL: 50, LB: 26.5, CB: 34, S: 26.5, K: 7.5, P: 7.5 };
const POS_LIST = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K', 'P'];
const ROSTER_START = { QB: 2, RB: 3, WR: 6, TE: 3, OL: 9, DL: 8, LB: 6, CB: 6, S: 4, K: 1, P: 1 }; // 49
const ROSTER_MIN   = { QB: 2, RB: 3, WR: 5, TE: 2, OL: 8, DL: 7, LB: 5, CB: 5, S: 3, K: 1, P: 1 };

// Overall formula weights
const OVR_W = {
  QB: { tha: .45, thp: .25, awr: .2, spd: .1 },
  RB: { spd: .3, agi: .3, str: .15, cth: .1, awr: .15 },
  WR: { spd: .35, cth: .35, agi: .2, awr: .1 },
  TE: { cth: .3, blk: .3, spd: .2, str: .2 },
  OL: { blk: .6, str: .3, awr: .1 },
  DL: { prs: .45, str: .3, tck: .15, spd: .1 },
  LB: { tck: .35, spd: .2, cov: .2, prs: .1, awr: .15 },
  CB: { cov: .45, spd: .35, agi: .1, tck: .1 },
  S:  { cov: .35, spd: .25, tck: .25, awr: .15 },
  K:  { kpw: .5, kac: .5 },
  P:  { kpw: .5, kac: .5 },
};
// typical secondary attribute ranges per position [min,max]
const BASE_ATTR = {
  QB: { spd: [55, 85], str: [50, 70], agi: [55, 80], cth: [30, 50], blk: [20, 40], tck: [20, 40], cov: [20, 35], prs: [20, 35], kpw: [20, 40], kac: [20, 40] },
  RB: { thp: [30, 50], tha: [30, 50], blk: [40, 65], tck: [30, 50], cov: [25, 40], prs: [25, 40], kpw: [20, 40], kac: [20, 40] },
  WR: { str: [45, 65], thp: [30, 50], tha: [30, 50], blk: [35, 60], tck: [25, 45], cov: [30, 50], prs: [20, 35], kpw: [20, 40], kac: [20, 40] },
  TE: { agi: [60, 80], awr: [55, 80], thp: [25, 45], tha: [25, 45], tck: [35, 55], cov: [30, 45], prs: [35, 50], kpw: [20, 40], kac: [20, 40] },
  OL: { spd: [48, 66], agi: [45, 65], cth: [15, 35], thp: [20, 40], tha: [20, 40], tck: [40, 60], cov: [15, 30], prs: [35, 55], kpw: [20, 40], kac: [20, 40] },
  DL: { agi: [55, 78], awr: [55, 80], cth: [20, 40], blk: [35, 55], cov: [25, 45], thp: [20, 40], tha: [20, 40], kpw: [20, 40], kac: [20, 40] },
  LB: { str: [65, 85], agi: [62, 82], cth: [40, 60], blk: [40, 60], thp: [20, 40], tha: [20, 40], kpw: [20, 40], kac: [20, 40] },
  CB: { str: [45, 65], cth: [50, 75], awr: [55, 85], blk: [25, 45], prs: [30, 50], thp: [20, 40], tha: [20, 40], kpw: [20, 40], kac: [20, 40] },
  S:  { str: [55, 75], agi: [65, 85], cth: [45, 70], blk: [30, 50], prs: [35, 55], thp: [20, 40], tha: [20, 40], kpw: [20, 40], kac: [20, 40] },
  K:  { spd: [45, 60], str: [35, 50], agi: [45, 60], awr: [50, 80], cth: [20, 40], blk: [10, 25], tck: [15, 35], cov: [15, 30], prs: [10, 25], thp: [30, 50], tha: [30, 50] },
  P:  { spd: [45, 60], str: [35, 50], agi: [45, 60], awr: [50, 80], cth: [20, 40], blk: [10, 25], tck: [15, 35], cov: [15, 30], prs: [10, 25], thp: [35, 55], tha: [30, 50] },
};
const ATTRS = ['spd', 'str', 'agi', 'awr', 'cth', 'thp', 'tha', 'blk', 'tck', 'cov', 'prs', 'kpw', 'kac'];
const ATTR_NAMES = { spd: 'Speed', str: 'Strength', agi: 'Agility', awr: 'Awareness', cth: 'Catching', thp: 'Throw Power', tha: 'Throw Accuracy', blk: 'Blocking', tck: 'Tackling', cov: 'Coverage', prs: 'Pass Rush', kpw: 'Kick Power', kac: 'Kick Accuracy' };
const KEY_ATTRS = { QB: ['tha', 'thp', 'spd'], RB: ['spd', 'agi', 'str'], WR: ['spd', 'cth', 'agi'], TE: ['cth', 'blk', 'spd'], OL: ['blk', 'str', 'awr'], DL: ['prs', 'str', 'tck'], LB: ['tck', 'cov', 'spd'], CB: ['cov', 'spd', 'agi'], S: ['cov', 'tck', 'spd'], K: ['kpw', 'kac', 'awr'], P: ['kpw', 'kac', 'awr'] };

// ---- Teams (fictional league) ----
const CONFS = ['Liberty', 'Frontier'];
const DIVS = ['North', 'East', 'South', 'West'];
const TEAM_DATA = [
  // Liberty Conference
  ['Boston', 'Harbor Hawks', 'BOS', '#0d2c5a', '#f2b632', 0, 0],
  ['Toronto', 'Northmen', 'TOR', '#5a1f7a', '#d8d8d8', 0, 0],
  ['Cleveland', 'Ironworks', 'CLE', '#3b3f46', '#ff6a13', 0, 0],
  ['Detroit', 'Motors', 'DET', '#0a5d8f', '#c9d6df', 0, 0],
  ['Brooklyn', 'Bridgers', 'BKN', '#111111', '#3fd0c9', 0, 1],
  ['Philadelphia', 'Founders', 'PHI', '#2a5a2a', '#e6d39a', 0, 1],
  ['Baltimore', 'Ironclads', 'BAL', '#4a4a4a', '#b22222', 0, 1],
  ['Hartford', 'Foxes', 'HFD', '#c1440e', '#1e1e1e', 0, 1],
  ['Charlotte', 'Stingers', 'CHA', '#0b8a8a', '#f5d000', 0, 2],
  ['Orlando', 'Sunsharks', 'ORL', '#ff7f2a', '#0b3d91', 0, 2],
  ['Nashville', 'Outlaws', 'NSH', '#1b1b1b', '#d4a017', 0, 2],
  ['Memphis', 'Blues', 'MEM', '#2050c8', '#9fd3ff', 0, 2],
  ['Columbus', 'Cavalry', 'COL', '#8b0000', '#e8e8e8', 0, 3],
  ['Louisville', 'Thoroughbreds', 'LOU', '#6b2d8b', '#ffd23f', 0, 3],
  ['St. Louis', 'Archers', 'STL', '#1f3f99', '#ff4040', 0, 3],
  ['Oklahoma City', 'Roughnecks', 'OKC', '#c8102e', '#2b2b2b', 0, 3],
  // Frontier Conference
  ['Portland', 'Lumberjacks', 'POR', '#1f5e2e', '#c8102e', 1, 0],
  ['Vancouver', 'Orcas', 'VAN', '#101820', '#4fc3f7', 1, 0],
  ['Salt Lake', 'Summit', 'SLC', '#2c3e8f', '#ff9e1b', 1, 0],
  ['Omaha', 'Stampede', 'OMA', '#7a3e00', '#ffcc66', 1, 0],
  ['San Antonio', 'Vaqueros', 'SA', '#222222', '#c0c0c0', 1, 1],
  ['Austin', 'Armadillos', 'AUS', '#bf5700', '#f4f0e6', 1, 1],
  ['Albuquerque', 'Roadrunners', 'ABQ', '#ffb81c', '#7a1f1f', 1, 1],
  ['El Paso', 'Scorpions', 'ELP', '#3d1e5c', '#5ee35e', 1, 1],
  ['Honolulu', 'Volcanoes', 'HON', '#d7263d', '#1b998b', 1, 2],
  ['San Diego', 'Surf', 'SD', '#00a6d6', '#ffe066', 1, 2],
  ['Las Vegas', 'Jackpots', 'LV', '#111111', '#ff2fa0', 1, 2],
  ['Phoenix', 'Firebirds', 'PHX', '#e04e1b', '#3b1b5c', 1, 2],
  ['Oakland', 'Redwoods', 'OAK', '#6b1f1f', '#8fbf6a', 1, 3],
  ['Sacramento', 'Gold Rush', 'SAC', '#1d3557', '#ffd700', 1, 3],
  ['Anchorage', 'Glaciers', 'ANC', '#7fb7e6', '#0e2a47', 1, 3],
  ['Boise', 'Bighorns', 'BOI', '#2e4a2e', '#f28c28', 1, 3],
];

const FIRST_NAMES = ['James', 'Marcus', 'Tyler', 'Jalen', 'Brandon', 'Chris', 'Derrick', 'Kevin', 'Andre', 'Josh', 'Malik', 'Trevon', 'Caleb', 'Darius', 'Isaiah', 'Jordan', 'Cameron', 'Austin', 'Devin', 'Elijah', 'Xavier', 'Tre', 'Garrett', 'Logan', 'Ryan', 'Nick', 'Mason', 'Hunter', 'Zach', 'Cole', 'Jaylen', 'DeShawn', 'Terrell', 'Rashad', 'Omar', 'Luke', 'Bryce', 'Kendall', 'Drew', 'Patrick', 'Javon', 'Quincy', 'Reggie', 'Damon', 'Sean', 'Travis', 'Wyatt', 'Aaron', 'Micah', 'Keenan', 'Dante', 'Jamal', 'Brett', 'Colby', 'Roman', 'Tavon', 'Kyler', 'Myles', 'Desmond', 'Victor', 'Corey', 'Lamar', 'Graham', 'Shane', 'Tony', 'Evan', 'Mike', 'Dylan', 'Jace', 'Amari', 'Brock', 'Isaac', 'Nolan', 'Keon', 'Emmanuel', 'Tariq', 'Gavin', 'Owen', 'Zion', 'Dorian'];
const LAST_NAMES = ['Johnson', 'Williams', 'Brown', 'Jackson', 'Davis', 'Miller', 'Wilson', 'Moore', 'Taylor', 'Anderson', 'Thomas', 'Harris', 'Martin', 'Thompson', 'Robinson', 'Clark', 'Lewis', 'Walker', 'Hall', 'Allen', 'Young', 'King', 'Wright', 'Scott', 'Green', 'Baker', 'Adams', 'Nelson', 'Carter', 'Mitchell', 'Roberts', 'Turner', 'Phillips', 'Campbell', 'Parker', 'Evans', 'Edwards', 'Collins', 'Stewart', 'Morris', 'Rogers', 'Reed', 'Cook', 'Morgan', 'Bell', 'Murphy', 'Bailey', 'Rivera', 'Cooper', 'Richardson', 'Cox', 'Howard', 'Ward', 'Peterson', 'Gray', 'James', 'Watson', 'Brooks', 'Kelly', 'Sanders', 'Price', 'Bennett', 'Wood', 'Barnes', 'Ross', 'Henderson', 'Coleman', 'Jenkins', 'Perry', 'Powell', 'Long', 'Patterson', 'Hughes', 'Washington', 'Butler', 'Simmons', 'Foster', 'Bryant', 'Alexander', 'Russell', 'Griffin', 'Hayes', 'Myers', 'Ford', 'Hamilton', 'Graham', 'Sullivan', 'Wallace', 'Woods', 'Cole', 'West', 'Jordan', 'Owens', 'Reynolds', 'Fisher', 'Ellis', 'Harrison', 'Gibson', 'Mcdonald', 'Cruz', 'Marshall', 'Gomez', 'Murray', 'Freeman', 'Wells', 'Webb', 'Tucker', 'Porter', 'Hunter', 'Hicks', 'Crawford', 'Boyd', 'Mason', 'Kennedy', 'Warren', 'Dixon', 'Burns', 'Gordon', 'Shaw', 'Holmes', 'Rice', 'Hunt', 'Black', 'Daniels', 'Palmer', 'Mills', 'Grant', 'Knight', 'Ferguson', 'Stone', 'Hawkins', 'Dunn', 'Perkins', 'Hudson', 'Spencer', 'Stephens', 'Pierce', 'Okafor', 'Nwosu', 'Tuilagi', 'Fuimaono', 'Kowalski', 'Lindqvist', 'Moreau', 'Delgado'];

// ---- Coaches ----
const COACH_ROLES = { HC: 'Head Coach', OC: 'Offensive Coordinator', DC: 'Defensive Coordinator', ST: 'Special Teams / Strength' };
// mod keys: acc, cth, blk, rblk, elu, spd, prs, cov, int, tck, kick, punt, prog, youth, vet, extDisc, signDisc, faAppeal, sim, simOff, simDef
const ABILITIES = {
  "Players' Coach":     { roles: ['HC'], desc: 'Players love playing for him. Extension asking prices -8%.', mod: { extDisc: 0.08 } },
  'Cap Wizard':         { roles: ['HC'], desc: 'Works the front office angles. All contract asks -5%.', mod: { signDisc: 0.05 } },
  'Free Agent Magnet':  { roles: ['HC'], desc: 'Free agents want in. FAs accept offers 7% below ask.', mod: { faAppeal: 0.07 } },
  'Game Manager':       { roles: ['HC'], desc: 'Elite situational coaching. +2 team rating in simulated games.', mod: { sim: 2 } },
  'Talent Developer':   { roles: ['HC', 'OC', 'DC'], desc: 'Players 25 and under gain +2 extra progression each offseason.', mod: { youth: 2 } },
  'Veteran Mentor':     { roles: ['HC', 'ST'], desc: 'Players 30+ decline 2 points slower each offseason.', mod: { vet: 2 } },
  'QB Whisperer':       { roles: ['OC', 'HC'], desc: 'QB throw accuracy +6 on the field; QBs progress +2 faster.', mod: { acc: 6, qbprog: 2 } },
  'O-Line Guru':        { roles: ['OC'], desc: 'Pass protection +6. Linemen hold blocks longer.', mod: { blk: 6 } },
  'Run Game Mastermind':{ roles: ['OC'], desc: 'Run blocking +6 and ball carrier elusiveness +4.', mod: { rblk: 6, elu: 4 } },
  'Route Tree Artist':  { roles: ['OC'], desc: 'Receivers catch +4 and gain sharper separation (+3% speed).', mod: { cth: 4, rspd: 0.03 } },
  'Play Caller':        { roles: ['OC'], desc: 'Aggressive and creative. +2.5 offense rating in simulated games.', mod: { simOff: 2.5 } },
  'Pass Rush Specialist':{ roles: ['DC'], desc: 'Defensive line pass rush +6. More sacks.', mod: { prs: 6 } },
  'Ball Hawk':          { roles: ['DC'], desc: 'Coverage +3 and +40% interception chance on contested throws.', mod: { cov: 3, int: 0.4 } },
  'Sure Tackling':      { roles: ['DC'], desc: 'Tackling +6. Fewer broken tackles.', mod: { tck: 6 } },
  'Coverage Guru':      { roles: ['DC'], desc: 'Coverage +5. Defenders react to throws faster.', mod: { cov: 5 } },
  'Blitz Architect':    { roles: ['DC'], desc: 'Blitzers arrive 8% faster. +2.5 defense rating in sims.', mod: { blitz: 0.08, simDef: 2.5 } },
  'Kicking Consultant': { roles: ['ST'], desc: 'Kick accuracy +8. Longer field goal range.', mod: { kick: 8 } },
  'Field Position':     { roles: ['ST'], desc: 'Punts travel +5 yards farther on average.', mod: { punt: 5 } },
  'Strength & Conditioning': { roles: ['ST'], desc: 'All players +3% top speed and +3 strength in games.', mod: { spd: 0.03, str: 3 } },
};

// ---- Field geometry (yards) ----
const FIELD_W = 53.33;
const HASH_L = 23.58, HASH_R = 29.75, MID_Y = 26.66;

// ---- Routes: waypoints [forward yards, yards toward own sideline (+) / middle (-)] ----
const ROUTES = {
  go:        { p: [[5, 0.6], [45, 1.2]] },
  fade:      { p: [[6, 1], [45, 4]] },
  seam:      { p: [[45, -0.5]] },
  slant:     { p: [[1.5, 0], [6, -4.5], [30, -20]] },
  quickOut:  { p: [[5, 0], [5.5, 14]] },
  out:       { p: [[10, 0], [10.5, 14]] },
  comeback:  { p: [[15, 0], [12.5, 3.5]], sit: 1 },
  curl:      { p: [[11, 0], [9.5, -1.2]], sit: 1 },
  hitch:     { p: [[6, 0], [5, -0.4]], sit: 1 },
  stick:     { p: [[6, 0], [6.2, -0.6]], sit: 1 },
  snag:      { p: [[5, 0], [6, 1.6]], sit: 1 },
  dig:       { p: [[12, 0], [12.5, -28]] },
  post:      { p: [[11, 0], [32, -11]] },
  glance:    { p: [[6, 0], [16, -3], [36, -7]] },
  corner:    { p: [[11, 0], [24, 10]] },
  sail:      { p: [[12, 0], [20, 11]] },
  drag:      { p: [[2, 0], [4, -30]] },
  shallow:   { p: [[1.5, -0.5], [5, -30]] },
  deepOver:  { p: [[9, -2], [21, -32]] },
  cross:     { p: [[12, -2], [16, -32]] },
  flat:      { p: [[1.5, 3], [3, 15]] },
  arrow:     { p: [[3, 5], [5, 16]] },
  swing:     { p: [[-1, 3], [2, 10], [6, 15]] },
  wheel:     { p: [[0, 4], [4, 10], [40, 11]] },
  checkdown: { p: [[3, 0], [6, -2.5]], sit: 1 },
  angle:     { p: [[3, 4], [6, -4]], sit: 1 },
  bubble:    { p: [[-1.5, 2], [-0.8, 6]], sit: 1 },
};
const ROUTE_LABEL = { blk: 'Block', pp: 'Pass Pro' };

// ---- Offensive formations. Skill: [pos, dx, dy]  (dx negative = backfield) ----
const FORMS = {
  gunDoubles: { name: 'Shotgun Doubles', qb: [-5, 0], skill: [['WR', -0.5, -19], ['WR', -1.5, -11], ['TE', -1, 3.8], ['WR', -0.5, 19], ['RB', -5, 1.6]] },
  gunTrips:   { name: 'Shotgun Trips Rt', qb: [-5, 0], skill: [['WR', -0.5, -19], ['WR', -1.5, 8], ['TE', -1.5, 12.5], ['WR', -0.5, 19], ['RB', -5, -1.6]] },
  gunSpread:  { name: 'Shotgun Spread', qb: [-5, 0], skill: [['WR', -0.5, -19], ['WR', -1.5, -10], ['WR', -1.5, 10], ['WR', -0.5, 19], ['RB', -5, 1.6]] },
  gunBunch:   { name: 'Shotgun Bunch', qb: [-5, 0], skill: [['WR', -0.5, -19], ['WR', -0.5, 10], ['TE', -1.7, 11.6], ['WR', -1.7, 8.4], ['RB', -5, -1.6]] },
  singleback: { name: 'Singleback Ace', qb: [-1.2, 0], skill: [['WR', -0.5, -19], ['WR', -1.5, -10], ['TE', -1, 3.8], ['WR', -1.5, 18], ['RB', -6.5, 0]] },
  iForm:      { name: 'I-Form Pro', qb: [-1.2, 0], skill: [['WR', -0.5, -19], ['TE', -1, 3.8], ['WR', -1.5, 18], ['FB', -4.2, 0], ['RB', -7, 0]] },
  pistol:     { name: 'Pistol', qb: [-4, 0], skill: [['WR', -0.5, -19], ['WR', -1.5, -10], ['TE', -1, 3.8], ['WR', -0.5, 19], ['RB', -7, 0]] },
};

// Offensive playbooks. pass: r = routes per skill slot. run: c = carrier slot (or 'QB'), path = waypoints relative to ball.
// drop: q (quick), 5, 7, pa (play action), boot (PA bootleg)
const OFF_PLAYBOOKS = {
  'West Coast': {
    tag: 'Walsh / 49ers lineage — timing throws, short to intermediate',
    plays: [
      { n: 'Slant Flat', f: 'gunDoubles', t: 'pass', drop: 'q', r: ['slant', 'arrow', 'stick', 'slant', 'pp'] },
      { n: 'Stick', f: 'gunTrips', t: 'pass', drop: 'q', r: ['go', 'flat', 'stick', 'fade', 'pp'] },
      { n: 'Y-Cross', f: 'singleback', t: 'pass', drop: '5', r: ['post', 'drag', 'cross', 'curl', 'swing'] },
      { n: 'Spider 2 Y Banana', f: 'iForm', t: 'pass', drop: 'pa', r: ['curl', 'corner', 'go', 'flat', 'swing'] },
      { n: 'Texas Angle', f: 'gunDoubles', t: 'pass', drop: '5', r: ['go', 'curl', 'seam', 'curl', 'angle'] },
      { n: 'Inside Zone', f: 'singleback', t: 'run', c: 4, path: [[-4, 0.8], [2, 1.5], [14, 1.5]], r: ['blk', 'blk', 'blk', 'blk'] },
      { n: 'HB Draw', f: 'gunDoubles', t: 'run', c: 4, delay: 0.7, path: [[-4.6, 0.6], [3, 0.4], [16, 0]], r: ['go', 'blk', 'blk', 'go'] },
      { n: 'Power Sweep', f: 'iForm', t: 'run', c: 4, path: [[-6.5, 3], [-2, 9], [4, 11], [16, 11]], r: ['blk', 'blk', 'blk', 'blk'] },
    ],
  },
  'Air Raid': {
    tag: 'Leach / Mumme — spread it out and throw it all over',
    plays: [
      { n: 'Four Verticals', f: 'gunSpread', t: 'pass', drop: '5', r: ['go', 'seam', 'seam', 'go', 'checkdown'] },
      { n: 'Mesh', f: 'gunDoubles', t: 'pass', drop: '5', r: ['corner', 'shallow', 'stick', 'shallow', 'swing'] },
      { n: 'Y-Sail', f: 'gunTrips', t: 'pass', drop: '5', r: ['post', 'flat', 'sail', 'go', 'pp'] },
      { n: 'Snag', f: 'gunTrips', t: 'pass', drop: 'q', r: ['slant', 'flat', 'corner', 'snag', 'swing'] },
      { n: 'Shallow Cross', f: 'gunSpread', t: 'pass', drop: '5', r: ['dig', 'shallow', 'go', 'curl', 'checkdown'] },
      { n: 'Bunch Stack', f: 'gunBunch', t: 'pass', drop: 'q', r: ['go', 'corner', 'flat', 'drag', 'pp'] },
      { n: 'Air Raid Draw', f: 'gunSpread', t: 'run', c: 4, delay: 0.7, path: [[-4.6, 0.6], [3, 0.4], [16, 0]], r: ['go', 'go', 'go', 'go'] },
      { n: 'Shotgun Dive', f: 'gunDoubles', t: 'run', c: 4, path: [[-4, 0.3], [2, -0.5], [14, -0.5]], r: ['blk', 'blk', 'blk', 'blk'] },
    ],
  },
  'Shanahan Wide Zone': {
    tag: 'Shanahan / McVay tree — outside zone and play-action bootlegs',
    plays: [
      { n: 'Outside Zone Rt', f: 'singleback', t: 'run', c: 4, path: [[-5.5, 3], [-1, 7], [4, 9], [16, 9]], r: ['blk', 'blk', 'blk', 'blk'] },
      { n: 'Outside Zone Lt', f: 'singleback', t: 'run', c: 4, path: [[-5.5, -3], [-1, -7], [4, -9], [16, -9]], r: ['blk', 'blk', 'blk', 'blk'] },
      { n: 'Duo', f: 'iForm', t: 'run', c: 4, path: [[-5, 0], [1, -1], [14, -1]], r: ['blk', 'blk', 'blk', 'blk'] },
      { n: 'Bootleg Flood', f: 'singleback', t: 'pass', drop: 'boot', r: ['deepOver', 'drag', 'flat', 'corner', 'pp'] },
      { n: 'Dagger', f: 'singleback', t: 'pass', drop: '5', r: ['dig', 'seam', 'checkdown', 'go', 'swing'] },
      { n: 'Drive', f: 'gunDoubles', t: 'pass', drop: '5', r: ['dig', 'shallow', 'seam', 'go', 'swing'] },
      { n: 'Toss Crack', f: 'iForm', t: 'run', c: 4, path: [[-6.5, 3], [-3, 9], [3, 12], [16, 12]], r: ['blk', 'blk', 'blk', 'blk'] },
      { n: 'PA Leak', f: 'iForm', t: 'pass', drop: 'pa', r: ['post', 'flat', 'dig', 'pp', 'pp'] },
    ],
  },
  'Erhardt-Perkins': {
    tag: 'Patriots concept system — same concepts out of any formation',
    plays: [
      { n: 'Ghost', f: 'gunTrips', t: 'pass', drop: '5', r: ['post', 'flat', 'corner', 'go', 'pp'] },
      { n: 'Tosser (Smash)', f: 'gunDoubles', t: 'pass', drop: 'q', r: ['hitch', 'corner', 'stick', 'fade', 'swing'] },
      { n: 'Double Post', f: 'singleback', t: 'pass', drop: '7', r: ['post', 'drag', 'pp', 'post', 'pp'] },
      { n: 'Hank', f: 'gunSpread', t: 'pass', drop: '5', r: ['curl', 'curl', 'curl', 'curl', 'swing'] },
      { n: 'Power O', f: 'iForm', t: 'run', c: 4, path: [[-5, 0.5], [0, -1.5], [14, -2]], r: ['blk', 'blk', 'blk', 'blk'] },
      { n: 'Counter Trey', f: 'singleback', t: 'run', c: 4, path: [[-6.5, 1.5], [-5, -1], [2, -3], [16, -3]], r: ['blk', 'blk', 'blk', 'blk'] },
      { n: 'Bunch Spot', f: 'gunBunch', t: 'pass', drop: 'q', r: ['go', 'snag', 'corner', 'flat', 'pp'] },
    ],
  },
  'Air Coryell': {
    tag: 'Coryell / Martz — vertical numbering system, attack deep',
    plays: [
      { n: '989', f: 'singleback', t: 'pass', drop: '7', r: ['go', 'post', 'pp', 'go', 'pp'] },
      { n: 'Dig Post', f: 'iForm', t: 'pass', drop: 'pa', r: ['dig', 'pp', 'post', 'flat', 'pp'] },
      { n: 'Deep Over', f: 'singleback', t: 'pass', drop: 'pa', r: ['go', 'deepOver', 'pp', 'comeback', 'pp'] },
      { n: 'Comeback', f: 'gunDoubles', t: 'pass', drop: '5', r: ['comeback', 'seam', 'curl', 'comeback', 'checkdown'] },
      { n: 'Bang 8 Post', f: 'gunSpread', t: 'pass', drop: '5', r: ['glance', 'post', 'curl', 'go', 'pp'] },
      { n: 'HB Dive', f: 'iForm', t: 'run', c: 4, path: [[-6, 0], [1, 0.5], [14, 0.5]], r: ['blk', 'blk', 'blk', 'blk'] },
      { n: 'Stretch', f: 'singleback', t: 'run', c: 4, path: [[-5.5, -3], [-1, -7], [4, -9], [16, -9]], r: ['blk', 'blk', 'blk', 'blk'] },
    ],
  },
  'Spread RPO': {
    tag: 'Pistol & read-option — Ravens / Eagles style QB run game',
    plays: [
      { n: 'Zone Read Keep', f: 'pistol', t: 'run', c: 'QB', path: [[-4, 0], [-3, -3], [2, -6], [16, -7]], r: ['blk', 'blk', 'blk', 'blk', 'blk'] },
      { n: 'Inside Zone', f: 'pistol', t: 'run', c: 4, path: [[-5, 0.5], [2, 1], [14, 1]], r: ['blk', 'blk', 'blk', 'blk'] },
      { n: 'QB Power', f: 'gunDoubles', t: 'run', c: 'QB', path: [[-5, 0], [-2.5, 1.5], [2, 2], [16, 2]], r: ['blk', 'blk', 'blk', 'blk', 'blk'] },
      { n: 'Bubble RPO', f: 'gunTrips', t: 'pass', drop: 'q', r: ['slant', 'bubble', 'blk', 'blk', 'pp'] },
      { n: 'Glance RPO', f: 'pistol', t: 'pass', drop: 'q', r: ['glance', 'bubble', 'pp', 'go', 'pp'] },
      { n: 'PA Shot Post', f: 'pistol', t: 'pass', drop: 'pa', r: ['post', 'seam', 'pp', 'go', 'pp'] },
      { n: 'Jet Sweep', f: 'gunTrips', t: 'run', c: 4, path: [[-5, 3], [-2, 10], [3, 14], [16, 14]], r: ['blk', 'blk', 'blk', 'blk'] },
    ],
  },
};

// ---- Defensive fronts: defender ids and pre-snap spots [depth, dy from ball] ----
const FRONTS = {
  '43':     { name: '4-3', ids: { DL: 4, LB: 3, CB: 2, S: 2 }, DL: [[1, -4.4], [1, -1.3], [1, 1.3], [1, 4.4]], LB: [[4.5, -4], [5, 0], [4.5, 4]] },
  '34':     { name: '3-4', ids: { DL: 3, LB: 4, CB: 2, S: 2 }, DL: [[1, -2.6], [1, 0], [1, 2.6]], LB: [[1.3, -5.4], [4.5, -1.9], [4.5, 1.9], [1.3, 5.4]] },
  'nickel': { name: 'Nickel 4-2-5', ids: { DL: 4, LB: 2, CB: 3, S: 2 }, DL: [[1, -4.4], [1, -1.3], [1, 1.3], [1, 4.4]], LB: [[4.5, -2], [4.5, 2]] },
  'dime':   { name: 'Dime 4-1-6', ids: { DL: 4, LB: 1, CB: 4, S: 2 }, DL: [[1, -4.4], [1, -1.3], [1, 1.3], [1, 4.4]], LB: [[5, 0]] },
  '46':     { name: '46 Bear', ids: { DL: 4, LB: 3, CB: 2, S: 2 }, DL: [[1, -2.5], [1, 0], [1, 2.5], [1, 5.3]], LB: [[1.4, -5.2], [4, -2], [4, 2]] },
};

// Zone landmarks: [depth from LOS, absolute y]
const ZONES = {
  t3L: [15, 8.5, 1], t3M: [17, 26.66, 1], t3R: [15, 44.8, 1],
  h2L: [15, 14, 1], h2R: [15, 39.3, 1], tampa: [13, 26.66, 1],
  q1: [13, 7, 1], q2: [14, 20, 1], q3: [14, 33.3, 1], q4: [13, 46.3, 1],
  pq1: [24, 8, 1], pq2: [26, 21, 1], pq3: [26, 32.6, 1], pq4: [24, 45.3, 1],
  flatL: [5, 6, 0], flatR: [5, 47.3, 0], curlL: [10, 15, 0], curlR: [10, 38.3, 0],
  hookL: [8, 21, 0], hookR: [8, 32.3, 0], hookM: [8, 26.66, 0], robber: [11, 26.66, 0],
};
// Coverage shells: deep zones (with preferred position) and under zones in priority order. man:true = man-to-man for the rest.
const COVERAGES = {
  c0: { name: 'Cover 0', deep: [], under: [], man: true, extraRush: true },
  c1: { name: 'Cover 1', deep: [['t3M', 'S']], under: ['robber'], man: true },
  '2m': { name: '2-Man Under', deep: [['h2L', 'S'], ['h2R', 'S']], under: ['hookM'], man: true },
  c2: { name: 'Cover 2', deep: [['h2L', 'S'], ['h2R', 'S']], under: ['flatL', 'flatR', 'hookL', 'hookR', 'hookM', 'curlL', 'curlR'] },
  t2: { name: 'Tampa 2', deep: [['h2L', 'S'], ['h2R', 'S'], ['tampa', 'LB']], under: ['flatL', 'flatR', 'curlL', 'curlR', 'hookM'] },
  c3: { name: 'Cover 3', deep: [['t3L', 'CB'], ['t3M', 'S'], ['t3R', 'CB']], under: ['flatL', 'flatR', 'hookL', 'hookR', 'curlL', 'curlR', 'hookM'] },
  c4: { name: 'Cover 4', deep: [['q1', 'CB'], ['q2', 'S'], ['q3', 'S'], ['q4', 'CB']], under: ['hookM', 'flatL', 'flatR', 'hookL', 'hookR'] },
  pv: { name: 'Prevent', deep: [['pq1', 'CB'], ['pq2', 'S'], ['pq3', 'S'], ['pq4', 'CB']], under: ['curlL', 'curlR', 'hookM', 'flatL', 'flatR'] },
};

const DEF_PLAYBOOKS = {
  '4-3 Over': {
    tag: 'Seattle-style single-high, Cover 3 base',
    plays: [
      { n: 'Cover 3 Sky', fr: '43', cov: 'c3', rush: [] },
      { n: 'Cover 1 Robber', fr: '43', cov: 'c1', rush: [] },
      { n: 'Cover 2 Zone', fr: '43', cov: 'c2', rush: [] },
      { n: 'Mike Blitz', fr: '43', cov: 'c1', rush: ['LB2'] },
      { n: 'Fire Zone 3', fr: '43', cov: 'c3', rush: ['LB1'], drop: ['DL4'] },
      { n: 'Double A-Gap', fr: '43', cov: 'c0', rush: ['LB1', 'LB2'] },
    ],
  },
  '3-4 Odd': {
    tag: 'Steelers / Fangio — 2-high shells and edge pressure',
    plays: [
      { n: 'Quarters', fr: '34', cov: 'c4', rush: ['LB1', 'LB4'] },
      { n: 'Cover 3 Buzz', fr: '34', cov: 'c3', rush: ['LB4'] },
      { n: '2-Man Under', fr: '34', cov: '2m', rush: ['LB1', 'LB4'] },
      { n: 'OLB Fire', fr: '34', cov: 'c3', rush: ['LB1', 'LB4', 'LB2'] },
      { n: 'Cover 0 Blitz', fr: '34', cov: 'c0', rush: ['LB1', 'LB4', 'LB2', 'LB3'] },
      { n: 'Cover 2 Sink', fr: '34', cov: 'c2', rush: ['LB4'] },
    ],
  },
  'Tampa 2': {
    tag: 'Dungy / Kiffin — Mike runs the deep middle',
    plays: [
      { n: 'Tampa 2', fr: '43', cov: 't2', rush: [] },
      { n: 'Cover 2 Man', fr: '43', cov: '2m', rush: [] },
      { n: 'Cover 1 Hole', fr: '43', cov: 'c1', rush: [] },
      { n: 'Sam Blitz', fr: '43', cov: 'c1', rush: ['LB3'] },
      { n: 'Cover 3 Cloud', fr: '43', cov: 'c3', rush: [] },
      { n: 'Nickel Tampa', fr: 'nickel', cov: 't2', rush: [] },
    ],
  },
  'Nickel 4-2-5': {
    tag: 'Modern pattern-match nickel vs. 11 personnel',
    plays: [
      { n: 'Quarters Match', fr: 'nickel', cov: 'c4', rush: [] },
      { n: 'Cover 1 Press', fr: 'nickel', cov: 'c1', rush: [] },
      { n: 'Nickel Blitz', fr: 'nickel', cov: 'c1', rush: ['CB3'] },
      { n: 'Cover 3 Match', fr: 'nickel', cov: 'c3', rush: [] },
      { n: 'Cover 2 Sink', fr: 'nickel', cov: 'c2', rush: [] },
      { n: 'Sim Pressure', fr: 'nickel', cov: 'c3', rush: ['LB1'], drop: ['DL1'] },
    ],
  },
  '46 Bear': {
    tag: 'Buddy Ryan — 8 in the box, bring the heat',
    plays: [
      { n: '46 Cover 1', fr: '46', cov: 'c1', rush: ['LB1'] },
      { n: '46 Blitz', fr: '46', cov: 'c0', rush: ['LB1', 'LB2', 'LB3'] },
      { n: 'Bear Cover 3', fr: '46', cov: 'c3', rush: [] },
      { n: 'Bear Fire', fr: '46', cov: 'c3', rush: ['LB1', 'LB3'], drop: ['DL4'] },
      { n: 'Bear 2-Man', fr: '46', cov: '2m', rush: ['LB1'] },
    ],
  },
  'Dime 4-1-6': {
    tag: 'Pass-first sub package for obvious passing downs',
    plays: [
      { n: 'Dime Quarters', fr: 'dime', cov: 'c4', rush: [] },
      { n: 'Dime 2-Man', fr: 'dime', cov: '2m', rush: [] },
      { n: 'Dime Blitz', fr: 'dime', cov: 'c1', rush: ['CB4', 'LB1'] },
      { n: 'Cover 2', fr: 'dime', cov: 'c2', rush: [] },
      { n: 'Prevent', fr: 'dime', cov: 'pv', rush: [] },
    ],
  },
};
