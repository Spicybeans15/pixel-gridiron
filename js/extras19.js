// =====================================================================
// extras19: gameplay (v64)
//  1. COVERAGE DISGUISE: show one safety look, rotate at the snap (N on defense; CPU does it too)
//  2. BLOCKED KICKS & PUNTS: SPACE at the snap to time your jump
//  3. MUFFED PUNTS, SQUIB KICKS (Q) and POOCH KICKS (P) on kickoffs
//  4. LATERALS ANYTIME (P with the ball)
//  5. ICING THE KICKER: burn a timeout before a late CPU field goal (the CPU ices you too)
//  6. CONTROL A BLOCKER (B before the snap on run plays; SPACE when engaged = PANCAKE)
//  7. KICK RETURN SCHEMES: 1 MIDDLE, 2 LEFT WALL, 3 RIGHT WALL while the kick is in the air
// =====================================================================
const x19UserDef = () => M && M.play && defC().isUser && !offC().isUser;
const x19Late = () => (M.qtr === 4 && M.clock <= 120) || (M.qtr === 2 && M.clock <= 45) || M.qtr >= 5;
const X19_RET = { mid: 'MIDDLE', left: 'LEFT WALL', right: 'RIGHT WALL' };
function x19RetPref() { try { return localStorage.getItem('pixelGridiron.x19ret') || 'mid'; } catch (e) { return 'mid'; } }
function x19SetRetPref(v) { try { localStorage.setItem('pixelGridiron.x19ret', v); } catch (e) { } }

