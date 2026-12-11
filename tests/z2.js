// Deferred minors from the final review
function z2Two(extra) {
  hx.close(); const teams = xExTeams(), u = teams[0], o = teams[1]; window.LEAGUE = null;
  startMatch(Object.assign({ home: u, away: o, userSide: 'home', qlen: 180, difficulty: 0, exhibition: true, two: true, homeOff: u.offPB, homeDef: u.defPB, awayOff: o.offPB, awayDef: o.defPB, onEnd: () => { } }, extra || {}));
}
test('tournament games are ranked: no star powers, no codes', async (t) => {
  hx.stubSaves(); hx.close();
  for (const k in X70_ON) X70_ON[k] = false; X70_ON.bighead = true;
  const teams = xExTeams();
  try { startMatch({ home: teams[0], away: teams[1], userSide: 'home', exhibition: true, x16cup: true, playoff: true, onEnd: () => { } }); } catch (e) { }
  t.ok(x60IsRanked(), 'a cup game is not ranked');
  t.ok(!Object.keys(M.x70codes || {}).length, 'codes on in a cup game: ' + JSON.stringify(M.x70codes));
  for (const k in X70_ON) X70_ON[k] = false;
  hx.close(); showTitle();
});
test('2P blind board waits for the injury card', async (t) => {
  z2Two();
  const p = ((M.T.home.team && M.T.home.team.roster) || M.T.home.roster || [])[0];
  M.x60q = { p, inj: { tier: 1, type: 'Ankle sprain' } };
  M.phase = 'playcall'; M.x5stage = null; M.x68b = null;
  GameUI.showPlaycall();
  t.ok(document.querySelector('#modal [data-act="x60Q"]'), 'the injury card was replaced');
  t.ok(!M.x68b, 'the blind board opened on top of the injury card');
  const sit = document.querySelector('#modal [data-act="x60Q"][data-v="sit"]'); if (sit) sit.click();
  t.ok(M.x68b, 'the blind board did not open after the card');
  clearInterval(window._x68Timer); M.x68b = null; hx.close();
});
test('a nicknamed scorer keeps the TD banner subtitle', async (t) => {
  await hx.start('quick');
  const p = { id: 'z2', ln: 'Smith', a: {}, x74nick: 'ICE' };
  M.play = M.play || {}; M.play.carrier = { p };
  M.bannerQ = []; M.banner = { text: 'HOLD', sub: '', dur: 9, t: 0 };
  queueBanner('TOUCHDOWN!', 'ABC', 1.4, '#ffd000');
  const b = M.bannerQ.find(x => x.text === 'TOUCHDOWN!');
  t.ok(b && /ABC/.test(b.sub) && /ICE/.test(b.sub), 'sub ' + (b && b.sub));
  M.banner = null; M.bannerQ = []; hx.close();
});
test('2P head start points count in the quarter scores', async (t) => {
  z2Two({ x68hc: { home: { ovr: 0, pts: 7 }, away: { ovr: 0, pts: 0 } } });
  const sum = M.qs.home.reduce((a, b) => a + b, 0);
  t.ok(M.score.home === 7 && sum === 7, `score ${M.score.home} quarters ${sum}`);
  hx.close(); showTitle();
});
test('a network error is not called NOT SET UP', async (t) => {
  const rf = window.fetch, rc = x17Cfg, rs = x17Fresh;
  x17Cfg = () => ({ url: 'https://example.invalid', key: 'k' }); x17Fresh = async () => ({ id: 'u1', name: 'TEST', access_token: 't' });
  try {
    window.fetch = async () => { throw new TypeError('Failed to fetch'); };
    await x69Post('arcade', { mode: 'three20', score: 5 });
    const h = x69BoardHtml('arcade');
    t.ok(!/NOT SET UP/.test(h) && /COULD NOT REACH/.test(h), 'offline text: ' + h.slice(0, 80));
    window.fetch = async () => new Response('{"message":"Could not find the table"}', { status: 404 });
    await x69Post('arcade', { mode: 'three20', score: 5 });
    t.ok(/ONLINE BOARD NOT SET UP YET/.test(x69BoardHtml('arcade')), 'a missing table is not NOT SET UP');
  } finally { window.fetch = rf; x17Cfg = rc; x17Fresh = rs; }
});
test('BACKYARD 7s posts total wins, not 1', async (t) => {
  hx.close();
  const rg = Storage.prototype.getItem; // x5Load reads storage directly; saving stays off
  Storage.prototype.getItem = function (k) { return k === 'pixelGridiron.x70backyard7' ? JSON.stringify({ plays: 5, wins: 3, best: 1 }) : rg.call(this, k); };
  const rp = x69Post; let sent = null; x69Post = async (b, row) => { sent = row; return 'local'; };
  try {
    x70Start('backyard7', -1); await hx.toSnap(null, 20000);
    const us = userSide(); M.score[us] = 35; M.score[other(us)] = 7; M._x70done = false;
    try { endGame(); } catch (e) { }
  } finally { x69Post = rp; Storage.prototype.getItem = rg; }
  t.ok(sent && sent.score === 4, 'posted ' + JSON.stringify(sent));
  hx.close(); showTitle();
});
test('multi-player trades split the season stats', async (t) => {
  const L = hx.newLeague(); L.phase = 'regular'; L.commish = null;
  const a = L.teams[L.user], b = L.teams.find(x => x.id !== L.user); // the user's own deal skips the CPU trade gate
  const p = a.roster[0], q = b.roster[0];
  p.stats = { pyd: 100 }; q.stats = { ryd: 50 }; delete p.x64years; delete q.x64years; delete p.x64part; delete q.x64part;
  doPackage(a, [p], [], b, [q], [], true);
  const yp = (p.x64years || []).find(y => y.tid === a.id), yq = (q.x64years || []).find(y => y.tid === b.id);
  t.ok(yp && yp.stats.pyd === 100, 'p split ' + JSON.stringify(p.x64years));
  t.ok(yq && yq.stats.ryd === 50, 'q split ' + JSON.stringify(q.x64years));
  showTitle();
});
test('pending trades drop stale entries', async (t) => {
  const L = hx.newLeague(); L.phase = 'regular'; L.commish = { x66review: true };
  const cpu = L.teams.filter(x => x.id !== L.user), a = cpu[0], b = cpu[1];
  L.x66pending = [
    { kind: 'swap', a: a.id, b: b.id, ap: [a.roster[1].id], bp: [b.roster[1].id], season: L.season - 1, week: 3 },
    { kind: 'swap', a: a.id, b: b.id, ap: ['gone'], bp: [b.roster[2].id], season: L.season, week: 1 },
  ];
  swapPlayers(a, a.roster[0], b, b.roster[0]);
  t.ok(L.x66pending.length === 1 && L.x66pending[0].ap[0] === a.roster[0].id, 'pending ' + L.x66pending.length);
  for (let i = 0; i < 50; i++) L.x66pending.push(Object.assign({}, L.x66pending[0]));
  x66OfficeHtml();
  t.ok(L.x66pending.length <= 30, 'pending not capped: ' + L.x66pending.length);
  showTitle();
});
test('lint checks every string argument', async (t) => {
  const bad = x99Lint("queueBanner('OK', 'bad sub $', 1, '#ffd000');");
  t.ok(bad.length === 1, 'subtitle not linted: ' + JSON.stringify(bad));
  t.ok(x99Lint("queueBanner('OK', 'FINE SUB', 1, '#ffd000');").length === 0, 'colour flagged');
});
