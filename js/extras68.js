// =====================================================================
// extras68: Phase B4, 2-Player couch rivalry
// - BLIND PLAY CALLS: both players pick at once (P1 keys 1-4, P2 keys 7-0);
//   the board shows only READY ✓ until both lock in; 10-second pick timer
// - HEAD-TO-HEAD records by 3-letter initials (W-L, points, longest TD, streak)
// - BEST OF 3 / BEST OF 5 series with home side alternating
// - HANDICAPS (+5/+10 OVR, 7/14-point head start); TOURNAMENT RULES turns them off
// - REMATCH / SWAP TEAMS on the final screen
// =====================================================================
'use strict';
const X68_KEYS = { home: ['1', '2', '3', '4'], away: ['7', '8', '9', '0'] };
const X68K = 'pixelGridiron.x68h2h';

// ---------------------------------------------------------------------
// head-to-head records, stored once per pair (sorted initials)
// ---------------------------------------------------------------------
function x68Clean(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || '???'; }
function x68Pair(a, b) { a = x68Clean(a); b = x68Clean(b); return a <= b ? { key: a + '|' + b, flip: false } : { key: b + '|' + a, flip: true }; }
function x68All() { return xLoad(X68K, {}); }
function x68Record(a, b) {
  const { key, flip } = x68Pair(a, b), r = Object.assign({ w: 0, l: 0, t: 0, pf: 0, pa: 0, longTD: 0, streak: 0 }, x68All()[key] || {});
  // stored from the first (sorted) player's side; flip for the other
  return flip ? { w: r.l, l: r.w, t: r.t, pts: [r.pa, r.pf], longTD: r.longTD, streak: -r.streak } : { w: r.w, l: r.l, t: r.t, pts: [r.pf, r.pa], longTD: r.longTD, streak: r.streak };
}
function x68Book(a, b, sa, sb, longTD) {
  const all = x68All(), { key, flip } = x68Pair(a, b);
  const r = Object.assign({ w: 0, l: 0, t: 0, pf: 0, pa: 0, longTD: 0, streak: 0 }, all[key] || {});
  const [fa, fb] = flip ? [sb, sa] : [sa, sb];
  r.pf += fa; r.pa += fb; r.longTD = Math.max(r.longTD, longTD || 0);
  if (fa > fb) { r.w++; r.streak = r.streak > 0 ? r.streak + 1 : 1; } else if (fb > fa) { r.l++; r.streak = r.streak < 0 ? r.streak - 1 : -1; } else { r.t++; r.streak = 0; }
  all[key] = r; xSave(X68K, all);
  return x68Record(a, b);
}
function x68RecTxt(a, b) {
  const r = x68Record(a, b); if (!r.w && !r.l && !r.t) return `${x68Clean(a)} vs ${x68Clean(b)}: FIRST MEETING`;
  const s = r.streak > 0 ? ` · ${x68Clean(a)} WON LAST ${r.streak}` : r.streak < 0 ? ` · ${x68Clean(b)} WON LAST ${-r.streak}` : '';
  return `${x68Clean(a)} ${r.w}-${r.l}${r.t ? '-' + r.t : ''} vs ${x68Clean(b)}${s}`;
}

// ---------------------------------------------------------------------
// series
// ---------------------------------------------------------------------
let X68S = null;
function x68SeriesStart(n, cfg) { X68S = { n: n === 5 ? 5 : n === 3 ? 3 : 1, p1: 0, p2: 0, g: 0, cfg: cfg || null, done: false }; return X68S; }
function x68SeriesAdd(winner) {
  if (!X68S) return null;
  X68S.g++; if (winner === 'p1') X68S.p1++; else if (winner === 'p2') X68S.p2++;
  const need = Math.ceil(X68S.n / 2);
  X68S.done = X68S.p1 >= need || X68S.p2 >= need || X68S.g >= X68S.n + 2;
  return X68S;
}
function x68SeriesTxt() {
  if (!X68S || X68S.n === 1) return '';
  const lead = X68S.p1 === X68S.p2 ? `SERIES TIED ${X68S.p1}-${X68S.p2}` : X68S.p1 > X68S.p2 ? `P1 LEADS ${X68S.p1}-${X68S.p2}` : `P2 LEADS ${X68S.p2}-${X68S.p1}`;
  return X68S.done ? (X68S.p1 > X68S.p2 ? `P1 WINS THE SERIES ${X68S.p1}-${X68S.p2}` : `P2 WINS THE SERIES ${X68S.p2}-${X68S.p1}`) : lead;
}

