// extras9.js — gameplay depth pack: wider line splits, read option / RPO, QB slide and ball security,
// open-receiver colors, adaptive CPU defense, defender jump / swat / strip, pass-rush timing,
// broken and gang tackles, momentum, clutch drives, player chatter, and a custom play creator.

// =====================================================================
// 1. SPACING: wider fronts, inline tight ends and backs off the QB
// =====================================================================
(function x9Spacing() {
  const W = {
    '43': { DL: [[1.6, -7.4], [1.6, -1.6], [1.6, 1.6], [1.6, 7.4]], LB: [[5, -6], [5.5, 0], [5, 6]] },
    '34': { DL: [[1.6, -5], [1.6, 0], [1.6, 5]], LB: [[1.6, -8.8], [5, -3], [5, 3], [1.6, 8.8]] },
    'nickel': { DL: [[1.6, -7.4], [1.6, -1.6], [1.6, 1.6], [1.6, 7.4]], LB: [[5, -3.4], [5, 3.4]] },
    'dime': { DL: [[1.6, -7.4], [1.6, -1.6], [1.6, 1.6], [1.6, 7.4]], LB: [[5.5, 0]] },
    '46': { DL: [[1.6, -3.4], [1.6, 0], [1.6, 3.4], [1.6, 7.6]], LB: [[1.6, -8.6], [4.5, -3.6], [4.5, 3.6]] },
  };
  for (const k in W) if (FRONTS[k]) Object.assign(FRONTS[k], W[k]);
  for (const k in FORMS) for (const s of FORMS[k].skill) {
    if ((s[0] === 'TE') && Math.abs(s[2]) < 7) s[2] = (Math.sign(s[2]) || 1) * 8.4;
    if (s[0] === 'RB' && s[1] <= -4.5 && s[1] >= -5.5 && Math.abs(s[2]) > 0.5 && Math.abs(s[2]) < 2.2) s[2] = Math.sign(s[2]) * 3;
  }
  for (const n in OFF_PLAYBOOKS) for (const p of OFF_PLAYBOOKS[n].plays) {
    if (p.t === 'run' && p.path) p.path = p.path.map(([dx, dy]) => [dx, Math.abs(dy) < 5 ? +(dy * 1.8).toFixed(2) : dy]);
  }
})();

// =====================================================================
// shared state
// =====================================================================
function X9() {
  return M.x9 || (M.x9 = { mo: { home: 0, away: 0 }, surge: { home: 0, away: 0 }, tend: {}, talk: [], pend: [], flash: null, drive: 0, lastPoss: null, clutchDrive: -1, clutchOn: false, beat: 0 });
}
const x9K = (c) => { const v = !!(KEYS[c] || KEYS[c.toUpperCase()]); KEYS[c] = KEYS[c.toUpperCase()] = false; return v; };
const x9Pick = (a) => a[Math.floor(rnd() * a.length)];
const x9Safe = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9 \-.!:'\/?+#&%<>,()]/g, '').slice(0, 26);
const x9Live = () => M && M.play && !M.play.kick;

// =====================================================================
// 2. PLAYER CHATTER (speech bubbles)
// =====================================================================
function x9Say(e, txt, dur, col) {
  if (!M || !e || GSET.talk === false) return;
  const S = X9();
  S.talk = S.talk.filter(b => b.e !== e);
  if (S.talk.length >= 3) S.talk.shift();
  S.talk.push({ e, txt: x9Safe(txt), t: 0, life: dur || 1.7, col: col || '#111' });
}
function x9Later(sec, e, txt, col) { if (!M) return; X9().pend.push({ at: M.time + sec, e, txt, col }); }
function x9DrawBubble(ctx, X, Y, txt, col, a) {
  const w = textWidth(txt, 1) + 6, h = 9;
  const x0 = clamp(Math.round(X - w / 2), 2, VIEW_W - w - 2), y0 = Math.max(2, Math.round(Y - h - 3));
  const tx = clamp(Math.round(X), x0 + 3, x0 + w - 4);
  ctx.globalAlpha = a;
  ctx.fillStyle = '#120e1e';
  ctx.fillRect(x0, y0 - 1, w, h + 2); ctx.fillRect(x0 - 1, y0, w + 2, h);
  ctx.fillRect(tx - 2, y0 + h + 1, 5, 1); ctx.fillRect(tx - 1, y0 + h + 2, 3, 1); ctx.fillRect(tx, y0 + h + 3, 1, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x0, y0, w, h); ctx.fillRect(tx - 1, y0 + h, 3, 1); ctx.fillRect(tx, y0 + h + 1, 1, 2);
  ctx.fillStyle = '#d8d4ec'; ctx.fillRect(x0, y0 + h - 1, w, 1); // shaded underside
  drawText(ctx, txt, x0 + 3, y0 + 2, 1, col || '#111', 'left');
  ctx.globalAlpha = 1;
}
function x9DrawWorld(ctx) {
  const S = M.x9; if (!S) return;
  const dt = M.paused ? 0 : (M._rdt || 1 / 60);
  // queued lines
  for (const p of S.pend.slice()) if (M.time >= p.at) { S.pend = S.pend.filter(x => x !== p); if (M.ents.includes(p.e)) x9Say(p.e, p.txt, null, p.col); }
  // bubbles
  for (const b of S.talk) {
    b.t += dt;
    const e = b.e;
    if (!M.ents.includes(e)) { b.t = b.life; continue; }
    const X = sx(e.x, M.camX), Y = sy(e.y) - 24 - (e.label ? 9 : 0) - (e.marker ? 5 : 0);
    const a = clamp((b.life - b.t) / 0.25, 0, 1) * clamp(b.t / 0.06, 0, 1);
    x9DrawBubble(ctx, X, Y, b.txt, b.col, a);
  }
  S.talk = S.talk.filter(b => b.t < b.life);
  const P = M.play, B = M.ball;
  if (!P || !B) return;
  // ball security indicator
  const h = B.holder;
  if (h && h.x9Protect && B.state === 'held' && M.phase === 'live') {
    const X = Math.round(sx(h.x, M.camX)), Y = Math.round(sy(h.y)) - 22;
    ctx.fillStyle = '#120e1e'; ctx.fillRect(X - 9, Y - 1, 19, 7);
    drawText(ctx, 'TUCK', X + 1, Y, 1, '#7dd8ff', 'center');
  }
  // pass-rush timing meter over your engaged defender
  const u = M.ctrl;
  if (M.phase === 'live' && u && u.eng && u.team.isUser && u.side === 'def' && !P.over) {
    const R = x9RushMeter(u), X = Math.round(sx(u.x, M.camX)) - 12, Y = Math.round(sy(u.y)) - 33;
    ctx.fillStyle = '#120e1e'; ctx.fillRect(X - 1, Y - 1, 26, 6);
    ctx.fillStyle = u.x9RushCD > 0 ? '#3a3450' : '#5a5478'; ctx.fillRect(X, Y, 24, 4);
    ctx.fillStyle = u.x9RushCD > 0 ? '#3f6a48' : '#62ff8a'; ctx.fillRect(X + Math.round((R.c - R.w / 2) * 24), Y, Math.max(2, Math.round(R.w * 24)), 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(X + Math.round(R.pos * 23), Y - 1, 1, 6);
  }
  // read-option key: the unblocked end the QB is reading
  if (P.x9Read && !P.x9Read.done && P.x9Read.def && offC().isUser && M.phase === 'live') {
    const d = P.x9Read.def, X = Math.round(sx(d.x, M.camX)), Y = Math.round(sy(d.y)) - 31;
    ctx.fillStyle = '#120e1e'; ctx.fillRect(X - 10, Y - 1, 21, 7);
    drawText(ctx, 'READ', X + 1, Y, 1, '#ff9040', 'center');
  }
}

// =====================================================================
// 3. MOMENTUM + CLUTCH (+ the big banner strip they share)
// =====================================================================
function x9Mo(side, amt) {
  if (!M || !M.T[side]) return;
  const S = X9();
  if (S.surge[side] > 0) return;
  S.mo[side] = clamp(S.mo[side] + amt, 0, 100);
  if (S.surge[other(side)] <= 0) S.mo[other(side)] = clamp(S.mo[other(side)] - amt * 0.5, 0, 100);
  if (S.mo[side] >= 100) x9Surge(side);
}
function x9Surge(side) {
  const S = X9(), ctx = M.T[side];
  S.surge[side] = 6; S.mo[side] = 100;
  S.flash = { txt: ctx.team.abbr + ' HAVE THE MOMENTUM', sub: 'RATINGS BOOST FOR 6 PLAYS', t: 0, life: 2.4, col: '#ffd000' };
  hype(side, 2.5);
  [392, 523, 659, 784].forEach((f, i) => setTimeout(() => SFX.tone(f, 0.12, 'square', 0.045), i * 90));
  const guy = M.ents.filter(e => e.team === ctx && !e.fall);
  if (guy.length) x9Say(x9Pick(guy), x9Pick(["LET'S GOOO!", 'WE ROLLING NOW!', 'FEEL THAT?', 'THIS IS OUR HOUSE!']), 2);
  pbpLog(`${ctx.team.abbr} have all the momentum`, 'big', side);
}
function x9Flash(txt, sub, col, life) { X9().flash = { txt: x9Safe(txt), sub: sub ? x9Safe(sub) : '', t: 0, life: life || 2.4, col: col || '#ffd000' }; }
function x9DrawHud(ctx) {
  const S = M.x9; if (!S) return;
  const dt = M.paused ? 0 : (M._rdt || 1 / 60);
  if (M.phase !== 'final' && M.phase !== 'halftime' && !M.replay) {
    // momentum tug-of-war bar just above the score bug: away fills left, home fills right
    const x = 4, y = VIEW_H - 29, W = 178;
    ctx.fillStyle = 'rgba(6,5,16,0.85)'; ctx.fillRect(x, y, W, 7);
    drawText(ctx, 'MOMENTUM', x + 3, y + 1, 1, '#8f88c0', 'left');
    const bx = x + 38, bw = W - 42, cx = bx + Math.round(bw / 2), half = Math.round(bw / 2) - 1;
    ctx.fillStyle = '#1e1a34'; ctx.fillRect(bx, y + 2, bw, 3);
    const fl = Math.floor(M.time * 6) % 2;
    for (const [side, dir] of [['away', -1], ['home', 1]]) {
      const t = M.T[side].team, w = Math.round(half * S.mo[side] / 100);
      if (!w) continue;
      ctx.fillStyle = S.surge[side] > 0 ? (fl ? '#ffd000' : '#fff2a0') : (lum(t.c1) < 0.12 ? (t.c2 || '#888') : t.c1);
      ctx.fillRect(dir < 0 ? cx - w : cx + 1, y + 2, w, 3);
    }
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx, y + 1, 1, 5);
  }
  const F = S.flash;
  if (F) {
    F.t += dt;
    const k = clamp(F.t / 0.18, 0, 1), out = clamp((F.life - F.t) / 0.3, 0, 1);
    const y = 26, hgt = F.sub ? 26 : 17;
    ctx.globalAlpha = out;
    ctx.fillStyle = 'rgba(6,5,16,0.78)'; ctx.fillRect(0, y, VIEW_W, hgt);
    ctx.fillStyle = F.col; ctx.fillRect(0, y, VIEW_W, 1); ctx.fillRect(0, y + hgt - 1, VIEW_W, 1);
    const s = textWidth(F.txt, 2) > VIEW_W - 20 ? 1 : 2;
    drawText(ctx, F.txt, VIEW_W / 2 + Math.round((1 - k) * -260), y + 4, s, F.col, 'center', '#000');
    if (F.sub) drawText(ctx, F.sub, VIEW_W / 2, y + 17, 1, '#e8e4ff', 'center', '#000');
    ctx.globalAlpha = 1;
    if (F.t >= F.life) S.flash = null;
  }
  // clutch heartbeat: a low lub-dub under the crowd while the game hangs on this drive
  if (S.clutchOn && (M.phase === 'presnap' || M.phase === 'live') && !M.paused && SFX.on) {
    S.beat -= M._rdt || 0;
    if (S.beat <= 0) { S.beat = 0.95; SFX.tone(62, 0.11, 'sine', 0.09, 48); setTimeout(() => SFX.tone(56, 0.1, 'sine', 0.07, 44), 170); }
    if (Math.floor(M.time * 2) % 2) { ctx.fillStyle = 'rgba(255,64,80,0.9)'; ctx.fillRect(VIEW_W - 6, 4, 3, 3); }
  }
}
function x9ClutchCheck() {
  const S = X9();
  if (M.poss !== S.lastPoss) { S.drive++; S.lastPoss = M.poss; }
  const diff = scoreDiff(), late = (M.qtr === 4 && M.clock <= 120) || M.qtr > 4;
  const on = late && diff <= 0 && diff >= -8 && !M.twoPt;
  S.clutchOn = on;
  if (on && S.clutchDrive !== S.drive) {
    S.clutchDrive = S.drive;
    const o = offC();
    x9Flash(M.qtr > 4 ? 'SUDDEN DEATH' : 'GAME-WINNING DRIVE', `${o.team.abbr} ${diff ? 'DOWN ' + (-diff) : 'TIED'} · ${clockStr()} LEFT`, '#ff5a6a', 2.8);
    [330, 392, 494, 659].forEach((f, i) => setTimeout(() => SFX.tone(f, 0.22, 'sawtooth', 0.03), i * 140));
    if (M.play && M.play.qb) x9Later(0.3, M.play.qb, x9Pick(["THIS IS OUR DRIVE!", "LET'S WIN THIS THING!", 'NOBODY BLINKS!', 'ONE MORE DRIVE, BOYS!']), '#b00020');
  }
}

