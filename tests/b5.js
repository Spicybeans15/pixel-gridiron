// Phase B5: Daily Challenge ritual
test('streak grows, a shield covers one missed day', async (t) => {
  hx.stubSaves();
  x69Reset();
  x69Mark('2026-12-01'); x69Mark('2026-12-02'); const s3 = x69Mark('2026-12-03');
  t.ok(s3.streak === 3, 'streak ' + s3.streak);
  x69Reset({ streak: 3, shields: 1, lastDay: '2026-12-03' });
  const s5 = x69Mark('2026-12-05');
  t.ok(s5.streak === 4 && s5.shields === 0, 'with shield ' + JSON.stringify(s5));
  x69Reset({ streak: 3, shields: 0, lastDay: '2026-12-03' });
  t.ok(x69Mark('2026-12-05').streak === 1, 'without shield the streak should restart');
  x69Reset(); for (let d = 1; d <= 7; d++) x69Mark('2026-11-0' + d);
  t.ok(x69Streak().shields === 1, 'no shield after a 7-day run');
});
test('share text: plain, no emoji, the right format', async (t) => {
  const s = x69Share({ day: '2026-12-10', su: 24, st: 21, drives: ['TD', 'TD', 'FG', 'PUNT', 'TO'], streak: 6 });
  t.ok(/^PIXEL GRIDIRON DAILY #\d+ W 24-21 \| TD TD FG PUNT TO \| STREAK 6$/.test(s), s);
  t.ok(!/[^\x20-\x7E]/.test(s), 'non-ASCII in ' + s);
  t.ok(!/[A-Z]{2,} [A-Z]+S\b/.test(s.replace(/PIXEL GRIDIRON|STREAK|PUNT/g, '')), 'looks like it names a team: ' + s);
});
test('second finish of the day is PRACTICE and never posts', async (t) => {
  x69Reset(); const posted = []; const real = x69Post;
  x69Post = (b, r) => { posted.push([b, r]); return Promise.resolve('local'); };
  try {
    const a = x69Finish({ day: '2026-12-11', su: 21, st: 7, drives: ['TD'], score: 1500 });
    const b = x69Finish({ day: '2026-12-11', su: 35, st: 0, drives: ['TD'], score: 2500 });
    t.ok(a.ranked && !a.practice, 'first run not ranked');
    t.ok(b.practice && !b.ranked, 'second run not practice');
    t.ok(posted.length === 1 && posted[0][1].score === 1500, 'posts ' + JSON.stringify(posted));
  } finally { x69Post = real; }
});
test('a refused board falls back to this device', async (t) => {
  const rf = window.fetch, rc = x17Cfg, rs = x17Fresh;
  window.fetch = async () => new Response('{"message":"relation does not exist"}', { status: 400 });
  x17Cfg = () => ({ url: 'https://example.invalid', key: 'k' }); x17Fresh = async () => ({ id: 'u1', name: 'TEST', access_token: 't' });
  let res, threw = null;
  try { res = await x69Post('weekly', { day: '2026-12-11', score: 900 }); } catch (e) { threw = e; } finally { window.fetch = rf; x17Cfg = rc; x17Fresh = rs; }
  t.ok(!threw && res === 'local', 'result ' + res + ' ' + threw);
  t.ok(/ONLINE BOARD NOT SET UP YET/.test(x69BoardHtml('weekly')), 'no fallback text');
  t.ok(/900/.test(x69BoardHtml('weekly')), 'local row missing');
});
test('the daily modifier is stable per day and varies by day', async (t) => {
  t.ok(x69Mod('2026-12-11').k === x69Mod('2026-12-11').k, 'not stable');
  const ks = new Set(); for (let d = 1; d <= 7; d++) ks.add(x69Mod('2026-12-0' + d).k);
  t.ok(ks.size >= 2, 'same modifier 7 days running');
  const D = xDailySpec(); t.ok(D.mod && D.modN, 'spec has no modifier');
});
test('a daily game logs drives and finishes clean', async (t) => {
  x69Reset();
  await hx.start('daily'); await hx.toSnap(null, 20000);
  const e0 = hx.errs.length; M.score[userSide()] = 7; endGame();
  t.ok(M.x69out && /^PIXEL GRIDIRON DAILY #\d+ /.test(M.x69out.share), 'no share: ' + JSON.stringify(M.x69out));
  t.ok(hx.errs.length === e0, hx.errs.slice(e0).join(' | '));
});
