// ===================== On-field game engine =====================
'use strict';

let M = null;              // current match
const DT = 1 / 60;
const KEYS = {};
const PTR = { down: false, x: 0, y: 0, clickQueue: [] };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clampY = y => clamp(y, 2.2, FIELD_W - 2.2);
const X_ENDLINE_IN = 108.4; // deepest a route goes: a step and a half inside the end line (110)

function uniform(team, home) {
  const lightC2 = lum(team.c2) > 0.55;
  return home
    ? { helmet: team.c1, stripe: team.c2, jersey: team.c1, trim: team.c2, pants: lightC2 ? team.c2 : '#e6e6e6', sock: team.c1, glove: '#ffffff' }
    : { helmet: team.c1, stripe: team.c2, jersey: '#f0f0f0', trim: team.c1, pants: lightC2 ? team.c2 : '#d0d0d0', sock: team.c1, glove: '#ffffff' };
}
function mkCtx(team, side, isUser, offPB, defPB, diff) {
  const L = lineup(team);
  // home field: a loud, happy crowd and good facilities give the home side a small edge
  const edge = side === 'home' && typeof homeEdge === 'function' && window.LEAGUE && LEAGUE.teams.includes(team) ? clamp(homeEdge(team) * 0.6, -0.8, 2.2) : 0;
  return { team, side, isUser, offPB: offPB || team.offPB, defPB: defPB || team.defPB, L, Lfull: L, sub: {}, mods: getMods(team), to: 3, adj: (isUser ? 0 : diff) + edge, uni: uniform(team, side === 'home') };
}
// ---------------- weather ----------------
const COLD_CITIES = ['BOS', 'TOR', 'CLE', 'DET', 'BKN', 'PHI', 'BAL', 'HFD', 'COL', 'LOU', 'STL', 'OMA', 'SLC', 'ANC', 'BOI', 'POR', 'VAN', 'OKC'];
const WET_CITIES = ['POR', 'VAN', 'BOS', 'BKN', 'PHI', 'BAL', 'HFD', 'ORL', 'CHA', 'MEM', 'NSH', 'HON', 'SEA'];
const WX = {
  clear: { n: 'CLEAR', pass: 0, kick: 0, fum: 1, spd: 0 },
  rain: { n: 'RAIN', pass: 4, kick: 3, fum: 1.9, spd: 0 },
  snow: { n: 'SNOW', pass: 5, kick: 4, fum: 1.6, spd: 3 },
  wind: { n: 'WINDY', pass: 0, kick: 0, fum: 1, spd: 0 },
};
function pickWeather(home, opts) {
  const late = window.LEAGUE && opts.franchise ? (LEAGUE.phase === 'playoffs' || LEAGUE.week >= 12) : rnd() < 0.4;
  const cold = COLD_CITIES.includes(home.abbr), wet = WET_CITIES.includes(home.abbr);
  const r = rnd();
  let k = 'clear';
  if (cold && late && r < 0.28) k = 'snow';
  else if (r < (wet ? 0.3 : 0.12)) k = 'rain';
  else if (r < (wet ? 0.42 : 0.26)) k = 'wind';
  const wind = k === 'wind' ? rint(14, 28) : k === 'clear' ? rint(0, 9) : rint(4, 15);
  return { k, wind, dir: rnd() < 0.5 ? 1 : -1 };
}
function wxOf() { return M && M.wx ? WX[M.wx.k] : WX.clear; }
function wxPass() { const w = wxOf(); return w.pass + Math.max(0, (M && M.wx ? M.wx.wind : 0) - 10) * 0.3; }
function wxKick() { const w = wxOf(); return w.kick + Math.max(0, (M && M.wx ? M.wx.wind : 0) - 6) * 0.45; }
function wxLabel() { if (!M || !M.wx) return ''; const w = M.wx; return (w.k === 'clear' ? '' : WX[w.k].n + ' · ') + 'WIND ' + w.wind + ' MPH'; }

// ---------------- fatigue ----------------
const OFF_POS = ['QB', 'RB', 'WR', 'TE', 'OL'], DEF_POS = ['DL', 'LB', 'CB', 'S'];
const energy = p => (M && M.energy && M.energy[p.id] != null ? M.energy[p.id] : 100);
function stamina(p) { return clamp(64 + (28 - p.age) * 1.4 + ((p.a.str || 60) - 65) * 0.12, 42, 94); }
function fatiguePen(p) { const e = energy(p); return e < 78 ? (78 - e) * 0.24 : 0; }
// who actually plays this snap: benched (subbed) players drop to the end; CPU also rests exhausted starters
function activeLineup(ctx) {
  const o = {};
  for (const pos in ctx.Lfull) {
    const all = ctx.Lfull[pos];
    const hurt = p => M.inj && M.inj[p.id];
    const inn = all.filter(p => !ctx.sub[p.id] && !hurt(p)), out = all.filter(p => ctx.sub[p.id] && !hurt(p));
    if (!ctx.isUser) inn.sort((a, b) => (b.ovr - (energy(b) < 52 ? 22 : 0)) - (a.ovr - (energy(a) < 52 ? 22 : 0)));
    o[pos] = inn.concat(out, all.filter(hurt)); // injured players only play if nobody else is left
  }
  return o;
}
function subOut(ctx, p, snaps) { ctx.sub[p.id] = snaps; ctx.subP = ctx.subP || {}; ctx.subP[p.id] = p; }
function tickSubs(ctx, unit) {
  for (const id in ctx.sub) {
    const p = ctx.subP && ctx.subP[id];
    if (!p || !unit.includes(p.pos)) continue;
    if (--ctx.sub[id] <= 0) { delete ctx.sub[id]; if (ctx.isUser) M.alerts.push({ txt: `${p.pos} ${pname(p)} is back in (${Math.round(energy(p))}% energy)`, good: true }); }
  }
}
// after every play: players on the field tire, everyone else catches their breath
function applyFatigue() {
  const on = new Set();
  const P = M.play;
  for (const e of M.ents) {
    if (!e.p || e.p._filler) continue;
    on.add(e.p.id);
    const heavy = e.pos === 'OL' || e.pos === 'DL' ? 0.7 : 0;
    const carry = P && P.carrier === e ? 1.8 : 0;
    // shorter quarters mean fewer snaps, so each snap counts for more
    const scale = clamp(Math.pow(900 / M.qlen, 0.25), 1, 1.6);
    const drain = (1.9 + Math.min(40, e.run || 0) * 0.1 + Math.min(4, e.engT || 0) * 0.4 + heavy + carry + Math.min(3, e.sprintUsed || 0) * 0.6) * (1.62 - stamina(e.p) / 100) * scale;
    const before = energy(e.p);
    const now = M.energy[e.p.id] = clamp(before - drain, 5, 100);
    if (e.team.isUser && now < 55 && !M.warned[e.p.id]) {
      M.warned[e.p.id] = true;
      M.alerts.push({ txt: `${e.pos} ${pname(e.p)} is gassed (${Math.round(now)}% energy) - sub him out` });
    }
  }
  for (const s of ['home', 'away']) for (const pos in M.T[s].Lfull) for (const p of M.T[s].Lfull[pos]) {
    if (on.has(p.id)) continue;
    const e = M.energy[p.id] = Math.min(100, energy(p) + 4.2);
    if (e > 72) M.warned[p.id] = false;
  }
}
// player trait hooks (extras7.js fills these in)
function x7Blk(b) { return 0; }
function x7Hawk(e) { return 1; }
function x7Fum(c, d) { return 1; }
function restAll(amt) { for (const id in M.energy) M.energy[id] = Math.min(100, M.energy[id] + amt); }
const other = s => s === 'home' ? 'away' : 'home';
const offC = () => M.T[M.poss];
const defC = () => M.T[other(M.poss)];
function A(e, k) {
  const m = e.team.mods;
  let v = e.p.a[k] + e.team.adj;
  if (k === 'tha') v += m.acc || 0;
  else if (k === 'cth') v += m.cth || 0;
  else if (k === 'blk') v += (M.play && M.play.isRun ? m.rblk : m.blk) || 0;
  else if (k === 'prs') v += m.prs || 0;
  else if (k === 'cov') v += m.cov || 0;
  else if (k === 'tck') v += m.tck || 0;
  else if (k === 'str') v += m.str || 0;
  else if (k === 'kac') v += m.kick || 0;
  // tired legs, and a player's mood, show up on the field
  if (k !== 'kpw' && k !== 'kac') v -= fatiguePen(e.p) * (k === 'tha' || k === 'awr' || k === 'cth' ? 0.5 : 1);
  // weather: wet balls, frozen fingers, swirling wind, slick footing
  if (M && M.wx) {
    if (k === 'tha') v -= wxPass(); else if (k === 'cth') v -= wxOf().pass * 0.8;
    else if (k === 'kac') v -= wxKick(); else if (k === 'kpw') v -= wxKick() * 0.4;
    else if (k === 'spd' || k === 'agi') v -= wxOf().spd;
  }
  const mor = e.p.mor;
  if (mor != null && M && M.opts && M.opts.franchise) v += mor < 15 ? -5 : mor < 30 ? -3 : mor >= 85 ? 1 : 0;
  return v;
}
function maxSpd(e) {
  const m = e.team.mods;
  let s = (4.4 + A(e, 'spd') * 0.05) * (1 + (m.spd || 0));
  if (e.role === 'route') s *= 1 + (m.rspd || 0);
  if (e.blitzer) s *= 1 + (m.blitz || 0);
  return s;
}

// ---------------- match lifecycle ----------------
function startMatch(opts) {
  const diff = opts.difficulty || 0;
  M = {
    opts, qlen: opts.qlen, clock: opts.qlen, qtr: 1,
    T: {
      home: mkCtx(opts.home, 'home', opts.userSide === 'home', opts.homeOff, opts.homeDef, diff),
      away: mkCtx(opts.away, 'away', opts.userSide === 'away', opts.awayOff, opts.awayDef, diff),
    },
    score: { home: 0, away: 0 }, poss: 'home', los: 35, down: 1, togo: 10, ballY: MID_Y,
    phase: 'banner', ents: [], ball: null, play: null, time: 0, camX: 5, bannerQ: [], banner: null,
    stats: {}, parts: [], lastRunoff: 0, recvFirst: null, paused: false, drives: [], playLog: [],
  };
  M.side = makeSideline(opts.home, opts.away, M.T.home.uni, M.T.away.uni);
  M.refs = makeRefs();
  M.hype = 0; M.hypeTeam = null; M.chantT = 0;
  M.energy = {}; M.warned = {}; M.alerts = []; M.confetti = [];
  // broadcast: weather, injuries, play-by-play, scoring by quarter, team stats
  M.wx = opts.weather || pickWeather(opts.home, opts);
  M.inj = {}; M.injList = []; M.pbp = [];
  M.qs = { home: [0, 0, 0, 0, 0], away: [0, 0, 0, 0, 0] }; M.lastSc = { home: 0, away: 0 };
  const ts = () => ({ plays: 0, yds: 0, pyds: 0, ryds: 0, fd: 0, to: 0, pen: 0, peny: 0, sacks: 0, top: 0 });
  M.ts = { home: ts(), away: ts() };
  // gameplay+: lighting, field wear, two-minute state, broadcast camera
  M.light = pickLight(opts); M.divots = []; M.hurry = false; M.throwQ = []; M.zoom = 1; M.shake = 0; M.slowT = 0; M.card = null;
  M.pside = {};
  for (const s of ['home', 'away']) for (const pos in M.T[s].Lfull) for (const p of M.T[s].Lfull[pos]) M.pside[p.id] = s;
  const recv = rnd() < 0.5 ? 'home' : 'away';
  M.recvFirst = recv;
  kickoffTo(recv, `${M.T[recv].team.abbr} WINS TOSS & RECEIVES${M.wx.k !== 'clear' || M.wx.wind >= 14 ? ' · ' + wxLabel() : ''}`);
  GameUI.open();
  SFX.crowdStart(); SFX.swell(0.8, 2);
  loopStart();
}

// ---------------- officials ----------------
const REF_COL = { helmet: '#111111', stripe: '#111', jersey: '#f4f4f4', trim: '#111', pants: '#f4f4f4', sock: '#111', glove: null };
function makeRefs() {
  // R = referee (white cap), U = umpire, HL/LJ = line officials on each sideline, BJ = back judge
  return ['R', 'U', 'HL', 'LJ', 'BJ'].map(k => ({
    k, x: 30, y: MID_Y, vx: 0, vy: 0, pose: 'stand', phase: rnd(), face: 1, stride: 0.8, skin: pick(SKINS),
    col: k === 'R' ? Object.assign({}, REF_COL, { helmet: '#ffffff' }) : REF_COL, headwear: 'cap', stripes: true, whistle: true, seed: rnd() * 10, signal: 0,
  }));
}
function refHome(r) {
  const los = M.los, by = M.ballY || MID_Y;
  switch (r.k) {
    case 'R': return { x: los - 11, y: clamp(by + 4, 4, FIELD_W - 4) };
    case 'U': return { x: los + 5.5, y: clamp(by - 1, 6, FIELD_W - 6) };
    case 'HL': return { x: los, y: FIELD_W + 0.9 };
    case 'LJ': return { x: los, y: -0.9 };
    case 'BJ': return { x: Math.min(los + 24, 112), y: clamp(by, 12, FIELD_W - 12) };
  }
}
function placeRefs() { for (const r of M.refs) { const h = refHome(r); r.x = h.x; r.y = h.y; r.face = r.k === 'R' ? 1 : -1; r.signal = 0; r.pose = 'stand'; } }
function refSignal(kind) {
  if (!M.refs) return;
  const B = M.ball, bx = B ? B.x : M.los, byy = B ? B.y : MID_Y;
  let near = null, nd = 1e9;
  for (const r of M.refs) { const d = Math.hypot(r.x - bx, r.y - byy); if (d < nd) { nd = d; near = r; } }
  for (const r of M.refs) {
    if (kind === 'td') { r.signal = 2.6; r.sigPose = 'td'; }
    else if (kind === 'inc' && r === near) { r.signal = 1.8; r.sigPose = 'wave'; }
    else if (kind === 'first' && (r.k === 'HL' || r.k === 'LJ')) { r.signal = 1.6; r.sigPose = 'point'; r.face = 1; }
    else if (kind === 'turnover' && r === near) { r.signal = 1.8; r.sigPose = 'point'; }
  }
}
function updateRefs(dt) {
  const B = M.ball;
  const live = M.phase === 'live' || M.phase === 'kick';
  for (const r of M.refs) {
    let tx, ty;
    if (live && B) {
      const h = refHome(r);
      if (r.k === 'HL' || r.k === 'LJ') { tx = B.x; ty = h.y; }
      else if (r.k === 'R') { tx = Math.min(h.x, B.x - 9); ty = clamp(B.y + 5, 2, FIELD_W - 2); }
      else if (r.k === 'U') { tx = B.x > M.los + 6 ? B.x - 6 : h.x; ty = h.y; }
      else { tx = Math.max(h.x, B.x + 10); ty = clamp(B.y * 0.5 + MID_Y * 0.5, 6, FIELD_W - 6); }
    } else if (M.phase === 'post' && B) {
      if (r.k === 'HL' || r.k === 'LJ') { tx = B.x; ty = r.k === 'HL' ? FIELD_W + 0.9 : -0.9; }
      else { const a = Math.atan2(r.y - B.y, r.x - B.x); tx = B.x + Math.cos(a) * 4; ty = B.y + Math.sin(a) * 3; }
    } else { const h = refHome(r); tx = h.x; ty = h.y; }
    const dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy);
    const sp = d > 0.3 ? Math.min(d * 2.2, 6.8) : 0;
    r.vx = d > 0.01 ? dx / d * sp : 0; r.vy = d > 0.01 ? dy / d * sp : 0;
    r.x += r.vx * dt; r.y += r.vy * dt;
    if (r.signal > 0) { r.signal -= dt; r.pose = r.sigPose; continue; }
    if (sp > 0.6) { r.pose = 'run'; r.phase += sp * dt * 0.28; r.stride = Math.min(1, sp / 6); if (Math.abs(r.vx) > 0.4) r.face = r.vx > 0 ? 1 : -1; }
    else { r.pose = 'stand'; if (B && M.phase !== 'playcall') r.face = B.x >= r.x ? 1 : -1; }
  }
}
// crowd reaction: amt 0..3, side = which team the moment favours
// the crowd surges on its own between big plays: now and then early, constantly in a close 4th quarter
function crowdSurges(dt) {
  if (!['playcall', 'presnap', 'live'].includes(M.phase)) return;
  M.surgeCD = (M.surgeCD == null ? 6 : M.surgeCD) - dt;
  if (M.surgeCD > 0) return;
  const q4 = M.qtr >= 4, close = Math.abs(M.score.home - M.score.away) <= 8;
  const gap = (q4 ? (close ? 4 : 6) : M.qtr === 3 ? 11 : 15) / ((M.opts && M.opts.stakeLvl) || 1); // average seconds between surges; big games are louder
  M.surgeCD = gap * (0.6 + rnd() * 0.8);
  let lvl = 0.35 + rnd() * 0.3;
  if (q4) lvl *= close ? 1.6 : 1.3;
  if (M.phase === 'presnap' && M.poss === 'away') lvl *= 1.25; // home fans get loud for the defense
  SFX.swell(Math.min(1.1, lvl), 1.2 + rnd() * (q4 ? 2 : 1.2));
}