// =====================================================================
// 4. ADAPTIVE CPU DEFENSE
// =====================================================================
const _x9CallPlay = callPlay;
callPlay = function (choice) {
  if (M && choice && typeof choice === 'object' && choice.n && offC().isUser) {
    const S = X9(), n = choice.n;
    const prior = S.tend[n] || 0;
    for (const k in S.tend) S.tend[k] *= 0.8;
    S.tend[n] = (S.tend[n] || 0) + 1;
    S.keyed = prior >= 1.75 ? choice : null;
  }
  return _x9CallPlay.apply(this, arguments);
};
const _x9CpuDef = cpuDefPlay;
cpuDefPlay = function () {
  const S = M && M.x9;
  if (S && S.keyed && offC().isUser) {
    const op = S.keyed, pb = DEF_PLAYBOOKS[defC().defPB].plays;
    const run = op.t === 'run';
    const score = p => {
      const blitz = (p.rush || []).length > 0 || p.cov === 'c0';
      if (p.cov === 'pv') return -5;
      if (run) return (p.fr === '46' ? 3 : 0) + (p.cov === 'c1' || p.cov === 'c0' ? 2 : 0) + (blitz ? 1.5 : 0) + rnd();
      const deep = op.r && op.r.some(r => ['go', 'post', 'seam', 'fade', 'corner', 'deepOver', 'glance', 'sail', 'wheel'].includes(r));
      return (deep ? (p.cov === 'c4' || p.cov === 'c3' ? 3 : p.cov === 'c2' || p.cov === 't2' ? 2 : 0) : (p.cov === 'c2' || p.cov === 't2' || p.cov === '2m' ? 3 : p.cov === 'c1' ? 1.5 : 0)) + (blitz && !deep ? 1 : 0) + rnd();
    };
    return pb.slice().sort((a, b) => score(b) - score(a))[0];
  }
  return _x9CpuDef.apply(this, arguments);
};

