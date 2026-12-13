// v1.51 online head to head, part 3: live games and records
test('setup guide has the live-channel and records SQL, no secret keys', async t => {
  const md = await (await fetch('ONLINE_SETUP.md?' + Date.now())).text();
  const p3 = md.split('## Online head to head, part 3')[1] || '';
  const p4 = md.split('## Online head to head, part 4')[1] || '';
  t.ok(p3 && /on realtime\.messages/.test(p3) && /realtime\.topic\(\)/.test(p3), 'private channel policy');
  t.ok(/'h2h-%'/.test(p3) && /auth\.uid\(\) in \(c\.from_id, c\.to_id\)/.test(p3), 'only the two players');
  t.ok(/Allow public access/i.test(p3), 'says which Realtime switch to turn off');
  t.ok(p4 && /create table if not exists public\.match_reports/.test(p4), 'reports table');
  t.ok(/create or replace function public\.h2h_report/.test(p4) && /security definer/.test(p4), 'records function');
  t.ok(/revoke insert, update, delete on public\.h2h_records/i.test(p4), 'players cannot write records directly');
  t.ok(!/service_role|sb_secret_/i.test(p3 + p4), 'no secret keys');
});
test('a team survives the trip to the friend', async t => {
  const tm = xExTeams()[5], back = x87TeamUnpack(JSON.parse(JSON.stringify(x87TeamPack(tm))));
  t.ok(teamRatings(back).ovr === teamRatings(tm).ovr && back.offPB === tm.offPB && back.abbr === tm.abbr, 'same team');
  t.ok(back.roster.length === tm.roster.length && back.roster[0].a.spd === tm.roster[0].a.spd, 'same players');
});
test('the seeded simulation rng is deterministic', async t => {
  const a = x87Rng(12345), b = x87Rng(12345), c = x87Rng(54321);
  const A = [a(), a(), a()], B = [b(), b(), b()], C = [c(), c(), c()];
  t.ok(A.join() === B.join(), 'same seed, same numbers');
  t.ok(A.join() !== C.join(), 'different seed, different numbers');
});
test('cancel reaches an accepted challenge, expiry does not', async t => {
  const calls = [], keep = x17Api;
  x17Api = async (path, o = {}) => { calls.push({ path, method: o.method || 'GET', body: o.body }); return []; };
  try { await x85Close('c1', 'cancelled'); await x85Close('c2', 'expired'); }
  finally { x17Api = keep; }
  t.ok(/status=in\.\(sent,accepted\)/.test(calls[0].path), 'cancel: sent or accepted');
  t.ok(/status=eq\.sent/.test(calls[1].path), 'expire: sent only');
});
test('two browser peers connect directly and exchange a message', async t => {
  const keep = { row: x86Row, patch: x86Patch, cfg: window.PG_ONLINE };
  const db = { id: 'DIRECT1', status: 'accepted', from_id: 'A', to_id: 'B', from_team: 0, to_team: 1, qlen: 120 };
  x86Row = async () => db; x86Patch = async (id, body) => { Object.assign(db, body); return db; };
  window.PG_ONLINE = {}; // no relay in this test: a direct connection must work on its own
  let a = null, b = null;
  try {
    [a, b] = await Promise.all([x86Connect(db, 'ref', () => { }), x86Connect(db, 'guest', () => { })]);
    const got = new Promise(r => { b.onmsg = m => r(m); b._setHandler(m => r(m)); });
    a.send({ t: 'ping', n: 7 });
    const m = await Promise.race([got, new Promise(r => setTimeout(() => r(null), 5000))]);
    t.ok(m && m.n === 7 && a.kind === 'direct' && b.kind === 'direct', 'message over the data channel');
    t.ok(db.offer && db.answer && db.status === 'started', 'the row carries both sides');
  } finally {
    try { a && a.close(); } catch (e) { }
    try { b && b.close(); } catch (e) { }
    x86Row = keep.row; x86Patch = keep.patch; window.PG_ONLINE = keep.cfg;
  }
});
test('no online match starts without a second player', async t => {
  t.ok(typeof x87Begin === 'function' && typeof x86Connect === 'function', 'the link and the match exist');
  t.ok(!X87.role && !X87.link, 'nothing is running at load');
  t.ok(!document.querySelector('#x87pause'), 'no pause overlay at load');
});
