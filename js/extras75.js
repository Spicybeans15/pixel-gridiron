// =====================================================================
// extras75 (v1.27)
// - the 400M salary cap carries into every new season (and the next-season
//   projection shows it); leagues that already dropped back to 301.2M get 400M again
// - Career Mode player lock: the CPU times jump balls for your teammates and
//   kick-block jumps, and the coach makes the 4th-down call when you're the QB
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// the salary cap
// ---------------------------------------------------------------------
const _x75Cap = capFor;
capFor = function (season) {
  const v = _x75Cap.apply(this, arguments);
  try {
    const L = window.LEAGUE;
    if (L && L.commish && L.commish.cap) return L.commish.cap;
    if (L && L.x53cap) return round2(v * X53_CAP / CAP_START);
  } catch (e) { }
  return v;
};
function x75CapFix(L) {
  if (!L || !L.x53cap || (L.commish && L.commish.cap) || Math.abs((L.cap || 0) - CAP_START) > 0.01) return false;
  L.cap = X53_CAP;
  (L.news || (L.news = [])).unshift(`LEAGUE OFFICE: the salary cap is back to ${money(L.cap)}.`);
  return true;
}
if (typeof Hub !== 'undefined' && Hub.render) {
  const _x75Render = Hub.render;
  Hub.render = function () {
    try { if (x75CapFix(window.LEAGUE)) saveLeague(); } catch (e) { console.warn('x75 cap', e); }
    return _x75Render.apply(this, arguments);
  };
}

// ---------------------------------------------------------------------
// Career: the CPU times the jumps that aren't yours
// ---------------------------------------------------------------------
function x75Locked() { return !!(M && M.opts && M.opts.lockPid); }
function x75Mine(e) { return !!(e && e.p && M.opts && e.p.id === M.opts.lockPid); }
// the J meter only shows when the ball is coming to your own athlete
const _x75JOff = x12JumpOffCand;
x12JumpOffCand = function () {
  const r = _x75JOff.apply(this, arguments);
  return r && x75Locked() && !x75Mine(r) ? null : r;
};
// a teammate goes up for the ball himself: good hands time it better
function x75AutoJump() {
  const P = M.play, B = M.ball;
  if (!x75Locked() || !P || P.kick || P.over || P.x12jump || !B || B.state !== 'air') return false;
  const r = B.target;
  if (!r || r.side !== 'off' || !r.team || !r.team.isUser || x75Mine(r) || r === P.qb || r.fall) return false;
  if (B.t / B.T < 0.8 || dist(r, { x: B.tx, y: B.ty }) >= 3.6) return false;
  const h = clamp((A(r, 'cth') - 50) / 100, 0.1, 0.45), x = rnd();
  const q = x < h ? 2 : x < h + 0.45 ? 1 : 0;
  P.x12jump = { q, e: r, off: true };
  floatText(r.x, r.y - 2, ['MISTIMED', 'GOOD JUMP', 'HIGH POINT!'][q], ['#ff6060', '#ffd000', '#7dff7d'][q]);
  return true;
}
// the kick-block jump on the other team's kicks
function x75KickJump(K) {
  if (!K || K.x19J || !x75Locked() || !defC().isUser || offC().isUser) return false;
  const x = rnd();
  K.x19J = x < 0.15 ? 'perfect' : x < 0.6 ? 'good' : 'early';
  return true;
}
const _x75Upd = update;
update = function (dt) {
  try {
    if (x75Locked() && M.phase === 'live') x75AutoJump();
    if (x75Locked() && M.kick) x75KickJump(M.kick);
    if (x75Locked() && M.play && M.play.kick === 'punt' && !M.play.launched) x75KickJump(M.play);
  } catch (e) { console.warn('x75 jump', e); }
  return _x75Upd.apply(this, arguments);
};

// ---------------------------------------------------------------------
// Career QB: the coach decides 4th down (punt, field goal or go for it)
// ---------------------------------------------------------------------
const _x75ToPlay = toPlaycall;
toPlaycall = function () {
  const r = _x75ToPlay.apply(this, arguments);
  try {
    const o = M && M.opts;
    if (!x75Locked() || o.lockAuto || o.lockBench || o.lockUnit !== 'off' || M.phase !== 'playcall' || M.poss !== userSide() || M.down !== 4 || M.twoPt) return r;
    const d = cpuFourthDown(), poss = M.poss, los = M.los;
    if (d === 'go') { M.fourthGo = true; x34CallBanner('GO FOR IT'); GameUI.showPlaycall(); return r; }
    GameUI.hidePlaycall();
    x34CallBanner(d === 'fg' ? 'FIELD GOAL' : 'PUNT');
    setTimeout(() => { if (M && M.phase === 'playcall' && M.poss === poss && M.down === 4 && M.los === los) callPlay(d); }, 1100);
  } catch (e) { console.warn('x75 4th', e); }
  return r;
};

// ---------------------------------------------------------------------
// Career: the coach makes the sideline calls (penalties, icing, challenges)
// ---------------------------------------------------------------------
if (typeof GameUI !== 'undefined') {
  const _x75Pen = GameUI.showPenalty;
  GameUI.showPenalty = function (pen) {
    if (!x75Locked()) return _x75Pen.apply(this, arguments);
    const acc = cpuAccepts(pen, (M.play && M.play.result) || { kind: 'inc' });
    x34CallBanner(acc ? 'ACCEPT THE PENALTY' : 'DECLINE THE PENALTY');
    return resolvePenalty(acc);
  };
  let _x75InPc = false;
  const _x75Pc = GameUI.showPlaycall;
  GameUI.showPlaycall = function () {
    const r = _x75Pc.apply(this, arguments);
    if (_x75InPc) return r;
    _x75InPc = true;
    try {
      if (x75Locked() && M.phase === 'playcall') {
        document.querySelectorAll('#pc .xchal').forEach(el => el.remove());
        const us = userSide(), left = M.xChalLeft == null ? 2 : M.xChalLeft, to = M.T[us].to > 0;
        if (M.xChal && left > 0 && to && M.xChal.p >= 0.45) { x34CallBanner('CHALLENGE'); xChallenge(); }
        else if (M.x12chal && !M.xChal && left > 0 && to && M.poss === M.x12chal.pre.poss && M.x12chal.odds >= 0.45) { x34CallBanner('CHALLENGE'); x12ChalGo(); }
      }
    } catch (e) { console.warn('x75 challenge', e); } finally { _x75InPc = false; }
    return r;
  };
}
// icing the kicker: in a close game the coach uses a timeout
function x75CoachIce() {
  if (!x75Locked() || M.phase !== 'decide') return null;
  const ice = Math.abs(scoreDiff()) <= 3;
  const b = document.querySelector(`#pc [data-act="x19Ice"][data-y="${ice ? 1 : 0}"]`); if (!b) return null;
  x34CallBanner(ice ? 'ICE THE KICKER' : 'LET HIM KICK');
  b.click();
  return ice;
}
const _x75Kick = startKick;
startKick = function () {
  const r = _x75Kick.apply(this, arguments);
  try { if (x75Locked() && M.phase === 'decide' && document.querySelector('#pc [data-act="x19Ice"]')) x75CoachIce(); } catch (e) { console.warn('x75 ice', e); }
  return r;
};