// =====================================================================
// 5. PLAY SETUP: read option / RPO flags, chatter, clutch, keyed warning
// =====================================================================
const _x9Setup = setupPlay;
setupPlay = function (op, dp) {
  const r = _x9Setup.apply(this, arguments);
  try { x9AfterSetup(op, dp); } catch (e) { console.warn('x9 setup', e); }
  return r;
};
function x9AfterSetup(op, dp) {
  const P = M.play; if (!P || P.kick || M.rebuild) return;
  const S = X9(), off = offC(), by = M.ballY;
  // read option: shotgun / pistol runs to the back with no delay
  P.x9Read = null; P.x9Rpo = false; P.x9Pitch = null;
  if (P.isRun && P.runner && P.runner !== P.qb && P.runner.pos === 'RB' && P.gun && !op.delay) {
    const end = P.runner.path[P.runner.path.length - 1];
    const play = Math.sign(end.y - by) || 1, side = -play; // the QB keeps it away from the handoff
    const cands = M.ents.filter(e => e.side === 'def' && (e.pos === 'DL' || e.pos === 'LB') && e.x < M.los + 3 && Math.sign(e.y - by) === side);
    const def = cands.sort((a, b) => Math.abs(b.y - by) - Math.abs(a.y - by))[0] || null;
    P.x9Read = { def, side, done: false };
  }
  if (!P.isRun && /RPO/i.test(op.n || '') && P.skills.some(s => s.pos === 'RB')) P.x9Rpo = true;
  // adaptive defense: keyed on a repeated call
  if (S.keyed && off.isUser) {
    P.x9Keyed = true;
    x9Flash("THEY'RE KEYED ON " + x9Safe(S.keyed.n), 'DEFENSE +3 THIS PLAY · MIX IT UP', '#ff5a6a', 2.4);
    const lb = M.ents.filter(e => e.side === 'def' && e.pos === 'LB');
    if (lb.length) x9Later(0.9, lb[0], x9Pick(['I KNOW THIS ONE!', 'SAME PLAY AGAIN?', 'WE SEEN THIS!', 'RUN IT. I DARE YOU!']), '#b00020');
  }
  S.keyed = null;
  x9ClutchCheck();
  // pre-snap chatter: the QB's cadence and the mike linebacker's call
  const lbs = M.ents.filter(e => e.side === 'def' && e.pos === 'LB'), mike = lbs[Math.floor(lbs.length / 2)] || M.ents.find(e => e.side === 'def');
  const qb = P.qb;
  const cad = ['OMAHA!', 'HUT HUT!', 'BLUE 42! BLUE 42!', 'SET... HUT!', 'KILL! KILL!', 'WHITE 80!', 'GREEN 19! SET!', 'CHECK! CHECK!'];
  if (mike && mike.p && mike.p.num != null) cad.push('MIKE IS ' + mike.p.num + '!');
  x9Later(0.45, qb, x9Pick(cad));
  if (mike && !P.x9Keyed && rnd() < 0.8) {
    const blitz = (dp.rush || []).length > 0 || dp.cov === 'c0';
    const cov = COVERAGES[dp.cov] ? COVERAGES[dp.cov].name.toUpperCase() : '';
    let lines;
    if (blitz) lines = ['BLITZ! BLITZ!', 'BRING THE HEAT!', 'SEND EVERYBODY!', 'GET HOME!'];
    else if (M.togo <= 3 || dp.fr === '46') lines = ['WATCH THE RUN!', 'STUFF IT!', 'FILL YOUR GAPS!', 'NOBODY GETS THROUGH!'];
    else if (dp.cov === 'pv') lines = ['NOTHING DEEP!', 'KEEP IT IN FRONT!'];
    else lines = ['WATCH THE SLANT!', 'EYES ON THE QB!', 'CHECK THE SCREEN!', cov ? cov + '! ' + cov + '!' : 'COVER UP!'];
    x9Later(1.15, mike, x9Pick(lines), '#7a0a14');
  }
  // the odd bit of trash talk at the line
  if (rnd() < 0.22) {
    const wr = P.skills.find(s => s.pos === 'WR'), cb = wr && M.ents.filter(e => e.side === 'def' && e.pos === 'CB').sort((a, b) => dist(a, wr) - dist(b, wr))[0];
    if (wr && cb) {
      if (rnd() < 0.5) x9Later(1.9, wr, x9Pick(["YOU CAN'T STAY WITH ME!", 'BETTER BACK UP!', "I'M COOKING YOU TODAY!"]));
      else x9Later(1.9, cb, x9Pick(['NOT TODAY ROOKIE!', 'YOU AIN\'T GETTING OPEN!', 'LOCKED UP ALL DAY!']), '#7a0a14');
    }
  }
}
const _x9Snap = snapBall;
snapBall = function () {
  const was = M && M.phase;
  const r = _x9Snap.apply(this, arguments);
  if (was === 'presnap' && M.phase === 'live' && M.play && M.play.qb && !M.play.kick) { const S = X9(); S.pend = []; x9Say(M.play.qb, 'HUT!', 0.7); }
  return r;
};
const _x9Kick = startKick;
startKick = function (kind) {
  try {
    if (kind === 'fg' && M) {
      const d = scoreDiff(), late = (M.qtr === 4 && M.clock <= 120) || M.qtr > 4;
      if (late && d <= 0 && d >= -3) { x9Flash('FOR THE WIN', 'THE GAME RIDES ON THIS KICK', '#ff5a6a', 2.4); X9().clutchOn = true; }
    }
  } catch (e) { }
  return _x9Kick.apply(this, arguments);
};

