// =====================================================================
// extras50: game day you can feel (phase 8) — College and Career games
// - HOT and COLD players before kickoff (rivalry, senior day, the road, weather, composure),
//   with a flame or a snowflake over their heads; a big play warms a cold team back up
// - SETTLE DOWN: talk a cold player back to normal, 3 times a game
// - the CROWD METER on the road: false starts, and a call you can't hear (play art hidden)
// - QUICK ADJUSTMENTS on the play-call screen: 4 presets each side, 6 per half, for one snap
// - a FORECAST on the game card from region and calendar (the weather still changes in-game)
// - broadcast touches: drive-starter matchup cards, crowd themes (WHITE OUT, BLACK OUT, COLOR RUSH)
//   and a turnover prop on the sideline
// - CALL PLAYS ONLY: coach mode for one college game, straight from the game card
// =====================================================================
'use strict';

function x50On() { return !!(M && M.opts && M.opts.x30 && M.T && !M.watch); }
function x50Ctx() {
  const W = X30UI.W; if (!W || !W.schools) return null;
  const g = x30UserGame(W); if (!g) return null;
  const opp = W.schools[g.h === W.user ? g.a : g.h];
  return { W, g, rival: x30Rival(W, W.user).id === opp.id, ranked: x30RankOf(W, opp) > 0 || x30RankOf(W, x30User(W)) > 0, post: W.phase !== 'regular', senior: W.phase === 'regular' && W.week === 12 };
}

// ---------------------------------------------------------------------
// forecast
// ---------------------------------------------------------------------
const X50_COLD = ['NE', 'MW', 'PL', 'MTN'], X50_WET = ['SE', 'GULF', 'PAC', 'MA'];
function x50Forecast(W, g) {
  if (g.x50wx) return g.x50wx;
  const H = W.schools[g.h], reg = H.reg, late = W.phase !== 'regular' || W.week >= 9, r = rnd();
  let k = 'clear';
  if (X50_COLD.includes(reg) && late && r < 0.25) k = 'snow';
  else if (r < (X50_WET.includes(reg) ? 0.28 : 0.12)) k = 'rain';
  else if (r < (X50_WET.includes(reg) ? 0.38 : 0.24)) k = 'wind';
  g.x50wx = { k, wind: k === 'wind' ? rint(14, 26) : k === 'clear' ? rint(0, 9) : rint(4, 14), dir: rnd() < 0.5 ? 1 : -1 };
  return g.x50wx;
}
function x50WxTxt(w) { return `${w.k === 'clear' ? 'CLEAR' : WX[w.k].n}, WIND ${w.wind} MPH`; }