// ---------------------------------------------------------------------
// handicaps
// ---------------------------------------------------------------------
function x68Eff(opts) {
  const h = (opts && opts.x68hc) || {};
  if (!opts || opts.x68tourney) return { home: { ovr: 0, pts: 0 }, away: { ovr: 0, pts: 0 } };
  const one = x => ({ ovr: [0, 5, 10].includes(+(x && x.ovr)) ? +x.ovr : 0, pts: [0, 7, 14].includes(+(x && x.pts)) ? +x.pts : 0 });
  return { home: one(h.home), away: one(h.away) };
}
const _x68A = A;
A = function (e, k) {
  const v = _x68A.apply(this, arguments);
  try { if (M && M.x68eff && e && e.team) { const s = e.team === M.T.home ? 'home' : 'away', b = M.x68eff[s].ovr; if (b) return v + b; } } catch (er) { }
  return v;
};

// ---------------------------------------------------------------------
// game start: initials, handicaps, series
// ---------------------------------------------------------------------
const _x68Start = startMatch;
startMatch = function (opts) {
  const r = _x68Start.apply(this, arguments);
  try {
    M.x68eff = null;
    if (opts && opts.two) {
      const eff = x68Eff(opts);
      if (eff.home.ovr || eff.away.ovr) M.x68eff = eff;
      for (const s of ['home', 'away']) if (eff[s].pts) { M.score[s] += eff[s].pts; M.qs[s][0] += eff[s].pts; M.lastSc[s] = M.score[s]; }
      if (opts.x68p1 && opts.x68p2) M.alerts.push({ txt: x68RecTxt(opts.x68p1, opts.x68p2), good: true });
      if (X68S && X68S.n > 1 && X68S.g > 0) M.alerts.push({ txt: x68SeriesTxt(), good: true });
    }
  } catch (e) { console.warn('x68 start', e); }
  return r;
};