// =====================================================================
// 6. LIVE PLAY: controls before the engine's frame, reads after it
// =====================================================================
const _x9Update = updatePlay;
updatePlay = function (dt) {
  if (x9Live()) { try { x9Pre(dt); } catch (e) { console.warn('x9 pre', e); } }
  const r = _x9Update.apply(this, arguments);
  if (x9Live()) { try { x9Post(dt); } catch (e) { console.warn('x9 post', e); } }
  return r;
};
function x9Pre(dt) {
  const P = M.play, B = M.ball; if (!B) return;
  for (const e of M.ents) {
    if (e.x9Jump > 0) { e.x9Jump -= dt; if (e.x9Jump <= 0) e.slowT = Math.max(e.slowT || 0, 0.4); } // came down empty: a beat to recover
    if (e.x9Swat > 0) e.x9Swat -= dt;
    if (e.x9ActCD > 0) e.x9ActCD -= dt;
    if (e.x9RushCD > 0) e.x9RushCD -= dt;
  }
  if (P.over) { for (const c of 'jkblpgJKBLPG') KEYS[c] = false; return; }
  const h = B.holder, uOff = offC().isUser;
  // ball carrier: protect the ball (hold T), QB slide (L), pitch (P)
  for (const e of M.ents) if (e !== h) e.x9Protect = false;
  if (h && h.team.isUser && B.state === 'held') {
    const pocket = h === P.qb && h.role === 'qb' && !P.qbRan;
    h.x9Protect = !!(KEYS.t || KEYS.T) && !pocket;
    if (x9K('l') && h === P.qb && !pocket && P.carrier === h) return x9Slide(h);
    if (x9K('p') && P.x9Pitch && h === P.qb && P.t < P.x9Pitch.until) x9DoPitch(P);
  }
  // read option: K keeps it before the mesh is done
  if (P.x9Read && !P.x9Read.done && !P.carrier && uOff && x9K('k')) P.x9KeepQ = true; // an early press counts
  if (P.x9Read && !P.x9Read.done && !P.carrier && h === P.qb && B.state === 'held') {
    if (uOff) { if (P.x9KeepQ) x9Keep(P); }
    else if (P.t > 0.22 && P.runner && dist(P.runner, P.qb) < 2.4) {
      P.x9Read.done = true;
      const d = P.x9Read.def, crash = d && Math.abs(d.y - M.ballY) < Math.abs(d.homeY - M.ballY) - 0.8;
      if (rnd() < (crash ? 0.55 : 0.12)) x9Keep(P);
    }
  }
  // RPO: G gives it to the back during the mesh
  if (uOff && P.x9Rpo && !P.isRun && P.t < 1.1 && x9K('g')) P.x9GiveQ = true;
  if (P.x9GiveQ && P.x9Rpo && !P.isRun && h === P.qb && B.state === 'held' && !P.windup) x9Give(P);
  // your defender: J jump the route, K swat, B strip, SPACE beats a block when engaged
  const u = M.ctrl;
  if (!uOff && u && u.team.isUser && u !== h && !u.fall && M.phase === 'live') {
    if (u.eng) { if (KEYS[' ']) { KEYS[' '] = false; x9RushMove(u); } }
    else {
      if (x9K('j') && !(u.x9ActCD > 0)) { u.x9Jump = 0.5; u.x9ActCD = 0.9; u.pose = 'jump'; u.poseHold = 0.45; SFX.tone(440, 0.06, 'square', 0.03, 700); }
      if (x9K('k') && !(u.x9ActCD > 0)) { u.x9Swat = 0.42; u.x9ActCD = 0.7; u.pose = 'catch'; u.poseHold = 0.3; SFX.tone(600, 0.05, 'square', 0.03, 380); }
      if (x9K('b') && !(u.x9ActCD > 0) && h && h.team !== u.team && B.state === 'held') {
        if (dist(u, h) < 1.7) x9Strip(u, h); else floatText(u.x, u.y, 'TOO FAR', '#9a9ab0');
      }
    }
  }
  for (const c of 'jkblpgJKBLPG') KEYS[c] = false;
}
function x9Post() {
  const P = M.play;
  // open-receiver colors on the 1-5 tags (Field Generals and Pocket Passers read it right away)
  if (!P.isRun && offC().isUser && P.labels && P.labels.length) {
    const tr = typeof x7Tr === 'function' ? x7Tr(P.qb && P.qb.p) : [];
    const ready = P.t > (tr.includes('gen') || tr.includes('poc') ? 0.12 : 0.7);
    for (const s of P.labels) {
      if (!s.label) continue;
      if (!ready) { s.labelBg = '#d8d4ec'; continue; }
      const ax = s.x + s.vx * 0.35, ay = s.y + s.vy * 0.35;
      let nd = 99;
      for (const d of M.ents) { if (d.side !== 'def' || d.fall || d.eng) continue; const q = Math.hypot(d.x + d.vx * 0.35 - ax, d.y + d.vy * 0.35 - ay); if (q < nd) nd = q; }
      s.labelBg = nd > 3.2 ? '#62ff8a' : nd > 1.7 ? '#ffd000' : '#ff5a6a';
    }
  }
}
function x9Keep(P) {
  const qb = P.qb, rb = P.runner, by = M.ballY, side = P.x9Read.side;
  P.x9Read.done = true;
  rb.role = 'x9trail'; rb.x9Side = side;
  P.runner = qb; P.carrier = qb; P.runRead = P.t; qb.role = 'runner';
  qb.path = [{ x: qb.x + 1.5, y: clampY(by + side * 4) }, { x: M.los + 1, y: clampY(by + side * 7.5) }, { x: M.los + 16, y: clampY(by + side * 9) }]; qb.pi = 0;
  qb.pose = 'carry';
  floatText(qb.x, qb.y, 'QB KEEPS!', '#7dff7d');
  x9Say(qb, x9Pick(['I GOT IT!', 'KEEPER!', 'MINE!']), 1.1);
  P.x9Pitch = { until: P.t + 2.6 };
  SFX.tone(700, 0.05, 'square', 0.03);
}
function x9DoPitch(P) {
  const qb = P.qb, rb = M.ents.find(e => e.role === 'x9trail');
  if (!rb || rb.fall || dist(rb, qb) > 8 || qb.x > M.los + 5) { floatText(qb.x, qb.y, 'NO PITCH MAN', '#9a9ab0'); return; }
  P.x9Pitch = null;
  giveBall(rb); rb.role = 'runner'; P.runner = rb; P.carrier = rb; P.runRead = P.t;
  rb.path = [{ x: M.los + 16, y: rb.y }]; rb.pi = 0;
  qb.role = 'fake'; qb.pose = 'throw'; qb.poseT = 0;
  floatText(rb.x, rb.y, 'PITCH!', '#7dff7d'); SFX.catchB();
  x9Say(qb, 'BALL!', 0.8);
}
function x9Give(P) {
  const qb = P.qb, rb = P.skills.find(s => s.pos === 'RB'), by = M.ballY;
  const dir = rb.y < by ? -1 : 1; // the back runs inside zone away from where he lined up
  P.isRun = true; P.x9Rpo = false; P.runner = rb; rb.role = 'runner'; rb.delay = 0; rb.label = null;
  rb.path = [{ x: qb.x + 0.6, y: qb.y - dir * 0.7 }, { x: M.los + 1, y: clampY(by - dir * 2.4) }, { x: M.los + 14, y: clampY(by - dir * 2.4) }]; rb.pi = 0;
  qb.role = 'qbhand'; P.mesh = null;
  for (const s of P.labels) s.label = null;
  P.labels = [];
  floatText(qb.x, qb.y, 'GIVE!', '#7dff7d');
}
function x9Slide(h) {
  const P = M.play;
  h.fall = 1; h.fallT = 0; h.carrying = true; h.diving = false; h.getUp = true; h.vx *= 0.5; h.vy *= 0.5;
  for (const e of M.ents) if (e.side !== h.side) e.tackleCD = Math.max(e.tackleCD || 0, 3);
  floatText(h.x, h.y, 'QB SLIDES', '#7dd8ff');
  x9Say(h, x9Pick(["I'M DOWN!", 'DOWN! DOWN!', 'LIVE TO PLAY ANOTHER DOWN']), 1.2);
  SFX.noise(0.12, 0.05);
  return endPlay({ kind: 'tackle', spot: clamp(h.x, 0.5, 99.5) }, h);
}
function x9Strip(u, c) {
  const P = M.play;
  u.x9ActCD = 1.3;
  const inPocket = c === P.qb && c.role === 'qb' && !P.qbRan;
  let p = 0.08 + ((A(u, 'str') + A(u, 'tck')) / 2 - 60) * 0.003 - (A(c, 'str') - 60) * 0.002 + (inPocket ? 0.08 : 0);
  p *= (typeof x7Fum === 'function' ? x7Fum(c, u) : 1);
  p = clamp(p, 0.03, 0.42);
  if (c.side === 'off' && !P.turnover && rnd() < p) {
    floatText(u.x, u.y - 1, 'STRIPPED!', '#ffd000');
    x9Say(u, x9Pick(['GIMME THAT!', 'THAT BALL IS MINE!', 'BALL! BALL! BALL!']), 1.4, '#7a0a14');
    u.tackleCD = 0.5;
    return looseBall(c, u);
  }
  // the gamble: whiffing on the ball means no tackle
  u.stun = 0.7; u.stumble = 0.6; u.tackleCD = 0.9; u.pose = 'wrap';
  floatText(u.x, u.y, 'WHIFFED!', '#ff9040');
  if (rnd() < 0.6) x9Say(c, x9Pick(['NICE TRY!', 'SWING AND A MISS!', 'HOLD ON TO THAT? I WILL.']), 1.3);
}
function x9RushMeter(u) {
  if (!u.x9R) u.x9R = { t0: M.time };
  const per = 1.05, ph = ((M.time - u.x9R.t0) / per) % 1, pos = ph < 0.5 ? ph * 2 : 2 - ph * 2;
  const tr = typeof x7Tr === 'function' ? x7Tr(u.p) : [];
  const w = clamp(0.17 + (A(u, 'prs') - 65) * 0.002 + (tr.includes('rsh') || tr.includes('blz') ? 0.07 : 0) + (tr.includes('stp') ? 0.03 : 0), 0.13, 0.37); // green zone, a bit wider than it used to be
  return { pos, w, c: 0.5 };
}
function x9RushMove(u) {
  if (u.x9RushCD > 0) return;
  const b = u.eng; if (!b) return;
  const R = x9RushMeter(u), P = M.play;
  const hit = Math.abs(R.pos - R.c) <= R.w / 2 + 0.02;
  if (!hit) { u.x9RushCD = 0.9; floatText(u.x, u.y, 'STONED', '#9a9ab0'); if (rnd() < 0.35) x9Say(b, x9Pick(['NOT TODAY!', 'SIT DOWN!', 'NOPE.']), 1.1); return; }
  const swim = A(u, 'agi') >= A(u, 'str');
  breakPair(b, u, true);
  b.stun = Math.max(b.stun || 0, swim ? 0.6 : 0.9);
  if (!swim) { const g = u.face || -1; b.x -= g * -0.8; b.stumble = 0.8; if (A(u, 'str') > A(b, 'str') + 8) { b.fall = -1; b.fallT = 0; b.getUp = true; } }
  u.vx = (P.qb.x - u.x) * 0.8; u.vy = (P.qb.y - u.y) * 0.8;
  floatText(u.x, u.y - 1, P.isRun ? 'SHED!' : swim ? 'SWIM MOVE!' : 'BULL RUSH!', '#7dff7d');
  SFX.noise(0.08, 0.1);
  if (rnd() < 0.55) x9Say(u, x9Pick(['TOO SLOW BIG MAN!', 'OUT MY WAY!', "YOU CAN'T BLOCK ME!", 'GOING THROUGH YOU!']), 1.2, '#7a0a14');
  u.x9R = null;
}
// the back trails the keeping QB as a pitch man
const _x9OffB = offBehaviour;
offBehaviour = function (e, P) {
  if (e.role === 'x9trail') {
    const q = P.qb, s = e.x9Side || 1;
    if (M.ball.holder !== q) { e.role = 'blk'; return _x9OffB.apply(this, arguments); }
    moveTo(e, q.x - 1.2, clampY(q.y + s * 3.2), 1); e.pose = 'run'; return;
  }
  return _x9OffB.apply(this, arguments);
};
// ball security: slower, but far less likely to cough it up
const _x9Spd = maxSpd;
maxSpd = function (e) { const v = _x9Spd.apply(this, arguments); return e && e.x9Protect ? v * 0.88 : v; };
const _x9Fum = x7Fum;
x7Fum = function (c, d) { const m = _x9Fum.apply(this, arguments); return c && c.x9Protect ? m * 0.25 : m; };
// momentum surge and keyed-in defenses show up in the ratings
const _x9A = A;
A = function (e, k) {
  let v = _x9A(e, k);
  if (M && M.x9 && e && e.team) {
    const s = e.team.side || (M.T.home === e.team ? 'home' : 'away');
    if (M.x9.surge[s] > 0) v += 3;
    if (M.play && M.play.x9Keyed && e.team === defC()) v += 3;
  }
  return v;
};

