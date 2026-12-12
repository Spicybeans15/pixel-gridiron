// =====================================================================
// extras30: the COLLEGE WORLD + COLLEGE MODE
// 32 original schools in 4 conferences, a 12-game season, conference title games,
// bowls, a 4-team playoff and the Grand Gridiron Classic. COLLEGE MODE puts you in
// charge of a program as head coach: recruiting, AD goals, job security, prestige,
// facilities, and sending your players to the pro draft in a franchise save.
// Career Mode (extras31) plays its college years in the same kind of world.
// =====================================================================
'use strict';
const X30_REG = { NE: 'NORTHEAST', MA: 'MID-ATLANTIC', SE: 'SOUTHEAST', GULF: 'GULF', MW: 'MIDWEST', PL: 'PLAINS', MTN: 'MOUNTAIN', PAC: 'PACIFIC' };
const X30_CONFS = ['ATLANTIC SHORE', 'BIG PRAIRIE', 'MOUNTAIN PACIFIC', 'HEARTLAND'];
// [school, mascot, abbr, c1, c2, region, prestige]
const X30_SCHOOLS = [
  ['Bayport', 'Mariners', 'BAY', '#0b3d91', '#ffd23f', 'MA', 5], ['Calder U.', 'Lions', 'CAL', '#7a0019', '#d8c690', 'NE', 4],
  ['Saltmarsh A&M', 'Herons', 'SAM', '#006a4e', '#f4f0e6', 'SE', 4], ['Harborview St.', 'Gulls', 'HVS', '#1f4e79', '#c0c0c0', 'NE', 3],
  ['Pine Barrens Tech', 'Devils', 'PBT', '#b22222', '#111111', 'MA', 3], ['Cape Lowell', 'Clippers', 'CLC', '#00539b', '#ff8200', 'NE', 2],
  ['Tidewater', 'Crabs', 'TWC', '#d1495b', '#edae49', 'SE', 2], ['Millrace', 'Owls', 'MRC', '#4b3621', '#e0c097', 'MA', 1],
  ['Plainsfield St.', 'Stampede', 'PFS', '#8b0000', '#f5f5dc', 'PL', 5], ['Kearney Tech', 'Engineers', 'KTE', '#333f48', '#ffb81c', 'PL', 4],
  ['Red Mesa', 'Coyotes', 'RMC', '#c1440e', '#2b2b2b', 'PL', 4], ['Ozark St.', 'Hillcats', 'OZS', '#5c2d91', '#f2a900', 'MW', 3],
  ['Cimarron A&M', 'Wranglers', 'CAM', '#6f263d', '#d6d2c4', 'PL', 3], ['Wheatland', 'Harvesters', 'WHL', '#c8a400', '#3b2a1a', 'PL', 2],
  ['Dust Bowl St.', 'Tumbleweeds', 'DBS', '#a67c52', '#3d5a40', 'PL', 2], ['Prairie Tech', 'Burrowers', 'PRT', '#8c6239', '#0f4c81', 'MW', 1],
  ['Silver Valley', 'Prospectors', 'SVU', '#3c5cfc', '#f8d800', 'MTN', 5], ['Cascade St.', 'Ravens', 'CSR', '#101820', '#4fc3f7', 'PAC', 4],
  ['Timberline', 'Lumberjacks', 'TML', '#1f5e2e', '#c8a165', 'PAC', 4], ['Golden Coast', 'Seals', 'GCU', '#00a6d6', '#ffe066', 'PAC', 3],
  ['High Desert', 'Rattlers', 'HDU', '#7a1f1f', '#e6c27a', 'MTN', 3], ['Bristlecone St.', 'Pines', 'BCS', '#2e4a2e', '#f28c28', 'MTN', 2],
  ['Copper Canyon', 'Miners', 'CCM', '#b87333', '#1b1b1b', 'MTN', 2], ['Fog City', 'Sea Lions', 'FCU', '#5f6b73', '#ffcc00', 'PAC', 1],
  ['Lakeshore', 'Muskies', 'LKS', '#006840', '#fcfcfc', 'MW', 5], ['Bayou Tech', 'Gators', 'BTG', '#4b0082', '#ffd700', 'GULF', 4],
  ['Rivermont', 'Ramblers', 'RVM', '#202020', '#f87858', 'SE', 4], ['Delta Christian', 'Crusaders', 'DCC', '#003366', '#c9a227', 'GULF', 3],
  ['Ironton St.', 'Smelters', 'ITS', '#4a4a4a', '#ff6a13', 'MW', 3], ['Canal City', 'Lockkeepers', 'CCL', '#0e5a8a', '#b0b7bc', 'MW', 2],
  ['Palmetto St.', 'Pelicans', 'PSP', '#7c3cbc', '#58d854', 'SE', 2], ['Swamp Hollow', 'Frogs', 'SHF', '#2f6f3e', '#e2d36b', 'GULF', 1],
];
const X30_TROPHIES = ['THE LIGHTHOUSE BELL', 'THE OLD ANCHOR', 'THE MARSH LANTERN', 'THE MILL WHEEL', 'THE GOVERNOR\'S BOOT', 'THE GOLDEN SPUR', 'THE OLD IRON SKILLET', 'THE PRAIRIE PLOW',
  'THE COPPER KETTLE', 'THE TIMBER AXE', 'THE DESERT CANTEEN', 'THE PICK & SHOVEL', 'THE RUSTY LANTERN', 'THE BAYOU PADDLE', 'THE CANAL LOCK', 'THE MUDDY BOOT'];
const X30_BOWLS = ['Golden Gate Citrus Bowl', 'Bluegrass Bowl', 'Desert Mirage Bowl', 'Riverboat Bowl', 'Maple Leaf Bowl', 'Frostbite Bowl', 'Cactus Bowl', 'Pizza Barn Bowl', 'Lumberyard Bowl', 'Corn Palace Bowl'];
const X30_SEMIS = ['Sun Harbor Bowl', 'Evergreen Bowl'];
const X30_CLS = ['FR', 'SO', 'JR', 'SR'];
const X30_DEV = { N: ['NORMAL', 2, 4], I: ['IMPACT', 3, 6], S: ['STAR', 5, 8], E: ['ELITE', 7, 11] };
const X30_KEY = { coach: 'pixelGridiron.college.v1', career: 'pixelGridiron.career.v1' };