// ---------------------------------------------------------------------
// BLIND PLAY CALLS
// ---------------------------------------------------------------------
function x68Blind() { return !!(M && M.x5two && M.opts && M.opts.x68blind !== false); }
function x68Options(side, off) {
  const t = M.T[side];
  const pb = off ? OFF_PLAYBOOKS[t.offPB] : DEF_PLAYBOOKS[t.defPB];
  const plays = (pb && pb.plays) || [];
  if (!off) return shuffle(plays.slice()).slice(0, 4);
  const runs = shuffle(plays.filter(p => p.t === 'run')), passes = shuffle(plays.filter(p => p.t !== 'run'));
  const out = runs.slice(0, 2).concat(passes.slice(0, 2));
  for (const p of shuffle(plays.slice())) if (out.length < 4 && !out.includes(p)) out.push(p);
  return out.slice(0, 4);
}
function x68BoardHtml() {
  const B = M.x68b, col = { home: '#ffe000', away: '#3ad8ff' };
  const side = s => {
    const off = s === M.poss, n = s === 'home' ? 1 : 2, locked = B.pick[s] != null;
    return `<div class="x68side" style="border-color:${col[s]}"><h3 style="color:${col[s]}">P${n} · ${esc(M.T[s].team.abbr)} ${off ? 'OFFENSE' : 'DEFENSE'}</h3>
      ${B.opts[s].map((p, i) => `<div class="x68opt"><b>${X68_KEYS[s][i]}</b> ${esc(p.n)}</div>`).join('')}
      <p class="x68ready" data-s="${s}">${locked ? `P${n} READY ✓` : `P${n} PICKING...`}</p></div>`;
  };
  return `<h2>BLIND CALL · ${M.down === 1 ? '1ST' : M.down === 2 ? '2ND' : M.down === 3 ? '3RD' : '4TH'} & ${M.los + M.togo >= 100 ? 'GOAL' : Math.max(1, Math.round(M.togo))}</h2>
    <p class="small muted center">Both players pick at the same time with their own keys. Nobody sees a pick until both lock in. <span class="x68timer">${Math.max(0, Math.ceil(B.left))}</span></p>
    <div class="two x68board">${side('home')}${side('away')}</div>`;
}
function x68Open() {
  const B = M.x68b = { opts: { home: x68Options('home', M.poss === 'home'), away: x68Options('away', M.poss === 'away') }, pick: { home: null, away: null }, left: 10, t0: performance.now() };
  try { GameUI.hidePlaycall(); } catch (e) { }
  modal(x68BoardHtml(), true);
  clearInterval(window._x68Timer);
  window._x68Timer = setInterval(() => {
    try {
      if (!M || M.x68b !== B) { clearInterval(window._x68Timer); return; }
      B.left = 10 - (performance.now() - B.t0) / 1000;
      const el = document.querySelector('.x68timer'); if (el) el.textContent = String(Math.max(0, Math.ceil(B.left)));
      if (B.left <= 0) { for (const s of ['home', 'away']) if (B.pick[s] == null) B.pick[s] = Math.floor(rnd() * B.opts[s].length); x68Lock(); }
    } catch (e) { clearInterval(window._x68Timer); }
  }, 250);
}
function x68Pick(side, i) {
  const B = M && M.x68b; if (!B || B.pick[side] != null || !B.opts[side][i]) return false;
  B.pick[side] = i;
  const el = document.querySelector(`.x68ready[data-s="${side}"]`); if (el) el.textContent = `P${side === 'home' ? 1 : 2} READY ✓`;
  SFX.tone && SFX.tone(660, 0.05, 'square', 0.03);
  if (B.pick.home != null && B.pick.away != null) x68Lock();
  return true;
}
function x68Lock() {
  const B = M && M.x68b; if (!B) return;
  clearInterval(window._x68Timer);
  M.x68b = null;
  const o = M.poss, d = other(o), op = B.opts[o][B.pick[o]], dp = B.opts[d][B.pick[d]];
  try { closeModal(); } catch (e) { }
  M.x5stage = null; M.x5us = M.poss; M.lastOp = op;
  setupPlay(op, dp);
}
const _x68ShowPC = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  _x68ShowPC.apply(this, arguments);
  try {
    if (!x68Blind() || M.x68b) return;
    if (M.phase !== 'playcall' || document.querySelector('#pc .fourth')) return; // the 4th-down decision stays as it was
    if (M.x5stage === 'def') return;
    if (document.querySelector('#modal.on [data-act="x60Q"]')) { M.x68wait = true; return; } // the injury card first, then the board
    x68Open();
  } catch (e) { console.warn('x68 board', e); }
};
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-act="x60Q"]'); if (!b || !M || !M.x68wait) return;
  M.x68wait = false;
  try { if (M.phase === 'playcall' && x68Blind() && !M.x68b) x68Open(); } catch (e) { console.warn('x68 board', e); }
});
window.addEventListener('keydown', e => {
  if (!M || !M.x68b || e.repeat) return;
  for (const s of ['home', 'away']) {
    const i = X68_KEYS[s].indexOf(e.key);
    if (i >= 0) { e.stopImmediatePropagation(); e.preventDefault(); x68Pick(s, i); return; }
  }
}, true);