function hype(side, amt) {
  M.surgeCD = Math.max(M.surgeCD || 0, 4 + amt * 1.5); // let a real big-play roar play out
  M.hype = Math.max(M.hype, amt * 1.6); M.hypeTeam = M.T[side].team;
  if (amt >= 3 && M.confetti) spawnConfetti(M.confetti, [M.hypeTeam.c1, M.hypeTeam.c2, '#ffd000', '#ffffff']);
  const homeFans = side === 'home';
  // the 4th quarter is louder, and a close one louder still
  const late = M.qtr >= 4 ? (Math.abs(M.score.home - M.score.away) <= 8 ? 1.4 : 1.2) : 1;
  if (amt >= 3) SFX.swell(homeFans ? 1.9 : 1, homeFans ? 4.8 : 2.6); // touchdown: the whole stadium erupts
  else if (homeFans) SFX.swell(Math.min(1.3, amt * 0.5 * late), 1 + amt * 0.6);
  else SFX.swell(Math.min(0.9, amt * 0.3 * late), 0.9 + amt * 0.35);
}
function userSide() { return M.T.home.isUser ? 'home' : 'away'; }
// kickoffs are live: the kicking team is "offense" (moving +x) until the returner catches it
function kickoffTo(side, sub, from) {
  const kicker = other(side);
  M.poss = kicker; M.down = 1; M.ballY = MID_Y; M.los = from || 35; M.togo = 10;
  queueBanner('KICKOFF', sub || `${M.T[kicker].team.abbr} KICKS TO ${M.T[side].team.abbr}`, 1.3, '#ffffff');
  queueBanner(null, null, 0, null, kickoffChoice);
}
// ---------------- onside kicks ----------------
function trailingKicker() { const k = M.poss; return M.score[k] < M.score[other(k)]; }
function kickoffChoice() {
  const ctx = M.T[M.poss];
  if (ctx.isUser && trailingKicker() && M.qtr >= 3) { M.phase = 'decide'; M.ents = []; M.ball = null; M.play = null; GameUI.showKickChoice(); return; }
  if (!ctx.isUser && M.qtr >= 4 && M.clock < 150 && trailingKicker() && M.score[other(M.poss)] - M.score[M.poss] <= 16) return onsideKick();
  startKick('kickoff');
}
function onsideKick() {
  GameUI.hidePlaycall();
  const k = M.poss, r = other(k), ctx = M.T[k];
  M.phase = 'post'; M.ents = []; M.play = null; M.ball = null; M.km = null;
  const kp = ctx.L.K[0];
  const chance = clamp(0.17 + ((kp ? kp.a.kac : 65) - 70) * 0.004 + (ctx.mods.kick || 0) * 0.005 - wxKick() * 0.004, 0.08, 0.3);
  const spot = M.los + rint(10, 13);
  M.clock = Math.max(0, M.clock - 4);
  if (rnd() < chance) {
    M.poss = k; M.los = spot; M.down = 1; M.togo = 10; M.ballY = MID_Y;
    hype(k, 2.4); SFX.td();
    pbpLog(`${ctx.team.abbr} onside kick — RECOVERED by the kicking team at ${fieldPosStr(spot)}`, 'big');
    queueBanner('ONSIDE KICK RECOVERED!', ctx.team.abbr + ' KEEPS THE BALL', 2.2, '#ffd000');
  } else {
    changePoss(100 - spot); hype(r, 1.2);
    pbpLog(`${ctx.team.abbr} onside kick — recovered by ${M.T[r].team.abbr} at ${fieldPosStr(M.los)}`, '', k);
    queueBanner('ONSIDE KICK', M.T[r].team.abbr + ' RECOVERS', 1.8, '#ffffff');
  }
  queueBanner(null, null, 0, null, contPlay);
}
// ---------------- play-by-play ----------------
function clockStr() { const s = Math.max(0, Math.ceil(M.clock)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function pbpLog(txt, kind, side) {
  if (!M || !M.pbp) return;
  const s = side || M.poss;
  M.pbp.push({ q: M.qtr, clk: clockStr(), tm: M.T[s] ? M.T[s].team.abbr : '', txt, kind: kind || '', sc: `${M.T.away.team.abbr} ${M.score.away} - ${M.score.home} ${M.T.home.team.abbr}` });
  if (typeof GameUI !== 'undefined' && GameUI.ticker) GameUI.ticker(txt, kind);
}
const pn = e => e && e.p ? (e.p._filler ? e.pos : pname(e.p)) : '?';
function queueBanner(text, sub, dur, color, fn) { M.bannerQ.push({ text, sub, dur, color, fn, t: 0 }); if (!M.banner) nextBanner(); }
function nextBanner() {
  M.banner = M.bannerQ.shift() || null;
  if (M.banner && !M.banner.text) { const fn = M.banner.fn; M.banner = null; if (fn) fn(); if (!M.banner && M.bannerQ.length) nextBanner(); }
}
function toPlaycall() {
  if (M.phase === 'final') return;
  M.phase = 'playcall'; M.fourthGo = false;
  M.ents = []; M.play = null; M.ball = null;
  const off = offC();
  if (off.isUser || defC().isUser) GameUI.showPlaycall();
}
function fieldPosStr(los) { return los === 50 ? 'MIDFIELD' : los < 50 ? 'OWN ' + Math.round(los) : 'OPP ' + Math.round(100 - los); }
function downStr() {
  if (M.twoPt) return '2-PT TRY';
  const d = ['1ST', '2ND', '3RD', '4TH'][M.down - 1] || '4TH';
  return d + ' & ' + (M.los + M.togo >= 100 ? 'GOAL' : Math.max(1, Math.round(M.togo)));
}

// ---------------- CPU play calling ----------------
function cpuOffPlay() {
  const pb = OFF_PLAYBOOKS[offC().offPB].plays;
  let runP = M.togo >= 7 ? 0.15 : M.togo <= 2 ? 0.6 : 0.45;
  if (M.qtr >= 4 && scoreDiff() < 0 && M.clock < 150) runP = 0.08;
  const want = rnd() < runP ? 'run' : 'pass';
  const opts = pb.filter(p => p.t === want);
  return pick(opts.length ? opts : pb);
}
function cpuDefPlay() {
  const pb = DEF_PLAYBOOKS[defC().defPB].plays;
  const passDown = M.togo >= 7 && M.down >= 2;
  const weights = pb.map(p => {
    let w = 1;
    const blitz = (p.rush || []).length > 0 || p.cov === 'c0';
    if (passDown && (p.cov === 'c4' || p.cov === 'c2' || p.cov === '2m' || p.cov === 'pv')) w += 1.2;
    if (passDown && blitz) w += 0.5;
    if (M.togo <= 3 && (p.cov === 'c1' || p.cov === 'c0' || p.fr === '46')) w += 1;
    if (p.cov === 'pv' && !(M.qtr >= 4 && M.clock < 90 && scoreDiff() < 0)) w = 0.1;
    return w;
  });
  let r = rnd() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pb.length; i++) { r -= weights[i]; if (r <= 0) return pb[i]; }
  return pb[0];
}
function scoreDiff() { return M.score[M.poss] - M.score[other(M.poss)]; } // from offense perspective
function cpuFourthDown() {
  const fgDist = Math.round(100 - M.los + 17);
  const k = offC().L.K[0];
  const range = k ? 38 + k.a.kpw * 0.25 - 2 : 45;
  const late = M.qtr >= 4 && M.clock < 180;
  const diff = scoreDiff();
  if (late && diff < 0 && !(diff >= -3 && fgDist <= range)) return 'go';
  if (fgDist <= range && fgDist <= 58) return 'fg';
  if (M.togo <= 1 && M.los >= 45 && M.los <= 68) return 'go';
  return 'punt';
}

// user chose a play (or special) from the play-call screen
function callPlay(choice) {
  GameUI.hidePlaycall();
  const off = offC();
  if (choice === 'fg') return startKick('fg');
  if (choice === 'punt') return startKick('punt');
  if (choice === 'sim') return simCurrentDrive();
  let op, dp;
  if (off.isUser) { op = choice; dp = cpuDefPlay(); M.lastOp = choice; }
  else {
    // CPU offense on 4th down decides kick first
    if (M.down === 4) { const d = cpuFourthDown(); if (d !== 'go') return startKick(d); }
    if (cpuShouldKneel()) return doKneel();
    op = cpuOffPlay(); dp = choice;
  }
  setupPlay(op, dp);
}
function cpuOnlyContinue() { // used when both teams are CPU (never in normal play) or CPU 4th down kick before user picks
  setupPlay(cpuOffPlay(), cpuDefPlay());
}

// ---------------- play setup ----------------
let _eid = 1;
function addEnt(ctx, p, pos, role, x, y, side) {
  const e = {
    id: _eid++, side, team: ctx, p, pos, role, x, y: clampY(y), vx: 0, vy: 0, face: side === 'off' ? 1 : -1,
    pose: 'stance2', phase: rnd(), poseT: 0, stun: 0, stumble: 0, shedCD: 0, eng: null, fall: 0, fallT: 0,
    hasBall: false, hist: [], homeX: x, homeY: clampY(y), tackleCD: 0, elusiveT: 0, jukeCD: 0, spinT: 0, slowT: 0,
    col: ctx.uni, skin: p.skin || '#b07a4a', seed: rnd() * 6, dvx: 0, dvy: 0,
  };
  M.ents.push(e);
  return e;
}
function filler(pos) { const p = makePlayer(pos, 52, 25); p._filler = true; return p; }

function setupPlay(op, dp) {
  _eid = 1;
  const off = offC(), def = defC();
  if (!M.rebuild) { tickSubs(off, OFF_POS); tickSubs(def, DEF_POS); }
  off.L = activeLineup(off); def.L = activeLineup(def);
  M.ents = [];
  const los = M.los, by = M.ballY;
  const form = FORMS[op.f];
  const fl = op.flip ? -1 : 1; // flipped play: the whole formation is mirrored
  const isRun = op.t === 'run';
  const P = M.play = {
    op, dp, isRun, t: 0, snapT: form.qb[0] <= -3 ? 0.28 : 0.08, over: false, endT: 0, result: null, carrier: null,
    runRead: null, catchT: null, throwT: null, pairs: [], skills: [], ol: [], qb: null, rushers: [], cov: [], dropDone: null,
    qbRan: false, nextDecision: 0, labels: [], turnover: false, gun: form.qb[0] <= -3, fakeT: 0, passer: null, target: null,
  };
  // offense
  const olY = [-5.6, -2.8, 0, 2.8, 5.6]; // wide splits so every lineman reads as his own sprite
  for (let i = 0; i < 5; i++) {
    const e = addEnt(off, off.L.OL[i] || filler('OL'), 'OL', 'ol', los - 0.6, by + olY[i], 'off');
    e.pose = 'stance3'; P.ol.push(e);
  }
  const qb = P.qb = addEnt(off, off.L.QB[0] || filler('QB'), 'QB', 'qb', los + form.qb[0], by + form.qb[1] * fl, 'off');
  qb.pose = P.gun ? 'qbgun' : 'qbuc';
  const used = { WR: 0, TE: 0, RB: 0 };
  form.skill.forEach(([pos, dx, dy], i) => {
    let p, rp = pos;
    if (pos === 'FB') { p = off.L.TE[used.TE++] || off.L.RB[1]; rp = 'TE'; }
    else p = off.L[pos][used[pos]++];
    if (!p) p = filler(rp === 'FB' ? 'TE' : rp);
    const e = addEnt(off, p, rp, 'route', los + dx, by + dy * fl, 'off');
    e.slot = i; e.fb = pos === 'FB'; e.flipped = fl < 0;
    e.pose = (rp === 'RB' || pos === 'FB') ? 'stance2' : (Math.abs(dy) < 6 && rp === 'TE' ? 'stance3' : 'stance2');
    P.skills.push(e);
  });
  // roles
  if (isRun) {
    const carrier = op.c === 'QB' ? qb : P.skills[op.c];
    carrier.role = 'runner'; carrier.delay = op.delay || 0;
    carrier.path = op.path.map(([dx, dy]) => ({ x: los + dx, y: clampY(by + dy * fl) })); carrier.pi = 0;
    if (carrier !== qb) qb.role = 'qbhand';
    let k = 0;
    for (const s of P.skills) {
      if (s === carrier) continue;
      const r = op.r[k++] || 'blk';
      assignRoute(s, r, by);
    }
    P.runner = carrier;
  } else {
    qb.role = 'qb';
    P.skills.forEach((s, i) => assignRoute(s, op.r[i] || 'pp', by));
    // drop point
    const g = P.gun;
    const dx = { q: g ? -6 : -4.5, '5': g ? -7.2 : -6.5, '7': g ? -8.5 : -8, pa: -7, boot: -6.5 }[op.drop] || -7;
    P.drop = { x: los + dx, y: by + (op.drop === 'boot' ? 7 * fl : 0) };
    P.pa = op.drop === 'pa' || op.drop === 'boot';
    if (P.pa) P.fakeT = 0.7;
    let n = 1;
    for (const s of P.skills) if (s.role === 'route') { if (off.isUser) s.label = String(n); s.num = n++; P.labels.push(s); }
  }
  // defense
  const fr = FRONTS[dp.fr];
  const dEnts = [];
  for (let i = 0; i < fr.ids.DL; i++) { const e = addEnt(def, def.L.DL[i] || filler('DL'), 'DL', 'rush', los + fr.DL[i][0], by + fr.DL[i][1], 'def'); e.did = 'DL' + (i + 1); e.pose = 'stance3'; dEnts.push(e); }
  for (let i = 0; i < fr.ids.LB; i++) { const e = addEnt(def, def.L.LB[i] || filler('LB'), 'LB', 'cov', los + fr.LB[i][0], by + fr.LB[i][1], 'def'); e.did = 'LB' + (i + 1); dEnts.push(e); if (fr.LB[i][0] < 2) e.pose = 'stance3'; }
  for (let i = 0; i < fr.ids.CB; i++) { const e = addEnt(def, def.L.CB[i] || filler('CB'), 'CB', 'cov', los + 6, by, 'def'); e.did = 'CB' + (i + 1); dEnts.push(e); }
  for (let i = 0; i < 2; i++) { const e = addEnt(def, def.L.S[i] || filler('S'), 'S', 'cov', los + 12, MID_Y + (i ? 8 : -8), 'def'); e.did = 'S' + (i + 1); dEnts.push(e); }
  if (dp.fr === '46') { const s2 = dEnts.find(e => e.did === 'S2'); s2.x = los + 5; s2.y = by + 6; }
  // CB default alignment over the widest receivers
  const wide = P.skills.filter(s => s.pos !== 'RB' && !s.fb).sort((a, b) => Math.abs(b.y - by) - Math.abs(a.y - by));
  const left = wide.filter(s => s.y < by).sort((a, b) => a.y - b.y), right = wide.filter(s => s.y >= by).sort((a, b) => b.y - a.y);
  const order = [];
  for (let i = 0; i < 4; i++) { if (left[i]) order.push(left[i]); if (right[i]) order.push(right[i]); }
  dEnts.filter(e => e.pos === 'CB').forEach((e, i) => { const r = order[i]; if (r) { e.y = r.y + (r.y < by ? 0.8 : -0.8); e.x = los + 5.5; } else { e.y = by + (i % 2 ? 9 : -9); } e.homeY = e.y; });
  // rushers / coverage split
  const drops = dp.drop || [];
  for (const e of dEnts) {
    if ((e.pos === 'DL' && !drops.includes(e.did)) || (dp.rush || []).includes(e.did)) { e.role = 'rush'; P.rushers.push(e); if (e.pos !== 'DL') { e.blitzer = true; } }
    else { e.role = 'cov'; P.cov.push(e); }
  }
  assignCoverage(P, dp, by);
  // pre-snap alignment by assignment
  for (const e of dEnts) {
    if (e.role === 'rush' && e.blitzer) { e.x = los + 2.2 + rnd(); if (e.pos !== 'LB') { e.y = clampY(e.y + (e.y < by ? 2 : -2)); } }
    const a = e.assign;
    if (!a) continue;
    if (a.type === 'man') {
      const t = a.target;
      e.x = los + (e.pos === 'CB' ? (dp.cov === 'c0' || dp.cov === 'c1' ? 1.5 + rnd() : 3.5 + rnd() * 3) : 4.5);
      e.y = clampY(t.y + (t.y < by ? 0.8 : -0.8));
    } else if (a.deep) {
      if (e.pos === 'CB') { e.x = los + 7; } else { e.x = los + 10 + rnd() * 3; e.y = clampY(a.L.y * 0.6 + by * 0.4); }
    } else {
      if (e.pos === 'S') { e.x = los + 7.5; e.y = clampY((a.L.y + e.y) / 2); }
      if (e.pos === 'DL') { e.x = los + 1; }
    }
    e.homeX = e.x; e.homeY = e.y;
  }
  for (const e of M.ents) { e.face = e.side === 'off' ? 1 : -1; e.homeX = e.x; e.homeY = e.y; }
  // ball
  const center = P.ol[2];
  center.hasBall = true;
  M.ball = { state: 'pre', x: los, y: by, z: 0, holder: center };
  // user control
  const us = userSide();
  M.ctrl = null;
  if (M.poss !== us) {
    const lbs = P.cov.filter(e => e.pos === 'LB');
    M.ctrl = lbs[Math.floor(lbs.length / 2)] || P.cov[0] || M.ents.find(e => e.side === 'def');
  }
  // the CPU defense sometimes shows press man before the snap
  if (off.isUser && !M.rebuild && (dp.cov === 'c0' || dp.cov === 'c1' || dp.cov === '2m') && rnd() < 0.45) psPress();
  M.phase = 'presnap'; M.presnapT = 0;
  if (!M.rebuild) {
    // play clock: what's left of 40 seconds after the huddle when the clock is running, otherwise a fresh 25
    M.clkRun = false; // the game clock waits for the snap; only the short runoff comes off between plays
    M.pclk = 25;
    M.camX = clamp(los - 20, -14, 114 - VIEW_W / YDX);
  }
  if (!M.refsPlaced) { placeRefs(); M.refsPlaced = true; }
  if (typeof GameUI !== 'undefined') { GameUI.psMode = ''; GameUI.presnap(); }
}
function assignRoute(s, r, by) {
  if (r === 'pp') { s.role = 'pp'; return; }
  if (r === 'blk') { s.role = 'blk'; return; }
  const R = ROUTES[r] || ROUTES.go;
  const out = Math.abs(s.y - by) < 0.5 ? (s.flipped ? -1 : 1) : Math.sign(s.y - by);
  s.role = 'route'; s.rname = r; s.sit = !!R.sit;
  // near the goal line a route stops at the back of the end zone instead of running out of it
  s.pts = R.p.map(([dx, dy]) => ({ x: Math.min(s.x + dx, X_ENDLINE_IN), y: clampY(s.y + dy * out) })); s.ri = 0;
}
function assignCoverage(P, dp, by) {
  const cov = COVERAGES[dp.cov];
  const los = M.los;
  let pool = P.cov.slice();
  const take = e => { pool = pool.filter(x => x !== e); };
  for (const [z, pref] of cov.deep) {
    if (!pool.length) break;
    const Z = ZONES[z];
    let cand = pool.filter(e => e.pos === pref);
    if (!cand.length) cand = pool.filter(e => e.pos === 'S' || e.pos === 'CB');
    if (!cand.length) cand = pool;
    const e = cand.sort((a, b) => Math.abs(a.y - Z[1]) - Math.abs(b.y - Z[1]))[0];
    e.assign = { type: 'zone', L: { x: los + Z[0], y: Z[1] }, deep: true, z }; take(e);
  }
  if (cov.man) {
    const targets = P.skills.slice().sort((a, b) => {
      const rk = s => s.pos === 'WR' ? 0 : s.pos === 'TE' && !s.fb ? 1 : 2;
      return rk(a) - rk(b) || Math.abs(b.y - by) - Math.abs(a.y - by);
    });
    for (const t of targets) {
      if (!pool.length) break;
      const pref = t.pos === 'WR' ? ['CB', 'S'] : t.pos === 'TE' && !t.fb ? ['S', 'LB'] : ['LB', 'S'];
      let cand = pool.filter(e => pref.includes(e.pos));
      if (!cand.length) cand = pool;
      const e = cand.sort((a, b) => Math.abs(a.y - t.y) - Math.abs(b.y - t.y))[0];
      e.assign = { type: 'man', target: t }; take(e);
    }
    for (const e of pool.slice()) {
      if (cov.extraRush) { e.role = 'rush'; e.blitzer = true; P.rushers.push(e); take(e); continue; }
      const Z = ZONES[cov.under[0] || 'hookM'];
      e.assign = { type: 'zone', L: { x: los + Z[0], y: Z[1] }, deep: false }; take(e);
    }
  } else {
    for (const z of cov.under) {
      if (!pool.length) break;
      const Z = ZONES[z];
      const e = pool.slice().sort((a, b) => (Math.abs(a.y - Z[1]) + (a.pos === 'CB' && !z.startsWith('flat') ? 4 : 0)) - (Math.abs(b.y - Z[1]) + (b.pos === 'CB' && !z.startsWith('flat') ? 4 : 0)))[0];
      e.assign = { type: 'zone', L: { x: los + Z[0], y: Z[1] }, deep: false, z }; take(e);
    }
    for (const e of pool) e.assign = { type: 'zone', L: { x: los + 8, y: e.y }, deep: false };
  }
  P.cov = P.cov.filter(e => e.role === 'cov');
}

// ---------------- snap ----------------
function snapBall() {
  const P = M.play;
  if (M.phase !== 'presnap') return;
  // pre-snap flags: a loud road crowd makes false starts more likely
  if (!M.twoPt && !P.kick) {
    const loud = M.poss === 'away' ? 0.006 + clamp(M.T.home.adj || 0, 0, 2) * 0.003 : 0;
    if (rnd() < (0.005 + loud) * GSET.pen) { GameUI.hidePresnap(); return preSnapFlag('FALSE START', M.poss); }
    if (rnd() < 0.007 * GSET.pen) { GameUI.hidePresnap(); return preSnapFlag('OFFSIDES', other(M.poss)); }
  }
  M.phase = 'live';
  P.t = 0;
  M.lastRunoff = 0; M.clkRun = false; M.pclk = null;
  for (const k of [' ', 'Shift', '1', '2', '3', '4', '5', 'x', 'X', 'f', 'F', 'v', 'V', 'h', 'H']) KEYS[k] = false;
  const c = P.ol[2]; c.hasBall = false;
  M.ball = { state: 'snap', x: c.x, y: c.y, z: 0, sx: c.x, sy: c.y, holder: null, t: 0 };
  SFX.hike();
  for (const e of M.ents) { e.pose = 'run'; e.react = 0.14 + (100 - A(e, 'awr')) * 0.005; }
  for (const e of P.ol) e.pose = 'block';
  snapExtras();
  GameUI.hidePresnap();
}

// ---------------- per-frame update ----------------
// ---------------- instant replay ----------------
function replaysOn() { try { return localStorage.getItem('pixelGridiron.replay') !== 'off'; } catch (e) { return true; } }
function recordFrame() {
  if (!M.rec || M.rec.play !== M.play) M.rec = { play: M.play, frames: [], n: 0 };
  if (M.rec.n++ % 2) return;
  M.rec.frames.push({ ents: M.ents.map(e => Object.assign({}, e)), ball: M.ball ? Object.assign({}, M.ball) : null, camX: M.camX, camY: M.camY });
  if (M.rec.frames.length > 400) M.rec.frames.shift();
}
function startReplay() {
  if (!M.rec || M.phase === 'final') return;
  const fr = M.rec.frames;
  M.replay = { frames: fr.slice(Math.max(0, fr.length - 150)), i: 0, t: 0, rest: M.bannerQ.splice(0), saved: { ents: M.ents, ball: M.ball, phase: M.phase, camX: M.camX, camY: M.camY } };
  M.phase = 'replay'; KEYS[' '] = false; KEYS.Enter = false; PTR.clickQueue.length = 0;
}
function replayTick(dt) {
  const R = M.replay; R.t += dt; R.i += 0.3;
  const skip = R.t > 0.4 && (KEYS[' '] || KEYS.Enter || PTR.clickQueue.length);
  if (R.i >= R.frames.length - 1 || skip) {
    KEYS[' '] = false; KEYS.Enter = false; PTR.clickQueue.length = 0;
    Object.assign(M, R.saved); M.replay = null;
    M.bannerQ = R.rest.concat(M.bannerQ); if (!M.banner) nextBanner();
    return;
  }
  const f = R.frames[Math.floor(R.i)];
  M.ents = f.ents; M.ball = f.ball; M.camX = f.camX; M.camY = f.camY;
}
function drawWeather(ctx) {
  const w = M.wx; if (!w || (w.k === 'clear' && w.wind < 14)) return;
  const P = M.wxP || (M.wxP = []), wind = w.dir * w.wind;
  const n = w.k === 'rain' ? 150 : w.k === 'snow' ? 120 : 16;
  while (P.length < n) P.push({ x: rnd() * VIEW_W, y: rnd() * VIEW_H, s: 0.6 + rnd() * 0.8, ph: rnd() * 6 });
  const wrap = p => { if (p.y > VIEW_H) p.y -= VIEW_H; if (p.y < 0) p.y += VIEW_H; if (p.x > VIEW_W) p.x -= VIEW_W; if (p.x < 0) p.x += VIEW_W; };
  if (w.k === 'rain') {
    ctx.fillStyle = 'rgba(25,40,75,0.18)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(190,210,255,0.5)';
    for (const p of P) { p.y += 6 * p.s; p.x += wind * 0.05 * p.s; wrap(p); for (let k = 0; k < 4; k++) ctx.fillRect(Math.round(p.x + wind * 0.012 * k), Math.round(p.y + k * 1.6), 1, 1); }
  } else if (w.k === 'snow') {
    ctx.fillStyle = 'rgba(235,240,255,0.10)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (const p of P) { p.y += 0.7 * p.s; p.x += Math.sin(M.time * 1.4 + p.ph) * 0.35 + wind * 0.02; wrap(p); ctx.fillStyle = p.s > 1.1 ? '#ffffff' : 'rgba(255,255,255,0.7)'; const sz = p.s > 1.1 ? 2 : 1; ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz); }
  } else {
    ctx.fillStyle = 'rgba(225,205,150,0.55)';
    for (const p of P) { p.x += wind * 0.14 * p.s; p.y += Math.sin(M.time * 3 + p.ph) * 0.4; wrap(p); ctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 1); }
  }
}

function update(dt) {
  M.time += dt;
  for (const s of ['home', 'away']) { const d = M.score[s] - M.lastSc[s]; if (d) { M.qs[s][Math.min(4, M.qtr - 1)] += d; M.lastSc[s] = M.score[s]; } }
  camTick(dt);
  if (M.replay) return replayTick(dt);
  { // crowd noise follows the situation
    const lvl = crowdLevel();
    if (Math.abs(lvl - (M._lvl || 0)) > 0.05) {
      M._lvl = lvl; SFX.setLoud(lvl);
    }
  }
  if (M.banner) { M.banner.t += dt; if (M.banner.t >= M.banner.dur) { const fn = M.banner.fn; M.banner = null; if (fn) fn(); if (!M.banner) nextBanner(); } }
  for (const p of M.parts) { p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; if (p.g) p.vy += p.g * dt; }
  M.parts = M.parts.filter(p => p.t < p.life);
  if (M.paused) return;
  if (M.phase === 'presnap') {
    M.presnapT += dt;
    for (const e of M.ents) animate(e, dt);
    presnapTick(dt);
    if (M.phase !== 'presnap') return;
    const userOff = offC().isUser;
    // the CPU offense gives a defending user a beat to shift; it hurries in the two-minute drill
    // against a defending user the CPU QB surveys the defense for several seconds, so there's time to shift, press and spy
    if (!userOff && M.presnapT > (defC().isUser && !cpuHurry() ? (M.play && M.play.cpuSnapAt) || 6.5 : 1.4)) snapBall();
    if (userOff && (KEYS[' '] || KEYS.Enter) && M.presnapT > 0.3) { KEYS[' '] = false; KEYS.Enter = false; snapBall(); }
  } else if (M.phase === 'live') {
    updatePlay(dt);
    for (const e of M.ents) e.run = (e.run || 0) + Math.hypot(e.vx, e.vy) * dt;
    if (M.play && !M.play.kick && !M.play.over) M.ts[M.poss].top += dt;
    if (M.phase === 'live' || M.phase === 'post') recordFrame();
  } else if (M.phase === 'kick') {
    updateKick(dt);
  } else if (M.phase === 'kickaim') {
    updateKickAim(dt);
  } else if (M.phase === 'post') {
    postPhaseTick(dt);
  }
  // stadium life: officials, sideline, crowd
  updateRefs(dt);
  if (M.hype > 0) M.hype = Math.max(0, M.hype - dt);
  crowdSurges(dt);
  updateSideline(M.side, { los: M.los, fd: M.play && M.play.kick === 'kickoff' ? M.los : M.los + M.togo, down: M.down, hype: M.hype, hypeTeam: M.hypeTeam, t: M.time, dt, live: M.phase === 'live' });

  // camera (60 yards wide, scrolls vertically too)
  const viewYds = VIEW_W / YDX;
  let tx = M.los - 20, ty = M.ballY;
  if (M.ball && (M.phase === 'live' || M.phase === 'post' || M.phase === 'kick')) {
    tx = M.ball.x - (M.ball.state === 'air' || M.ball.state === 'kick' ? 26 : 22);
    // lead the runner: the camera looks ahead in the direction he's going
    const h = M.ball.holder;
    if (h && M.ball.state === 'held' && M.phase === 'live') tx += clamp(h.vx * 0.45, -5, 5);
    ty = M.ball.y;
    if (M.ball.state === 'air') ty = (M.ball.y + M.ball.ty) / 2;
  }
  if (M.play && M.play.carrier && M.play.carrier.side === 'def' && M.ball.holder) tx = M.ball.x - 38;
  tx = clamp(tx, -14, 114 - viewYds);
  M.camX += (tx - M.camX) * Math.min(1, dt * 4);
  let tcy = clamp(FIELD_TOP + ty * YDY - VIEW_H / 2 + 10, 0, CAMY_MAX);
  // between plays, pan toward the stands and the home bench (keeping the ball in view)
  if (M.phase === 'playcall' || M.phase === 'banner' || (M.phase === 'post' && M.hype > 1)) tcy = clamp(FIELD_TOP + ty * YDY - VIEW_H + 70, 0, CAMY_MAX);
  M.camY = (M.camY == null ? tcy : M.camY + (tcy - M.camY) * Math.min(1, dt * 3.5));
}