function x30Dev(stars) { const r = rnd() + (stars || 3) * 0.04; return r > 1.05 ? 'E' : r > 0.9 ? 'S' : r > 0.62 ? 'I' : 'N'; }
function x30Base(prest) { return 47 + prest * 5.4; }
function x30Stars(n) { n = Math.round(n * 2) / 2; let s = ''; for (let i = 1; i <= 5; i++) s += n >= i ? '★' : n >= i - 0.5 ? '½' : '☆'; return s.replace(/½☆*$/, m => '½' + m.slice(1)); }
function x30Grow(p, gain) {
  // raise the ratings that count for his position until his OVR has grown by `gain`
  const w = OVR_W[p.pos], keys = ATTRS.filter(k => w[k]), target = Math.min(99, p.ovr + gain);
  let guard = 0;
  while (p.ovr < target && guard++ < 200) { const k = pick(keys); if (p.a[k] < 99) p.a[k]++; p.ovr = calcOvr(p.pos, p.a); }
  if (p.ovr > p.pot) p.pot = p.ovr;
}
function x30Player(pos, target, cls) {
  const p = makePlayer(pos, clamp(target, 35, 92), 18 + cls);
  p.cls = cls; p.exp = cls; p.dev = x30Dev(3); p.contract = null; p.pot = clamp(p.ovr + rint(6, 22), p.ovr, 99);
  return p;
}
function x30MkTeam(d, id) {
  const t = { id, city: d[0], name: d[1], abbr: d[2], c1: d[3], c2: d[4], reg: d[5], prest: d[6], conf: Math.floor(id / 8), div: 0,
    roster: [], ps: [], ir: [], coaches: {}, offPB: pick(Object.keys(OFF_PLAYBOOKS)), defPB: pick(Object.keys(DEF_PLAYBOOKS)),
    w: 0, l: 0, t: 0, pf: 0, pa: 0, cw: 0, cl: 0, deadCap: 0, coachDead: 0, streak: '', acad: rint(1, 5), college: true };
  for (const r of ['HC', 'OC', 'DC', 'ST']) t.coaches[r] = makeCoach(r);
  const base = x30Base(t.prest);
  for (const pos in ROSTER_START) {
    const n = ROSTER_START[pos] + (pos === 'K' || pos === 'P' ? 0 : 1);
    for (let k = 0; k < n; k++) {
      const starter = k < STARTERS[pos];
      const cls = starter ? rint(1, 3) : rint(0, 3);
      t.roster.push(x30Player(pos, base + (starter ? 0 : -6 - k * 1.2) + cls * 1.5 + gauss() * 4, cls));
    }
  }
  return t;
}
// ---------- schedule: 5 non-conference weeks, then a 7-game conference round robin ----------
function x30Schedule(W) {
  const S = [], conf = c => [0, 1, 2, 3, 4, 5, 6, 7].map(i => c * 8 + i);
  const pairs = [[[0, 1], [2, 3]], [[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  for (let w = 0; w < 5; w++) {
    const g = [];
    for (const [x, y] of pairs[w]) { const A = conf(x), B = conf(y); for (let i = 0; i < 8; i++) { const a = A[i], b = B[(i + w + 1) % 8]; g.push((i + w) % 2 ? { h: a, a: b } : { h: b, a }); } }
    S.push(g);
  }
  for (let r = 0; r < 7; r++) {
    const g = [];
    for (let c = 0; c < 4; c++) {
      const ids = conf(c), arr = [ids[0]].concat(ids.slice(1).map((_, i) => ids[1 + ((i + r) % 7)]));
      for (let i = 0; i < 4; i++) { const a = arr[i], b = arr[7 - i]; g.push((r + i) % 2 ? { h: a, a: b, cf: 1 } : { h: b, a, cf: 1 }); }
    }
    S.push(g);
  }
  W.sched = S;
}
function x30Rival(W, id) { const r = id % 2 ? id - 1 : id + 1; return W.schools[r]; }
function x30Trophy(id) { return X30_TROPHIES[Math.floor(id / 2)]; }
function x30NewWorld(year) {
  const W = { v: 1, year: year || START_SEASON, week: 1, phase: 'regular', schools: X30_SCHOOLS.map((d, i) => x30MkTeam(d, i)), news: [], hist: [], post: null, champs: {}, recs: [], pipe: 0 };
  x30Schedule(W);
  return W;
}
function x30Team(W, id) { return W.schools[id]; }
function x30User(W) { return W.schools[W.user]; }
function x30Ovr(t) { try { return teamRatings(t).ovr; } catch (e) { return 60; } }
function x30RankScore(W, t) { return t.w * 7 - t.l * 6 + x30Ovr(t) * 0.45 + t.prest * 1.2 + (W.champs[t.conf] === t.id ? 6 : 0); }
function x30Ranks(W) { return W.schools.slice().sort((a, b) => x30RankScore(W, b) - x30RankScore(W, a)); }
function x30RankOf(W, t) { const r = x30Ranks(W).indexOf(t) + 1; return r <= 25 ? r : 0; }
function x30Name(W, t, short) { const r = x30RankOf(W, t); return `${r ? '#' + r + ' ' : ''}${esc(short ? t.abbr : t.city + ' ' + t.name)}`; }
// ---------- results ----------
function x30Record(W, g, hs, as) {
  g.r = { hs, as };
  const H = W.schools[g.h], A = W.schools[g.a], hw = hs > as;
  H.pf += hs; H.pa += as; A.pf += as; A.pa += hs;
  if (hw) { H.w++; A.l++; } else { A.w++; H.l++; }
  if (g.cf) { if (hw) { H.cw++; A.cl++; } else { A.cw++; H.cl++; } }
}
function x30Sim(W, g) { const r = simGame(W.schools[g.h], W.schools[g.a], true, true); x30Record(W, g, r.hs, r.as); return r; }
function x30Games(W) {
  if (W.phase === 'regular') return W.sched[W.week - 1] || [];
  if (W.phase === 'ccg') return W.post.ccg;
  if (W.phase === 'post') return W.post.bowls;
  if (W.phase === 'final') return W.post.final ? [W.post.final] : [];
  return [];
}
function x30UserGame(W) { return x30Games(W).find(g => !g.r && (g.h === W.user || g.a === W.user)) || null; }
function x30GameLabel(W, g) {
  if (!g) return '';
  if (W.phase === 'regular') { const riv = x30Rival(W, W.user); const isR = g.h === riv.id || g.a === riv.id; return `WEEK ${W.week}${g.cf ? ' · CONFERENCE' : ''}${isR ? ' · RIVALRY: ' + x30Trophy(W.user) : ''}`; }
  return g.name || '';
}
function x30ConfTable(W, c) { return W.schools.filter(t => t.conf === c).sort((a, b) => (b.cw - b.cl) - (a.cw - a.cl) || (b.w - b.l) - (a.w - a.l) || x30Ovr(b) - x30Ovr(a)); }
// advance the current phase; `userRes` = { hs, as } for the user's game if it was played live
function x30Advance(W, userRes) {
  const ug = x30UserGame(W);
  if (ug && userRes) x30Record(W, ug, userRes.hs, userRes.as);
  for (const g of x30Games(W)) if (!g.r) x30Sim(W, g);
  if (ug) x30AfterUserGame(W, ug);
  if (W.phase === 'regular') {
    try { if (window.x30WeekHook) window.x30WeekHook(W); } catch (e) { console.warn(e); }
    W.week++;
    if (W.week > 12) {
      W.phase = 'ccg';
      W.post = { ccg: [0, 1, 2, 3].map(c => { const T = x30ConfTable(W, c); return { h: T[0].id, a: T[1].id, conf: c, name: `${X30_CONFS[c]} CHAMPIONSHIP` }; }) };
      W.news.unshift(`Conference title games are set: ${W.post.ccg.map(g => W.schools[g.h].abbr + ' vs ' + W.schools[g.a].abbr).join(', ')}.`);
    }
  } else if (W.phase === 'ccg') {
    for (const g of W.post.ccg) { const win = g.r.hs > g.r.as ? g.h : g.a; W.champs[g.conf] = win; W.news.unshift(`${W.schools[win].city} ${W.schools[win].name} win the ${X30_CONFS[g.conf]} title.`); }
    const R = x30Ranks(W), four = R.slice(0, 4);
    const bowls = [{ h: four[0].id, a: four[3].id, semi: 1, name: X30_SEMIS[0] + ' · PLAYOFF SEMIFINAL' }, { h: four[1].id, a: four[2].id, semi: 1, name: X30_SEMIS[1] + ' · PLAYOFF SEMIFINAL' }];
    const elig = R.slice(4).filter(t => t.w >= 6);
    for (let i = 0; i + 1 < elig.length && i / 2 < X30_BOWLS.length; i += 2) bowls.push({ h: elig[i].id, a: elig[i + 1].id, name: X30_BOWLS[i / 2] });
    W.post.bowls = bowls; W.post.four = four.map(t => t.id); W.phase = 'post';
    W.news.unshift(`PLAYOFF: #1 ${four[0].abbr} vs #4 ${four[3].abbr}, #2 ${four[1].abbr} vs #3 ${four[2].abbr}.`);
  } else if (W.phase === 'post') {
    const s = W.post.bowls.filter(g => g.semi).map(g => g.r.hs > g.r.as ? g.h : g.a);
    W.post.final = { h: s[0], a: s[1], final: 1, name: 'GRAND GRIDIRON CLASSIC · NATIONAL TITLE' };
    W.phase = 'final';
  } else if (W.phase === 'final') {
    const g = W.post.final, win = g.r.hs > g.r.as ? g.h : g.a;
    W.natChamp = win; W.phase = 'done';
    W.news.unshift(`${W.schools[win].city} ${W.schools[win].name} win the Grand Gridiron Classic and the Liberty Cup!`);
    W.hist.unshift({ year: W.year, champ: win, user: W.user, rec: `${x30User(W).w}-${x30User(W).l}` });
  }
}
function x30AfterUserGame(W, g) {
  const u = W.user, won = (g.h === u) === (g.r.hs > g.r.as), opp = W.schools[g.h === u ? g.a : g.h];
  W.news.unshift(`${won ? 'WIN' : 'LOSS'} ${Math.max(g.r.hs, g.r.as)}-${Math.min(g.r.hs, g.r.as)} vs ${opp.city} ${opp.name}.`);
  W.last = { won, opp: opp.id, hs: g.r.hs, as: g.r.as, home: g.h === u };
  try { if (window.x30UserGameHook) window.x30UserGameHook(W, g, won); } catch (e) { console.warn(e); }
}
// ---------- offseason (shared) ----------
function x30Leaving(W) {
  const out = [];
  for (const t of W.schools) {
    for (const p of t.roster) {
      if (p.x31me) continue;
      if (p.cls >= 3) out.push({ p, t, why: 'GRADUATED' });
      else if (p.cls === 2 && (p.ovr >= 76 || (p.ovr >= 70 && rnd() < 0.45))) out.push({ p, t, why: 'DECLARED' });
    }
  }
  return out;
}
function x30Progress(W) {
  const notes = [];
  for (const t of W.schools) for (const p of t.roster) {
    if (p.x31me) continue;
    if (p.fresh) { delete p.fresh; continue; } // this year's freshmen start growing next offseason
    const d = X30_DEV[p.dev] || X30_DEV.N, before = p.ovr;
    const mult = t.id === W.user && W.prog ? 1 + (W.prog.fac.wt - 1) * 0.06 + (W.coach && W.coach.bg === 'dev' ? 0.15 : 0) : 1 + (t.prest - 3) * 0.04;
    x30Grow(p, Math.round(rint(d[1], d[2]) * mult));
    p.cls++; p.age++; p.exp = p.cls; p.devK = true;
    if (t.id === W.user) notes.push({ p, d: p.ovr - before });
  }
  return notes.sort((a, b) => b.d - a.d);
}
function x30Fill(W, t, joined) {
  // walk-ons and freshmen so every school has a full depth chart
  for (const p of joined || []) { p.cls = 0; p.age = 18; p.exp = 0; p.fresh = true; t.roster.push(p); }
  for (const pos in ROSTER_START) {
    const need = ROSTER_START[pos] + (pos === 'K' || pos === 'P' ? 0 : 1);
    while (t.roster.filter(p => p.pos === pos).length < need) { const w = x30Player(pos, x30Base(t.prest) - 9 + gauss() * 4, 0); w.fresh = true; t.roster.push(w); }
  }
}
function x30NewSeason(W) {
  W.year++; W.week = 1; W.phase = 'regular'; W.post = null; W.champs = {}; W.natChamp = null; W.last = null;
  for (const t of W.schools) Object.assign(t, { w: 0, l: 0, t: 0, pf: 0, pa: 0, cw: 0, cl: 0 });
  x30Schedule(W);
  W.news.unshift(`The ${W.year} season kicks off.`);
}
function x30PrestigeDrift(W, t) {
  const playoffW = W.post ? W.post.bowls.filter(g => g.semi && ((g.h === t.id) === (g.r.hs > g.r.as)) && (g.h === t.id || g.a === t.id)).length : 0;
  const sc = t.w - t.l * 0.6 + (W.champs[t.conf] === t.id ? 3 : 0) + playoffW * 2 + (W.natChamp === t.id ? 6 : 0);
  const d = sc >= 12 ? 1 : sc >= 8 ? 0.5 : sc <= 0 ? -1 : sc <= 3 ? -0.5 : 0;
  const before = t.prest; t.prest = clamp(Math.round((t.prest + d) * 2) / 2, 1, 5);
  return t.prest - before;
}

// ---------- sim stat lines (used when a game is simmed, and for the first three quarters of a key-moments game) ----------
function x30SimLine(p, share, edge) {
  const a = p.a, e = 1 + (edge || 0) * 0.02, s = {}, R = (n) => Math.max(0, Math.round(n));
  const pois = m => { let k = 0, L = Math.exp(-Math.max(0, m)), q = 1; do { k++; q *= rnd(); } while (q > L && k < 12); return k - 1; };
  switch (p.pos) {
    case 'QB': s.att = R((30 + gauss() * 5) * share); s.cmp = R(s.att * clamp(0.56 + (a.tha - 60) * 0.008 + gauss() * 0.05, 0.35, 0.82)); s.pyds = R(s.cmp * (10 + (a.thp - 60) * 0.08 + gauss()) * e); s.ptd = pois(s.pyds / 105); s.int = pois(clamp(1.3 - (a.awr - 60) * 0.025, 0.2, 2) * share); s.car = R(clamp(3 + (a.spd - 60) * 0.08 + gauss() * 2, 0, 12) * share); s.rush = R(s.car * clamp(2.5 + (a.spd - 60) * 0.07 + gauss() * 1.5, -1, 9)); s.rutd = s.car ? pois(s.rush / 140) : 0; break;
    case 'RB': s.car = R((17 + gauss() * 4) * share); s.rush = R(s.car * clamp(3.4 + (a.spd + a.agi - 130) * 0.03 + gauss() * 0.8, 1.5, 8) * e); s.rutd = pois(s.rush / 85); s.rec = R(2 * share); s.ryds = R(s.rec * 7); break;
    case 'WR': s.rec = R((4.5 + gauss() * 1.6 + (a.cth - 65) * 0.04) * share); s.ryds = R(s.rec * clamp(12 + (a.spd - 65) * 0.15 + gauss() * 3, 5, 25) * e); s.rtd = pois(s.ryds / 95); break;
    case 'TE': s.rec = R((3 + gauss()) * share); s.ryds = R(s.rec * (10 + gauss() * 2)); s.rtd = pois(s.ryds / 110); s.pbs = R(12 * share); break;
    case 'OL': s.pbs = R(32 * share); s.sa = pois(clamp(1 - (a.blk - 60) * 0.03, 0.05, 1.6) * share); break;
    case 'DL': s.tkl = R((3 + gauss()) * share); s.sack = pois(clamp(0.4 + (a.prs - 60) * 0.03, 0.05, 1.6) * share); s.qbp = R((2 + (a.prs - 60) * 0.05) * share); break;
    case 'LB': s.tkl = R((6.5 + gauss() * 1.5 + (a.tck - 65) * 0.05) * share); s.sack = pois(0.35 * share); s.pd = pois(0.4 * share); s.dint = pois(0.08 * share); break;
    case 'CB': case 'S': s.tkl = R((4 + gauss()) * share); s.pd = pois(clamp(0.7 + (a.cov - 65) * 0.03, 0.1, 2) * share); s.dint = pois(clamp(0.2 + (a.cov - 65) * 0.012, 0.03, 0.6) * share); break;
    case 'K': s.fgm = R(clamp(1.6 + gauss(), 0, 4) * share); s.fgx = pois(clamp(0.6 - (a.kac - 60) * 0.02, 0.05, 1) * share); s.xp = R(3 * share); break;
    case 'P': s.pnt = R(4 * share); s.i20 = Math.min(s.pnt, pois(clamp(1.1 + (a.kac - 60) * 0.03, 0.2, 2.5) * share)); break;
  }
  return s;
}
function x30AddLine(dst, src) { for (const k in src) if (typeof src[k] === 'number') dst[k] = (dst[k] || 0) + src[k]; return dst; }
function x30LineTxt(s) {
  if (!s) return '';
  const o = [];
  if (s.att) o.push(`${s.cmp || 0}/${s.att}, ${s.pyds || 0} YDS, ${s.ptd || 0} TD, ${s.int || 0} INT`);
  if (s.car) o.push(`${s.car} CAR, ${s.rush || 0} YDS${s.rutd ? ', ' + s.rutd + ' TD' : ''}`);
  if (s.rec) o.push(`${s.rec} REC, ${s.ryds || 0} YDS${s.rtd ? ', ' + s.rtd + ' TD' : ''}`);
  if (s.tkl || s.sack || s.dint || s.pd) o.push(`${s.tkl || 0} TKL${s.sack ? ', ' + s.sack + ' SACK' : ''}${s.pd ? ', ' + s.pd + ' PD' : ''}${s.dint ? ', ' + s.dint + ' INT' : ''}`);
  if (s.pbs != null && !s.rec) o.push(`${s.sa || 0} SACKS ALLOWED`);
  if (s.fgm != null || s.fgx) o.push(`${s.fgm || 0}/${(s.fgm || 0) + (s.fgx || 0)} FG${s.xp ? ', ' + s.xp + ' XP' : ''}`);
  if (s.pnt) o.push(`${s.pnt} PUNTS${s.i20 ? ', ' + s.i20 + ' INSIDE 20' : ''}`);
  return o.join(' · ') || 'NO STATS';
}

// ---------- playing a game in the engine ----------
// mode: 'full' (four 2-minute quarters) or 'q4' (the first three quarters are simulated; you play the 4th)
function x30Kickoff(W, g, mode, done) {
  const H = W.schools[g.h], A = W.schools[g.a], side = g.h === W.user ? 'home' : 'away';
  const opts = { home: H, away: A, userSide: side, qlen: mode === 'q4' ? 180 : 120, difficulty: W.diff || 0, exhibition: true, x30: true,
    homeOff: H.offPB, homeDef: H.defPB, awayOff: A.offPB, awayDef: A.defPB, light: 'night',
    onEnd: (res) => {
      // a game ends once: a second FINISH click on a stale match must not replay its result
      if (opts.ended) return; opts.ended = true;
      let hs = res.home, as = res.away, ot = false;
      if (hs === as) { ot = true; if (rnd() < 0.5) hs += 3; else as += 3; }
      try { done({ hs, as, ot, stats: res.stats || {}, pre }); } catch (e) { console.warn(e); x30Show(); }
    } };
  let pre = null;
  if (mode === 'q4') {
    const r = simGame(H, A, true, true), us0 = side === 'home' ? r.hs : r.as, them0 = side === 'home' ? r.as : r.hs;
    const snap = v => [0, 3, 6, 7, 10, 13, 14, 17, 20, 21, 24, 27, 28, 31, 34, 35, 38, 41, 42, 45, 48, 49].reduce((b, x) => Math.abs(x - v) < Math.abs(b - v) ? x : b, 0);
    const us = snap(us0 * 0.72), them = snap(them0 * 0.72);
    pre = { us, them };
    opts.scenario = { id: 'x30', n: g.name ? 'KEY MOMENTS' : 'THE 4TH QUARTER', d: `${x30GameLabel(W, g) || 'Game'}: 4th quarter, ${us}-${them}`, side: us <= them ? 'off' : 'def', us, them, clock: 180, los: 25, to: 3 };
  }
  window.LEAGUE = null; closeModal(); SFX.init();
  startMatch(opts);
  // Career: the player's simulated first three quarters go into the game's own stats, so the box score,
  // the final screen, the live grade and the saved stat line all cover the whole game, not just the 4th
  if (pre) try {
    const C = window.X31C, p = C && X30UI.mode === 'career' ? (C.stage === 'college' ? x31Me() : C.p) : null;
    const share = !p || p.inj ? 0 : C.stage === 'college' ? (x31Starter(C) ? 0.72 : 0.1) : 0.72;
    if (p && share && M && M.stats) {
      const line = x30SimLine(p, share), s = M.stats[p.id] || (M.stats[p.id] = { p, tm: null });
      x30AddLine(s, line); pre.seeded = true; pre.line = line;
    }
  } catch (e) { console.warn('x30 q4 stats', e); }
}
// no "TRY AGAIN" on the final screen for college games: the result counts
const _x30RefreshFinal = xRefreshFinal;
xRefreshFinal = function () {
  _x30RefreshFinal.apply(this, arguments);
  try { if (M && M.opts && M.opts.x30) { const r = document.querySelector('#final [data-act="xScRetry"]'); if (r) r.remove(); const nb = document.querySelector('#final [data-act="finishGame"]'); if (nb) nb.textContent = 'CONTINUE ▶'; } } catch (e) { }
};

// ---------- the college screen (shared by College Mode and Career Mode) ----------
const X30UI = { tab: 'home', mode: 'coach', W: null };
(function () {
  const s = document.createElement('section'); s.id = 'x30'; s.className = 'screen';
  s.innerHTML = '<div id="x30Top" class="x30top"></div><nav id="x30Nav" class="x30nav"></nav><div id="x30Body" class="x30body"></div>';
  document.body.insertBefore(s, document.getElementById('game'));
})();
function x30Show(tab) { if (tab) X30UI.tab = tab; screen('x30'); x30Render(); }
function x30Render() {
  if (X30UI.mode === 'career' && window.x31Render) return x31Render();
  const W = X30UI.W; if (!W) return showTitle();
  const u = x30User(W), C = W.coach;
  $('#x30Top').innerHTML = `<div class="x30team">${teamChip(u, true)}<div><div class="x30tn">${esc(u.city)} ${esc(u.name)}</div>
    <div class="x30sub"><span class="x30badge">COLLEGE MODE</span> ${u.w}-${u.l} · ${W.year} · ${x30PhaseTxt(W)} · ${x30Stars(u.prest)}</div></div></div>
    <div class="x30coach"><b>COACH ${esc(C.fn)} ${esc(C.ln)}</b><br><small>LV ${C.lvl} · JOB SECURITY <span class="${C.sec >= 50 ? 'pos' : C.sec >= 25 ? '' : 'neg'}">${C.sec}</span></small></div>
    <div class="x30btns"><button class="btn sm" data-act="help">?</button><button class="btn sm" data-act="x30Quit">SAVE & EXIT</button></div>`;
  const tabs = [['home', 'HOME'], ['roster', 'ROSTER'], ['recruit', 'RECRUITING'], ['sched', 'SCHEDULE'], ['stand', 'STANDINGS'], ['program', 'PROGRAM']];
  $('#x30Nav').innerHTML = tabs.map(([k, n]) => `<button class="tab ${X30UI.tab === k ? 'on' : ''}" data-act="x30Tab" data-t="${k}">${n}</button>`).join('');
  const f = { home: x30HomeHtml, roster: x30RosterHtml, recruit: x30RecruitHtml, sched: x30SchedHtml, stand: x30StandHtml, program: x30ProgramHtml }[X30UI.tab] || x30HomeHtml;
  $('#x30Body').innerHTML = f(W);
}
function x30PhaseTxt(W) { return W.phase === 'regular' ? `WEEK ${W.week} OF 12` : W.phase === 'ccg' ? 'CONFERENCE TITLE GAMES' : W.phase === 'post' ? 'BOWL SEASON' : W.phase === 'final' ? 'NATIONAL TITLE GAME' : 'OFFSEASON'; }
function x30GameCard(W, g) {
  if (!g) return '';
  const u = W.user, opp = W.schools[g.h === u ? g.a : g.h], home = g.h === u;
  const stakes = [];
  if (W.phase === 'regular') {
    const ut = x30User(W);
    if (x30Rival(W, u).id === opp.id) stakes.push(`RIVALRY: ${x30Trophy(u)} is on the line`);
    if (ut.w === 5) stakes.push('A win makes you bowl eligible');
    if (x30RankOf(W, opp)) stakes.push(`Beat a ranked team (#${x30RankOf(W, opp)})`);
    if (g.cf) stakes.push('Conference game: counts toward the title race');
  } else if (g.final) stakes.push('Win the Liberty Cup and the national title');
  else if (g.semi) stakes.push('Win and play for the national title');
  else stakes.push(g.name);
  return `<div class="panel x30next"><h3>${esc(x30GameLabel(W, g))}</h3>
    <div class="x30vs">${teamChip(x30User(W), true)} <b>${home ? 'VS' : '@'}</b> ${teamChip(opp, true)} <span>${x30Name(W, opp)} <small class="muted">(${opp.w}-${opp.l}) · OVR ${x30Ovr(opp)} vs your ${x30Ovr(x30User(W))}</small></span></div>
    <div class="x30stakes">${stakes.map(s => `<div>▶ ${esc(s)}</div>`).join('')}</div>
    <div class="center"><button class="btn big" data-act="x30Play" data-m="full">PLAY FULL GAME ▶</button><button class="btn" data-act="x30Play" data-m="q4">PLAY THE 4TH QUARTER</button><button class="btn" data-act="x30Play" data-m="sim">SIM GAME</button></div></div>`;
}
function x30HomeHtml(W) {
  const g = x30UserGame(W), C = W.coach, u = x30User(W);
  let main;
  if (W.phase === 'done' || W.phase === 'off') main = x30OffHtml(W);
  else if (g) main = x30GameCard(W, g);
  else main = `<div class="panel"><h3>${x30PhaseTxt(W)}</h3><p>${W.phase === 'post' || W.phase === 'final' ? 'Your season is over. Watch the rest of the postseason play out.' : 'You are not in this round.'}</p><div class="center"><button class="btn big" data-act="x30Play" data-m="sim">SIM ${W.phase === 'final' ? 'THE TITLE GAME' : 'THIS ROUND'} ▶</button></div></div>`;
  const goals = (W.goals || []).map(x => `<div class="goal"><span>${esc(x30GoalTxt(W, x))}</span><b class="${x30GoalMet(W, x) ? 'pos' : 'muted'}">${x30GoalMet(W, x) ? '✔' : '…'}</b></div>`).join('');
  const commits = W.recs.filter(r => r.rec.commit === W.user).length;
  return `<div class="homegrid"><div>${main}
    <div class="panel"><h3>NEWS</h3>${W.news.slice(0, 10).map(n => `<div class="small x30news">${esc(n)}</div>`).join('')}</div></div>
    <div><div class="panel"><h3>ATHLETIC DIRECTOR'S GOALS</h3>${goals}<p class="small muted">Miss them and your job security drops. Below 15 at the end of a season, you're fired.</p></div>
    <div class="panel"><h3>RECRUITING</h3><p>${commits} commit${commits === 1 ? '' : 's'} · ${W.rp} points left this week</p><div class="center"><button class="btn xs" data-act="x30Tab" data-t="recruit">RECRUITING BOARD ▶</button></div></div>
    <div class="panel"><h3>TOP 10</h3>${x30Ranks(W).slice(0, 10).map((t, i) => `<div class="small ${t.id === W.user ? 'y' : ''}">${i + 1}. ${teamChip(t)} ${esc(t.city)} ${t.w}-${t.l}</div>`).join('')}</div></div></div>`;
}
function x30RosterHtml(W) {
  const u = x30User(W), rows = u.roster.slice().sort((a, b) => POS_LIST.indexOf(a.pos) - POS_LIST.indexOf(b.pos) || b.ovr - a.ovr);
  return `<div class="panel"><h3>ROSTER · ${u.roster.length} PLAYERS · TEAM OVR ${x30Ovr(u)}</h3><p class="small muted">Dev traits show after a player's first season. Seniors graduate and top juniors may leave for the pro draft.</p>
    <table class="tbl rows"><tr><th>NAME</th><th>POS</th><th>CLASS</th><th>OVR</th><th>DEV</th><th>STARS</th></tr>
    ${rows.map(p => `<tr><td>${esc(p.fn)} ${esc(p.ln)}${p.x31me ? ' <span class="x30badge">YOU</span>' : ''}</td><td>${p.pos}</td><td>${X30_CLS[p.cls] || 'SR'}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td>${p.devK ? X30_DEV[p.dev][0] : '?'}</td><td class="small">${p.stars ? x30Stars(p.stars) : ''}</td></tr>`).join('')}</table></div>`;
}
function x30SchedHtml(W) {
  const u = W.user, row = (lbl, g) => {
    if (!g) return '';
    const opp = W.schools[g.h === u ? g.a : g.h], res = g.r ? ((g.h === u) === (g.r.hs > g.r.as) ? '<b class="pos">W</b>' : '<b class="neg">L</b>') + ` ${Math.max(g.r.hs, g.r.as)}-${Math.min(g.r.hs, g.r.as)}` : '';
    return `<tr><td>${lbl}</td><td>${g.h === u ? 'VS' : '@'} ${teamChip(opp)} ${x30Name(W, opp)}${x30Rival(W, u).id === opp.id ? ' <small class="y">RIVAL</small>' : ''}</td><td>${res}</td></tr>`;
  };
  let h = W.sched.map((wk, i) => row('WK ' + (i + 1), wk.find(g => g.h === u || g.a === u))).join('');
  if (W.post) {
    if (W.post.ccg) h += row('CONF', W.post.ccg.find(g => g.h === u || g.a === u));
    if (W.post.bowls) h += row('BOWL', W.post.bowls.find(g => g.h === u || g.a === u));
    if (W.post.final) h += row('TITLE', [W.post.final].find(g => g.h === u || g.a === u));
  }
  const hist = W.hist.slice(0, 10).map(x => `<div class="small">${x.year}: champion ${esc(W.schools[x.champ].city)}${x.rec ? ` · you went ${x.rec}` : ''}</div>`).join('');
  return `<div class="homegrid"><div class="panel"><h3>${W.year} SCHEDULE</h3><table class="tbl">${h}</table></div><div class="panel"><h3>PAST CHAMPIONS</h3>${hist || '<p class="muted">None yet.</p>'}</div></div>`;
}
function x30StandHtml(W) {
  const conf = c => `<div class="panel"><h3>${X30_CONFS[c]}</h3><table class="tbl"><tr><th>TEAM</th><th>CONF</th><th>ALL</th><th>OVR</th></tr>${x30ConfTable(W, c).map(t => `<tr class="${t.id === W.user ? 'x30me' : ''}"><td>${teamChip(t)} ${x30Name(W, t)}${W.champs[c] === t.id ? ' 🏆' : ''}</td><td>${t.cw}-${t.cl}</td><td>${t.w}-${t.l}</td><td>${x30Ovr(t)}</td></tr>`).join('')}</table></div>`;
  return `<div class="x30grid2">${[0, 1, 2, 3].map(conf).join('')}</div>`;
}
// ---------- the season flow from the HOME tab ----------
function x30PlayUser(mode) {
  const W = X30UI.W, g = x30UserGame(W);
  if (!g || mode === 'sim') { x30Advance(W); x30AfterAdvance(); return; }
  x30Kickoff(W, g, mode, (res) => { x30Advance(W, { hs: res.hs, as: res.as }); x30AfterAdvance(res.ot ? 'Tied after regulation: decided in overtime.' : ''); });
}
function x30AfterAdvance(note) {
  const W = X30UI.W;
  if (W.phase === 'done') x30SeasonEnd(W);
  x30Save(); x30Show('home');
  if (W.last && note !== null) { const L = W.last; toast(`${L.won ? 'WIN' : 'LOSS'} ${Math.max(L.hs, L.as)}-${Math.min(L.hs, L.as)}${note ? ' · ' + note : ''}`, !L.won); W.last = null; }
}

// =====================================================================
// COLLEGE MODE: coach, recruiting, program
// =====================================================================
const X30_BG = { rec: ['RECRUITER', '+15% recruiting points every week'], dev: ['DEVELOPER', 'Players improve 15% faster'], mot: ['MOTIVATOR', 'Your team plays with a small edge in every game'], build: ['PROGRAM BUILDER', 'Facility upgrades cost 25% less'], tac: ['TACTICIAN', 'Simulated games lean your way'] };
const X30_PRI = { PT: 'PLAYING TIME', PROX: 'CLOSE TO HOME', PRES: 'PROGRAM PRESTIGE', CONT: 'CHAMPIONSHIP CONTENDER', FAC: 'FACILITIES', NIL: 'NIL MONEY', ACAD: 'ACADEMICS', PRO: 'PRO POTENTIAL' };
const X30_GV = { 'A+': 0.3, A: 0.2, B: 0.1, C: 0, D: -0.15, F: -0.3 };
function x30Grade(v) { return v >= 5 ? 'A+' : v >= 4 ? 'A' : v >= 3 ? 'B' : v >= 2 ? 'C' : v >= 1 ? 'D' : 'F'; }
function x30Pitch(W, k, r) {
  const u = x30User(W), P = W.prog;
  switch (k) {
    case 'PRES': return x30Grade(u.prest);
    case 'PT': { const better = u.roster.filter(p => p.pos === r.pos && p.cls < 3 && p.ovr >= r.ovr + 6).length; return x30Grade(5 - Math.max(0, better - (STARTERS[r.pos] - 1)) * 1.2); }
    case 'PROX': return r.rec.reg === u.reg ? 'A+' : W.schools.some(t => t.conf === u.conf && t.reg === r.rec.reg) ? 'B' : 'D';
    case 'CONT': { const w = W.week <= 3 && W.lastW != null ? W.lastW : u.w; return x30Grade(w >= 10 ? 5 : w >= 8 ? 4 : w >= 6 ? 3 : w >= 4 ? 2 : 1); }
    case 'FAC': return x30Grade((P.fac.stad + P.fac.wt + P.fac.prac) / 3);
    case 'NIL': return x30Grade(clamp(P.wallet / 4, 0.5, 5));
    case 'ACAD': return x30Grade(u.acad);
    case 'PRO': return x30Grade(W.pipe >= 10 ? 5 : W.pipe >= 6 ? 4 : W.pipe >= 3 ? 3 : W.pipe >= 1 ? 2 : 1);
  }
  return 'C';
}
function x30Mult(W, r) {
  const u = x30User(W), g = r.rec.deal.reduce((s, k) => s + X30_GV[x30Pitch(W, k, r)], 0);
  return (1 + g) * clamp(Math.sqrt((u.prest + 0.6) / r.rec.stars), 0.5, 1.35);
}
function x30Recruits(W) {
  const pool = ['QB', 'RB', 'WR', 'WR', 'TE', 'OL', 'OL', 'OL', 'DL', 'DL', 'LB', 'LB', 'CB', 'CB', 'S', 'S', 'WR', 'DL', 'K', 'P'];
  const regs = Object.keys(X30_REG), out = [];
  for (let i = 0; i < 140; i++) {
    const stars = i < 8 ? 5 : i < 36 ? 4 : i < 90 ? 3 : 2;
    const pos = pool[i % pool.length === 18 || i % pool.length === 19 ? (rnd() < 0.5 ? 18 : 19) : Math.floor(rnd() * 18)];
    const p = makePlayer(pos, clamp([0, 0, 47, 53, 59, 65][stars] + gauss() * 3, 38, 76), 17);
    p.dev = x30Dev(stars); p.pot = clamp(p.ovr + rint(12, 26) + (stars - 3) * 2, p.ovr, 99); p.stars = stars; p.cls = -1; p.contract = null;
    // the CPU school leading for him: prestige close to his star rating
    const cand = W.schools.filter(t => t.id !== W.user).map(t => ({ t, w: Math.exp(-Math.abs(t.prest - stars) * 1.1) * (0.5 + rnd()) })).sort((a, b) => b.w - a.w);
    const ks = Object.keys(X30_PRI), d1 = pick(ks); let d2 = pick(ks); while (d2 === d1) d2 = pick(ks);
    p.rec = { stars, reg: pick(regs), deal: [d1, d2], int: rint(0, 12), top: cand[0].t.id, topInt: rint(5, 25), off: false, sc: 0, commit: null, tgt: false };
    out.push(p);
  }
  return out;
}
function x30RecruitView(W, r) { const sc = r.rec.sc; return sc ? `${r.ovr}` : `${clamp(r.ovr - 6, 30, 99)}-${clamp(r.ovr + 6, 30, 99)}`; }
function x30RecruitTick(W) {
  // CPU schools keep recruiting; recruits commit once a school is clearly ahead
  for (const r of W.recs) {
    const R = r.rec; if (R.commit != null) continue;
    const top = W.schools[R.top];
    R.topInt += 2.5 + top.prest * 1.1 + rnd() * 3.5;
    if (R.off && R.int >= 100 && R.int >= R.topInt + 8) { R.commit = W.user; W.news.unshift(`COMMIT! ${x30Stars(R.stars)} ${r.pos} ${r.fn} ${r.ln} commits to ${x30User(W).city}.`); }
    else if (R.topInt >= 100 && R.topInt > R.int + 4) { R.commit = R.top; if (R.tgt || R.off) W.news.unshift(`${r.pos} ${r.fn} ${r.ln} commits to ${top.city}. You lost him.`); }
  }
  W.rp = x30Points(W); W.visits = 0;
}
function x30Points(W) { const C = W.coach; return Math.round((55 + (C.lvl - 1) * 5) * (C.bg === 'rec' ? 1.15 : 1)); }
function x30RecruitHtml(W) {
  const F = X30UI.rf || (X30UI.rf = { pos: 'ALL', show: 'all' });
  const offers = W.recs.filter(r => r.rec.off && r.rec.commit == null).length;
  let list = W.recs.filter(r => F.show === 'mine' ? (r.rec.tgt || r.rec.off || r.rec.commit === W.user) : F.show === 'open' ? r.rec.commit == null : true);
  if (F.pos !== 'ALL') list = list.filter(r => r.pos === F.pos);
  list = list.slice(0, 80);
  const commits = W.recs.filter(r => r.rec.commit === W.user);
  const chips = ['ALL'].concat(POS_LIST).map(x => `<button class="pchip ${F.pos === x ? 'on' : ''}" data-act="x30RF" data-k="pos" data-v="${x}">${x}</button>`).join('');
  const shows = [['all', 'EVERYONE'], ['open', 'UNCOMMITTED'], ['mine', 'MY BOARD']].map(([k, n]) => `<button class="pchip ${F.show === k ? 'on' : ''}" data-act="x30RF" data-k="show" data-v="${k}">${n}</button>`).join('');
  const locked = W.phase === 'done' || W.phase === 'off';
  return `<div class="panel"><h3>RECRUITING · CLASS OF ${W.year + 1}</h3>
    <p><b class="y">${W.rp}</b> points left this week · ${3 - (W.visits || 0)} home visits left · ${offers} open offers (max 25) · <b>${commits.length}</b> commits</p>
    <p class="small muted">CALL (3 pts) and HOME VISIT (15 pts) raise interest. You must OFFER a scholarship before he can commit to you. SCOUT (6 pts) shows his real rating and dev trait. Your pitch grades on each recruit's two priorities speed things up. Points reset every week.</p>
    ${locked ? '<p class="y">Signing Day is in the offseason. Your commits join the team when the new season starts.</p>' : ''}
    <div class="filters">${shows}</div><div class="filters">${chips}</div>
    <table class="tbl rows"><tr><th>RECRUIT</th><th>POS</th><th>★</th><th>OVR</th><th>REGION</th><th>PRIORITIES (YOUR GRADE)</th><th>INTEREST</th><th>LEADER</th><th></th></tr>
    ${list.map(r => { const R = r.rec, done = R.commit != null, top = W.schools[R.top];
      return `<tr class="${R.commit === W.user ? 'x30me' : done ? 'x30gone' : ''}"><td>${R.tgt ? '<b class="y">●</b> ' : ''}${esc(r.fn)} ${esc(r.ln)}${R.sc ? ` <small class="muted">${X30_DEV[r.dev][0]}</small>` : ''}</td><td>${r.pos}</td><td class="small">${x30Stars(R.stars)}</td><td>${x30RecruitView(W, r)}</td><td class="small">${X30_REG[R.reg]}</td>
      <td class="small">${R.deal.map(k => `${X30_PRI[k]} <b>${x30Pitch(W, k, r)}</b>`).join('<br>')}</td>
      <td><div class="x30bar"><i style="width:${clamp(R.int, 0, 100)}%"></i></div><small>${Math.round(R.int)}</small></td>
      <td class="small">${done ? (R.commit === W.user ? '<b class="pos">YOURS</b>' : 'SIGNED ' + esc(W.schools[R.commit].abbr)) : `${esc(top.abbr)} ${Math.round(R.topInt)}`}</td>
      <td>${done || locked ? '' : `<button class="btn xs" data-act="x30R" data-k="call" data-id="${r.id}">CALL</button> <button class="btn xs" data-act="x30R" data-k="visit" data-id="${r.id}">VISIT</button> ${R.off ? '' : `<button class="btn xs" data-act="x30R" data-k="offer" data-id="${r.id}">OFFER</button>`} ${R.sc ? '' : `<button class="btn xs" data-act="x30R" data-k="scout" data-id="${r.id}">SCOUT</button>`} <button class="btn xs" data-act="x30R" data-k="tgt" data-id="${r.id}">${R.tgt ? '−' : '+'}BOARD</button>`}</td></tr>`; }).join('')}</table></div>`;
}
function x30RecruitAct(k, id) {
  const W = X30UI.W, r = W.recs.find(x => x.id === +id); if (!r || r.rec.commit != null) return;
  const R = r.rec, m = x30Mult(W, r);
  if (k === 'tgt') { R.tgt = !R.tgt; return true; }
  if (k === 'offer') { if (W.recs.filter(x => x.rec.off && x.rec.commit == null).length >= 25) return toast('25 open offers is the limit.', true); R.off = true; R.tgt = true; R.int += 8 * m; return true; }
  const cost = { call: 3, visit: 15, scout: 6 }[k];
  if (W.rp < cost) return toast('Not enough recruiting points this week.', true);
  if (k === 'visit' && (W.visits || 0) >= 3) return toast('Only 3 home visits a week.', true);
  W.rp -= cost;
  if (k === 'call') R.int += 5 * m;
  if (k === 'visit') { R.int += 15 * m; W.visits = (W.visits || 0) + 1; }
  if (k === 'scout') { R.sc = 1; r.devK = true; }
  R.tgt = true;
  if (R.off && R.int >= 100 && R.int >= R.topInt + 8) { R.commit = W.user; W.news.unshift(`COMMIT! ${x30Stars(R.stars)} ${r.pos} ${r.fn} ${r.ln} commits to ${x30User(W).city}.`); toast(`${r.fn} ${r.ln} commits!`); }
  return true;
}
// ---------- program: AD goals, facilities, job security ----------
function x30Goals(W) {
  const u = x30User(W), g = [{ k: 'wins', n: Math.round(3 + u.prest * 1.3) }, { k: 'rival' }];
  if (u.prest >= 2) g.push({ k: 'bowl' }); if (u.prest >= 4) g.push({ k: 'conf' });
  W.goals = g;
}
function x30GoalTxt(W, x) {
  const u = x30User(W);
  return x.k === 'wins' ? `Win ${x.n} games (${u.w}/${x.n})` : x.k === 'rival' ? `Beat ${x30Rival(W, W.user).city} for ${x30Trophy(W.user)}` : x.k === 'bowl' ? 'Reach a bowl game (6 wins)' : 'Win the conference';
}
function x30GoalMet(W, x) {
  const u = x30User(W), riv = x30Rival(W, W.user).id;
  if (x.k === 'wins') return u.w >= x.n;
  if (x.k === 'rival') return W.sched.some(wk => wk.some(g => g.r && ((g.h === u.id && g.a === riv && g.r.hs > g.r.as) || (g.a === u.id && g.h === riv && g.r.as > g.r.hs))));
  if (x.k === 'bowl') return !!(W.post && W.post.bowls && W.post.bowls.some(g => g.h === u.id || g.a === u.id));
  if (x.k === 'conf') return W.champs[u.conf] === u.id;
  return false;
}
function x30FacCost(W, k) { const lv = W.prog.fac[k]; return round2(1.5 * lv * lv * (W.coach.bg === 'build' ? 0.75 : 1)); }
function x30ProgramHtml(W) {
  const P = W.prog, u = x30User(W), C = W.coach;
  const fac = [['stad', 'STADIUM', 'Louder home crowd and more booster money'], ['wt', 'WEIGHT ROOM', 'Your players improve faster'], ['prac', 'PRACTICE FACILITY', 'Better FACILITIES pitch grade for recruits']];
  return `<div class="homegrid"><div><div class="panel"><h3>${esc(u.city)} ${esc(u.name)} · ${x30Stars(u.prest)}</h3>
    <p>BOOSTER WALLET <b class="y">${money(P.wallet)}</b> · ACADEMICS <b>${x30Grade(u.acad)}</b> · PRO PIPELINE <b>${W.pipe}</b> players sent to the pros</p>
    ${fac.map(([k, n, d]) => `<div class="goal"><span><b>${n}</b> LV ${P.fac[k]}/5<br><small class="muted">${d}</small></span>${P.fac[k] < 5 ? `<button class="btn xs" data-act="x30Fac" data-k="${k}">UPGRADE ${money(x30FacCost(W, k))}</button>` : '<b class="pos">MAX</b>'}</div>`).join('')}
    <p class="small muted">Boosters pay out at the end of every season: more for wins, titles and a bigger stadium.</p></div>
    <div class="panel"><h3>RIVALRY</h3><p>${teamChip(x30Rival(W, W.user))} ${esc(x30Rival(W, W.user).city)} · ${x30Trophy(W.user)}</p></div></div>
    <div><div class="panel"><h3>COACH ${esc(C.fn)} ${esc(C.ln)}</h3><p>${X30_BG[C.bg][0]}: ${X30_BG[C.bg][1]}</p>
    <p>LEVEL ${C.lvl} · XP ${C.xp} · CAREER ${C.w}-${C.l} · TITLES ${C.titles}</p><p>JOB SECURITY ${C.sec}/100</p>
    ${C.legend ? `<p class="y">${esc(C.legend)}</p>` : ''}
    <p class="small muted">XP: 100 a win, 300 a bowl win, 500 a conference title, 1,000 a national title. Each level adds 5 recruiting points a week.</p></div>
    <div class="panel"><h3>SEND PLAYERS TO THE PROS</h3><p class="small">In the offseason, players leaving your program can be added to the draft class of one of your Franchise saves, so your franchise team can draft the players you coached.</p></div></div></div>`;
}
// ---------- end of season and the offseason steps ----------
function x30SeasonEnd(W) {
  if (W.phase !== 'done' || !W.coach || X30UI.mode !== 'coach') return;
  const u = x30User(W), C = W.coach;
  const met = W.goals.filter(x => x30GoalMet(W, x)).length, miss = W.goals.length - met;
  const bowlWin = W.post.bowls.some(g => (g.h === u.id || g.a === u.id) && ((g.h === u.id) === (g.r.hs > g.r.as)));
  const xp = u.w * 100 + (bowlWin ? 300 : 0) + (W.champs[u.conf] === u.id ? 500 : 0) + (W.natChamp === u.id ? 1000 : 0);
  const dSec = met * 12 - miss * 15 + (W.natChamp === u.id ? 25 : 0);
  C.sec = clamp(C.sec + dSec, 0, 100); C.xp += xp; C.lvl = 1 + Math.floor(C.xp / 1500); C.w += u.w; C.l += u.l; if (W.natChamp === u.id) C.titles++;
  const dPres = {}; for (const t of W.schools) dPres[t.id] = x30PrestigeDrift(W, t);
  const income = round2(2 + u.prest * 1.2 + u.w * 0.35 + (W.champs[u.conf] === u.id ? 2 : 0) + (W.natChamp === u.id ? 5 : 0) + (W.prog.fac.stad - 1) * 0.8);
  W.prog.wallet = round2(W.prog.wallet + income); W.lastW = u.w;
  W.review = { met, miss, dSec, xp, income, dPres: dPres[u.id], fired: C.sec < 15 };
  W.phase = 'off'; W.offStep = 'review';
}
function x30OffHtml(W) {
  const R = W.review || {}, u = x30User(W), s = W.offStep;
  if (s === 'review') {
    return `<div class="panel x30next"><h3>${W.year} SEASON REVIEW</h3>
      <p>${esc(u.city)} went <b>${u.w}-${u.l}</b>.${W.natChamp === u.id ? ' <b class="y">NATIONAL CHAMPIONS!</b>' : ''}${W.champs[u.conf] === u.id ? ' Conference champions.' : ''}</p>
      ${W.goals.map(x => `<div class="goal"><span>${esc(x30GoalTxt(W, x))}</span><b class="${x30GoalMet(W, x) ? 'pos' : 'neg'}">${x30GoalMet(W, x) ? 'MET' : 'MISSED'}</b></div>`).join('')}
      <p>JOB SECURITY ${R.dSec >= 0 ? '+' : ''}${R.dSec} → <b>${W.coach.sec}</b> · PRESTIGE ${R.dPres > 0 ? '<b class="pos">UP</b>' : R.dPres < 0 ? '<b class="neg">DOWN</b>' : 'HOLDS'} ${x30Stars(u.prest)} · +${R.xp} XP · BOOSTERS +${money(R.income)}</p>
      ${R.fired ? `<p class="neg"><b>The athletic director has fired you.</b></p><div class="center"><button class="btn big" data-act="x30Fired">FIND A NEW JOB ▶</button></div>` : '<div class="center"><button class="btn big" data-act="x30Off" data-s="leaving">NEXT: PLAYERS LEAVING ▶</button></div>'}</div>`;
  }
  if (s === 'leaving') {
    const L = W.leaving || (W.leaving = x30Leaving(W).filter(x => x.t.id === W.user).map(x => ({ id: x.p.id, why: x.why })));
    const ps = L.map(x => ({ x, p: u.roster.find(p => p.id === x.id) })).filter(o => o.p);
    return `<div class="panel x30next"><h3>PLAYERS LEAVING</h3>
      <table class="tbl"><tr><th>NAME</th><th>POS</th><th>OVR</th><th></th></tr>${ps.map(({ x, p }) => `<tr><td>${esc(p.fn)} ${esc(p.ln)}</td><td>${p.pos}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td class="small">${x.why}</td></tr>`).join('') || '<tr><td>Nobody.</td></tr>'}</table>
      ${W.sent ? `<p class="pos">Sent ${W.sent} players to the draft class in franchise slot ${W.sentSlot}.</p>` : `<p class="small">Send the ones with OVR 58+ to the pro draft class in one of your Franchise saves:</p><div class="center">${slotNums().map(n => { const m = slotsMeta()[n]; return m ? `<button class="btn xs" data-act="x30Send" data-n="${n}">SLOT ${n}: ${esc(m.abbr || 'FRANCHISE')}</button>` : ''; }).join('') || '<span class="muted">No franchise saves yet.</span>'}</div>`}
      <div class="center"><button class="btn big" data-act="x30Off" data-s="signing">NEXT: SIGNING DAY ▶</button></div></div>`;
  }
  if (s === 'signing') {
    const mine = W.recs.filter(r => r.rec.commit === W.user);
    return `<div class="panel x30next"><h3>SIGNING DAY</h3><p>Fax machines are humming. Your class of ${mine.length}:</p>
      <table class="tbl"><tr><th>NAME</th><th>POS</th><th>★</th><th>OVR</th></tr>${mine.map(r => `<tr><td>${esc(r.fn)} ${esc(r.ln)}</td><td>${r.pos}</td><td>${x30Stars(r.rec.stars)}</td><td>${r.ovr}</td></tr>`).join('') || '<tr><td>No commits. Walk-ons will fill the roster.</td></tr>'}</table>
      <div class="center"><button class="btn big" data-act="x30Off" data-s="progress">NEXT: PLAYER PROGRESSION ▶</button></div></div>`;
  }
  if (s === 'progress') {
    const N = W.progNotes || [];
    return `<div class="panel x30next"><h3>OFFSEASON TRAINING</h3><table class="tbl"><tr><th>NAME</th><th>POS</th><th>CLASS</th><th>OVR</th><th></th></tr>${N.slice(0, 15).map(o => `<tr><td>${esc(o.p.fn)} ${esc(o.p.ln)}</td><td>${o.p.pos}</td><td>${X30_CLS[o.p.cls] || 'SR'}</td><td>${o.p.ovr}</td><td class="pos">▲ ${o.d}</td></tr>`).join('')}</table>
      <div class="center"><button class="btn big" data-act="x30Off" data-s="new">START THE ${W.year + 1} SEASON ▶</button></div></div>`;
  }
  return '';
}
function x30OffStep(step) {
  const W = X30UI.W;
  if (step === 'signing') {
    x30DoSigning(W);
  }
  if (step === 'progress') W.progNotes = x30Progress(W);
  if (step === 'new') {
    W.leaving = null; W.sent = 0; W.progNotes = null; W.review = null;
    x30NewSeason(W); W.recs = x30Recruits(W); x30Goals(W); W.rp = x30Points(W); W.visits = 0; W.offStep = null;
  }
  W.offStep = step === 'new' ? null : step;
  x30Save(); x30Render();
}
// graduates and early entries leave (for the user's team: exactly the list shown), recruits join their schools
function x30DoSigning(W) {
  const ids = new Set(x30Leaving(W).filter(x => x.t.id !== W.user).map(x => x.p.id));
  if (W.leaving) for (const x of W.leaving) ids.add(x.id);
  else for (const x of x30Leaving(W)) if (x.t.id === W.user) ids.add(x.p.id);
  for (const t of W.schools) t.roster = t.roster.filter(p => !ids.has(p.id));
  const recs = W.recs || [];
  // uncommitted recruits go to whoever leads, or to you if you lead and offered him
  for (const r of recs) if (r.rec.commit == null) r.rec.commit = r.rec.off && r.rec.int > r.rec.topInt && W.user != null ? W.user : r.rec.top;
  for (const t of W.schools) x30Fill(W, t, recs.filter(r => r.rec.commit === t.id));
}
// the whole offseason in one go (career mode, or a coach who was fired)
function x30AutoOff(W, drift) {
  if (drift) for (const t of W.schools) x30PrestigeDrift(W, t);
  W.leaving = null; x30DoSigning(W); x30Progress(W);
  W.recs = []; x30NewSeason(W);
}
async function x30SendToPros(n) {
  const W = X30UI.W, u = x30User(W);
  const L = await parseSave(LS.get(slotKey(n))).catch(() => null);
  if (!L) return toast('That franchise save could not be loaded.', true);
  const ids = new Set((W.leaving || []).map(x => x.id));
  const ps = u.roster.filter(p => ids.has(p.id) && p.ovr >= 58);
  if (!ps.length) return toast('Nobody leaving is rated 58 or higher.', true);
  if (!L.draftClass) L.draftClass = [];
  let pid = L._pid || 100000;
  for (const p of ps) L.draftClass.push(x30ToProspect(p, pid++, `${u.city}`));
  L._pid = pid;
  x30RankClass(L.draftClass);
  await importSave(JSON.stringify(L), n);
  W.sent = ps.length; W.sentSlot = n; W.pipe += ps.length;
  W.news.unshift(`${ps.length} of your players were added to the pro draft class in franchise slot ${n}.`);
  x30Save(); x30Render(); toast(`${ps.length} players added to the draft class in slot ${n}.`);
}
function x30ToProspect(src, id, college) {
  const p = JSON.parse(JSON.stringify(src));
  for (const k of ['cls', 'dev', 'devK', 'rec', 'stars', 'x31me']) delete p[k];
  const b = BODY[p.pos];
  Object.assign(p, { id, age: Math.max(21, p.age), exp: 0, contract: null, ext: null, rookie: true, stats: {}, inj: null, x30from: college });
  p.pot = Math.max(p.pot, p.ovr + 4);
  p.sc = { lv: 1, n: gauss(), np: gauss(), star: false, college, ht: b[0] + rint(-2, 2), wt: b[1] + rint(-14, 14), forty: round2(clamp(4.24 + (99 - p.a.spd) * 0.019 + gauss() * 0.03, 4.22, 5.5)) };
  return p;
}
function x30RankClass(cls) {
  for (const p of cls) if (p.sc && p.sc.cv == null) p.sc.cv = draftValue(p) + gauss() * 4;
  cls.sort((a, b) => (b.sc.cv || 0) - (a.sc.cv || 0));
  cls.forEach((p, i) => { p.sc.rank = i + 1; p.sc.proj = Math.min(DRAFT_ROUNDS, Math.ceil((i + 1) / 32)); });
}
// ---------- coach creation and jobs ----------
function x30NewCoachModal(pre) {
  const P = pre || {};
  modal(`<h2>COLLEGE MODE · NEW COACH</h2><p class="small">Take over a struggling program and build it into a powerhouse. New coaches only get offers from small programs.</p>
    <div class="x30form"><label>FIRST NAME<input id="x30fn" value="${esc(P.fn || 'Hank')}" maxlength="14"></label><label>LAST NAME<input id="x30ln" value="${esc(P.ln || 'Purdy')}" maxlength="16"></label>
    <label>DIFFICULTY<select id="x30diff">${DIFFS.map(([n, v], i) => `<option value="${v}" ${i === 1 ? 'selected' : ''}>${['ROOKIE', 'VARSITY', 'ALL-AMERICAN', 'LEGEND'][i] || n}</option>`).join('')}</select></label></div>
    <h3>BACKGROUND</h3><div class="x30pick">${Object.entries(X30_BG).map(([k, [n, d]], i) => `<label class="pbopt"><input type="radio" name="x30bg" value="${k}" ${i === 0 ? 'checked' : ''}><b>${n}</b><small>${d}</small></label>`).join('')}</div>
    ${P.legend ? `<p class="y">${esc(P.legend)}</p>` : ''}
    <div class="center"><button class="btn" data-act="closeModal">CANCEL</button><button class="btn big" data-act="x30Jobs">SEE JOB OFFERS ▶</button></div>`, true);
  window._x30Pre = P;
}
function x30JobsModal(W, fired) {
  const pre = window._x30Pre || {};
  let cands = W.schools.filter(t => t.id !== W.user && t.prest <= (fired ? 2 : 2 + (pre.bonus || 0)));
  if (pre.alma != null && W.schools[pre.alma]) cands = [W.schools[pre.alma]].concat(cands.filter(t => t.id !== pre.alma));
  const offers = cands.slice(0, 1).concat(shuffle(cands.slice(1))).slice(0, 4);
  if (pre.alma == null) offers.sort((a, b) => a.prest - b.prest);
  const worst = W.schools.slice().sort((a, b) => x30Ovr(a) - x30Ovr(b))[0];
  modal(`<h2>${fired ? 'A FRESH START' : 'JOB OFFERS'}</h2><table class="tbl rows"><tr><th>SCHOOL</th><th>CONFERENCE</th><th>PRESTIGE</th><th>OVR</th><th></th></tr>
    ${offers.map(t => `<tr><td>${teamChip(t)} ${esc(t.city)} ${esc(t.name)}${t.id === pre.alma ? ' <span class="x30badge">ALMA MATER</span>' : ''}</td><td class="small">${X30_CONFS[t.conf]}</td><td>${x30Stars(t.prest)}</td><td>${x30Ovr(t)}</td><td><button class="btn xs" data-act="x30Take" data-id="${t.id}">TAKE THE JOB</button></td></tr>`).join('')}
    ${fired ? '' : `<tr><td colspan="4"><b class="y">REBUILD CHALLENGE:</b> ${teamChip(worst)} ${esc(worst.city)}, the worst team in the country. Double XP.</td><td><button class="btn xs" data-act="x30Take" data-id="${worst.id}" data-rb="1">ACCEPT</button></td></tr>`}</table>`, true);
}
function x30StartCoach(W, tid, rebuild) {
  const pre = window._x30Pre || {};
  if (!W.coach) {
    W.coach = { fn: pre.fn || 'Coach', ln: pre.ln || '', bg: pre.bg || 'rec', xp: 0, lvl: 1, sec: 60 + (pre.alma === tid ? 20 : 0), w: 0, l: 0, titles: 0, legend: pre.legend || '', rebuild: !!rebuild };
    W.prog = { fac: { stad: 1, wt: 1, prac: 1 }, wallet: 3 };
    W.diff = pre.diff || 0;
  } else { W.coach.sec = 55; W.prog = { fac: { stad: 1, wt: 1, prac: 1 }, wallet: 3 }; }
  W.user = tid;
  const u = x30User(W);
  W.prog.fac.stad = clamp(Math.round(u.prest), 1, 5);
  W.recs = x30Recruits(W); x30Goals(W); W.rp = x30Points(W); W.visits = 0;
  if (pre.bonus) for (const r of W.recs) r.rec.int += pre.bonus * 6;
  if (W.phase === 'off' || W.phase === 'done') { W.user = null; x30AutoOff(W, false); W.user = tid; W.recs = x30Recruits(W); x30Goals(W); W.rp = x30Points(W); W.offStep = null; W.review = null; }
  W.news.unshift(`${W.coach.fn} ${W.coach.ln} is the new head coach of ${u.city} ${u.name}.`);
  X30UI.mode = 'coach'; X30UI.W = W; X30UI.tab = 'home';
  closeModal(); x30Save(); x30Show('home');
  toast(`Welcome to ${u.city}, Coach.`);
}
// ---------- saving ----------
function x30Save() {
  const obj = X30UI.mode === 'career' ? window.X31C : X30UI.W; if (!obj) return;
  (X30UI.mode === 'career' ? obj.W : obj)._pid = _pid;
  const key = X30_KEY[X30UI.mode], json = JSON.stringify(obj, (k, v) => k === 'pendingL' ? undefined : v);
  gzEncode(json).then(s => LS.set(key, s)).catch(() => LS.set(key, json));
}
async function x30Load(mode) {
  const s = LS.get(X30_KEY[mode]); if (!s) return null;
  try { const json = await gzDecode(s); const o = JSON.parse(json); const W = mode === 'career' ? o.W : o; if (W && W._pid) _pid = Math.max(_pid, W._pid); return o; } catch (e) { console.warn(e); return null; }
}
// the "Motivator" and "Tactician" coaches lean games their way
const _x30Sim = simGame;
simGame = function (home, away) {
  const W = X30UI.W;
  if (W && W.coach && X30UI.mode === 'coach' && home.college && (W.coach.bg === 'tac' || W.coach.bg === 'mot')) {
    const u = x30User(W); if (home === u || away === u) {
      const r = _x30Sim.apply(this, arguments), us = home === u ? 'hs' : 'as';
      if (rnd() < 0.18) r[us] += 3;
      return r;
    }
  }
  return _x30Sim.apply(this, arguments);
};
const _x30MkCtx = mkCtx;
mkCtx = function (team, side, isUser) {
  const c = _x30MkCtx.apply(this, arguments);
  try {
    if (team && team.college && M && M.opts && M.opts.x30) {
      const W = X30UI.W;
      if (W && W.coach && X30UI.mode === 'coach' && isUser && W.coach.bg === 'mot') c.adj += 1.5;
      if (W && W.prog && side === 'home' && team.id === W.user) c.adj += (W.prog.fac.stad - 1) * 0.3;
    }
  } catch (e) { }
  return c;
};
window.x30WeekHook = function (W) { if (W.coach && X30UI.mode === 'coach') x30RecruitTick(W); };
window.x30UserGameHook = function (W, g, won) {
  if (!W.coach || X30UI.mode !== 'coach') return;
  // a win on a weekend fires up the recruits you have offered
  if (won) for (const r of W.recs) if (r.rec.off && r.rec.commit == null) r.rec.int += g.h === W.user ? 4 : 2;
};

// ---------- title screen ----------
async function x30Enter() {
  window.LEAGUE = null; SFX.init();
  const o = await x30Load('coach');
  if (o && o.coach) {
    modal(`<h2>COLLEGE MODE</h2><p>${esc(o.coach.fn)} ${esc(o.coach.ln)} at ${esc(o.schools[o.user].city)} · ${o.year}</p>
      <div class="center"><button class="btn big" data-act="x30Cont">CONTINUE ▶</button><button class="btn danger" data-act="x30NewAsk">NEW COACH</button><button class="btn" data-act="closeModal">BACK</button></div>`);
    window._x30Saved = o;
  } else x30NewCoachModal();
}
(function () {
  const big = document.querySelector('#title .menu .x5big'); if (!big) return;
  const row = document.createElement('div'); row.className = 'x30modes';
  row.innerHTML = '<button class="btn x30menu" data-act="x31Enter">CAREER MODE</button><button class="btn x30menu" data-act="x30Enter">COLLEGE MODE</button>';
  big.appendChild(row);
  const sp = document.getElementById('splashTxt'); if (sp) { sp.querySelector('span').textContent = 'CAREER MODE IS HERE!'; sp.setAttribute('aria-label', 'Career Mode is here'); }
  const sp2 = document.querySelector('#title .splash.right'); if (sp2) { sp2.querySelector('span').textContent = 'COLLEGE MODE IS HERE!'; sp2.setAttribute('aria-label', 'College Mode is here'); }
})();

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset, W = X30UI.W;
  const acts = {
    x30Enter: () => x30Enter(),
    x30Cont: () => { const o = window._x30Saved; X30UI.mode = 'coach'; X30UI.W = o; closeModal(); x30Show('home'); },
    x30NewAsk: () => askYes('Start over with a new coach? Your current College Mode save is replaced.', () => { closeModal(); x30NewCoachModal(); }),
    x30Jobs: () => {
      const pre = window._x30Pre || {};
      pre.fn = ($('#x30fn').value || 'Coach').trim().slice(0, 14); pre.ln = ($('#x30ln').value || '').trim().slice(0, 16);
      pre.bg = (document.querySelector('input[name=x30bg]:checked') || {}).value || 'rec'; pre.diff = +$('#x30diff').value || 0;
      window._x30Pre = pre;
      const NW = x30NewWorld(pre.year); X30UI.W = NW; X30UI.mode = 'coach';
      if (pre.almaName) { const a = NW.schools.find(t => t.abbr === pre.almaName); if (a) pre.alma = a.id; }
      x30JobsModal(NW);
    },
    x30Take: () => x30StartCoach(X30UI.W, +d.id, !!d.rb),
    x30Fired: () => { window._x30Pre = { fn: W.coach.fn, ln: W.coach.ln }; x30JobsModal(W, true); },
    x30Tab: () => { X30UI.tab = d.t; x30Render(); },
    x30Quit: () => { x30Save(); showTitle(); },
    x30Play: () => x30PlayUser(d.m),
    x30RF: () => { X30UI.rf[d.k] = d.v; x30Render(); },
    x30R: () => { if (x30RecruitAct(d.k, d.id)) { x30Save(); x30Render(); } },
    x30Fac: () => { const c = x30FacCost(W, d.k); if (W.prog.wallet < c) return toast('Not enough booster money.', true); W.prog.wallet = round2(W.prog.wallet - c); W.prog.fac[d.k]++; x30Save(); x30Render(); toast('Upgrade complete.'); },
    x30Off: () => x30OffStep(d.s),
    x30Send: () => x30SendToPros(+d.n),
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { SFX.init(); SFX.click(); } catch (e) { } try { acts[d.act](); } catch (e) { console.warn(e); toast('Something went wrong.', true); } }
}, true);

// ---------- help and style ----------
const _x30Help = showHelp;
showHelp = function () {
  _x30Help.apply(this, arguments);
  try {
    const h = $('#modal .help'); if (!h) return;
    h.insertAdjacentHTML('beforeend', `<h3>COLLEGE MODE</h3><p>Be a head coach. Pick a background, take a job at a small program and build it up. Each week you play (the full game or just the 4th quarter) or sim, and spend recruiting points: CALL, HOME VISIT, OFFER and SCOUT recruits. Recruits care about two priorities each, and your school gets a grade on every one. The athletic director sets goals every season; miss them and your job security drops, and below 15 you're fired. Win to raise your prestige, earn booster money for facilities, and reach the 4-team playoff and the Grand Gridiron Classic. In the offseason you can send your players to the draft class of one of your franchise saves.</p>
    <h3>CAREER MODE</h3><p>Create a high school athlete and play Senior Night, where college scouts set goals for you. Your grade decides your star rating and your offers. Pick a school, then play your college career: spend energy each week on training, film, rest, school and your brand, earn the starting job, and grow your ratings with skill points. After your junior year you can declare for the pro draft, which happens in the 32-team league from one of your franchise saves (or a fresh one). Then take your player into Franchise Mode, or retire and coach in College Mode.</p>`);
  } catch (e) { }
};
(function () {
  const st = document.createElement('style');
  st.textContent = `#x30 .x30top{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:12px 16px;background:var(--panel);border-bottom:3px solid var(--line);flex-wrap:wrap}
  .x30team{display:flex;gap:10px;align-items:center}.x30tn{font-size:13px;color:var(--txt)}.x30sub{font-size:8px;color:var(--mut)}
  .x30btns{display:flex;gap:6px}.x30coach{font-size:9px;line-height:1.6}
  #x30 .x30nav{display:flex;gap:4px;padding:8px 16px 0;background:var(--bg);border-bottom:3px solid var(--line);overflow-x:auto}
  #x30 .x30body{max-width:1180px;margin:0 auto;padding:16px}
  .x30badge{display:inline-block;background:#ffd000;color:#120e1e;padding:1px 5px;font-size:8px;letter-spacing:1px}
  .x30vs{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0}.x30stakes{margin:8px 0;color:#ffd000;font-size:9px}
  .x30news{border-bottom:1px solid #2a2350;padding:3px 0}.x30me{background:rgba(255,208,0,.12)}.x30gone{opacity:.45}
  .x30bar{width:60px;height:6px;background:#2a2350;display:inline-block;vertical-align:middle;margin-right:4px}.x30bar i{display:block;height:100%;background:#58d854}
  .x30grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:800px){.x30grid2{grid-template-columns:1fr}}
  .x30form{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px 10px;margin:6px 0}
  .x30form label{display:flex;flex-direction:column;gap:2px;font-size:8px;color:var(--mut)}
  .x30form input,.x30form select{background:var(--panel);color:var(--txt);border:2px solid var(--line);font-family:inherit;font-size:10px;padding:4px;min-width:0}
  .x30pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px}
  .y{color:#ffd000}
  .menu .x30modes{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .menu .x30menu{background:#2a1f4a;color:#ffd000;box-shadow:0 4px 0 #ffd000,0 6px 0 #000;border:2px solid #ffd000;text-shadow:none;font-size:12px;padding:12px}`;
  document.head.appendChild(st);
})();
