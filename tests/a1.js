// Phase A1: rules and on-field variety
const toUserPlaycall = async (maxF) => { for (let f = 0; f < (maxF || 6000); f += 10) { hx.tick(10); if (M.phase === 'playcall' && offC().isUser) return true; if (M.phase === 'final') return false; if (f % 60 === 0) { if (xOn('#modal')) hx.clickThrough(); await new Promise(r => setTimeout(r, 1)); } if (M.phase === 'playcall' && !offC().isUser) hx.clickThrough(); } return false; };

test('ranked flag', async (t) => {
  await hx.start('daily'); t.ok(typeof x60IsRanked === 'function' && x60IsRanked(), 'daily should be ranked');
  await hx.start('quick'); t.ok(!x60IsRanked(), 'quick play should not be ranked');
  await hx.start('arcade'); t.ok(x60IsRanked(), 'arcade challenge should be ranked');
});

test('sell-out call: right guess hits, wrong guess misses', async (t) => {
  await hx.start('quick');
  for (const want of ['hit', 'miss']) {
    const ok = await hx.toSnap(null, 20000); t.ok(ok, 'no snap'); if (!ok) return;
    hx.step(32); const P = M.play; if (!P || P.kick) continue;
    const read = x60ReadPlay(P);
    P.x60sellDone = false; P.x60sellHit = P.x60sellMiss = false;
    P.x60sell = want === 'hit' ? read : (read === 'deep' ? 'runL' : 'deep');
    hx.step(2);
    t.ok(want === 'hit' ? P.x60sellHit === true : P.x60sellMiss === true, want + ' not applied (read ' + read + ', sell ' + P.x60sell + ')');
    hx.step(400);
  }
});

test('college overtime ladder', async (t) => {
  await hx.start('career'); await hx.toSnap(null, 15000);
  M.phase = 'post'; M.qtr = 4; M.clock = 0; M.score.home = M.score.away = 14;
  t.ok(checkQuarter() === true, 'OT did not start');
  t.ok(M.x60ot && M.x60ot.n === 1 && M.los === 75, 'first OT should start at the 25');
  x60OtPossEnd(); x60OtPossEnd(); t.ok(M.x60ot.n === 2, '2OT after two empty possessions');
  x60OtPossEnd(); x60OtPossEnd(); t.ok(M.x60ot.n === 3, '3OT');
  for (let i = 0; i < 400 && !M.twoPt; i++) hx.tick(1);
  t.ok(M.twoPt, '3OT possession should be a two-point try');
  M.score.home += 2; x60OtPossEnd(); x60OtPossEnd(); t.ok(M.phase === 'final', 'game should end when someone leads after both tries');
});

test('pro overtime: both teams get the ball', async (t) => {
  await hx.start('franchise'); await hx.toSnap(null, 15000);
  M.phase = 'post'; M.qtr = 4; M.clock = 0; M.score.home = M.score.away = 10;
  checkQuarter(); t.ok(M.x60pro, 'pro OT state missing');
  M.qtr = 5; M.poss = 'home'; toPlaycall(); GameUI.hidePlaycall();
  M.score.home += 3; afterScore('away');
  t.ok(M.phase !== 'final', 'first-possession field goal should not end it');
  M.poss = 'away'; toPlaycall(); GameUI.hidePlaycall();
  M.poss = 'home'; toPlaycall();
  t.ok(M.phase === 'final', 'game should end after both possessed with a leader');
});

test('new penalties', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 15000);
  for (const [k, txt] of [['rtp', 'ROUGHING THE PASSER'], ['fm', 'FACEMASK'], ['ig', 'INTENTIONAL GROUNDING'], ['tmm', 'TOO MANY MEN'], ['enc', 'ENCROACHMENT']]) {
    x60ForcePenalty(k); const pen = rollPenalty(M.play, { kind: 'inc' });
    t.ok(pen && pen.txt === txt, k + ' gave ' + (pen && pen.txt));
    const st = penAcceptState(pen); t.ok(st && typeof st.los === 'number', k + ' accept state');
  }
});

test('trick plays run', async (t) => {
  for (const n of ['TE THROWBACK', 'DOUBLE PASS', 'STATUE OF LIBERTY', 'SWINGING GATE', 'FUMBLEROOSKI']) t.ok(TRICKS.some(x => x.n === n), n + ' missing');
  const was = GSET.x62skip; GSET.x62skip = 'off';
  await hx.start('quick'); GSET.x62skip = was;
  for (const n of ['STATUE OF LIBERTY', 'DOUBLE PASS']) {
    const ok = await toUserPlaycall(20000); if (!ok) { t.ok(false, 'never reached a user play call'); return; }
    callPlay(Object.assign({}, TRICKS.find(x => x.n === n)));
    hx.step(300);
  }
});

test('star powers and condition stay out of ranked games', async (t) => {
  GSET.x60stars = true;
  await hx.start('quick');
  const ids = Object.keys(M.x60sp); t.ok(ids.length === 4, 'quick play should have 4 stars, got ' + ids.length);
  const p = (() => { for (const s of ['home', 'away']) for (const pos in M.T[s].Lfull) for (const q of M.T[s].Lfull[pos]) if (q && M.x60sp[q.id]) return q; })();
  x60BigPlay(p); x60BigPlay(p); t.ok(M.x60sp[p.id].on, 'star power should switch on after 2 big plays');
  t.ok(Object.keys(M.x60cond).length > 0, 'quick play should roll condition');
  await hx.start('daily');
  t.ok(!Object.keys(M.x60sp).length && !Object.keys(M.x60cond).length, 'daily must have no stars or condition');
  GSET.x60stars = false;
});

test('wear lowers the energy cap and heals at halftime', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 15000);
  const e = M.ents.find(x => x.p && !x.p._filler); M.x60wear[e.p.id] = 30; M.energy[e.p.id] = 100;
  applyFatigue(); t.ok(M.energy[e.p.id] <= 70, 'energy should be capped by wear');
  restAll(45); t.ok(M.x60wear[e.p.id] === 0, 'halftime clears wear');
});