// =====================================================================
// 7. DEFENDER BALL SKILLS: jump the route, swat it down
// =====================================================================
const _x9Catch = resolveCatch;
resolveCatch = function () {
  const B = M.ball, P = M.play, u = M.ctrl;
  if (u && u.team.isUser && u.side === 'def' && !u.fall && !u.eng && !B.tipped && B.target && (u.x9Jump > 0 || u.x9Swat > 0)) {
    const land = { x: B.tx, y: B.ty }, du = dist(u, land), r = B.target, rd = dist(r, land);
    const jump = u.x9Jump > 0, range = jump ? 1.9 + A(u, 'spd') * 0.003 : 1.7;
    if (du < range) {
      const edge = (A(u, 'cov') + A(u, 'awr')) / 2 - A(r, 'cth'), close = clamp(1 - du / range, 0, 1);
      const im = (typeof x7Hawk === 'function' ? x7Hawk(u) : 1) * (1 + (defC().mods.int || 0));
      const pInt = jump ? clamp((0.16 + edge * 0.005 + close * 0.22 + (du < rd ? 0.08 : 0)) * im, 0.08, 0.5) : clamp(0.04 + close * 0.05, 0.02, 0.1);
      const pBreak = jump ? clamp(0.4 + close * 0.2, 0.2, 0.6) : clamp(0.55 + edge * 0.006 + close * 0.3, 0.3, 0.9);
      u.x9Jump = 0; u.x9Swat = 0;
      u.pose = 'jump'; u.poseHold = 0.35;
      const x = rnd();
      if (x < pInt) { floatText(u.x, u.y - 2, jump ? 'SKYWALKER!' : 'TIPPED AND PICKED!', '#ffd000'); return interception(u); }
      if (x < pInt + pBreak) {
        B.state = 'dead'; B.z = 0;
        floatText(u.x, u.y, jump ? 'BROKEN UP' : 'SWATTED!', '#ff6060');
        x9Say(u, x9Pick(['NOT TODAY!', 'GET THAT OUTTA HERE!', 'NO FLY ZONE!', 'NOT IN MY AIR!']), 1.4, '#7a0a14');
        return endPlay({ kind: 'inc', spot: M.los, why: 'broken up' });
      }
    }
  }
  return _x9Catch.apply(this, arguments);
};
const _x9Int = interception;
interception = function (d) {
  const r = _x9Int.apply(this, arguments);
  try { x9Say(d, x9Pick(['MY BALL!', 'THANKS FOR THE GIFT!', 'READ YOU LIKE A BOOK!', 'PICK SIX INCOMING!']), 1.6, '#7a0a14'); } catch (e) { }
  return r;
};
const _x9Loose = looseBall;
looseBall = function (c, d) {
  const r = _x9Loose.apply(this, arguments);
  try { x9Say(c, x9Pick(['NOOO!', 'WHERE IS IT?!', 'BALL! GET THE BALL!']), 1.2, '#b00020'); } catch (e) { }
  return r;
};

// =====================================================================
// 8. BROKEN TACKLES + GANG TACKLES
// =====================================================================
function x9TckAdj(d, c, p) {
  if (!M || !M.play) return p;
  // a second defender arriving turns it into a gang tackle
  let help = null;
  for (const e of M.ents) if (e !== d && e.side === d.side && !e.fall && !e.eng && !(e.stun > 0) && dist(e, c) < 1.6) { help = e; break; }
  d.x9Gang = help;
  if (help) p += 0.17;
  // strong backs shed the first one; Power Backs keep doing it
  const ct = typeof x7Tr === 'function' ? x7Tr(c.p) : [], dt = typeof x7Tr === 'function' ? x7Tr(d.p) : [];
  c.x9Hits = (c.x9Hits || 0) + 1;
  const str = A(c, 'str');
  if (!help) {
    if (c.x9Hits === 1) p -= Math.max(0, str - 68) * 0.005 + (ct.includes('pow') ? 0.12 : 0);
    else if (ct.includes('pow')) p -= 0.05;
  }
  if (dt.includes('hit') || dt.includes('enf') || dt.includes('rst') || dt.includes('stf')) p += 0.05;
  return p;
}
function x9Broken(d, c) {
  if (!M || !M.play) return;
  const ct = typeof x7Tr === 'function' ? x7Tr(c.p) : [];
  if (ct.includes('pow') && c.x9Hits === 1) floatText(c.x, c.y - 1.5, 'POWER BACK', '#ffd000');
  if (rnd() < 0.4) x9Say(c, x9Pick(['NOPE!', 'BOUNCE OFF!', 'TOO STRONG!', 'NOT TODAY!', 'GOTTA DO BETTER!']), 1.1);
}
const _x9Tackle = tackle;
tackle = function (d, c, sack, upended) {
  const help = d && d.x9Gang;
  if (help && !help.fall && M.ents.includes(help)) {
    help.fall = 1; help.fallT = 0; help.diving = true; help.face = Math.sign(c.x - help.x) || help.face; help.pose = 'wrap';
    help.vx = (c.x - help.x) * 3; help.vy = (c.y - help.y) * 3;
    floatText(c.x, c.y - 1.5, 'GANG TACKLE!', '#ff9040');
  }
  const dt = typeof x7Tr === 'function' ? x7Tr(d && d.p) : [];
  if (!sack && (dt.includes('hit') || dt.includes('enf')) && rnd() < 0.5) { M.shake = Math.max(M.shake || 0, 0.6); floatText(d.x, d.y - 2.5, 'LAID OUT!', '#ff9040'); }
  return _x9Tackle.apply(this, arguments);
};

// =====================================================================
// 9. END OF PLAY: momentum, clutch slow-mo, reactions
// =====================================================================
const _x9End = endPlay;
endPlay = function (res, who) {
  const P = M && M.play, was = P && P.over;
  const r = _x9End.apply(this, arguments);
  if (!P || was || P.kick && res.kind !== 'td') return r;
  try { x9AfterPlay(res, who, P); } catch (e) { console.warn('x9 end', e); }
  return r;
};
function x9AfterPlay(res, who, P) {
  const S = X9(), o = M.poss, d = other(o);
  const gain = res.spot != null ? res.spot - M.los : 0;
  // momentum
  if (res.kind === 'td') x9Mo(P.turnover ? d : o, 40);
  else if (res.kind === 'deftd') x9Mo(d, 45);
  else if (P.turnover) x9Mo(d, 35);
  else if (res.kind === 'safety') x9Mo(d, 35);
  else if (res.kind === 'sack') x9Mo(d, 16);
  else if (res.kind === 'inc' && res.why === 'broken up') x9Mo(d, 5);
  else if (res.kind === 'tackle' || res.kind === 'oob') {
    if (gain >= 20) x9Mo(o, 18); else if (gain >= 10) x9Mo(o, 9); else if (gain >= M.togo) x9Mo(o, 6);
    else if (gain <= -2) x9Mo(d, 8);
  }
  for (const s of ['home', 'away']) if (S.surge[s] > 0 && --S.surge[s] <= 0) { S.mo[s] = 30; }
  // clutch: the deciding play gets the slow-motion treatment
  if (S.clutchOn) {
    const lead = M.score[o] - M.score[d];
    if (res.kind === 'td' && !P.turnover && lead >= -6) {
      if (GSET.slowmo !== false) M.slowT = Math.max(M.slowT || 0, 2.2);
      x9Flash('CLUTCH!', 'THE GAME-WINNER', '#ffd000', 2.6);
    } else if (P.turnover || res.kind === 'deftd') {
      if (GSET.slowmo !== false) M.slowT = Math.max(M.slowT || 0, 1.8);
      x9Flash('GAME SAVER!', M.T[d].team.abbr + ' COME UP BIG', '#ffd000', 2.4);
    }
  }
  // reactions
  const tk = P.tackler;
  if (res.kind === 'td' || res.kind === 'deftd') { if (who) x9Say(who, x9Pick(['TOUCHDOWN BABY!', 'PUT IT ON THE BOARD!', 'TOO EASY!', 'SIX POINTS!', 'CALL ME MR. SIX!', 'HOUSE CALL!']), 2.2, '#006a2a'); }
  else if (res.kind === 'sack' && tk) x9Say(tk, x9Pick(['SACK CITY!', 'GET UP QB!', 'WELCOME TO MY HOUSE!', 'TOO SLOW!', 'ALL DAY!']), 1.8, '#7a0a14');
  else if (res.kind === 'tackle' && !P.turnover) {
    if (gain >= 15 && who && rnd() < 0.7) x9Say(who, x9Pick(["CAN'T GUARD ME!", 'TOO FAST!', 'SEE YA!', 'MOVE THE CHAINS!', 'ANOTHER ONE!']), 1.7, '#006a2a');
    else if (gain <= 1 && tk && rnd() < 0.55) x9Say(tk, x9Pick(['NOT IN MY HOUSE!', 'STAY DOWN!', 'NOTHING THERE!', 'DENIED!', 'WHERE YOU GOING?']), 1.7, '#7a0a14');
    else if (gain >= M.togo && who && rnd() < 0.35) x9Say(who, 'FIRST DOWN!', 1.4, '#006a2a');
  } else if (res.kind === 'inc') {
    if (res.why === 'dropped' && P.target && rnd() < 0.7) x9Say(P.target, x9Pick(['MY BAD!', 'SLIPPED!', 'GOT TOO EXCITED']), 1.4);
    else if (res.why === 'broken up' && P.target && rnd() < 0.5) {
      const df = M.ents.filter(e => e.side === 'def').sort((a, b) => dist(a, P.target) - dist(b, P.target))[0];
      if (df && !S.talk.some(b => b.e === df)) x9Say(df, x9Pick(['NOT TODAY!', 'NO FLY ZONE!', 'LOCKED UP!']), 1.4, '#7a0a14');
    }
  }
}

