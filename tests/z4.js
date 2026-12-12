// v1.28: T calls a timeout any time, CPU teams use timeouts, runoff grows with quarter length
function z4Key(k) { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); }
test('runoff between plays grows with quarter length', async (t) => {
  hx.stubSaves(); await hx.start('quick'); await hx.toSnap(null, 20000);
  M.poss = userSide(); M.hurry = false;
  const at = q => { M.qlen = q * 60; return runoffBase(); };
  const r2 = at(2), r3 = at(3), r5 = at(5), r8 = at(8);
  t.ok(r2 >= 6 && r2 < r3 && r3 < r5 && r5 < r8 && r8 >= 18, `runoff ${r2} ${r3} ${r5} ${r8}`);
  M.qlen = 180; M.hurry = true; const h = runoffBase(); M.hurry = false;
  t.ok(h >= 2 && h < r3, 'hurry-up runoff ' + h);
  hx.close();
});
test('T calls a timeout between plays', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 20000);
  const u = M.T[userSide()];
  M.phase = 'playcall'; M.play = null; u.to = 3; M.clock = 100; M.lastRunoff = 9; M.lastRunoffBase = 9;
  z4Key('t');
  t.ok(u.to === 2 && M.clock === 109, `timeouts ${u.to} clock ${M.clock}`);
  u.to = 0; M.lastRunoff = 9; M.clock = 100; z4Key('t');
  t.ok(u.to === 0 && M.clock === 100, 'a timeout with none left');
  hx.close();
});
test('T during a play takes the timeout when it ends', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 20000);
  const u = M.T[userSide()]; u.to = 3;
  t.ok(M.phase === 'live', 'not live: ' + M.phase);
  z4Key('T');
  t.ok(u.to === 3, 'taken during the play');
  M.phase = 'post'; M.clock = 100; M.lastRunoff = 9; M.lastRunoffBase = 9;
  hx.tick(1);
  t.ok(u.to === 2 && M.clock >= 108, `after the play: timeouts ${u.to} clock ${M.clock}`);
  hx.close();
});
test('the CPU calls timeouts late', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 20000);
  const us = userSide(), them = other(us), cpu = M.T[them];
  // CPU defense trailing late: stop the clock to get the ball back
  M.play = null; M.ball = null; M.poss = us; M.qtr = 4; M.clock = 60; M.qlen = 180; M.score[us] = 21; M.score[them] = 14;
  M.down = 2; M.togo = 8; M.los = 30; M.twoPt = false; cpu.to = 3; M.lastRunoff = 9; M.lastRunoffBase = 9;
  toPlaycall();
  t.ok(cpu.to === 2 && M.clock === 69, `defense: timeouts ${cpu.to} clock ${M.clock}`);
  // CPU offense trailing late
  hx.close(); await hx.start('quick'); await hx.toSnap(null, 20000);
  const us2 = userSide(), them2 = other(us2), c2 = M.T[them2];
  M.play = null; M.ball = null; M.poss = them2; M.qtr = 4; M.clock = 50; M.qlen = 180; M.score[us2] = 24; M.score[them2] = 20;
  M.down = 2; M.togo = 8; M.los = 30; M.twoPt = false; c2.to = 3; M.lastRunoff = 9; M.lastRunoffBase = 9;
  toPlaycall();
  t.ok(c2.to === 2, `offense: timeouts ${c2.to}`);
  // not in the 1st quarter
  hx.close(); await hx.start('quick'); await hx.toSnap(null, 20000);
  const us3 = userSide(), c3 = M.T[other(us3)];
  M.play = null; M.ball = null; M.poss = us3; M.qtr = 1; M.clock = 60; M.down = 2; M.togo = 8; M.los = 30; c3.to = 3; M.lastRunoff = 9;
  toPlaycall();
  t.ok(c3.to === 3, 'a timeout in the 1st quarter');
  hx.close();
});
