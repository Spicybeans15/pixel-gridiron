// ===================== extras15: deeper gameplay =====================
//  1. HARD COUNT (H before the snap on offense): a jumpy defensive line can jump offsides
//  2. SACK ESCAPE: when a rusher wraps up your QB, mash SPACE to break free (once a play)
//  3. SCREENS: slip and tunnel screens in every playbook; the line releases downfield to block
//  4. SAFETY READ: before the snap your offense sees 0, 1 or 2 deep safeties and what that usually means
//  5. DEFENDER LOCK (L before the snap on defense): pick the defender you play and keep him; the camera follows
//  6. FATIGUE METERS: tired players show an energy bar before the snap
//  7. SMARTER CPU OFFENSE: clock management when trailing late (spikes, sideline throws), and quick
//     throws and screens against a defense that blitzes all the time
'use strict';

// ---------------------------------------------------------------------
// 3. screen routes and plays (added before anything reads the playbooks)
// ---------------------------------------------------------------------
ROUTES.screen = { p: [[-2.5, 2.5], [-2, 7]], sit: 1 };   // the back slips out behind the line
ROUTES.tunnel = { p: [[-1, -2.5], [-0.8, -6]], sit: 1 }; // the outside receiver comes back inside, behind the line
ROUTE_LABEL.screen = 'Screen'; ROUTE_LABEL.tunnel = 'Tunnel';
const X15_SCREENS = [
  { n: 'HB Slip Screen', f: 'gunDoubles', t: 'pass', drop: '5', screen: 4, r: ['go', 'go', 'blk', 'go', 'screen'] },
  { n: 'WR Tunnel Screen', f: 'gunSpread', t: 'pass', drop: 'q', screen: 0, r: ['tunnel', 'go', 'go', 'go', 'pp'] },
];
for (const k in OFF_PLAYBOOKS) {
  const pl = OFF_PLAYBOOKS[k].plays;
  for (const s of X15_SCREENS) if (!pl.some(p => p.n === s.n)) pl.push(Object.assign({}, s, { r: s.r.slice() }));
}

const x15UserOff = () => M && M.play && offC().isUser;
const x15UserDef = () => M && M.play && defC().isUser && !offC().isUser;

// ---------------------------------------------------------------------
// 1. hard count
// ---------------------------------------------------------------------
function x15HardCount() {
  if (!psActive() || !offC().isUser || M.twoPt) return;
  const P = M.play;
  P.x15hc = (P.x15hc || 0) + 1;
  if (P.x15hc > 2) { toastIf('The line won\'t fall for it again this play'); return; }
  const dl = M.ents.filter(e => e.side === 'def' && e.pos === 'DL');
  const awr = dl.length ? dl.reduce((a, e) => a + A(e, 'awr'), 0) / dl.length : 70;
  const loud = M.poss === 'home' ? 1.15 : 0.8; // your crowd goes quiet for you at home; on the road they can't hear you
  const bite = clamp(0.16 - (awr - 65) * 0.005, 0.04, 0.2) * loud * (P.x15hc === 1 ? 1 : 0.5);
  const qb = P.qb; floatText(qb.x, qb.y - 2, P.x15hc === 1 ? 'HUT... HUT!' : 'HUT! HUT! HUT!', '#ffffff');
  SFX.click();
  if (rnd() < bite) {
    const j = pick(dl.length ? dl : M.ents.filter(e => e.side === 'def'));
    if (j) { j.x = M.los - 0.9; floatText(j.x, j.y, 'JUMPED!', '#ffe000'); }
    GameUI.hidePresnap();
    preSnapFlag('OFFSIDES (HARD COUNT)', other(M.poss));
    return;
  }
  // nobody bit: it costs play clock, and now and then your own lineman flinches
  if (rnd() < 0.05) { GameUI.hidePresnap(); preSnapFlag('FALSE START', M.poss); return; }
  if (M.pclk != null) M.pclk = Math.max(1, M.pclk - 3);
  floatText(M.los + 2, M.ballY - 4, 'NO BITE', '#aaaaaa');
}

