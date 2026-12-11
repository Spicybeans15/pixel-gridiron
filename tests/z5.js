// v1.29: career sim-the-rest, fair grades with few snaps, KEY SNAPS games
async function z5Snap(wantOff) {
  for (let k = 0; k < 40000; k++) {
    if (M.phase === 'presnap' && offC().isUser && (M.presnapT || 0) > 0.6) { try { snapBall(); } catch (e) { } }
    hx.tick(1);
    if (M.phase === 'live' && M.play && !M.play.kick && M.play.t < 0.05) {
      const me = M.ents.find(e => e.p && e.p.id === (M.x77pid || M.opts.lockPid)); if (me && (wantOff == null || (me.side === 'off') === wantOff)) return me;
    }
    if (k % 10 === 0) hx.clickThrough();
    if (M.phase === 'final') return null;
    if (k % 200 === 0) await new Promise(r => setTimeout(r, 0));
  }
  return null;
}
test('career: SIM REST OF GAME after joining in', async (t) => {
  hx.stubSaves();
  const C = await hx.mkCareer('QB'); x30Kickoff(C.W, x30UserGame(C.W), 'full', () => { });
  const me = await z5Snap(true); t.ok(!!me, 'no snap');
  M.paused = true; GameUI.pause(true);
  t.ok(document.querySelector('#pauseOv [data-act="simToEnd"]'), 'no SIM REST OF GAME in the pause menu');
  const pid = M.opts.lockPid;
  simToEnd();
  const s = M.stats[pid] || {};
  t.ok(M.phase === 'final', 'phase ' + M.phase);
  t.ok((s.att || 0) >= 10, 'the rest of the game gave him no stats: ' + JSON.stringify(Object.keys(s)));
  hx.close();
});
test('career: few snaps do not mean a bad grade', async (t) => {
  const C = await hx.mkCareer('WR'), me = x31Me();
  C._x77snaps = 0; t.ok(x31GameGrade(me, {}, false) === 'C', 'no snaps graded ' + x31GameGrade(me, {}, false));
  C._x77snaps = 4; t.ok('ABC'.includes(x31GameGrade(me, { rec: 1, ryds: 12 }, false)), '4 snaps graded ' + x31GameGrade(me, { rec: 1, ryds: 12 }, false));
  C._x77snaps = 40; t.ok(x31GameGrade(me, {}, false) === 'F', 'a full game with nothing is not an F');
  C._x77snaps = null;
});
test('career: a backup still gets his share of the game', async (t) => {
  const C = await hx.mkCareer('WR'); x30Kickoff(C.W, x30UserGame(C.W), 'full', () => { });
  const pid = M.opts.lockPid; M.opts.lockBench = true; M.x77snaps = 0;
  M.stats = {}; endGame();
  const s = M.stats[pid] || {};
  t.ok(Object.keys(s).some(k => k !== 'p' && k !== 'tm' && s[k] > 0) || C._x77snaps > 0, 'backup line ' + JSON.stringify(s));
  hx.close();
});
function z5Week(C, m) { window._x47Simming = true; C.bigSeen = `${C.W.year}:${C.W.phase}:${C.W.week}`; try { x31PlayWeek(m); } finally { window._x47Simming = false; } }
test('career: KEY SNAPS plays only the big moments', async (t) => {
  const C = await hx.mkCareer('QB');
  t.ok(/data-m="key"/.test(x30GameCard(C.W, x30UserGame(C.W))), 'no KEY SNAPS button');
  z5Week(C, 'key');
  t.ok(M.opts.x77key, 'not a key-snaps game');
  const us = userSide();
  M.down = 1; M.togo = 10; M.los = 30; M.qtr = 1; M.clock = 100; M.twoPt = false; M.x77first = false; M.poss = us;
  t.ok(x77IsKey(0.99) === false, '1st and 10 in the 1st quarter is key');
  M.down = 3; t.ok(x77IsKey(0.99) === true, '3rd down is not key');
  M.down = 1; M.los = 85; t.ok(x77IsKey(0.99) === true, 'the red zone is not key');
  M.los = 30; M.qtr = 4; M.score[us] = 14; M.score[other(us)] = 10; t.ok(x77IsKey(0.99) === true, 'a close 4th quarter is not key');
  hx.close();
  z5Week(C, 'key');
  const e0 = hx.errs.length; let watched = 0, keys = 0;
  for (let k = 0; k < 30000 && M.phase !== 'final'; k++) { // career timers run on real time: pause now and then
    if (M.phase === 'presnap' && offC().isUser && (M.presnapT || 0) > 0.6) { try { snapBall(); } catch (e) { } }
    hx.tick(1); if (k % 10 === 0) hx.clickThrough();
    if (M.watch) watched++; else if (M.phase === 'live' && M.play && !M.play.kick && M.T[us].isUser) keys++;
    if (k % 400 === 0) await new Promise(r => setTimeout(r, 60));
  }
  t.ok(watched > 0 && keys > 0, `watched ${watched} frames, played ${keys}`);
  t.ok(M.x77snaps >= 3, 'he was not on the field for the CPU snaps: ' + M.x77snaps);
  t.ok(hx.errs.length === e0, hx.errs.slice(e0, e0 + 2).join(' | '));
  hx.close();
});