// =====================================================================
// 10. RENDER HOOKS: bubbles + meters ride the camera, HUD sits on top
// =====================================================================
const _x9Cam = camPost;
camPost = function (ctx) {
  try { if (M && M.x9) x9DrawWorld(ctx); } catch (e) { console.warn('x9 draw', e); }
  return _x9Cam.apply(this, arguments);
};
const _x9Render = renderMatch;
renderMatch = function (ctx) {
  const r = _x9Render.apply(this, arguments);
  try { if (M) { X9(); x9DrawHud(ctx); } } catch (e) { console.warn('x9 hud', e); }
  return r;
};

// on-screen hints
function x9Hint(h) {
  if (!M || M.phase !== 'live' || !M.play || M.play.kick) return h;
  const P = M.play, B = M.ball, H = B && B.holder;
  if (H && H.team.isUser && B.state === 'held') {
    if (P.x9Read && !P.x9Read.done && !P.carrier && H === P.qb) return 'READ OPTION: K KEEP IT · OR LET THE BACK TAKE THE HANDOFF';
    if (P.x9Rpo && !P.isRun && H === P.qb && P.t < 1.1) return 'RPO: G GIVE TO THE BACK · OR THROW 1-5 (GREEN = OPEN)';
    if (H === P.qb && P.qb.role === 'qb' && !P.qbRan) return h + ' · GREEN OPEN / YELLOW TIGHT / RED COVERED';
    return h + ' · HOLD T PROTECT BALL' + (H === P.qb ? ' · L SLIDE' : '') + (P.x9Pitch && H === P.qb ? ' · P PITCH' : '');
  }
  if (!offC().isUser && M.ctrlEnt) {
    if (M.ctrlEnt.eng) return 'BLOCKED: PRESS SPACE WHEN THE WHITE MARK HITS GREEN TO BEAT HIM';
    return 'ARROWS MOVE · SPACE SWITCH · J JUMP THE ROUTE · K SWAT · B STRIP (GAMBLE) · V DIVE';
  }
  return h;
}

// =====================================================================
// 11. PLAY-CALL SCREEN: scouting tags + your custom plays
// =====================================================================
const X9_KEY = 'pixelGridiron.customPlays';
let X9_CP = [];
try { X9_CP = JSON.parse(LS.get(X9_KEY) || '[]') || []; if (!Array.isArray(X9_CP)) X9_CP = []; } catch (e) { X9_CP = []; }
function x9Reg() {
  for (const p of X9_CP) {
    p.t = 'pass'; p.x9 = true;
    for (const k in p.cr || {}) {
      const key = 'x9c_' + p.id + '_' + k;
      ROUTES[key] = { p: p.cr[k].map(a => a.slice()), sit: p.cs && p.cs[k] ? 1 : 0 };
      p.r[+k] = key;
    }
  }
}
x9Reg();
function x9SaveCP() { x9Reg(); LS.set(X9_KEY, JSON.stringify(X9_CP)); }
function x9DrawCustomDiags(root) {
  (root || document).querySelectorAll('canvas.x9diag').forEach(cv => { const p = X9_CP[+cv.dataset.i]; if (p && FORMS[p.f]) drawDiagram(cv, p, 'off'); });
}
const _x9DAD = drawAllDiagrams;
drawAllDiagrams = function (root) { const r = _x9DAD.apply(this, arguments); try { x9DrawCustomDiags(root); } catch (e) { } return r; };
const _x9SPC = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  const r = _x9SPC.apply(this, arguments);
  try { x9PlaycallExtras(); } catch (e) { console.warn('x9 playcall', e); }
  return r;
};
function x9PlaycallExtras() {
  const grid = document.querySelector('#pc .pcgrid');
  if (!grid || !M) return;
  const us = userSide(), user = M.T[us];
  if (M.poss !== us) return;
  const S = X9(), pb = OFF_PLAYBOOKS[user.offPB];
  grid.querySelectorAll('.pcard[data-act="callPlay"]').forEach(b => {
    const p = pb.plays[+b.dataset.i], v = p ? S.tend[p.n] || 0 : 0;
    if (v >= 1.75) b.insertAdjacentHTML('afterbegin', '<span class="x9tag hot">KEYED</span>');
    else if (v >= 1.5) b.insertAdjacentHTML('afterbegin', '<span class="x9tag">SCOUTED</span>');
  });
  if (!X9_CP.length) return;
  grid.insertAdjacentHTML('beforeend', X9_CP.map((p, i) => {
    const v = S.tend[p.n] || 0;
    return `<button class="pcard x9c" data-act="x9Call" data-i="${i}">${v >= 1.75 ? '<span class="x9tag hot">KEYED</span>' : v >= 1.5 ? '<span class="x9tag">SCOUTED</span>' : ''}<canvas class="x9diag" width="120" height="66" data-i="${i}"></canvas><b>${esc(p.n)}</b><small>MY PLAY · ${esc(FORMS[p.f] ? FORMS[p.f].name : '')}</small></button>`;
  }).join(''));
  x9DrawCustomDiags(grid);
}

