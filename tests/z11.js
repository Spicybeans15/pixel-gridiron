// v1.35: bad career games cost you with the head coach; deep routes get covered
function z11Week(C, grade, line) {
  C.lastRecap = { won: false, sc: '35-14', opp: 'TEST U', line: 'x', grade, sp: 0, notes: [], starter: true };
  C._line = line;
  x31AfterWeek(); closeModal();
}
test('career: a bad game lowers the head coach relationship', async (t) => {
  hx.stubSaves();
  const C = await hx.mkCareer('QB'), R = x39Rel(C);
  R.hc = 60; z11Week(C, 'D', { pyds: 60 });
  t.ok(R.hc <= 55, 'a D game only moved the head coach to ' + R.hc);
  R.hc = 60; const t0 = C.trust; z11Week(C, 'F', { pyds: 40, int: 1 });
  t.ok(R.hc <= 50, 'an F game only moved the head coach to ' + R.hc);
  R.hc = 60; z11Week(C, 'F', { pyds: 90, int: 4 });
  t.ok(R.hc <= 45, 'a 4-pick disaster only moved the head coach to ' + R.hc);
  R.hc = 60; z11Week(C, 'C', { pyds: 150 });
  t.ok(R.hc >= 59, 'a C game moved the head coach to ' + R.hc);
  hx.close();
});
// deep passes: how open the receiver is when the ball is thrown, and how many get caught (CPU plays both sides)
async function z11Deep(cush, ms) {
  const seps = [], held = [], seen = new Set(); let comp = 0, deepN = 0, pend = null, lastP = null;
  const lb = launchBall;
  launchBall = function (qb, tx, ty, T, target) {
    try {
      if (target && tx - M.los >= 15) {
        let dmin = 99;
        for (const d of M.ents) if (d.side === 'def' && !d.eng && d.role !== 'rush') dmin = Math.min(dmin, Math.hypot(d.x - target.x, d.y - target.y));
        seps.push(dmin); deepN++; pend = M.play;
      }
    } catch (e) { }
    return lb.apply(this, arguments);
  };
  try {
    await hx.start('quick'); M.x54cush = cush;
    const t0 = performance.now();
    for (let k = 0; k < 400000 && performance.now() - t0 < ms && M.phase !== 'final'; k++) {
      hx.tick(1); if (k % 10 === 0) hx.clickThrough();
      if (pend && pend.completion) { comp++; pend = null; } else if (pend && pend.over) pend = null;
      if (k % 600 === 0) await new Promise(r => setTimeout(r, 5));
      // every route 16+ yards downfield while the quarterback still has the ball
      const P = M.play;
      if (!P || P.kick || M.phase !== 'live' || M.ball.state !== 'held' || M.ball.holder !== P.qb) continue;
      if (P !== lastP) { lastP = P; seen.clear(); }
      for (const s of P.skills || []) {
        if (s.role !== 'route' || seen.has(s) || s.x - M.los < 16) continue;
        seen.add(s); let dmin = 99;
        for (const d of M.ents) if (d.side === 'def' && !d.eng && d.role !== 'rush') dmin = Math.min(dmin, Math.hypot(d.x - s.x, d.y - s.y));
        held.push(dmin);
      }
    }
  } finally { launchBall = lb; hx.close(); }
  seps.comp = comp; seps.n = deepN; seps.held = held;
  return seps;
}
test('deep passes are contested: not every deep ball is caught', async (t) => {
  const was = GSET.x22coach; GSET.x22coach = 1;
  try {
    const a = await z11Deep('normal', 18000), b = await z11Deep('soft', 18000), n = a.n + b.n, comp = a.comp + b.comp;
    t.ok(n >= 6, 'too few deep passes to judge: ' + n);
    t.ok(comp / Math.max(1, n) <= 0.62, `${comp} of ${n} deep passes caught`);
  } finally { GSET.x22coach = was; }
});
// Four Verticals against Cover 3, throwing switched off: space when each route reaches 18 yards
// (before v1.35 this averaged about 3.7 yards; Cover 1 man about 1.5)
test('Cover 3 and man coverage stay with deep routes', async (t) => {
  if (typeof deepBench !== 'function') eval(await (await fetch('tests/_deepbench.js?' + Date.now())).text());
  const cd = cpuDefPlay;
  const force = want => function () {
    const r = cd.apply(this, arguments);
    const all = [].concat(...Object.values(DEF_PLAYBOOKS).map(b => b.plays));
    return all.find(p => (COVERAGES[p.cov] || {}).name === want) || r;
  };
  try {
    cpuDefPlay = force('Cover 3'); const c3 = await deepBench(18, 20000);
    cpuDefPlay = force('Cover 1'); const c1 = await deepBench(10, 14000);
    t.ok(c3.routes >= 20 && c3.avg <= 3.2, `Cover 3: ${c3.avg} yards of space (${c3.routes} routes)`);
    t.ok(c1.routes >= 10 && c1.avg <= 2.2, `Cover 1: ${c1.avg} yards of space (${c1.routes} routes)`);
  } finally { cpuDefPlay = cd; }
});