// ---------------------------------------------------------------------
// before kickoff: weather, hot and cold, the crowd, a theme, coach mode
// ---------------------------------------------------------------------
function x50PickHC(side, ctx) {
  const T = M.T[side], home = side === 'home', bad = M.wx && (M.wx.k !== 'clear' || M.wx.wind >= 14);
  const n = { QB: 1, RB: 1, WR: 2, TE: 1, DL: 2, LB: 2, CB: 2, S: 1 }, pool = [];
  for (const pos in n) for (const p of (T.L[pos] || []).slice(0, n[pos])) if (p) pool.push(p);
  const why = {};
  const hot = pool.map(p => {
    const awr = (p.a && p.a.awr) || 60; let s = (awr - 62) / 10 + rnd() * 1.5, w = 'COMPOSURE';
    if (ctx && ctx.rival) { s += 0.8; w = 'RIVALRY GAME'; }
    if (ctx && ctx.senior && home && (p.cls || 0) >= 3) { s += 1.6; w = 'SENIOR DAY'; }
    if (home) s += 0.3;
    return { p, s, w };
  }).sort((a, b) => b.s - a.s).filter(x => x.s > 1.4).slice(0, 2);
  const cold = pool.filter(p => !hot.some(h => h.p === p)).map(p => {
    const awr = (p.a && p.a.awr) || 60; let s = (60 - awr) / 10 + rnd() * 1.5, w = 'NERVES';
    if (!home) { s += 0.6; w = 'HOSTILE CROWD'; }
    if (ctx && (ctx.rival || ctx.ranked || ctx.post)) { s += 0.5; w = ctx.post ? 'BIG STAGE' : ctx.rival ? 'RIVALRY NERVES' : 'BIG STAGE'; }
    if (bad) { s += 0.6; w = 'BAD WEATHER'; }
    return { p, s, w };
  }).sort((a, b) => b.s - a.s).filter(x => x.s > 1.5).slice(0, 3 - hot.length);
  for (const x of hot) { M.x50hc[x.p.id] = 1; why[x.p.id] = x.w; }
  for (const x of cold) { M.x50hc[x.p.id] = -1; why[x.p.id] = x.w; }
  Object.assign(M.x50why, why);
}
const X50_THEMES = { white: ['WHITE OUT', '#f4f4f4', '#dcdcdc'], black: ['BLACK OUT', '#161616', '#2c2c2c'], rush: ['COLOR RUSH', null, null] };
const _x50Start = startMatch;
startMatch = function (opts) {
  let ctx = null;
  try {
    if (opts && opts.x30) {
      ctx = x50Ctx();
      if (ctx && !opts.weather) opts.weather = Object.assign({}, x50Forecast(ctx.W, ctx.g));
      if (window._x50coach) { window._x50coach = false; if (window._x50old === undefined) window._x50old = !!GSET.x22coach; GSET.x22coach = true; }
    }
  } catch (e) { console.warn(e); }
  const r = _x50Start.apply(this, arguments);
  try {
    if (opts && opts.x30 && M && M.T) {
      M.x50hc = {}; M.x50why = {}; M.x50talk = 3; M.x50snaps = 0; M.x50adjU = {};
      x50PickHC('home', ctx); x50PickHC('away', ctx);
      // the home crowd
      const H = M.T.home.team; M.x50crowd = clamp(20 + (H.prest || 3) * 7 + (ctx && ctx.rival ? 15 : 0) + (ctx && ctx.post ? 10 : 0), 0, 90); M.x50base = M.x50crowd;
      // a theme for the big home games
      if (ctx) {
        const night = (ctx.g.h * 7 + ctx.W.week) % 3 === 0;
        M.x50theme = ctx.rival ? 'rush' : ctx.ranked && night ? 'black' : ctx.ranked ? 'white' : null;
        if (M.x50theme) queueBanner(X50_THEMES[M.x50theme][0], `${H.city.toUpperCase()} IS READY`, 2.2, '#ffd000');
      }
      const hot = Object.keys(M.x50hc).filter(id => M.x50hc[id] > 0).length, cold = Object.keys(M.x50hc).length - hot;
      if (hot || cold) pbpLog(`PREGAME: ${hot} player${hot === 1 ? '' : 's'} running hot, ${cold} running cold`, 'q');
    }
  } catch (e) { console.warn(e); }
  return r;
};
function x50Restore() { if (window._x50old !== undefined) { GSET.x22coach = window._x50old; window._x50old = undefined; } }
const _x50End = endGame;
endGame = function () { try { x50Restore(); } catch (e) { } return _x50End.apply(this, arguments); };
const _x50Leave = x10Leave;
x10Leave = function () { try { x50Restore(); } catch (e) { } return _x50Leave.apply(this, arguments); };

