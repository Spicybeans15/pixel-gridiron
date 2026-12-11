// Phase B6: arcade small fields and big rules
test('BACKYARD 7s: 7 a side, no punts or field goals', async (t) => {
  hx.stubSaves(); hx.close();
  x70Start('backyard7', -1); await hx.toSnap(null, 20000);
  const off = M.ents.filter(e => e.side === 'off').length, def = M.ents.filter(e => e.side === 'def').length;
  t.ok(off === 7 && def === 7, `off ${off} def ${def}`);
  t.ok(cpuFourthDown() === 'go', 'CPU would kick');
  M.poss = userSide(); M.down = 4; startKick('punt');
  t.ok(!(M.play && M.play.kick === 'punt'), 'a punt started');
  startKick('fg');
  t.ok(!(M.play && M.play.kick === 'fg'), 'a field goal started');
  for (let i = 0; i < 300; i++) hx.tick(1);
  t.ok(hx.errs.length === 0, hx.errs.slice(0, 2).join(' | '));
});
test('TUG OF WAR end zones grow 10 yards after 5 sets', async (t) => {
  hx.close(); x70Start('tugofwar', -1); await hx.toSnap(null, 20000);
  M.x70sets = 4.5; t.ok(x70Ez() === 0, 'grew too soon');
  M.x70sets = 5; t.ok(x70Ez() === 10, 'ez ' + x70Ez());
  const o = M.poss, s0 = M.score[o]; M.los = 70;
  M.play = Object.assign(M.play || {}, { result: { kind: 'tackle', spot: 92 }, carrier: null, completion: false, turnover: null, kick: null, penDone: true });
  try { finishPlayCore(); } catch (e) { }
  t.ok(M.score[o] - s0 >= 6, 'a stop at the 92 with a 10-yard end zone did not score');
});
test('3 TRIES FOR 20: an interception ends the run', async (t) => {
  hx.close(); x70Start('three20', -1); await hx.toSnap(null, 20000);
  t.ok(M.togo >= 20 || M.los >= 80, 'togo ' + M.togo);
  M.play.turnover = 'int'; changePoss(50);
  for (let i = 0; i < 400 && M.phase !== 'final'; i++) { hx.tick(1); hx.clickThrough(); }
  t.ok(M.phase === 'final' && M.x70ended === 'int', 'phase ' + M.phase);
});
test('codes work in casual games, never in ranked', async (t) => {
  for (const k in X70_ON) X70_ON[k] = false;
  t.ok(x70EnterCode('200') === 'bighead' && x70EnterCode('111') === 'tourney' && x70EnterCode('404') === 'nopunt', 'codes not recognised');
  t.ok(x70EnterCode('123') === null, 'a fake code worked');
  hx.close(); x70Start('three20', -1);
  t.ok(Object.keys(M.x70codes).length === 0 && !M.opts.x68tourney, 'codes on in a ranked arcade game');
  hx.close(); await hx.start('quick');
  t.ok(M.x70codes.bighead && M.x70codes.nopunt && M.opts.x68tourney, 'codes off in quick play: ' + JSON.stringify(M.x70codes));
  t.ok(cpuFourthDown() === 'go', 'code 404 still punts');
  for (const k in X70_ON) X70_ON[k] = false;
});
test('arcade board posts fall back to this device', async (t) => {
  const rf = window.fetch, rc = x17Cfg, rs = x17Fresh;
  window.fetch = async () => new Response('{"message":"Could not find the table"}', { status: 404 });
  x17Cfg = () => ({ url: 'https://example.invalid', key: 'k' }); x17Fresh = async () => ({ id: 'u1', name: 'TEST', access_token: 't' });
  let res; try { res = await x70Post('three20', 24); } finally { window.fetch = rf; x17Cfg = rc; x17Fresh = rs; }
  t.ok(res === 'local', 'result ' + res);
  t.ok(/ONLINE BOARD NOT SET UP YET/.test(x69BoardHtml('arcade')), 'no fallback text');
});
test('a first-time feat adds exactly one album card', async (t) => {
  LS.set('pg_x70album', '{}'); const before = Object.keys(x70Album()).length;
  const a = x70Feat('fifty'), b = x70Feat('fifty');
  const after = Object.keys(x70Album()).length;
  t.ok(a === true && b === false && after === before + 1, `${a} ${b} ${before}->${after}`);
  t.ok(x70Feat('nope') === false, 'unknown feat added');
});