// ---------------------------------------------------------------------
// 2. sack escape
// ---------------------------------------------------------------------
const _x15Tackle = tackle;
tackle = function (d, c, sack, upended) {
  const P = M && M.play;
  if (sack && P && !P.kick && c === P.qb && c.team.isUser && !P.x15EscUsed && M.phase === 'live' && !M.watch) {
    P.x15EscUsed = true;
    const need = clamp(4 + Math.round((A(d, 'tck') - A(c, 'str')) / 14), 3, 7);
    P.x15Esc = { d, c, t: 0.9, n: 0, need, x: c.x, y: c.y, dx: d.x, dy: d.y };
    M.throwQ = [];
    x15EscFlash(P.x15Esc);
    SFX.noise(0.06, 0.1);
    return;
  }
  return _x15Tackle.apply(this, arguments);
};
function x15EscFlash(E, done) {
  if (typeof X9 !== 'function') return;
  const bar = '#'.repeat(E.n) + '-'.repeat(Math.max(0, E.need - E.n));
  X9().flash = { txt: done ? (done > 0 ? 'ESCAPED!' : 'SACKED') : 'MASH SPACE!', sub: done ? '' : 'BREAK FREE ' + bar, t: 0.2, life: done ? 1.1 : 9, col: done > 0 ? '#7dff7d' : '#ff6060' };
}
function x15EscTick(dt) {
  const P = M && M.play, E = P && P.x15Esc; if (!E) return;
  if (P.over || M.phase !== 'live') { P.x15Esc = null; return; }
  E.t -= dt;
  if (E.n >= E.need) {
    P.x15Esc = null;
    const d = E.d; d.fall = 1; d.fallT = 0; d.getUp = true; d.stun = 1; d.tackleCD = 1.2;
    E.c.elusiveT = 0.5; E.c.x += 0.4 * Math.sign(E.c.x - d.x || -1);
    floatText(E.c.x, E.c.y, 'ESCAPED!', '#7dff7d'); x15EscFlash(E, 1); SFX.catchB && SFX.catchB();
    try { hype(M.poss, 0.8); } catch (e) { }
  } else if (E.t <= 0) {
    P.x15Esc = null; x15EscFlash(E, -1);
    _x15Tackle(E.d, E.c, true, false);
  }
}
const _x15Check = checkTackles;
checkTackles = function (c) {
  const E = M && M.play && M.play.x15Esc;
  if (E && c === E.c) return; // nobody else piles on while he fights to get loose
  return _x15Check.apply(this, arguments);
};
window.addEventListener('keydown', (e) => {
  const E = M && M._loop && M.play && M.play.x15Esc; if (!E) return;
  if (e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { E.n++; x15EscFlash(E); SFX.tone && SFX.tone(300 + E.n * 60, 0.04, 'square', 0.03, 400); } }
  else if (/^[1-5xX]$/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); } // no throwing out of a bear hug
}, true);

// ---------------------------------------------------------------------
// 3. screens: the line holds a beat, then releases to the screen side
// ---------------------------------------------------------------------
const _x15OffB = offBehaviour;
offBehaviour = function (e, P) {
  const op = P.op;
  if (op && op.screen != null && e.role === 'ol' && !P.completion && !P.over && P.t > 0.95) {
    const tgt = P.skills[op.screen];
    if (tgt && M.ball.holder !== tgt) {
      const i = P.ol.indexOf(e);
      if (i >= 1 && i <= 3) { // guards and center leak out; the tackles keep blocking
        const side = Math.sign(tgt.y - M.ballY) || 1;
        moveTo(e, M.los + 2 + i * 1.2, clampY(tgt.y - side * (1 + i * 1.5)), 0.8); e.pose = 'run';
        return;
      }
    }
  }
  return _x15OffB.apply(this, arguments);
};
// the CPU quarterback throws the screen once the back has slipped out
const _x15Upd0 = update;
update = function (dt) {
  try {
    const P = M && M.play;
    if (P && M.phase === 'live' && !P.over && P.op && P.op.screen != null && !offC().isUser && M.ball.holder === P.qb && !P.windup && !P.x15ScrThrown && P.t > 1.15 && P.qb.role === 'qb') {
      const r = P.skills[P.op.screen];
      if (r && r.role === 'route' && !r.fall) { P.x15ScrThrown = true; throwTo(P.qb, r); }
    }
  } catch (e) { }
  return _x15Upd0.apply(this, arguments);
};