function userInput() {
  let ix = 0, iy = 0;
  if (KEYS.ArrowRight || KEYS.d || KEYS.D) ix += 1;
  if (KEYS.ArrowLeft || KEYS.a || KEYS.A) ix -= 1;
  if (KEYS.ArrowDown || KEYS.s || KEYS.S) iy += 1;
  if (KEYS.ArrowUp || KEYS.w || KEYS.W) iy -= 1;
  if (!ix && !iy && PTR.down && M.ctrlEnt) {
    const wx = PTR.x / YDX + M.camX, wy = (PTR.y + CAMY - FIELD_TOP) / YDY;
    const dx = wx - M.ctrlEnt.x, dy = wy - M.ctrlEnt.y, d = Math.hypot(dx, dy);
    if (d > 0.8) { ix = dx / d; iy = dy / d; }
  }
  const d = Math.hypot(ix, iy);
  return d ? { x: ix / d, y: iy / d } : null;
}

function updatePlay(dt) {
  const P = M.play, B = M.ball;
  P.t += dt;
  if (!P.over) M.clock = Math.max(0, M.clock - dt);
  if (P.kick && !P.turnover && !P.over) kickPlayUpdate(dt);
  const us = userSide();
  // ---- ball snap travel ----
  if (B.state === 'snap') {
    B.t += dt;
    const k = clamp(B.t / P.snapT, 0, 1);
    B.x = B.sx + (P.qb.x - B.sx) * k; B.y = B.sy + (P.qb.y - B.sy) * k; B.z = Math.sin(k * Math.PI) * 0.5;
    if (k >= 1) { giveBall(P.qb); if (P.runner === P.qb) { P.carrier = P.qb; P.runRead = P.t + 0.15; } }
  }
  // ---- determine user controlled entity ----
  let ctrl = null;
  const holder = B.holder;
  if (!P.over) {
    if (holder && holder.team.isUser && B.state === 'held') ctrl = holder;
    else if (!(B.state === 'air' && offC().isUser) && !(B.state === 'snap' && offC().isUser)) {
      // user is chasing: on defense, or on offense after a turnover
      if (!M.ctrl || !M.ctrl.team.isUser || M.ctrl.fall || M.ctrl === holder) {
        M.ctrl = holder && !holder.team.isUser ? nearestTo(holder, e => e.team.isUser && !e.fall) : (M.ctrl && M.ctrl.team.isUser && M.ctrl !== holder ? M.ctrl : null);
      }
      ctrl = M.ctrl && M.ctrl.team.isUser ? M.ctrl : null;
    }
  }
  // Career Mode player lock: you only ever control your own athlete
  // (a QB on offense still runs the pocket and throws; on kicks you only run if you're the one with the ball)
  const lockOn = !!M.opts.lockPid;
  const lock = lockOn ? M.ents.find(e => e.p && e.p.id === M.opts.lockPid && e.team.isUser) : null;
  const lockQBMode = !!(lock && !P.kick && lock.pos === 'QB' && lock.side === 'off');
  if (lockOn && !lockQBMode) {
    if (!lock || lock.fall || P.over) ctrl = null;
    else if (P.kick) ctrl = lock === holder ? lock : null;
    else if (lock.side === 'off') ctrl = (typeof lockOffCtrl === 'function' ? lockOffCtrl(lock, P, B) : lock === holder || (lock.role === 'route' && B.state !== 'air')) ? lock : null;
    else ctrl = lock;
    M.ctrl = ctrl;
  } else if (lockQBMode && holder && holder !== lock) {
    // a career QB runs only himself: a teammate with the ball runs on his own, and after a turnover the QB chases
    ctrl = holder.team.isUser || lock.fall ? null : lock;
    M.ctrl = ctrl;
  }
  M.lockQB = lockOn && !lockQBMode;
  M.ctrlEnt = ctrl;
  const inp = ctrl ? userInput() : null;
  // ---- actions (keys) ----
  if (KEYS[' ']) {
    KEYS[' '] = false;
    if (ctrl && ctrl === holder) doJuke(ctrl, inp);
    else if (ctrl && !lockOn) switchDefender();
  }
  if (KEYS.Shift) { KEYS.Shift = false; if (ctrl && ctrl === holder) doSpin(ctrl); }
  // ball-carrier moves (not for a QB still in the pocket) and the defender's dive
  const inPocketQB = holder && holder === P.qb && holder.role === 'qb' && !P.qbRan;
  if (ctrl && ctrl === holder && !inPocketQB && !P.over) {
    if (KEYS.f || KEYS.F) { KEYS.f = KEYS.F = false; doStiff(ctrl); }
    if (KEYS.h || KEYS.H) { KEYS.h = KEYS.H = false; doHurdle(ctrl); }
    if (KEYS.v || KEYS.V) { KEYS.v = KEYS.V = false; doDiveRun(ctrl); }
  } else if (ctrl && ctrl !== holder && (KEYS.v || KEYS.V)) { KEYS.v = KEYS.V = false; if (holder && holder.team !== ctrl.team) doDiveTackle(ctrl, holder); }
  if (ctrl) ctrl.sprinting = !!(KEYS.z || KEYS.Z) && !inPocketQB;
  // throws by user: a tap is a bullet, holding the key (or the mouse) floats a lob
  let waiting = false;
  if (offC().isUser && !M.lockQB && holder === P.qb && P.qb.role === 'qb' && !P.qbRan && B.state === 'held' && !P.over) {
    for (const q of (M.throwQ || []).splice(0)) { const r = P.labels.find(s => s.num === q.n); if (r) throwTo(P.qb, r, q.lob ? 'lob' : 'bullet'); }
    if (KEYS.x || KEYS.X) { KEYS.x = KEYS.X = false; throwAway(P.qb); }
    while (PTR.clickQueue.length) {
      const c = PTR.clickQueue[0], now = performance.now();
      if (!c.up && now - (c.t || 0) < 420) { waiting = true; break; }
      PTR.clickQueue.shift();
      const lob = ((c.up || now) - (c.t || now)) > 200;
      const wx = c.x / YDX + M.camX, wy = (c.y + CAMY - FIELD_TOP) / YDY;
      let best = null, bd = 3.2;
      for (const r of P.labels) { const d = Math.hypot(r.x - wx, (r.y - wy) * 0.8 + 1.2); if (d < bd) { bd = d; best = r; } }
      if (best) { throwTo(P.qb, best, lob ? 'lob' : 'bullet'); PTR.down = false; }
    }
  } else if (M.throwQ) M.throwQ.length = 0;
  if (!waiting) PTR.clickQueue.length = 0;
  for (const k of ['1', '2', '3', '4', '5', 'x', 'X']) KEYS[k] = false;
  // ---- behaviours ----
  for (const e of M.ents) {
    e.dvx = 0; e.dvy = 0; e.mul = 1;
    if (e.stun > 0) e.stun -= dt;
    if (e.shedCD > 0) e.shedCD -= dt;
    if (e.tackleCD > 0) e.tackleCD -= dt;
    if (e.elusiveT > 0) e.elusiveT -= dt;
    if (e.jukeCD > 0) e.jukeCD -= dt;
    if (e.spinT > 0) e.spinT -= dt;
    if (e.slowT > 0) e.slowT -= dt;
    if (e.stumble > 0) e.stumble -= dt;
    if (e.stiffT > 0) e.stiffT -= dt;
    if (e.hurdleT > 0) e.hurdleT -= dt;
    if (e.pickCD > 0) e.pickCD -= dt;
    if (e.diveTackleT > 0) { e.diveTackleT -= dt; if (e.diveTackleT <= 0 && !P.over) { e.fall = 1; e.fallT = 0; e.diving = true; e.getUp = true; } else { e.mul = 1; continue; } }
    sprintTick(e, dt);
    if (e.fall) { e.fallT += dt; if (P.over && !e.carrying && e.fallT > 0.8) e.getUp = true; if (e.getUp && e.fallT > 1.1) { e.fall = 0; e.fallT = 0; e.diving = false; e.getUp = false; } continue; }
    if (P.over) { postBehave(e); continue; }
    if (e.eng) continue;
    if (e.stun > 0) { e.mul = 0.2; continue; }
    if (B.state === 'loose' && e !== ctrl) { looseChase(e); continue; }
    if (e === ctrl && inp) {
      e.dvx = inp.x; e.dvy = inp.y; e.mul = 1;
      if (e.role === 'qb' && !P.qbRan) { e.mul = 0.8; if (!P.dropDone && P.t > (P.fakeT || 0) + 0.2) P.dropDone = P.t; }
      if (e === holder && !P.windup) e.pose = 'carry';
      continue;
    }
    // Career Mode player lock: your athlete only moves when you move him (extras59 decides)
    if (e === ctrl && lockOn && !lockQBMode && typeof lockIdle === 'function' && lockIdle(e, P)) continue;
    if (e === ctrl && e === holder && e.role === 'qb' && !P.qbRan) { qbBehaviour(e, P, true); continue; }
    if (P.kick && !P.turnover) kickBehaviour(e, P);
    else if (e.side === 'off') offBehaviour(e, P); else defBehaviour(e, P);
  }
  // ---- engagements ----
  updateEngagements(dt);
  // ---- integrate ----
  for (const e of M.ents) {
    if (e.fall) { e.vx *= 0.86; e.vy *= 0.86; }
    else if (e.diveTackleT > 0) { e.vx *= 0.97; e.vy *= 0.97; }
    else if (!e.eng) {
      const ms = maxSpd(e) * e.mul * (e.slowT > 0 ? 0.7 : 1) * (e.spinT > 0 ? 0.8 : 1) * (e.sprinting && e.sprintE > 0.02 ? 1.12 : 1) * (e.hurdleT > 0 ? 0.95 : 1);
      const tvx = e.dvx * ms, tvy = e.dvy * ms;
      const k = Math.min(1, (3.2 + A(e, 'agi') * 0.05) * dt);
      e.vx += (tvx - e.vx) * k; e.vy += (tvy - e.vy) * k;
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (e !== B.holder) e.y = clamp(e.y, -1, FIELD_W + 1);
    e.hist.push(e.x, e.y); if (e.hist.length > 80) e.hist.splice(0, 2);
  }
  separate();
  // ---- throwing motion: the ball leaves the hand at the end of the windup ----
  if (P.windup) {
    const W = P.windup;
    if (P.over || B.holder !== W.qb || W.qb.fall || P.qbRan) P.windup = null;
    else if ((W.t -= dt) <= 0) { P.windup = null; W.go(); }
  }
  // ---- ball ----
  if (B.state === 'held' && B.holder) { B.x = B.holder.x; B.y = B.holder.y; B.z = 0.6; }
  else if (B.state === 'air') updateBallAir(dt);
  else if (B.state === 'loose' && !P.over) updateLoose(dt);
  // handoff
  if (P.isRun && P.runner !== P.qb && B.holder === P.qb && !P.carrier) {
    const r = P.runner;
    const late = P.t > 1.4 + (r.delay || 0) && dist(r, P.qb) < 3.5;
    if ((P.t > 0.25 + (r.delay || 0) && dist(r, P.qb) < 1.4) || late) { giveBall(r); P.carrier = r; P.runRead = P.t; P.qb.pose = 'handoff'; P.qb.poseT = 0; P.qb.role = 'fake'; SFX.catchB(); }
  }
  // QB crossing LOS becomes runner
  if (!P.isRun && B.holder === P.qb && P.qb.x > M.los + 0.3 && !P.qbRan) { P.qbRan = true; P.carrier = P.qb; P.runRead = P.t; P.qb.role = 'runner'; for (const s of P.labels) s.label = null; }
  // scramble out of pocket (user moves QB far laterally) -> still can throw; labels stay
  // ---- contact / tackles ----
  if (!P.over && B.state === 'held' && B.holder && B.holder.side !== undefined) checkTackles(B.holder);
  // ---- boundaries ----
  if (!P.over && B.state === 'held' && B.holder) {
    const h = B.holder;
    const offHolder = h.side === 'off';
    if (offHolder && h.x >= 100 && h !== P.ol[2]) endPlay({ kind: 'td', spot: 100 }, h);
    else if (!offHolder && h.x <= 0) endPlay({ kind: 'deftd', spot: 0 }, h);
    else if (h.y < 0 || h.y > FIELD_W) endPlay({ kind: offHolder ? 'oob' : 'retoob', spot: clamp(h.x, offHolder ? 0.5 : -9, offHolder ? 99.5 : 110) }, h);
  }
  if (!P.over && P.t > 14) endPlay({ kind: B.holder ? 'tackle' : 'inc', spot: B.holder ? B.holder.x : M.los }, B.holder);
  for (const e of M.ents) animate(e, dt);
  if (P.over) { P.endT += dt; if (P.endT > 1.1) finishPlay(); }
}
function nearestTo(t, filt) { let b = null, bd = 1e9; for (const e of M.ents) { if (!filt(e)) continue; const d = dist(e, t); if (d < bd) { bd = d; b = e; } } return b; }
function switchDefender() {
  const us = userSide();
  const B = M.ball;
  const target = B.state === 'air' ? { x: B.tx, y: B.ty } : B;
  const e = nearestTo(target, x => x.team.isUser && !x.fall && x !== B.holder);
  if (e) { M.ctrl = e; SFX.click(); }
}
function giveBall(e) { const B = M.ball; for (const x of M.ents) x.hasBall = false; B.state = 'held'; B.holder = e; e.hasBall = true; }

// ---------------- offense AI ----------------
function moveTo(e, tx, ty, mul) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
  if (d < 0.15) { e.dvx = 0; e.dvy = 0; return d; }
  const arrive = Math.min(1, d / 0.9);
  e.dvx = dx / d * arrive; e.dvy = dy / d * arrive; e.mul = mul == null ? 1 : mul;
  return d;
}
function offBehaviour(e, P) {
  const B = M.ball;
  if (e.role === 'qbhand') {
    const r = P.runner, p0 = r.path[0];
    if (!P.mesh) {
      const dx = e.homeX - p0.x, dy = e.homeY - p0.y, n = Math.hypot(dx, dy) || 1;
      P.mesh = { x: p0.x + dx / n * 0.9, y: p0.y + dy / n * 0.9 };
    }
    moveTo(e, P.mesh.x, P.mesh.y, 0.75); e.face = 1; e.pose = 'handoff'; return;
  }
  if (e === B.holder && B.state === 'held') {
    if (e.role === 'qb' && !P.qbRan) return qbBehaviour(e, P, false);
    return carrierAI(e, e.side === 'off' && !P.turnover ? 1 : -1);
  }
  if (P.turnover) return pursue(e, B.holder);
  if (e.role === 'fake') { moveTo(e, M.los - 6, M.ballY - 4, 0.45); return; }
  if (e.role === 'runner') {
    if (P.isRun && P.runner === e && !P.carrier) {
      if (P.t < (e.delay || 0)) { e.dvx = 0; e.dvy = 0; return; }
      const t0 = e.path[0];
      moveTo(e, t0.x, t0.y, e.delay ? 0.9 : 0.75);
      return;
    }
  }
  const carrierActive = P.carrier && P.carrier.side === 'off' && (P.carrier !== P.qb || P.qbRan || P.isRun);
  if (e.role === 'ol' || e.role === 'pp') {
    if (P.isRun || (carrierActive && P.carrier.x > M.los)) return runBlock(e, P, false);
    if (e.role === 'pp' && P.pa && P.t < P.fakeT && e.pos === 'RB') { moveTo(e, M.los - 2.5, M.ballY + 1.5, 0.6); return; }
    return passBlock(e, P);
  }
  if (e.role === 'blk') return runBlock(e, P, true);
  if (e.role === 'route') {
    // chasing the ball: a throw that drifts past the sideline (or end line) doesn't drag him off the field;
    // he stops at the boundary with his feet in, where a toe-tap catch is still possible
    const bin = B.state === 'air' ? inField(B.tx, B.ty) : null;
    if (bin && B.tipped && dist(e, bin) < 8) { moveTo(e, bin.x, bin.y, 1); return; }
    if (bin && B.target === e) {
      const rem = B.T - B.t;
      const d = dist(e, bin);
      if (d / maxSpd(e) < rem + 0.45) { moveTo(e, bin.x, bin.y, 1); return; }
    }
    if (carrierActive && P.carrier !== e) {
      if (P.completion && dist(e, P.carrier) > 9) { moveTo(e, P.carrier.x + 3, e.y, 0.55); return; } // too far away to help
      return runBlock(e, P, true);
    }
    return runRoute(e);
  }
}
// the nearest spot to (x, y) a receiver can stand on with both feet in bounds
function inField(x, y) { return { x: Math.min(x, 109.6), y: clamp(y, 0.3, FIELD_W - 0.3) }; }
function runRoute(e) {
  if (M.play.t < 0.05) return;
  if (e.ri >= e.pts.length) {
    if (e.sit) {
      // settle, face QB, find soft spot slightly
      e.dvx = 0; e.dvy = 0; e.face = -1; e.settled = true; return;
    }
    const a = e.pts[e.pts.length - 2] || { x: e.homeX, y: e.homeY }, b = e.pts[e.pts.length - 1];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    e.dvx = dx / d; e.dvy = dy / d;
    if (e.y < 2.5 && e.dvy < 0) e.dvy = 0; if (e.y > FIELD_W - 2.5 && e.dvy > 0) e.dvy = 0;
    // at the back of the end zone: don't run out the back; drift along the end line, or settle and look for the ball
    if (e.x >= X_ENDLINE_IN - 0.6 && e.dvx > 0) {
      e.dvx = 0;
      if (Math.abs(e.dvy) < 0.35 || e.y < 2.5 || e.y > FIELD_W - 2.5) { e.dvx = 0; e.dvy = 0; e.face = -1; e.settled = true; return; }
    }
    const n = Math.hypot(e.dvx, e.dvy) || 1; e.dvx /= n; e.dvy /= n;
    return;
  }
  const t = e.pts[e.ri];
  const d = Math.hypot(t.x - e.x, t.y - e.y);
  if (d < 0.7) {
    e.ri++;
    // sharp cut: lose speed based on agility
    const keep = 0.45 + A(e, 'agi') * 0.005;
    e.vx *= keep; e.vy *= keep;
    return runRoute(e);
  }
  e.dvx = (t.x - e.x) / d; e.dvy = (t.y - e.y) / d;
}
function passBlock(e, P) {
  const qb = P.qb;
  if (!e.blkT || e.blkT <= 0 || !e.tgt || e.tgt.eng || e.tgt.fall) {
    e.blkT = 0.25; e.tgt = null;
    let best = null, bs = 1e9;
    for (const r of P.rushers) {
      if (r.eng || r.fall) continue;
      const d = dist(e, r);
      if (d > 7.5) continue;
      const s = d + Math.abs(r.y - e.homeY) * 0.7;
      if (s < bs) { bs = s; best = r; }
    }
    e.tgt = best;
  }
  e.blkT -= DT;
  e.pose = 'block'; e.face = 1;
  if (e.tgt) {
    const r = e.tgt;
    const dx = qb.x - r.x, dy = qb.y - r.y, d = Math.hypot(dx, dy) || 1;
    moveTo(e, r.x + dx / d * 0.9, r.y + dy / d * 0.9, 0.9);
    if (dist(e, r) < 1.05 && !r.eng && r.shedCD <= 0) engage(e, r);
  } else {
    moveTo(e, e.homeX - 1.3, e.homeY, 0.5);
  }
}
function runBlock(e, P, skill) {
  const c = P.carrier || P.runner || P.qb;
  if (!e.blkT || e.blkT <= 0 || !e.tgt || e.tgt.eng || e.tgt.fall) {
    e.blkT = 0.3; e.tgt = null;
    let best = null, bs = 1e9;
    for (const d of M.ents) {
      if (d.side !== 'def' || d.eng || d.fall) continue;
      if (d.x < e.x - 2.5) continue;
      const dd = dist(e, d);
      if (dd > (skill ? 9 : 7)) continue;
      let s = dd + (skill ? 0 : (d.pos === 'DL' ? 0 : 1.5)) + dist(d, c) * 0.25;
      if (M.ents.some(o => o !== e && o.side === 'off' && o.tgt === d)) s += 4; // avoid double teams
      if (s < bs) { bs = s; best = d; }
    }
    e.tgt = best;
  }
  e.blkT -= DT;
  if (e.tgt) {
    const d = e.tgt;
    const dx = c.x - d.x, dy = c.y - d.y, n = Math.hypot(dx, dy) || 1;
    moveTo(e, d.x + dx / n * 0.8, d.y + dy / n * 0.8, 0.95);
    e.pose = dist(e, d) < 2.5 ? 'block' : 'run';
    if (dist(e, d) < 1.05 && !d.eng && d.shedCD <= 0 && d !== M.ball.holder) engage(e, d);
  } else {
    moveTo(e, Math.max(e.x + 3, c.x + 4), e.y, 0.7);
  }
}
function qbBehaviour(qb, P, userIdle) {
  const B = M.ball;
  if (B.state === 'snap' || B.holder !== qb) return;
  if (P.windup) { qb.dvx = 0; qb.dvy = 0; return; }
  // play-action fake
  if (P.pa && P.t < P.fakeT) {
    qb.pose = 'handoff'; qb.face = 1;
    moveTo(qb, P.gun ? qb.x : M.los - 2.8, M.ballY + 0.6, 0.6);
    return;
  }
  const d = dist(qb, P.drop);
  if (!P.dropDone) {
    if (d < 0.45 || P.t > 2.4) { P.dropDone = P.t; P.nextDecision = P.t + 0.1; }
    else { moveTo(qb, P.drop.x, P.drop.y, P.op.drop === 'boot' ? 0.85 : 0.72); qb.face = P.op.drop === 'boot' ? (qb.vy > 0.5 ? 1 : 1) : 1; qb.backpedal = true; return; }
  }
  qb.backpedal = false;
  if (userIdle) { qb.dvx = 0; qb.dvy = 0; qb.pose = 'set'; return; }
  qb.dvx = 0; qb.dvy = 0; qb.pose = 'set';
  // screens: wait for the man to slip out, then get it to him (or throw it away); never look deep
  if (P.op && P.op.screen != null) {
    const s = P.skills && P.skills[P.op.screen];
    if (!s || s.fall || s.eng) { if (P.t > 1.6) throwAway(qb); return; }
    if (P.t > 1.15 && !P.x15ScrThrown) { P.x15ScrThrown = true; throwTo(qb, s); return; }
    if (P.t > 2.6) throwAway(qb);
    return;
  }
  // CPU QB reads
  if (P.t < P.nextDecision) {
    // slide away from pressure
    const r = nearestTo(qb, e => e.side === 'def' && !e.eng && !e.fall);
    if (r && dist(r, qb) < 2.6) { const dy = qb.y - r.y || 1; moveTo(qb, qb.x - 0.5, qb.y + Math.sign(dy) * 2, 0.6); qb.pose = 'set'; }
    return;
  }
  P.nextDecision = P.t + 0.14;
  const since = P.t - P.dropDone;
  const rushNear = M.ents.filter(e => e.side === 'def' && !e.eng && !e.fall && dist(e, qb) < 1.6).length > 0;
  // let routes develop (timing of the drop) unless the pocket is already collapsing
  const minRead = { q: 0.9, '5': 1.55, '7': 2.0, pa: 1.9, boot: 1.7 }[P.op.drop] || 1.5;
  if (P.t < minRead && !rushNear) return;
  const thr = clamp(3.4 - since * 0.95 - (offC().adj > 0 ? 0.2 : 0), 1.15, 3.4);
  let best = null, bestOpen = -1;
  for (const r of P.labels) {
    if (r.fall) continue;
    const prog = P.t - 0.05;
    if (prog < 0.55) continue;
    const pt = predictPos(r, Math.max(0.3, dist(qb, r) / (14 + A(qb, 'thp') * 0.1)));
    if (pt.x > 110 || pt.y < 0.5 || pt.y > FIELD_W - 0.5) continue;
    let dmin = 99;
    const T = Math.max(0.3, dist(qb, pt) / (14 + A(qb, 'thp') * 0.1));
    for (const d of M.ents) {
      if (d.side !== 'def' || d.eng || (d.role === 'rush' && !d.assign)) continue;
      const fx = d.x + d.vx * T * 0.5, fy = d.y + d.vy * T * 0.5;
      dmin = Math.min(dmin, Math.hypot(d.x - pt.x, d.y - pt.y), Math.hypot(fx - pt.x, fy - pt.y));
    }
    const open = cpuReadOpen(pt, dmin);
    if (open > thr) { throwTo(qb, r, cpuThrowKind(qb, r, pt, dmin)); return; }
    if (open > bestOpen) { bestOpen = open; best = r; }
  }
  if (rushNear) {
    if (best && bestOpen > 1.6) { throwTo(qb, best); return; }
    if (rnd() < 0.06 + A(qb, 'awr') * 0.0015) { throwAway(qb); return; }
  }
  if (since > 3.4) { if (best && bestOpen > 1.0) throwTo(qb, best); else throwAway(qb); }
}
// how open a CPU quarterback thinks a receiver is: the deeper the throw, the more space he needs,
// so a deep man with a defender on his hip isn't worth the risk (a check-down or throw-away is)
const COVER_V = 135; // deep coverage version (v1.35: man stays on top, zones carry verticals, deep balls contested)
function cpuReadOpen(pt, dmin) {
  const depth = pt.x - M.los;
  return dmin - clamp((depth - 10) / 18, 0, 1) * 1.1;
}
function predictPos(r, T) {
  if (r.role !== 'route' || r.ri >= r.pts.length) {
    if (r.sit && r.ri >= r.pts.length) return { x: r.x, y: r.y };
    return { x: r.x + r.vx * T, y: r.y + r.vy * T };
  }
  let x = r.x, y = r.y, rem = T * Math.max(Math.hypot(r.vx, r.vy), maxSpd(r) * 0.85), i = r.ri;
  while (rem > 0 && i < r.pts.length) {
    const t = r.pts[i], d = Math.hypot(t.x - x, t.y - y);
    if (d >= rem) { x += (t.x - x) / d * rem; y += (t.y - y) / d * rem; rem = 0; }
    else { x = t.x; y = t.y; rem -= d; i++; }
  }
  if (rem > 0 && !r.sit && r.pts.length) {
    const a = r.pts[r.pts.length - 2] || { x: r.homeX, y: r.homeY }, b = r.pts[r.pts.length - 1];
    const dx = b.x - a.x, dy = b.y - a.y, n = Math.hypot(dx, dy) || 1;
    let ux = dx / n, uy = dy / n;
    // like runRoute: near the sideline he stops drifting outward and turns upfield, so lead him there,
    // not toward a spot out of bounds
    const edge = uy < 0 ? 2.5 : FIELD_W - 2.5, s = uy ? (edge - y) / uy : Infinity;
    if (s < rem) { const k = Math.max(0, s); x += ux * k; y += uy * k; rem -= k; uy = 0; ux = Math.sign(ux); }
    x += ux * rem; y += uy * rem;
  }
  return { x: Math.min(x, X_ENDLINE_IN), y: clamp(y, 0.5, FIELD_W - 0.5) };
}
// a throw starts a short windup (ball cocked behind the ear, front foot steps) before release;
// quicker, more aware passers get it out faster. A rusher arriving during the windup can still sack him.
function windup(qb, go) {
  const P = M.play;
  if (P.windup || M.ball.holder !== qb) return;
  // with a rusher in his face he flicks it out with a shortened motion
  const heat = M.ents.some(e => e.side !== qb.side && !e.eng && !e.fall && dist(e, qb) < 1.6);
  const t = heat ? 0.05 : clamp(0.17 - A(qb, 'awr') * 0.0007, 0.09, 0.16);
  P.windup = { qb, t, go };
  qb.pose = 'windup'; qb.poseT = 0; qb.poseHold = t;
}
function throwTo(qb, r, kind) { windup(qb, () => releaseTo(qb, r, kind)); }
function throwAway(qb) { windup(qb, () => releaseAway(qb)); }
function releaseTo(qb, r, kind) {
  const P = M.play, B = M.ball;
  if (B.holder !== qb) return;
  const v0 = 14 + A(qb, 'thp') * 0.1;
  const D0 = dist(qb, r);
  const spec = throwSpec(kind, v0, D0), v = spec.v;
  let T = dist(qb, r) / v, pt = r;
  for (let i = 0; i < 3; i++) { pt = predictPos(r, T + 0.05); T = Math.max(0.3, Math.hypot(pt.x - qb.x, pt.y - qb.y) / v); }
  const near = M.ents.filter(e => e.side === 'def' && !e.eng && !e.fall && dist(e, qb) < 3.2).length;
  const pressure = near ? (M.ents.some(e => e.side === 'def' && !e.eng && dist(e, qb) < 1.8) ? 1 : 0.45) : 0;
  const moving = Math.hypot(qb.vx, qb.vy);
  const D = Math.hypot(pt.x - qb.x, pt.y - qb.y);
  const diffMul = qb.team.isUser ? dk().userErr * (LEADS[GSET.lead] || 1) : dk().cpuErr;
  const err = (100 - clamp(A(qb, 'tha'), 30, 99)) / 100 * (1 + 0.09 * D) * (1 + pressure * 1.1 + moving * 0.07) * spec.err * diffMul;
  const ang = rnd() * Math.PI * 2, mag = Math.abs(gauss()) * err;
  const tx = pt.x + Math.cos(ang) * mag, ty = pt.y + Math.sin(ang) * mag * 0.8;
  launchBall(qb, tx, ty, T, r, kind, throwSpec(kind, v0, Math.hypot(tx - qb.x, ty - qb.y)).peak);
  addStat(qb.p, 'att', 1);
  P.passer = qb; P.target = r;
}
function releaseAway(qb) {
  const P = M.play;
  const side = qb.y < MID_Y ? -3 : FIELD_W + 3;
  launchBall(qb, qb.x + 12, side, 0.9, null);
  P.passer = qb; P.throwAway = true;
  addStat(qb.p, 'att', 1);
}
function launchBall(qb, tx, ty, T, target, kind, peak) {
  const P = M.play, B = M.ball;
  qb.hasBall = false; qb.pose = 'throw'; qb.poseT = 0; qb.role = 'thrown';
  const D = Math.hypot(tx - qb.x, ty - qb.y);
  M.ball = { state: 'air', x: qb.x, y: qb.y, z: 1.2, sx: qb.x, sy: qb.y, tx, ty, t: 0, T, peak: peak != null ? peak : 0.6 + D * 0.07, target, holder: null, kind: kind || 'norm' };
  P.throwT = P.t;
  for (const s of P.labels) s.label = null;
  SFX.throwB();
  if (kind === 'lob') floatText(qb.x, qb.y - 2, 'LOB', '#9fd8ff'); else if (kind === 'bullet' && D > 12) floatText(qb.x, qb.y - 2, 'BULLET', '#ffffff');
}
function updateBallAir(dt) {
  const B = M.ball, P = M.play;
  B.t += dt;
  const k = clamp(B.t / B.T, 0, 1);
  B.x = B.sx + (B.tx - B.sx) * k; B.y = B.sy + (B.ty - B.sy) * k;
  const z0 = B.z0 != null ? B.z0 : 1.2;
  B.z = z0 * (1 - k) + 4 * B.peak * k * (1 - k) + (B.tipped ? 0.4 : 1.0) * k;
  if (B.target && B.T - B.t < 0.3 && dist(B.target, B) < 2.5) { B.target.pose = 'catch'; B.target.poseHold = 0.25; }
  checkTip(dt);
  if (M.ball !== B || B.state !== 'air') return;
  if (k >= 1) resolveCatch();
}
function resolveCatch() {
  const B = M.ball, P = M.play;
  const r = B.target;
  const land = { x: B.tx, y: B.ty };
  const oob = land.y < 0 || land.y > FIELD_W || land.x > 110;
  if (B.tipped) {
    if (resolveTip()) return;
    B.state = 'dead'; B.z = 0; return endPlay({ kind: 'inc', spot: M.los, why: 'tipped' });
  }
  // toe-tap: a ball thrown just past the sideline (or the end line) can still be caught with both feet in
  if (r && oob && !r.fall && land.x <= 110.9) {
    const inY = clamp(land.y, 0.25, FIELD_W - 0.25), inX = Math.min(land.x, 109.6);
    const over = Math.max(Math.abs(land.y - inY), land.x - inX);
    if (over < 0.9 && Math.hypot(r.x - inX, r.y - inY) < 1.6) {
      const pT = clamp(0.2 + (A(r, 'cth') - 60) * 0.008 + (A(r, 'awr') - 60) * 0.004 + (r.team.isUser ? dk().reach * 0.4 : 0), 0.1, 0.7);
      if (rnd() < pT) {
        giveBall(r); r.x = inX; r.y = inY; r.pose = 'catch'; r.poseHold = 0.5;
        P.carrier = r; P.catchT = P.t; P.completion = true; P.toeTap = true; r.role = 'runner';
        addStat(P.passer.p, 'cmp', 1); addStat(r.p, 'rec', 1);
        floatText(r.x, r.y, 'TOE TAP!', '#7dff7d'); SFX.catchB();
        if (inX >= 100) return endPlay({ kind: 'td', spot: 100 }, r);
        return endPlay({ kind: 'oob', spot: clamp(inX, 0.5, 99.5) }, r);
      }
    }
  }
  // nearest defender to the ball
  let df = null, dd = 99, tight = null, tdist = 99;
  for (const e of M.ents) {
    if (e.side !== 'def' || e.fall || e.eng) continue;
    const d = dist(e, land); if (d < dd) { dd = d; df = e; }
    if (r) { const d2 = dist(e, r); if (d2 < tdist) { tdist = d2; tight = e; } }
  }
  const incomplete = (why) => { B.state = 'dead'; B.z = 0; endPlay({ kind: 'inc', spot: M.los, why }); };
  if (!r || oob) return incomplete(oob ? 'out of bounds' : 'thrown away');
  const rd = dist(r, land);
  const reach = 1.1 + A(r, 'cth') * 0.006 + (r.team.isUser ? dk().reach : 0) + (B.kind === 'lob' ? 0.15 : 0);
  const dReach = df ? 0.85 + A(df, 'cov') * 0.004 : 0;
  const intMul = 1 + (defC().mods.int || 0);
  if (rd <= reach) {
    // a deep ball with a defender in position is always a fight for it (not just lobs)
    // defender must be at least as close to the ball as the receiver to truly contest it
    const deepBall = B.tx - M.los >= 15; // a trailing defender within about a yard can still fight for a deep ball
    if (df && dd < dReach && dd < rd + (deepBall ? 0.9 : 0.35) && (B.kind === 'lob' || deepBall || rnd() < 0.4)) {
      // 50/50 jump ball: both go up for it
      r.pose = 'jump'; r.poseHold = 0.35; df.pose = 'jump'; df.poseHold = 0.35;
      const rr = A(r, 'cth') * 0.5 + A(r, 'str') * 0.2 + A(r, 'spd') * 0.1 + A(r, 'awr') * 0.2 + gauss() * 12 + (r.team.isUser ? dk().reach * 20 : 0) + (B.kind === 'lob' ? 3 : 0);
      const dr = A(df, 'cov') * 0.55 + A(df, 'str') * 0.2 + A(df, 'awr') * 0.25 + gauss() * 12 + (dd < rd ? 4 : 0);
      if (dr >= rr + 9 && rnd() < clamp(0.45 * intMul * x7Hawk(df), 0.2, 0.75)) { floatText(df.x, df.y - 2, 'JUMP BALL!', '#ffd000'); return interception(df); }
      if (rr < dr + 3) { floatText(df.x, df.y, 'BROKEN UP', '#ff6060'); return incomplete('broken up'); }
      floatText(r.x, r.y - 2, 'HIGH-POINTED IT!', '#7dff7d'); P.bigCatch = true;
    } else if (df && dd < dReach && dd < rd + 0.35) {
      const pInt = clamp((0.02 + (A(df, 'cov') - A(r, 'cth')) * 0.0015 + (dReach - dd) * 0.045) * intMul * x7Hawk(df), 0.01, 0.18);
      const pBreak = clamp(0.28 + (A(df, 'cov') - A(r, 'cth')) * 0.005 + (dReach - dd) * 0.15, 0.1, 0.6);
      const x = rnd();
      if (x < pInt) return interception(df);
      if (x < pInt + pBreak) { df.pose = 'jump'; df.poseHold = 0.3; floatText(df.x, df.y, 'BROKEN UP', '#ff6060'); return incomplete('broken up'); }
    } else if (tight && tdist < 1.25 && dist(tight, land) < rd + 0.9) {
      // blanket coverage: a corner glued to the receiver at the catch point can jump the route and pick it off
      const edge = A(tight, 'cov') - A(r, 'cth'), close = 1.25 - tdist;
      const pInt = clamp((0.035 + edge * 0.002 + close * 0.13) * intMul * x7Hawk(tight), 0.02, 0.25);
      const pBreak = clamp(0.12 + edge * 0.003 + close * 0.16, 0.06, 0.35);
      const x = rnd();
      if (x < pInt) return interception(tight);
      if (x < pInt + pBreak) { tight.pose = 'jump'; tight.poseHold = 0.3; floatText(tight.x, tight.y, 'BROKEN UP', '#ff6060'); return incomplete('broken up'); }
    } else {
      const pc = clamp(0.8 + A(r, 'cth') * 0.0019 - (rd / reach) * 0.1, 0.5, 0.985);
      if (rnd() > pc) { floatText(r.x, r.y, 'DROPPED', '#ff6060'); return incomplete('dropped'); }
    }
    // catch!
    giveBall(r);
    if (rd > 1.0) { r.pose = 'catch'; r.poseHold = 0.15; }
    r.slowT = df && dd < 3 ? 0.35 : 0.15; // secure the catch before turning upfield
    P.carrier = r; P.catchT = P.t; P.completion = true;
    addStat(P.passer.p, 'cmp', 1); addStat(r.p, 'rec', 1);
    r.role = 'runner';
    SFX.catchB();
    return;
  }
  if (df && dd < dReach * 0.8 && rnd() < clamp((0.1 + (A(df, 'cov') - 60) * 0.003) * intMul * x7Hawk(df), 0.04, 0.33)) return interception(df);
  // just out of reach: he lays out for it
  const diveR = reach + 0.8 + A(r, 'spd') * 0.004;
  if (rd <= diveR && !r.fall && !r.eng) {
    const k = (rd - reach) / (diveR - reach);
    const pD = clamp(0.25 + (A(r, 'cth') - 60) * 0.009 - k * 0.25 + (r.team.isUser ? dk().reach * 0.5 : 0), 0.08, 0.6);
    r.fall = 1; r.fallT = 0; r.diving = true; r.face = Math.sign(land.x - r.x) || 1;
    r.vx = (land.x - r.x) * 4; r.vy = (land.y - r.y) * 4;
    if (rnd() < pD) {
      giveBall(r); r.carrying = true;
      P.carrier = r; P.catchT = P.t; P.completion = true; P.diveCatch = true; r.role = 'runner';
      addStat(P.passer.p, 'cmp', 1); addStat(r.p, 'rec', 1);
      floatText(r.x, r.y, 'DIVING CATCH!', '#7dff7d'); SFX.catchB();
      addDivot(land.x, land.y, 3);
      if (land.x >= 100) return endPlay({ kind: 'td', spot: 100 }, r);
      return endPlay({ kind: 'tackle', spot: clamp(land.x, 0.5, 99.5) }, r);
    }
    r.getUp = true;
    floatText(r.x, r.y, 'JUST OUT OF REACH', '#ff9040');
    return incomplete('dive');
  }
  incomplete('incomplete');
}
function interception(d) {
  const P = M.play;
  giveBall(d);
  d.pose = 'catch'; d.poseHold = 0.3;
  d.vx *= 0.2; d.vy *= 0.2; d.slowT = 0.6; // has to gather himself and turn upfield
  P.carrier = d; P.turnover = 'int'; P.catchT = P.t; P.runRead = P.t;
  addStat(d.p, 'dint', 1); addStat(P.passer.p, 'int', 1);
  floatText(d.x, d.y, 'PICKED!', '#ffd000');
  SFX.bad(); hype(d.side === 'def' ? other(M.poss) : M.poss, 1.8);
  if (d.team.isUser) M.ctrl = d;
  if (GSET.slowmo) M.slowT = 0.8;
}

