// HOME LAYOUT: the franchise home tab puts the next game at the top and lays
// the other panels out in balanced columns instead of one long scroll.
function homeLayoutSetup() {
  hx.stubSaves();
  const L = hx.newLeague();
  L.xSet = { season: L.season, vals: {} }; // skip the season-settings prompt
  Hub.tab = 'home';
  Hub.show();
  return L;
}

test('home layout puts the next game above the fold', async (t) => {
  homeLayoutSetup();
  const row = document.querySelector('#hubBody .x97top');
  t.ok(!!row, 'the home screen should grow a top row');
  const ng = document.querySelector('#hubBody .nextgame');
  t.ok(!!ng, 'the next-game card should still be on the home screen');
  t.ok(!!row && row.contains(ng), 'the next-game card should sit in the top row');
  const top = ng.getBoundingClientRect().top;
  t.ok(top < 500, 'the next-game card should start near the top of the page (got ' + Math.round(top) + 'px)');
  t.ok(!!ng.querySelector('[data-act="play"]') || /PLAY GAME/i.test(ng.textContent), 'the next-game card should keep its PLAY GAME button');
});

test('home layout keeps every panel in balanced columns', async (t) => {
  homeLayoutSetup();
  const m = document.querySelector('#hubBody .homegrid');
  t.ok(!!m && m.classList.contains('x97m'), 'the panel grid should be re-flowed');
  const cols = [...m.children];
  t.ok(cols.length >= 2, 'the panel grid should have more than one column (got ' + cols.length + ')');
  const titles = [...m.querySelectorAll('h3')].map(h => h.textContent.toUpperCase());
  for (const want of ['THIS WEEK\'S PRACTICE', 'LOCKER ROOM', 'TEAM RATINGS', 'INJURY REPORT', 'LEAGUE NEWS']) {
    t.ok(titles.some(x => x.indexOf(want) === 0), 'missing the ' + want + ' panel');
  }
  const hs = cols.map(c => c.getBoundingClientRect().height);
  const lo = Math.min(...hs), hi = Math.max(...hs);
  t.ok(hi - lo < hi * 0.45, 'the columns should stay roughly even (got ' + hs.map(h => Math.round(h)).join(' / ') + ')');
});

test('home layout survives a trip to another tab and back', async (t) => {
  homeLayoutSetup();
  Hub.tab = 'schedule'; Hub.render();
  Hub.tab = 'home'; Hub.show();
  const rows = document.querySelectorAll('#hubBody .x97top');
  t.ok(rows.length === 1, 'coming back should not stack two top rows (got ' + rows.length + ')');
  const m = document.querySelector('#hubBody .homegrid');
  t.ok(!!m && m.classList.contains('x97m') && m.querySelectorAll('.x97c').length >= 2, 'the panel grid should be re-flowed after coming back');
});