// =====================================================================
// 12. CUSTOM PLAY CREATOR (Playbook tab)
// =====================================================================
const X9_DROPS = [['q', 'QUICK (3-STEP)'], ['5', '5-STEP'], ['7', '7-STEP'], ['pa', 'PLAY ACTION'], ['boot', 'BOOTLEG']];
const X9_ED = { K: 5, W: 300, H: 190, LOSY: 150 };
let X9E = null;
const _x9PB = Hub.r_playbook;
Hub.r_playbook = function () {
  const h = _x9PB.apply(this, arguments);
  const cards = X9_CP.map((p, i) => `<div class="pcard static x9c"><canvas class="x9diag" width="120" height="66" data-i="${i}"></canvas><b>${esc(p.n)}</b><small>${esc(FORMS[p.f] ? FORMS[p.f].name : '')} · PASS</small>
    <div class="x9row"><button class="btn xs" data-act="x9Edit" data-i="${i}">EDIT</button><button class="btn xs" data-act="x9Del" data-i="${i}">DELETE</button></div></div>`).join('');
  return h + `<div class="x9pb"><h3>MY PLAYS <small class="muted">Draw your own pass plays. They show up on the play-call screen when you are on offense.</small></h3>
    ${X9_CP.length ? `<div class="pcgrid">${cards}</div>` : '<p class="muted small">No custom plays yet.</p>'}
    <button class="btn" data-act="x9New" ${X9_CP.length >= 10 ? 'disabled' : ''}>+ CREATE A PLAY${X9_CP.length >= 10 ? ' (10 MAX)' : ''}</button></div>`;
};
function x9DefaultR(f) { return FORMS[f].skill.map(([pos]) => pos === 'WR' ? 'go' : pos === 'TE' ? 'flat' : 'pp'); }
function x9Open(i) {
  const src = i != null ? X9_CP[i] : null;
  const f = src ? src.f : 'gunDoubles';
  X9E = src ? { idx: i, id: src.id, n: src.n, f, drop: src.drop, r: src.r.map(r => String(r).startsWith('x9c_') ? 'draw' : r), cr: JSON.parse(JSON.stringify(src.cr || {})), cs: Object.assign({}, src.cs || {}), sel: 0 }
    : { idx: null, id: Date.now().toString(36), n: 'MY PLAY ' + (X9_CP.length + 1), f, drop: '5', r: x9DefaultR(f), cr: {}, cs: {}, sel: 0 };
  x9EdRender();
}
function x9EdRender() {
  const E = X9E, F = FORMS[E.f];
  const routes = Object.keys(ROUTES).filter(k => !k.startsWith('x9c_'));
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
  const slots = F.skill.map(([pos], i) => {
    const r = E.r[i] || 'pp';
    return `<div class="x9slot ${E.sel === i ? 'on' : ''}" data-act="x9Sel" data-i="${i}"><b>${i + 1}</b><span>${pos === 'FB' ? 'FB' : pos}</span>
      <select data-x9r="${i}">${opt('draw', 'DRAWN ROUTE', r)}${opt('pp', 'PASS PRO', r)}${opt('blk', 'BLOCK', r)}${routes.map(k => opt(k, k.replace(/([A-Z])/g, ' $1').toUpperCase(), r)).join('')}</select></div>`;
  }).join('');
  const sit = !!E.cs[E.sel];
  modal(`<h2>PLAY CREATOR</h2>
    <div class="x9ed">
      <div class="x9edl"><canvas id="x9cv" width="${X9_ED.W}" height="${X9_ED.H}"></canvas>
        <p class="small muted">Pick a receiver, then click the field to drop route points (up to 5). The ball is snapped from the middle of the blue line.</p>
        <div class="x9row"><button class="btn sm" data-act="x9Undo">UNDO POINT</button><button class="btn sm" data-act="x9Clr">CLEAR ROUTE</button>
        <button class="btn sm ${sit ? 'on' : ''}" data-act="x9Sit">ROUTE END: ${sit ? 'SIT DOWN' : 'KEEP RUNNING'}</button></div></div>
      <div class="x9edr">
        <label>NAME <input id="x9n" maxlength="20" value="${esc(E.n)}"></label>
        <label>FORMATION <select id="x9f">${Object.keys(FORMS).map(k => opt(k, FORMS[k].name, E.f)).join('')}</select></label>
        <label>QB DROP <select id="x9d">${X9_DROPS.map(([k, l]) => opt(k, l, E.drop)).join('')}</select></label>
        <div class="x9slots">${slots}</div>
        <div class="x9row"><button class="btn go" data-act="x9Save">SAVE PLAY</button><button class="btn" data-act="closeModal">CANCEL</button></div>
      </div></div>`, true);
  x9EdDraw();
  const cv = document.getElementById('x9cv');
  cv.addEventListener('pointerdown', x9EdClick);
}
function x9EdPt(fy, fx) { return [Math.round(X9_ED.W / 2 + fy * X9_ED.K), Math.round(X9_ED.LOSY - fx * X9_ED.K)]; }
function x9EdDraw() {
  const cv = document.getElementById('x9cv'); if (!cv || !X9E) return;
  const c = cv.getContext('2d'), E = X9E, F = FORMS[E.f], K = X9_ED.K, W = X9_ED.W, H = X9_ED.H, LY = X9_ED.LOSY;
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#2f7d32'; c.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 25) { c.fillStyle = (y / 25) % 2 ? '#2b752e' : '#327f35'; c.fillRect(0, y, W, 25); }
  c.fillStyle = 'rgba(255,255,255,0.35)';
  for (let yd = -5; yd <= 35; yd += 5) { const y = LY - yd * K; c.fillRect(0, y, W, 1); }
  c.fillStyle = 'rgba(255,255,255,0.5)'; for (let yd = -5; yd <= 35; yd++) { const y = LY - yd * K; c.fillRect(Math.round(W / 2 - 6.2 * K), y, 2, 1); c.fillRect(Math.round(W / 2 + 6.2 * K), y, 2, 1); }
  c.fillStyle = '#9ec5ff'; c.fillRect(0, LY, W, 1);
  const dot = (x, y, col, s) => { c.fillStyle = '#120e1e'; c.fillRect(x - s, y - s, s * 2 + 1, s * 2 + 1); c.fillStyle = col; c.fillRect(x - s + 1, y - s + 1, s * 2 - 1, s * 2 - 1); };
  const line = (pts, col, w) => {
    c.fillStyle = col;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
      for (let k = 0; k <= n; k++) c.fillRect(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), w, w);
    }
    if (pts.length > 1) { const [xa, ya] = pts[pts.length - 2], [xb, yb] = pts[pts.length - 1], a = Math.atan2(yb - ya, xb - xa); for (const d of [2.4, -2.4]) for (let s = 1; s <= 4; s++) c.fillRect(Math.round(xb - Math.cos(a + d * 0.3) * s), Math.round(yb - Math.sin(a + d * 0.3) * s), w, w); }
  };
  for (const y of [-5.6, -2.8, 0, 2.8, 5.6]) { const [x, yy] = x9EdPt(y, -0.6); dot(x, yy, '#dddddd', 2); }
  const [qx, qy] = x9EdPt(F.qb[1], F.qb[0]); dot(qx, qy, '#ffffff', 2);
  F.skill.forEach(([pos, dx, dy], i) => {
    const [x, y] = x9EdPt(dy, dx), r = E.r[i] || 'pp', sel = E.sel === i;
    const out = Math.abs(dy) < 0.5 ? 1 : Math.sign(dy);
    let pts = null;
    if (r === 'draw') pts = (E.cr[i] || []).map(([ax, ay]) => x9EdPt(dy + ay * out, dx + ax));
    else if (ROUTES[r]) pts = ROUTES[r].p.map(([ax, ay]) => x9EdPt(clamp(dy + ay * out, -29, 29), Math.min(dx + ax, 37)));
    if (pts && pts.length) line([[x, y]].concat(pts), sel ? '#7dfcff' : r === 'draw' ? '#62ff8a' : '#ffe866', sel ? 2 : 1);
    if (r === 'pp') { c.fillStyle = '#bbb'; c.fillRect(x - 3, y - 5, 7, 1); }
    if (r === 'blk') { c.fillStyle = '#bbb'; c.fillRect(x, y - 7, 1, 4); c.fillRect(x - 3, y - 7, 7, 1); }
    if (r === 'draw' && E.cr[i]) for (const p of pts) { c.fillStyle = '#120e1e'; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); c.fillStyle = sel ? '#7dfcff' : '#62ff8a'; c.fillRect(p[0], p[1], 1, 1); }
    dot(x, y, pos === 'WR' ? '#ffd000' : pos === 'TE' || pos === 'FB' ? '#ff9a3c' : '#7dff7d', sel ? 3 : 2);
    drawText(c, String(i + 1), x + 1, y + 5, 1, '#ffffff', 'center', '#000');
  });
}
function x9EdClick(ev) {
  const cv = ev.currentTarget, r = cv.getBoundingClientRect(), E = X9E; if (!E) return;
  const px = (ev.clientX - r.left) * X9_ED.W / r.width, py = (ev.clientY - r.top) * X9_ED.H / r.height;
  const fy = (px - X9_ED.W / 2) / X9_ED.K, fx = (X9_ED.LOSY - py) / X9_ED.K;
  const F = FORMS[E.f];
  // clicking a player picks him
  for (let i = 0; i < F.skill.length; i++) { const [, dx, dy] = F.skill[i], [x, y] = x9EdPt(dy, dx); if (Math.hypot(x - px, y - py) < 6) { x9EdSync(); E.sel = i; return x9EdRender(); } }
  x9EdSync();
  const [, sdx, sdy] = F.skill[E.sel];
  if (fx < sdx - 3) return;
  const out = Math.abs(sdy) < 0.5 ? 1 : Math.sign(sdy);
  const arr = E.r[E.sel] === 'draw' ? (E.cr[E.sel] || []) : [];
  if (arr.length >= 5) { toast('Up to 5 points per route'); return; }
  arr.push([+(fx - sdx).toFixed(1), +((clamp(fy, -26, 26) - sdy) * out).toFixed(1)]);
  E.cr[E.sel] = arr; E.r[E.sel] = 'draw';
  x9EdRender();
}
function x9EdSync() {
  const E = X9E; if (!E) return;
  const n = document.getElementById('x9n'); if (n) E.n = n.value;
  const d = document.getElementById('x9d'); if (d) E.drop = d.value;
  document.querySelectorAll('[data-x9r]').forEach(s => { const i = +s.dataset.x9r; E.r[i] = s.value; });
}
document.addEventListener('change', ev => {
  if (!X9E) return;
  const t = ev.target;
  if (t.id === 'x9f') { x9EdSync(); X9E.f = t.value; X9E.r = x9DefaultR(t.value); X9E.cr = {}; X9E.cs = {}; X9E.sel = 0; x9EdRender(); }
  else if (t.dataset && t.dataset.x9r != null) { x9EdSync(); X9E.sel = +t.dataset.x9r; x9EdRender(); }
  else if (t.id === 'x9d') x9EdSync();
});
function x9EdSave() {
  x9EdSync();
  const E = X9E, F = FORMS[E.f];
  const name = x9Safe(E.n).trim() || 'MY PLAY';
  const r = F.skill.map((_, i) => E.r[i] || 'pp');
  for (let i = 0; i < r.length; i++) if (r[i] === 'draw' && !(E.cr[i] && E.cr[i].length)) r[i] = 'pp';
  if (!r.some(x => x !== 'pp' && x !== 'blk')) { toast('Give at least one receiver a route', true); return; }
  const cr = {}, cs = {};
  r.forEach((x, i) => { if (x === 'draw') { cr[i] = E.cr[i]; if (E.cs[i]) cs[i] = 1; } });
  const play = { id: E.id, n: name, f: E.f, t: 'pass', drop: E.drop, r, cr, cs, x9: true };
  if (E.idx != null && X9_CP[E.idx]) X9_CP[E.idx] = play; else X9_CP.push(play);
  x9SaveCP();
  X9E = null; closeModal(); toast('Saved "' + name + '" to your playbook');
  if (typeof Hub !== 'undefined' && Hub.tab === 'playbook') Hub.render();
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset;
  const acts = {
    x9Call: () => { const p = X9_CP[+d.i]; if (p && M) callPlay(p); },
    x9New: () => x9Open(null),
    x9Edit: () => x9Open(+d.i),
    x9Del: () => { const p = X9_CP[+d.i]; if (p && confirm('Delete "' + p.n + '"?')) { X9_CP.splice(+d.i, 1); x9SaveCP(); Hub.render(); } },
    x9Sel: () => { if (ev.target.tagName === 'SELECT' || ev.target.tagName === 'OPTION') return; x9EdSync(); X9E.sel = +d.i; x9EdRender(); },
    x9Undo: () => { x9EdSync(); const a = X9E.cr[X9E.sel]; if (a && a.length) a.pop(); x9EdRender(); },
    x9Clr: () => { x9EdSync(); X9E.cr[X9E.sel] = []; x9EdRender(); },
    x9Sit: () => { x9EdSync(); X9E.cs[X9E.sel] = !X9E.cs[X9E.sel]; x9EdRender(); },
    x9Save: () => x9EdSave(),
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); acts[d.act](); }
  else if (d.act === 'closeModal') X9E = null;
}, true);