// ---------------------------------------------------------------------
// 1. COVERAGE DISGUISE
// ---------------------------------------------------------------------
function x19Disguise(on) {
  const P = M.play, los = M.los;
  const D = M.ents.filter(e => e.side === 'def');
  for (const e of D) if (e.x19R) { e.x = e.homeX = e.x19R.x; e.y = e.homeY = e.x19R.y; delete e.x19R; }
  P.x19Dis = false; P.x19Show = null;
  if (!on) return;
  const mv = (e, x, y) => { e.x19R = { x: e.x, y: e.y }; e.x = e.homeX = x; e.y = e.homeY = clampY(y); };
  const deep = D.filter(e => (e.pos === 'S' || e.pos === 'CB') && e.x - los >= 9.5);
  const saf = D.filter(e => e.pos === 'S');
  if (deep.length >= 2) { // two deep: keep one safety in the middle, bring everyone else up so it looks single-high
    const keep = deep.filter(e => e.pos === 'S').sort((p, q) => Math.abs(p.y - MID_Y) - Math.abs(q.y - MID_Y))[0] || deep[0];
    mv(keep, Math.max(keep.x, los + 12), MID_Y);
    for (const e of deep) if (e !== keep) mv(e, e.pos === 'CB' ? los + 7 : los + 5.5, e.pos === 'S' ? e.y * 0.5 + M.ballY * 0.5 : e.y);
    P.x19Show = '1-HIGH';
  } else { // one or none deep: back both safeties up so it looks like two-high
    if (!saf.length) return;
    const ys = [MID_Y - 11, MID_Y + 11];
    saf.slice(0, 2).sort((p, q) => p.y - q.y).forEach((e, i) => mv(e, los + 12.5, saf.length === 1 ? (Math.abs(e.y - ys[0]) < Math.abs(e.y - ys[1]) ? ys[0] : ys[1]) : ys[i]));
    P.x19Show = '2-HIGH';
  }
  P.x19Dis = true;
}
const _x19Setup = setupPlay;
setupPlay = function (op, dp) {
  const reb = M && M.rebuild;
  const r = _x19Setup.apply(this, arguments);
  try {
    const P = M.play; if (!P || P.kick) return r;
    if (!reb) {
      M.x19Bi = -1; M.x19Pnk = 0;
      M.x19Dis = !defC().isUser && !M.twoPt && M.los < 88 && dp && dp.cov !== 'pv' && rnd() < 0.3;
    }
    if (M.x19Dis) x19Disguise(true);
  } catch (e) { console.warn(e); }
  return r;
};
const _x19Snap = snapBall;
snapBall = function () {
  const P = M && M.play, was = M && M.phase;
  const r = _x19Snap.apply(this, arguments);
  try {
    if (was === 'presnap' && M.phase === 'live' && P && P.x19Dis) {
      P.x19Fool = !offC().isUser; // the CPU quarterback takes a beat to see the rotation
      if (offC().isUser) for (const e of M.ents) if (e.x19R) floatText(e.x, e.y - 1, 'ROTATE!', '#ff9de0');
    }
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// 2 + 3. KICKS: blocks, muffs, squib and pooch kickoffs, icing, return schemes
// ---------------------------------------------------------------------
function x19RushEdge(kctx, dctx) {
  const avg = (arr, k) => arr.length ? arr.reduce((s, p) => s + (p.a[k] || 60), 0) / arr.length : 60;
  const ol = (kctx.L.OL || []).slice(0, 5), dl = (dctx.L.DL || []).slice(0, 4);
  return clamp((avg(dl, 'prs') * 0.5 + avg(dl, 'str') * 0.5 - avg(ol, 'blk')) * 0.0012, -0.02, 0.03);
}
// the user's jump: pressed inside the window before the kick is good
function x19JumpBonus(J) { return !J ? 0 : J === 'perfect' ? 0.24 : J === 'good' ? 0.11 : 0; }
function x19JumpGrade(left) { return left <= 0.24 ? 'perfect' : left <= 0.6 ? 'good' : 'early'; }
function x19JumpFx(J) {
  const col = J === 'perfect' ? '#7dff7d' : J === 'good' ? '#ffd000' : '#ff6060';
  const lbl = J === 'perfect' ? 'PERFECT JUMP!' : J === 'good' ? 'GOOD JUMP' : 'TOO EARLY';
  const dl = M.ents.filter(e => e.side === 'def' && (e.pos === 'DL' || e.role === 'krush'));
  for (const e of dl) { e.pose = 'jump'; e.poseHold = 0.45; }
  const e = dl[Math.floor(dl.length / 2)];
  if (e) floatText(e.x, e.y - 2, lbl, col);
  try { SFX.tone(J === 'perfect' ? 880 : 520, 0.06, 'square', 0.03); } catch (err) { }
}
const _x19StartKick = startKick;
startKick = function (kind) {
  try {
    const ctx = M.T[M.poss], us = userSide(), them = other(us);
    if (!M.x19IceGo) M.x19Iced = null;
    // icing: you can call a timeout before a late CPU field goal
    if (kind === 'fg' && !ctx.isUser && !M.watch && M.T[us].to > 0 && x19Late() && !M.x19IceGo && M.T[us].isUser) {
      const kp = ctx.L.K[0];
      M.phase = 'decide'; M.ents = []; M.ball = null; M.play = null; M.kick = null;
      const dist = Math.round(100 - M.los + 17);
      GameUI.choice(`<h2>${dist} YARD FIELD GOAL</h2><p>${esc(ctx.team.abbr)} lines up to kick${kp ? ` · ${esc(pname(kp))}` : ''} · ${M.qtr <= 4 ? 'Q' + M.qtr : 'OT'} ${clockStr()} · YOUR TIMEOUTS: ${M.T[us].to}</p>
        <div class="f-opts"><button class="fopt go" data-act="x19Ice" data-y="1"><b>ICE THE KICKER</b><small>USE A TIMEOUT · MAKE HIM THINK ABOUT IT</small></button>
        <button class="fopt" data-act="x19Ice" data-y="0"><b>LET HIM KICK</b><small>SAVE YOUR TIMEOUT</small></button></div>
        <p class="f-rec">TIP: PRESS SPACE AS THE BALL IS SNAPPED TO JUMP FOR THE BLOCK</p>`);
      return;
    }
    // the CPU ices you in a close game
    if (kind === 'fg' && ctx.isUser && !M.x19IceGo && M.T[them].to > 0 && x19Late() && Math.abs(scoreDiff()) <= 3 && rnd() < 0.5) {
      M.T[them].to--; M.x19Iced = ctx.L.K[0] || null; M.x19IceGo = true;
      M.phase = 'post'; M.ents = []; M.ball = null; M.play = null;
      try { SFX.whistle(); } catch (e) { }
      pbpLog(`${M.T[them].team.abbr} timeout: icing the kicker`, '', them);
      queueBanner('TIMEOUT ' + M.T[them].team.abbr, 'ICING THE KICKER', 1.6, '#7dd8ff');
      queueBanner(null, null, 0, null, () => { try { startKick('fg'); } finally { M.x19IceGo = false; } });
      return;
    }
    // CPU kickoff style: squib to stop a big return late, pooch now and then
    if (kind === 'kickoff' && !ctx.isUser) {
      const lead = M.score[M.poss] - M.score[other(M.poss)];
      M.x19Ko = (M.qtr === 2 || M.qtr >= 4) && M.clock < 40 && lead > 0 ? (rnd() < 0.6 ? 'squib' : null) : rnd() < 0.07 ? 'pooch' : rnd() < 0.04 ? 'squib' : null;
    } else if (kind === 'kickoff') M.x19Ko = null;
  } catch (e) { console.warn(e); }
  const r = _x19StartKick.apply(this, arguments);
  try {
    const P = M.play;
    if (P && (kind === 'punt' || kind === 'kickoff')) {
      const rctx = defC();
      P.x19Ret = rctx.isUser ? (M.x19RetU || (M.x19RetU = x19RetPref())) : pick(['mid', 'mid', 'left', 'right']);
    }
  } catch (e) { console.warn(e); }
  return r;
};
const _x19Launch = launchKick;
launchKick = function (meter) {
  const { kind, ctx } = M.kickInfo || {};
  const r = _x19Launch.apply(this, arguments);
  try {
    const K = M.kick;
    // place kicks: hold the snap a beat when you are on defense so you can time the jump
    if ((kind === 'fg' || kind === 'pat') && K && !ctx.isUser && defC().isUser) { K.x19Wait = 0.85; typeof x9Flash === 'function' && x9Flash('SPACE TO BLOCK', 'JUMP AS THE BALL IS SNAPPED', '#7dd8ff', 1.2); }
    // kickoff styles
    const P = M.play;
    if (kind === 'kickoff' && P && P.kickPlan) {
      const style = meter ? (M.km && M.km.x19ko) : M.x19Ko;
      M.x19Ko = null;
      if (style) {
        const pw = meter ? meter.pow : 0.6, aim = meter ? meter.aim : gauss() * 0.3, los = M.los;
        if (style === 'squib') { const land = los + 27 + pw * 9 + rnd() * 4; Object.assign(P.kickPlan, { tx: land, ty: clampY(MID_Y + aim * 14), T: 1.15, peak: 0.5 }); P.kickLand = land; }
        else { const land = Math.min(93, los + 50 + pw * 8 + gauss() * 1.5); Object.assign(P.kickPlan, { tx: land, ty: clampY(MID_Y + aim * 18), T: 3.7, peak: 6 + 3.7 * 2.3 }); P.kickLand = land; }
        P.oob = null; P.x19Ko = style;
        pbpLog(`${ctx.team.abbr} ${style === 'squib' ? 'squib kick' : 'pooch kick'}`, '', M.poss);
      }
    }
  } catch (e) { console.warn(e); }
  return r;
};
// place kicks: the wait, the jump, the block
const _x19UpdKick = updateKick;
updateKick = function (dt) {
  const K = M.kick;
  try {
    if (K && K.x19Wait > 0) {
      K.x19Wait -= dt;
      for (const e of M.ents) animate(e, dt);
      if (KEYS[' '] || KEYS.Enter) { KEYS[' '] = KEYS.Enter = false; if (!K.x19J) { K.x19J = x19JumpGrade(Math.max(0, K.x19Wait) + 0.45); x19JumpFx(K.x19J); } }
      if (K.x19Wait <= 0) floatText(K.sx, K.sy - 2, 'SNAP!', '#ffffff');
      return;
    }
    if (K && !K.launched && !K.x19Dec && defC().isUser && !offC().isUser && (KEYS[' '] || KEYS.Enter)) {
      KEYS[' '] = KEYS.Enter = false;
      if (!K.x19J) { K.x19J = x19JumpGrade(0.45 - K.t); x19JumpFx(K.x19J); }
    }
    if (K && !K.x19Dec && K.t + dt >= 0.45) {
      K.x19Dec = true;
      const kctx = M.T[M.poss], dctx = defC();
      let ch = (K.kind === 'pat' ? 0.01 : 0.015 + Math.max(0, K.dist - 40) * 0.0015) + x19RushEdge(kctx, dctx);
      if (dctx.isUser) ch += x19JumpBonus(K.x19J);
      if (rnd() < clamp(ch, 0.004, 0.4)) {
        if (K.kind === 'fg') { addStat(K.kp, K.good ? 'fgm' : 'fgx', -1); addStat(K.kp, 'fgx', 1); }
        K.good = false; K.x19Blk = true;
        K.tx = K.sx + 1 + rnd() * 6; K.ty = clampY(K.sy + gauss() * 3); K.T = 0.7; K.peak = 0.7;
        try { SFX.tone(90, 0.12, 'square', 0.1); } catch (e) { }
      }
    }
    if (K && K.x19Blk && !K.done && (K.t + dt - 0.45) / K.T >= 1) {
      K.t += dt; K.done = true;
      const B = M.ball; B.x = K.tx; B.y = K.ty; B.z = 0;
      for (const e of M.ents) animate(e, dt);
      x19BlockedPlaceKick(K);
      return;
    }
  } catch (e) { console.warn(e); }
  return _x19UpdKick.apply(this, arguments);
};
function x19BlockedPlaceKick(K) {
  const o = M.poss, d = other(o);
  M.phase = 'post';
  hype(d, 2.4);
  floatText(K.tx, K.ty - 2, 'BLOCKED!', '#ff6060');
  if (K.kind === 'pat') {
    pbpLog(`${pname(K.kp)} extra point is BLOCKED`, 'big', o);
    queueBanner('EXTRA POINT BLOCKED!', M.T[d].team.abbr, 1.6, '#ff6060');
    queueBanner(null, null, 0, null, () => afterScore(d));
    return;
  }
  const spot = clamp(K.tx, 1, 99), td = rnd() < 0.12;
  M.clock = Math.max(0, M.clock - 5);
  pbpLog(`${pname(K.kp)} ${K.dist}-yard field goal is BLOCKED${td ? ' and returned for a TOUCHDOWN' : ''}`, 'big', d);
  if (td) {
    M.score[d] += 6; try { SFX.td(); } catch (e) { }
    queueBanner('BLOCKED! SCOOP AND SCORE!', M.T[d].team.abbr + ' TOUCHDOWN', 2.4, '#ffd000');
    queueBanner(null, null, 0, null, () => patThenKick(d));
  } else {
    changePoss(100 - spot);
    queueBanner('FIELD GOAL BLOCKED!', M.T[M.poss].team.abbr + ' BALL', 1.8, '#ff6060');
    queueBanner(null, null, 0, null, contPlay);
  }
}
// punts and kickoffs: the punt block and the muff are decided as they happen
const _x19KickUpd = kickPlayUpdate;
kickPlayUpdate = function (dt) {
  const P = M.play;
  try {
    if (P && P.kick === 'punt' && !P.launched) {
      const userRet = defC().isUser && !offC().isUser;
      if (userRet && (KEYS[' '] || KEYS.Enter)) { KEYS[' '] = KEYS.Enter = false; if (!P.x19J) { P.x19J = x19JumpGrade(0.85 - P.t); x19JumpFx(P.x19J); } }
      if (P.t >= 0.85 && !P.x19Dec) {
        P.x19Dec = true;
        let ch = 0.012 + x19RushEdge(M.T[M.poss], defC());
        if (userRet) ch += x19JumpBonus(P.x19J) * 0.8;
        if (rnd() < clamp(ch, 0.004, 0.35)) return x19PuntBlock(P);
      }
    }
  } catch (e) { console.warn(e); }
  const had = P && P.carrier;
  const r = _x19KickUpd.apply(this, arguments);
  try {
    const c = P.carrier;
    if (!had && c && P.turnover === 'kick' && !P.x19Caught && !P.over) {
      P.x19Caught = true;
      if (c.x < 98) {
        const cth = A(c, 'cth'), gun = M.ents.some(e => e.side === 'off' && !e.fall && dist(e, c) < 3);
        const wet = M.wx && /rain|snow|storm/.test(M.wx.k || '') ? 0.03 : 0;
        let ch = P.kick === 'punt' ? 0.03 + Math.max(0, 72 - cth) * 0.0025 + (gun ? 0.05 : 0) + wet : 0.01 + Math.max(0, 72 - cth) * 0.001 + wet * 0.5 + (P.x19Ko === 'squib' ? 0.05 : 0);
        if (c.team.isUser) ch *= 0.6;
        if (rnd() < ch) x19Muff(P, c);
      }
    }
  } catch (e) { console.warn(e); }
  return r;
};
function x19PuntBlock(P) {
  const kk = P.qb, B = M.ball;
  P.launched = true; P.x19Blk = true;
  kk.pose = 'kick'; kk.poseT = 0; kk.poseHold = 0.6;
  const spot = Math.round(kk.x - 2 - rnd() * 8);
  B.state = 'dead'; B.x = spot; B.y = clampY(kk.y + gauss() * 3); B.z = 0;
  floatText(kk.x, kk.y - 2, 'BLOCKED!', '#ff6060');
  try { SFX.tone(90, 0.12, 'square', 0.1); } catch (e) { }
  const td = spot <= 0 || (spot < 30 && rnd() < 0.25);
  P.x19r = { type: 'puntblk', spot: clamp(spot, 1, 99), td };
  endPlay({ kind: 'kickdead', spot: clamp(spot, 1, 99) });
}
function x19Muff(P, c) {
  const B = M.ball;
  const covNear = M.ents.filter(e => e.side === 'off' && !e.fall && dist(e, c) < 3.5).length;
  const kickRec = rnd() < (covNear ? 0.35 + covNear * 0.12 : 0.15);
  c.hasBall = false; B.state = 'dead'; B.holder = null; B.x = c.x + 0.6; B.y = c.y + gauss() * 0.6; B.z = 0;
  c.pose = 'hands'; c.poseHold = 0.8; c.role = 'kret';
  P.carrier = null; P.turnover = null;
  floatText(c.x, c.y - 2, 'MUFFED!', '#ff4040');
  try { SFX.bad(); } catch (e) { }
  P.x19r = { type: 'muff', rec: kickRec ? 'kick' : 'ret', spot: clamp(Math.round(c.x), 1, 99) };
  endPlay({ kind: 'kickdead', spot: P.x19r.spot });
}
const _x19FinishCore = finishPlayCore;
finishPlayCore = function () {
  const P = M.play;
  if (P && P.x19r && !M.twoPt) { try { return x19Finish(P); } catch (e) { console.warn(e); } }
  return _x19FinishCore.apply(this, arguments);
};
function x19Finish(P) {
  const R = P.x19r, o = M.poss, d = other(o), oT = M.T[o], dT = M.T[d];
  M.phase = 'post';
  try { applyFatigue(); } catch (e) { }
  M.lastRunoff = 0; M.lastRunoffBase = 0;
  let banner, sub, col = '#ffd000', after = contPlay;
  if (R.type === 'muff') {
    const what = P.kick === 'punt' ? 'PUNT' : 'KICK';
    if (R.rec === 'kick') {
      M.los = R.spot; M.down = 1; M.togo = Math.min(10, 100 - M.los); M.ballY = MID_Y;
      banner = `MUFFED ${what}!`; sub = oT.team.abbr + ' RECOVERS'; col = '#ff4040'; hype(o, 2.4);
      pbpLog(`${dT.team.abbr} muffs the ${what.toLowerCase()} — ${oT.team.abbr} recovers at ${fieldPosStr(M.los)}`, 'big', o);
    } else {
      changePoss(100 - R.spot);
      banner = `MUFFED ${what}`; sub = 'BUT ' + dT.team.abbr + ' FALLS ON IT'; col = '#ffffff';
      pbpLog(`${dT.team.abbr} muffs the ${what.toLowerCase()} but recovers`, '', d);
    }
  } else if (R.type === 'puntblk') {
    if (R.td) {
      M.score[d] += 6; banner = 'BLOCKED PUNT TOUCHDOWN!'; sub = dT.team.abbr; hype(d, 3);
      try { SFX.td(); } catch (e) { }
      after = () => patThenKick(d);
      pbpLog(`${oT.team.abbr} punt is BLOCKED and returned for a TOUCHDOWN`, 'score', d);
    } else {
      changePoss(100 - R.spot); banner = 'PUNT BLOCKED!'; sub = dT.team.abbr + ' BALL'; col = '#ff6060'; hype(d, 2.4);
      pbpLog(`${oT.team.abbr} punt is BLOCKED — ${dT.team.abbr} ball at ${fieldPosStr(M.los)}`, 'big', d);
    }
  }
  queueBanner(banner, sub, 2, col);
  queueBanner(null, null, 0, null, after);
}
// return schemes: the wall forms on the side you chose
const _x19KickBeh = kickBehaviour;
kickBehaviour = function (e, P) {
  const r = _x19KickBeh.apply(this, arguments);
  try {
    if (e.side === 'def' && e.role === 'kblk' && !e.jam && P.x19Ret && P.x19Ret !== 'mid' && !e.eng) {
      const K = P.kickPlan, land = K ? { x: K.tx, y: K.ty } : { x: M.los + 40, y: MID_Y };
      const s = P.x19Ret === 'right' ? -1 : 1;
      if (e.x19wi == null) { const all = M.ents.filter(x => x.side === 'def' && x.role === 'kblk' && !x.jam); all.forEach((x, i) => { x.x19wi = i; }); }
      const wx = Math.max(land.x - 6 - e.x19wi * 2.6, M.los + 6), wy = clampY(land.y + s * (5 + (e.x19wi % 3) * 2.2));
      moveTo(e, Math.max(e.x - 0.5, wx), wy, P.launched ? 0.85 : 0.35);
      e.face = -1;
    }
  } catch (err) { }
  return r;
};

// ---------------------------------------------------------------------
// 4. LATERALS
// ---------------------------------------------------------------------
function x19LatTarget(h) {
  const dir = h.side === 'off' ? 1 : -1, P = M.play;
  let best = null, bs = -1e9;
  for (const e of M.ents) {
    if (e === h || e.team !== h.team || e.fall || e.eng || e === P.qb || ['OL', 'DL', 'K', 'P'].includes(e.pos)) continue;
    const dd = dist(e, h); if (dd > 9 || dd < 0.8) continue;
    if ((e.x - h.x) * dir > 0.4) continue; // no forward laterals
    const threat = M.ents.filter(d => d.team !== h.team && !d.fall && dist(d, e) < 3).length;
    const s = -dd - threat * 4;
    if (s > bs) { bs = s; best = e; }
  }
  return best;
}
function x19Lateral(h) {
  const P = M.play, t = x19LatTarget(h);
  if (!t) { floatText(h.x, h.y - 2, 'NO ONE TO PITCH TO', '#9a9ab0'); return false; }
  P.x19Lat = (P.x19Lat || 0) + 1;
  const dd = dist(t, h), near = M.ents.some(d => d.team !== h.team && !d.fall && dist(d, t) < 1.6);
  const drop = clamp(0.03 + dd * 0.006 + (near ? 0.06 : 0) - (A(t, 'cth') - 70) * 0.002 + (P.x19Lat - 1) * 0.03, 0.02, 0.28);
  h.pose = 'throw'; h.poseHold = 0.25;
  try { SFX.catchB(); } catch (e) { }
  if (rnd() < drop) { // the pitch hits the turf
    const spot = Math.round(t.x), B = M.ball;
    h.hasBall = false; B.state = 'dead'; B.holder = null; B.x = t.x; B.y = t.y; B.z = 0;
    floatText(t.x, t.y - 2, 'BAD PITCH!', '#ff4040');
    if (P.kick || P.turnover) { endPlay({ kind: P.kick ? 'tackle' : 'rettackle', spot: clamp(spot, 1, 99) }, t); return true; }
    const offRec = rnd() < 0.6;
    if (offRec) endPlay(spot <= 0 ? { kind: 'safety' } : { kind: 'tackle', spot }, t);
    else { P.turnover = 'fumble'; endPlay(spot <= 0 ? { kind: 'deftd' } : { kind: 'fumble', spot }, t); }
    return true;
  }
  giveBall(t); P.carrier = t;
  t.role = 'runner'; t.pose = 'catch'; t.poseHold = 0.2;
  if (h.role === 'runner' || h.role === 'qb') h.role = 'blk';
  if (t.team.isUser) M.ctrl = t;
  floatText(t.x, t.y - 2, 'LATERAL!', '#7dd8ff');
  return true;
}
// the CPU tries the lateral game on the last play when it is behind
function x19CpuLaterals(dt) {
  const P = M.play, B = M.ball, h = B && B.holder;
  if (!h || h.team.isUser || B.state !== 'held' || P.over || M.clock > 0 || M.qtr < 4) return;
  const side = h.team.side, diff = M.score[side] - M.score[other(side)];
  if (diff >= 0 || diff < -8 || (P.x19Lat || 0) >= 4) return;
  if (h === P.qb && h.role === 'qb' && !P.qbRan) return;
  P.x19LatCD = (P.x19LatCD || 0) - dt; if (P.x19LatCD > 0) return;
  if (M.ents.some(d => d.team !== h.team && !d.fall && dist(d, h) < 2.6)) { P.x19LatCD = 0.6; x19Lateral(h); }
}

// ---------------------------------------------------------------------
// 6. CONTROL A BLOCKER
// ---------------------------------------------------------------------
function x19Blockers() { const P = M.play; return P ? P.ol.concat(P.skills.filter(s => s.pos === 'TE' && s.role !== 'route')) : []; }
function x19Blocker() { const P = M.play; if (!P || M.x19Bi == null || M.x19Bi < 0) return null; return x19Blockers()[M.x19Bi] || null; }
function x19CycleBlocker() {
  const n = x19Blockers().length; if (!n) return;
  M.x19Bi = M.x19Bi == null || M.x19Bi < 0 ? 0 : M.x19Bi + 1;
  if (M.x19Bi >= n) M.x19Bi = -1;
  const e = x19Blocker();
  if (e) floatText(e.x, e.y - 2, 'YOU BLOCK', '#ffe000');
  try { SFX.click(); } catch (err) { }
  if (typeof GameUI !== 'undefined') GameUI.presnap();
}
function x19BlockMode() {
  const P = M.play;
  return P && P.isRun && !P.over && M.phase === 'live' && offC().isUser && !M.watch && x19Blocker() && !x19Blocker().fall;
}
function x19Pancake(e) {
  const d = e.eng; if (!d || e.x19PnkCD > 0) return;
  e.x19PnkCD = 0.8;
  const ch = clamp(0.35 + (A(e, 'blk') - A(d, 'str')) * 0.01 + (e.engT > 0.4 ? 0.1 : 0), 0.15, 0.75);
  if (rnd() < ch) {
    breakPair(e, d, false);
    d.fall = 1; d.fallT = 0; d.getUp = true; d.stun = 0.6;
    addStat(e.p, 'pnk', 1);
    M.x19Pnk = (M.x19Pnk || 0) + 1;
    floatText(d.x, d.y - 2, 'PANCAKE!', '#ffd000');
    const c = M.play.carrier; if (c) c.x19Burst = 1.2; // the runner gets a burst through the hole
    if (window.LEAGUE && M.opts && M.opts.franchise && e.p && !e.p._filler) e.p.xp = (e.p.xp || 0) + 6;
    try { SFX.tone(110, 0.1, 'square', 0.1); hype(M.poss, 0.6); } catch (err) { }
  } else { e.stun = 0.35; floatText(e.x, e.y - 2, 'WHIFF', '#9a9ab0'); }
}
const _x19OffB = offBehaviour;
offBehaviour = function (e, P) {
  if (M.x19Inp && e === x19Blocker() && !e.eng) {
    const inp = M.x19Inp;
    e.dvx = inp.x; e.dvy = inp.y; e.mul = 1; e.pose = 'run';
    const d = nearestTo(e, x => x.side === 'def' && !x.eng && !x.fall && x !== M.ball.holder);
    if (d && dist(d, e) < 1.3 && !(e.stun > 0)) engage(e, d);
    return;
  }
  const r = _x19OffB.apply(this, arguments);
  if (M.x19Inp === null && e === x19Blocker() && !e.eng && !(e.stun > 0) && x19BlockMode()) { // hands off the stick: he still blocks whoever is closest
    const d = nearestTo(e, x => x.side === 'def' && !x.eng && !x.fall && x !== M.ball.holder);
    if (d && dist(d, e) < 1.3) engage(e, d);
  }
  return r;
};

// ---------------------------------------------------------------------
// the frame: keys for blocks, laterals, return schemes, blocker control, kickoff style
// ---------------------------------------------------------------------
const _x19Update = update;
update = function (dt) {
  let saved = null;
  M && (M.x19Inp = undefined);
  try {
    if (M && !M.paused && !M.replay) {
      const P = M.play, B = M.ball;
      // kickoff style keys during the meter
      if (M.phase === 'kickaim' && M.km && M.km.kind === 'kickoff') {
        if (KEYS.q || KEYS.Q) { KEYS.q = KEYS.Q = false; M.km.x19ko = M.km.x19ko === 'squib' ? null : 'squib'; try { SFX.click(); } catch (e) { } }
        if (KEYS.p || KEYS.P) { KEYS.p = KEYS.P = false; M.km.x19ko = M.km.x19ko === 'pooch' ? null : 'pooch'; try { SFX.click(); } catch (e) { } }
      }
      if (M.phase === 'live' && P && !P.over) {
        // return scheme: 1 / 2 / 3 while the kick is up
        if (P.kick && !P.carrier && defC().isUser && !offC().isUser && M.throwQ && M.throwQ.length) {
          for (const q of M.throwQ.splice(0)) { const k = ['mid', 'left', 'right'][q.n - 1]; if (k) { P.x19Ret = M.x19RetU = k; x19SetRetPref(k); const r = P.returner; if (r) floatText(r.x, r.y - 2, X19_RET[k], '#7dd8ff'); } }
          for (const e of M.ents) delete e.x19wi;
        }
        // laterals: P with the ball (the QB's option pitch keeps its own P)
        const h = B && B.holder;
        if ((KEYS.p || KEYS.P) && h && h.team.isUser && B.state === 'held') {
          const optPitch = P.x9Pitch && h === P.qb && P.t < P.x9Pitch.until;
          const pocket = h === P.qb && h.role === 'qb' && !P.qbRan;
          if (!optPitch && !pocket) { KEYS.p = KEYS.P = false; x19Lateral(h); }
        }
        x19CpuLaterals(dt);
          // controlled blocker: the runner goes on autopilot, your stick moves the blocker
        if (x19BlockMode()) {
          if ((KEYS.b || KEYS.B)) { KEYS.b = KEYS.B = false; M.x19Bi = -1; const c = P.carrier || P.qb; if (c) floatText(c.x, c.y - 2, 'RUNNER', '#ffe000'); }
          else {
            M.x19Inp = userInput();
            if (KEYS[' ']) { KEYS[' '] = false; const e = x19Blocker(); if (e && e.eng) x19Pancake(e); }
            KEYS.Shift = false;
            saved = {};
            for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'a', 'A', 'd', 'D', 'w', 'W', 's', 'S']) { saved[k] = KEYS[k]; KEYS[k] = false; }
            saved._ptr = PTR.down; PTR.down = false;
          }
        }
        for (const e of M.ents) { if (e.x19Burst > 0) e.x19Burst -= dt; if (e.x19PnkCD > 0) e.x19PnkCD -= dt; }
      }
    }
  } catch (e) { console.warn(e); }
  try { return _x19Update.apply(this, arguments); }
  finally {
    if (saved) { for (const k in saved) if (k !== '_ptr') KEYS[k] = saved[k]; PTR.down = saved._ptr; }
    if (M) M.x19Inp = undefined;
  }
};
// ratings: icing, the pancake burst, a fooled quarterback
const _x19A = A;
A = function (e, k) {
  let v = _x19A(e, k);
  try {
    if (!M || !e) return v;
    if (k === 'kac' && M.x19Iced && e.p === M.x19Iced) v -= 7;
    if (k === 'spd' && e.x19Burst > 0) v += 4;
    if (k === 'awr' && M.play && M.play.x19Fool && M.play.t < 1.5 && e === M.play.qb) v -= 8;
  } catch (err) { }
  return v;
};

