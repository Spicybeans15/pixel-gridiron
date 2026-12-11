// Game version. tools/bump-version.ps1 raises this by one on every published update.
const GAME_VERSION = { n: 114, stage: 'BETA', date: '2026-12-11' };
// update 100 is version 1.00; earlier updates keep their old 0.N labels
function gameVerStr(n) { return n >= 100 ? (n / 100).toFixed(2) : '0.' + n; }
const GAME_VERSION_STR = gameVerStr(GAME_VERSION.n);
(function () {
  const el = document.getElementById('verTxt');
  if (el) { el.textContent = 'VERSION ' + GAME_VERSION_STR; el.title = 'Updated ' + GAME_VERSION.date; }
  const b = document.getElementById('verStage');
  if (b) b.textContent = GAME_VERSION.stage;
})();