// ---------------------------------------------------------------------
// 5. defender lock
// ---------------------------------------------------------------------
const X15_LOCK_ORDER = ['CB1', 'CB2', 'CB3', 'CB4', 'S1', 'S2', 'LB1', 'LB2', 'LB3', 'LB4', 'DL1', 'DL2', 'DL3', 'DL4', 'DL5'];
function x15LockEnts() { return X15_LOCK_ORDER.map(d => M.ents.find(e => e.side === 'def' && e.did === d)).filter(Boolean); }
function x15ApplyLock() {
  if (!x15UserDef()) return;
  for (const e of M.ents) if (e.tag === 'YOU') e.tag = null;
  if (!M.x15Lock) return;
  const e = M.ents.find(x => x.side === 'def' && x.did === M.x15Lock);
  if (!e) return;
  M.ctrl = e; if (!e.tag) e.tag = 'YOU';
}
function x15CycleLock() {
  if (!psActive() || !x15UserDef()) return;
  const list = x15LockEnts(); if (!list.length) return;
  const i = M.x15Lock ? list.findIndex(e => e.did === M.x15Lock) : -1;
  const nx = list[i + 1];
  M.x15Lock = nx ? nx.did : null;
  if (!nx) { for (const e of M.ents) if (e.tag === 'YOU') e.tag = null; toastIf('Defender lock OFF: SPACE switches to the man nearest the ball'); }
  else { x15ApplyLock(); floatText(nx.x, nx.y, 'LOCKED: ' + nx.pos, '#7dd8ff'); }
  SFX.click(); GameUI.presnap();
}
const _x15Switch = switchDefender;
switchDefender = function () {
  if (M && M.x15Lock && M.ctrl && M.ctrl.team.isUser && !M.ctrl.fall && M.ctrl.did === M.x15Lock && M.ball && M.ball.holder !== M.ctrl) return; // locked on
  return _x15Switch.apply(this, arguments);
};

