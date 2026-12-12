// =====================================================================
// extras79 (v1.32) Career Mode: your quarterback isn't a pick machine
// A young career QB on key snaps throws mostly hard balls (3rd and long, the red
// zone, a close 4th quarter), and that was turning into several picks a quarter.
// When your own athlete threw it, about two of every three would-be picks now
// fall incomplete (the defender gets a hand on it but can't hang on).
// =====================================================================
'use strict';
const X79_KEEP = 0.35; // share of would-be picks that still count
function x79Roll() { return Math.random(); }
function x79Mine(P) {
  if (!M || !M.opts || !M.opts.x30 || typeof X30UI === 'undefined' || X30UI.mode !== 'career' || !window.X31C) return false;
  const pid = M.x77pid || M.opts.lockPid;
  return !!(pid && P && P.passer && P.passer.p && P.passer.p.id === pid);
}
const _x79Int = interception;
interception = function (d) {
  try {
    const P = M.play;
    if (x79Mine(P) && x79Roll() >= X79_KEEP) {
      const B = M.ball;
      if (B) { B.state = 'dead'; B.z = 0; B.holder = null; }
      if (d) { d.pose = 'jump'; d.poseHold = 0.3; floatText(d.x, d.y, 'BROKEN UP', '#ff6060'); }
      endPlay({ kind: 'inc', spot: M.los, why: 'broken up' });
      return;
    }
  } catch (e) { console.warn('x79 int', e); }
  return _x79Int.apply(this, arguments);
};
