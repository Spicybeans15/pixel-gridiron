// V153: the Madden 27 / College Football 27 pack — personas, negotiation meters,
// wear and tear, free agent frenzy, camp battles, the draft ticker, commissioner
// rules, the studio host, the coach agenda, ability tiers, the trophy grid,
// broadcast packages and the frame-steppable replay.
test('v153 every new option is in the settings menu', async (t) => {
  const keys = SETTING_ROWS.map(r => r[0]);
  const want = ['x94persona', 'x94meters', 'x94wear', 'x94frenzy', 'x94battles', 'x95host', 'x95trophy', 'x95replay', 'x95pkg', 'x95tier', 'x95agenda'];
  for (const k of want) t.ok(keys.indexOf(k) >= 0, 'the options menu is missing the ' + k + ' setting');
});

test('v153 personality tags colour morale and stick to the player', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague();
  const p = L.teams[L.user].roster[0];
  delete p.tag; p.pers = 'Diva';
  const a = xA4Tag(p), b = xA4Tag(p);
  t.ok(a === b, 'a player should keep the same persona tag (got ' + a + ' then ' + b + ')');
  t.ok(p.tag === a, 'the tag should be written back onto the player');
  const known = ['IRONMAN', 'PRIMADONNA', 'MENTOR', 'GRINDER', 'CLUTCH', 'VOLATILE', 'CLASS ACT'];
  t.ok(known.indexOf(a) >= 0, 'unknown persona tag ' + a);
  p.tag = 'GRINDER';
  const f = moraleFactors(p, L.teams[L.user]);
  t.ok(Array.isArray(f) && f.some(x => x && x.kind === 'tag' && x.d > 0), 'the GRINDER tag should add a positive morale factor');
  GSET.x94persona = false;
  const off = moraleFactors(p, L.teams[L.user]);
  t.ok(!off.some(x => x && x.kind === 'tag'), 'turning personas off should stop the tag factors');
  GSET.x94persona = true;
});

test('v153 wear and tear adds up, rest brings it back down and patience recovers', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague();
  const team = L.teams[L.user];
  const p = team.roster.filter(x => x.pos === 'RB')[0] || team.roster[0];
  p.inj = null; p.onPS = 0; p.onIR = 0; p.rest = 0; p.age = 25; p.wear = 0;
  xA4WeekAfter();
  t.ok(p.wear >= 8 && p.wear <= 11, 'an RB week at 0 wear should climb into 8-11 (got ' + p.wear + ')');
  p.wear = 60; p.rest = 1;
  xA4WeekAfter();
  t.ok(p.wear === 38, 'a rest week should cut 22 wear (got ' + p.wear + ')');
  t.ok(!p.rest, 'the rest flag should clear after the week');
  p.wear = 50; p.onPS = 1;
  xA4WeekAfter();
  t.ok(p.wear === 44, 'the practice squad should cool by 6 (got ' + p.wear + ')');
  p.onPS = 0; p.wear = 50; p.inj = 'KNEE';
  xA4WeekAfter();
  t.ok(p.wear === 50, 'injured players should not add wear (got ' + p.wear + ')');
  p.inj = null;
  p.wear = 20; p.x94pat = 40; p.x94cool = 'stale';
  xA4WeekAfter();
  t.ok(p.x94pat === 60, 'patience should recover by 20 each week (got ' + p.x94pat + ')');
  t.ok(p.x94cool == null, 'a stale patience cooldown should clear');
  p.x94pat = 140; t.ok(xA4Pat(p) === 100, 'patience should clamp at 100');
  p.x94pat = -5; t.ok(xA4Pat(p) === 0, 'patience should clamp at 0');
  p.x94pat = 100;
});

test('v153 free agency shows visible bidding rounds and the draft has a ticker', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague();
  t.ok(L.fa.length > 0, 'a new league should open with free agents on the market');
  L.phase = 'fa'; L.faDay = 0;
  const r1 = xA4FrenzyHtml();
  t.ok(/FREE AGENT FRENZY/.test(r1) && /ROUND 1 OF 3/.test(r1), 'the frenzy panel should open on round 1');
  t.ok(/RUN BIDDING ROUND/.test(r1), 'round 1 should offer the run-round button');
  t.ok(r1.indexOf('OVR') >= 0, 'the frenzy panel should list players and their value');
  t.ok(!/\$0(\.0)?M/.test(r1), 'free agent values should not render as zero');
  L.faDay = 2;
  const r3 = xA4FrenzyHtml();
  t.ok(/Final round/.test(r3), 'the third round should read as the final round');
  t.ok(r3.indexOf('RUN BIDDING ROUND') < 0, 'the final round should not offer another bidding round');
  L.phase = 'regular'; L.faDay = 0;
  t.ok(xA4FrenzyHtml() === '', 'frenzy should stay hidden outside free agency');
  L.draft = { log: [{ pick: 1, round: 1, tid: 0, txt: 'R1 #1 BUF: JOE SMITH' }, { pick: 2, round: 1, tid: 1, txt: 'R1 #2 MIA: CARL JONES' }] };
  const tk = xA4TickerHtml(L);
  t.ok(/THE PICK IS IN/.test(tk), 'the draft ticker should show its label');
  t.ok(tk.indexOf('JOE SMITH') >= 0 && tk.indexOf('R1 #1') < 0, 'ticker chips should carry the player but not the pick tag');
  t.ok(tk.indexOf('[object Object]') < 0, 'ticker chips should render the log text, not stringify the log entry');
  L.draft = null;
  t.ok(xA4TickerHtml(L) === '', 'no draft log means no ticker');
});