// ---------------- defense AI ----------------
function defBehaviour(e, P) {
  const B = M.ball;
  if (e === B.holder) return carrierAI(e, -1);
  if (P.turnover) { // former defense now blocks for the returner
    return runBlockReturn(e, P);
  }
  const c = P.carrier;
  const runTrig = P.runRead != null ? P.runRead : (P.catchT != null ? P.catchT : null);
  // gap discipline: on a run, front-seven players fill their lane and flow with the back
  // instead of all crashing to the same spot, until he commits to a hole or gets close
  if (c && P.isRun && c.side === 'off' && !P.turnover && runTrig != null && (e.pos === 'DL' || e.pos === 'LB') && !e.contain
    && (c.x - M.los) < 0.5 && dist(e, c) > 2.6 && P.t - runTrig < 0.9 && A(e, 'awr') > 55) {
    const gy = e.homeY + clamp(c.y - e.homeY, -2.6, 2.6) * 0.8;
    moveTo(e, Math.max(M.los + (e.pos === 'DL' ? 0.4 : 2.2), c.x + 1.5), clampY(gy), 0.92); e.face = -1; return;
  }
  if (c && c.side === 'off' && runTrig != null && P.t - runTrig > (P.catchT != null && dist(e, c) < 6 ? e.react * 0.4 : e.react)) return pursue(e, c);
  // QB spy mirrors the quarterback and attacks the moment he takes off
  if (e.assign && e.assign.type === 'spy' && P.qb) {
    const qb = P.qb;
    if (B.holder === qb && B.state === 'held' && (P.qbRan || qb.x > M.los - 1 || Math.hypot(qb.vx, qb.vy) > 4.5)) return pursue(e, qb);
    if (B.state !== 'air') { moveTo(e, Math.max(M.los + 3.5, qb.x + 5), clampY(qb.y), 0.9); e.face = -1; return; }
  }
  // QB scrambling out of the pocket: anyone not in deep coverage comes up to get him
  const qbh = B.holder && B.holder === P.qb && B.state === 'held' ? P.qb : null;
  if (qbh && !P.windup && (Math.abs(qbh.y - M.ballY) > 5 || Math.hypot(qbh.vx, qbh.vy) > 4.5) && P.t > 1.2 && !(e.assign && e.assign.deep)) {
    e.scrT = (e.scrT || 0) + DT;
    if (e.scrT > e.react) return pursue(e, qbh);
  } else e.scrT = 0;
  if (B.state === 'air' && P.throwT != null && e.role !== 'rush') {
    const react = clamp(0.32 - A(e, 'cov') * 0.002 - (e.team.mods.cov || 0) * 0.01, 0.06, 0.3);
    if (P.t - P.throwT > react) {
      const land = { x: B.tx, y: B.ty };
      const rem = B.T - B.t;
      if (dist(e, land) / maxSpd(e) < rem + 0.12) { moveTo(e, land.x, land.y, 1); e.face = Math.sign(land.x - e.x) || -1; return; }
      if (B.target) return pursue(e, B.target);
    }
  }
  if (e.role === 'rush') {
    const tgt = B.holder || P.qb;
    let tx = tgt.x, ty = tgt.y;
    const edge = Math.abs(e.homeY - M.ballY) > 3.5;
    if (edge && e.x > tgt.x + 1.5) { tx = tgt.x - 0.8; ty = tgt.y + Math.sign(e.homeY - M.ballY) * 1.6; }
    // PA / run fake slows rushers a hair
    moveTo(e, tx, ty, P.pa && P.t < P.fakeT ? 0.75 : 1);
    e.face = -1;
    return;
  }
  // coverage
  const a = e.assign;
  if (!a) return moveTo(e, e.homeX, e.homeY, 0.5);
  if (a.type === 'spy') return pursue(e, B.holder || P.qb);
  // play action: linebackers bite
  if (P.pa && P.t < P.fakeT + 0.2 && e.pos === 'LB' && A(e, 'awr') < 85) { moveTo(e, M.los + 2, e.y, 0.6); e.face = -1; return; }
  if (a.type === 'man') {
    const t = a.target;
    if (t.role === 'pp' || t.role === 'thrown' || (t.role === 'blk' && !P.isRun)) { // green dog
      if (!P.isRun) { e.role = 'rush'; P.rushers.push(e); e.blitzer = true; return; }
    }
    const lag = clamp(0.3 - A(e, 'cov') * 0.0026, 0.03, 0.28);
    const lf = Math.round(lag / DT) * 2;
    const h = t.hist;
    const hx = h.length > lf + 2 ? h[h.length - 2 - lf] : t.x, hy = h.length > lf + 2 ? h[h.length - 1 - lf] : t.y;
    let tx = hx + t.vx * 0.3 + 0.7, ty = hy + t.vy * 0.25 + (MID_Y - t.y > 0 ? 0.4 : -0.4);
    if (P.t < 0.4) tx = Math.max(tx, e.homeX - 0.5);
    // a receiver heading downfield: the man on him stays on top instead of chasing from behind
    // (more cushion when he's playing off, less when he pressed)
    if ((e.pos === 'CB' || e.pos === 'S') && t.vx > 2.5 && t.x > M.los + 3) {
      const soft = e.team.isUser && M.x54cush === 'soft', press = P.press || (e.team.isUser && M.x54cush === 'press');
      tx = Math.max(tx, t.x + (soft ? 2.6 : press ? 0.6 : 1.6));
      ty = t.y + (ty - t.y) * 0.5;
    }
    moveTo(e, tx, ty, 1);
    e.face = t.x + 1 < e.x ? -1 : (e.vx > 3 ? 1 : -1);
    e.backpedal = e.vx > 0.4 && e.face === -1;
    return;
  }
  // zone
  const L = a.L, R = a.deep ? 11 : 8;
  let thr = null, td = 1e9;
  for (const s of P.skills) {
    if (s.role !== 'route') continue;
    const d = Math.hypot(s.x - L.x, s.y - L.y);
    if (d > R) continue;
    const sc = a.deep ? -s.x * 0.5 + Math.abs(s.y - L.y) : d; // deep help takes the deepest man in HIS third, not the deepest anywhere
    if (sc < td) { td = sc; thr = s; }
  }
  let tx = L.x, ty = L.y;
  if (thr) {
    if (a.deep) { tx = Math.max(L.x - 2, thr.x + 2.5); ty = L.y + clamp(thr.y - L.y, -9, 9) * 0.85; }
    else if (thr.vx > 3 && thr.x > L.x - 6) { tx = clamp(thr.x + 3, L.x, L.x + 10); ty = L.y + (thr.y - L.y) * 0.85; } // a vertical coming at him: get depth early and carry it until the deep help takes over
    else { tx = L.x + (thr.x - L.x) * 0.5 + 0.4; ty = L.y + (thr.y - L.y) * 0.65; }
  }
  // underneath defenders squeeze QB's eyes a bit
  if (!a.deep && P.qb && B.holder === P.qb) ty += (P.qb.y - ty) * 0.08;
  moveTo(e, tx, clampY(ty), 0.95);
  e.face = -1; e.backpedal = e.vx > 0.4;
}
function runBlockReturn(e, P) {
  const c = M.ball.holder;
  if (!c) return;
  if (P.t - P.catchT < 0.8) return pursueLoose(e, c); // still reacting to the pick
  if (e.pos === 'DL' || e.pos === 'LB' && dist(e, c) > 15) return moveTo(e, c.x - 2, c.y, 0.6); // big guys jog
  if (!e.tgt || e.tgt.fall || e.tgt.eng) e.tgt = nearestTo(c, x => x.side === 'off' && !x.fall && !x.eng && dist(x, c) < 12);
  if (e.tgt && dist(e, e.tgt) < 9) {
    const d = e.tgt; const dx = c.x - d.x, dy = c.y - d.y, n = Math.hypot(dx, dy) || 1;
    moveTo(e, d.x + dx / n * 0.8, d.y + dy / n * 0.8, 0.95);
    if (dist(e, d) < 1.0 && !d.eng) engage(e, d);
  } else moveTo(e, c.x - 4, c.y, 0.8);
}
function pursueLoose(e, c) { moveTo(e, c.x - 1, c.y, 0.5); }
function pursue(e, c) {
  if (!c) return;
  const P = M.play;
  const ms = maxSpd(e) || 6;
  const g = c.side === 'off' && !P.turnover ? 1 : -1; // the way the carrier is heading
  // pursuit angle: aim at where the carrier will be when we can get there; smart players take better angles
  let t = dist(e, c) / ms;
  for (let i = 0; i < 3; i++) t = Math.hypot(c.x + c.vx * t - e.x, c.y + c.vy * t - e.y) / ms;
  const iq = clamp(0.55 + (A(e, 'awr') - 50) * 0.009, 0.45, 1.05);
  t = Math.min(t, 1.6) * iq;
  let tx = c.x + c.vx * t, ty = c.y + c.vy * t;
  // deep defenders keep leverage: a step downfield of the carrier rather than overrunning him
  const ahead = (e.x - c.x) * g;
  if (ahead > 2 && (e.pos === 'S' || e.pos === 'CB')) tx += g * Math.min(2, ahead * 0.25);
  // contain: the edge man stays outside the carrier while he's still behind the line
  if (e.contain && (c.x - M.los) * g < 2 && !P.turnover) {
    const out = e.contain;
    if ((e.y - c.y) * out < 1.2) ty = c.y + out * 1.5;
  }
  moveTo(e, tx, clamp(ty, -0.5, FIELD_W + 0.5), 1);
  e.face = Math.sign(tx - e.x) || e.face;
  e.backpedal = false;
  // CPU tacklers sometimes lay out for a diving tackle on a fast runner
  if (!e.team.isUser && !P.over && c === M.ball.holder && !(e.diveTackleT > 0)) {
    const d = dist(e, c);
    if (d > 1.05 && d < 1.7 && Math.hypot(c.vx, c.vy) > 4.5 && rnd() < 0.035) doDiveTackle(e, c);
  }
}

