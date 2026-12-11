// =====================================================================
// extras77 (v1.29) Career Mode games
// - SIM REST OF GAME from the pause menu, even after you've played some snaps;
//   your athlete gets his share of the stats for the part that's simmed
// - fair game grades: graded on his pace per snap, so a game with few snaps
//   isn't an automatic F, and a backup still gets his share of the game
// - PLAY KEY SNAPS: you play the snaps that matter (3rd and 4th downs, the red
//   zone, two-point tries, the 2-minute drill, a close 4th quarter, plus a few
//   featured snaps); the CPU plays the rest at speed while you watch
// =====================================================================
'use strict';
const X77_FULL = 20; // about how many snaps a starter's unit gets in a game

function x77Career() { return !!(M && M.opts && M.opts.x30 && typeof X30UI !== 'undefined' && X30UI.mode === 'career' && window.X31C); }
function x77Pid() { return M && (M.x77pid || (M.opts && M.opts.lockPid)); }
function x77Me() { const C = window.X31C; if (!C) return null; try { return C.stage === 'hs' ? C.p : x31Me(); } catch (e) { return null; } }
function x77Share() { const C = window.X31C, me = x77Me(); if (!me || me.inj) return 0; return C.stage === 'hs' || C.starter || (M.opts && !M.opts.lockBench) ? 1 : 0.15; }
// his simmed share of a stretch of the game goes straight into the box score
function x77AddSim(frac) {
  const me = x77Me(), sh = x77Share() * frac; if (!me || sh <= 0) return 0;
  const line = x30SimLine(me, sh);
  for (const k in line) if (typeof line[k] === 'number' && line[k]) addStat(me, k, line[k]);
  M.x77snaps = (M.x77snaps || 0) + Math.round(X77_FULL * sh);
  return sh;
}

// ---------------------------------------------------------------------
// snaps he was on the field for
// ---------------------------------------------------------------------
const _x77Start = startMatch;
startMatch = function (opts) {
  const key = !!window._x77key; window._x77key = false;
  if (opts && key) opts.x77key = true;
  const r = _x77Start.apply(this, arguments);
  try {
    M.x77snaps = 0; M.x77pid = M.opts && M.opts.lockPid || null; M.x77first = true; M.x77done = false;
    if (window.X31C) window.X31C._x77snaps = null;
    if (M.opts && M.opts.x77key && M.x77pid) M.alerts.push({ txt: 'KEY SNAPS: you play the big moments, the CPU plays the rest', good: true });
  } catch (e) { console.warn('x77 start', e); }
  return r;
};
const _x77Setup = setupPlay;
setupPlay = function () {
  const r = _x77Setup.apply(this, arguments);
  try { const pid = x77Pid(); if (pid && M.play && !M.play.kick && M.ents.some(e => e.p && e.p.id === pid)) M.x77snaps = (M.x77snaps || 0) + 1; } catch (e) { }
  return r;
};
// at the end of a career game: a backup who never got in still gets his share; the snap count goes to the grade
const _x77End = endGame;
endGame = function () {
  try {
    if (M && !M.x77done && x77Career() && M.x77pid) {
      M.x77done = true;
      x77Watch(false);
      if (M.opts.lockBench && !(M.x77snaps > 0)) x77AddSim(1);
      let n = M.x77snaps || 0;
      if (M.opts.scenario) n += Math.round(X77_FULL * 0.72 * x77Share()); // the simmed first three quarters
      window.X31C._x77snaps = n;
    }
  } catch (e) { console.warn('x77 end', e); }
  return _x77End.apply(this, arguments);
};

// ---------------------------------------------------------------------
// SIM REST OF GAME
// ---------------------------------------------------------------------
if (typeof GameUI !== 'undefined') {
  const _x77Pause = GameUI.pause;
  GameUI.pause = function () {
    const r = _x77Pause.apply(this, arguments);
    try {
      const box = document.querySelector('#pauseOv .center');
      if (box && x77Career() && !box.querySelector('[data-act="simToEnd"]')) box.insertAdjacentHTML('beforeend', '<button class="btn" data-act="simToEnd">SIM REST OF GAME</button>');
    } catch (e) { }
    return r;
  };
}
const _x77Sim = simToEnd;
simToEnd = function () {
  try {
    if (x77Career() && M.phase !== 'final') {
      x77Watch(false);
      const left = Math.max(0, 4 - M.qtr) * M.qlen + M.clock, frac = clamp(left / (4 * M.qlen), 0, 1);
      x77AddSim(frac);
    }
  } catch (e) { console.warn('x77 sim', e); }
  return _x77Sim.apply(this, arguments);
};

