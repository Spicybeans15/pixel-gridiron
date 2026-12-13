// V152: the recommendations pack — 12/24-team CFP, stadium traditions,
// senior day, officiating presentation, cause weeks and Next Gen Stats.
test('v152 the college playoff plan scales from 12 to 24 teams', async (t) => {
  const W = x30NewWorld(2026);
  t.ok(W.cfp12 === 12, 'a new college world should default to a 12-team playoff (got ' + W.cfp12 + ')');
  t.ok(x91On(W) === true, 'x91On should be true for a 12-team world');
  const p12 = x91Plan(12).map(r => r.length).join(',');
  t.ok(p12 === '4,4,2,1', 'x91Plan(12) rounds should be 4,4,2,1 (got ' + p12 + ')');
  t.ok(x91Plan(12)[0][0][0] === 4 && x91Plan(12)[0][0][1] === 11, 'first-round game 1 should be the 5 seed vs the 12 seed');
  const p24 = x91Plan(24).map(r => r.length).join(',');
  t.ok(p24 === '8,8,4,2,1', 'x91Plan(24) rounds should be 8,8,4,2,1 (got ' + p24 + ')');
  W.po8 = true;
  t.ok(!x91On(W), 'a 6-team (po8) world should bypass the x91 bracket');
  W.po8 = false; W.cfp12 = 0;
  t.ok(!x91On(W), 'a world with cfp12 = 0 should bypass the x91 bracket');
});

test('v152 a full college season runs the 12-team playoff to a champion', async (t) => {
  const W = x30NewWorld(2026);
  x30StartCoach(W, 3);
  t.ok(X30UI.W === W && X30UI.mode === 'coach', 'coach mode did not start');
  try {
    for (let i = 0; i < 12; i++) x30Advance(W);
    t.ok(W.phase === 'ccg', 'after 12 weeks the phase should be the title games (got ' + W.phase + ')');
    t.ok(W.news.some(n => /CFP RANKINGS AFTER WEEK/.test(n)), 'the weekly CFP rankings reveal never posted');
    x30Advance(W);
    t.ok(W.phase === 'r1', 'title week should open the playoff first round (got ' + W.phase + ')');
    const X = W.post && W.post.x91;
    t.ok(!!X && X.n === 12, 'the bracket should hold 12 seeds');
    t.ok(X.seeds.length === 12, 'expected 12 seeds, got ' + X.seeds.length);
    t.ok(X.games[0].filter(g => !g.bowl).length === 4, 'the first round should be 4 on-campus games');
    t.ok(W.x94final && W.x94final.length === 4, 'the Heisman finalists were not picked at the title games');
    x30Advance(W);
    t.ok(W.phase === 'post' && x30PhaseTxt(W) === 'PLAYOFF QUARTERFINALS', 'round one should send the bracket to the quarterfinals (got ' + W.phase + ' / ' + x30PhaseTxt(W) + ')');
    t.ok(X.games[1].length === 4, 'the quarterfinals should be 4 games');
    x30Advance(W);
    t.ok(W.phase === 'semi' && x30PhaseTxt(W) === 'PLAYOFF SEMIFINALS', 'the quarterfinals should send the bracket to the semis (got ' + W.phase + ')');
    t.ok(X.games[2].length === 2, 'the semifinals should be 2 games');
    x30Advance(W);
    t.ok(W.phase === 'final' && W.post.final && W.post.final.h != null && W.post.final.a != null, 'the semis should set up the national title game');
    x30Advance(W);
    t.ok(W.phase === 'done', 'the title game should end the season (got ' + W.phase + ')');
    t.ok(W.natChamp != null, 'no national champion was crowned');
    t.ok(W.hist.length === 1, 'the season should be recorded once in history');
    t.ok(W.x94heisman && W.x94heisman.year === W.year, 'the Heisman was not awarded at season end');
    t.ok(W.news.some(n => /HEISMAN TROPHY/.test(n)), 'the Heisman trophy news never posted');
    const home = x30HomeHtml(W);
    t.ok(/CFP RANKINGS/.test(home), 'the home desk should show the final CFP rankings');
    t.ok(/SPRING PRACTICE/.test(home), 'the offseason desk should offer the spring game');
    t.ok(/HEISMAN WATCH/.test(home), 'the home desk should carry the Heisman watch panel');
    const sched = x30SchedHtml(W);
    t.ok(/12-TEAM COLLEGE FOOTBALL PLAYOFF/.test(sched), 'the schedule tab should draw the 12-team bracket');
    x94Spring();
    t.ok(!!M && !!M.opts && M.opts.exhibition === true && M.opts.x30 === true && M.opts.qlen === 120, 'the spring game did not start a college exhibition match');
  } finally {
    await sleep(1300);
    hx.close();
  }
});