// ---------------- ball carrier ----------------
function carrierAI(e, g) {
  e.pose = 'carry';
  // follow designed path first
  if (e.path && e.pi < e.path.length && M.play.isRun && e === M.play.runner) {
    const t = e.path[e.pi];
    if (Math.hypot(t.x - e.x, t.y - e.y) < 1.1) e.pi++;
    else {
      const threat = M.ents.some(d => d.side !== e.side && !d.eng && !d.fall && dist(d, e) < 2.2 && (d.x - e.x) * g > -0.5);
      if (!threat) { moveTo(e, t.x, t.y, 1); return; }
    }
  }
  let best = null, bs = -1e9;
  for (let a = -80; a <= 80; a += 10) {
    const r = a * Math.PI / 180;
    const dx = Math.cos(r) * g, dy = Math.sin(r);
    const px = e.x + dx * 3, py = e.y + dy * 3;
    let danger = 0;
    for (const d of M.ents) {
      if (d.side === e.side || d.eng || d.fall || d.stun > 0) continue;
      const dd = Math.max(0.5, Math.hypot(d.x - px, d.y - py));
      danger += 5 / (dd * dd);
    }
    let side = 0;
    if (py < 1.5 || py > FIELD_W - 1.5) side = 6;
    const cont = (dx * e.vx + dy * e.vy) / (Math.hypot(e.vx, e.vy) + 1) * 0.15;
    const s = dx * g * 2.2 - danger - side + cont;
    if (s > bs) { bs = s; best = [dx, dy]; }
  }
  e.dvx = best[0]; e.dvy = best[1];
  // AI elusiveness: jukes, spins, stiff arms, the odd hurdle; turbo in the open field
  if (!e.team.isUser) {
    const near = nearestTo(e, d => d.side !== e.side && !d.eng && !d.fall);
    const nd = near ? dist(near, e) : 99;
    e.sprinting = nd > 4 && (e.sprintE == null || e.sprintE > 0.25);
    if (e.jukeCD <= 0 && near && nd < 1.8) {
      const x = rnd();
      if (x < A(e, 'agi') / 100 * 0.08) (rnd() < 0.6 ? doJuke(e, null) : doSpin(e));
      else if (x < 0.1 && A(e, 'str') > 70 && (near.x - e.x) * g > 0) doStiff(e);
      else if (x < 0.105 && near.diveTackleT > 0) doHurdle(e);
    }
  }
}
function doJuke(e, inp) {
  if (e.jukeCD > 0) return;
  e.jukeCD = 1.0; e.elusiveT = 0.38;
  let dir = inp && Math.abs(inp.y) > 0.2 ? Math.sign(inp.y) : 0;
  if (!dir) { const n = nearestTo(e, d => d.side !== e.side && !d.fall); dir = n ? (n.y > e.y ? -1 : 1) : 1; }
  e.vy += dir * (3.5 + A(e, 'agi') * 0.02);
  e.vx *= 0.85;
  e.pose = 'juke'; e.poseHold = 0.22;
  SFX.tone(660, 0.05, 'square', 0.03);
}
function doSpin(e) {
  if (e.jukeCD > 0) return;
  e.jukeCD = 1.5; e.elusiveT = 0.48; e.spinT = 0.42;
  SFX.tone(520, 0.08, 'triangle', 0.04, 820);
}

// ---------------- engagement / blocking ----------------
function engage(b, d) {
  b.eng = d; d.eng = b; b.engT = 0; b.holdR = gauss() * 0.3;
  M.play.pairs.push([b, d]);
  b.pose = 'block'; d.pose = 'block';
  if (rnd() < 0.3) SFX.noise(0.05, 0.05);
}
function breakPair(b, d, shed) {
  b.eng = null; d.eng = null;
  if (shed) { b.stun = 0.55; d.shedCD = 1.0; b.stumble = 0.4; }
  else { d.shedCD = 0.4; }
  M.play.pairs = M.play.pairs.filter(p => p[0] !== b);
}
function updateEngagements(dt) {
  const P = M.play;
  for (const pr of P.pairs.slice()) {
    const [b, d] = pr;
    if (P.over) { b.vx = d.vx = 0; b.vy = d.vy = 0; continue; }
    if (b.fall || d.fall || d === M.ball.holder || b === M.ball.holder) { breakPair(b, d, false); continue; }
    b.engT += dt;
    const c = M.ball.holder;
    const runMode = P.isRun || (P.carrier && P.carrier.side === 'off' && (P.carrier.x > M.los || P.carrier !== P.qb)) || P.turnover;
    let nx = d.x - b.x, ny = d.y - b.y, n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n;
    let vx = 0, vy = 0, rate;
    if (!runMode && c === P.qb) {
      const prs = A(d, 'prs'), blk = A(b, 'blk');
      const qx = P.qb.x - d.x, qy = P.qb.y - d.y, qn = Math.hypot(qx, qy) || 1;
      // pass protection: a lineman's overall sets how long he can anchor before the rusher wins
      // (~1.5s for a 50 OVR, ~3.0s at 70, ~4.1s at 85, ~4.9s at 95), adjusted by the rusher's pass-rush rating
      const bo = b.pos === 'OL' ? b.p.ovr + b.team.adj + (b.team.mods.blk || 0) : blk * 0.9;
      const hold = clamp(1.5 + (b.pos === 'OL' ? 0.35 : 0) + x7Blk(b) + (bo - 50) * 0.074 - (prs - 70) * 0.023 - (d.blitzer ? 0.3 : 0) + (b.holdR || 0) + (b.team.isUser ? dk().hold : 0), 0.65, 5.9);
      const sp = clamp(0.38 + (prs - blk) * 0.028 + (70 - bo) * 0.02 + (b.engT > hold ? 0.5 : 0), 0.08, 1.8);
      vx = qx / qn * sp; vy = qy / qn * sp;
      rate = b.engT < hold ? 0.006 : 0.55 + (b.engT - hold) * 1.3;
    } else {
      const blk = A(b, 'blk') + (b.pos === 'OL' ? 4 : 0), str = (A(d, 'str') + A(d, 'tck')) / 2;
      const g = b.side === 'off' ? 1 : -1;
      const sp = clamp(0.5 + (blk - str) * 0.05, -0.8, 1.6);
      vx = g * sp; vy = 0;
      // run blocks: a good drive block stays locked on longer, and gets a seal as the back goes by
      rate = clamp(0.09 + (str - blk) * 0.01, 0.03, 0.4) * (1 + b.engT * 0.12);
      if (c && dist(d, c) < 2.6) rate *= 2.9;
      if (b.side === 'def') rate *= 1.2;
      // once the ball carrier is past him, the defender fights off the block to chase
      if (c && c.side !== d.side) {
        const g = c.side === 'off' && !P.turnover ? 1 : -1;
        if ((c.x - d.x) * g > 1.2) rate += 0.9 + A(d, 'str') * 0.008;
      }
    }
    b.vx = vx; b.vy = vy; d.vx = vx; d.vy = vy;
    // keep them locked together
    d.x = b.x + nx * 0.95; d.y = b.y + ny * 0.95;
    b.face = Math.sign(d.x - b.x) || b.face; d.face = -b.face;
    b.pose = 'block'; d.pose = (!runMode && c === P.qb && d.side === 'def') ? 'rush' : 'block';
    if (rnd() < rate * dt) breakPair(b, d, true);
    else if (b.engT > 6) breakPair(b, d, false);
  }
}
function separate() {
  const E = M.ents;
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
    const a = E[i], b = E[j];
    if (a.eng === b || a.fall || b.fall) continue;
    const dx = b.x - a.x, dy = (b.y - a.y), d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 0.75) {
      const push = (0.75 - d) / 2;
      const ax = dx / d * push, ay = dy / d * push;
      a.x -= ax; a.y -= ay; b.x += ax; b.y += ay;
    }
  }
}

// ---------------- tackling ----------------
function checkTackles(c) {
  const P = M.play;
  const g = c.side === 'off' && !P.turnover ? 1 : -1;
  for (const d of M.ents) {
    if (d.side === c.side || d.fall || d.tackleCD > 0 || d.stun > 0) continue;
    const dd = dist(d, c);
    const reach = d.eng ? 0.75 : d.diveTackleT > 0 ? 1.7 : 0.95;
    if (dd > reach) continue;
    d.tackleCD = 0.55;
    const elu = A(c, 'agi') * 0.5 + A(c, 'str') * 0.3 + A(c, 'spd') * 0.2 + (c.team.mods.elu || 0);
    let p = 0.74 + (A(d, 'tck') - elu) * 0.005;
    if (c.elusiveT > 0) p -= 0.16 + A(c, 'agi') * 0.0035;
    if (d === M.ctrlEnt) p += 0.06;
    if (d.eng) p *= 0.45;
    const inPocket = c === P.qb && !P.qbRan && c.role === 'qb';
    if (inPocket) p += 0.18;
    // hit from behind on a fast runner is harder
    if ((c.vx * g) > 5 && (d.x - c.x) * g < -0.3) p -= 0.12;
    // difficulty
    if (d.team.isUser) p += dk().userTck; else if (c.team.isUser) p += dk().cpuTck;
    // moves: a stiff arm beats a tackler in front, a hurdle beats one going low
    const front = (d.x - c.x) * g > -0.3;
    const stiff = c.stiffT > 0 && front, hurdle = c.hurdleT > 0 && (front || d.diveTackleT > 0);
    if (stiff) p -= 0.14 + (A(c, 'str') - A(d, 'tck')) * 0.004;
    if (hurdle) p -= 0.28 + A(c, 'agi') * 0.002;
    if (d.diveTackleT > 0) p += dd > 1.05 ? -0.08 : 0.05;
    if (typeof x9TckAdj === 'function') p = x9TckAdj(d, c, p, dd);
    p = clamp(p, 0.06, 0.96);
    if (rnd() < p) return tackle(d, c, inPocket, hurdle);
    // broken tackle
    d.stun = 0.7; d.stumble = 0.7;
    if ((p < 0.4 && rnd() < 0.5) || stiff || d.diveTackleT > 0) { d.fall = -1; d.fallT = 0; d.getUp = true; d.diveTackleT = 0; }
    c.slowT = stiff ? 0.25 : 0.4; c.vx *= stiff ? 0.8 : 0.6; c.vy *= 0.6;
    floatText(c.x, c.y, stiff ? 'STIFF ARM!' : hurdle ? 'HURDLE!' : c.elusiveT > 0 ? (c.spinT > 0 ? 'SPIN MOVE!' : 'JUKED!') : 'BROKEN TACKLE', '#7dff7d');
    SFX.noise(0.08, 0.12); addDivot(c.x, c.y, 1);
    if (typeof x9Broken === 'function') x9Broken(d, c);
  }
}
function tackle(d, c, sack, upended) {
  const P = M.play;
  const g = c.side === 'off' && !P.turnover ? 1 : -1;
  const impact = Math.hypot(c.vx - d.vx, c.vy - d.vy);
  c.fall = (Math.sign(c.vx) || g) === c.face ? 1 : -1;
  c.fallT = 0; c.carrying = true;
  d.fall = 1; d.fallT = 0; d.diving = true; d.face = Math.sign(c.x - d.x) || d.face;
  d.pose = 'wrap'; d.diveTackleT = 0; // arms wrapped, driving through him
  d.vx = (c.x - d.x) * 3; d.vy = (c.y - d.y) * 3;
  let spot = c.x;
  if (c.vx * g > 2) spot += g * 0.6;
  if (d.vx * g < -3 && Math.hypot(d.vx, d.vy) > 4) spot -= g * 0.3;
  addStat(d.p, sack ? 'sack' : 'tkl', 1);
  P.tackler = d;
  for (let i = 0; i < 8; i++) M.parts.push({ x: c.x, y: c.y, vx: (rnd() - 0.5) * 4, vy: (rnd() - 0.5) * 2, t: 0, life: 0.5, col: M.wx && M.wx.k === 'snow' ? '#e8eef8' : '#8a6a3a', dust: 1 });
  capParts();
  addDivot(c.x, c.y, 2 + (impact > 9 ? 2 : 0));
  // big hits shake the camera and pop the pads
  const big = impact > 9 || sack || upended;
  if (big) { M.shake = Math.max(M.shake || 0, clamp((impact - 7) / 7, 0.35, 1)); SFX.bigHit(impact / 10); if (impact > 12 || upended) floatText(d.x, d.y - 2, upended ? 'UPENDED!' : 'BIG HIT!', '#ff9040'); }
  else SFX.hit();
  maybeInjure(c, 1.15 * (upended ? 1.8 : 1) * (impact > 12 ? 1.3 : 1)); maybeInjure(d, 0.8);
  // fumble: the ball comes out live (a wet or frozen ball is harder to hold; big hits and strip-sacks jar it loose)
  if (!P.kick && c.side === 'off' && !P.turnover && rnd() < (sack ? 0.03 : 0.012) * wxOf().fum * (GSET.fum != null ? GSET.fum : 1) * (impact > 11 ? 1.6 : 1) * x7Fum(c, d)) {
    return looseBall(c, d);
  }
  if (sack) floatText(c.x, c.y, 'SACK!', '#ff4040');
  if (c.side === 'off' && !P.turnover) {
    if (spot <= 0) return endPlay({ kind: 'safety', spot: 0 }, c);
    return endPlay({ kind: sack ? 'sack' : 'tackle', spot: clamp(spot, 0.5, 99.5) }, c);
  }
  return endPlay({ kind: 'rettackle', spot }, c);
}

// ---------------- injuries ----------------
// every hit carries a little risk; exhausted players are far more likely to get hurt
function maybeInjure(e, mult) {
  if (!e || !e.p || e.p._filler || M.inj[e.p.id] || e.pos === 'K' || e.pos === 'P') return;
  const en = energy(e.p);
  const tired = en < 70 ? 1 + (70 - en) / 18 : 1;
  const ch = 0.0023 * mult * tired * (e.p.age >= 31 ? 1.2 : 1) * (M.opts.qlen < 300 ? 1.6 : 1);
  if (rnd() >= ch) return;
  const inj = rollInjury(tired > 1.8 ? 1.1 : 1);
  M.inj[e.p.id] = inj; M.injList.push({ p: e.p, side: e.team.side, inj });
  floatText(e.x, e.y - 1.5, 'INJURY', '#ff9040');
  pbpLog(`INJURY: ${e.team.team.abbr} ${e.pos} ${pname(e.p)} (${inj.type.toLowerCase()}) — out for the game`, 'inj');
  M.alerts.push({ txt: `${e.team.team.abbr} ${e.pos} ${pname(e.p)} is hurt (${inj.type}) and out for the game${en < 55 ? ' — he was exhausted' : ''}` });
}

// ---------------- play result ----------------
function endPlay(res, who) {
  const P = M.play;
  if (P.over) return;
  // the ball crossed the goal line in an offensive player's hands: that's a touchdown, however the play was whistled dead
  if (who && who.side === 'off' && who.hasBall && !P.turnover && !P.kick && who.x >= 100 && /^(tackle|sack|oob)$/.test(res.kind)) res = { kind: 'td', spot: 100 };
  P.over = true; P.result = res; P.endT = 0;
  const o = M.poss, d = other(o);
  if (res.kind === 'td' || res.kind === 'deftd') {
    if (who) { who.pose = 'celebrate'; who.poseHold = 5; who.fall = 0; }
    SFX.td(); hype(res.kind === 'td' ? o : d, 3); refSignal('td');
    if (GSET.slowmo) M.slowT = Math.max(M.slowT || 0, 1.1);
    const sc = res.kind === 'td' ? o : d;
    if (sc === 'home') setTimeout(() => SFX.band(), 1400);
  } else {
    SFX.whistle();
    const gain = res.spot != null ? res.spot - M.los : 0;
    if (res.kind === 'inc') { refSignal('inc'); hype(d, res.why === 'broken up' ? 0.9 : 0.45); }
    else if (res.kind === 'sack' || res.kind === 'safety') hype(d, res.kind === 'safety' ? 2.2 : 1.4);
    else if (P.kick) { if (res.spot != null && P.catchX != null && P.catchX - res.spot >= 25) hype(d, 1.6); }
    else if (P.turnover) { hype(d, 1.6); refSignal('turnover'); }
    else if (res.kind === 'tackle') {
      if (gain >= 15) hype(o, gain >= 30 ? 2 : 1.2);
      else if (gain >= 8 || gain >= M.togo) hype(o, gain >= M.togo ? 0.8 : 0.6); // first downs and solid gains get a cheer
      else if (P.completion) hype(o, 0.4);
      else if (gain < -1) hype(d, 0.7);
      if (gain >= M.togo) refSignal('first');
    }
  }
  if (res.kind === 'inc') { const B = M.ball; B.state = 'dead'; B.z = 0; }
  for (const e of M.ents) if (e.eng) { e.eng = null; }
  P.pairs = [];
  postScene(res, who);
}
function addStat(p, k, v) { if (!p) return; const s = M.stats[p.id] || (M.stats[p.id] = { p, tm: null }); s[k] = (s[k] || 0) + v; }
function floatText(x, y, txt, col) { M.parts.push({ x, y, vx: 0, vy: -1.2, t: 0, life: 1.2, txt, col }); capParts(); }
// hard ceiling on the per-frame particle list: they are all short-lived, but a burst
// of text on top of a tackle shower should never be able to grow the draw loop.
function capParts() { if (M.parts.length > 300) M.parts.splice(0, M.parts.length - 300); }