// ---------------------------------------------------------------------
// fair grades: graded on his pace when he had few snaps
// ---------------------------------------------------------------------
const X77_NEG = ['int', 'fum', 'sa', 'fgx', 'pen'];
function x77FairLine(l, snaps) {
  const k = clamp(X77_FULL / Math.max(1, snaps), 1, 3), o = {};
  for (const key in l) o[key] = typeof l[key] === 'number' && !X77_NEG.includes(key) ? l[key] * k : l[key];
  return o;
}
const _x77Grade = x31GameGrade;
x31GameGrade = function (p, l, won) {
  const C = window.X31C, n = C && p && p.x31me ? C._x77snaps : null;
  if (n == null) return _x77Grade.apply(this, arguments);
  const bad = (l && ((l.int || 0) + (l.fum || 0))) || 0;
  if (n <= 0) return 'C'; // he never got in: no grade against him
  let g = _x77Grade.call(this, p, x77FairLine(l || {}, n), won);
  if (n < 10 && !bad && 'DF'.includes(g)) g = 'C'; // too few snaps to judge
  return g;
};

// ---------------------------------------------------------------------
// PLAY KEY SNAPS
// ---------------------------------------------------------------------
function x77IsKey(roll) {
  const us = userSide(), lead = M.score[us] - M.score[other(us)], q = M.qlen || 120;
  if (M.twoPt || M.x77first) return true;
  if (M.down >= 3) return true;
  if (M.los >= 80 || M.los + M.togo >= 100) return true; // red zone / goal to go
  if (M.qtr >= 4 && Math.abs(lead) <= 8) return true; // a close 4th quarter (and overtime)
  if (M.qtr === 2 && M.clock <= q * 0.3) return true; // the 2-minute drill
  return (roll == null ? rnd() : roll) < 0.2; // now and then the coach dials up his number
}
// the CPU plays both sides (fast) while you watch
function x77Watch(on) {
  if (!M || !M.T || !M.x77pid) return;
  const us = userSide();
  if (on && !M.x77w) {
    M.x77us = _x77Us();
    M.x77w = true; M.watch = true; M.wSpd = 3;
    M.opts.lockPid = null; M.T[us].isUser = false;
  } else if (!on && M.x77w) {
    M.x77w = false; M.watch = false; M.wSpd = 1; M.wW = null;
    M.opts.lockPid = M.x77pid; M.T[us].isUser = true;
  }
}
const _x77ToPlay = toPlaycall;
toPlaycall = function () {
  try {
    if (M && M.opts && M.opts.x77key && M.x77pid && M.phase !== 'final') {
      const us = userSide(), unitOff = M.opts.lockUnit === 'off', mine = (M.poss === us) === unitOff;
      if (mine && !M.opts.lockBench) {
        const key = x77IsKey(); M.x77first = false;
        x77Watch(!key);
        if (key) queueBanner('KEY SNAP', downStr(), 0.9, '#ffd000');
      } else x77Watch(false); // the other unit's drives are simmed as before
    }
  } catch (e) { console.warn('x77 key', e); }
  return _x77ToPlay.apply(this, arguments);
};
// career play buttons: PLAY KEY SNAPS
const _x77Card = x30GameCard;
x30GameCard = function () {
  const h = _x77Card.apply(this, arguments);
  try { if (X30UI.mode === 'career') return h.replace(/(<button class="btn" data-act="x30Play" data-m="q4">)/, '<button class="btn" data-act="x30Play" data-m="key">PLAY KEY SNAPS</button>$1'); } catch (e) { }
  return h;
};
const _x77Kick = x30Kickoff;
x30Kickoff = function (W, g, mode) {
  if (mode !== 'key') return _x77Kick.apply(this, arguments);
  const a = Array.from(arguments); a[2] = 'full'; window._x77key = true;
  try { return _x77Kick.apply(this, a); } finally { window._x77key = false; }
};
// a fully simmed week: his snaps follow his share (a backup's few snaps aren't held against him)
const _x77Week = x31PlayWeek;
x31PlayWeek = function (mode) {
  try {
    const C = window.X31C;
    if (C) { C._x77snaps = null; if (mode === 'sim') { const me = x31Me(); C._x77snaps = me && !me.inj ? Math.round(X77_FULL * (x31Starter(C) ? 1 : 0.15)) : null; } }
  } catch (e) { console.warn('x77 week', e); }
  return _x77Week.apply(this, arguments);
};
// high school games get the button too
if (typeof x34HsHtml === 'function') {
  const _x77Hs = x34HsHtml;
  x34HsHtml = function () {
    const h = _x77Hs.apply(this, arguments);
    return h.replace(/(<button class="btn" data-act="x34Hs" data-m="q4">)/, '<button class="btn" data-act="x34Hs" data-m="key">PLAY KEY SNAPS</button>$1');
  };
}
// while the CPU plays your team's non-key snaps, the depth chart stays yours (he stays on the field)
const _x77Lineup = activeLineup;
activeLineup = function (ctx) {
  if (M && M.x77w && M.T && ctx === M.T[userSide()] && !ctx.isUser) {
    ctx.isUser = true;
    try { return _x77Lineup.apply(this, arguments); } finally { ctx.isUser = false; }
  }
  return _x77Lineup.apply(this, arguments);
};
// userSide() reads isUser; while the CPU plays your snaps it still means your team
const _x77Us = userSide;
userSide = function () { return M && M.x77w && M.x77us ? M.x77us : _x77Us.apply(this, arguments); };
