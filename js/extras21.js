// ===================== extras21: kickoff run-up + set motion paths =====================
//  KICKOFFS   the kicker raises his hand, runs up and plants beside the ball, and the ball leaves
//             his foot at contact. The coverage team lines up with him and runs to the line on time.
//  MOTION (E) every play has a set motion path, drawn before the snap. The man steps back off the
//             line, then runs behind it (never through the linemen):
//               pass plays: SHORT motion in to the slot on his own side, then he sets
//               run plays:  JET motion across the formation, still moving at the snap
'use strict';

// ---------------------------------------------------------------------
// KICKOFFS
// ---------------------------------------------------------------------
const X21_WIND = 0.45, X21_RUN = 1.0; // hand-up signal, then the run-up (seconds)
const _x21Setup = setupReturnPlay;
setupReturnPlay = function (kind) {
  const r = _x21Setup.apply(this, arguments);
  try {
    if (kind === 'kickoff') {
      const P = M.play, los = M.los, by = M.ballY, k = P.qb;
      k.x = k.homeX = los - 7; k.y = k.homeY = by - 2.4; k.pose = 'stand';
      // the coverage team lines up level with the kicker
      for (const e of M.ents) if (e.role === 'kcov') { e.x = e.homeX = los - 6.5; e.pose = 'stance2'; }
    }
  } catch (e) { console.warn(e); }
  return r;
};
const _x21KPU = kickPlayUpdate;
kickPlayUpdate = function (dt) {
  const P = M.play, B = M.ball;
  try {
    if (P && P.kick === 'kickoff' && !P.launched && P.qb && B && B.state === 'tee' && P.kickPlan) {
      const kk = P.qb;
      if (!P.x21) P.x21 = { x0: kk.x, y0: kk.y };
      const R = P.x21, tx = B.x - 0.55, ty = B.y - 0.35;
      kk.vx = kk.vy = 0; kk.face = 1;
      if (P.t < X21_WIND) { kk.x = R.x0; kk.y = R.y0; kk.pose = 'point'; kk.poseHold = 0.05; return; }
      const u = clamp((P.t - X21_WIND) / X21_RUN, 0, 1), e = Math.pow(u, 1.35);
      const nx = R.x0 + (tx - R.x0) * e, ny = R.y0 + (ty - R.y0) * e;
      const sp = Math.hypot(nx - kk.x, ny - kk.y) / Math.max(dt, 1e-3);
      kk.x = nx; kk.y = ny;
      if (u < 1) { kk.pose = 'run'; kk.poseHold = 0.05; kk.phase += sp * dt * 0.3; kk.stride = clamp(sp / 7, 0.5, 1.1); return; }
      // contact: let the engine launch the ball now
      P.t = Math.max(P.t, 0.61);
    }
  } catch (e) { console.warn(e); }
  return _x21KPU.apply(this, arguments);
};
const _x21KB = kickBehaviour;
kickBehaviour = function (e, P) {
  try {
    // coverage: jog with the run-up and reach the line just as the ball is kicked, never ahead of it
    if (P.kick === 'kickoff' && !P.launched && e.role === 'kcov' && P.qb) {
      if (P.t < X21_WIND + 0.15) { e.dvx = 0; e.dvy = 0; return; }
      moveTo(e, M.los - 0.6, e.lane, 0.72); e.face = 1;
      return;
    }
  } catch (err) { }
  return _x21KB.apply(this, arguments);
};

