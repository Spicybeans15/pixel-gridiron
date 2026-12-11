// Phase B1: Franchise front office
test('no 1st-rounder where a young 80+ starter plays', async (t) => {
  hx.stubSaves(); const L = hx.newLeague();
  let bad = 0, checked = 0;
  for (let d = 0; d < 3; d++) {
    L.draftClass = null; L.draftClass = makeDraftClass(224);
    startDraft(L.teams.slice());
    const D = L.draft;
    while (D.pick < 32 && L.draftClass.length) {
      const tid = D.order[D.pick], tm = L.teams[tid], p = aiDraftChoice(tm, tid === L.user);
      if (tid !== L.user) { checked++; if (x65Locked(tm, p.pos)) bad++; }
      draftSelect(tid, p);
    }
    L.draft = null; L.phase = 'regular';
  }
  t.ok(checked > 60 && bad === 0, `${bad} locked-position 1st-rounders in ${checked} picks`);
});
test('CPU trades are fair and fill a need', async (t) => {
  const L = hx.newLeague(); L.phase = 'regular';
  for (let w = 1; w <= 10; w++) { L.week = w; for (let i = 0; i < 3; i++) aiTradeActivity(); }
  const cpu = (L.tradeLog || []).filter(x => !x.user && x.season === L.season).length;
  const rows = (L.x65trades || []).filter(x => x.season === L.season);
  t.ok(rows.length === cpu, `trade log ${cpu} vs checked ${rows.length}`);
  t.ok(rows.every(r => r.ratio >= 0.85 && r.ratio <= 1.15 && r.fills), JSON.stringify(rows.slice(0, 3)));
});
test('CPU teams keep cap room', async (t) => {
  const L = hx.newLeague(); L.phase = 'regular';
  for (let i = 0; i < 4; i++) x65CapAll();
  const cpu = L.teams.filter(x => x.id !== L.user), ok = cpu.filter(x => capSpace(x) >= L.cap * 0.05).length;
  t.ok(ok / cpu.length >= 0.9, `${ok}/${cpu.length} CPU teams have 5% room`);
});
test('pick values', async (t) => {
  t.ok(x65PickValue(1, 1, 0) > x65PickValue(1, 24, 0), 'first pick should beat the 24th');
  t.ok(x65PickValue(2, 1, 1) < x65PickValue(2, 1, 0), 'a future pick should be worth less');
  t.ok(x65TradeFair({ players: [], picks: [] }, { players: [], picks: [] }).label === 'FAIR', 'empty sides');
});
test('undo last sim, once a week', async (t) => {
  const L0 = hx.newLeague(); L0.phase = 'regular';
  const w = L0.week, st = JSON.stringify(L0.teams.map(x => [x.w, x.l, x.t]));
  advanceWeek();
  t.ok(LEAGUE.week === w + 1, 'week did not advance');
  t.ok(x65Undo() === true, 'undo refused');
  t.ok(LEAGUE.week === w && JSON.stringify(LEAGUE.teams.map(x => [x.w, x.l, x.t])) === st, 'standings not restored');
  t.ok(x65Undo() === false, 'second undo the same week allowed');
});
test('revenge game tag', async (t) => {
  const L = hx.newLeague(); L.phase = 'regular';
  const me = userTeam(), other_ = L.teams.find(x => x.id !== L.user);
  const p = me.roster.find(x => x.pos === 'WR'), q = other_.roster.find(x => x.pos === 'WR');
  swapPlayers(me, p, other_, q, true);
  t.ok(x65Revenge(p, me) === true, 'traded player not tagged against his old team');
  t.ok(x65Revenge(p, L.teams.find(x => x.id !== L.user && x !== other_)) === false, 'tagged against a team he never played for');
});
test('league without x65 fields advances a week', async (t) => {
  const L = hx.newLeague(); L.phase = 'regular'; hx.stripFields(L, ['x65']);
  const e0 = hx.errs.length; let threw = null; try { advanceWeek(); } catch (e) { threw = e; }
  t.ok(!threw && hx.errs.length === e0, 'errors: ' + (threw || hx.errs.slice(e0).join(' | ')));
});
