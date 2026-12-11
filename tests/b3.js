// Phase B3: Quick Play and Exhibition
test('RUN IT BACK swaps the sides', async (t) => {
  await hx.start('quick');
  const h = M.T.home.team, a = M.T.away.team, us = M.T[M.opts.userSide].team;
  t.ok(x67RunBack() === true, 'run it back refused');
  t.ok(M.T.home.team === a && M.T.away.team === h, 'sides not swapped');
  t.ok(M.T[M.opts.userSide].team === us, 'user switched teams');
});
test('FIRST TO 21 ends at 21', async (t) => {
  await hx.start('quick');
  startMatch(x67Apply(Object.assign({}, M.opts), null, 21));
  await hx.toSnap(null, 20000);
  t.ok(M.opts.party === true, 'first-to games should be party games');
  M.score.home = 21; M.banner = null; M.bannerQ = [];
  for (let i = 0; i < 5 && M.phase !== 'final'; i++) hx.tick(1);
  t.ok(M.phase === 'final', 'phase ' + M.phase);
});
test('LONG BOMB scores 9 from 40+, 6 from closer', async (t) => {
  await hx.start('quick');
  startMatch(x67Apply(Object.assign({}, M.opts), 'longbomb'));
  await hx.toSnap(null, 20000);
  const fake = (los) => { const o = M.poss, s0 = M.score[o]; M.los = los; M.play = Object.assign(M.play || {}, { result: { kind: 'td', spot: 100 }, carrier: null, completion: false, turnover: null, kick: null, penDone: true }); try { finishPlayCore(); } catch (e) { } return M.score[o] - s0; };
  const far = fake(50);
  t.ok(far === 9, 'a 50-yard TD scored ' + far);
  await hx.toSnap(null, 20000);
  const near = fake(80);
  t.ok(near === 6, 'a 20-yard TD scored ' + near);
});
test('party games give coins and leave career highs alone', async (t) => {
  await hx.start('quick');
  startMatch(x67Apply(Object.assign({}, M.opts), 'nofl'));
  const hiBefore = JSON.stringify(M.ents.filter(e => e.p).map(e => e.p.x64hi || null));
  let got = null; const real = x16Save, before = x16S().coins;
  x16Save = S => { got = S.coins; };
  let calls = 0; const realHi = x64StoreHighs; x64StoreHighs = function () { calls++; return realHi.apply(this, arguments); };
  try { M.score[M.opts.userSide] = 14; endGame(); } finally { x16Save = real; x64StoreHighs = realHi; }
  t.ok(got != null && got > before, `coins ${before} -> ${got}`);
  t.ok(JSON.stringify(M.ents.filter(e => e.p).map(e => e.p.x64hi || null)) === hiBefore, 'career highs changed');
});
test('NO FLAGS stops every penalty', async (t) => {
  await hx.start('quick');
  startMatch(x67Apply(Object.assign({}, M.opts), 'nofl'));
  const old = GSET.pen; GSET.pen = 50; let n = 0;
  try { for (let i = 0; i < 200; i++) if (rollPenalty({}, { spot: 50 })) n++; } catch (e) { } finally { GSET.pen = old; }
  t.ok(n === 0, n + ' flags');
});
