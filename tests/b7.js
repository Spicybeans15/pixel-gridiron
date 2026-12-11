// Phase B7: Career and College pageantry
test('field storm only after a home upset of a ranked team', async (t) => {
  hx.stubSaves();
  await hx.start('college'); await hx.toSnap(null, 20000);
  const W = x71W(), ranks = x30Ranks(W), top = ranks[0], low = ranks[ranks.length - 1], mid = ranks[ranks.length - 2];
  t.ok(x71StormCheck(W, low, top, 21, 17) === true, 'unranked home beat #1: no storm');
  t.ok(x71StormCheck(W, low, mid, 21, 17) === false, 'storm against an unranked team');
  t.ok(x71StormCheck(W, low, top, 10, 17) === false, 'storm after a home loss');
  M.T.home.team = low; M.T.away.team = top; M.score.home = 24; M.score.away = 20;
  endGame();
  t.ok(M.x71storm === true, 'endGame did not start the storm');
  await hx.start('college'); await hx.toSnap(null, 20000);
  M.T.home.team = low; M.T.away.team = mid; M.score.home = 24; M.score.away = 20; endGame();
  t.ok(!M.x71storm, 'storm after beating an unranked team');
});
test('MY PLAYER shows high school, college and pro rows', async (t) => {
  const C = await hx.mkCareer('WR');
  C.snRes = { hs: 28, as: 14, won: true, line: { rec: 6, ryds: 120 }, grade: 'A' };
  C.seasons.push({ year: C.W.year, schoolName: 'TEST U', rec: '9-3', line: { rec: 50, ryds: 800 }, aw: [] });
  C.pro = { pid: 1, season: C.W.year + 1, team: 0, abbr: 'BOS', city: 'Boston', name: 'Harbor Hawks', pick: 40, round: 2, slot: 0 };
  const lv = x71CareerRows(C).map(r => r.lvl);
  t.ok(lv.includes('HIGH SCHOOL') && lv.includes('COLLEGE') && lv.includes('PRO'), lv.join(','));
  X30UI.tab = 'player'; screen('x30'); x31Render();
  const txt = (document.querySelector('#x30Body') || {}).innerText || '';
  t.ok(/CAREER LINE/.test(txt) && /HIGH SCHOOL/.test(txt) && /PRO/.test(txt), 'table not on MY PLAYER');
  hx.close(); showTitle();
});
test('a 2nd-half targeting ejection sits the next half', async (t) => {
  await hx.start('career'); await hx.toSnap(null, 20000);
  const me = x31Me();
  t.ok(me && me.x31me, 'no career athlete');
  me.x60ejHalf = { s: 5 };
  const opts = Object.assign({}, M.opts, { onEnd: () => { } });
  endGame();
  t.ok(me.x60ejNext === true, 'ejection not carried');
  startMatch(opts);
  t.ok(M.inj[me.id] && M.inj[me.id].x71susp, 'not suspended at kickoff');
  M.qtr = 3; hx.tick(1);
  t.ok(!M.inj[me.id], 'still out in the 2nd half');
});
test('toughest places ranks every school', async (t) => {
  const C = await hx.mkCareer('QB'), W = C.W;
  const r = x71Toughest(W);
  t.ok(r.length === W.schools.length, r.length + ' of ' + W.schools.length);
  t.ok(r.every((x, i) => i === 0 || r[i - 1].score >= x.score), 'not sorted');
  t.ok(new Set(r.map(x => x.tid)).size === W.schools.length, 'duplicates');
});
