// =====================================================================
// extras59: CAREER MODE, you really play your position
// With Player Lock on, your athlete no longer plays himself:
// - after the snap he only moves when you move him (no autopilot), for every position
// - receivers and backs run their own routes (a dotted guide shows the play's route)
//   and SPACE calls for the ball: the QB throws it if you're open
// - blockers (linemen, and anyone blocking on a run) steer into a defender to lock on,
//   and SPACE while blocking is a timing meter that drives him back or pancakes him
// - defenders keep their moves (shed, jump, swat, strip, dive), now with nobody else steering
// The game still runs the handoff exchange, and steers a receiver to a ball thrown his way
// when you aren't steering.
// =====================================================================
'use strict';
const X59_BLK = ['ol', 'pp', 'blk', 'x9trail'];
const X59_JOG = 0.55; // route assist: how fast an unsteered receiver jogs his route
function x59Me() { return M && M.opts && M.opts.lockPid && M.ents ? M.ents.find(e => e.p && e.p.id === M.opts.lockPid && e.team && e.team.isUser) || null : null; }
function x59CarrierActive(P) { return P.carrier && P.carrier.side === 'off' && (P.carrier !== P.qb || P.qbRan || P.isRun); }
// is he blocking on this snap (a lineman, a back in pass protection, or anyone once the ball is past the line)?
function x59Blocker(e, P) { return X59_BLK.includes(e.role) || (e.role === 'route' && x59CarrierActive(P) && P.carrier !== e); }

// which offensive snaps are yours to steer (called by the engine)
function lockOffCtrl(lock, P, B) {
  if (lock === B.holder) return true;
  if (lock === P.qb) return false;
  if (P.isRun && lock === P.runner && !P.carrier) return false; // the handoff exchange runs itself
  if (lock.role === 'qbhand' || lock.role === 'fake' || lock.role === 'runner') return false;
  return X59_BLK.includes(lock.role) || lock.role === 'route';
}
// your athlete with no input this frame (called by the engine): he stays put instead of playing himself
function lockIdle(e, P) {
  const B = M.ball;
  if (P.kick && e !== B.holder) return false;
  // a ball thrown to you: he tracks it in if you aren't steering
  if (B.state === 'air' && e.side === 'off' && (B.target === e || B.tipped)) return false;
  // light assist: a receiver you aren't steering jogs his route (steer to run it at full speed)
  // (once you've steered him well off it, he waits for you instead of jogging back to it)
  if (e.side === 'off' && e.role === 'route' && e !== B.holder && !x59CarrierActive(P) && B.state !== 'air') {
    const nx = e.pts && e.pts[e.ri], off = e.x59steer === P && nx && Math.hypot(nx.x - e.x, nx.y - e.y) > 4;
    if (!off) { runRoute(e); e.mul = X59_JOG; return true; }
  }
  e.dvx = 0; e.dvy = 0; e.mul = 1;
  if (e === B.holder) e.pose = 'carry';
  else if (e.side === 'off' && x59Blocker(e, P)) e.pose = 'block';
  return true;
}