// ---------------------------------------------------------------------
// ratings: hot and cold, quick adjustments
// ---------------------------------------------------------------------
const X50_ADJ = {
  def: { run: ['STOP RUN', 'Run fits tighten; pass coverage slips a little'], deep: ['NO DEEP BALLS', 'Coverage plays deep; run defense softens'], spy: ['SPY QB', 'Linebackers chase the quarterback'], heat: ['SEND HEAT', 'More pass rush, less coverage'] },
  off: { quick: ['QUICK GAME', 'Accurate short throws, cleaner pockets'], deep: ['GO DEEP', 'Faster routes and bigger arms, thinner protection'], run: ['RUN HEAVY', 'Bigger blocks on runs'], prot: ['PROTECT', 'Everybody blocks; routes get slower'] },
};
function x50AdjFx(k, e) {
  const P = M.play, pos = e.pos, run = P && P.isRun;
  const D = { DL: 1, LB: 1 }, B = { CB: 1, S: 1 }, OL = pos === 'OL' || pos === 'TE';
  switch (k) {
    case 'def.run': return run ? (D[pos] ? { tck: 5, str: 3 } : null) : (B[pos] ? { cov: -2 } : null);
    case 'def.deep': return B[pos] ? { cov: 5 } : D[pos] ? { tck: -2 } : null;
    case 'def.spy': return pos === 'LB' ? { spd: 4, tck: 3 } : pos === 'DL' ? { prs: -2 } : null;
    case 'def.heat': return D[pos] ? { prs: 6 } : B[pos] ? { cov: -3 } : null;
    case 'off.quick': return pos === 'QB' ? { tha: 5 } : OL ? { blk: 2 } : null;
    case 'off.deep': return pos === 'WR' || pos === 'TE' ? { spd: 3 } : pos === 'QB' ? { thp: 4 } : pos === 'OL' ? { blk: -2 } : null;
    case 'off.run': return run ? (pos === 'RB' ? { str: 4, agi: 3 } : OL ? { blk: 4 } : null) : (pos === 'QB' ? { tha: -3 } : null);
    case 'off.prot': return OL || pos === 'RB' ? { blk: 5 } : pos === 'WR' ? { spd: -2 } : null;
  }
  return null;
}
const _x50A = A;
A = function (e, k) {
  let v = _x50A(e, k);
  try {
    if (M && M.x50hc && e && e.p) { const h = M.x50hc[e.p.id]; if (h) v += h * 3; }
    const J = M && M.x50adj;
    if (J && e && e.team && e.team.isUser && M.x50snaps === J.n + 1 && M.phase === 'live') { const f = x50AdjFx(J.k, e); if (f && f[k]) v += f[k]; }
  } catch (err) { }
  return v;
};
// a big play warms that whole side back up, and moves the crowd
const _x50Hype = hype;
hype = function (side, amt) {
  _x50Hype.apply(this, arguments);
  try {
    if (!x50On()) return;
    if (amt >= 2 && M.x50hc) for (const id in M.x50hc) if (M.x50hc[id] < 0 && M.T[side].team.roster.some(p => p.id === +id)) { M.x50hc[id] = 0; M.x50why[id] = 'WARMED UP'; }
    if (M.x50crowd != null) M.x50crowd = clamp(M.x50crowd + (side === 'home' ? amt * 7 : -amt * 5), 0, 100);
  } catch (e) { }
};

// ---------------------------------------------------------------------
// the snap: the crowd and false starts
// ---------------------------------------------------------------------
const _x50Snap = snapBall;
snapBall = function () {
  try {
    if (x50On() && M.phase === 'presnap' && M.play && !M.play.kick && !M.twoPt) {
      const base = M.x50base || 40, late = M.qtr >= 4 && Math.abs(M.score.home - M.score.away) <= 8 ? 12 : 0;
      M.x50crowd = clamp(base + late + ((M.x50crowd != null ? M.x50crowd : base) - base - late) * 0.8 + (M.poss === 'away' && M.down >= 3 ? 14 : 0), 0, 100);
      if (M.poss === 'away' && M.x50crowd >= 70 && rnd() < (M.x50crowd - 60) / 40 * 0.03 * (GSET.pen != null ? GSET.pen : 1)) {
        GameUI.hidePresnap(); floatText(M.los, M.ballY - 4, 'TOO LOUD!', '#ffd000'); return preSnapFlag('FALSE START', M.poss);
      }
      M.x50snaps = (M.x50snaps || 0) + 1;
    }
  } catch (e) { console.warn(e); }
  return _x50Snap.apply(this, arguments);
};