// ---------------------------------------------------------------------
// the setup screen and the final screen
// ---------------------------------------------------------------------
const _x68Modal = x5TwoModal;
x5TwoModal = function () {
  const r = _x68Modal.apply(this, arguments);
  try {
    const q = document.querySelector('#x5Q');
    if (q && !document.querySelector('#x68p1')) {
      const hc = id => `<select id="${id}"><option value="0">NO HANDICAP</option><option value="5">+5 OVR</option><option value="10">+10 OVR</option><option value="p7">7-POINT HEAD START</option><option value="p14">14-POINT HEAD START</option></select>`;
      q.insertAdjacentHTML('afterend', `<div class="two"><div><label>P1 INITIALS</label><input id="x68p1" maxlength="3" value="P1">${hc('x68h1')}</div><div><label>P2 INITIALS</label><input id="x68p2" maxlength="3" value="P2">${hc('x68h2')}</div></div>
        <label>Series</label><select id="x68ser"><option value="1">SINGLE GAME</option><option value="3">BEST OF 3</option><option value="5">BEST OF 5</option></select>
        <label><input type="checkbox" id="x68tour"> TOURNAMENT RULES (no handicaps)</label>
        <label><input type="checkbox" id="x68blind" checked> BLIND PLAY CALLS (P1 keys 1-4, P2 keys 7-0)</label>
        <p class="small x68h2h">${esc(x68RecTxt('P1', 'P2'))}</p>`);
    }
  } catch (e) { console.warn('x68 modal', e); }
  return r;
};
const _x68StartTwo = x5StartTwo;
x5StartTwo = function () {
  const v = id => (document.querySelector('#' + id) || {}).value || '', c = id => !!(document.querySelector('#' + id) || {}).checked;
  const hcOf = x => x.startsWith('p') ? { ovr: 0, pts: +x.slice(1) } : { ovr: +x || 0, pts: 0 };
  const extra = { x68p1: x68Clean(v('x68p1') || 'P1'), x68p2: x68Clean(v('x68p2') || 'P2'), x68hc: { home: hcOf(v('x68h1')), away: hcOf(v('x68h2')) }, x68tourney: c('x68tour'), x68blind: document.querySelector('#x68blind') ? c('x68blind') : true };
  x68SeriesStart(+v('x68ser') || 1, null);
  const real = startMatch;
  startMatch = function (cfg) { startMatch = real; Object.assign(cfg, extra); X68S.cfg = Object.assign({}, cfg); return real.call(this, cfg); };
  try { return _x68StartTwo.apply(this, arguments); } finally { startMatch = real; }
};
function x68Next(kind) {
  const base = X68S && X68S.cfg; if (!base) return false;
  const c = Object.assign({}, base);
  if (kind === 'swap') { // the players trade teams; P1 keeps the left keys (home)
    Object.assign(c, { home: base.away, away: base.home, homeOff: base.awayOff, homeDef: base.awayDef, awayOff: base.homeOff, awayDef: base.homeDef });
  }
  if (kind === 'rematch') x68SeriesStart(1, null);
  X68S.cfg = Object.assign({}, c);
  try { const f = document.querySelector('#final'); if (f) f.classList.remove('on'); } catch (e) { }
  window.LEAGUE = null;
  startMatch(c);
  return true;
}
const _x68Final = GameUI.showFinal;
GameUI.showFinal = function () {
  _x68Final.apply(this, arguments);
  try {
    if (!M || !M.x5two || !M.opts) return;
    clearInterval(window._x68Timer); M.x68b = null;
    const o = M.opts, sh = M.score.home, sa = M.score.away;
    // P1 is whoever holds the P1 initials this game
    if (!M.x68booked) {
      M.x68booked = true;
      if (o.x68p1 && o.x68p2) x68Book(o.x68p1, o.x68p2, sh, sa, M.xLong || 0);
      if (X68S) {
        const w = sh === sa ? null : sh > sa ? 'p1' : 'p2'; // P1 always plays home (left keys)
        if (X68S.n > 1) x68SeriesAdd(w);
      }
    }
    const box = document.querySelector('#final .center'); if (!box || box.querySelector('[data-act^="x68"]')) return;
    let h = '';
    if (X68S && X68S.n > 1 && !X68S.done) h += '<button class="btn big" data-act="x68Series">NEXT GAME ▶</button>';
    else h += '<button class="btn" data-act="x68Rematch">REMATCH</button><button class="btn" data-act="x68Swap">SWAP TEAMS</button>';
    box.insertAdjacentHTML('afterbegin', h);
    const mb = document.querySelector('#final .mbox h2');
    const line = [x68SeriesTxt(), o.x68p1 && o.x68p2 ? x68RecTxt(o.x68p1, o.x68p2) : ''].filter(Boolean).join(' · ');
    if (mb && line) mb.insertAdjacentHTML('afterend', `<p class="small center x68line">${esc(line)}</p>`);
  } catch (e) { console.warn('x68 final', e); }
};
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('[data-act="x68Series"],[data-act="x68Rematch"],[data-act="x68Swap"]'); if (!b) return;
  e.stopPropagation();
  x68Next({ x68Series: 'series', x68Rematch: 'rematch', x68Swap: 'swap' }[b.dataset.act]);
}, true);
(function () {
  const st = document.createElement('style');
  st.textContent = '.x68board .x68side{border:2px solid;padding:8px;border-radius:6px}.x68opt{padding:3px 0}.x68opt b{display:inline-block;width:20px;color:#fff}.x68ready{margin-top:6px;font-weight:bold;color:#7dff7d}';
  document.head.appendChild(st);
})();