// ---------------------------------------------------------------------
// pre-snap keys and buttons, overlays
// ---------------------------------------------------------------------
const _x19PsKey = presnapKey;
presnapKey = function (k) {
  try {
    if (psActive()) {
      const kl = k.length === 1 ? k.toLowerCase() : k, mode = (typeof GameUI !== 'undefined' && GameUI.psMode) || '';
      if (kl === 'n' && x19UserDef()) { M.x19Dis = !M.x19Dis; x19Disguise(M.x19Dis); try { SFX.click(); } catch (e) { } GameUI.presnap(); return true; }
      if (kl === 'b' && offC().isUser && M.play.isRun && !mode) { x19CycleBlocker(); return true; }
    }
  } catch (e) { console.warn(e); }
  return _x19PsKey.apply(this, arguments);
};
const _x19Ps = GameUI.presnap;
GameUI.presnap = function () {
  _x19Ps.apply(this, arguments);
  try {
    const el = $('#psbar'); if (!el || !el.classList.contains('on') || !M || !M.play) return;
    if (x19UserDef()) el.insertAdjacentHTML('beforeend', `<button class="pchip ${M.x19Dis ? 'on' : ''}" data-act="x19Dis">N · ${M.x19Dis ? 'DISGUISED: SHOWING ' + (M.play.x19Show || '') : 'DISGUISE COVERAGE'}</button>`);
    else if (offC().isUser && M.play.isRun && !(this.psMode || '')) { const e = x19Blocker(); el.insertAdjacentHTML('beforeend', `<button class="pchip ${e ? 'on' : ''}" data-act="x19Blk">B · ${e ? 'YOU BLOCK: ' + e.pos + ' #' + (e.p.num != null ? e.p.num : '') : 'CONTROL A BLOCKER'}</button>`); }
  } catch (e) { }
};
function x19Overlays(ctx, live) {
  const P = M.play; if (!P) return;
  ctx.globalAlpha = 1;
  // your blocker: a marker over his helmet
  const b = x19Blocker();
  if (b && offC().isUser && (live ? x19BlockMode() : M.phase === 'presnap')) {
    const X = sx(b.x, M.camX), Y = sy(b.y) - 26;
    ctx.fillStyle = '#ffe000'; ctx.fillRect(X - 3, Y, 7, 2); ctx.fillRect(X - 1, Y + 2, 3, 2); ctx.fillRect(X, Y + 4, 1, 1);
    if (!live) drawText(ctx, 'YOU', X, Y - 7, 1, '#ffe000', 'center');
  }
  if (!live) {
    // your disguise: the look you are showing
    if (P.x19Dis && x19UserDef()) {
      const X = sx(M.los + 9, M.camX), Y = sy(Math.max(3, M.ballY - 13)) - 10, t = 'SHOWING ' + (P.x19Show || '');
      const w = textWidth(t, 1) + 6; ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(X - Math.round(w / 2), Y - 2, w, 9);
      drawText(ctx, t, X, Y, 1, '#ff9de0', 'center');
    }
    return;
  }
  // kick returns: pick the scheme while the ball is up
  if (P.kick && !P.carrier && !P.over && defC().isUser && !offC().isUser) {
    const cur = P.x19Ret || 'mid', txt = ['mid', 'left', 'right'].map((k, i) => `${i + 1} ${X19_RET[k]}`).join('  ');
    const blk = P.kick === 'punt' && !P.launched;
    const X = Math.round(VIEW_W / 2), Y = 14, w = Math.max(textWidth(txt, 1), blk ? textWidth('SPACE AT THE SNAP: JUMP FOR THE BLOCK', 1) : 0) + 10;
    ctx.fillStyle = 'rgba(8,6,20,0.8)'; ctx.fillRect(X - Math.round(w / 2), Y - 3, w, blk ? 26 : 18);
    drawText(ctx, 'RETURN: ' + X19_RET[cur], X, Y, 1, '#7dd8ff', 'center');
    drawText(ctx, txt, X, Y + 8, 1, '#e8e4ff', 'center');
    if (blk) drawText(ctx, 'SPACE AT THE SNAP: JUMP FOR THE BLOCK', X, Y + 16, 1, '#ffd000', 'center');
  }
}
const _x19Art = drawPlayArt;
drawPlayArt = function (ctx) { _x19Art.apply(this, arguments); try { x19Overlays(ctx, false); } catch (e) { } };
// live overlays ride on the far goalpost, which is drawn every frame after the players
const _x19Post = drawGoalpost;
drawGoalpost = function (ctx, x, camX, front) {
  const r = _x19Post.apply(this, arguments);
  try { if (x === 110 && front && M && M.phase === 'live' && !M.replay) x19Overlays(ctx, true); } catch (e) { }
  return r;
};
const _x19Meter = drawKickMeter;
drawKickMeter = function (ctx) {
  _x19Meter.apply(this, arguments);
  try {
    const km = M.km; if (!km || km.kind !== 'kickoff') return;
    const Y = VIEW_H - 58 - 26, s = km.x19ko, t = s === 'squib' ? 'SQUIB KICK' : s === 'pooch' ? 'POOCH KICK' : 'DEEP KICK';
    const w = 150; ctx.fillStyle = 'rgba(8,6,20,0.86)'; ctx.fillRect(Math.round((VIEW_W - w) / 2) - 8, Y - 3, w + 16, 16);
    drawText(ctx, t, VIEW_W / 2, Y, 1, s ? '#7dff7d' : '#ffffff', 'center');
    drawText(ctx, 'Q SQUIB - P POOCH - O ONSIDE', VIEW_W / 2, Y + 7, 1, '#8f88c0', 'center');
  } catch (e) { }
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset;
  const acts = {
    x19Dis: () => { if (!psActive() || !x19UserDef()) return; M.x19Dis = !M.x19Dis; x19Disguise(M.x19Dis); GameUI.presnap(); },
    x19Blk: () => { if (psActive()) x19CycleBlocker(); },
    x19Ice: () => {
      GameUI.hidePlaycall();
      const us = userSide();
      M.x19IceGo = true;
      if (d.y === '1' && M.T[us].to > 0) {
        M.T[us].to--; M.x19Iced = M.T[M.poss].L.K[0] || null;
        try { SFX.whistle(); } catch (e) { }
        pbpLog(`${M.T[us].team.abbr} timeout: icing the kicker`, '', us);
        queueBanner('TIMEOUT ' + M.T[us].team.abbr, 'ICING THE KICKER', 1.6, '#7dd8ff');
      }
      M.phase = 'post';
      queueBanner(null, null, 0, null, () => { try { startKick('fg'); } finally { M.x19IceGo = false; } });
    },
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { acts[d.act](); } catch (e) { console.warn(e); } b.blur && b.blur(); }
}, true);