// ---------------------------------------------------------------------
// controls: SPACE calls for the ball (routes) or drives your man (blocking)
// ---------------------------------------------------------------------
const _x59Up = updatePlay;
updatePlay = function (dt) {
  try { x59Pre(dt); } catch (e) { console.warn('x59', e); }
  return _x59Up.apply(this, arguments);
};
function x59Pre(dt) {
  const P = M.play, B = M.ball;
  if (!P || !B || !M.opts || !M.opts.lockPid || P.kick) return;
  const me = x59Me(); if (!me) return;
  if (me.x59cd > 0) me.x59cd -= dt;
  if (M.phase === 'live' && (KEYS.ArrowRight || KEYS.ArrowLeft || KEYS.ArrowUp || KEYS.ArrowDown || KEYS.w || KEYS.a || KEYS.s || KEYS.d || KEYS.W || KEYS.A || KEYS.S || KEYS.D || PTR.down)) me.x59steer = P;
  // the throw you called for leaves the QB's hand a beat later
  if (P.x59Q && !P.over && P.t >= P.x59Q.at) {
    const q = P.x59Q; P.x59Q = null;
    if (B.holder === P.qb && B.state === 'held' && !P.qbRan && !P.windup && !me.fall && !me.eng) { P.x59Called = true; throwTo(P.qb, me, q.lob ? 'lob' : 'bullet'); }
  }
  if (P.over || M.phase !== 'live' || me.side !== 'off' || me === B.holder || me === P.qb) return;
  if (!KEYS[' ']) return;
  KEYS[' '] = false;
  if (me.fall) return;
  if (me.eng) return x59Drive(me, P);
  if (!P.isRun && me.role === 'route' && !x59CarrierActive(P)) return x59Call(me, P);
}
// how open you are: the nearest defender, a moment from now
function x59Sep(me) {
  let nd = 99;
  const ax = me.x + me.vx * 0.3, ay = me.y + me.vy * 0.3;
  for (const d of M.ents) { if (d.side !== 'def' || d.fall || d.eng) continue; const q = Math.hypot(d.x + d.vx * 0.3 - ax, d.y + d.vy * 0.3 - ay); if (q < nd) nd = q; }
  return nd;
}
function x59Say(e, txt, dur) { try { if (typeof x9Say === 'function') x9Say(e, txt, dur || 0.9); } catch (er) { } }
function x59Call(me, P) {
  const B = M.ball;
  if (me.x59cd > 0) return;
  me.x59cd = 0.8;
  x59Say(me, pick(["I'M OPEN!", 'HERE! HERE!', 'BALL! BALL!', 'THROW IT!']));
  if (!(B.holder === P.qb && B.state === 'held' && !P.qbRan && !P.windup)) { floatText(me.x, me.y - 1, 'TOO LATE', '#9a9ab0'); return; }
  if (P.t < 0.45) { floatText(me.x, me.y - 1, 'NOT YET', '#9a9ab0'); return; }
  const sep = x59Sep(me), awr = A(P.qb, 'awr');
  const pOpen = sep > 3.2 ? 1 : sep > 1.7 ? clamp(0.72 + (awr - 70) * 0.006, 0.55, 0.92) : sep > 1.0 ? 0.22 : 0.04;
  if (rnd() < pOpen) {
    const deep = me.x - P.qb.x > 16;
    P.x59Q = { at: P.t + 0.15, lob: deep && sep < 3.2 };
    floatText(P.qb.x, P.qb.y - 1, 'QB SEES YOU', '#7dff7d');
  } else {
    floatText(me.x, me.y - 1, 'COVERED', '#ff6060');
    x59Say(P.qb, pick(["YOU'RE COVERED!", 'GET OPEN FIRST!', 'NOT THERE!']), 1);
  }
}
// the drive-block meter: a white mark swings across, green in the middle
function x59Meter(u) {
  if (!u.x59R) u.x59R = { t0: M.time };
  const per = 1.0, ph = ((M.time - u.x59R.t0) / per) % 1, pos = ph < 0.5 ? ph * 2 : 2 - ph * 2;
  const w = clamp(0.18 + (A(u, 'blk') - 65) * 0.003, 0.12, 0.36);
  return { pos, w, c: 0.5 };
}
function x59Drive(me, P) {
  if (me.x59cd > 0) return;
  const d = me.eng; if (!d) return;
  const R = x59Meter(me), hit = Math.abs(R.pos - R.c) <= R.w / 2 + 0.02;
  if (!hit) { me.x59cd = 0.8; me.engT = (me.engT || 0) + 0.5; floatText(me.x, me.y, 'SLIPPED', '#9a9ab0'); return; }
  me.x59cd = 1.0; me.x59R = null;
  const pPan = clamp(0.3 + ((A(me, 'blk') + A(me, 'str')) / 2 - (A(d, 'str') + A(d, 'prs')) / 2) * 0.012, 0.12, 0.7);
  if (rnd() < pPan) {
    breakPair(me, d, false);
    d.fall = -1; d.fallT = 0; d.getUp = true; d.stun = Math.max(d.stun || 0, 1); d.shedCD = 1.6;
    P.x59pan = (P.x59pan || 0) + 1; M.x59pan = (M.x59pan || 0) + 1;
    floatText(me.x, me.y - 1, 'PANCAKE!', '#ffd000');
    x59Say(me, pick(['SIT DOWN!', 'PANCAKES ARE SERVED!', 'STAY DOWN!']), 1.1);
    try { SFX.noise(0.1, 0.12); } catch (e) { }
  } else {
    // he wins the rep: the block holds longer, and on a run he moves his man off the ball
    me.engT = Math.max(0, (me.engT || 0) - 1.2);
    if (P.isRun || x59CarrierActive(P)) { me.x += 0.6; }
    floatText(me.x, me.y - 1, 'DRIVE!', '#7dff7d');
    try { SFX.noise(0.05, 0.06); } catch (e) { }
  }
}
// a blocker you steer locks on to the first defender he runs into
const _x59Eng = updateEngagements;
updateEngagements = function (dt) {
  try { x59Contact(); } catch (e) { console.warn('x59 eng', e); }
  return _x59Eng.apply(this, arguments);
};
function x59Contact() {
  const P = M.play, B = M.ball, me = M.ctrlEnt;
  if (!P || P.over || P.kick || !M.opts || !M.opts.lockPid || !me || me.side !== 'off' || me.eng || me.fall || me === B.holder || B.state === 'air') return;
  if (!x59Blocker(me, P)) return;
  let best = null, bd = 1.1;
  for (const d of M.ents) {
    if (d.side !== 'def' || d.eng || d.fall || (d.shedCD || 0) > 0 || d === B.holder) continue;
    const q = dist(me, d); if (q < bd) { bd = q; best = d; }
  }
  if (best) { engage(me, best); me.x59R = null; }
}
// ---------------------------------------------------------------------
// what you see: your route, your man to block, the drive meter, the open tag
// ---------------------------------------------------------------------
const _x59Cam = camPost;
camPost = function (ctx) {
  try { x59Draw(ctx); } catch (e) { console.warn('x59 draw', e); }
  return _x59Cam.apply(this, arguments);
};
function x59Draw(ctx) {
  if (!M || !M.opts || !M.opts.lockPid || !M.play || M.play.kick || M.replay) return;
  const P = M.play, B = M.ball, me = x59Me();
  if (!me || me === P.qb || me.side !== 'off') return;
  const live = M.phase === 'live' && !P.over;
  if (M.phase !== 'presnap' && !live) return;
  // the play's route for you, as yellow dots
  if (me.role === 'route' && me.pts && me.pts.length && (M.phase === 'presnap' || (B.state === 'held' && B.holder === P.qb && !x59CarrierActive(P)))) {
    let ax = me.x, ay = me.y;
    ctx.fillStyle = 'rgba(255,224,0,0.75)';
    for (let i = me.ri || 0; i < me.pts.length; i++) {
      const b = me.pts[i], dd = Math.hypot(b.x - ax, b.y - ay), n = Math.max(1, Math.floor(dd / 1.1));
      for (let k = 1; k <= n; k++) { const x = ax + (b.x - ax) * k / n, y = ay + (b.y - ay) * k / n; ctx.fillRect(sx(x, M.camX) - 1, sy(y) - 1, 2, 2); }
      ax = b.x; ay = b.y;
    }
    if (live && !P.isRun) {
      const s = x59Sep(me), col = s > 3.2 ? '#62ff8a' : s > 1.7 ? '#ffd000' : '#ff5a6a';
      const X = sx(me.x, M.camX), Y = sy(me.y) - 32;
      ctx.fillStyle = '#120e1e'; ctx.fillRect(X - 22, Y - 1, 45, 7);
      drawText(ctx, 'SPACE: BALL', X + 1, Y, 1, col, 'center');
    }
  }
  if (!live) return;
  // blocking: the drive meter while engaged, or the nearest man to pick up
  if (x59Blocker(me, P) && B.state !== 'air') {
    if (me.eng) {
      const R = x59Meter(me), X = Math.round(sx(me.x, M.camX)) - 12, Y = Math.round(sy(me.y)) - 33;
      ctx.fillStyle = '#120e1e'; ctx.fillRect(X - 1, Y - 1, 26, 6);
      ctx.fillStyle = me.x59cd > 0 ? '#3a3450' : '#5a5478'; ctx.fillRect(X, Y, 24, 4);
      ctx.fillStyle = me.x59cd > 0 ? '#3f6a48' : '#62ff8a'; ctx.fillRect(X + Math.round((R.c - R.w / 2) * 24), Y, Math.max(2, Math.round(R.w * 24)), 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(X + Math.round(R.pos * 23), Y - 1, 1, 6);
    } else {
      let best = null, bd = 8;
      for (const d of M.ents) { if (d.side !== 'def' || d.eng || d.fall || d === B.holder) continue; const q = dist(me, d); if (q < bd) { bd = q; best = d; } }
      if (best) {
        const X = sx(best.x, M.camX), Y = sy(best.y) - 30;
        ctx.fillStyle = '#120e1e'; ctx.fillRect(X - 12, Y - 1, 25, 7);
        drawText(ctx, 'BLOCK', X + 1, Y, 1, '#ffd000', 'center');
      }
    }
  }
}

// ---------------------------------------------------------------------
// hints along the bottom
// ---------------------------------------------------------------------
const _x59Hint = x9Hint;
x9Hint = function (h) {
  h = _x59Hint.apply(this, arguments);
  try {
    if (!M || !M.opts || !M.opts.lockPid || !M.play || M.play.kick || M.phase !== 'live' || M.play.over) return h;
    const P = M.play, B = M.ball, me = x59Me();
    if (!me || me === P.qb || me === B.holder) return h;
    if (me.side === 'off') {
      if (me.fall) return 'YOU\'RE DOWN… GET BACK UP';
      if (me.eng) return 'BLOCKING: SPACE WHEN THE WHITE MARK HITS GREEN TO DRIVE HIM (OR PANCAKE HIM)';
      if (B.state === 'air') return B.target === me ? 'THE BALL IS COMING TO YOU: GET UNDER IT · J HIGH POINT' : 'BALL IN THE AIR… GET DOWNFIELD AND BLOCK';
      if (x59Blocker(me, P)) return 'ARROWS: GET IN FRONT OF A DEFENDER TO BLOCK HIM · Z SPRINT';
      if (P.isRun && me === P.runner) return 'TAKE THE HANDOFF…';
      if (me.role === 'route') return 'HE JOGS THE YELLOW ROUTE · ARROWS: RUN IT FULL SPEED OR BREAK OFF · Z SPRINT · SPACE: CALL FOR THE BALL';
      return 'ARROWS: MOVE · Z SPRINT';
    }
    if (me.eng) return 'BLOCKED: PRESS SPACE WHEN THE WHITE MARK HITS GREEN TO SHED HIM';
    return 'ARROWS: YOU MOVE ONLY WHEN YOU STEER · Z SPRINT · J JUMP · K SWAT · B STRIP · V DIVE TACKLE';
  } catch (e) { return h; }
};

// ---------------------------------------------------------------------
// the Player Lock note on the career screens
// ---------------------------------------------------------------------
const X59_HOW = {
  QB: 'You drop back and throw, and call plays as the coach trusts you more.',
  RB: 'Take the handoff and run it yourself. On passes, he jogs his route until you steer (SPACE calls for the ball) or pick up a blitzer.',
  WR: 'He jogs his route on his own (yellow dots show it); steer to run it at full speed, and press SPACE to call for the ball when you\'re open. On runs, block: steer into a defender and press SPACE on the green to drive him.',
  TE: 'He jogs his route on his own; steer to run it at full speed, and press SPACE to call for the ball when you\'re open. On runs, block: steer into a defender and press SPACE on the green to drive him.',
  OL: 'Steer into a rusher to block him. SPACE right at the snap is your punch, and SPACE on the green while blocking drives him back, or pancakes him.',
  DL: 'Beat your blocker: SPACE on the green sheds him. Then chase the ball and make the tackle.',
  LB: 'Read the play and fill your gap or cover your man. J jumps a route, K swats, B strips, V dives.',
  CB: 'Stay with your receiver. J jumps the route, K swats, B strips, V dives.',
  S: 'Play the deep middle and come up to tackle. J jumps the route, K swats, B strips, V dives.',
};
const _x59LockHtml = x34LockHtml;
x34LockHtml = function (C) {
  const h = _x59LockHtml.apply(this, arguments);
  try {
    const me = x31Me();
    if (!me || C.lock === false || !X59_HOW[me.pos]) return h;
    return h.replace(/In live games you control only[^<]*/, `In live games you play only #${me.num} ${esc(me.fn || '')} ${esc(me.ln || '')}, and he moves only when you move him. ${X59_HOW[me.pos]} The drives when your ${x34Unit(me.pos) === 'off' ? 'defense' : 'offense'} is on the field are simmed, and if you're a backup the whole game is.`);
  } catch (e) { return h; }
};