test('v153 camp battles pair up close starters', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague();
  const team = L.teams[L.user];
  // depth() ranks by OVR, so equalize the two best linemen — roster order is random.
  const ol = team.roster.filter(x => x.pos === 'OL').sort((a, b) => b.ovr - a.ovr);
  t.ok(ol.length >= 2, 'a team should carry at least two linemen');
  ol[0].inj = null; ol[0].onPS = 0; ol[0].onIR = 0;
  ol[1].inj = null; ol[1].onPS = 0; ol[1].onIR = 0;
  ol[1].ovr = ol[0].ovr;
  delete team.x94battle;
  const pairs = xA4BattlePairs(team);
  const olp = pairs.filter(x => x.pos === 'OL')[0];
  t.ok(!!olp, 'two linemen within 6 OVR should form a battle');
  t.ok(!!olp.a && !!olp.b && Math.abs(olp.a.ovr - olp.b.ovr) <= 6, 'a battle should pair the two closest starters');
  const html = xA4BattleHtml(team);
  t.ok(/POSITION BATTLES/.test(html) && /data-act="xA4Battle"/.test(html), 'the camp modal should draw the battle panel');
  team.x94battle[olp.pos] = olp.key;
  t.ok(!xA4BattlePairs(team).some(x => x.pos === 'OL'), 'a settled battle should not run twice in the same camp');
  delete team.x94battle;
});

test('v153 commissioner rules gate injuries, NIL and the portal', async (t) => {
  hx.stubSaves();
  const W = x30NewWorld(2026);
  x30StartCoach(W, 3);
  const c = xA4Comm(W);
  t.ok(c && c.inj === 1 && c.nil === 1 && c.portal === 1, 'commissioner rules should default to everything on');
  const html = x44LeagueHtml(W);
  t.ok(/COMMISSIONER RULES/.test(html), 'the conference editor should carry the commissioner panel');
  t.ok(/data-act="xA4Comm"/.test(html), 'the commissioner panel should wire its toggles');
  W.comm.portal = 0; delete W.portal;
  x33PortalInit(W);
  t.ok(W.portal && W.portal.closed === 1 && W.portal.list.length === 0, 'turning the portal off should keep it shut with an empty list');
});

test('v153 the studio host recaps the week and the agenda spends staff energy', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague();
  const team = L.teams[L.user];
  L.phase = 'regular'; L.week = 5;
  L.news = ['BIG ROAD WIN IN SEATTLE', 'LINEBACKER SIGNS EXTENSION', 'ROOKIE TAKES FIRST TEAM REPS'];
  x95Recap();
  t.ok(L.x95recap && L.x95recap.week === 4, 'the recap should cover the week that just finished (got ' + (L.x95recap && L.x95recap.week) + ')');
  t.ok(!!L.x95recap.host, 'the recap needs a named host');
  t.ok(L.x95recap.lines.length === 3, 'the host should read the three freshest stories');
  const studio = x95StudioHtml();
  t.ok(/STUDIO/.test(studio) && studio.indexOf(L.x95recap.host) >= 0, 'the hub should show the studio segment with its host');
  L.x95hide = L.x95recap.season + '-' + L.x95recap.week;
  t.ok(x95StudioHtml() === '', 'a dismissed recap should stay hidden for that week');
  delete L.x95hide;
  L.phase = 'draft';
  t.ok(x95StudioHtml() === '', 'the studio should not run outside the season');
  L.phase = 'regular';
  team.w = 5; team.l = 1; L.week = 1; delete L.x95ag;
  const A = x95AgendaEnsure();
  t.ok(A && A.trust === 66, 'trust should be 45 + 5 per win - 4 per loss (got ' + (A && A.trust) + ')');
  t.ok(A.pool === 3, '66 trust should grant 3 actions (got ' + (A && A.pool) + ')');
  const ag = x95AgendaHtml();
  t.ok(/COACHING AGENDA/.test(ag) && /3 ACTIONS LEFT/.test(ag), 'the agenda should show its remaining pips');
  const p = team.roster[0]; p.wear = 50; p.inj = null; p.onIR = 0;
  x95AgendaDo('recover');
  t.ok(p.wear === 35, 'a recovery day should cut 15 wear (got ' + p.wear + ')');
  t.ok(A.used === 1, 'spending an action should use a pip');
  t.ok(/2 ACTIONS LEFT/.test(x95AgendaHtml()), 'the agenda should count down after an action');
  L.week = 2;
  t.ok(x95AgendaEnsure().used === 0, 'a new week should refill the agenda');
});