// ---------------------------------------------------------------------
// the play-call screen: hot and cold, settle down, the crowd, quick adjustments, drive starters
// ---------------------------------------------------------------------
function x50PName(p) { return `${p.pos} ${String(p.ln || '').toUpperCase()}`; }
function x50DriveCard() {
  const off = M.T[M.poss], def = M.T[other(M.poss)], n = (M.x50drives = (M.x50drives || 0) + 1);
  const a = n % 2 ? (off.L.QB || [])[0] : (off.L.WR || [])[0], b = n % 2 ? (def.L.QB || [])[0] : (def.L.CB || [])[0];
  if (!a || !b) return;
  queueBanner(`${x50PName(a)} ${a.ovr} VS ${x50PName(b)} ${b.ovr}`, n % 2 ? 'QUARTERBACK DUEL' : 'THE MATCHUP TO WATCH', 1.6, '#3cbcfc');
}
const _x50PC = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  const r = _x50PC.apply(this, arguments);
  try {
    if (!x50On()) return r;
    if (M.x50poss !== M.poss) { M.x50poss = M.poss; if (M.down === 1) x50DriveCard(); }
    const pc = $('#pc'); if (!pc || pc.querySelector('.fourth')) return r;
    const us = userSide(), onOff = M.poss === us, T = M.T[us];
    if (M.x50adj && M.x50snaps > M.x50adj.n) M.x50adj = null;
    const half = M.qtr <= 2 ? 1 : 2, used = M.x50adjU[half] || 0;
    // hot and cold
    const mine = Object.keys(M.x50hc).filter(id => M.x50hc[id] && T.team.roster.some(p => p.id === +id)).map(id => T.team.roster.find(p => p.id === +id));
    const theirs = Object.keys(M.x50hc).filter(id => M.x50hc[id] && M.T[other(us)].team.roster.some(p => p.id === +id)).map(id => M.T[other(us)].team.roster.find(p => p.id === +id));
    const tag = p => M.x50hc[p.id] > 0 ? `<b class="x50hot">HOT</b>` : `<b class="x50cold">COLD</b>`;
    const hc = mine.length || theirs.length ? `<div class="x50hc"><b>YOURS:</b> ${mine.map(p => `${tag(p)} ${p.pos} ${esc(p.ln)} <small>(${esc(M.x50why[p.id] || '')})</small>${M.x50hc[p.id] < 0 && M.x50talk > 0 ? ` <button class="btn xs" data-act="x50Talk" data-id="${p.id}">SETTLE DOWN (${M.x50talk})</button>` : ''}`).join(' · ') || 'nobody'}
      <br><b>THEIRS:</b> ${theirs.map(p => `${tag(p)} ${p.pos} ${esc(p.ln)}`).join(' · ') || 'nobody'}</div>` : '';
    // the crowd (on the road)
    const road = us === 'away', loud = road && onOff && M.x50crowd >= 75;
    const crowd = `<div class="x50crowd"><b>${road ? 'CROWD' : 'YOUR CROWD'}</b> <i><b style="width:${Math.round(M.x50crowd || 0)}%"></b></i>${loud ? ' <b class="neg">TOO LOUD TO HEAR THE CALL: PLAY ART SHAKING</b>' : ''}</div>`;
    pc.classList.toggle('x50loud', !!loud);
    // quick adjustments
    const S = X50_ADJ[onOff ? 'off' : 'def'], cur = M.x50adj && M.x50adj.k;
    const adj = M.twoPt ? '' : `<div class="x50adj"><b>QUICK ADJUST (${6 - used} LEFT THIS HALF):</b> ${Object.keys(S).map(k => { const key = (onOff ? 'off.' : 'def.') + k; return `<button class="btn xs ${cur === key ? 'on' : ''}" data-act="x50Adj" data-k="${key}" title="${esc(S[k][1])}" ${used >= 6 && cur !== key ? 'disabled' : ''}>${S[k][0]}</button>`; }).join(' ')}${cur ? ` <small class="muted">${esc((S[cur.split('.')[1]] || [])[1] || '')} · next snap only</small>` : ''}</div>`;
    const head = pc.querySelector('.pc-head');
    if (head) head.insertAdjacentHTML('afterend', `<div class="x50bar">${hc}${crowd}${adj}</div>`);
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// drawing: flames and snowflakes, crowd themes
// ---------------------------------------------------------------------
const _x50Draw = drawPlayer;
drawPlayer = function (ctx, X, Y, pl, t) {
  const r = _x50Draw.apply(this, arguments);
  try {
    const h = M && M.x50hc && pl && pl.p ? M.x50hc[pl.p.id] : 0;
    if (h && M.phase !== 'halftime') {
      const x = Math.round(X), y = Math.round(Y) - 24;
      if (h > 0) { ctx.fillStyle = '#ff7a00'; ctx.fillRect(x - 1, y + 1, 3, 3); ctx.fillRect(x, y, 1, 1); ctx.fillStyle = '#ffd000'; ctx.fillRect(x, y + 2, 1, 2); }
      else { ctx.fillStyle = '#9fd8ff'; ctx.fillRect(x - 2, y + 2, 5, 1); ctx.fillRect(x, y, 1, 5); ctx.fillRect(x - 1, y + 1, 1, 1); ctx.fillRect(x + 1, y + 3, 1, 1); ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillRect(x - 1, y + 3, 1, 1); }
    }
  } catch (e) { }
  return r;
};
const _x50Crowd = drawCrowd;
drawCrowd = function (ctx, y0, y1, camX, par, t, hy, rowH, seed, home, away, fx) {
  try {
    if (M && M.x50theme && home && M.T && home === M.T.home.team) {
      const th = X50_THEMES[M.x50theme];
      home = th[1] ? Object.assign({}, home, { c1: th[1], c2: th[2] }) : Object.assign({}, home, { c2: home.c1 });
      away = null;
    }
  } catch (e) { }
  return _x50Crowd.call(this, ctx, y0, y1, camX, par, t, hy, rowH, seed, home, away, fx);
};
// the turnover prop comes out on the sideline
const _x50Banner = queueBanner;
queueBanner = function (text, sub, dur, color, fn) {
  const r = _x50Banner.apply(this, arguments);
  try {
    if (x50On() && (text === 'INTERCEPTED!' || text === 'FUMBLE!')) {
      let ab = '';
      if (text === 'FUMBLE!' && sub && / RECOVERS$/.test(sub)) ab = sub.replace(/ RECOVERS$/, '');
      else { const d = defC(); ab = d && d.team ? d.team.abbr : ''; }
      const t = [M.T.home.team, M.T.away.team].find(x => x.abbr === ab);
      if (t) _x50Banner(t.id % 2 ? 'THE TURNOVER BELT' : 'THE TAKEAWAY CROWN', `${ab} PASSES IT DOWN THE SIDELINE`, 1.4, '#ffd000');
    }
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// the game card: forecast and CALL PLAYS ONLY
// ---------------------------------------------------------------------
const _x50Card = x30GameCard;
x30GameCard = function (W, g) {
  let h = _x50Card.apply(this, arguments);
  try {
    if (!h || !g) return h;
    const w = x50Forecast(W, g);
    h = h.replace('<div class="x30stakes">', `<div class="small x50fc"><b>FORECAST:</b> ${x50WxTxt(w)}</div><div class="x30stakes">`);
    if (X30UI.mode === 'coach') h = h.replace(/(data-m="q4">PLAY THE 4TH QUARTER<\/button>)/, '$1<button class="btn" data-act="x50Coach">CALL PLAYS ONLY</button>');
  } catch (e) { console.warn(e); }
  return h;
};

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x50"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  const d = b.dataset;
  if (d.act === 'x50Coach') {
    const C = window.X31C;
    if (X30UI.mode === 'career' ? C && C.ev : X30UI.W && X30UI.W.ev) { toast('Make this week\'s decision first (top of the page).', true); return window.scrollTo(0, 0); }
    window._x50coach = true;
    return X30UI.mode === 'career' ? x31PlayWeek('full') : x30PlayUser('full');
  }
  if (!x50On()) return;
  if (d.act === 'x50Talk') {
    const id = +d.id; if (!(M.x50talk > 0) || !(M.x50hc[id] < 0)) return;
    M.x50talk--; M.x50hc[id] = 0; M.x50why[id] = 'SETTLED DOWN';
    toast('A quick word on the sideline. He\'s back to normal.'); return GameUI.showPlaycall();
  }
  if (d.act === 'x50Adj') {
    const half = M.qtr <= 2 ? 1 : 2;
    if (M.x50adj && M.x50adj.k === d.k) { M.x50adj = null; M.x50adjU[half] = Math.max(0, (M.x50adjU[half] || 0) - 1); return GameUI.showPlaycall(); }
    if (!M.x50adj && (M.x50adjU[half] || 0) >= 6) return toast('No quick adjustments left this half.', true);
    if (!M.x50adj) M.x50adjU[half] = (M.x50adjU[half] || 0) + 1;
    M.x50adj = { k: d.k, n: M.x50snaps || 0 };
    return GameUI.showPlaycall();
  }
}, true);

(function () {
  const st = document.createElement('style');
  st.textContent = `.x50bar{font-size:8px;line-height:1.8;padding:3px 6px;border-bottom:1px solid #3a3a5a}.x50hot{color:#ff7a00}.x50cold{color:#9fd8ff}
  .x50crowd i{display:inline-block;width:110px;height:6px;border:1px solid #fff;vertical-align:middle;margin:0 4px}.x50crowd i b{display:block;height:100%;background:#ff5a6a}
  #pc.x50loud canvas.diag{filter:blur(1.3px) contrast(.8);opacity:.6;animation:x50shake .11s steps(2) infinite}@keyframes x50shake{0%{transform:translate(-2px,1px) skewX(-4deg)}25%{transform:translate(2px,-1px) skewX(3deg)}50%{transform:translate(-1px,-2px) skewX(5deg)}75%{transform:translate(1px,2px) skewX(-3deg)}100%{transform:translate(-2px,0) skewX(2deg)}}@media (prefers-reduced-motion:reduce){#pc.x50loud canvas.diag{animation:none;filter:blur(2px);opacity:.45}}.x50adj .btn.xs{margin:1px}.x50fc{color:#3cbcfc;margin:2px 0}`;
  document.head.appendChild(st);
})();
