// =====================================================================
// extras76 (v1.28)
// - press T at any time to call a timeout (during a play it takes effect at the whistle)
// - CPU teams call timeouts late in each half, in every mode
// - more time comes off between plays, and more the longer the quarters
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// clock runoff between plays: scales with quarter length
// 2-min quarters ~7s, 3-min ~9s, 5-min ~13s, 8-min ~19s (hurry-up less, milking more)
// ---------------------------------------------------------------------
function x76Normal() { const m = ((M && M.qlen) || 180) / 60; return Math.round(3 + 2 * m); }
function x76Hurry() { return Math.max(2, Math.round(x76Normal() * 0.4)); }
runoffBase = function () {
  const off = offC();
  if (off.isUser ? M.hurry : cpuHurry()) return x76Hurry();
  if (cpuMilk()) return Math.min(40, Math.round(x76Normal() * 1.3));
  return x76Normal();
};
setHurry = function (on) {
  M.hurry = on;
  const nb = x76Hurry();
  if (on && M.lastRunoff > 0 && (M.lastRunoffBase || 0) > nb) {
    const refund = Math.min(M.lastRunoff, M.lastRunoffBase - nb);
    M.clock += refund; M.lastRunoff -= refund; M.lastRunoffBase = nb;
  }
};

// ---------------------------------------------------------------------
// T: your timeout, any time
// ---------------------------------------------------------------------
function x76UserTimeout() {
  if (!M || !M.T || M.phase === 'final' || M.x5two || M.watch) return false;
  const u = M.T[userSide()];
  if (u.to <= 0) { toast('No timeouts left', true); return false; }
  if (M.phase === 'live' || M.phase === 'kickaim') {
    if (!M.x76pend) { M.x76pend = true; toast('Timeout called: the clock stops at the whistle'); }
    return true;
  }
  if (callTimeout()) {
    toast(`Timeout ${M.T[userSide()].team.abbr}: clock stopped`);
    if (M.phase === 'playcall') try { GameUI.showPlaycall(); } catch (e) { }
    return true;
  }
  toast('The clock is already stopped');
  return false;
}
window.addEventListener('keydown', ev => {
  try {
    if (ev.key !== 't' && ev.key !== 'T') return;
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const tg = ev.target, tag = tg && tg.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tg && tg.isContentEditable)) return;
    if (typeof xOn === 'function' && xOn('#modal')) return;
    const g = document.getElementById('game');
    if (!M || !M.T || !g || !g.classList.contains('on')) return; // only while a game is on screen
    x76UserTimeout();
    ev.preventDefault();
  } catch (e) { console.warn('x76 T', e); }
}, true);
// a timeout called during the play is taken once the play is over
const _x76Upd = update;
update = function (dt) {
  try {
    if (M && M.x76pend && M.phase !== 'live' && M.phase !== 'kickaim') {
      M.x76pend = false;
      if (M.lastRunoff > 0 && M.T[userSide()].to > 0) { if (callTimeout()) toast(`Timeout ${M.T[userSide()].team.abbr}: clock stopped`); }
      else toast('The clock stopped on its own: timeout saved');
    }
  } catch (e) { console.warn('x76 pend', e); }
  return _x76Upd.apply(this, arguments);
};

// ---------------------------------------------------------------------
// CPU timeouts: late in each half, to save time or get the ball back
// ---------------------------------------------------------------------
function x76CpuWants(side) {
  const T = M.T[side]; if (!T || T.isUser || T.to <= 0) return false;
  const win = Math.max(30, Math.min(120, (M.qlen || 180) * 0.4)), mine = M.poss === side;
  const lead = M.score[side] - M.score[other(side)];
  if (M.qtr === 2 && M.clock <= win) return mine && M.los >= 35; // drive for points before the half
  if (M.qtr >= 4 && M.clock <= win * 1.25) {
    if (mine) return lead <= 0 && lead >= -16; // behind or tied: save time
    return lead < 0 && lead >= -16 && M.down <= 3; // defense behind: stop the clock to get the ball back
  }
  return false;
}
function x76CpuTimeout(side) {
  const T = M.T[side];
  T.to--; M.clock += M.lastRunoff; M.lastRunoff = 0; M.lastRunoffBase = 0;
  try { SFX.whistle(); } catch (e) { }
  try { pbpLog(`${T.team.abbr} timeout (${T.to} left)`, '', side); } catch (e) { }
  queueBanner('TIMEOUT ' + T.team.abbr, `${T.to} LEFT · CLOCK STOPPED AT ${clockStr()}`, 1.2, '#7dd8ff');
  return true;
}
const _x76ToPlay = toPlaycall;
toPlaycall = function () {
  // decided before the CPU offense calls its next play (and snaps)
  try {
    if (M && M.T && M.phase !== 'final' && !M.twoPt && M.lastRunoff > 0 && M.clock > 0 && !M.x5two)
      for (const s of [M.poss, other(M.poss)]) if (x76CpuWants(s)) { x76CpuTimeout(s); break; }
  } catch (e) { console.warn('x76 cpu timeout', e); }
  return _x76ToPlay.apply(this, arguments);
};
