// TRADE REQUESTS AND WINNING: a team off to a winning start should not have
// players demanding out. The weekly morale pass used to ignore the record
// entirely — a 2-0 team could produce a "wants out" story on the same week.
function trRecord(t, w, l) { t.w = w; t.l = l; t.t = 0; }
function trClear(t) { for (const p of t.roster) { delete p.tradeReq; p.mor = 70; } }

test('a 2-0 team does not generate trade requests', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague(), u = L.teams[L.user];
  trRecord(u, 2, 0); L.week = 3;
  trClear(u);
  for (const p of u.roster) p.mor = 18; // a grim locker room by every other measure
  for (let i = 0; i < 12; i++) updateMorale(u);
  const reqs = u.roster.filter(p => p.tradeReq);
  t.ok(reqs.length === 0, 'a 2-0 team handed out ' + reqs.length + ' trade request(s): ' + reqs.map(p => `${p.pos} ${p.ln} (${p.tradeReq && p.tradeReq.kind})`).join(', '));
});

test('the winning record lifts morale once a team is 2-0', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague(), u = L.teams[L.user];
  trRecord(u, 2, 0); L.week = 3; trClear(u);
  const p = u.roster[0];
  p.mor = 45;
  const f = moraleFactors(p, u);
  t.ok(f.some(x => /^Team is winning/.test(x.txt || '') && x.d > 0), 'a 2-0 record should show up as a positive morale factor');
});

test('a lingering trade request clears once the team is winning again', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague(), u = L.teams[L.user];
  trRecord(u, 2, 0); L.week = 3; trClear(u);
  const p = u.roster[0];
  p.mor = 60;
  p.tradeReq = { reason: 'Test request', kind: 'money', season: L.season, week: L.week };
  const news = updateMorale(u);
  t.ok(!p.tradeReq, 'the request should be withdrawn on a 2-0 team');
  t.ok(news.some(n => /withdrawn his trade request/.test(n)), 'the withdrawal should be reported in the news');
  // even a player who is still miserable shouldn't carry a "wants out" story on a 2-0 team
  p.mor = 10;
  p.tradeReq = { reason: 'Test request', kind: 'role', season: L.season, week: L.week };
  updateMorale(u);
  t.ok(!p.tradeReq, 'a 2-0 team should not keep a trade request on the books');
});

test('a losing team can still have players ask out', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague(), u = L.teams[L.user];
  trRecord(u, 0, 3); L.week = 4; trClear(u);
  for (const p of u.roster) p.mor = 18;
  let reqs = 0;
  for (let i = 0; i < 12; i++) { updateMorale(u); reqs = Math.max(reqs, u.roster.filter(p => p.tradeReq).length); }
  t.ok(reqs > 0, 'an 0-3 team should still be able to produce trade requests');
});

test('opening an old save on a winning team clears the stale request right away', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague(), u = L.teams[L.user];
  trRecord(u, 2, 0); L.week = 3; trClear(u);
  const p = u.roster[0];
  p.tradeReq = { reason: 'Old story', kind: 'money', season: L.season, week: 2 };
  L.xInbox = [{ id: 1, s: L.season, wk: 2, from: 'TEST', subj: `${p.pos} ${p.fn} ${p.ln} has requested a trade`, body: 'Old story.', acts: [{ l: 'VIEW PLAYER', act: 'player', id: p.id }], read: false, prio: 2 }];
  L.xInK = [];
  hx.mem['pixelGridiron.franchise.v1'] = JSON.stringify(L);
  const loaded = await loadLeague(1);
  t.ok(loaded, 'the save should load');
  t.ok(loaded && loaded.teams[loaded.user].roster.every(q => !q.tradeReq), 'a stale request should be gone as soon as the save is opened');
  t.ok(loaded && (loaded.news || []).some(n => /withdrawn his trade request/.test(n)), 'the withdrawal should be reported in the news');
  const mail = loaded && (loaded.xInbox || [])[0];
  t.ok(mail && mail.done === 'WITHDRAWN', 'the old inbox message should be closed as withdrawn, not left actionable');
});

test('opening a save on a losing team keeps a live trade request', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague(), u = L.teams[L.user];
  trRecord(u, 0, 3); L.week = 4; trClear(u);
  const p = u.roster[0];
  p.tradeReq = { reason: 'Still unhappy', kind: 'role', season: L.season, week: 4 };
  hx.mem['pixelGridiron.franchise.v1'] = JSON.stringify(L);
  const loaded = await loadLeague(1);
  t.ok(loaded && loaded.teams[loaded.user].roster.some(q => q.id === p.id && q.tradeReq), 'an 0-3 team should keep its trade request on load');
});