test('v152 every college school has a stadium tradition on its game card', async (t) => {
  const W = x30NewWorld(2029);
  const missing = [];
  for (const s of W.schools) { const tr = X92_T[s.abbr]; if (!tr || !tr.pre) missing.push(s.abbr); }
  t.ok(missing.length === 0, 'schools without a tradition entry: ' + missing.join(','));
  W.user = 3; W.week = 1; W.phase = 'regular';
  const g = { h: 3, a: W.schools.find(s => s.id !== 3).id };
  W.sched[0] = [g];
  const card = x30GameCard(W, g);
  const tr = X92_T[W.schools[3].abbr];
  t.ok(/TRADITION:/.test(card), 'the game card should show the home stadium tradition');
  t.ok(card.indexOf(tr.n) >= 0, 'the card should name ' + tr.n);
  t.ok(card.indexOf(tr.pre.toLowerCase()) >= 0, 'the card should describe ' + tr.n);
});

test('v152 senior day tags the last home game of the year', async (t) => {
  const W = x30NewWorld(2030);
  W.phase = 'regular'; W.week = 10; W.user = 3;
  W.sched[9] = [{ h: 3, a: 4 }];
  W.sched[10] = [{ h: 5, a: 3 }];
  W.sched[11] = [{ h: 6, a: 7 }];
  t.ok(x94SeniorDay(W) === true, 'the last home game of the year should be senior day');
  const card = x30GameCard(W, W.sched[9][0]);
  t.ok(/SENIOR DAY/.test(card), 'the game card should tag senior day');
  W.sched[11] = [{ h: 3, a: 8 }];
  t.ok(x94SeniorDay(W) === false, 'a later home game should cancel senior day');
});

test('v152 a college kickoff wires traditions, cause weeks, the referee mic and Next Gen Stats', async (t) => {
  GSET.x90ngs = true;
  await hx.start('college');
  try {
    t.ok(!!M && !!M.opts && M.opts.x30 === true, 'the college match should start with the x30 opts');
    const abbr = M.T.home.team.abbr;
    t.ok(!!X92_T[abbr], 'the home school should have a tradition entry (' + abbr + ')');
    t.ok(!!M.x92 && M.x92.abbr === abbr && !!M.x92.t, 'the stadium traditions engine did not load for ' + abbr);
    const ck = x93Cause();
    t.ok(ck ? M.x93cause === ck : M.x93cause == null, 'the cause-week skin did not match the calendar (' + M.x93cause + ' vs ' + ck + ')');
    M.x88penPending = 'FLAG';
    queueBanner('FLAG', 'HOLDING', 2);
    t.ok(!!M.x88mic && M.x88mic.txt === 'FLAG', 'the referee mic did not announce the penalty');
    t.ok(M.x88penPending === null, 'the penalty announcement marker was not cleared');
    queueBanner('UNDER REVIEW', 'REVIEWING THE SPOT', 2);
    const underHood = [M.banner].concat(M.bannerQ || []).filter(Boolean).some(b => /UNDER THE HOOD/.test(b.text || ''));
    t.ok(underHood, 'the replay review banner did not use the referee language');
    const keys = SETTING_ROWS.map(r => r[0]);
    for (const k of ['x89onside', 'x90ngs', 'x93cause', 'x93alt', 'x93caps']) t.ok(keys.indexOf(k) >= 0, 'the options menu is missing the ' + k + ' setting');
    t.ok(GSET.x89onside === 'auto' || GSET.x89onside === 'anytime', 'the onside-kick setting is not a known value (' + GSET.x89onside + ')');
    let found = false;
    for (let f = 0; f < 40000; f += 10) {
      hx.tick(10);
      if ((M.x62log || []).some(c => c.kind === 'ngs')) { found = true; break; }
      if (M.phase === 'final') break;
      if (f % 60 === 0) { hx.clickThrough(); await sleep(1); }
    }
    t.ok(found, 'no Next Gen Stats card was logged during a full college match');
  } finally {
    hx.close();
  }
});
