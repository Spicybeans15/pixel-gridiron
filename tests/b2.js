// Phase B2: Commissioner reshapes the league
test('expansion draft makes 34 full teams with top-3 picks', async (t) => {
  hx.stubSaves(); const L = hx.newLeague(); L.commish = { on: 1 };
  const prot = new Map(L.teams.map(x => [x.id, x66Protected(x, 10)]));
  const fresh = x66Expand(2, 10);
  t.ok(L.teams.length === 34 && fresh.length === 2, 'teams ' + L.teams.length);
  for (const n of fresh) {
    t.ok(n.roster.length >= 45, n.abbr + ' roster ' + n.roster.length);
    for (const pos of POS_LIST) t.ok(depth(n, pos).length >= (ROSTER_MIN[pos] || 1), n.abbr + ' short at ' + pos);
    const drafted = n.roster.filter(p => (p.x65former || []).length);
    t.ok(drafted.every(p => !prot.get(p.x65former[p.x65former.length - 1]).has(p.id)), 'a protected player was taken');
  }
  t.ok(L.schedule[0].length === 17, 'schedule week 1 has ' + L.schedule[0].length + ' games');
  L.draftClass = makeDraftClass(34 * 7); startDraft(L.teams.slice());
  const top3 = L.draft.order.slice(0, 3);
  t.ok(fresh.every(n => top3.includes(n.id)), 'top 3 ' + top3);
  L.draft = null; L.phase = 'regular';
});
test('freeze stops rule votes', async (t) => {
  const L = hx.newLeague(); L.commish = { on: 1 }; L.x66freeze = true;
  t.ok(x66Offseason() === null && !L.x66votes, 'vote ran while frozen');
  L.x66freeze = false; const v = x66Offseason();
  t.ok(Array.isArray(v) && v.length >= 2, 'no vote after unfreeze');
});
test('plain franchise never votes', async (t) => {
  const L = hx.newLeague(); delete L.commish;
  let n = 0; const real = x66RuleVote; x66RuleVote = function () { n++; return real.apply(this, arguments); };
  try { for (let i = 0; i < 3; i++) x66Offseason(); } finally { x66RuleVote = real; }
  t.ok(n === 0 && !L.x66votes, 'votes ran ' + n);
});
test('a vetoed CPU trade changes nothing', async (t) => {
  const L = hx.newLeague(); L.commish = { on: 1, x66review: true }; L.phase = 'regular';
  const a = L.teams.find(x => x.id !== L.user), b = L.teams.find(x => x.id !== L.user && x !== a);
  const before = JSON.stringify([a.roster.map(p => p.id), b.roster.map(p => p.id)]);
  swapPlayers(a, a.roster.find(p => p.pos === 'WR'), b, b.roster.find(p => p.pos === 'CB'), true);
  t.ok((L.x66pending || []).length === 1, 'trade not held');
  t.ok(x66VetoTrade(0) === true && L.x66pending.length === 0, 'veto failed');
  t.ok(JSON.stringify([a.roster.map(p => p.id), b.roster.map(p => p.id)]) === before, 'rosters changed');
});
test('realign keeps 8 divisions and refuses bad input', async (t) => {
  const L = hx.newLeague();
  t.ok(x66Realign([[1, 2]]) === false, 'bad input accepted');
  t.ok(x66AutoRealign() === true, 'auto failed');
  for (let c = 0; c < 2; c++) for (let d = 0; d < 4; d++) t.ok(L.teams.some(x => x.conf === c && x.div === d), 'empty division ' + c + '/' + d);
});
test('league without x66 fields advances a week', async (t) => {
  const L = hx.newLeague(); L.phase = 'regular'; hx.stripFields(L, ['x66']);
  const e0 = hx.errs.length; let threw = null; try { advanceWeek(); } catch (e) { threw = e; }
  t.ok(!threw && hx.errs.length === e0, 'errors: ' + (threw || hx.errs.slice(e0).join(' | ')));
});
