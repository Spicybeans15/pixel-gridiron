// =====================================================================
// extras60: Phase A1, on-field variety and real rulebooks
// - ranked / party game flags and a seeded random for the Daily Challenge (used by later phases)
// - SELL-OUT CALL: on defense, commit before the snap (6 RUN LEFT, 7 RUN RIGHT, 8 SHORT, 9 DEEP)
// - college overtime ladder, pro overtime where both teams get the ball
// - more penalties, more trick plays, an optional modern kickoff
// - STAR POWERS (optional), player ON FIRE, targeting (college), WEAR, injury decision card,
//   game-day CONDITION in Quick Play, Exhibition and arcade
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// ranked and party games
// ---------------------------------------------------------------------
function x60IsRanked() { const o = M && M.opts; return !!(o && (o.daily || o.arcadeRanked || o.ladder || o.ranked)); }
function x60IsParty() { const o = M && M.opts; return !!(o && o.party); }
let _x60R = null;
function x60Rand() { return M && M.opts && M.opts.daily && _x60R ? _x60R() : rnd(); }
if (typeof GSET !== 'undefined') {
  if (GSET.x60kickoff == null) GSET.x60kickoff = 'modern';
  if (GSET.x60stars == null) GSET.x60stars = false;
}
SETTING_ROWS.push(
  ['x60kickoff', 'KICKOFF RULES', [['classic', 'CLASSIC'], ['modern', 'MODERN']], 'Modern: pro games use the NFL dynamic kickoff - coverage lines up at the receivers\' 40 and nobody moves until the catch. College Mode always kicks off the classic way.'],
  ['x60stars', 'STAR POWERS', [[false, 'OFF'], [true, 'ON']], 'Each team\'s top 2 players get a power that switches on after 2 big plays (never in Daily Challenge or ranked arcade games).'],
);
const _x60Start = startMatch;
startMatch = function (opts) {
  try {
    if (opts) {
      if (opts.scenario || opts.cup || opts.tourney || opts.x16cup) opts.arcadeRanked = true;
      _x60R = opts.daily && typeof xSeedRng === 'function' ? xSeedRng('pg-x60-' + (opts.daily.key || '')) : null;
    }
  } catch (e) { console.warn(e); }
  const r = _x60Start.apply(this, arguments);
  try { x60GameInit(); } catch (e) { console.warn('x60 init', e); }
  return r;
};
function x60GameInit() {
  M.x60big = {}; M.x60fire = {}; M.x60wear = {}; M.x60sp = {}; M.x60cond = {}; M.x60ot = null; M.x60pro = null; M.x60sell = null;
  const o = M.opts || {};
  // STAR POWERS: off in ranked games
  if (GSET.x60stars && !x60IsRanked()) {
    for (const s of ['home', 'away']) {
      const all = [];
      for (const pos in M.T[s].Lfull) for (const p of M.T[s].Lfull[pos]) if (p && !p._filler && X60_POWERS[pos]) all.push(p);
      all.sort((a, b) => b.ovr - a.ovr).slice(0, 2).forEach(p => { M.x60sp[p.id] = { pw: X60_POWERS[p.pos], on: false, big: 0, left: 0 }; });
    }
  }
  // game-day CONDITION: Quick Play, Exhibition and arcade (not ranked, not College/Career/Franchise)
  if (o.exhibition && !o.x30 && !o.franchise && !x60IsRanked() && !o.practice) {
    const lines = [];
    for (const s of ['home', 'away']) {
      const all = []; for (const pos in M.T[s].Lfull) for (const p of M.T[s].Lfull[pos].slice(0, 2)) if (p && !p._filler) all.push(p);
      for (let i = 0; i < 3 && all.length; i++) {
        const p = all.splice(Math.floor(x60Rand() * all.length), 1)[0];
        const v = [-4, -2, 2, 4][Math.floor(x60Rand() * 4)];
        M.x60cond[p.id] = v;
        if (M.T[s].isUser) lines.push(`${p.pos} ${(p.ln || '').toUpperCase()} ${v > 0 ? (v >= 4 ? 'PEAK' : 'GOOD') : (v <= -4 ? 'POOR' : 'OFF DAY')}`);
      }
    }
    if (lines.length) queueBanner('GAME-DAY CONDITION', lines.slice(0, 2).join(' · '), 1.6, '#9fd8ff');
  }
}

