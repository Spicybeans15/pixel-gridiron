// EXTRAS 96 — ALERT STACK DISCIPLINE
// In-game alert toasts (#galerts) are a glance, not a wall. Left alone they pile
// up unbounded — every fatigue warning lives 4.2 s of wall-clock — and since the
// stack sits at z-index 7 it covers the playcall panel, the halftime show and
// panel, and the final postgame screen. This file:
//   - caps the visible stack at three and folds a repeated message into its twin
//   - clears the stack (and the pending M.alerts queue) the moment a screen the
//     player has to read takes over: halftime, pause, the final summary
//   - drops new toasts while one of those screens is up
//   - accepts a plain string from the online pause code, which used to render
//     "undefined" because the base helper expects { txt }
'use strict';

(function () {
  const MAX = 3;

  function busy() {
    try {
      const f = document.getElementById('final');
      if (f && f.classList.contains('on')) return true;
      const p = document.getElementById('pauseOv');
      if (p && p.classList.contains('on')) return true;
      if (typeof M !== 'undefined' && M && (M.phase === 'final' || M.phase === 'halftime')) return true;
    } catch (e) { }
    return false;
  }

  function clearAlerts() {
    try { const b = document.getElementById('galerts'); if (b) b.innerHTML = ''; } catch (e) { }
    try { if (typeof M !== 'undefined' && M) M.alerts = []; } catch (e) { }
  }

  const _x96Alert = gameAlert;
  gameAlert = function (a) {
    try {
      if (typeof a === 'string') a = { txt: a };
      if (!a || a.txt == null) return;
      if (busy()) return;
      const box = document.getElementById('galerts');
      if (box) {
        const txt = (a.good ? '↺ ' : '⚠ ') + a.txt;
        // The same line arriving twice should refresh, not duplicate.
        for (const old of Array.prototype.slice.call(box.children)) {
          if (old.textContent === txt) old.remove();
        }
        while (box.children.length >= MAX) box.firstElementChild.remove();
      }
    } catch (e) { }
    return _x96Alert.call(this, a);
  };

  // The final summary and the halftime panel must be readable the instant they
  // appear. Wrap after every other extras file has wrapped these, so this runs
  // on the finished screen rather than on an intermediate one.
  const _x96Final = GameUI.showFinal;
  GameUI.showFinal = function () {
    const r = _x96Final.apply(this, arguments);
    clearAlerts();
    return r;
  };

  const _x96Half = GameUI.showHalftime;
  GameUI.showHalftime = function () {
    clearAlerts();
    const r = _x96Half.apply(this, arguments);
    clearAlerts();
    return r;
  };
  GameUI.showFinal.x96 = true;
  GameUI.showHalftime.x96 = true;

  // exposed for the tests
  window.x96AlertMax = MAX;
  window.x96ClearAlerts = clearAlerts;
  window.x96AlertBusy = busy;
})();