// ---------------- penalties ----------------
function rollPenalty(P, r) {
  if (['deftd', 'safety', 'fumble'].includes(r.kind) || P.turnover) return null;
  const o = M.poss, d = other(o);
  const ents = (side, pos) => M.ents.filter(e => e.team === M.T[side] && e.p && !e.p._filler && (!pos || pos.includes(e.pos)));
  const pm = GSET.pen != null ? GSET.pen : 1;
  if (rnd() < 0.028 * pm) { const c = ents(o, ['OL', 'TE']); return { k: 'hold', on: o, txt: 'OFFENSIVE HOLDING', who: c.length ? pick(c) : null, yds: 10 }; }
  if (!P.isRun && r.kind === 'inc' && !P.throwAway && P.target && rnd() < 0.07 * pm) {
    const c = ents(d).sort((a, b) => dist(a, P.target) - dist(b, P.target));
    return { k: 'dpi', on: d, txt: 'PASS INTERFERENCE', who: c[0] || null, spot: clamp(Math.round(P.target.x), M.los + 1, 99) };
  }
  if (!P.isRun && rnd() < 0.012 * pm) { const c = ents(d, ['CB', 'S', 'LB']); return { k: 'dhold', on: d, txt: 'DEFENSIVE HOLDING', who: c.length ? pick(c) : null, yds: 5 }; }
  return null;
}
function penAcceptState(pen) {
  const los = M.los;
  if (pen.k === 'hold') { const y = Math.min(pen.yds, Math.floor(los / 2)); return { los: los - y, down: M.down, togo: M.togo + y, y: -y }; }
  let nl = pen.k === 'dpi' ? Math.max(pen.spot, los + 1) : los + Math.min(pen.yds, Math.floor((100 - los) / 2));
  nl = Math.min(nl, 99);
  return { los: nl, down: 1, togo: Math.min(10, 100 - nl), y: nl - los };
}
function stateTxt(s) { return `${ORD(s.down)} & ${s.los + s.togo >= 100 ? 'GOAL' : Math.max(1, Math.round(s.togo))} AT ${fieldPosStr(s.los)}`; }
function declineTxt(r) {
  if (r.kind === 'td') return 'TOUCHDOWN STANDS';
  const g = r.kind === 'inc' ? 0 : Math.round(r.spot - M.los), s = M.los + g;
  if (g >= M.togo) return `FIRST DOWN AT ${fieldPosStr(s)}`;
  if (M.down >= 4) return 'TURNOVER ON DOWNS';
  return stateTxt({ los: s, down: M.down + 1, togo: M.togo - g });
}
function cpuAccepts(pen, r) {
  const g = r.kind === 'td' ? 99 : r.kind === 'inc' ? 0 : r.spot - M.los;
  if (pen.on === M.poss) return !(r.kind === 'sack' || g < 0 || (r.kind === 'inc' && M.down >= 3)); // defense decides
  if (r.kind === 'td') return false; // offense decides
  return !(g >= M.togo && g >= penAcceptState(pen).y);
}
function flagThrown(pen) {
  const r = M.play.result;
  M.phase = 'decide'; M.pen = pen;
  floatText(M.ball ? M.ball.x : M.los, (M.ball ? M.ball.y : MID_Y) - 1, 'FLAG!', '#ffe000');
  SFX.whistle();
  if (M.T[other(pen.on)].isUser) { GameUI.showPenalty(pen, penAcceptState(pen), declineTxt(r)); return; }
  resolvePenalty(cpuAccepts(pen, r));
}
function resolvePenalty(accept) {
  GameUI.hidePlaycall();
  const pen = M.pen; if (!pen) return;
  M.pen = null;
  const on = M.T[pen.on].team.abbr, who = pen.who ? ` (#${pen.who.p.num} ${pn(pen.who)})` : '';
  M.ts[pen.on].pen++;
  if (!accept) {
    pbpLog(`FLAG: ${pen.txt} on ${on}${who} — declined`, 'pen');
    queueBanner(pen.txt, on + ' · DECLINED', 1.2, '#ffe000');
    M.phase = 'post';
    return finishPlay();
  }
  const s = penAcceptState(pen);
  M.ts[pen.on].peny += Math.abs(s.y);
  M.phase = 'post'; applyFatigue();
  M.los = s.los; M.down = s.down; M.togo = s.togo; M.lastRunoff = 0;
  pbpLog(`FLAG: ${pen.txt} on ${on}${who} — ${Math.abs(s.y)} yards${pen.k === 'hold' ? ', replay the down' : ', automatic first down'}. ${stateTxt(s)}`, 'pen');
  queueBanner(pen.txt, `${on} · ${Math.abs(s.y)} YDS · ${pen.k === 'hold' ? 'REPEAT ' + ORD(s.down) + ' DOWN' : 'AUTOMATIC FIRST DOWN'}`, 2, '#ffe000');
  queueBanner(null, null, 0, null, contPlay);
}
function preSnapFlag(txt, on) {
  M.phase = 'post';
  const y = on === M.poss ? -Math.min(5, Math.floor(M.los / 2)) : Math.min(5, Math.floor((100 - M.los) / 2));
  M.los += y;
  if (y > 0 && y >= M.togo) { M.down = 1; M.togo = Math.min(10, 100 - M.los); } else M.togo -= y;
  M.ts[on].pen++; M.ts[on].peny += Math.abs(y);
  floatText(M.los, MID_Y, 'FLAG!', '#ffe000'); SFX.whistle();
  pbpLog(`FLAG: ${txt} on ${M.T[on].team.abbr} — 5 yards. ${stateTxt({ los: M.los, down: M.down, togo: M.togo })}`, 'pen');
  queueBanner(txt, `${M.T[on].team.abbr} · 5 YARDS · ${downStr()}`, 1.6, '#ffe000');
  queueBanner(null, null, 0, null, () => toPlaycall());
}

// ---------------- after every live play: flags, the log, replays ----------------
function isBigPlay(P, r) {
  if (['td', 'deftd', 'safety', 'fumble'].includes(r.kind) || P.turnover === 'int' || P.turnover === 'fumble' || P.diveCatch || P.toeTap || P.bigCatch) return true;
  if (P.kick) return P.catchX != null && r.spot != null && P.catchX - r.spot >= 35;
  return r.spot != null && r.spot - M.los >= 25;
}
function logPlay(P, r, pre) {
  const o = pre.poss, d = other(o), T = M.ts[o];
  if (P.kick) return; // kicks are logged in finishPlayCore
  const g = r.kind === 'td' ? Math.round(100 - pre.los) : r.kind === 'inc' || r.spot == null ? 0 : Math.round(r.spot - pre.los);
  if (!P.turnover && r.kind !== 'fumble') {
    T.plays++; T.yds += g;
    if (P.isRun || (!P.completion && P.carrier === P.qb && r.kind !== 'sack' && r.kind !== 'inc')) T.ryds += g; else T.pyds += g;
    if (r.kind === 'td' || g >= pre.togo) T.fd++;
    if (r.kind === 'sack') T.sacks++;
  } else { T.plays++; T.to++; }
  const dd = M.twoPt ? '2-PT TRY' : `${ORD(pre.down)} & ${pre.los + pre.togo >= 100 ? 'GOAL' : Math.max(1, Math.round(pre.togo))} at ${fieldPosStr(pre.los)}`;
  const c = P.carrier, ys = n => `${n} yd${Math.abs(n) === 1 ? '' : 's'}`;
  let txt, kind = '';
  if (P.turnover === 'int') { txt = `${pn(P.passer)} pass INTERCEPTED by ${pn(c)}${r.kind === 'deftd' ? ' and returned for a TOUCHDOWN' : ''}`; kind = 'big'; }
  else if (P.turnover === 'fumble') { txt = `${pn(P.fumbler)} FUMBLES — ${c ? 'recovered by ' + pn(c) : 'out of the end zone, touchback'}${r.kind === 'deftd' ? ' and returned for a TOUCHDOWN' : ''}`; kind = r.kind === 'deftd' ? 'score' : 'big'; }
  else if (r.kind === 'fumble') { txt = `${pn(c)} FUMBLES — recovered by ${M.T[d].team.abbr}`; kind = 'big'; }
  else if (r.kind === 'deftd') { txt = `Fumble returned for a DEFENSIVE TOUCHDOWN by ${M.T[d].team.abbr}`; kind = 'score'; }
  else if (r.kind === 'sack') txt = `${pn(P.qb)} sacked for a loss of ${ys(-g)}`;
  else if (r.kind === 'safety') { txt = `${pn(c)} brought down in the end zone — SAFETY`; kind = 'score'; }
  else if (r.kind === 'inc') txt = `${pn(P.passer || P.qb)} pass incomplete${P.throwAway ? ' (thrown away)' : P.target ? ' intended for ' + pn(P.target) : ''}`;
  else if (P.completion) txt = `${pn(P.passer)} pass complete to ${pn(c)} for ${ys(g)}${P.diveCatch ? ' (diving catch)' : P.toeTap ? ' (toe-tap catch at the sideline)' : ''}`;
  else txt = `${pn(c)} ${c === P.qb ? 'scrambles' : 'rushes'} for ${ys(g)}${r.kind === 'oob' ? ' (out of bounds)' : ''}`;
  if (r.kind === 'td') { txt += ' — TOUCHDOWN!'; kind = 'score'; }
  else if (g >= 20) kind = kind || 'big';
  pbpLog(`${dd}: ${txt}`, kind, o);
}
function finishPlay() {
  const P = M.play, r = P.result;
  if (!P.penDone && !P.kick && !M.twoPt) {
    P.penDone = true;
    const pen = rollPenalty(P, r);
    if (pen) return flagThrown(pen);
  }
  const big = isBigPlay(P, r);
  const pre = { poss: M.poss, down: M.down, togo: M.togo, los: M.los }, two = M.twoPt;
  finishPlayCore();
  if (!two) logPlay(P, r, pre);
  if (!two) cardForPlay(P, r, pre.los);
  if (big && replaysOn() && M.rec && M.rec.play === P && M.rec.frames.length > 20) M.bannerQ.unshift({ text: null, fn: startReplay, t: 0, dur: 0 });
}
// a two-point try: one snap from the 2
function startTwoPt(s) {
  GameUI.hidePlaycall();
  M.twoPt = s; M.twoPtClock = M.clock;
  M.poss = s; M.los = 98; M.down = 1; M.togo = 2; M.ballY = MID_Y;
  queueBanner('TWO-POINT TRY', M.T[s].team.abbr + ' GOES FOR TWO', 1.3, '#ffd000');
  queueBanner(null, null, 0, null, () => toPlaycall());
}
function cpuGoesForTwo(s) {
  const diff = M.score[s] - M.score[other(s)];
  return M.qtr >= 4 && [-2, -5, -9, -10, -12, -16, 1, 5].includes(diff);
}
function finishTwoPt() {
  const P = M.play, r = P.result, s = M.twoPt;
  M.twoPt = null; M.phase = 'post'; applyFatigue();
  M.clock = M.twoPtClock; M.lastRunoff = 0;
  const good = r.kind === 'td' && !P.turnover;
  if (good) { M.score[s] += 2; hype(s, 1.6); } else SFX.bad();
  pbpLog(`TWO-POINT TRY ${good ? 'GOOD' : 'FAILS'}${good && P.carrier ? ' — ' + pn(P.carrier) + (P.completion ? ' catch' : ' run') : ''}`, good ? 'score' : '', s);
  queueBanner(good ? 'TWO-POINT TRY GOOD!' : 'TWO-POINT TRY FAILS', M.T[s].team.abbr, 1.6, good ? '#ffd000' : '#ff6060');
  queueBanner(null, null, 0, null, () => afterScore(other(s)));
}
function finishPlayCore() {
  const P = M.play, r = P.result;
  if (M.twoPt) return finishTwoPt();
  M.phase = 'post';
  applyFatigue();
  const o = M.poss, d = other(o);
  const oT = M.T[o], dT = M.T[d];
  const carrier = P.carrier;
  let clockStops = false;
  const yards = Math.round((r.spot != null ? r.spot : M.los) - M.los);
  // stats
  if (P.completion && carrier && !P.turnover) {
    const y = r.kind === 'td' ? Math.round(100 - M.los) : Math.round(r.spot - M.los);
    addStat(P.passer.p, 'pyds', y); addStat(carrier.p, 'ryds', y);
    if (r.kind === 'td') { addStat(P.passer.p, 'ptd', 1); addStat(carrier.p, 'rtd', 1); }
  } else if (P.carrier && P.carrier.side === 'off' && !P.turnover && r.kind !== 'sack') {
    const y = r.kind === 'td' ? Math.round(100 - M.los) : Math.round(r.spot - M.los);
    addStat(P.carrier.p, 'car', 1); addStat(P.carrier.p, 'rush', y);
    if (r.kind === 'td') addStat(P.carrier.p, 'rutd', 1);
  }
  let banner = null, sub = '', col = '#ffffff';
  const after = [];
  // punts and kickoffs: the receiving team takes over wherever the return ends
  if (P.kick && r.kind !== 'deftd') {
    const kk = P.kick, tbSpot = kk === 'kickoff' ? 35 : 20;
    let nl, title, detail = '';
    if (r.kind === 'touchback' || (r.spot != null && r.spot >= 100 && r.kind !== 'kickoob')) { nl = tbSpot; title = 'TOUCHBACK'; }
    else if (r.kind === 'kickoob') { nl = kk === 'kickoff' ? 40 : clamp(100 - r.spot, 1, 99); title = kk === 'kickoff' ? 'KICKOFF OUT OF BOUNDS' : 'PUNT OUT OF BOUNDS'; col = kk === 'kickoff' ? '#ff6060' : '#ffffff'; }
    else if (r.kind === 'fair') { nl = clamp(100 - r.spot, 1, 99); title = 'FAIR CATCH'; }
    else if (r.kind === 'kickdead') { nl = clamp(100 - r.spot, 1, 99); title = kk === 'punt' ? 'PUNT DOWNED' : 'KICK DOWNED'; }
    else { // returned and tackled / pushed out
      nl = clamp(100 - r.spot, 1, 99);
      const ry = Math.round((P.catchX || r.spot) - r.spot);
      title = (kk === 'punt' ? 'PUNT' : 'KICKOFF') + ' RETURN'; detail = ry + ' YD RETURN';
      if (ry >= 25) col = '#7dff7d';
      if (P.carrier) addStat(P.carrier.p, 'kr', ry);
    }
    if (kk === 'punt' && P.kickFrom != null && r.kind !== 'kickoob') detail = Math.round((P.kickLand || 0) - P.kickFrom) + ' YD PUNT' + (detail ? ' · ' + detail : '');
    pbpLog(`${M.T[M.poss].team.abbr} ${kk === 'punt' ? 'punts' : 'kicks off'} — ${title.toLowerCase()}${detail ? ' (' + detail.toLowerCase() + ')' : ''}${P.carrier && title.includes('RETURN') ? ' by ' + pn(P.carrier) : ''}`, '', M.poss);
    changePoss(nl);
    M.lastRunoff = 0;
    queueBanner(title, (detail ? detail + ' · ' : '') + M.T[M.poss].team.abbr + ' BALL', 1.6, col);
    queueBanner(null, null, 0, null, contPlay);
    return;
  }
  switch (r.kind) {
    case 'td':
      M.score[o] += 6; banner = 'TOUCHDOWN!'; sub = oT.team.abbr; col = '#ffd000';
      after.push(() => patThenKick(o));
      break;
    case 'deftd':
      M.score[d] += 6; banner = P.kick ? 'RETURN TOUCHDOWN!' : P.turnover === 'int' ? 'PICK SIX!' : 'DEFENSIVE TD!'; sub = dT.team.abbr; col = '#ffd000';
      after.push(() => patThenKick(d));
      break;
    case 'safety':
      M.score[d] += 2; banner = 'SAFETY!'; sub = dT.team.abbr + ' +2'; col = '#ff8040';
      after.push(() => afterScore(d, 'FREE KICK AFTER SAFETY', 20));
      break;
    case 'inc':
      banner = 'INCOMPLETE'; sub = P.throwAway ? 'THROWN AWAY' : ''; clockStops = true;
      advanceDowns(0);
      break;
    case 'fumble':
      banner = 'FUMBLE!'; sub = dT.team.abbr + ' RECOVERS'; col = '#ff4040'; clockStops = true;
      changePoss(100 - r.spot);
      break;
    case 'rettackle': case 'retoob': {
      clockStops = true;
      if (P.turnover === 'int') { banner = 'INTERCEPTED!'; col = '#ff4040'; }
      else if (P.turnover === 'fumble') { banner = 'FUMBLE!'; col = '#ff4040'; }
      let spot = r.spot;
      if (spot >= 100) { sub = 'TOUCHBACK'; changePoss(20); }
      else { changePoss(100 - spot); sub = dT.team.abbr + ' BALL'; }
      break;
    }
    default: { // tackle, sack, oob
      if (r.kind === 'oob') clockStops = true;
      const gained = r.spot - M.los;
      M.ballY = carrier ? clamp(carrier.y, HASH_L, HASH_R) : M.ballY;
      if (r.kind === 'sack') { banner = 'SACKED'; sub = 'LOSS OF ' + Math.abs(Math.round(gained)); col = '#ff6060'; }
      const res = advanceDowns(gained);
      if (res === 'first') {
        banner = banner || 'FIRST DOWN'; col = r.kind === 'sack' ? col : '#7dff7d'; sub = sub || (Math.round(gained) + ' YD GAIN');
        if (o === 'home' && rnd() < 0.3) setTimeout(() => SFX.band(), 600);
      }
      else if (res === 'downs') { banner = 'TURNOVER ON DOWNS'; col = '#ff6060'; clockStops = true; }
      else if (!banner) { banner = gained >= 0 ? `GAIN OF ${Math.round(gained)}` : `LOSS OF ${Math.abs(Math.round(gained))}`; sub = ''; }
    }
  }
  // clock runoff
  // (the huddle; the rest of the play clock runs live before the snap)
  if (!clockStops && !['td', 'deftd', 'safety'].includes(r.kind)) {
    M.lastRunoffBase = runoffBase();
    M.lastRunoff = Math.min(M.clock, M.lastRunoffBase);
    M.clock -= M.lastRunoff;
  } else { M.lastRunoff = 0; M.lastRunoffBase = 0; }
  queueBanner(banner, sub, r.kind === 'td' || r.kind === 'deftd' ? 2.2 : 1.4, col);
  if (after.length) queueBanner(null, null, 0, null, after[0]);
  else queueBanner(null, null, 0, null, contPlay);
}
function advanceDowns(gained) {
  const spot = M.los + gained;
  if (gained >= M.togo - 0.001) { M.los = spot; M.down = 1; M.togo = Math.min(10, 100 - spot); return 'first'; }
  M.down++; M.togo -= gained; M.los = spot;
  if (M.down > 4) { changePoss(100 - spot); return 'downs'; }
  return 'next';
}
function changePoss(newLos) {
  M.poss = other(M.poss); M.los = clamp(newLos, 1, 99); M.down = 1; M.togo = Math.min(10, 100 - M.los); M.ballY = MID_Y;
}
function patThenKick(scorer) {
  if (M.qtr >= 5) return afterScore(other(scorer)); // sudden death: the touchdown ends it
  M.poss = scorer; M.down = 1; M.togo = 10;
  if (M.T[scorer].isUser) { M.phase = 'decide'; M.ents = []; M.ball = null; M.play = null; GameUI.showPatChoice(); return; }
  if (cpuGoesForTwo(scorer)) return startTwoPt(scorer);
  startKick('pat');
}
function afterScore(recv, sub, from) { if (checkOT()) return; if (!checkQuarter()) kickoffTo(recv, sub, from); }
function contPlay() { if (!checkQuarter()) queueBanner(null, null, 0, null, () => toPlaycall()); }
function checkOT() {
  if (M.qtr >= 5 && M.score.home !== M.score.away) { endGame(); return true; }
  return false;
}
// returns true if a half/game transition took over the flow; Q1/Q3 ends just roll the quarter and return false
function checkQuarter() {
  if (M.clock > 0) return false;
  if (M.qtr === 1 || M.qtr === 3) {
    M.qtr++; M.clock = M.qlen; restAll(12);
    queueBanner('END OF Q' + (M.qtr - 1), '', 1.3, '#ffffff');
    return false;
  }
  if (M.qtr === 2) {
    M.qtr = 3; M.clock = M.qlen; restAll(45);
    M.T.home.to = 3; M.T.away.to = 3;
    queueBanner('HALFTIME', `${M.T.home.team.abbr} ${M.score.home} - ${M.score.away} ${M.T.away.team.abbr}`, 2.2, '#ffd000');
    pbpLog('HALFTIME', 'q');
    queueBanner(null, null, 0, null, () => { M.phase = 'halftime'; M.ents = []; M.ball = null; M.play = null; GameUI.showHalftime(); });
    return true;
  }
  if (M.qtr >= 4) {
    if (M.score.home !== M.score.away) { endGame(); return true; }
    const isPO = M.opts.playoff;
    if (M.qtr >= 5 && !isPO && !(M.opts.exhibition && M.qtr < 5)) { endGame(); return true; }
    M.qtr++; M.clock = M.qlen;
    M.T.home.to = 2; M.T.away.to = 2;
    queueBanner('OVERTIME', 'SUDDEN DEATH', 2, '#ffd000');
    kickoffTo(rnd() < 0.5 ? 'home' : 'away');
    return true;
  }
  return false;
}
function endGame() {
  M.phase = 'final';
  M.bannerQ = [];
  GameUI.showFinal();
}

