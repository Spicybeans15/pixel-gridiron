// Phase B4: 2-Player couch rivalry
async function toBoard(ms) {
  const t0 = performance.now();
  while (performance.now() - t0 < (ms || 20000)) { if (M.x68b) return true; hx.tick(1); if (M.phase !== 'playcall') hx.clickThrough(); await new Promise(r => setTimeout(r, 4)); }
  return false;
}
test('blind call: no play name shows until both lock in', async (t) => {
  await hx.start('two');
  t.ok(await toBoard(), 'board never opened');
  if (!M.x68b) return;
  const o = M.poss, d = other(o), keyO = X68_KEYS[o][1], keyD = X68_KEYS[d][2];
  const name = M.x68b.opts[o][1].n, count = s => s.split(name).length - 1;
  const before = document.body.innerText;
  window.dispatchEvent(new KeyboardEvent('keydown', { key: keyO, bubbles: true }));
  const after = document.body.innerText;
  t.ok(count(after) === count(before), 'the picked play name showed up again');
  t.ok(/READY ✓/.test(after) && !/READY ✓/.test(before), 'no READY ✓ after the first lock');
  const added = after.split(/\s+/).filter(w => !before.split(/\s+/).includes(w));
  t.ok(added.every(w => /^(P[12]|READY|✓|\d+)$/.test(w)), 'new text: ' + added.join(' '));
  t.ok(M.phase === 'playcall' && !(M.play && M.play.t > 0), 'the play started after one pick');
  window.dispatchEvent(new KeyboardEvent('keydown', { key: keyD, bubbles: true }));
  t.ok(!M.x68b && M.lastOp && M.lastOp.n === name, 'the play did not run: ' + (M.lastOp && M.lastOp.n));
});
test('best of 3 ends after 2 wins', async (t) => {
  x68SeriesStart(3);
  t.ok(!x68SeriesAdd('p1').done, 'done after 1 win');
  const s = x68SeriesAdd('p1');
  t.ok(s.done && s.p1 === 2, JSON.stringify(s));
  x68SeriesStart(5); x68SeriesAdd('p2'); x68SeriesAdd('p1'); x68SeriesAdd('p2');
  t.ok(!X68S.done, 'best of 5 done at 2 wins');
});
test('head-to-head records mirror', async (t) => {
  const real = xLoad, mem = {};
  xLoad = (k, d) => k in mem ? JSON.parse(JSON.stringify(mem[k])) : d; const realS = xSave; xSave = (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)); };
  try {
    x68Book('MJR', 'TOM', 21, 14, 55); x68Book('TOM', 'MJR', 10, 7, 20); x68Book('MJR', 'TOM', 3, 0, 0);
    const a = x68Record('MJR', 'TOM'), b = x68Record('TOM', 'MJR');
    t.ok(a.w === b.l && a.l === b.w && a.pts[0] === b.pts[1] && a.pts[1] === b.pts[0] && a.streak === -b.streak && a.longTD === b.longTD, JSON.stringify([a, b]));
    t.ok(a.w === 2 && a.l === 1 && a.streak === 1 && a.longTD === 55, JSON.stringify(a));
  } finally { xLoad = real; xSave = realS; }
});
test('tournament rules turn handicaps off', async (t) => {
  const hc = { home: { ovr: 10, pts: 0 }, away: { ovr: 0, pts: 14 } };
  const on = x68Eff({ two: true, x68hc: hc }), off = x68Eff({ two: true, x68hc: hc, x68tourney: true });
  t.ok(on.home.ovr === 10 && on.away.pts === 14, JSON.stringify(on));
  t.ok(off.home.ovr === 0 && off.away.pts === 0, JSON.stringify(off));
  await hx.start('two');
  startMatch(Object.assign({}, M.opts, { x68hc: hc, x68tourney: true }));
  t.ok(M.score.away === 0 && !M.x68eff, 'handicap applied under tournament rules');
  startMatch(Object.assign({}, M.opts, { x68hc: hc, x68tourney: false }));
  t.ok(M.score.away === 14 && M.x68eff, 'handicap missing without tournament rules');
});
