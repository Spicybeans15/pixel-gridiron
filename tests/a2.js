// Phase A2: the CPU coaches like a person
test('situation-aware pass weights', async (t) => {
  const a = x61PassWeight({ margin: -2, secsLeft: 240, down: 1, dist: 10, yardLine: 40 });
  t.ok(a >= 0.4 && a <= 0.65, 'down 2 at 4:00 should be balanced, got ' + a);
  const b = x61PassWeight({ margin: -9, secsLeft: 120, down: 1, dist: 10, yardLine: 30 });
  t.ok(b > 0.8, 'down 9 at 2:00 should pass, got ' + b);
  const c = x61PassWeight({ margin: 7, secsLeft: 200, down: 1, dist: 10, yardLine: 30 });
  t.ok(c <= 0.3, 'ahead late should run the clock, got ' + c);
});
test('4th and 1 go-for-it rate near 70%', async (t) => {
  let go = 0, n = 0;
  for (let i = 0; i < 2000; i++) { const coach = x61Coach({ team: { id: i % 32 } }); if (x61GoForIt(coach, { margin: 0, secsLeft: 2000, down: 4, dist: 1, yardLine: 50 })) go++; n++; }
  const r = go / n; t.ok(r >= 0.6 && r <= 0.8, 'rate ' + r.toFixed(2));
});
test('chases a concept that worked twice', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 15000);
  const S = x61Mem(), side = M.poss, pb = OFF_PLAYBOOKS[offC().offPB].plays, X = pb[0];
  let same = 0;
  for (let i = 0; i < 200; i++) { S.last[side] = { play: X, hot: 2 }; S.safe[side] = 0; if (cpuOffPlay() === X) same++; }
  t.ok(same / 200 >= 0.4, 'repeat rate ' + same / 200);
});
test('plays safe after a sack', async (t) => {
  const S = x61Mem(), side = M.poss; let ok = 0;
  for (let i = 0; i < 50; i++) { S.last[side] = null; S.safe[side] = 1; const p = cpuOffPlay(); if (p.t === 'run' || !(p.r || []).some(r => X61_DEEP.includes(r))) ok++; }
  t.ok(ok === 50, 'safe calls ' + ok + '/50');
});
test('play-action never counts as a run', async (t) => {
  M.x61 = null; M.down = 1;
  for (let i = 0; i < 5; i++) x61Note({ t: 'run', drop: 'pa' });
  const T = x61Mem().tend['1st']; t.ok(T.run === 0 && T.pass === 5, 'run ' + T.run + ' pass ' + T.pass);
  M.x61 = null;
  for (let i = 0; i < 6; i++) x61Note({ t: 'run' });
  t.ok(x61Tell() === 'THEY SEE YOU RUN ON 1ST DOWN', 'tell: ' + x61Tell());
});
test('adaptive is fixed to normal in ranked games', async (t) => {
  GSET.x61adapt = 'off'; await hx.start('daily'); t.ok(x61Adapt() === 'normal', 'daily adapt ' + x61Adapt());
  await hx.start('quick'); t.ok(x61Adapt() === 'off', 'quick adapt should follow the setting'); GSET.x61adapt = 'normal';
});