// ---------------- kicks ----------------
// kinds: 'fg' and 'pat' (place kicks at the posts), 'punt' and 'kickoff' (live returns).
// When the user's team kicks, an aim + power meter decides the kick; the CPU kicks from its ratings.
function startKick(kind) {
  const o = M.poss, ctx = M.T[o];
  if (kind === 'pat') { M.los = 85; M.ballY = MID_Y; }
  if (kind === 'kickoff') M.ballY = MID_Y;
  M.ents = []; M.play = null; M.kick = null;
  _eid = 1;
  const kp = kind === 'punt' ? (ctx.L.P[0] || filler('P')) : (ctx.L.K[0] || filler('K'));
  M.kickInfo = { kind, kp, ctx };
  if (kind === 'punt' || kind === 'kickoff') setupReturnPlay(kind, kp, ctx);
  else setupPlaceKick(kind, kp, ctx);
  M.camX = clamp(M.los - 20, -14, 114 - VIEW_W / YDX);
  if (ctx.isUser) {
    M.phase = 'kickaim';
    M.km = { kind, kp, ctx, stage: 0, t: 0, aim: 0, pow: 0, aimL: 0, powL: 0 };
    KEYS[' '] = false; KEYS.Enter = false; PTR.clickQueue.length = 0;
    return;
  }
  launchKick(null);
}
function kickMax(kind, kp, ctx) {
  const pw = kp.a.kpw + (ctx.adj || 0);
  if (kind === 'punt') return 34 + (pw - 50) * 0.3;
  if (kind === 'kickoff') return 50 + (pw - 50) * 0.4;
  return 45 + (pw - 50) * 0.4; // longest field goal
}
// how far a lateral aim error carries at the posts, and the window that is good
function fgAimSpread(dist) { return 0.9 + dist * 0.11; }
function setupPlaceKick(kind, kp, ctx) {
  const los = M.los, kx = los - 7;
  const kicker = addEnt(ctx, kp, 'K', 'kicker', kx - 1.2, M.ballY - 1.5, 'off');
  kicker.pose = 'stance2';
  const dctx = defC();
  for (let i = 0; i < 7; i++) { const e = addEnt(ctx, ctx.L.OL[i % 5] || filler('OL'), 'OL', 'x', los - 0.6, M.ballY - 4.5 + i * 1.5, 'off'); e.pose = 'stance3'; }
  for (let i = 0; i < 7; i++) { const e = addEnt(dctx, dctx.L.DL[i % 4] || filler('DL'), 'DL', 'x', los + 1, M.ballY - 4.2 + i * 1.5, 'def'); e.pose = 'stance3'; e.face = -1; }
  const holder = addEnt(ctx, ctx.L.QB[1] || ctx.L.QB[0] || filler('QB'), 'QB', 'x', kx + 0.6, M.ballY + 0.6, 'off'); holder.pose = 'kneel'; holder.face = -1;
  M.ball = { state: 'tee', x: kx, y: M.ballY, z: 0.1, holder: null };
  M.kickerEnt = kicker;
}
// special-teams personnel: backups first, like a real coverage / return unit
function stPool(ctx) {
  const L = ctx.L, out = [];
  for (const [pos, from] of [['LB', 1], ['S', 1], ['CB', 2], ['TE', 1], ['RB', 1], ['WR', 3], ['LB', 0], ['S', 0], ['CB', 0], ['TE', 0], ['WR', 0]])
    for (const p of (L[pos] || []).slice(from)) if (!out.some(o => o.p === p)) out.push({ p, pos });
  while (out.length < 12) out.push({ p: filler('LB'), pos: 'LB' });
  return out;
}
function setupReturnPlay(kind, kp, ctx) {
  const los = M.los, by = M.ballY, rctx = defC();
  const P = M.play = {
    op: null, dp: null, isRun: false, t: 0, snapT: 0, over: false, endT: 0, result: null, carrier: null,
    runRead: null, catchT: null, throwT: null, pairs: [], skills: [], ol: [], qb: null, rushers: [], cov: [], dropDone: null,
    qbRan: false, nextDecision: 0, labels: [], turnover: false, gun: false, fakeT: 0, passer: null, target: null,
    kick: kind, launched: false, kickFrom: los,
  };
  const cov = stPool(ctx), ret = stPool(rctx);
  // returner: the fastest healthy WR / CB / RB
  const rc = [...(rctx.L.WR || []).slice(2), ...(rctx.L.CB || []).slice(2), ...(rctx.L.RB || []).slice(1), ...(rctx.L.WR || [])].filter(Boolean);
  const rp = rc.sort((a, b) => (b.a.spd + b.a.agi) - (a.a.spd + a.a.agi))[0] || filler('WR');
  const expect = clamp(los + kickMax(kind, M.kickInfo.kp, ctx) * 0.95, los + 25, 103);
  if (kind === 'kickoff') {
    const k = addEnt(ctx, kp, 'K', 'kicker', los - 6, by - 1, 'off'); k.pose = 'stance2';
    P.qb = k;
    for (let i = 0; i < 10; i++) {
      const y = 3 + i * (FIELD_W - 6) / 9 + (i >= 5 ? 1.5 : -1.5);
      const c = cov[i]; const e = addEnt(ctx, c.p, c.pos, 'kcov', los - 1.2, y, 'off'); e.lane = y; e.pose = 'stance2';
    }
    const front = [8, 16, 26.6, 37, 45];
    front.forEach((y, i) => { const c = ret[i]; const e = addEnt(rctx, c.p, c.pos, 'kblk', los + 11 + rnd(), y, 'def'); e.pose = 'stance2'; });
    [14, 26.6, 39].forEach((y, i) => { const c = ret[5 + i]; const e = addEnt(rctx, c.p, c.pos, 'kblk', los + 26, y, 'def'); e.pose = 'stance2'; });
    const up = ret[8]; addEnt(rctx, up.p, up.pos, 'kblk', Math.min(expect - 8, 94), MID_Y - 5, 'def');
    const r = addEnt(rctx, rp, rp.pos || 'WR', 'kret', Math.min(expect, 103), MID_Y + 3, 'def'); P.returner = r;
    M.ball = { state: 'tee', x: los, y: by, z: 0.1, holder: null };
  } else {
    const k = addEnt(ctx, kp, 'P', 'kicker', los - 13, by, 'off'); k.pose = 'stance2'; P.qb = k;
    for (let i = 0; i < 7; i++) { const c = i < 5 ? { p: ctx.L.OL[i] || filler('OL'), pos: 'OL' } : cov[i]; const e = addEnt(ctx, c.p, c.pos, 'kline', los - 0.6, by - 4.5 + i * 1.5, 'off'); e.pose = 'stance3'; e.lane = clampY(by - 9 + i * 3); }
    for (const [j, y] of [[7, 4], [8, FIELD_W - 4]]) { const c = cov[j]; const e = addEnt(ctx, c.p, c.pos, 'kcov', los - 0.6, y, 'off'); e.lane = y; e.gunner = true; e.pose = 'stance2'; }
    const pp = cov[9]; const ppe = addEnt(ctx, pp.p, pp.pos, 'kline', los - 6, by + 1.2, 'off'); ppe.lane = by;
    for (let i = 0; i < 6; i++) { const c = { p: (i < 4 ? rctx.L.DL[i] : rctx.L.LB[i - 4]) || filler(i < 4 ? 'DL' : 'LB'), pos: i < 4 ? 'DL' : 'LB' }; const e = addEnt(rctx, c.p, c.pos, 'krush', los + 1, by - 4 + i * 1.6, 'def'); e.pose = 'stance3'; }
    for (const y of [3, FIELD_W - 3]) { const c = ret.pop(); const e = addEnt(rctx, c.p, c.pos, 'kblk', los + 1.5, y, 'def'); e.jam = true; }
    for (const y of [MID_Y - 6, MID_Y + 6]) { const c = ret.pop(); addEnt(rctx, c.p, c.pos, 'kblk', los + 16, y, 'def'); }
    const r = addEnt(rctx, rp, rp.pos || 'WR', 'kret', Math.min(expect, 97), MID_Y, 'def'); P.returner = r;
    M.ball = { state: 'tee', x: los, y: by, z: 0.2, holder: null };
  }
  for (const e of M.ents) { e.face = e.side === 'off' ? 1 : -1; e.homeX = e.x; e.homeY = e.y; }
  M.ctrl = null;
  if (!M.refsPlaced) { placeRefs(); M.refsPlaced = true; }
}
// meter: aim swings left-right (slower for accurate kickers), power rises and falls (slower for strong legs)
function updateKickAim(dt) {
  const km = M.km;
  km.t += dt;
  for (const e of M.ents) animate(e, dt);
  const kac = A({ p: km.kp, team: km.ctx }, 'kac'), kpw = km.kp.a.kpw;
  if (km.stage === 0) km.aim = Math.sin(km.t * (1.9 + (100 - kac) * 0.045));
  else { km.t2 += dt; const ph = (km.t2 * (0.75 + (100 - kpw) * 0.01)) % 2; km.pow = ph < 1 ? ph : 2 - ph; }
  let press = false;
  if (KEYS[' '] || KEYS.Enter) { KEYS[' '] = false; KEYS.Enter = false; press = true; }
  if (PTR.clickQueue.length) { PTR.clickQueue.length = 0; press = true; }
  if (km.stage === 0 && km.t > 12) press = true;
  if (km.stage === 1 && km.t2 > 10) press = true;
  if (press) kickPress();
}
function kickPress() {
  const km = M.km;
  if (!km || M.phase !== 'kickaim') return;
  if (km.stage === 0) { km.aimL = km.aim; km.stage = 1; km.t2 = 0; km.pow = 0; SFX.click && SFX.click(); return; }
  km.powL = km.pow;
  launchKick({ aim: km.aimL, pow: km.powL });
}
function launchKick(meter) {
  const { kind, kp, ctx } = M.kickInfo;
  const los = M.los;
  if (kind === 'fg' || kind === 'pat') {
    const dist = Math.round(100 - los + 17), kicker = M.kickerEnt, kx = los - 7;
    let good, ty, tx, short;
    if (meter) {
      const reach = kickMax(kind, kp, ctx) * (0.55 + 0.5 * meter.pow);
      const kac = A({ p: kp, team: ctx }, 'kac');
      const off = meter.aim * fgAimSpread(dist) + gauss() * (0.1 + (100 - kac) * 0.006);
      short = dist > reach;
      good = !short && Math.abs(off) < 3.05;
      ty = MID_Y + (short ? off * 0.6 : off); tx = short ? 100 + Math.max(0, 10 - (dist - reach)) : 112;
    } else {
      const p = fgProb(dist, A({ p: kp, team: ctx }, 'kac'), kp.a.kpw + ctx.adj);
      good = rnd() < p;
      const range = 38 + (kp.a.kpw + ctx.adj) * 0.25;
      short = !good && dist > range - 2;
      const miss = good ? 0 : (rnd() < 0.5 ? -1 : 1) * (3.6 + rnd() * 2.5);
      tx = short ? 104 + rnd() * 4 : 112; ty = MID_Y + (good ? gauss() * 1.2 : (short ? gauss() : miss));
    }
    M.kick = { kind, t: 0, T: 1.4, sx: kx, sy: M.ballY, tx, ty, peak: 6 + dist * 0.06, good, dist, kicker, kp };
    if (kind === 'fg') addStat(kp, good ? 'fgm' : 'fgx', 1);
    M.ball = { state: 'kick', x: kx, y: M.ballY, z: 0.4, holder: null };
    M.phase = 'kick';
    setTimeout(() => SFX.hike(), 100);
    return;
  }
  // punt / kickoff: work out where it comes down, then play it live
  const P = M.play, by = M.ballY;
  const mx = kickMax(kind, kp, ctx);
  let d, ty, T;
  if (meter) {
    d = mx * (0.55 + 0.5 * meter.pow) + gauss() * 1.5;
    ty = (kind === 'kickoff' ? MID_Y : by) + meter.aim * (kind === 'kickoff' ? 30 : 24);
    T = kind === 'punt' ? 1.6 + meter.pow * 2.0 : 2.4 + meter.pow * 1.4;
  } else if (kind === 'punt') {
    d = 41 + (kp.a.kpw + ctx.adj - 70) * 0.16 + gauss() * 5 + (ctx.mods.punt || 0);
    ty = by + gauss() * 7; T = 3.1 + gauss() * 0.3;
  } else {
    d = 61 + (kp.a.kpw + ctx.adj - 70) * 0.25 + gauss() * 6;
    ty = MID_Y + gauss() * 9; T = 3.4 + gauss() * 0.25;
  }
  const sx0 = kind === 'punt' ? los - 12.5 : los;
  let land = (kind === 'punt' ? los : los) + d;
  P.oob = null;
  if (ty < 0 || ty > FIELD_W) { // sails out of bounds before it lands
    const edge = ty < 0 ? 0 : FIELD_W, f = (edge - by) / (ty - by);
    land = sx0 + (land - sx0) * clamp(f, 0.2, 1); ty = edge; P.oob = true;
  }
  if (land > 108) land = 108;
  P.kickPlan = { sx: sx0, sy: by, tx: land, ty: clampY(ty), T: Math.max(1.4, T), peak: kind === 'punt' ? 6 + T * 2.5 : 6 + T * 1.6 };
  P.kickLand = land;
  M.phase = 'live';
  P.t = 0; M.lastRunoff = 0;
  for (const e of M.ents) e.react = 0.14 + (100 - A(e, 'awr')) * 0.005;
  setTimeout(() => SFX.hike(), 60);
}
// pre-catch: the kicker approaches and boots it, coverage sprints down in lanes, the return unit sets up
function kickPlayUpdate(dt) {
  const P = M.play, B = M.ball, K = P.kickPlan, kk = P.qb;
  const approach = P.kick === 'punt' ? 0.85 : 0.6;
  if (!P.launched) {
    if (P.kick === 'punt') {
      const k = clamp(P.t / 0.35, 0, 1); // long snap to the punter
      B.x = M.los + (K.sx - M.los) * k; B.y = K.sy; B.z = 0.3 + Math.sin(k * Math.PI) * 0.6;
      if (k >= 1) { kk.pose = 'set'; B.x = kk.x + 0.4; B.y = kk.y; B.z = 1.2; }
    } else { moveTo(kk, B.x - 0.4, B.y, 0.8); }
    if (P.t >= approach) {
      P.launched = true;
      kk.pose = 'kick'; kk.poseT = 0; kk.poseHold = 0.6;
      SFX.tone(140, 0.1, 'square', 0.08);
      M.ball = { state: 'kickair', x: K.sx, y: K.sy, z: 0.4, t: 0, holder: null };
    }
    return;
  }
  if (B.state !== 'kickair') return;
  B.t += dt;
  const k = clamp(B.t / K.T, 0, 1);
  B.x = K.sx + (K.tx - K.sx) * k; B.y = K.sy + (K.ty - K.sy) * k; B.z = 0.4 + 4 * K.peak * k * (1 - k);
  B.spin = (B.spin || 0) + dt * 14;
  if (k < 1) return;
  // the ball comes down
  B.z = 0;
  const land = K.tx;
  if (P.oob) { B.state = 'dead'; return endPlay({ kind: 'kickoob', spot: clamp(land, 1, 99) }); }
  const r = P.returner;
  const deep = land >= 100;
  if (land >= 104 || (deep && (P.kick === 'punt' || land - 100 > 2.5 * rnd() + (r.team.isUser ? 1.5 : 0.5)))) { B.state = 'dead'; return endPlay({ kind: 'touchback', spot: 100 }); }
  const catcher = r && !r.fall && dist(r, B) < 3.2 ? r : nearestTo(B, e => e.side === 'def' && !e.fall && dist(e, B) < 2.5);
  if (!catcher) { B.state = 'dead'; return endPlay({ kind: 'kickdead', spot: clamp(land, 1, 99) }); }
  // punt: with a gunner bearing down, the CPU returner calls a fair catch
  const gunner = M.ents.some(e => e.side === 'off' && !e.fall && dist(e, catcher) < 5.5);
  if (P.kick === 'punt' && gunner && !catcher.team.isUser) { B.state = 'dead'; catcher.pose = 'hands'; catcher.poseHold = 1; return endPlay({ kind: 'fair', spot: clamp(catcher.x, 1, 99) }); }
  catcher.x = B.x; catcher.y = clampY(B.y);
  giveBall(catcher);
  catcher.pose = 'catch'; catcher.poseHold = 0.2; catcher.slowT = 0.3;
  P.carrier = catcher; P.turnover = 'kick'; P.catchT = P.t - 0.9; P.runRead = P.t; P.catchX = catcher.x;
  catcher.role = 'runner';
  SFX.catchB();
  if (catcher.team.isUser) M.ctrl = catcher;
}
function kickBehaviour(e, P) {
  const B = M.ball, K = P.kickPlan;
  const land = K ? { x: K.tx, y: K.ty } : { x: M.los + 40, y: MID_Y };
  if (e.side === 'off') {
    if (e === P.qb) { if (P.launched) moveTo(e, Math.min(land.x - 18, e.x + 30), MID_Y, 0.55); return; } // kicker trails as the safety
    const go = P.kick === 'kickoff' ? P.t > 0.35 : P.launched || (e.gunner && P.t > 0.1);
    if (!go) { e.dvx = 0; e.dvy = 0; return; }
    const prog = clamp((e.x - M.los) / Math.max(5, land.x - M.los), 0, 1);
    const ty = e.lane + (land.y - e.lane) * prog * prog * 0.8;
    moveTo(e, Math.min(land.x + 1, e.x + 15), clampY(ty), 1);
    e.face = 1;
    return;
  }
  // return unit
  if (e.role === 'kret') { moveTo(e, land.x, land.y, P.launched ? 1 : 0.4); e.face = -1; return; }
  if (e.role === 'krush') { // punt rush: push, then peel back to block once it's away
    if (!P.launched) { moveTo(e, P.qb.x, P.qb.y, 0.45); e.face = -1; return; }
    moveTo(e, Math.min(land.x - 14, e.x + 12), e.homeY, 0.7); e.face = 1; return;
  }
  if (e.jam && !P.launched) { const g = nearestTo(e, x => x.gunner); if (g) moveTo(e, g.x + 1.2, g.y, 0.8); return; }
  // set up the wall 10-15 yards in front of the returner
  const wx = Math.min(land.x - 11 - (e.homeY % 3), e.homeX + 22);
  moveTo(e, Math.max(e.x - 0.5, wx), clampY(e.homeY * 0.6 + land.y * 0.4), P.launched ? 0.8 : 0.3);
  e.face = -1;
  // pick up a coverage man who gets close
  const c = nearestTo(e, x => x.side === 'off' && !x.eng && !x.fall && x !== P.qb);
  if (c && dist(c, e) < 1.05 && !c.eng && !e.eng && P.launched) engage(e, c);
}
function updateKick(dt) {
  const K = M.kick, B = M.ball;
  K.t += dt;
  const kk = K.kicker;
  for (const e of M.ents) animate(e, dt);
  if (K.t < 0.45) { // approach
    kk.vx = 3; kk.x += kk.vx * dt; kk.pose = 'run'; kk.phase += dt * 2;
    return;
  }
  if (!K.launched) { K.launched = true; kk.pose = 'kick'; kk.poseT = 0; kk.poseHold = 1; kk.vx = 0; SFX.tone(140, 0.1, 'square', 0.08); }
  const k = clamp((K.t - 0.45) / K.T, 0, 1);
  B.x = K.sx + (K.tx - K.sx) * k; B.y = K.sy + (K.ty - K.sy) * k; B.z = 0.4 + 4 * K.peak * k * (1 - k) + (K.kind === 'fg' ? k * 3 : 0);
  B.spin = (B.spin || 0) + dt * 12;
  if (k >= 1 && !K.done) {
    K.done = true;
    const o = M.poss, d = other(o);
    if (K.kind === 'pat') {
      if (K.good) { M.score[o] += 1; addStat(K.kp, 'xp', 1); hype(o, 0.8); }
      else SFX.bad();
      pbpLog(`${pname(K.kp)} extra point ${K.good ? 'is good' : 'is NO GOOD'}`, K.good ? 'score' : '', o);
      queueBanner(K.good ? 'EXTRA POINT GOOD' : 'EXTRA POINT NO GOOD', M.T[o].team.abbr, 1.3, K.good ? '#ffffff' : '#ff6060');
      queueBanner(null, null, 0, null, () => afterScore(d));
    } else if (K.good) { M.score[o] += 3; pbpLog(`${pname(K.kp)} ${K.dist}-yard field goal is GOOD`, 'score', o); SFX.td(); hype(o, 1.6); queueBanner('FIELD GOAL IS GOOD', K.dist + ' YARDS', 1.8, '#ffd000'); queueBanner(null, null, 0, null, () => afterScore(d)); }
    else {
      SFX.bad(); queueBanner('NO GOOD!', K.dist + ' YD ATTEMPT', 1.6, '#ff6060');
      pbpLog(`${pname(K.kp)} ${K.dist}-yard field goal is NO GOOD`, '', o);
      const nl = Math.max(20, 100 - (M.los - 7));
      queueBanner(null, null, 0, null, () => { changePoss(nl); M.clock = Math.max(0, M.clock - 5); contPlay(); });
    }
    M.phase = 'post';
  }
}

// ---------------- simulate the current drive ----------------
function simCurrentDrive() {
  const o = M.poss, d = other(o);
  const R1 = teamRatings(M.T[o].team), R2 = teamRatings(M.T[d].team);
  const adjO = M.T[o].adj, adjD = M.T[d].adj;
  R1.pass += adjO; R1.run += adjO; R2.pdef += adjD; R2.rdef += adjD;
  const scale = M.qlen / 900;
  const halfLeft = (M.qtr === 1 || M.qtr === 3 ? M.clock + M.qlen : M.clock) / scale;
  const r = simDrive(R1, R2, M.los, Math.max(30, halfLeft), { desperate: M.qtr >= 4 && scoreDiff() < 0 });
  const used = r.time * scale;
  // walk the clock across quarter boundary if needed
  let left = used;
  if (left > M.clock && (M.qtr === 1 || M.qtr === 3)) { left -= M.clock; M.qtr++; M.clock = M.qlen; }
  M.clock = Math.max(0, M.clock - left);
  const tm = M.T[o].team.abbr;
  const sum = `${r.plays} PLAYS, ${Math.max(0, Math.round(r.yards))} YDS`;
  M.phase = 'post'; M.ents = [];
  M.ts[o].plays += r.plays; M.ts[o].yds += Math.max(0, Math.round(r.yards)); M.ts[o].fd += Math.floor(Math.max(0, r.yards) / 12);
  if (r.type === 'INT' || r.type === 'FUM') M.ts[o].to++;
  const lbl = { TD: 'TOUCHDOWN', FG: 'FIELD GOAL', SAFETY: 'SAFETY', END: 'drive ends as time expires', PUNT: 'punt', MISS: 'missed field goal', INT: 'interception', FUM: 'fumble lost', DOWNS: 'turnover on downs' }[r.type];
  pbpLog(`Simulated drive: ${sum.toLowerCase()} — ${lbl}`, ['TD', 'FG', 'SAFETY'].includes(r.type) ? 'score' : '', o);
  switch (r.type) {
    case 'TD': M.score[o] += M.qtr >= 5 ? 6 : r.pts; queueBanner('TOUCHDOWN ' + tm, sum + (r.pts === 7 ? ' · XP GOOD' : ' · XP MISSED'), 2, '#ffd000'); queueBanner(null, null, 0, null, () => afterScore(d)); return;
    case 'FG': M.score[o] += 3; queueBanner('FIELD GOAL ' + tm, sum, 2, '#ffd000'); queueBanner(null, null, 0, null, () => afterScore(d)); return;
    case 'SAFETY': M.score[d] += 2; queueBanner('SAFETY', sum, 2, '#ff8040'); queueBanner(null, null, 0, null, () => afterScore(o)); return;
    case 'END': queueBanner('DRIVE ENDS', sum + ' · TIME EXPIRES', 2, '#ffffff'); M.clock = 0; M.los = clamp(r.spot, 1, 99); queueBanner(null, null, 0, null, contPlay); return;
    default: {
      const nl = r.type === 'PUNT' ? (r.spot >= 100 ? 20 : 100 - r.spot) : 100 - r.spot;
      const label = { PUNT: 'PUNT', MISS: 'MISSED FG', INT: 'INTERCEPTION', FUM: 'FUMBLE LOST', DOWNS: 'TURNOVER ON DOWNS' }[r.type];
      queueBanner(label, `${tm}: ${sum}`, 2, r.type === 'PUNT' ? '#ffffff' : '#ff6060');
      queueBanner(null, null, 0, null, () => { changePoss(nl); contPlay(); });
    }
  }
}
function callTimeout() {
  const u = M.T[userSide()];
  if (u.to <= 0 || M.lastRunoff <= 0) return false;
  u.to--; M.clock += M.lastRunoff; M.lastRunoff = 0; M.lastRunoffBase = 0;
  SFX.whistle(); setTimeout(() => SFX.band(), 500);
  return true;
}