// ---------------------------------------------------------------------
// ratings: star powers, ON FIRE, condition, sell-out reads
// ---------------------------------------------------------------------
const X60_POWERS = {
  WR: { n: 'DEEP THREAT', k: { cth: 10, spd: 3 } }, TE: { n: 'DEEP THREAT', k: { cth: 10, spd: 3 } },
  QB: { n: 'GUNSLINGER', k: { tha: 8, awr: 5 } }, RB: { n: 'WRECKING BALL', k: { str: 8, agi: 5 } },
  OL: { n: 'BRICK WALL', k: { blk: 12 } }, DL: { n: 'HEAT SEEKER', k: { prs: 10, tck: 6 } }, LB: { n: 'HEAT SEEKER', k: { prs: 10, tck: 6 } },
  CB: { n: 'LOCKDOWN', k: { cov: 10, spd: 2 } }, S: { n: 'LOCKDOWN', k: { cov: 10, spd: 2 } },
};
const _x60A = A;
A = function (e, k) {
  let v = _x60A.apply(this, arguments);
  try {
    if (!M || !e || !e.p) return v;
    const id = e.p.id;
    if (M.x60fire && M.x60fire[id]) v += 3;
    if (M.x60cond && M.x60cond[id]) v += M.x60cond[id];
    const sp = M.x60sp && M.x60sp[id]; if (sp && sp.on && sp.pw.k[k]) v += sp.pw.k[k];
    const P = M.play;
    if (P && P.x60sellHit && e.side === 'def' && (k === 'cov' || k === 'tck' || k === 'prs')) v += 6;
  } catch (er) { }
  return v;
};
const _x60Spd = maxSpd;
maxSpd = function (e) {
  let s = _x60Spd.apply(this, arguments);
  try {
    const P = M.play;
    if (P && !P.kick && e.side === 'def') {
      if (P.x60sellHit) s *= 1.12;
      else if (P.x60sellMiss && P.t < 1.2) s *= 0.85;
    }
  } catch (er) { }
  return s;
};
// a personal big play: star powers switch on after 2, ON FIRE after 3
function x60BigPlay(p) {
  if (!p || !M.x60big) return;
  const n = M.x60big[p.id] = (M.x60big[p.id] || 0) + 1;
  const sp = M.x60sp && M.x60sp[p.id];
  if (sp && !sp.on && ++sp.big >= 2) { sp.on = true; sp.left = 6; sp.big = 0; queueBanner(sp.pw.n, `${p.pos} ${(p.ln || '').toUpperCase()} IS ROLLING`, 1.3, '#62d0ff'); }
  if (n >= 3 && !M.x60fire[p.id]) { M.x60fire[p.id] = true; try { floatText(M.los, MID_Y - 4, (p.ln || '').toUpperCase() + ' IS ON FIRE!', '#ff9040'); } catch (e) { } }
}
function x60Cool(p) {
  if (!p || !M.x60big) return;
  M.x60big[p.id] = 0;
  if (M.x60fire[p.id]) { delete M.x60fire[p.id]; try { floatText(M.los, MID_Y - 4, 'FIRE PUT OUT', '#9a9ab0'); } catch (e) { } }
  const sp = M.x60sp && M.x60sp[p.id]; if (sp && sp.on) { sp.on = false; sp.big = 0; }
}
const _x60Tackle = tackle;
tackle = function (d, c, sack) {
  try {
    if (sack && d && d.p) x60BigPlay(d.p);
    // WEAR: every hit adds up
    if (M.x60wear) for (const e of [d, c]) if (e && e.p && !e.p._filler) M.x60wear[e.p.id] = Math.min(40, (M.x60wear[e.p.id] || 0) + (e === c ? 3 : 2));
    // targeting: a full-speed hit on a receiver who just caught it (college games)
    const P = M.play;
    if (P && M.opts && M.opts.x30 && P.completion && c && c === P.carrier && P.catchT != null && P.t - P.catchT < 0.45 && d && Math.hypot(d.vx || 0, d.vy || 0) > 6.5) P.x60hard = d;
  } catch (e) { console.warn(e); }
  return _x60Tackle.apply(this, arguments);
};
const _x60Finish = finishPlayCore;
finishPlayCore = function () {
  try {
    const P = M.play, r = P && P.result;
    if (P && r && !P.kick && !M.twoPt) {
      const c = P.carrier && P.carrier.p, g = r.spot != null ? r.spot - M.los : 0;
      if (c && P.carrier.side === 'off') {
        if ((P.completion && g >= 20) || (!P.completion && P.isRun && g >= 15) || r.kind === 'td') x60BigPlay(c);
        else if (g <= 2 && r.kind !== 'td') x60Cool(c);
      }
      if (P.turnover && c) x60Cool(c);
      for (const id in M.x60sp) { const sp = M.x60sp[id]; if (sp.on && --sp.left <= 0) sp.on = false; }
    }
  } catch (e) { console.warn(e); }
  return _x60Finish.apply(this, arguments);
};
const _x60Fat = applyFatigue;
applyFatigue = function () {
  const r = _x60Fat.apply(this, arguments);
  try { for (const id in M.x60wear) if (M.energy[id] != null) M.energy[id] = Math.min(M.energy[id], 100 - M.x60wear[id]); } catch (e) { }
  return r;
};
const _x60TO = callTimeout;
callTimeout = function () {
  const side = M.poss;
  const r = _x60TO.apply(this, arguments);
  try { for (const id in M.x60wear) M.x60wear[id] *= 0.6; } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// SELL-OUT CALL
// ---------------------------------------------------------------------
const X60_SELL = { '6': 'runL', '7': 'runR', '8': 'short', '9': 'deep' };
const X60_SELL_N = { runL: 'RUN LEFT', runR: 'RUN RIGHT', short: 'SHORT', deep: 'DEEP' };
window.addEventListener('keydown', ev => {
  try {
    if (!M || M.phase !== 'presnap' || !defC().isUser || offC().isUser) return;
    if (M.opts && M.opts.two) return;
    const k = X60_SELL[ev.key]; if (!k) return;
    M.x60sell = M.x60sell === k ? null : k;
    ev.preventDefault();
  } catch (e) { }
}, true);
function x60ReadPlay(P) {
  if (P.isRun) {
    const rn = P.runner || P.carrier; if (!rn) return null;
    return rn.y > (P.x60y0 != null ? P.x60y0 : MID_Y) ? 'runR' : 'runL';
  }
  const deep = ['go', 'post', 'fade', 'seam', 'corner', 'deep'];
  const n = ((P.op && P.op.r) || []).filter(r => deep.includes(r)).length;
  return n >= 2 || (P.op && P.op.drop === 'pa') ? 'deep' : 'short';
}
const _x60Up = updatePlay;
updatePlay = function (dt) {
  try {
    const P = M.play;
    if (P && !P.kick && M.phase === 'live') {
      if (P.x60y0 == null) P.x60y0 = M.ballY;
      if (M.x60sell && !P.x60sell) { P.x60sell = M.x60sell; M.x60sell = null; }
      if (P.x60sell && !P.x60sellDone && P.t >= 0.5) {
        P.x60sellDone = true;
        const read = x60ReadPlay(P);
        if (read === P.x60sell) { P.x60sellHit = true; floatText(M.los, MID_Y - 3, 'READ IT!', '#7dff7d'); }
        else { P.x60sellMiss = true; floatText(M.los, MID_Y - 3, 'WRONG GUESS', '#ff6060'); }
      }
      // modern kickoff: nobody moves until the catch
    }
    if (P && P.x60freeze) {
      const B = M.ball;
      if (B && (B.holder === P.returner || B.state === 'ground' || P.over || P.t > 4.5)) P.x60freeze = null;
    }
  } catch (e) { console.warn('x60 up', e); }
  const frz = M.play && M.play.x60freeze;
  const keep = frz ? M.ents.filter(e => e.role === 'kcov' || e.role === 'kblk').map(e => [e, e.x, e.y]) : null;
  const r = _x60Up.apply(this, arguments);
  if (keep) for (const [e, x, y] of keep) { e.x = x; e.y = y; e.vx = 0; e.vy = 0; }
  return r;
};
const _x60Hint = x9Hint;
x9Hint = function (h) {
  h = _x60Hint.apply(this, arguments);
  try {
    if (M && M.phase === 'presnap' && defC().isUser && !offC().isUser && !(M.opts && M.opts.two)) {
      const s = M.x60sell ? `SELL-OUT: ${X60_SELL_N[M.x60sell]} (PRESS AGAIN TO CANCEL)` : 'SELL OUT? 6 RUN LEFT · 7 RUN RIGHT · 8 SHORT · 9 DEEP';
      return h ? h + ' · ' + s : s;
    }
  } catch (e) { }
  return h;
};
const _x60Cam = camPost;
camPost = function (ctx) {
  try { x60Draw(ctx); } catch (e) { console.warn('x60 draw', e); }
  return _x60Cam.apply(this, arguments);
};
function x60Draw(ctx) {
  if (!M || !M.ents) return;
  const P = M.play;
  const sell = M.phase === 'presnap' ? M.x60sell : P && !P.over ? P.x60sell : null;
  if (sell) {
    const X = sx(M.los + 2, M.camX), Y = sy(2.5);
    ctx.fillStyle = '#120e1e'; ctx.fillRect(X - 40, Y - 1, 81, 7);
    drawText(ctx, 'SELL-OUT: ' + X60_SELL_N[sell], X + 1, Y, 1, '#ff6060', 'center');
  }
  // flame trails for players on fire, outlines for star powers
  for (const e of M.ents) {
    if (!e.p) continue;
    const fire = M.x60fire && M.x60fire[e.p.id], sp = M.x60sp && M.x60sp[e.p.id];
    if (!fire && !(sp && sp.on)) continue;
    const X = Math.round(sx(e.x, M.camX)), Y = Math.round(sy(e.y));
    if (fire) { const t = (M.time || 0) * 12; for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#ffd000' : '#ff6020'; ctx.fillRect(X - 4 - i * 2 - (e.face < 0 ? -10 : 0), Y - 6 - ((t + i) % 3), 2, 2); } }
    if (sp && sp.on) { ctx.strokeStyle = '#62d0ff'; ctx.lineWidth = 1; ctx.strokeRect(X - 5.5, Y - 14.5, 11, 15); }
  }
}

// ---------------------------------------------------------------------
// penalties: more kinds of flags
// ---------------------------------------------------------------------
let _x60Force = null;
function x60ForcePenalty(kind) { _x60Force = kind; }
const X60_PEN = {
  rtp: { on: 'd', txt: 'ROUGHING THE PASSER', yds: 15, auto: true, pos: ['DL', 'LB'] },
  fm: { on: 'd', txt: 'FACEMASK', yds: 15, auto: true, pos: ['DL', 'LB', 'CB', 'S'] },
  ig: { on: 'o', txt: 'INTENTIONAL GROUNDING', yds: 10, lod: true, pos: ['QB'] },
  tmm: { on: 'd', txt: 'TOO MANY MEN', yds: 5, pos: null },
  enc: { on: 'd', txt: 'ENCROACHMENT', yds: 5, pos: ['DL'] },
};
function x60MakePen(k, P) {
  const D = X60_PEN[k], o = M.poss, d = other(o), side = D.on === 'o' ? o : d;
  const ents = M.ents.filter(e => e.team === M.T[side] && e.p && !e.p._filler && (!D.pos || D.pos.includes(e.pos)));
  return { k: 'x60' + k, on: side, txt: D.txt, who: ents.length ? pick(ents) : null, yds: D.yds };
}
const _x60Pen = rollPenalty;
rollPenalty = function (P, r) {
  if (_x60Force) { const k = _x60Force; _x60Force = null; if (X60_PEN[k]) return x60MakePen(k, P); }
  const base = _x60Pen.apply(this, arguments);
  if (base) return base;
  try {
    if (['deftd', 'safety', 'fumble'].includes(r.kind) || P.turnover || P.kick) return null;
    const pm = GSET.pen != null ? GSET.pen : 1;
    // targeting (college): reviewed, then it stands or is overturned
    if (P.x60hard && M.opts && M.opts.x30 && rnd() < 0.35) {
      const d = P.x60hard, stands = rnd() < 0.7;
      queueBanner('TARGETING', 'REVIEWING...', 1.2, '#ffe000');
      if (!stands) { queueBanner('TARGETING', 'OVERTURNED', 1.1, '#9a9ab0'); return null; }
      M.inj[d.p.id] = { type: 'Ejected', tier: 0, wk: 0, x60ej: true };
      floatText(d.x, d.y - 1.5, 'EJECTED', '#ff6060');
      pbpLog(`TARGETING: ${d.team.team.abbr} ${d.pos} ${pname(d.p)} is ejected`, 'pen');
      if (d.p.x31career || d.p.x31me) d.p.x60ejHalf = { s: M.qtr <= 2 ? 3 : 5 };
      return { k: 'x60tgt', on: d.team.side, txt: 'TARGETING', who: d, yds: 15 };
    }
    if (!P.isRun && P.throwAway && rnd() < 0.18 * pm) return x60MakePen('ig', P);
    if (!P.isRun && r.kind === 'inc' && rnd() < 0.006 * pm) return x60MakePen('rtp', P);
    if (r.kind !== 'inc' && rnd() < 0.005 * pm) return x60MakePen('fm', P);
    if (rnd() < 0.003 * pm) return x60MakePen('tmm', P);
  } catch (e) { console.warn(e); }
  return null;
};
const _x60PAS = penAcceptState;
penAcceptState = function (pen) {
  try {
    if (pen && /^x60/.test(pen.k)) {
      const los = M.los, k = pen.k.slice(3), D = X60_PEN[k] || { yds: 15, auto: true };
      if (k === 'ig') { const y = Math.min(10, Math.floor(los / 2)); return { los: los - y, down: Math.min(4, M.down + 1), togo: M.togo + y, y: -y }; }
      const nl = Math.min(99, los + Math.min(pen.yds, Math.floor((100 - los) / 2)));
      if (D.auto || k === 'tgt' || nl - los >= M.togo) return { los: nl, down: 1, togo: Math.min(10, 100 - nl), y: nl - los };
      return { los: nl, down: M.down, togo: M.togo - (nl - los), y: nl - los };
    }
  } catch (e) { console.warn(e); }
  return _x60PAS.apply(this, arguments);
};

// ---------------------------------------------------------------------
// trick plays (the college one only shows in College and Career games)
// ---------------------------------------------------------------------
TRICKS.push(
  { n: 'TE THROWBACK', f: 'singleback', t: 'pass', drop: 'boot', r: ['flat', 'corner', 'flat', 'go', 'pp'], surprise: 0.55, trick: true, tip: 'Roll out one way, throw back to the tight end' },
  { n: 'DOUBLE PASS', f: 'gunSpread', t: 'pass', drop: 'q', r: ['go', 'post', 'go', 'flat', 'pp'], surprise: 0.6, trick: true, tip: 'A backward pass to a receiver, who throws deep' },
  { n: 'STATUE OF LIBERTY', f: 'singleback', t: 'run', c: 1, delay: 0.55, path: [[-4, 0.6], [-3.4, -3.2], [0, -6], [16, -8]], r: ['blk', 'blk', 'blk', 'blk'], surprise: 0.75, trick: true, tip: 'QB fakes the throw, the back takes it from his hand' },
  { n: 'SWINGING GATE', f: 'gunDoubles', t: 'pass', drop: 'q', r: ['flat', 'flat', 'seam', 'flat', 'pp'], surprise: 0.5, trick: true, tip: 'Line shifts wide, quick throw to the overload side' },
  { n: 'FUMBLEROOSKI', f: 'pistol', t: 'run', c: 'QB', delay: 0.9, path: [[-1, 0], [1, 0.4], [16, 1]], r: ['go', 'go', 'blk', 'go', 'blk'], surprise: 0.9, trick: true, x60college: true, tip: 'College only: the ball is left on the turf for a lineman' },
);
const _x60ShowPC = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  const r = _x60ShowPC.apply(this, arguments);
  try {
    if (!(M.opts && M.opts.x30)) document.querySelectorAll('[data-act="xTrick"]').forEach(b => { const t = TRICKS[+b.dataset.i]; if (t && t.x60college) b.remove(); });
    if (M.x60q) x60QCard();
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// modern kickoff (setting): coverage lines up at the receivers' 40, nobody moves until the catch
// ---------------------------------------------------------------------
const _x60Ret = setupReturnPlay;
setupReturnPlay = function (kind) {
  const r = _x60Ret.apply(this, arguments);
  try {
    if (kind === 'kickoff' && GSET.x60kickoff === 'modern' && !M.onside && !(M.opts && M.opts.x30)) {
      const P = M.play, los = M.los;
      for (const e of M.ents) {
        if (e.role === 'kcov') { e.x = los + 25; e.homeX = e.x; }
        else if (e.role === 'kblk') { e.x = los + 30 + (e.x > los + 20 ? 3 : 0); e.homeX = e.x; }
      }
      P.x60freeze = true;
    }
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// injury decision card: a starter goes down, you choose
// ---------------------------------------------------------------------
const _x60Inj = maybeInjure;
maybeInjure = function (e) {
  const had = e && e.p && M.inj[e.p.id];
  const r = _x60Inj.apply(this, arguments);
  try {
    const inj = e && e.p && !had && M.inj[e.p.id];
    if (inj && e.team.isUser && inj.tier <= 2 && !M.x60q && !(M.opts && M.opts.lockPid)) M.x60q = { p: e.p, inj };
    if (inj && e.p.x60risk) inj.tier = Math.max(inj.tier || 1, 3);
  } catch (er) { }
  return r;
};
function x60QCard() {
  const Q = M.x60q; if (!Q || xOn('#modal')) return;
  M.x60q = null;
  modal(`<h2>QUESTIONABLE: ${esc(Q.p.pos)} ${esc(pname(Q.p))}</h2><p>He's hurt (${esc(Q.inj.type || 'injury')}) but says he can go. Put him back in, or sit him for the game?</p>
    <p class="small muted">Back in: he plays now, but another hit could make it much worse.</p>
    <div class="center"><button class="btn" data-act="x60Q" data-v="sit">SIT HIM</button><button class="btn" data-act="x60Q" data-v="play" data-id="${Q.p.id}">PUT HIM BACK IN</button></div>`);
  window._x60QP = Q.p;
}
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-act="x60Q"]'); if (!b) return;
  try {
    const p = window._x60QP;
    if (b.dataset.v === 'play' && p) { delete M.inj[p.id]; p.x60risk = true; M.injList = M.injList.filter(x => x.p !== p); toast(`${pname(p)} is back in`); }
  } catch (e) { }
  closeModal();
});

// ---------------------------------------------------------------------
// overtime: college ladder (College and Career), pro rules (Franchise)
// ---------------------------------------------------------------------
function x60OtGive(side) {
  const ot = M.x60ot;
  M.bannerQ = []; M.banner = null; // the last possession's banners have played; start clean
  M.clock = 900; M.qtr = 4 + ot.n;
  M.poss = side; M.los = 75; M.down = 1; M.togo = 10; M.ballY = MID_Y;
  M.ents = []; M.ball = null; M.play = null; M.phase = 'post';
  if (ot.n >= 3) { queueBanner('2PT SHOOTOUT', `${M.T[side].team.abbr} · ROUND ${ot.n - 2}`, 1.3, '#ffd000'); queueBanner(null, null, 0, null, () => startTwoPt(side)); return; }
  queueBanner(`OVERTIME ${ot.n}`, `${M.T[side].team.abbr} BALL AT THE 25`, 1.4, '#ffd000');
  queueBanner(null, null, 0, null, () => toPlaycall());
}
function x60OtPossEnd() {
  const ot = M.x60ot;
  ot.poss++;
  if (ot.poss >= 2) {
    if (M.score.home !== M.score.away) { endGame(); return; }
    ot.n++; ot.poss = 0; ot.first = other(ot.first);
    return x60OtGive(ot.first);
  }
  x60OtGive(other(ot.first));
}
const _x60CQ = checkQuarter;
checkQuarter = function () {
  try {
    if (M.x60ot) return false;
    const o = M.opts || {};
    if (M.clock <= 0 && M.qtr === 4 && M.score.home === M.score.away && o.x30) {
      M.x60ot = { n: 1, poss: 0, first: rnd() < 0.5 ? 'home' : 'away' };
      M.T.home.to = 1; M.T.away.to = 1;
      queueBanner('OVERTIME', 'EACH TEAM GETS THE BALL AT THE 25', 2, '#ffd000');
      x60OtGive(M.x60ot.first);
      return true;
    }
    // pro: both teams get the ball (franchise regular season and playoffs)
    if (M.clock <= 0 && M.qtr === 4 && M.score.home === M.score.away && o.franchise && !o.x30 && (!M.league || M.league.x60ot !== 'untilwin') && !(window.LEAGUE && LEAGUE.x60ot === 'untilwin')) {
      M.x60pro = { had: {} };
    }
    if (M.clock <= 0 && M.qtr >= 5 && M.x60pro && o.franchise) {
      M.x60pro.done = true;
    }
  } catch (e) { console.warn(e); }
  return _x60CQ.apply(this, arguments);
};
const _x60Kick = kickoffTo;
kickoffTo = function (side) {
  if (M.x60ot) { x60OtPossEnd(); return; }
  return _x60Kick.apply(this, arguments);
};
const _x60After = afterScore;
afterScore = function (recv) {
  try {
    if (M.x60ot) { x60OtPossEnd(); return; }
    if (M.x60pro && M.qtr >= 5 && M.score.home !== M.score.away) {
      const had = M.x60pro.had;
      if (!(had.home && had.away)) return kickoffTo(recv); // the other team still gets its possession
    }
  } catch (e) { console.warn(e); }
  return _x60After.apply(this, arguments);
};
const _x60Pat = patThenKick;
patThenKick = function (scorer) {
  try {
    if (M.x60ot) {
      if (M.x60ot.n >= 2) { M.poss = scorer; return startTwoPt(scorer); }
      const q = M.qtr; M.qtr = 4; try { return _x60Pat.apply(this, arguments); } finally { M.qtr = q; }
    }
    if (M.x60pro && M.qtr >= 5 && !(M.x60pro.had.home && M.x60pro.had.away)) { const q = M.qtr; M.qtr = 4; try { return _x60Pat.apply(this, arguments); } finally { M.qtr = q; } }
  } catch (e) { console.warn(e); }
  return _x60Pat.apply(this, arguments);
};
const _x60CP = changePoss;
changePoss = function () {
  const r = _x60CP.apply(this, arguments);
  try { if (M.x60ot) M.x60ot.endNext = true; } catch (e) { }
  return r;
};
const _x60TPC = toPlaycall;
toPlaycall = function () {
  try {
    if (M.x60ot && M.x60ot.endNext) { M.x60ot.endNext = false; return x60OtPossEnd(); }
    if (M.x60pro && M.qtr >= 5 && M.phase !== 'final') {
      const had = M.x60pro.had;
      // both teams have had the ball and someone is ahead: it's over
      if (had.home && had.away && M.score.home !== M.score.away) return endGame();
      had[M.poss] = true;
    }
  } catch (e) { console.warn(e); }
  return _x60TPC.apply(this, arguments);
};
const _x60C4 = cpuFourthDown;
cpuFourthDown = function () {
  const d = _x60C4.apply(this, arguments);
  try { if (M.x60ot && d === 'punt') return 'go'; } catch (e) { }
  return d;
};
// quarter breaks and halftime let the wear heal
const _x60Rest = restAll;
restAll = function (amt) {
  const r = _x60Rest.apply(this, arguments);
  try { for (const id in M.x60wear) M.x60wear[id] = amt >= 40 ? 0 : M.x60wear[id] * 0.5; } catch (e) { }
  return r;
};