// =====================================================================
// 13. FRANCHISE TOUR: the guide walks through the new controls and add-ons
// =====================================================================
if (typeof x8Steps === 'function') {
  const K = (k) => (typeof x8K === 'function' ? x8K(k) : k);
  const ADD = {
    'SCOUTING & DRAFT': [
      { t: 'MY PLAYS', sel: '.x9pb', tab: 'playbook', say: `Down at the bottom of the PLAYBOOK is MY PLAYS. Hit CREATE A PLAY, pick a formation, then click the field to draw a route for each receiver. Save it and it shows up on the play-call screen with the rest of our plays.` },
    ],
    'THROWING': [
      { t: 'FIND THE OPEN MAN', game: 'x9open', say: `Those numbers over our receivers change color as the play goes. GREEN means he's open, YELLOW means it's tight, RED means he's covered. A Field General or Pocket Passer reads it right off the snap, everybody else a beat later.` },
    ],
    'RUNNING': [
      { t: 'READ OPTION & RPO', game: 'x9read', say: `On shotgun and pistol runs the QB reads the end marked READ. Press ${K('K')} to KEEP it yourself, then ${K('P')} to PITCH to the back trailing you. On RPO plays press ${K('G')} to GIVE it to the back, or just throw it.` },
      { t: 'BALL SECURITY', game: 'x9sec', say: `Hold ${K('T')} to TUCK the ball. You run a bit slower, but you almost never fumble. When the QB is running, ${K('L')} slides: the play ends right there and nobody gets a free shot at you. Strong backs, especially POWER BACKS, bounce off the first tackler.` },
    ],
    'DEFENSE': [
      { t: 'MAKE A PLAY ON THE BALL', game: 'x9def', say: `When the ball is in the air, get under it and press ${K('J')} to JUMP the route for a pick, or ${K('K')} to SWAT it down. Time it right, because jumping too early leaves you flat-footed. Near the carrier, ${K('B')} tries to STRIP the ball. Whiff and you miss the tackle too.` },
      { t: 'BEAT THE BLOCK', game: 'x9rush', say: `If a blocker locks you up, a meter pops up over your head. Press ${K('SPACE')} when the white mark hits the GREEN to swim or bull rush past him. PASS RUSHERS and BLITZERS get a bigger green zone. Miss and he holds you a little longer. And watch out: if a second guy is close, it's a GANG TACKLE.` },
    ],
    'THE LITTLE THINGS': [
      { t: 'MOMENTUM', game: 'x9mo', say: `See the MOMENTUM bar over the score? Big plays, sacks and turnovers fill it. Fill it all the way and the whole team gets a boost for 6 plays and the crowd goes nuts. A GAME-WINNING DRIVE late in the 4th gets a banner, a heartbeat and slow-mo on the play that decides it.` },
      { t: "THEY'RE WATCHING YOU", game: 'x9talk', say: `Run the same play over and over and the defense catches on: you'll see THEY'RE KEYED ON and they play it better. Mix it up. And yeah, we talk out there: play calls, trash talk, all of it. Don't take it personally.` },
    ],
  };
  const _x9Steps = x8Steps;
  x8Steps = function () {
    const out = [];
    for (const s of _x9Steps.apply(this, arguments)) { out.push(s); if (ADD[s.t]) out.push(...ADD[s.t]); }
    return out;
  };
  const keys = (list) => `<div class="x8keys">${list.map(s => { const [a, ...b] = s.split(' '); return `<div>${K(a)}<small>${b.join(' ')}</small></div>`; }).join('')}</div>`;
  const _x9Pic = x8GamePic;
  x8GamePic = function (k) {
    const fld = (inner) => `<div class="x8fld">${inner}</div>`;
    if (k === 'x9open') return fld(`<span class="x8p qb">QB</span><span class="x8p wr" style="left:70%;top:16%;background:#2e9a4a">1</span><span class="x8p wr" style="left:60%;top:44%;background:#c89a00">2</span><span class="x8p wr" style="left:76%;top:66%;background:#c8102e">3</span><span class="x8hint">GREEN OPEN · YELLOW TIGHT · RED COVERED</span>`);
    if (k === 'x9read') return keys(['K KEEP', 'P PITCH', 'G RPO GIVE']);
    if (k === 'x9sec') return keys(['T TUCK (HOLD)', 'L QB SLIDE']);
    if (k === 'x9def') return keys(['J JUMP', 'K SWAT', 'B STRIP', 'V DIVE']);
    if (k === 'x9rush') return `<div class="x9tmeter"><i class="g"></i><i class="m"></i></div><div class="x8keys">${['SPACE RUSH MOVE'].map(s => { const [a, ...b] = s.split(' '); return `<div>${K(a)}<small>${b.join(' ')}</small></div>`; }).join('')}</div>`;
    if (k === 'x9mo') return `<div class="x9tmo"><small>MOMENTUM</small><div><i class="a"></i><i class="c"></i><i class="h"></i></div></div>`;
    if (k === 'x9talk') return fld(`<span class="x9tb" style="left:12%;top:12%">OMAHA!</span><span class="x8p qb">QB</span><span class="x9tb r" style="left:52%;top:18%">I KNOW THIS ONE!</span><span class="x8p df" style="left:62%;top:52%">LB</span>`);
    return _x9Pic.apply(this, arguments);
  };
}

// =====================================================================
// 14. STYLE
// =====================================================================
(function x9Css() {
  const s = document.createElement('style');
  s.textContent = `
  .pcard{position:relative}
  .x9tag{position:absolute;top:3px;right:3px;font-size:9px;padding:1px 4px;background:#5a4f12;color:#ffe680;border:1px solid #ffd000;letter-spacing:1px;z-index:1}
  .x9tag.hot{background:#5a1220;color:#ffb0b8;border-color:#ff5a6a}
  .pcard.x9c{border-color:#62ff8a}
  .pcard.x9c b{color:#9dffb6}
  .x9pb{margin-top:18px;padding-top:12px;border-top:2px dashed #3a3460}
  .x9pb h3 small{display:block;font-size:11px;margin-top:3px;letter-spacing:0;text-transform:none}
  .x9row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
  .x9ed{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}
  .x9edl canvas{width:600px;max-width:100%;image-rendering:pixelated;border:2px solid #120e1e;cursor:crosshair;display:block}
  .x9edl{flex:1 1 420px;min-width:300px}
  .x9edr{flex:1 1 220px;display:flex;flex-direction:column;gap:8px}
  .x9edr label{display:flex;flex-direction:column;gap:3px;font-size:11px;letter-spacing:1px;color:#b8b2e0}
  .x9edr input,.x9edr select{background:#16122a;color:#fff;border:1px solid #4a4466;padding:4px;font:inherit}
  .x9slots{display:flex;flex-direction:column;gap:4px}
  .x9slot{display:grid;grid-template-columns:20px 32px 1fr;align-items:center;gap:6px;padding:3px 5px;border:1px solid #3a3460;background:#14102a;cursor:pointer}
  .x9slot.on{border-color:#7dfcff;background:#10283a}
  .x9slot b{color:#ffd000}
  .x9tmeter{position:relative;width:180px;height:12px;background:#5a5478;border:2px solid #120e1e;margin:8px 0 6px}
  .x9tmeter .g{position:absolute;left:40%;width:20%;top:0;bottom:0;background:#62ff8a}
  .x9tmeter .m{position:absolute;left:0;top:-3px;bottom:-3px;width:2px;background:#fff;animation:x9sweep 1.05s linear infinite alternate}
  @keyframes x9sweep{from{left:0}to{left:calc(100% - 2px)}}
  .x9tmo{margin:8px 0 10px;font-size:9px;color:#8f88c0}
  .x9tmo div{position:relative;width:200px;height:8px;background:#1e1a34;border:2px solid #120e1e;margin-top:4px}
  .x9tmo .a{position:absolute;right:50%;width:22%;top:0;bottom:0;background:#c8102e}
  .x9tmo .h{position:absolute;left:50%;width:46%;top:0;bottom:0;background:#ffd000;animation:x9blink .5s steps(2) infinite}
  .x9tmo .c{position:absolute;left:50%;width:2px;top:-3px;bottom:-3px;background:#fff;z-index:1}
  @keyframes x9blink{50%{background:#fff2a0}}
  .x9tb{position:absolute;font-size:8px;padding:2px 4px;background:#fff;color:#111;border:1px solid #120e1e;white-space:nowrap}
  .x9tb.r{color:#7a0a14}
  .x9slot select{background:#16122a;color:#fff;border:1px solid #4a4466;font:inherit;font-size:11px;padding:2px}
  `;
  document.head.appendChild(s);
})();
