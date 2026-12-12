// Coverage benchmark (not a test): the CPU runs Four Verticals against the CPU defense every snap with
// throwing switched off, and we record how far the nearest defender is when each route reaches 18 yards.
// Load with eval(await (await fetch('tests/_deepbench.js')).text()) after the harness, then await deepBench(30, 36000).
window.deepBench = async function (nPlays, ms, opName) {
  const was = GSET.x22coach; GSET.x22coach = 1;
  const tt = throwTo, ta = throwAway; throwTo = function () { }; throwAway = function () { };
  const seps = [], byCov = {}; let plays = 0, op = null;
  try {
    await hx.start('quick');
    const us = userSide();
    let best = -1;
    for (const pb of Object.values(OFF_PLAYBOOKS)) for (const p of pb.plays) {
      if (p.t !== 'pass') continue;
      if (opName) { if (p.n === opName) { op = p; best = 99; } continue; }
      const g = (p.r || []).filter(r => r === 'go' || r === 'post' || r === 'corner' || r === 'seam').length;
      if (g > best) { best = g; op = p; }
    }
    const t0 = performance.now();
    while (plays < nPlays && performance.now() - t0 < ms) {
      for (let k = 0; k < 20000 && !(M.phase === 'playcall' && M.poss === us); k++) { hx.tick(1); if (k % 10 === 0) hx.clickThrough(); if (M.phase === 'final') break; }
      if (M.phase === 'final') break;
      M.los = 30; M.down = 1; M.togo = 10; callPlay(op); plays++;
      const seen = new Set(); let live = false;
      for (let k = 0; k < 2500; k++) {
        if (M.phase === 'presnap') { try { snapBall(); } catch (e) { } }
        hx.tick(1); const P = M.play;
        if (M.phase === 'live') live = true; else if (live) break;
        if (!P || M.phase !== 'live') continue;
        for (const s of P.skills || []) {
          if (s.role !== 'route' || seen.has(s) || s.x - M.los < 18) continue;
          seen.add(s); let dmin = 99;
          for (const d of M.ents) if (d.side === 'def' && !d.eng && d.role !== 'rush') dmin = Math.min(dmin, Math.hypot(d.x - s.x, d.y - s.y));
          seps.push(dmin); const c = (COVERAGES[P.dp.cov] || {}).name; (byCov[c] || (byCov[c] = [])).push(dmin);
        }
      }
      await new Promise(r => setTimeout(r, 5));
    }
  } finally { throwTo = tt; throwAway = ta; hx.close(); GSET.x22coach = was; }
  const avg = a => +(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(2);
  const cov = {}; for (const k in byCov) cov[k] = avg(byCov[k]) + ' (' + byCov[k].length + ')';
  return { op: op && op.n, plays, routes: seps.length, avg: avg(seps), open3: +(seps.filter(x => x >= 3).length / Math.max(1, seps.length)).toFixed(2), cov };
};