// ---------------------------------------------------------------------
// help and tips
// ---------------------------------------------------------------------
TIPS.push('TIP: On defense, press N before the snap to DISGUISE your coverage. The safeties rotate when the ball is snapped.',
  'TIP: Defending a kick? Press SPACE right as the ball is snapped to jump for the BLOCK.',
  'TIP: Kicking off, press Q for a SQUIB kick or P for a POOCH kick.',
  'TIP: Press P with the ball to LATERAL to a teammate behind you. Great for a last-second miracle.',
  'TIP: On a run play, press B before the snap to CONTROL A BLOCKER. SPACE when engaged for a PANCAKE.',
  'TIP: Receiving a kick? Press 1, 2 or 3 while it is in the air for a MIDDLE, LEFT WALL or RIGHT WALL return.');
const _x19Help = showHelp;
showHelp = function () {
  _x19Help.apply(this, arguments);
  try {
    const h = $('#modal .help'); if (!h) return;
    h.insertAdjacentHTML('beforeend', `<h3>NEW ON THE FIELD</h3>
    <p><b>Coverage disguise (N):</b> on defense before the snap, show a different safety look. Two deep safeties roll into a single-high look, a single-high look backs up into two-high. At the snap they rotate back to the real coverage, which fools the safety read (and the CPU quarterback for a moment). The CPU disguises too, so watch for safeties on the move once the ball is snapped.</p>
    <p><b>Blocked kicks:</b> when you defend a field goal, extra point or punt, press SPACE right as the ball is snapped. A perfect jump gives you a real shot at the block. A blocked field goal can be scooped and scored, a blocked punt near the goal line too.</p>
    <p><b>Muffs, squibs and pooches:</b> punt returners can muff a catch, especially with a gunner on top of them or in the rain. On your kickoff, press <b>Q</b> for a low SQUIB kick (no big return, but a short field) or <b>P</b> for a high POOCH kick that lands short and lets the coverage get there. <b>O</b> is still an onside kick.</p>
    <p><b>Laterals (P):</b> with the ball in your hands, press P to pitch it to the closest teammate behind you. Long or crowded pitches can hit the ground. The CPU tries it too on the last play when it is behind.</p>
    <p><b>Icing the kicker:</b> late in a half, when the CPU lines up for a field goal you can call a timeout to ice the kicker. He loses some accuracy. The CPU will ice you in a close game too, so your aim meter swings faster.</p>
    <p><b>Control a blocker (B):</b> on a run play, press B before the snap (again to pick the next lineman). Your runner goes on autopilot while you steer the blocker into a defender. When you are locked up, press SPACE for a <b>PANCAKE</b>. It knocks him down and gives the runner a burst. Press B during the play to take back the runner.</p>
    <p><b>Kick return schemes:</b> while a kick is in the air, press 1 for a MIDDLE return, 2 to set a LEFT WALL or 3 for a RIGHT WALL (left and right from the returner's view). Your choice is remembered.</p>`);
  } catch (e) { }
};