test('v153 ability tiers, the trophy grid and broadcast packages', async (t) => {
  hx.stubSaves();
  t.ok(x95Tier(95).k === 'ELITE' && x95Tier(95).c === 'elite', '90+ should be Elite');
  t.ok(x95Tier(84).k === 'GOLD', '80-89 should be Gold');
  t.ok(x95Tier(73).k === 'SILVER', '70-79 should be Silver');
  t.ok(x95Tier(60).k === 'BRONZE', 'under 70 should be Bronze');
  const grid = x95TrophyGrid({ w: 10, titles: 1, pyds: 6000, ryds: 0, sacks: 0, ints: 0, td: 0, daily: 0, best: 0 });
  t.ok(/TROPHY GRID 4\/14/.test(grid), 'ten wins, a title and 5,000 pass yards should unlock 4 milestones');
  t.ok(/UNLOCKED/.test(grid) && /LOCKED/.test(grid), 'the grid should mix unlocked and locked milestones');
  const W = x30NewWorld(2026);
  const savedW = X30UI.W;
  X30UI.W = W;
  W.phase = 'regular'; W.week = 1; W.cfpOn = false;
  t.ok(x95PackageFor({ x30: true }) === 'KICKOFF WEEKEND', 'college week 1 should be Kickoff Weekend');
  W.week = 13;
  t.ok(x95PackageFor({ x30: true }) === 'RIVALRY WEEK', 'college week 13 is rivalry week');
  W.phase = 'cfp';
  t.ok(x95PackageFor({ x30: true }) === 'COLLEGE FOOTBALL PLAYOFF', 'the CFP should get its own package');
  X30UI.W = savedW;
  const L = hx.newLeague();
  L.phase = 'regular'; L.week = 1;
  t.ok(x95PackageFor({ franchise: true }) === 'KICKOFF CLASSIC', 'pro week 1 should be the Kickoff Classic');
  L.week = 12;
  t.ok(x95PackageFor({ franchise: true }) === 'THANKSGIVING WEEK', 'pro week 12 is Thanksgiving week');
  L.phase = 'playoffs';
  t.ok(x95PackageFor({ franchise: true }) === 'PLAYOFF FOOTBALL', 'the playoffs should get their own package');
  L.phase = 'regular'; L.week = 21;
  t.ok(x95PackageFor({ franchise: true }) === 'SUPER BOWL SUNDAY', 'the final week should be Super Bowl Sunday');
  t.ok(x95PackageFor({ exhibition: true }) == null, 'exhibitions should not carry a package');
});

test('v153 the alert stack caps, folds repeats and clears for blocking panels', async (t) => {
  hx.stubSaves();
  const box = document.getElementById('galerts');
  const fin = document.getElementById('final');
  const pause = document.getElementById('pauseOv');
  const hadM = typeof M !== 'undefined' && !!M;
  const ph = hadM ? M.phase : null;
  const finOn = fin.classList.contains('on');
  const pauseOn = pause.classList.contains('on');
  fin.classList.remove('on'); pause.classList.remove('on');
  if (hadM) M.phase = 'playcall';
  box.innerHTML = '';
  for (let i = 0; i < 6; i++) gameAlert({ good: true, txt: 'ALERT ' + i });
  t.ok(box.children.length === 3, 'six alerts should leave three on screen (got ' + box.children.length + ')');
  t.ok(box.textContent.indexOf('ALERT 0') < 0 && box.textContent.indexOf('ALERT 5') >= 0, 'the oldest alerts should drop first');
  gameAlert({ good: true, txt: 'ALERT 4' });
  t.ok((box.textContent.match(/ALERT 4/g) || []).length === 1, 'a repeated alert should replace its older copy');
  box.innerHTML = '';
  fin.classList.add('on');
  gameAlert({ good: true, txt: 'OVER FINAL' });
  t.ok(box.children.length === 0, 'no alert should cover the final panel');
  fin.classList.remove('on');
  box.innerHTML = '';
  gameAlert('NO PAUSES LEFT');
  t.ok(box.textContent.indexOf('NO PAUSES LEFT') >= 0 && box.textContent.indexOf('undefined') < 0, 'a plain-string alert should render its text');
  if (hadM) M.alerts = [{ txt: 'STALE' }];
  x96ClearAlerts();
  t.ok(box.children.length === 0 && (!hadM || M.alerts.length === 0), 'clearing should empty both the stack and the queue');
  t.ok(GameUI.showFinal.x96 === true && GameUI.showHalftime.x96 === true, 'the final and halftime screens should be wrapped to clear alerts');
  box.innerHTML = '';
  if (hadM) M.phase = ph;
  if (finOn) fin.classList.add('on');
  if (pauseOn) pause.classList.add('on');
});
