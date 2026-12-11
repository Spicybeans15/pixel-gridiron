// Phase A4: weather, stadiums, crowds, celebrations
test('wind: long field goals much harder, runs untouched', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 20000);
  const rate = w => { M.wx = { k: 'clear', wind: w, dir: 1 }; let made = 0; for (let i = 0; i < 400; i++) if (rnd() < fgProb(50, 75 - wxKick(), 80)) made++; return made / 400; };
  const calm = rate(0), windy = rate(25);
  t.ok(calm - windy >= 0.08, `50-yd make rate calm ${calm} vs 25 mph ${windy}`);
  const rb = M.ents.find(e => e.pos === 'RB') || M.ents.find(e => e.p && !e.p._filler);
  const runKeys = ['spd', 'str', 'blk', 'agi'];
  M.wx = { k: 'clear', wind: 0, dir: 1 }; const a = runKeys.map(k => A(rb, k));
  M.wx = { k: 'clear', wind: 25, dir: 1 }; const b = runKeys.map(k => A(rb, k));
  t.ok(a.every((v, i) => Math.abs(v - b[i]) <= Math.abs(v) * 0.05 + 0.001), 'run ratings moved with wind: ' + a + ' / ' + b);
});

test('domes never get weather', async (t) => {
  await hx.start('quick');
  const base = Object.assign({}, M.opts);
  const pool = xExTeams();
  const dome = pool.find(x => x63Stadium(x).dome), open = pool.find(x => !x63Stadium(x).dome && x !== dome);
  t.ok(dome && open, 'need a dome and an open-air team');
  if (!dome) return;
  let bad = 0;
  for (let i = 0; i < 50; i++) { startMatch(Object.assign({}, base, { home: dome, away: open, weather: undefined })); if (M.wx.k !== 'clear' || M.wx.wind !== 0) bad++; }
  t.ok(bad === 0, bad + ' dome games had weather');
  t.ok(JSON.stringify(x63Stadium(dome)) === JSON.stringify(x63Stadium(dome)), 'stadium not stable');
});

test('pro crowd edge smaller than college', async (t) => {
  t.ok(x63CrowdEdge(70, false) < x63CrowdEdge(70, true), 'pro ' + x63CrowdEdge(70, false) + ' college ' + x63CrowdEdge(70, true));
  t.ok(x63CrowdEdge(0, false) === 0, 'no fans, no edge');
});

test('fight songs: same team same song, different teams differ', async (t) => {
  const pool = xExTeams();
  const a = pool[0], b = pool[1];
  t.ok(JSON.stringify(x63FightSong(a)) === JSON.stringify(x63FightSong(a)), 'not deterministic');
  t.ok(JSON.stringify(x63FightSong(a)) !== JSON.stringify(x63FightSong(b)), 'two teams share a song');
  const s = x63FightSong(a); t.ok(s.bpm >= 110 && s.bpm <= 130 && s.motif.length === 8, 'song shape ' + JSON.stringify(s));
});

test('sound guard', async (t) => {
  await hx.start('quick');
  t.ok(x63Sfx('horn') === true, 'first horn blocked');
  t.ok(x63Sfx('horn') === false, 'second horn inside the cooldown played');
  hx.tick(60 * 5);
  t.ok(x63Sfx('horn') === true, 'horn blocked after the cooldown');
});

test('cooler dump after a clinching win only', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 20000);
  const us = M.T.home.isUser ? 'home' : 'away';
  M.score[us] = 21; M.score[other(us)] = 10;
  M.opts.title = false; endGame();
  t.ok(!M.x63cooled && M.phase === 'final', 'ordinary win dumped the cooler');
  hx.close();
  await hx.start('quick'); await hx.toSnap(null, 20000);
  const u2 = M.T.home.isUser ? 'home' : 'away';
  M.score[u2] = 24; M.score[other(u2)] = 17; M.opts.title = true;
  endGame();
  t.ok(M.x63cooled && M.banner && M.banner.text === 'SOAKED!', 'no cooler after a title win');
  for (let i = 0; i < 200 && M.phase !== 'final'; i++) hx.tick(1);
  t.ok(M.phase === 'final', 'game never reached the final screen after the cooler');
  hx.close();
});