// ---------------------------------------------------------------------
// 7. CPU offense: clock management and beating the blitz
// ---------------------------------------------------------------------
const X15_SIDELINE = ['out', 'quickOut', 'corner', 'sail', 'comeback', 'fade'];
const _x15CpuOff = cpuOffPlay;
cpuOffPlay = function () {
  const pick0 = _x15CpuOff.apply(this, arguments);
  try {
    const pb = OFF_PLAYBOOKS[offC().offPB].plays, diff = scoreDiff();
    // trailing late: throw to the sidelines so the receiver can stop the clock
    if (M.qtr >= 4 && M.clock < 150 && diff < 0 && rnd() < 0.7) {
      const side = pb.filter(p => p.t === 'pass' && p.r.some(r => X15_SIDELINE.includes(r)));
      if (side.length) return pick(side);
    }
    // a defense that keeps blitzing gets quick throws and screens
    const B = M.x15Blitz || [];
    if (defC().isUser && B.length >= 4 && B.filter(Boolean).length / B.length >= 0.5 && rnd() < 0.6) {
      const quick = pb.filter(p => p.t === 'pass' && (p.drop === 'q' || p.screen != null));
      if (quick.length) { M.x15Beat = true; return pick(quick); }
    }
  } catch (e) { }
  return pick0;
};
function x15CpuSpike() {
  // same as your spike, for the CPU
  GameUI.hidePlaycall();
  const used = rint(2, 4);
  M.clock += Math.max(0, Math.min(M.lastRunoff, (M.lastRunoffBase || M.lastRunoff) - used));
  M.lastRunoff = 0; M.lastRunoffBase = 0;
  const qb = offC().L.QB[0]; if (qb) addStat(qb, 'att', 1);
  M.ts[M.poss].plays++; M.down++;
  pbpLog(`${qb ? pname(qb) : 'QB'} spikes the ball to stop the clock`, '', M.poss);
  M.phase = 'post'; M.ents = []; M.ball = null; M.play = null;
  SFX.whistle();
  queueBanner('SPIKED', `${offC().team.abbr} STOP THE CLOCK · ` + downStr(), 1.2, '#7dd8ff');
  queueBanner(null, null, 0, null, () => toPlaycall());
}
const _x15ToPC = toPlaycall;
toPlaycall = function () {
  const r = _x15ToPC.apply(this, arguments);
  try {
    const diff = scoreDiff();
    if (M.phase === 'playcall' && !offC().isUser && !M.twoPt && M.lastRunoff > 0 && M.down <= 3 && M.clock > 4 && M.clock < 45
      && (M.qtr === 2 || (M.qtr >= 4 && diff < 0 && diff >= -8)) && M.los >= 45 && rnd() < 0.7) x15CpuSpike();
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// play setup hooks: lock, blitz memory, "they're ready for it"
// ---------------------------------------------------------------------
const _x15Setup = setupPlay;
setupPlay = function (op, dp) {
  const r = _x15Setup.apply(this, arguments);
  try {
    if (!M.play || M.play.kick) return r;
    if (defC().isUser && !offC().isUser) {
      x15ApplyLock();
      if (!M.rebuild) {
        const blitz = (dp.rush || []).length > 0 || dp.cov === 'c0';
        (M.x15Blitz || (M.x15Blitz = [])).push(blitz); if (M.x15Blitz.length > 6) M.x15Blitz.shift();
        if (M.x15Beat && typeof x9Flash === 'function') x9Flash('THEY SEE THE BLITZ COMING', 'QUICK THROW CALLED', '#ff9040', 1.8);
      }
    }
    M.x15Beat = false;
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// 4 + 6. pre-snap overlay: safety read, fatigue meters
// ---------------------------------------------------------------------
function x15SafetyRead() {
  const deep = M.ents.filter(e => e.side === 'def' && (e.pos === 'S' || e.pos === 'CB') && e.x - M.los >= 9.5).length;
  if (deep >= 2) return { t: '2-HIGH', s: 'ZONE LIKELY · HIT THE SEAMS AND FLATS', c: '#7dd8ff' };
  if (deep === 1) return { t: '1-HIGH', s: 'MAN OR COVER 3 · GO OUTSIDE', c: '#ffd000' };
  return { t: '0-HIGH', s: 'BLITZ OR MAN · THROW QUICK', c: '#ff6060' };
}
const _x15Art = drawPlayArt;
drawPlayArt = function (ctx) {
  _x15Art.apply(this, arguments);
  try {
    ctx.globalAlpha = 1;
    const P = M.play; if (!P || P.kick) return;
    if (offC().isUser && !M.twoPt) {
      const R = x15SafetyRead(), X = sx(M.los + 9, M.camX), Y = sy(Math.max(3, M.ballY - 13)) - 10;
      const w = Math.max(textWidth(R.t, 1), textWidth(R.s, 1)) + 6;
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(X - Math.round(w / 2), Y - 2, w, 16);
      drawText(ctx, R.t, X, Y, 1, R.c, 'center'); drawText(ctx, R.s, X, Y + 7, 1, '#e8e4ff', 'center');
    }
    // tired players on your side: a little energy bar over the helmet
    for (const e of M.ents) {
      if (!e.team.isUser || !e.p || e.p._filler) continue;
      const en = energy(e.p); if (en >= 70) continue;
      const X = sx(e.x, M.camX) - 4, Y = sy(e.y) - 24;
      ctx.fillStyle = '#120e1e'; ctx.fillRect(X - 1, Y - 1, 10, 4);
      ctx.fillStyle = en < 45 ? '#ff4040' : en < 58 ? '#ff9040' : '#ffd000'; ctx.fillRect(X, Y, Math.max(1, Math.round(en / 100 * 8)), 2);
    }
  } catch (e) { }
};

// camera: with a locked defender, keep both him and the ball in the picture
const _x15Upd = update;
update = function (dt) {
  if (M && M.play && M.play.x15Esc && !M.paused) {
    const E = M.play.x15Esc;
    x15EscTick(dt);
    const r = _x15Upd.apply(this, arguments);
    if (M.play && M.play.x15Esc === E) { E.c.x = E.x; E.c.y = E.y; E.c.vx = E.c.vy = 0; E.d.x = E.dx; E.d.y = E.dy; E.d.vx = E.d.vy = 0; E.c.pose = 'carry'; E.d.pose = 'rush'; }
    return r;
  }
  const r = _x15Upd.apply(this, arguments);
  try {
    if (M && M.x15Lock && M.phase === 'live' && M.ctrlEnt && M.ctrlEnt.did === M.x15Lock && M.ball && !M.replay) {
      const viewYds = VIEW_W / YDX, mid = (M.ball.x + M.ctrlEnt.x) / 2;
      const tx = clamp(mid - viewYds / 2, -14, 114 - viewYds);
      M.camX += (tx - M.camX) * Math.min(1, dt * 3);
    }
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// pre-snap bar buttons and keys
// ---------------------------------------------------------------------
const _x15PsKey = presnapKey;
presnapKey = function (k) {
  if (psActive()) {
    const kl = k.length === 1 ? k.toLowerCase() : k, mode = (typeof GameUI !== 'undefined' && GameUI.psMode) || '';
    if (kl === 'h' && offC().isUser && !mode) { x15HardCount(); return true; }
    if (kl === 'l' && x15UserDef()) { x15CycleLock(); return true; }
  }
  return _x15PsKey.apply(this, arguments);
};
const _x15Ps = GameUI.presnap;
GameUI.presnap = function () {
  _x15Ps.apply(this, arguments);
  try {
    const el = $('#psbar'); if (!el || !el.classList.contains('on') || !M || !M.play) return;
    if (offC().isUser && !(this.psMode || '')) el.insertAdjacentHTML('beforeend', '<button class="pchip" data-act="x15HC">H · HARD COUNT</button>');
    else if (x15UserDef()) {
      const e = M.x15Lock && M.ents.find(x => x.side === 'def' && x.did === M.x15Lock);
      el.insertAdjacentHTML('beforeend', `<button class="pchip ${e ? 'on' : ''}" data-act="x15Lock">L · ${e ? 'LOCKED: ' + e.pos + ' #' + (e.p.num != null ? e.p.num : '') : 'LOCK A DEFENDER'}</button>`);
    }
  } catch (e) { }
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const acts = { x15HC: () => x15HardCount(), x15Lock: () => x15CycleLock() };
  if (acts[b.dataset.act]) { ev.stopPropagation(); ev.preventDefault(); acts[b.dataset.act](); b.blur(); }
}, true);

TIPS.push(
  'TIP: Press H before the snap for a HARD COUNT. A jumpy defensive line can jump offsides.',
  'TIP: Sacked? MASH SPACE to break free of the rusher.',
  'TIP: On defense, press L before the snap to lock onto one defender and play him all game.',
  'TIP: Before the snap, check the safeties: 2-HIGH means zone, 0-HIGH means the blitz is coming.',
);
const _x15Help = showHelp;
showHelp = function () {
  _x15Help.apply(this, arguments);
  const h = $('#modal .help'); if (!h) return;
  h.insertAdjacentHTML('afterbegin', `<h3>PRE-SNAP & POCKET</h3>
  <p><b>Hard count (H):</b> before the snap on offense, try to draw the defense offsides. Twice a play at most; if nobody bites it costs play clock, and your own line might flinch.</p>
  <p><b>Safety read:</b> before the snap your offense sees how many safeties are deep. 2-HIGH: zone, attack the seams. 1-HIGH: man or cover 3, go outside. 0-HIGH: blitz, throw quick.</p>
  <p><b>Sack escape:</b> when a rusher wraps up your QB, MASH SPACE before the bar runs out to break free. Once a play.</p>
  <p><b>Screens:</b> every playbook has an HB slip screen and a WR tunnel screen. The line holds for a beat, then releases to block downfield. Throw it before the rush gets there.</p>
  <p><b>Defender lock (L):</b> on defense before the snap, press L to cycle through your defenders and lock one. You play him every snap and SPACE won't switch you off him. The camera keeps him and the ball in view. Cycle past the last one to turn it off.</p>
  <p><b>Fatigue:</b> tired players on your team show an energy bar over their helmet before the snap. Sub them out.</p>`);
};
