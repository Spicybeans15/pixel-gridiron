// Game version. tools/bump-version.ps1 raises this by one on every published update.
const GAME_VERSION = { n: 100, stage: 'BETA', date: '2026-12-09' };
const GAME_VERSION_STR = '0.' + GAME_VERSION.n;
(function () {
  const el = document.getElementById('verTxt');
  if (el) { el.textContent = 'VERSION ' + GAME_VERSION_STR; el.title = 'Updated ' + GAME_VERSION.date; }
  const b = document.getElementById('verStage');
  if (b) b.textContent = GAME_VERSION.stage;
})();