// ---------------------------------------------------------------------
// MOTION
// ---------------------------------------------------------------------
function x21MotionMan() {
  const P = M.play, by = M.ballY;
  if (!P || !P.skills) return null;
  return P.skills.filter(s => (s.role === 'route' || s.role === 'blk') && s.pos !== 'RB' && !s.fb && !s.motionUsed)
    .sort((a, b) => Math.abs(b.y - by) - Math.abs(a.y - by))[0] || null;
}
function x21MotionPlan(s) {
  const P = M.play, by = M.ballY, los = M.los;
  const side = Math.sign(s.y - by) || 1, lane = Math.min(s.x - 1.2, los - 2.3);
  if (P.isRun) {
    const ty = clampY(by - side * 6);
    return { kind: 'jet', side, pts: [{ x: lane, y: s.y }, { x: lane, y: ty }], spd: 7 };
  }
  // stop in the slot: at least 2 yards outside the end of the line, and not on top of a teammate
  const edge = Math.max(...P.ol.map(o => Math.abs(o.y - by))) + 2;
  let ty = by + side * Math.max(edge, Math.abs(s.y - by) * 0.45);
  const mates = P.skills.filter(x => x !== s && Math.sign(x.y - by) === side && x.pos !== 'RB' && !x.fb);
  for (let n = 0; n < 6 && mates.some(x => Math.abs(x.y - ty) < 2.2); n++) {
    const near = mates.find(x => Math.abs(x.y - ty) < 2.2);
    const inside = by + side * edge, mid = (near.y + inside) / 2;
    ty = Math.abs(near.y - inside) >= 4.4 && Math.abs(mid - by) < Math.abs(near.y - by) ? mid : near.y + side * 2.6;
  }
  ty = clampY(ty);
  return { kind: 'short', side, pts: [{ x: lane, y: s.y }, { x: lane, y: ty }], spd: 5 };
}
psMotion = function () {
  const P = M.play;
  if (!P || P.skills.some(s => s.x21mo && !s.x21mo.done)) return;
  const s = x21MotionMan(); if (!s) { toastIf('Everyone has already motioned'); return; }
  s.motionUsed = true;
  s.x21mo = Object.assign(x21MotionPlan(s), { i: 0, done: false });
  s.tag = s.x21mo.kind === 'jet' ? 'JET MOTION' : 'MOTION'; SFX.click();
};
const _x21Tick = presnapTick;
presnapTick = function (dt) {
  try {
    const P = M.play;
    if (P && !P.kick) {
      const by = M.ballY;
      for (const s of P.skills) {
        const mo = s.x21mo; if (!mo || mo.done) continue;
        const p = mo.pts[mo.i], dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
        const v = mo.i === 0 ? 3.2 : mo.spd, step = Math.min(d, v * dt);
        const mx = d ? dx / d * step : 0, my = d ? dy / d * step : 0;
        s.x += mx; s.y += my; s.homeX = s.x; s.homeY = s.y; s.vx = mx / dt; s.vy = my / dt;
        s.pose = 'run'; s.phase += step * 0.3; s.stride = mo.i === 0 ? 0.5 : 0.85;
        s.face = Math.abs(my) > Math.abs(mx) ? (s.face || 1) : Math.sign(mx) || 1;
        if (s.role === 'route' && s.rname) assignRoute(s, s.rname, by);
        // a defender who travels with him gives away man coverage
        for (const e of M.ents) {
          if (e.side !== 'def' || !e.assign || e.assign.type !== 'man' || e.assign.target !== s) continue;
          e.y = clampY(e.y + my); e.homeY = e.y; e.pose = 'run'; e.phase += Math.abs(my) * 0.3;
          if (!P.manTold && offC().isUser) { P.manTold = true; floatText(e.x, e.y, 'HE FOLLOWS: MAN', '#ff9de0'); }
        }
        if (d - step < 0.05) {
          mo.i++;
          if (mo.i >= mo.pts.length) {
            if (mo.kind === 'jet' && mo.pts.length < 4) { // a jet man never stops: he keeps a slow drift so he is still moving
              mo.pts.push({ x: s.x, y: clampY(s.y - mo.side * 4) }); mo.spd = 2.2;
            } else {
              mo.done = true; s.vx = s.vy = 0; s.pose = 'stance2';
              for (const e of M.ents) if (e.side === 'def' && e.pose === 'run') e.pose = 'stance2';
            }
          }
        }
      }
    }
  } catch (e) { console.warn(e); }
  return _x21Tick.apply(this, arguments);
};
const _x21Snap = snapExtras;
snapExtras = function () {
  const P = M.play;
  const moving = P && P.skills ? P.skills.filter(s => s.x21mo && !s.x21mo.done) : [];
  const r = _x21Snap.apply(this, arguments);
  try {
    for (const s of moving) {
      const mo = s.x21mo, p = mo.pts[Math.min(mo.i, mo.pts.length - 1)];
      if (mo.kind === 'jet') { s.vy = -mo.side * 6.5; s.vx = 1.2; }
      else { const dy = p.y - s.y; s.vy = Math.sign(dy) * Math.min(4.5, Math.abs(dy) * 4); s.vx = 1.2; }
      s.react = 0; mo.done = true;
    }
  } catch (e) { console.warn(e); }
  return r;
};
// the planned path, drawn before the snap: faint before you press E, bright while he runs it
const _x21Art = drawPlayArt;
drawPlayArt = function (ctx) {
  _x21Art.apply(this, arguments);
  try {
    if (!psActive() || !offC().isUser || M.watch) return;
    const P = M.play, live = P.skills.find(s => s.x21mo && !s.x21mo.done);
    let s = live, pts;
    if (live) pts = live.x21mo.pts.slice(live.x21mo.i);
    else if (!P.skills.some(x => x.motionUsed)) { s = x21MotionMan(); if (s) pts = x21MotionPlan(s).pts; }
    if (!s || !pts || !pts.length) return;
    ctx.globalAlpha = live ? 0.9 : 0.6; ctx.fillStyle = '#ffffff';
    let a = { x: s.x, y: s.y };
    for (const p of pts) { dashed(ctx, a, p); a = p; }
    const end = pts[pts.length - 1], X = sx(end.x, M.camX), Y = sy(end.y);
    ctx.fillRect(X - 1, Y - 1, 3, 3);
    ctx.globalAlpha = 1;
    if (!live) drawText(ctx, P.isRun ? 'E: JET' : 'E: MOTION', X, Y + 4, 1, '#ffffff', 'center', '#000');
  } catch (e) { }
};

TIPS.push('TIP: Press E before the snap to send a man in motion. The white dotted line shows his path: a short motion to the slot on pass plays, a jet motion across on runs.');
const _x21Help = showHelp;
showHelp = function () {
  _x21Help.apply(this, arguments);
  try {
    const h = $('#modal .help'); if (!h) return;
    h.insertAdjacentHTML('afterbegin', `<h3>MOTION</h3><p>Before the snap a faint white dotted line shows who goes in motion and where. Press <b>E</b> and he steps off the line and runs that path behind the linemen. On pass plays it is a <b>short motion</b> in to the slot, and he sets before the snap. On run plays it is a <b>jet motion</b> across the formation, and he is still moving at the snap. If a defender runs with him, it's man coverage.</p>`);
  } catch (e) { }
};
