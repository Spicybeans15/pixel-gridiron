// Final review fixes
test('UNDO LAST SIM never crosses into another league', async (t) => {
  hx.stubSaves();
  _x65Used = null; const A = hx.newLeague(); A.slot = 1; x65Snapshot();
  const B = hx.newLeague(); B.slot = 2;
  const before = JSON.stringify(B.teams.map(x => x.abbr));
  t.ok(x65Undo() === false, 'undo ran in a different league');
  t.ok(window.LEAGUE === B && JSON.stringify(window.LEAGUE.teams.map(x => x.abbr)) === before, 'league replaced');
  Hub.tab = 'home'; const h = Hub.r_home();
  t.ok(!/UNDO LAST SIM/.test(h), 'undo button shown in the other league');
  x65Snapshot(); t.ok(x65Undo() === true, 'undo in the same league stopped working');
  showTitle();
});
test('Enter never confirms an ARE YOU SURE window', async (t) => {
  hx.close(); let hit = 0; window._pendingYes = () => hit++;
  askYes('Delete it?', () => hit++);
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  t.ok(hit === 0, 'Enter clicked YES');
  hx.close();
});
test('tournament games get no RUN IT BACK', async (t) => {
  const teams = xExTeams();
  _x67Last = null;
  const cfg = { home: teams[0], away: teams[1], userSide: 'home', exhibition: true, x16cup: true, playoff: true, onEnd: () => { } };
  try { startMatch(cfg); } catch (e) { }
  t.ok(_x67Last === null, 'cup game kept for RUN IT BACK');
  hx.close(); showTitle();
});
test('CPU play-caller keeps the late-game sideline plan', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 15000);
  const side = M.poss = other(userSide());
  M.qtr = 4; M.clock = 100; M.score[side] = 0; M.score[other(side)] = 14; M.down = 1; M.togo = 10;
  const pb = OFF_PLAYBOOKS[offC().offPB].plays, SL = ['out', 'quickOut', 'corner', 'sail', 'comeback', 'fade'];
  const hasSide = pb.some(p => p.t === 'pass' && p.r.some(r => SL.includes(r)));
  let n = 0; for (let i = 0; i < 60; i++) { const p = cpuOffPlay(); if (p && p.t === 'pass' && (p.r || []).some(r => SL.includes(r))) n++; }
  t.ok(!hasSide || n >= 30, 'sideline throws ' + n + '/60');
  hx.close();
});
test('RECENT buttons call the play they show', async (t) => {
  await hx.start('quick');
  const pb = OFF_PLAYBOOKS[M.T[userSide()].offPB].plays;
  X72_RECENT = [{ n: 'NOT IN THIS BOOK', t: 'run' }, pb[3]];
  M.phase = 'playcall'; M.poss = userSide(); GameUI.showPlaycall();
  const b = document.querySelector('#pc [data-act="x72Re"]');
  t.ok(b, 'no recent button');
  if (b) { b.click(); t.ok(M.play && M.play.op === pb[3], 'called ' + (M.play && M.play.op && M.play.op.n)); }
  hx.close();
});
test('closing the settings window cancels a key rebind', async (t) => {
  const keep = JSON.stringify(GSET.x73keys || {});
  try {
    settingsModal(); const b = document.querySelector('[data-act="x73Bind"][data-a="swat"]'); b.click();
    closeModal();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'q', bubbles: true }));
    t.ok(x73KeyFor('swat') === 'k', 'swat rebound to ' + x73KeyFor('swat'));
    t.ok(!document.querySelector('#modal.on'), 'settings reopened');
  } finally { GSET.x73keys = JSON.parse(keep); X73_WAIT = null; hx.close(); }
});
