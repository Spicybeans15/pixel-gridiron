// Phase A5: stats that remember
const x64Pick = (L, pos, i) => L.teams[i || 0].roster.find(p => p.pos === pos);

test('a club adds a player once per season', async (t) => {
  hx.stubSaves(); const L = hx.newLeague(), tm = L.teams[0], p = x64Pick(L, 'RB');
  p.stats = { rush: 1005, gp: 12 };
  x64ClubCheck(L, p, tm);
  p.stats.rush = 1100; x64ClubCheck(L, p, tm);
  const rows = (L.x64clubs.rush1000 || []).filter(r => r.pid === p.id);
  t.ok(rows.length === 1, 'rows ' + rows.length);
  t.ok(rows[0] && rows[0].value === 1100, 'value not updated: ' + (rows[0] && rows[0].value));
  t.ok(!(L.x64clubs.rush2000 || []).some(r => r.pid === p.id), 'joined the 2,000 club at 1,100');
});

test('a traded player keeps a row for each team', async (t) => {
  const L = hx.newLeague(); L.phase = 'regular';
  const A = userTeam(), B = L.teams.find(x => x.id !== L.user), p = A.roster.find(x => x.pos === 'RB'), q = B.roster.find(x => x.pos === 'RB');
  for (const { p: x } of leaguePlayers()) x.stats = {};
  p.cs = {}; p.stats = { rush: 300 }; q.stats = { rush: 250 };
  swapPlayers(A, p, B, q, true);
  p.stats.rush = 500;
  endOfSeasonBooks();
  const rows = p.x64years.filter(r => !r.before);
  t.ok(rows.length === 2 && rows[0].tid === A.id && rows[1].tid === B.id, 'rows ' + JSON.stringify(rows));
  const sum = p.x64years.reduce((a, r) => a + (r.stats.rush || 0), 0);
  t.ok(sum === p.cs.rush && sum === 500, `rows sum ${sum}, career ${p.cs.rush}`);
});

test('record chains keep the old holder', async (t) => {
  const L = hx.newLeague();
  L.records.season.rush = [{ id: 1, v: 1500, n: 'OLD HOLDER', yr: 1, tm: 'AAA' }];
  x64Chains(L);
  L.records.season.rush = [{ id: 2, v: 1800, n: 'NEW HOLDER', yr: 2, tm: 'BBB' }, { id: 1, v: 1500, n: 'OLD HOLDER', yr: 1 }];
  x64Chains(L); x64Chains(L);
  const ch = L.x64chains.rush;
  t.ok(ch.length === 2 && ch[0].n === 'OLD HOLDER' && ch[1].value === 1800, JSON.stringify(ch));
});

test('a league without x64 fields loads and advances a week', async (t) => {
  const L = hx.newLeague(); L.phase = 'regular';
  hx.stripFields(L, ['x64']);
  const e0 = hx.errs.length; let threw = null;
  try { advanceWeek(); } catch (e) { threw = e; }
  t.ok(!threw, 'advanceWeek threw ' + threw);
  t.ok(hx.errs.length === e0, 'errors: ' + hx.errs.slice(e0).join(' | '));
  t.ok(L.week === 2 && L.x64pr && L.news.some(n => /^POWER RANKINGS/.test(n)), 'no power rankings after the week');
});

test('party games never write career highs', async (t) => {
  await hx.start('franchise');
  const p = Object.values(M.stats).map(s => s.p).find(Boolean) || M.T.home.L.RB[0];
  M.stats[p.id] = Object.assign(M.stats[p.id] || { p }, { p, rush: 200 });
  p.x64hi = { rush: 5 };
  M.opts.party = true; M.x64stored = false; x64StoreHighs();
  t.ok(p.x64hi.rush === 5, 'party game wrote a career high: ' + p.x64hi.rush);
  M.opts.party = false; M.x64stored = false; x64StoreHighs();
  t.ok(p.x64hi.rush === 200, 'saved game did not store the high: ' + p.x64hi.rush);
  hx.close();
});