// ---------------- animation ----------------
function animate(e, dt) {
  e.poseT += dt;
  if (e.poseHold > 0) { e.poseHold -= dt; return; }
  if (e.fall || e.spinT > 0) return;
  const sp = Math.hypot(e.vx, e.vy);
  if (M.phase === 'presnap') return;
  if (e.eng) { if (e.pose !== 'rush') e.pose = 'block'; return; }
  if (e.role === 'thrown' && e.poseT < 0.5) { e.pose = 'throw'; return; }
  if (e === (M.ball && M.ball.holder) && e.role === 'qb' && !M.play.qbRan) {
    if (sp > 1) { e.pose = 'run'; e.phase += sp * dt * 0.3; e.face = e.backpedal ? 1 : (Math.abs(e.vx) > 0.4 ? Math.sign(e.vx) : e.face); }
    else e.pose = (M.play.pa && M.play.t < M.play.fakeT) ? 'handoff' : 'set';
    if (e.backpedal) e.face = 1;
    return;
  }
  if (e.pose === 'celebrate') return;
  if (sp > 0.5) {
    e.pose = e.hasBall ? 'carry' : (e.backpedal ? 'backpedal' : 'run');
    // ball carriers lock out a stiff arm when a tackler closes in front of them
    if (e.hasBall && M.ents.some(d => d.side !== e.side && !d.fall && !d.eng && Math.hypot(d.x - e.x, d.y - e.y) < 1.7 && (d.x - e.x) * (e.face || 1) > -0.2)) e.pose = 'stiff';
    e.phase += sp * dt * 0.3;
    e.stride = clamp(sp / 7, 0.45, 1.15);
    if (!e.backpedal && Math.abs(e.vx) > 0.35) e.face = Math.sign(e.vx);
    if (e.backpedal) e.face = -1;
  } else {
    e.pose = (e.role === 'ol' || e.role === 'pp') && M.phase === 'live' && !M.play.isRun ? 'block' : 'stance2';
    if (e.hasBall) e.pose = 'carry';
    e.stride = 0.3;
  }
}

// ---------------- rendering ----------------
// The scene is drawn at 480x270 into an offscreen canvas. camPost then zooms and tilts it into the
// on-screen canvas, which is sized to the screen's real pixels, so zoomed and sideline views keep
// even, crisp pixels. Graphics drawn after camPost use the same 480x270 coordinates, scaled up.
let _sceneCv = null;
function sceneCtx() {
  if (!_sceneCv) { _sceneCv = document.createElement('canvas'); _sceneCv.width = VIEW_W; _sceneCv.height = VIEW_H; }
  return _sceneCv.getContext('2d');
}
function renderMatch(out) {
  let ctx = sceneCtx();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  CAMY = Math.round(M.camY || 0);
  const off = offC(), def = defC();
  const lvl = crowdLevel();
  const stad = { hype: M.hype, home: M.T.home.team, away: M.T.away.team, light: M.light, towels: lvl >= 1 ? 1 : 0, stand: lvl >= 0.5 ? 1 : 0, snow: M.wx && M.wx.k === 'snow' ? 0.25 + gameProgress() * 0.6 : 0 };
  const clk = Math.max(0, Math.ceil(M.clock || 0));
  stad.board = { home: M.T.home.team, away: M.T.away.team, hs: M.score.home, as: M.score.away,
    info: (M.qtr > 4 ? 'OT ' : 'Q' + M.qtr + ' ') + Math.floor(clk / 60) + ':' + String(clk % 60).padStart(2, '0') };
  stad.ribbon = `${M.T.away.team.abbr} ${M.score.away}  -  ${M.T.home.team.abbr} ${M.score.home}    +    ${M.T.home.team.name || M.T.home.team.abbr} FOOTBALL    +    PIXEL GRIDIRON STADIUM    +    `;
  drawField(ctx, M.camX, off.team, def.team, M.time, stad);
  drawFieldWear(ctx);
  drawGoalpost(ctx, -10, M.camX, false); drawGoalpost(ctx, 110, M.camX, false);
  // no line of scrimmage or first-down line on kickoffs: there's no down to gain
  if ((M.phase === 'presnap' || M.phase === 'live' || M.phase === 'playcall' || M.phase === 'huddle') && !(M.play && M.play.kick === 'kickoff')) drawMarkers(ctx, M.camX, M.los, M.twoPt ? null : M.los + M.togo);
  drawDownFlag(ctx);
  // pre-snap play art for the user
  if (M.phase === 'presnap' && M.play) drawPlayArt(ctx);
  // dust
  for (const p of M.parts) if (p.dust) { ctx.fillStyle = p.col; ctx.fillRect(sx(p.x, M.camX), sy(p.y) - Math.round(p.t * 8), 2, 2); }
  // entities
  const ents = M.ents.concat(M.refs || [], M.side || []).sort((a, b) => a.y - b.y);
  const B = M.ball;
  for (const e of ents) {
    const X = sx(e.x, M.camX);
    if (X < -20 || X > VIEW_W + 20) continue;
    if (e.side) e.ring = e === M.ctrlEnt || (M.phase === 'presnap' && e === M.ctrl) ? '#ffe000' : null;
    drawPlayer(ctx, X, sy(e.y), e, M.time);
    if (e.pole) drawPole(ctx, X, sy(e.y), e, M.time);
    // tired-player meter over your own players
    if (e.side && e.p && e.team.isUser && !e.p._filler) {
      const en = energy(e.p);
      if (en < 62) { const Y = sy(e.y) - 22; ctx.fillStyle = '#000'; ctx.fillRect(X - 5, Y, 11, 3); ctx.fillStyle = en < 45 ? '#ff4050' : '#ffb000'; ctx.fillRect(X - 4, Y + 1, Math.max(1, Math.round(9 * en / 100)), 1); }
    }
    // sprint meter under the player you control
    if (e === M.ctrlEnt && e.sprintE != null && e.sprintE < 0.99) {
      const Y = sy(e.y) + 3; ctx.fillStyle = '#000'; ctx.fillRect(X - 6, Y, 13, 3);
      ctx.fillStyle = e.sprinting ? '#7dd8ff' : '#3a6a8a'; ctx.fillRect(X - 5, Y + 1, Math.max(1, Math.round(11 * e.sprintE)), 1);
    }
  }
  // ball trail while in the air
  if (B && B.state === 'air') {
    M.trail = M.trail || []; M.trail.push([sx(B.x, M.camX), sy(B.y) - Math.round(B.z * YDY * 1.3) - 2]);
    if (M.trail.length > 6) M.trail.shift();
    M.trail.forEach(([tx, ty], i) => { ctx.fillStyle = `rgba(255,255,255,${0.08 + i * 0.06})`; ctx.fillRect(tx, ty, 1, 1); });
  } else M.trail = [];
  // sky-cam glides after the ball
  {
    const S = M.skycam || (M.skycam = { x: M.los, y: MID_Y, t: M.time });
    const k = Math.min(1, Math.max(0, M.time - S.t) * 0.9); S.t = M.time;
    const bx = B ? B.x : M.los, by = B ? B.y : MID_Y;
    S.x += (bx - 4 - S.x) * k; S.y += (MID_Y + (by - MID_Y) * 0.35 - S.y) * k;
    drawSkycam(ctx, S, M.camX, M.time);
  }
  drawFrontStands(ctx, M.camX, M.time, stad);
  // ball not held
  if (B && B.state !== 'held' && B.state !== 'pre') {
    const X = sx(B.x, M.camX), Y = sy(B.y);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(X - 1, Y, 3, 1);
    drawBall(ctx, X, Y - Math.round(B.z * YDY * 1.3) - 2, Math.floor(M.time * 20));
  }
  drawGoalpost(ctx, -10, M.camX, true); drawGoalpost(ctx, 110, M.camX, true);
  if (M.phase === 'kickaim' && M.km) drawKickMeter(ctx);
  // text particles
  for (const p of M.parts) if (p.txt) {
    const a = 1 - p.t / p.life;
    ctx.globalAlpha = clamp(a * 2, 0, 1);
    drawText(ctx, p.txt, sx(p.x, M.camX), sy(p.y) - 34 - p.t * 10, 1, p.col, 'center', '#000');
    ctx.globalAlpha = 1;
  }
  if (M.confetti && M.confetti.length) drawConfetti(ctx, M.confetti, 1 / 60);
  drawWeather(ctx);
  drawGrade(ctx);
  // broadcast camera: zoom / shake the finished scene; graphics below sit on top, unzoomed
  camPost(ctx, out); ctx = out;
  drawScoreBug(ctx);
  drawCard(ctx, M.paused ? 0 : (M._rdt || 1 / 60));
  // banner
  if (M.banner && M.banner.text) {
    const b = M.banner;
    const big = b.text.length > 14 ? 3 : 4;
    const k = clamp(b.t / 0.15, 0, 1);
    const by = Math.round(VIEW_H / 2 - 28);
    const subS = b.sub && textWidth(b.sub, 2) > VIEW_W - 20 ? 1 : 2;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, by - 10, VIEW_W, b.sub ? 56 : 40);
    const flash = b.color === '#ffd000' && Math.floor(b.t * 8) % 2 ? '#ffffff' : b.color;
    const bs = textWidth(b.text, big) > VIEW_W - 16 ? big - 1 : big;
    drawText(ctx, b.text, VIEW_W / 2 + (1 - k) * 300, by, bs, flash, 'center', '#000');
    if (b.sub) drawText(ctx, b.sub, VIEW_W / 2, by + bs * 5 + 9, subS, '#cfcfcf', 'center', '#000');
  }
  if (M.replay) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VIEW_W, 14); ctx.fillRect(0, VIEW_H - 14, VIEW_W, 14);
    if (Math.floor(M.time * 2) % 2) { ctx.fillStyle = '#ff2a2a'; ctx.fillRect(8, 4, 6, 6); }
    drawText(ctx, M.replay.title || 'INSTANT REPLAY', 18, 4, 1, '#ffffff', 'left');
    drawText(ctx, 'SPACE / TAP TO SKIP', VIEW_W - 6, VIEW_H - 10, 1, '#9a9ab0', 'right');
  }
  if (M.phase === 'presnap' && offC().isUser && Math.floor(M.time * 2) % 2) drawText(ctx, 'PRESS SPACE OR TAP TO SNAP', VIEW_W / 2, VIEW_H - 12, 1, '#ffffff', 'center', '#000');
  if (M.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); drawText(ctx, 'PAUSED', VIEW_W / 2, VIEW_H / 2 - 12, 5, '#fff', 'center', '#000'); }
}
function drawPlayArt(ctx) {
  const P = M.play;
  ctx.globalAlpha = 0.55;
  if (offC().isUser) {
    for (const s of P.skills) {
      if (s.role === 'route' && s.pts) {
        ctx.fillStyle = s.tag === 'HOT' ? '#ff9040' : '#ffe000';
        let a = { x: s.x, y: s.y };
        for (const p of s.pts) { dashed(ctx, a, p); a = p; }
      }
    }
    if (P.runner) { ctx.fillStyle = '#7dff7d'; let a = { x: P.runner.x, y: P.runner.y }; for (const p of P.runner.path) { dashed(ctx, a, p); a = p; } }
  } else {
    for (const e of M.ents) {
      if (e.side !== 'def' || !e.assign) { if (e.side === 'def' && e.role === 'rush' && e.blitzer) { ctx.fillStyle = '#ff5050'; dashed(ctx, e, { x: M.los - 3, y: e.y }); } continue; }
      if (e.assign.type === 'zone') {
        ctx.fillStyle = e.assign.deep ? '#4fa3ff' : '#ffd000';
        const X = sx(e.assign.L.x, M.camX), Y = sy(e.assign.L.y);
        const rx = e.assign.deep ? 36 : 24, ry = e.assign.deep ? 26 : 16;
        for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; ctx.fillRect(Math.round(X + Math.cos(t) * rx), Math.round(Y + Math.sin(t) * ry), 1, 1); }
        dashed(ctx, e, e.assign.L);
      } else if (e.assign.type === 'spy') { ctx.fillStyle = '#7dff7d'; if (P.qb) dashed(ctx, e, P.qb); }
      else { ctx.fillStyle = '#ff9de0'; dashed(ctx, e, e.assign.target); }
    }
  }
  ctx.globalAlpha = 1;
  // pre-snap tags: MOTION, HOT, PRESS, SPY, IN BOX
  for (const e of M.ents) {
    if (!e.tag) continue;
    if (e.side === 'def' && !e.team.isUser && e.tag !== 'PRESS') continue;
    const X = sx(e.x, M.camX), Y = sy(e.y) - 32;
    const w = textWidth(e.tag, 1) + 4;
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(X - Math.round(w / 2), Y - 1, w, 7);
    drawText(ctx, e.tag, X + 1, Y, 1, e.tag === 'HOT' ? '#ffd000' : e.tag === 'SPY' ? '#7dff7d' : e.tag === 'PRESS' ? '#ff9de0' : '#7dd8ff', 'center');
  }
}
// aim + power meter for the user's kicks, with a dotted aim line on the field
function drawKickMeter(ctx) {
  const km = M.km, kind = km.kind, los = M.los, by = M.ballY;
  const aim = km.stage === 0 ? km.aim : km.aimL;
  const mx = kickMax(kind, km.kp, km.ctx);
  const place = kind === 'fg' || kind === 'pat';
  const dist = Math.round(100 - los + 17);
  // aim line from the ball to where the kick is headed
  const B = M.ball, x0 = sx(B.x, M.camX), y0 = sy(B.y);
  let tx, ty;
  if (place) { tx = 110; ty = MID_Y + aim * fgAimSpread(dist); }
  else { const pw = km.stage === 1 ? km.pow : 0.8; tx = (kind === 'punt' ? los - 12.5 : los) + mx * (0.55 + 0.5 * pw); ty = (kind === 'kickoff' ? MID_Y : by) + aim * (kind === 'kickoff' ? 30 : 24); }
  const x1 = sx(tx, M.camX), y1 = sy(ty);
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 5));
  for (let i = 1; i <= n; i++) { const k = i / n; ctx.fillStyle = i % 2 ? '#ffffff' : '#ffd000'; ctx.fillRect(Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k), 2, 2); }
  if (x1 > -10 && x1 < VIEW_W + 10) { ctx.fillStyle = '#ffd000'; ctx.fillRect(x1 - 3, y1, 7, 1); ctx.fillRect(x1, y1 - 3, 1, 7); }
  // panel
  const W = 150, X = Math.round((VIEW_W - W) / 2), Y = VIEW_H - 58;
  ctx.fillStyle = 'rgba(8,6,20,0.86)'; ctx.fillRect(X - 8, Y - 14, W + 16, 54);
  ctx.fillStyle = '#ffd000'; ctx.fillRect(X - 8, Y - 14, W + 16, 1);
  const title = { fg: dist + ' YD FIELD GOAL', pat: 'EXTRA POINT', punt: 'PUNT', kickoff: 'KICKOFF' }[kind];
  drawText(ctx, title, VIEW_W / 2, Y - 10, 1, '#ffd000', 'center');
  // aim bar: green = on target (between the uprights / inside the sidelines)
  drawText(ctx, 'AIM', X, Y, 1, '#ffffff', 'left');
  const ax = X + 18, aw = W - 18;
  ctx.fillStyle = '#3a1d2a'; ctx.fillRect(ax, Y, aw, 6);
  let g0, g1;
  if (place) { const z = clamp(3.05 / fgAimSpread(dist), 0, 1); g0 = -z; g1 = z; }
  else { const sp = kind === 'kickoff' ? 30 : 24, c0 = kind === 'kickoff' ? MID_Y : by; g0 = clamp((0.5 - c0) / sp, -1, 0); g1 = clamp((FIELD_W - 0.5 - c0) / sp, 0, 1); }
  ctx.fillStyle = '#2f8f3f'; ctx.fillRect(Math.round(ax + (g0 + 1) / 2 * aw), Y, Math.max(2, Math.round((g1 - g0) / 2 * aw)), 6);
  ctx.fillStyle = '#7dff7d'; ctx.fillRect(Math.round(ax + aw / 2) - 1, Y, 2, 6);
  const am = Math.round(ax + (aim + 1) / 2 * (aw - 1));
  ctx.fillStyle = '#ffffff'; ctx.fillRect(am - 1, Y - 2, 3, 10); ctx.fillStyle = '#120e1e'; ctx.fillRect(am, Y - 1, 1, 8);
  // power bar: for a field goal the tick marks the power needed to reach the posts
  const PY = Y + 13;
  drawText(ctx, 'PWR', X, PY, 1, km.stage === 1 ? '#ffffff' : '#8f88c0', 'left');
  ctx.fillStyle = '#1b1733'; ctx.fillRect(ax, PY, aw, 6);
  const pw = km.stage === 1 ? km.pow : 0;
  const grad = ctx.createLinearGradient(ax, 0, ax + aw, 0); grad.addColorStop(0, '#ffd000'); grad.addColorStop(0.75, '#ff8a00'); grad.addColorStop(1, '#ff3040');
  ctx.fillStyle = grad; ctx.fillRect(ax, PY, Math.round(aw * pw), 6);
  if (place) {
    const need = (dist / mx - 0.55) / 0.5;
    if (need <= 1) { const nx = Math.round(ax + clamp(need, 0, 1) * aw); ctx.fillStyle = '#ffffff'; ctx.fillRect(nx, PY - 2, 1, 10); }
    else drawText(ctx, 'OUT OF RANGE', ax + aw / 2, PY + 1, 1, '#ff6060', 'center');
  }
  const hint = (km.stage === 0 ? 'SPACE / TAP TO SET AIM' : 'SPACE / TAP TO SET POWER') + (kind === 'kickoff' ? ' · O: ONSIDE' : '');
  if (Math.floor(M.time * 3) % 3) drawText(ctx, hint, VIEW_W / 2, PY + 11, 1, '#7dd8ff', 'center');
}
function dashed(ctx, a, b) {
  const x0 = sx(a.x, M.camX), y0 = sy(a.y), x1 = sx(b.x, M.camX), y1 = sy(b.y);
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 2));
  for (let i = 0; i <= n; i++) if (i % 3 !== 2) ctx.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
}

// ---------------- loop ----------------
let _acc = 0, _last = 0, _gen = 0;
function loopStart() {
  M._loop = true;
  const myGen = ++_gen;
  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d');
  function frame(ts) {
    if (!M || !M._loop || myGen !== _gen) return;
    const now = ts / 1000;
    let dt = _last ? Math.min(0.1, now - _last) : DT;
    _last = now;
    // game speed setting, and slow motion on big plays (the slow-mo timer runs in real time)
    const slow = M.slowT > 0 && !M.paused;
    if (slow) M.slowT -= dt;
    _acc += dt * (GSET.speed || 1) * (slow ? 0.35 : 1);
    let n = 0;
    while (_acc >= DT && n < 6) { update(DT); _acc -= DT; n++; }
    M._rdt = dt;
    renderMatch(ctx);
    GameUI.hud();
    requestAnimationFrame(frame);
  }
  _last = 0;
  requestAnimationFrame(frame);
}
function stopMatch() { if (M) M._loop = false; SFX.crowdStop(); }

// ---------------- input ----------------
window.addEventListener('keydown', e => {
  if (!M || !M._loop) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  if (e.key === 'Escape') { if (M.phase !== 'final') { M.paused = !M.paused; GameUI.pause(M.paused); } return; }
  if (e.key === 'm' || e.key === 'M') { SFX.setOn(!SFX.on); return; }
  if ((e.key === 'c' || e.key === 'C') && !e.repeat) { cycleAngle(); return; }
  if (e.repeat && (e.key === ' ' || e.key === 'Shift')) return;
  if ((e.key === 'o' || e.key === 'O') && M.phase === 'kickaim' && M.km && M.km.kind === 'kickoff') { onsideKick(); return; }
  if (!e.repeat && presnapKey(e.key)) { e.preventDefault(); return; }
  // throws: remember when the number went down; the release decides bullet (tap) or lob (hold)
  if (/^[1-5]$/.test(e.key)) { if (!e.repeat) THROWK[e.key] = performance.now(); return; }
  KEYS[e.key] = true;
});
const THROWK = {};
window.addEventListener('keyup', e => {
  if (/^[1-5]$/.test(e.key) && THROWK[e.key] && M) {
    const held = performance.now() - THROWK[e.key]; THROWK[e.key] = 0;
    if (M.phase === 'live') (M.throwQ || (M.throwQ = [])).push({ n: +e.key, lob: held > 200 });
    return;
  }
  if (e.key !== ' ' && e.key !== 'Shift' && !/^[xX]$/.test(e.key)) KEYS[e.key] = false; if (e.key === ' ') setTimeout(() => KEYS[' '] = false, 30);
});
window.addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; });
function canvasPoint(ev) {
  const cv = document.getElementById('cv');
  const r = cv.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * VIEW_W / r.width, y: (ev.clientY - r.top) * VIEW_H / r.height };
}
function bindCanvasInput() {
  const cv = document.getElementById('cv');
  cv.addEventListener('pointerdown', ev => {
    SFX.init();
    if (!M) return;
    const p = canvasPoint(ev);
    PTR.down = true; PTR.x = p.x; PTR.y = p.y;
    if (M.phase === 'presnap' && offC().isUser) { snapBall(); PTR.down = false; return; }
    p.t = performance.now();
    PTR.clickQueue.push(p);
    cv.setPointerCapture(ev.pointerId);
  });
  cv.addEventListener('pointermove', ev => { const p = canvasPoint(ev); PTR.x = p.x; PTR.y = p.y; });
  cv.addEventListener('pointerup', () => { PTR.down = false; const q = PTR.clickQueue; if (q.length && !q[q.length - 1].up) q[q.length - 1].up = performance.now(); });
  cv.addEventListener('pointercancel', () => { PTR.down = false; });
}
