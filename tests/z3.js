// v1.27: the 400M cap carries into next season; a career QB only controls himself
test('next season keeps the 400M cap', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague(); L.commish = null;
  t.ok(capFor(L.season + 1) === 400, 'next cap ' + capFor(L.season + 1));
  L.cap = CAP_START; x75CapFix(L);
  t.ok(L.cap === 400, 'a rolled-over league stayed at ' + L.cap);
  L.commish = { cap: 350 }; t.ok(capFor(L.season + 1) === 350, 'commissioner cap ignored');
  showTitle();
});
// a career QB snaps the ball himself: tick frames, snapping when it is his turn
async function z3Snap() {
  for (let k = 0; k < 40000; k++) {
    if (M.phase === 'presnap' && offC().isUser && (M.presnapT || 0) > 0.6) { try { snapBall(); } catch (e) { } }
    hx.tick(1);
    if (M.phase === 'live' && M.play && !M.play.kick && M.play.t < 0.05) {
      const me = M.ents.find(e => e.p && e.p.id === M.opts.lockPid); if (me && me.side === 'off') return me;
    }
    if (k % 10 === 0) hx.clickThrough();
    if (M.phase === 'final') return null;
    if (k % 200 === 0) await new Promise(r => setTimeout(r, 0));
  }
  return null;
}
async function z3QB() {
  const C = await hx.mkCareer('QB');
  x30Kickoff(C.W, x30UserGame(C.W), 'full', () => { });
  return C;
}
test('career QB: no control of the runner after a handoff', async (t) => {
  await z3QB();
  const me = await z3Snap();
  t.ok(me && me.pos === 'QB', 'no QB snap');
  if (!me) return hx.close();
  const rb = M.ents.find(e => e.team.isUser && e.side === 'off' && e !== me && e.p && e.p.pos !== 'OL');
  M.ball.holder = rb; M.ball.state = 'held';
  hx.tick(1);
  t.ok(M.ctrlEnt !== rb, 'still controlling ' + (rb && rb.pos));
  const opp = M.ents.find(e => !e.team.isUser && !e.fall);
  M.ball.holder = opp; hx.tick(1);
  t.ok(M.ctrlEnt === me || me.fall, 'QB cannot chase after a turnover');
  hx.close();
});
test('career QB: the CPU times the receiver jump', async (t) => {
  await z3QB();
  const me = await z3Snap(); if (!me) { t.ok(false, 'no QB snap'); return hx.close(); }
  const wr = M.ents.find(e => e.team.isUser && e.side === 'off' && e !== me && e.p && /WR|TE|RB/.test(e.p.pos));
  const B = M.ball; B.state = 'air'; B.holder = null; B.target = wr; B.tx = wr.x; B.ty = wr.y; B.T = 1; B.t = 0.84; M.play.passer = M.play.passer || me;
  t.ok(!x12JumpOffCand(), 'the J meter still shows for a teammate');
  x75AutoJump();
  t.ok(M.play.x12jump && M.play.x12jump.e === wr && M.play.x12jump.off, 'the CPU did not jump');
  hx.close();
});
test('career: the CPU times the kick-block jump', async (t) => {
  await z3QB(); await z3Snap();
  const K = {}; M.poss = other(userSide());
  x75KickJump(K);
  t.ok(['perfect', 'good', 'early'].includes(K.x19J), 'no jump: ' + K.x19J);
  hx.close();
});
test('career QB: the coach makes the 4th-down call', async (t) => {
  await z3QB(); const me = await z3Snap(); if (!me) { t.ok(false, 'no QB snap'); return hx.close(); }
  M.play = null; M.ball = null; M.poss = userSide(); M.qtr = 1; M.clock = 600; M.down = 4; M.togo = 12; M.los = 20; M.twoPt = false;
  toPlaycall();
  t.ok(!document.querySelector('#pc.on .fourth'), 'the 4th-down panel was shown');
  t.ok(/PUNT/.test((document.getElementById('x34call') || {}).textContent || ''), 'no coach punt call');
  hx.close();
});
test('career: the coach decides penalties, icing and challenges', async (t) => {
  await z3QB(); const me = await z3Snap(); if (!me) { t.ok(false, 'no QB snap'); return hx.close(); }
  // penalty on the other team: the coach accepts or declines
  const rp = resolvePenalty; let dec = null; resolvePenalty = a => { dec = a; };
  try { M.play.result = { kind: 'tackle', spot: M.los + 2 }; GameUI.showPenalty({ on: other(userSide()), k: 'hold', txt: 'HOLDING' }, { y: 10, los: M.los, down: 1, togo: 10 }, ''); }
  finally { resolvePenalty = rp; }
  t.ok(dec !== null, 'the penalty choice was left to the player');
  // icing the kicker
  GameUI.choice('<div class="f-opts"><button class="fopt" data-act="x19Ice" data-y="1">ICE</button><button class="fopt" data-act="x19Ice" data-y="0">NO</button></div>');
  M.phase = 'decide'; const iced = x75CoachIce();
  t.ok(iced !== null && M.phase !== 'decide', 'the ice choice was left to the player');
  // challenge flags
  const rc = xChallenge; let thrown = 0; xChallenge = () => { thrown++; M.xChal = null; };
  try {
    M.phase = 'playcall'; M.poss = userSide(); M.down = 1; M.xChalLeft = 2; M.T[userSide()].to = 3;
    M.xChal = { side: 'off', need: M.los + 1, pre: { down: 3 }, p: 0.2, short: -0.6 }; GameUI.showPlaycall();
    t.ok(!document.querySelector('#pc .xchal') && thrown === 0, 'a long-shot challenge: shown ' + !!document.querySelector('#pc .xchal') + ' thrown ' + thrown);
    M.xChal = { side: 'off', need: M.los + 1, pre: { down: 3 }, p: 0.55, short: -0.05 }; GameUI.showPlaycall();
    t.ok(thrown === 1, 'a good challenge was not thrown');
  } finally { xChallenge = rc; M.xChal = null; }
  hx.close();
});
