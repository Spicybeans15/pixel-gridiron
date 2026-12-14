// ===================== extras12: hot zones, clutch moments, celebrations, trick plays, ball skills,
// on-fire drives, coach's challenges, changing weather, weekly game plans, training camp, the combine,
// contract counters & clauses, trophy games, ring of honor, loud section, record watch, season recap,
// photo mode, difficulty sliders and logo shapes =====================
'use strict';

const x12L = () => (window.LEAGUE && LEAGUE.teams ? LEAGUE : null);
const x12Live = () => !!(M && M.T && !M.watch && (M.T.home.isUser || M.T.away.isUser));
const x12Us = () => userSide();
function x12Hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; }
function x12Mail() { try { x7Mail.apply(null, arguments); } catch (e) { } }
function x12XP(n, why) { try { x10XP(n, why); } catch (e) { } }

// =====================================================================
// 1. QB HOT ZONES (3 depths x 3 lanes)
// =====================================================================
const X12_DEPTH = ['SHORT', 'MID', 'DEEP'], X12_LANE = ['LEFT', 'MIDDLE', 'RIGHT'];
function x12Zones(p) {
  if (!p || p.pos !== 'QB') return null;
  const s = p.stats || {}, z = [];
  const skill = (p.a.tha - 70) / 10 + ((s.att || 0) > 120 ? ((s.cmp || 0) / s.att - 0.63) * 12 : 0);
  for (let i = 0; i < 9; i++) {
    const r = x12Hash(p.id * 31 + i * 7 + (i >= 6 ? p.a.thp : 0));
    let v = r < 0.2 + skill * 0.05 + (i >= 6 ? (p.a.thp - 75) * 0.01 : 0) ? 1 : r > 0.82 - skill * 0.04 ? -1 : 0;
    if (p.hot >= 2 && v === 0 && r < 0.5) v = 1; // hot streaks heat up more of the field
    z.push(v);
  }
  return z;
}
function x12ZoneOf(qb, t) {
  const d = t.x - M.los, depth = d < 8 ? 0 : d < 18 ? 1 : 2;
  const lane = t.y < FIELD_W / 3 ? 0 : t.y < FIELD_W * 2 / 3 ? 1 : 2;
  return depth * 3 + lane;
}
function x12ZonesHtml(p) {
  const z = x12Zones(p); if (!z) return '';
  const cell = (v, i) => `<i class="${v > 0 ? 'hot' : v < 0 ? 'cold' : ''}" title="${X12_DEPTH[Math.floor(i / 3)]} ${X12_LANE[i % 3]}">${v > 0 ? '▲' : v < 0 ? '▼' : ''}</i>`;
  const rows = [2, 1, 0].map(d => `<div>${[0, 1, 2].map(l => cell(z[d * 3 + l], d * 3 + l)).join('')}<small>${X12_DEPTH[d]}</small></div>`).join('');
  return `<div class="x12zones"><b>HOT ZONES</b><div class="x12grid">${rows}</div><p class="small muted">▲ hot: sharper throws · ▼ cold: shakier · from his accuracy, arm and how he's throwing this season</p></div>`;
}
// clutch: 4th downs and one-score games in the last 2 minutes
function x12Clutch() {
  if (!M || !M.T || M.twoPt) return false;
  const diff = Math.abs(M.score.home - M.score.away);
  return M.down === 4 || (M.qtr >= 4 && M.clock < 120 && diff <= 8);
}
function x12Comp(p) { return p ? clamp((p.a.awr - 70) / 8 + ((p.tr || []).includes('clutch') ? 2 : 0), -3, 3.5) : 0; }
function x12With(p, k, d, fn) { if (!p || !d) return fn(); const o = p.a[k]; p.a[k] = clamp(o + d, 20, 99); try { return fn(); } finally { p.a[k] = o; } }
const _x12Release = releaseTo;
releaseTo = function (qb, r, kind) {
  let d = 0;
  try {
    const z = x12Zones(qb.p); if (z && r) d += z[x12ZoneOf(qb, r)] * 4;
    if (x12Clutch()) d += x12Comp(qb.p);
  } catch (e) { }
  const args = arguments;
  return x12With(qb.p, 'tha', Math.round(d), () => _x12Release.apply(this, args));
};
const _x12Kick = launchKick;
launchKick = function () {
  const kp = M && M.km && M.km.kp, args = arguments;
  const d = kp && x12Clutch() ? Math.round(x12Comp(kp) * 1.5) : 0;
  return x12With(kp, 'kac', d, () => _x12Kick.apply(this, args));
};

// =====================================================================
// 2. TRICK PLAYS: HOOK AND LATERAL, WILDCAT; defenses learn repeats
// =====================================================================
TRICKS.push(
  { n: 'HOOK & LATERAL', f: 'gunSpread', t: 'pass', drop: 'q', r: ['curl', 'go', 'go', 'curl', 'flat'], surprise: 0.35, trick: true, x12hook: true, tip: 'Hook route, then pitch it to a trailing teammate' },
  { n: 'WILDCAT', f: 'pistol', t: 'run', c: 'QB', delay: 0.15, path: [[-3.4, 0], [0.5, 2.6], [16, 4]], r: ['go', 'go', 'blk', 'go', 'blk'], surprise: 0.6, trick: true, x12wild: true, tip: 'Direct snap to the running back' },
);
const _x12Setup = setupPlay;
setupPlay = function (op, dp) {
  const reb = M && M.rebuild;
  if (M) { M.x12chal = null; if (!reb) x12HideChal(); }
  const r = _x12Setup.apply(this, arguments);
  const P = M && M.play; if (!P) return r;
  try {
    if (op && op.x12wild) {
      const rb = P.skills.find(s => s.pos === 'RB'), qb = P.qb;
      if (rb && qb) { const a = qb.p; qb.p = rb.p; rb.p = a; qb.pos = 'RB'; rb.pos = 'QB'; qb.skin = qb.p.skin || qb.skin; rb.skin = rb.p.skin || rb.skin; qb.pose = 'stance2'; }
    }
    if (op && op.trick && !reb) {
      const T = M.x12tr || (M.x12tr = {}), side = M.poss, key = side + op.n, n = T[key] || 0;
      if (P.surprise && n) { P.surprise *= Math.pow(0.5, n); if (offC().isUser) floatText(M.los + 4, M.ballY - 4, n >= 2 ? 'THEY KNOW IT\'S COMING' : 'THEY\'VE SEEN THIS', '#ff9040'); }
      T[key] = n + 1;
    }
    if (!reb && x12Clutch() && x12Live() && !P.x12cl) { P.x12cl = true; floatText(M.los - 2, M.ballY - 6, 'CLUTCH TIME', '#ffd000'); try { SFX.swell(0.8, 2.2); } catch (e) { } }
  } catch (e) { console.warn(e); }
  return r;
};

// =====================================================================
// 3. ON-FIRE DRIVES (three big plays in a row)
// =====================================================================
const _x12A = A;
A = function (e, k) {
  let v = _x12A(e, k);
  if (M && M.x12fire && e && e.team && e.team.side === M.x12fire) v += 3;
  return v;
};
function x12Fire(side) {
  if (M.x12fire === side) return;
  M.x12fire = side; M.x12fireP = M.poss;
  floatText(M.los, M.ballY - 6, M.T[side].team.abbr + ' ON FIRE!', '#ff7a2a');
  pbpLog(`${M.T[side].team.abbr} is ON FIRE: three big plays in a row`, 'big', side);
  try { SFX.swell(1, 2.6); } catch (e) { }
}
function x12FireCheck(P, r, pre) {
  if (P.kick || M.twoPt || !r) return;
  const o = pre.poss, d = other(o);
  const g = r.kind === 'td' ? 100 - pre.los : r.spot != null ? r.spot - pre.los : 0;
  const offBig = !P.turnover && (r.kind === 'td' || g >= 15);
  const defBig = P.turnover || r.kind === 'sack' || r.kind === 'deftd' || r.kind === 'safety';
  // three big plays within six snaps (any big play by the other side wipes the streak); a cooldown after each fire
  const n = M.x12snap = (M.x12snap || 0) + 1, H = M.x12big || (M.x12big = { home: [], away: [] }), CD = M.x12cd || (M.x12cd = { home: -99, away: -99 });
  const who = offBig ? o : defBig ? d : null; if (!who) return;
  H[other(who)] = [];
  H[who] = H[who].filter(s => n - s < 6).concat(n);
  if (H[who].length >= 3 && n - CD[who] > 12 && !M.x12fire) { x12Fire(who); H[who] = []; CD[who] = n; }
}

// =====================================================================
// 4. BALL SKILLS: jump-ball timing (J) and strip attempts (X) on defense
// =====================================================================
function x12UserDef() { return M && M.T && !M.watch && defC().isUser && M.phase === 'live' && M.play && !M.play.kick && !M.play.over; }
function x12JumpCand() {
  const B = M.ball, c = M.ctrl;
  if (!x12UserDef() || !B || B.state !== 'air' || !c || c.fall) return null;
  return dist(c, { x: B.tx, y: B.ty }) < 3.6 ? c : null;
}
// on offense: your targeted receiver can high-point the ball with the same J timing
function x12UserOff() { return M && M.T && !M.watch && offC().isUser && M.phase === 'live' && M.play && !M.play.kick && !M.play.over; }
function x12JumpOffCand() {
  const B = M.ball, r = B && B.target;
  if (!x12UserOff() || !B || B.state !== 'air' || !r || r.side !== 'off' || r.fall || r === M.play.qb) return null;
  return dist(r, { x: B.tx, y: B.ty }) < 3.6 ? r : null;
}
function x12BallSkills() {
  const P = M.play;
  const j = KEYS.j || KEYS.J; if (j) { KEYS.j = KEYS.J = false; }
  if (j && !P.x12jump) {
    const d = x12JumpCand(), c = d || x12JumpOffCand();
    if (c) {
      const k = clamp(M.ball.t / M.ball.T, 0, 1), off = !d;
      P.x12jump = { q: k >= 0.81 && k <= 0.90 ? 2 : (k >= 0.66 && k <= 1) ? 1 : 0, e: c, off };
      if (!off) { c.pose = 'jump'; c.poseHold = 0.35; } // a receiver keeps running his route and leaps at the catch
      floatText(c.x, c.y - 2, (off ? ['MISTIMED', 'GOOD JUMP', 'HIGH POINT!'] : ['MISTIMED', 'GOOD JUMP', 'PERFECT TIMING'])[P.x12jump.q], ['#ff6060', '#ffd000', '#7dff7d'][P.x12jump.q]);
      if (!P.x12jump.q && !off) { c.stun = 0.35; }
    }
  }
  const x = KEYS.x || KEYS.X;
  if (x && x12UserDef() && !P.x12strip) {
    const c = M.ctrl, h = M.ball.holder;
    if (c && h && h.side === 'off' && !c.fall && dist(c, h) < 1.5) {
      KEYS.x = KEYS.X = false; P.x12strip = true;
      const ch = clamp(0.16 + (A(c, 'str') - A(h, 'str')) * 0.004 + (A(c, 'tck') - 70) * 0.002, 0.06, 0.32);
      if (rnd() < ch) { floatText(c.x, c.y - 2, 'STRIPPED!', '#ffd000'); try { looseBall(h, c); } catch (e) { } }
      else { floatText(c.x, c.y - 2, 'STRIP MISSED', '#ff9040'); c.stun = 0.4; }
    }
  }
}
const _x12Catch = resolveCatch;
resolveCatch = function () {
  const B = M.ball, P = M.play, J = P && P.x12jump;
  // offense: a well-timed jump makes the catch much likelier (even in traffic), a mistimed one makes it harder
  if (J && J.off && !J.used && B && B.target === J.e) {
    J.used = true;
    const near = !J.e.fall && dist(J.e, { x: B.tx, y: B.ty }) < 2.2;
    const bonus = near ? [-10, 15, 30][J.q] : 0;
    if (near && J.q) { J.e.pose = 'jump'; J.e.poseHold = 0.3; }
    if (bonus) return x12With(J.e.p, 'cth', bonus, () => resolveCatch.apply(this, arguments));
  }
  try {
    if (J && !J.off && J.q && !B.tipped && !J.e.fall) {
      const land = { x: B.tx, y: B.ty }, dd = dist(J.e, land);
      if (dd < 2.2) {
        const r = B.target, edge = (A(J.e, 'cov') - (r ? A(r, 'cth') : 70)) * 0.004;
        const pInt = clamp((J.q === 2 ? 0.42 : 0.18) + edge, 0.08, 0.6), pBrk = J.q === 2 ? 0.38 : 0.32, x = rnd();
        if (x < pInt) { floatText(J.e.x, J.e.y - 2, 'SKY HIGH PICK!', '#ffd000'); return interception(J.e); }
        if (x < pInt + pBrk) { B.state = 'dead'; B.z = 0; floatText(J.e.x, J.e.y, 'SWATTED!', '#ff6060'); try { addStat(J.e.p, 'pd', 1); } catch (e) { } return endPlay({ kind: 'inc', spot: M.los, why: 'broken up' }); }
      }
    }
  } catch (e) { console.warn(e); }
  // clutch: composed receivers hang on, shaky ones feel it
  const r = B && B.target;
  if (r && x12Clutch() && x12Live()) return x12With(r.p, 'cth', Math.round(x12Comp(r.p) * 1.2), () => _x12Catch.apply(this, arguments));
  return _x12Catch.apply(this, arguments);
};
// the timing meter and strip prompt
const _x12Bug = drawScoreBug;
drawScoreBug = function (ctx) {
  if (M && M.x12photo) return;
  _x12Bug.apply(this, arguments);
  try {
    const d = x12JumpCand(), c = d || x12JumpOffCand(), P = M.play;
    if (c && !P.x12jump) {
      const k = clamp(M.ball.t / M.ball.T, 0, 1), W = 90, x = Math.round(VIEW_W / 2 - W / 2), y = 26;
      ctx.fillStyle = 'rgba(6,5,16,0.85)'; ctx.fillRect(x - 2, y - 10, W + 4, 18);
      ctx.fillStyle = '#3a3460'; ctx.fillRect(x, y, W, 5);
      ctx.fillStyle = '#ffd000'; ctx.fillRect(x + Math.round(W * 0.66), y, Math.round(W * 0.34), 5);
      ctx.fillStyle = '#62ff8a'; ctx.fillRect(x + Math.round(W * 0.81), y, Math.round(W * 0.09), 5);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x + Math.round(W * k) - 1, y - 2, 2, 9);
      drawText(ctx, d ? 'J: JUMP FOR IT' : 'J: HIGH POINT IT', VIEW_W / 2, y - 8, 1, '#ffffff', 'center');
    }
    if (x12UserDef() && !P.x12strip && M.ctrl && M.ball.holder && M.ball.holder.side === 'off' && dist(M.ctrl, M.ball.holder) < 2.2) drawText(ctx, 'X: STRIP', VIEW_W / 2, 30, 1, '#ffd000', 'center', '#000');
    if (M.x12fire) drawText(ctx, M.T[M.x12fire].team.abbr + ' ON FIRE', VIEW_W - 6, VIEW_H - 30, 1, Math.floor(M.time * 6) % 2 ? '#ff7a2a' : '#ffd000', 'right', '#000');
    if (P && P.x12cl && M.phase !== 'live') drawText(ctx, 'CLUTCH', VIEW_W - 6, VIEW_H - 38, 1, '#ffd000', 'right', '#000');
  } catch (e) { }
};

// =====================================================================
// 5. HOOK & LATERAL pitch, photo-mode camera, ball skills: per-frame
// =====================================================================
const _x12Update = update;
update = function (dt) {
  if (M && M.x12photo) {
    const s = dt * 40;
    if (KEYS.ArrowRight) M.camX = clamp(M.camX + s, -14, 114 - VIEW_W / YDX);
    if (KEYS.ArrowLeft) M.camX = clamp(M.camX - s, -14, 114 - VIEW_W / YDX);
    if (KEYS.ArrowDown) M.camY = clamp((M.camY || 0) + s * 3, 0, CAMY_MAX);
    if (KEYS.ArrowUp) M.camY = clamp((M.camY || 0) - s * 3, 0, CAMY_MAX);
    return;
  }
  try { if (M && M.phase === 'live' && M.play) { x12BallSkills(); x12Lateral(); } } catch (e) { console.warn(e); }
  return _x12Update.apply(this, arguments);
};
function x12Lateral() {
  const P = M.play, op = P.op, c = P.carrier;
  if (!op || !op.x12hook || P.x12lat || P.over || !P.completion || !c || M.ball.holder !== c || P.t - P.catchT < 0.3) return;
  const threat = M.ents.some(d => d.side === 'def' && !d.fall && !d.eng && dist(d, c) < 2.4);
  if (!threat && P.t - P.catchT < 0.9) return;
  let best = null, bd = 7;
  for (const e of M.ents) {
    if (e.side !== 'off' || e === c || e.pos === 'OL' || e === P.qb || e.fall || e.eng) continue;
    const d = dist(e, c); if (d < bd && e.x < c.x + 1.5) { bd = d; best = e; }
  }
  P.x12lat = true;
  if (!best) return;
  giveBall(best); P.carrier = best; best.role = 'runner'; best.pose = 'catch'; best.poseHold = 0.2; c.role = 'blk';
  if (best.team.isUser) M.ctrl = best;
  floatText(best.x, best.y - 2, 'LATERAL!', '#7dd8ff'); try { SFX.catchB(); } catch (e) { }
}

// =====================================================================
// 6. TOUCHDOWN CELEBRATIONS (your call, your risk)
// =====================================================================
const X12_CEL = [['spike', 'SPIKE IT', 'Safe. Classic.', 0, 0], ['dance', 'TEAM DANCE', 'Fans love it · small flag risk', 0.08, 1], ['show', 'SHOW-OFF', 'Crowd goes wild · real flag risk', 0.35, 3]];
function x12CelShow(side, who) {
  x12CelHide();
  const cv = document.getElementById('cv'); if (!cv || !cv.parentElement) return;
  const el = document.createElement('div'); el.id = 'x12cel'; el.className = 'x12cel';
  el.innerHTML = `<b>CELEBRATE!</b>${X12_CEL.map(([k, n, d]) => `<button class="btn xs" data-act="x12Cel" data-k="${k}"><b>${n}</b><small>${d}</small></button>`).join('')}`;
  cv.parentElement.appendChild(el);
  M.x12cel = { side, who, t: setTimeout(x12CelHide, 3200) };
}
function x12CelHide() { const el = document.getElementById('x12cel'); if (el) el.remove(); if (M && M.x12cel && M.x12cel.t) clearTimeout(M.x12cel.t); }
function x12CelPick(k) {
  const C = M && M.x12cel; if (!C) return; x12CelHide(); M.x12cel = null;
  const c = X12_CEL.find(x => x[0] === k); if (!c) return;
  const w = C.who;
  if (w) { w.pose = 'celebrate'; w.poseHold = 3; floatText(w.x, w.y - 3, c[1] + '!', '#ffd000'); }
  try { hype(C.side, 1 + c[4] * 0.5); SFX.swell(1, 2 + c[4]); } catch (e) { }
  const L = x12L(); if (L && M.opts.franchise && c[4]) { const u = userTeam(); u.fans = clamp((u.fans || 50) + c[4] * 0.4, 0, 100); }
  if (rnd() < c[3]) { M.x12unsp = C.side; pbpLog(`FLAG: unsportsmanlike conduct on ${M.T[C.side].team.abbr} (celebration) — 15 yards on the kickoff`, 'pen', C.side); floatText(M.los - 6, M.ballY, 'FLAG! UNSPORTSMANLIKE', '#ffd000'); }
}
const _x12KO = kickoffTo;
kickoffTo = function (side, sub, from) {
  if (M && M.x12unsp && M.x12unsp === other(side)) { M.x12unsp = null; return _x12KO.call(this, side, 'UNSPORTSMANLIKE: KICKING FROM THE 20', 20); }
  return _x12KO.apply(this, arguments);
};

// =====================================================================
// 7. COACH'S CHALLENGE: a near-catch ruled incomplete (shares the game's challenge flags)
// =====================================================================
function x12HideChal() { }
function x12ChalLeft() { return M.xChalLeft == null ? 2 : M.xChalLeft; }
function x12ChalCheck(P, r, pre) {
  if (!x12Live() || P.kick || M.twoPt || P.turnover || pre.poss !== x12Us() || pre.down >= 4 || M.opts.practice) return;
  if (x12ChalLeft() <= 0 || (M.T[x12Us()].to || 0) <= 0) return;
  const B = M.ball, rec = P.target;
  if (r.kind === 'inc' && /^(dive|broken up|dropped)$/.test(r.why || '') && B && B.tx != null && B.tx < 99 && B.tx > pre.los + 1 && rec && dist(rec, { x: B.tx, y: B.ty }) < 2.5)
    M.x12chal = { pre, land: { x: B.tx, y: B.ty }, odds: r.why === 'dive' ? 0.42 : r.why === 'dropped' ? 0.25 : 0.3, rec, passer: P.passer, why: r.why };
  if (M.x12chal && M.phase === 'playcall') try { GameUI.showPlaycall(); } catch (e) { }
}
const _x12PC = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  _x12PC.apply(this, arguments);
  try {
    const pc = $('#pc'), C = M && M.x12chal;
    if (pc && C && !M.xChal && x12ChalLeft() > 0 && M.T[x12Us()].to > 0 && M.poss === C.pre.poss)
      pc.insertAdjacentHTML('afterbegin', `<div class="xchal"><button class="btn" data-act="x12Chal">🚩 CHALLENGE: IT WAS A CATCH (${x12ChalLeft()} LEFT)</button>
        <small>${C.why === 'dive' ? 'The diving catch was ruled incomplete.' : C.why === 'dropped' ? 'Ruled a drop. Did he have control?' : 'Ruled broken up. Did he get two feet down first?'} Win it and it's a catch; lose it and you lose a timeout. ~${Math.round(C.odds * 100)}% to overturn.</small></div>`);
  } catch (e) { }
};
function x12ChalGo() {
  const C = M.x12chal; if (!C) return; M.x12chal = null;
  const us = x12Us(), user = M.T[us];
  if (x12ChalLeft() <= 0 || user.to <= 0) return toast('No challenges left', true);
  M.xChalLeft = x12ChalLeft() - 1;
  GameUI.hidePlaycall(); M.phase = 'banner';
  queueBanner('CHALLENGE!', `${user.team.abbr} THROWS THE RED FLAG`, 1.5, '#ff4f6d');
  queueBanner('UNDER REVIEW', 'WAS IT A CATCH?', 2.4, '#ffffff');
  try { SFX.whistle && SFX.whistle(); } catch (e) { }
  const win = rnd() < C.odds;
  queueBanner(null, null, 0, null, () => {
    if (win) {
      const pre = C.pre, g = Math.round(C.land.x - pre.los);
      M.los = clamp(Math.round(C.land.x), 1, 99);
      if (g >= pre.togo) { M.down = 1; M.togo = Math.min(10, 100 - M.los); } else { M.down = pre.down + 1; M.togo = pre.togo - g; }
      try { addStat(C.passer.p, 'cmp', 1); addStat(C.passer.p, 'pyds', g); addStat(C.rec.p, 'rec', 1); addStat(C.rec.p, 'ryds', g); M.ts[us].pyds += g; M.ts[us].yds += g; } catch (e) { }
      pbpLog(`${user.team.abbr} challenge: the call is OVERTURNED — catch${C.rec && C.rec.p ? ' by ' + pname(C.rec.p) : ''} for ${g} yards`, 'big', us);
      queueBanner('CALL OVERTURNED', 'IT\'S A CATCH!', 2, '#62ff8a');
      hype(us, 1.2);
    } else {
      user.to = Math.max(0, user.to - 1);
      pbpLog(`${user.team.abbr} challenge: the ruling on the field STANDS — timeout charged`, '', us);
      queueBanner('RULING STANDS', 'YOU LOSE A TIMEOUT', 2, '#ff5a6a');
    }
    queueBanner(null, null, 0, null, () => toPlaycall());
  });
}const _x12Finish = finishPlay;
finishPlay = function () {
  const P = M.play, r = P && P.result;
  const pre = { poss: M.poss, down: M.down, togo: M.togo, los: M.los };
  const willPen = P && !P.penDone && !P.kick && !M.twoPt;
  const out = _x12Finish.apply(this, arguments);
  try {
    if (P && (!willPen || P.penDone) && M.phase !== 'flag') {
      x12FireCheck(P, r, pre);
      x12ChalCheck(P, r, pre);
      if (M.x12fire && M.poss !== M.x12fireP) { M.x12fire = null; M.x12run = { home: 0, away: 0 }; }
      if (r && r.kind === 'td' && x12Live() && pre.poss === x12Us() && !M.opts.practice) setTimeout(() => x12CelShow(pre.poss, P.carrier), 300);
    }
  } catch (e) { console.warn(e); }
  return out;
};

// =====================================================================
// 8. WEATHER THAT CHANGES DURING THE GAME
// =====================================================================
function x12Weather() {
  if (!M || !M.wx || M.x12wq === M.qtr) return;
  const first = M.x12wq == null; M.x12wq = M.qtr; if (first || M.opts.practice) return;
  const w = M.wx; let msg = null;
  if (w.k === 'clear' && rnd() < 0.16) { w.k = 'rain'; msg = 'RAIN STARTS TO FALL'; }
  else if (w.k === 'rain' && rnd() < 0.25) { w.k = 'clear'; msg = 'THE RAIN LETS UP'; }
  else if (w.k === 'snow' && rnd() < 0.3) { msg = 'THE SNOW IS COMING DOWN HARDER'; M.x12snow = (M.x12snow || 0) + 0.25; }
  if (rnd() < 0.3) { const o = w.wind || 0; w.wind = clamp(Math.round(o + (rnd() - 0.4) * 12), 0, 30); if (w.wind >= 14 && o < 14) msg = (msg ? msg + ' · ' : '') + 'THE WIND PICKS UP'; }
  if (msg) { M.wxP = null; pbpLog('WEATHER: ' + msg.toLowerCase(), 'q'); try { GameUI.ticker('WEATHER: ' + msg, 'q'); } catch (e) { } try { toast(msg); } catch (e) { } }
}
const _x12Field = drawField;
drawField = function (ctx, camX, a, b, t, stad) {
  try {
    if (stad && M) {
      if (M.x12snow) stad.snow = Math.min(1, (stad.snow || 0) + M.x12snow);
      const L = x12L();
      if (L && M.opts.franchise && L.x12ring && L.x12ring.length && stad.home && stad.home.id === L.user) stad.ribbon = (stad.ribbon || '') + 'RING OF HONOR: ' + L.x12ring.slice(-6).map(r => r.n.toUpperCase() + (r.num != null ? ' ' + r.num : '')).join('  +  ') + '    +    ';
    }
  } catch (e) { }
  return _x12Field.apply(this, arguments);
};

// =====================================================================
// 9. WEEKLY GAME PLAN
// =====================================================================
const X12_GP = {
  run: { n: 'ESTABLISH THE RUN', d: '120+ rushing yards', m: { rblk: 2 } },
  deep: { n: 'AIR IT OUT', d: '260+ passing yards', m: { acc: 2 } },
  ball: { n: 'PROTECT THE BALL', d: 'no turnovers', m: { cth: 2 } },
  stop: { n: 'STOP THE RUN', d: 'hold them under 90 rushing yards', m: { tck: 2 } },
  heat: { n: 'PRESSURE THE QB', d: '3+ sacks', m: { prs: 2 } },
  clock: { n: 'WIN TIME OF POSSESSION', d: 'have the ball longer than they do', m: { rblk: 1, cth: 1 } },
};
function x12GPModal() {
  const L = x12L(), u = userTeam(), g = typeof nextGame === 'function' ? null : null;
  window._x12gpSel = [];
  modal(`<h2>THIS WEEK'S GAME PLAN</h2><p class="small">Pick <b>2 focuses</b>. Each gives a small in-game boost, and hitting it earns coach XP and morale.</p>
    <div class="x12gp">${Object.entries(X12_GP).map(([k, f]) => `<button class="fopt" data-act="x12GPSel" data-k="${k}"><b>${f.n}</b><small>Goal: ${f.d} · +${Object.values(f.m).reduce((a, b) => a + b, 0)} ${Object.keys(f.m).map(x => ({ rblk: 'run block', acc: 'accuracy', cth: 'hands', tck: 'tackling', prs: 'pass rush' })[x]).join(' / ')}</small></button>`).join('')}</div>
    <div class="center"><button class="btn" data-act="x12GPGo" data-skip="1">PLAY WITHOUT A PLAN</button><button class="btn big" data-act="x12GPGo" id="x12gpGo" disabled>LOCK IN & PLAY ▶</button></div>`, true);
}
function x12GPSel(k, el) {
  const S = window._x12gpSel || (window._x12gpSel = []);
  const i = S.indexOf(k); if (i >= 0) S.splice(i, 1); else { if (S.length >= 2) S.shift(); S.push(k); }
  document.querySelectorAll('[data-act="x12GPSel"]').forEach(b => b.classList.toggle('on', S.includes(b.dataset.k)));
  const go = $('#x12gpGo'); if (go) go.disabled = S.length !== 2;
}
function x12GPGo(skip) {
  const L = x12L(); if (!L) return;
  L.x12gp = skip ? null : { s: L.season, w: L.week, ph: L.phase, f: (window._x12gpSel || []).slice(0, 2) };
  closeModal(); window._x12gpOK = true;
  try { playFranchiseGame(); } finally { window._x12gpOK = false; }
}
const _x12PFG = playFranchiseGame;
playFranchiseGame = function () {
  const L = x12L();
  if (L && !window._x12gpOK && !window._x12AutoTest && (L.phase === 'regular' || L.phase === 'playoffs')) return x12GPModal();
  return _x12PFG.apply(this, arguments);
};
const _x12SM = startMatch;
startMatch = function (opts) {
  const r = _x12SM.apply(this, arguments);
  try {
    const L = x12L();
    if (M && opts && opts.franchise && L) {
      const G = L.x12gp;
      if (G && G.s === L.season && G.w === L.week && G.ph === L.phase) {
        M.x12gp = G.f.slice(); const us = x12Us(), u = M.T[us], m = u.mods = Object.assign({}, u.mods);
        for (const k of M.x12gp) for (const [a, v] of Object.entries(X12_GP[k].m)) m[a] = (m[a] || 0) + v;
        L.x12gp = null;
      }
      const tr = x12TroFor(opts.home, opts.away);
      if (tr) { M.x12tro = tr.k; setTimeout(() => { try { queueBanner('RIVALRY WEEK', tr.n, 2, '#ffd000'); } catch (e) { } }, 50); }
    }
  } catch (e) { console.warn(e); }
  return r;
};
function x12MS(s) { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function x12GPEval() {
  if (!M || !M.x12gp || M.x12gpDone) return;
  M.x12gpDone = true;
  const us = x12Us(), th = other(us), T = M.ts[us], O = M.ts[th], out = [];
  const sacks = O.sacks || 0;
  const res = { run: T.ryds >= 120, deep: T.pyds >= 260, ball: (T.to || 0) === 0, stop: O.ryds < 90, heat: sacks >= 3, clock: (T.top || 0) > (O.top || 0) };
  const val = { run: `${T.ryds} rush yds`, deep: `${T.pyds} pass yds`, ball: `${T.to || 0} turnovers`, stop: `${O.ryds} rush yds allowed`, heat: `${sacks} sacks`, clock: `${x12MS(T.top)} vs ${x12MS(O.top)}` };
  let hit = 0;
  for (const k of M.x12gp) { const ok = res[k]; if (ok) hit++; out.push(`${ok ? '✓' : '✕'} ${X12_GP[k].n} (${val[k]})`); }
  M.x12gpTxt = out;
  const L = x12L(); if (!L) return;
  if (hit) { x12XP(hit * 40, 'game plan'); for (const p of userTeam().roster) { if (p.mor != null) p.mor = Math.min(100, p.mor + hit); } }
  x12Mail(`gp-${L.season}-${L.phase}-${L.week}`, 'COORDINATORS', `Game plan: ${hit}/2 goals hit`, out.join(' · ') + (hit ? ` · +${hit * 40} coach XP` : ''), [], 0);
}
const _x12Final = GameUI.showFinal;
GameUI.showFinal = function () {
  _x12Final.apply(this, arguments);
  try {
    x12CelHide(); x12HideChal();
    x12GPEval();
    if (M && M.x12gpTxt) { const box = document.querySelector('#final .mbox'); if (box && !box.querySelector('.x12gpres')) { const h = box.querySelector('.finalsc') || box.querySelector('h2'); (h || box).insertAdjacentHTML('afterend', `<div class="panel x12gpres"><b>GAME PLAN</b>${M.x12gpTxt.map(t => `<p class="small ${t[0] === '✓' ? 'pos' : 'neg'}">${esc(t)}</p>`).join('')}</div>`); } }
  } catch (e) { console.warn(e); }
};

// =====================================================================
// 10. TRAINING CAMP DRILLS
// =====================================================================
const X12_DRILLS = {
  qb: { n: 'PASSING TARGETS', pos: ['QB'], k: 'tha', d: 'Stop the needle in the bullseye. Accuracy.' },
  ol: { n: 'PASS PRO REPS', pos: ['OL', 'TE'], k: 'blk', d: 'Anchor at the right moment. Blocking.' },
  wr: { n: 'ROUTE TREE', pos: ['WR', 'TE', 'RB'], k: 'cth', d: 'Snap the cut on time. Hands.' },
  dl: { n: 'PASS RUSH', pos: ['DL', 'LB'], k: 'prs', d: 'Beat the snap count. Pass rush.' },
  db: { n: 'COVERAGE', pos: ['CB', 'S', 'LB'], k: 'cov', d: 'Break on the ball. Coverage.' },
};
function x12CampOpen() { const L = x12L(); if (!L) return false; return ((L.phase === 'regular' && L.week === 1) || L.phase === 'fa') && !(L.x12camp && L.x12camp[L.phase === 'fa' ? L.season + 1 : L.season]); }
function x12CampKey() { const L = x12L(); return L.phase === 'fa' ? L.season + 1 : L.season; }
function x12CampModal() {
  const L = x12L(); if (!L || !x12CampOpen()) return toast('Training camp opens in the preseason.');
  const C = window._x12C = window._x12C || { done: [], res: [] };
  const u = userTeam(), left = 3 - C.done.length;
  if (left <= 0) return x12CampEnd();
  modal(`<h2>TRAINING CAMP · DRILL ${C.done.length + 1} OF 3</h2><p class="small">Pick a drill and a player, then stop the needle in the green. Three tries. Great camps raise ratings (up to his potential) and show you his true ceiling.</p>
    <div class="x12drills">${Object.entries(X12_DRILLS).filter(([k]) => !C.done.includes(k)).map(([k, D]) => {
      const opts = u.roster.filter(p => D.pos.includes(p.pos)).sort((a, b) => (b.pot - b.ovr) - (a.pot - a.ovr)).slice(0, 8);
      return `<div class="panel"><b>${D.n}</b><p class="small muted">${D.d}</p><select id="x12dp-${k}">${opts.map(p => `<option value="${p.id}">${p.pos} ${esc(p.fn[0])}. ${esc(p.ln)} · ${p.ovr} OVR · AGE ${p.age}</option>`).join('')}</select><button class="btn sm" data-act="x12Drill" data-k="${k}">RUN DRILL ▶</button></div>`;
    }).join('')}</div>
    <div class="center"><button class="btn" data-act="x12CampEnd">FINISH CAMP EARLY</button></div>`, true);
}
function x12Drill(k) {
  const sel = $('#x12dp-' + k), f = sel && findPlayer(+sel.value); if (!f) return toast('Pick a player first.', true);
  const D = X12_DRILLS[k], p = f.p;
  const R = window._x12R = { k, id: p.id, tries: 0, hits: 0, pos: 0, dir: 1, sp: 1.25 + rnd() * 0.4, on: true };
  modal(`<h2>${D.n}</h2><p><b>${p.pos} ${esc(p.fn)} ${esc(p.ln)}</b> · ${p.ovr} OVR</p>
    <div class="x12meter"><div class="x12zone" style="left:${40}%;width:${20}%"></div><div class="x12sweet" style="left:46%;width:8%"></div><i id="x12needle"></i></div>
    <p class="center" id="x12dmsg">Try 1 of 3 · press SPACE or STOP</p><div class="center"><button class="btn big" data-act="x12Stop">STOP</button></div>`);
  R.t0 = performance.now(); R.ph0 = 0;
  const tick = () => {
    if (!R.on || window._x12R !== R) return;
    x12DrillPos(R);
    const n = $('#x12needle'); if (n) n.style.left = (R.pos * 100) + '%'; else { R.on = false; return; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
// the needle's position comes from the clock, so a slow frame never moves it
function x12DrillPos(R) {
  const ph = R.ph0 + (performance.now() - R.t0) / 1000 * R.sp * (0.8 + R.tries * 0.25), f = ph % 2;
  R.ph = ph; R.pos = f < 1 ? f : 2 - f;
  return R.pos;
}
function x12Stop() {
  const R = window._x12R; if (!R || !R.on) return;
  x12DrillPos(R); R.ph0 = R.ph; R.t0 = performance.now();
  const d = Math.abs(R.pos - 0.5), q = d < 0.04 ? 2 : d < 0.1 ? 1 : 0;
  R.hits += q; R.tries++;
  const m = $('#x12dmsg'); if (m) m.innerHTML = `${['MISS', 'GOOD', 'PERFECT!'][q]} · ${R.tries < 3 ? `Try ${R.tries + 1} of 3` : 'Drill complete'}`;
  if (R.tries >= 3) { R.on = false; setTimeout(() => x12DrillDone(R), 650); }
}
function x12DrillDone(R) {
  const f = findPlayer(R.id), C = window._x12C; if (!f || !C) return;
  const p = f.p, D = X12_DRILLS[R.k];
  let gain = R.hits >= 5 ? 3 : R.hits >= 3 ? 2 : R.hits >= 1 ? 1 : 0, got = 0;
  for (let i = 0; i < gain; i++) { if (typeof spCanRaise === 'function' && !spCanRaise(p, D.k)) break; p.a[D.k]++; got++; }
  p.ovr = calcOvr(p.pos, p.a);
  if (R.hits >= 3) p.x12seen = true; // his true ceiling shows on scouting reports
  C.done.push(R.k); C.res.push(`${D.n}: ${p.pos} ${p.fn} ${p.ln} ${got ? '+' + got + ' ' + D.k.toUpperCase() : 'no gain'}${R.hits >= 3 ? ` · ceiling ${p.pot}` : ''}`);
  toast(`${p.fn} ${p.ln}: ${got ? '+' + got + ' ' + D.k.toUpperCase() : 'no gain this time'}${R.hits >= 3 ? ` · true potential ${p.pot}` : ''}`);
  if (C.done.length >= 3) x12CampEnd(); else x12CampModal();
}
function x12CampEnd() {
  const L = x12L(), C = window._x12C || { res: [] };
  (L.x12camp || (L.x12camp = {}))[x12CampKey()] = C.res.slice();
  window._x12C = null; closeModal();
  if (C.res.length) { L.news.unshift(`TRAINING CAMP: ${C.res.join(' · ')}`); x12XP(30 * C.res.length, 'camp'); }
  try { saveLeague(); } catch (e) { } Hub.render();
}

// =====================================================================
// 11. THE SCOUTING COMBINE
// =====================================================================
function x12Combine() {
  const L = x12L(); if (!L || !L.draftClass || !L.draftClass.length) return null;
  if (L.x12comb === L.season && L.draftClass[0].x12c) return L.draftClass;
  const risers = [], fallers = [];
  for (const p of L.draftClass) {
    const forty = 4.24 + (99 - p.a.spd) * 0.021 + (99 - p.a.agi) * 0.004 + gauss() * 0.05;
    const bench = Math.max(4, Math.round(6 + p.a.str * 0.24 + gauss() * 2.5));
    const cone = 6.55 + (99 - p.a.agi) * 0.012 + gauss() * 0.07;
    const r = rnd(); let st = 0;
    if (r < 0.08) { st = rint(2, 4); p.pot = clamp(p.pot + st, p.ovr, 99); risers.push(p); }
    else if (r > 0.94) { st = -rint(2, 4); p.pot = clamp(p.pot + st, p.ovr, 99); fallers.push(p); }
    p.x12c = { f: forty.toFixed(2), b: bench, c: cone.toFixed(2), st };
  }
  L.x12comb = L.season;
  const nm = p => `${p.pos} ${p.fn} ${p.ln}`;
  if (risers.length) L.news.unshift(`COMBINE: stock up for ${risers.slice(0, 4).map(nm).join(', ')}.`);
  if (fallers.length) L.news.unshift(`COMBINE: questions about ${fallers.slice(0, 3).map(nm).join(', ')} after a rough workout.`);
  x12Mail(`comb-${L.season}`, 'SCOUTING DEPT', 'Combine results are in', `${L.draftClass.length} prospects worked out. ${risers.length} helped themselves, ${fallers.length} hurt their stock. See the COMBINE board in SCOUTING.`, [{ l: 'SCOUTING', act: 'tab', tab: 'scout' }], 1);
  return L.draftClass;
}
function x12CombineHtml() {
  const L = x12L(); if (!L || !L.draftClass || !L.draftClass.length) return '';
  const ready = L.phase === 'playoffs' || L.phase === 'resign' || L.phase === 'draft' || (L.phase === 'regular' && L.week >= 16);
  if (!ready) return `<div class="panel x12comb"><h3>THE COMBINE</h3><p class="small muted">Prospects work out after week 15: 40-yard dash, bench press and the 3-cone drill. Some will surprise you.</p></div>`;
  x12Combine();
  const list = L.draftClass.slice().sort((a, b) => draftValue(b) - draftValue(a)).slice(0, 24);
  return `<div class="panel x12comb"><h3>THE COMBINE <small class="muted">top prospects</small></h3><table class="tbl small"><tr><th>PLAYER</th><th>POS</th><th>40 YD</th><th>BENCH</th><th>3-CONE</th><th>STOCK</th></tr>
    ${list.map(p => `<tr><td class="link" data-act="player" data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}</td><td>${p.pos}</td><td>${p.x12c.f}</td><td>${p.x12c.b}</td><td>${p.x12c.c}</td><td class="${p.x12c.st > 0 ? 'pos' : p.x12c.st < 0 ? 'neg' : 'muted'}">${p.x12c.st > 0 ? '▲ RISING' : p.x12c.st < 0 ? '▼ FALLING' : '—'}</td></tr>`).join('')}</table></div>`;
}

// =====================================================================
// 12. CONTRACT TALKS: counter-offers and clauses
// =====================================================================
const X12_CL = { ntc: ['NO-TRADE CLAUSE', 'He can\'t be traded. Worth about 6% to him.', 0.06], inc: ['INCENTIVE PACKAGE', 'Bonuses for hitting position targets. Worth about 4% to him.', 0.04] };
function x12ClMul(p) { const c = Hub._x12cl; if (!c || c.pid !== p.id) return 1; return 1 + (c.ntc ? 0.06 : 0) + (c.inc ? 0.04 : 0); }
const _x12Eval = evalOffer;
evalOffer = function (p, offer, ask) { return _x12Eval.apply(this, arguments) * x12ClMul(p); };
const _x12Neg = negotiate;
negotiate = function (id, kind) {
  const f = findPlayer(id);
  Hub._x12cl = { pid: id, ntc: false, inc: false, kind };
  _x12Neg.apply(this, arguments);
  try {
    const sum = $('#ngSum'); if (!sum || !f) return;
    sum.insertAdjacentHTML('beforebegin', `<div class="x12cl">${Object.entries(X12_CL).map(([k, c]) => `<label class="x12chk"><input type="checkbox" id="x12cl-${k}"> <b>${c[0]}</b> <small class="muted">${c[1]}</small></label>`).join('')}</div>`);
    for (const k of Object.keys(X12_CL)) $('#x12cl-' + k).addEventListener('change', ev => { Hub._x12cl[k] = ev.target.checked; $('#ngAr').dispatchEvent(new Event('input')); });
  } catch (e) { console.warn(e); }
};
const _x12Submit = submitOffer;
submitOffer = function (id, kind) {
  const f = findPlayer(id), p = f && f.p, before = p && (kind === 'ext' ? p.ext : p.contract);
  const cl = Object.assign({}, Hub._x12cl || {});
  const out = _x12Submit.apply(this, arguments);
  try {
    if (!p) return out;
    if (kind === 'fa') { if (p.userBid) p.x12cl = (cl.ntc || cl.inc) ? { ntc: cl.ntc, inc: cl.inc } : null; return out; }
    const now = p.ext;
    if (now && now !== before) { x12ApplyCl(p, now, cl); return out; }
    // refused: the agent counters
    const msg = $('#ngMsg'); if (!msg || !Hub._ng) return out;
    const { st, ask } = Hub._ng, offer = { aav: st.aav, yrs: st.yrs, gpct: st.g / 100 };
    if (_x12Eval(p, offer, ask) * x12ClMul(p) < 0.8 || p.noNeg) return out;
    let a = st.aav;
    for (let i = 0; i < 200 && _x12Eval(p, { aav: a, yrs: st.yrs, gpct: st.g / 100 }, ask) * x12ClMul(p) < 1.0; i++) a = round2(a + 0.05);
    const ex = $('#x12counter'); if (ex) ex.remove();
    msg.insertAdjacentHTML('afterend', `<div id="x12counter" class="panel x12counter"><b>AGENT COUNTERS:</b> ${money(a)}/yr · ${st.yrs} yrs · ${st.g}% guaranteed${cl.ntc ? ' · no-trade clause' : ''}${cl.inc ? ' · incentives' : ''}
      <div class="center"><button class="btn sm" data-act="x12Counter" data-id="${p.id}" data-a="${a}">ACCEPT COUNTER</button></div></div>`);
  } catch (e) { console.warn(e); }
  return out;
};
function x12ApplyCl(p, c, cl) {
  if (!c || !cl) return;
  if (cl.ntc) c.ntc = true;
  if (cl.inc) { try { x7AttachInc(p, c); } catch (e) { } }
  if (cl.ntc || cl.inc) { try { LEAGUE.news.unshift(`${p.fn} ${p.ln}'s deal includes ${[cl.ntc ? 'a no-trade clause' : '', cl.inc ? 'an incentive package' : ''].filter(Boolean).join(' and ')}.`); } catch (e) { } }
}
function x12Counter(id, a) {
  const r = $('#ngAr'); if (!r) return;
  r.max = Math.max(+r.max, a); r.value = a; r.dispatchEvent(new Event('input'));
  submitOffer(id, 'ext');
}
const _x12Sign = signPlayer;
signPlayer = function (t, p, contract) {
  const r = _x12Sign.apply(this, arguments);
  try { const L = x12L(); if (L && t && t.id === L.user && p.x12cl) { x12ApplyCl(p, contract || p.contract, p.x12cl); p.x12cl = null; } } catch (e) { }
  return r;
};
const _x12Inelig = tradeIneligible;
tradeIneligible = function (p) {
  const r = _x12Inelig.apply(this, arguments); if (r) return r;
  if (p && p.contract && p.contract.ntc) return `${p.fn} ${p.ln} has a no-trade clause.`;
  return r;
};

// =====================================================================
// 13. TROPHY GAMES WITH CONFERENCE RIVALS
// =====================================================================
const X12_TRO = ['THE IRON SKILLET', 'THE OLD LANTERN', 'THE GOLDEN SPIKE', 'THE BORDER BELL', 'THE COPPER KETTLE', 'THE SILVER SPUR', 'THE GRANITE CUP', 'THE RIVER OAR', 'THE PRAIRIE PLOW', 'THE HARBOR ANCHOR', 'THE MILE MARKER', 'THE BRASS COMPASS'];
function x12Tros() {
  const L = x12L(); if (!L) return [];
  const u = userTeam();
  if (!L.x12tro || L.x12tro.u !== L.user) L.x12tro = { u: L.user, list: [], s: null };
  const T = L.x12tro;
  // every season, make sure at least two conference opponents on the schedule are trophy games
  if (T.s !== L.season && L.schedule) {
    T.s = L.season;
    const opp = [...new Set(L.schedule.flat().filter(g => g.h === u.id || g.a === u.id).map(g => g.h === u.id ? g.a : g.h))];
    const have = opp.filter(id => T.list.some(t => t.tid === id)).length;
    const cand = shuffle(opp.filter(id => !T.list.some(t => t.tid === id) && L.teams[id].conf === u.conf));
    const used = T.list.map(t => t.n), names = X12_TRO.filter(n => !used.includes(n));
    for (let i = 0; i < Math.max(0, 2 - have) && cand[i] != null && names[i]; i++) {
      const t = L.teams[cand[i]];
      T.list.push({ k: [u.id, t.id].sort((a, b) => a - b).join('-'), tid: t.id, n: names[i], h: rnd() < 0.5 ? u.id : t.id, w: 0, l: 0, since: L.season });
      L.news.unshift(`TROPHY GAME: ${u.abbr} and ${t.abbr} will play for ${names[i]} this season.`);
    }
  }
  return T.list;
}
function x12TroFor(a, b) {
  if (!a || !b) return null;
  const k = [a.id, b.id].sort((x, y) => x - y).join('-');
  return x12Tros().find(t => t.k === k) || null;
}
const _x12AR = applyResult;
applyResult = function (g, hs, as) {
  _x12AR.apply(this, arguments);
  try {
    const L = x12L(); if (!L || L.phase === 'playoffs' && false) return;
    if (g.h !== L.user && g.a !== L.user) return;
    const tr = x12Tros().find(t => t.tid === (g.h === L.user ? g.a : g.h)); if (!tr) return;
    if (hs === as) return;
    const win = (g.h === L.user) === (hs > as), opp = L.teams[tr.tid], u = userTeam();
    if (win) tr.w++; else tr.l++;
    const had = tr.h === u.id; tr.h = win ? u.id : opp.id;
    if (win && !had) { L.news.unshift(`TROPHY GAME: ${u.abbr} take ${tr.n} back from ${opp.abbr}!`); u.fans = clamp((u.fans || 50) + 3, 0, 100); try { L.owner.sec = clamp(L.owner.sec + 2, 0, 100); } catch (e) { } x12Mail(`tro-${tr.k}-${L.season}-${L.week}`, 'THE BEAT WRITER', `${tr.n} comes home`, `You beat ${opp.city} and the trophy is back in your building. The fans (+3) and the owner noticed.`, [], 1); }
    else if (!win && had) { L.news.unshift(`TROPHY GAME: ${opp.abbr} take ${tr.n} from ${u.abbr}.`); u.fans = clamp((u.fans || 50) - 2, 0, 100); try { L.owner.sec = clamp(L.owner.sec - 2, 0, 100); } catch (e) { } x12Mail(`trol-${tr.k}-${L.season}-${L.week}`, 'THE BEAT WRITER', `${tr.n} leaves town`, `${opp.city} beat you and took the trophy. The fans (-2) and the owner are not happy.`, [], 1); }
    else if (win) L.news.unshift(`TROPHY GAME: ${u.abbr} keep ${tr.n}.`);
  } catch (e) { console.warn(e); }
};
function x12TroHtml() {
  const L = x12L(), list = x12Tros(); if (!list.length) return '';
  return `<div class="panel x12tro"><h3>TROPHY CASE</h3>${list.map(t => { const o = L.teams[t.tid], mine = t.h === L.user; return `<div class="goal"><span><b class="${mine ? 'pos' : 'muted'}">${mine ? '★ ' : ''}${t.n}</b> <small class="muted">vs ${esc(o.city)} · ${t.w}-${t.l} under you</small></span><b class="${mine ? 'pos' : 'neg'}">${mine ? 'YOURS' : 'HELD BY ' + esc(o.abbr)}</b></div>`; }).join('')}</div>`;
}

// =====================================================================
// 14. RING OF HONOR
// =====================================================================
const _x12Roll = rolloverSeason;
rolloverSeason = function () {
  try { const L = x12L(); for (const t of L.teams) for (const p of t.roster.concat(psOf(t), irOf(t))) { p.x12y = p.x12y || {}; p.x12y[t.id] = (p.x12y[t.id] || 0) + 1; p.x12pk = Math.max(p.x12pk || 0, p.ovr); } } catch (e) { }
  return _x12Roll.apply(this, arguments);
};
const _x12Ret = processRetirements;
processRetirements = function (list) {
  try {
    const L = x12L(), u = L && userTeam();
    if (u) for (const p of list || []) {
      const yrs = (p.x12y && p.x12y[u.id]) || 0;
      if (p._lastTid !== u.id && !(yrs >= 4)) continue;
      if (yrs < 4 || !((p.ap || 0) >= 1 || (p.aw || []).length || (p.x10as || 0) >= 2 || (p.x12pk || 0) >= 86)) continue;
      const c = { id: p.id, n: `${p.fn} ${p.ln}`, pos: p.pos, num: p.num, yrs, s: L.season, line: statTxt(p.cs || p.stats || {}), ap: p.ap || 0 };
      (L.x12ringQ || (L.x12ringQ = [])).push(c);
      x12Mail(`ring-${p.id}`, 'TEAM HISTORIAN', `Ring of Honor: ${p.pos} ${c.n}?`, `${c.n} retired after ${yrs} seasons with you${c.ap ? `, ${c.ap}× All-Pro` : ''}. Put him in the Ring of Honor?`, [{ l: `INDUCT & RETIRE #${p.num}`, act: 'x12Ring', id: p.id, y: 2, hot: true }, { l: 'INDUCT', act: 'x12Ring', id: p.id, y: 1 }, { l: 'NOT NOW', act: 'x12Ring', id: p.id, y: 0 }], 2);
    }
  } catch (e) { console.warn(e); }
  return _x12Ret.apply(this, arguments);
};
function x12Ring(id, y) {
  const L = x12L(); const Q = L.x12ringQ || []; const i = Q.findIndex(c => c.id === id); if (i < 0) return toast('That decision was already made.');
  const c = Q.splice(i, 1)[0];
  try { const m = x7Inbox().find(x => x.key === `ring-${id}` || (x.acts || []).some(a => +a.id === id && a.act === 'x12Ring')); if (m) m.done = y ? 'INDUCTED' : 'PASSED'; } catch (e) { }
  if (!y) { Hub.render(); return; }
  c.retired = y === 2; if (!c.retired) c.num = null;
  (L.x12ring || (L.x12ring = [])).push(c);
  L.news.unshift(`RING OF HONOR: ${c.pos} ${c.n} is inducted${c.retired ? ` and his #${c.num ?? ''} is retired` : ''}.`);
  userTeam().fans = clamp((userTeam().fans || 50) + 2, 0, 100);
  modal(`<div class="x12ceremony"><h2>RING OF HONOR</h2><div class="x12banner"><b>${esc(c.n.toUpperCase())}</b><span>${c.pos}${c.retired ? ' · #' + c.num : ''}</span><small>${c.yrs} SEASONS${c.ap ? ' · ' + c.ap + '× ALL-PRO' : ''}</small></div>
    <p class="small">${esc(c.line)}</p><p class="small muted">His banner now hangs in your stadium and his name rides the ribbon boards at home games.</p><div class="center"><button class="btn big" data-act="closeModal">WHAT A CAREER</button></div></div>`);
  try { SFX.td(); } catch (e) { }
  Hub.render();
}
function x12RingHtml() {
  const L = x12L(); const R = (L && L.x12ring) || [];
  return `<div class="panel x12ringp"><h3>RING OF HONOR</h3>${R.length ? `<div class="x12banners">${R.map(c => `<div class="x12banner sm"><b>${esc(c.n.toUpperCase())}</b><span>${c.pos}${c.retired ? ' · #' + c.num : ''}</span><small>${c.s - c.yrs + 1}-${c.s}</small></div>`).join('')}</div>` : '<p class="small muted">Stars who spend 4+ seasons with you and retire as All-Pros, All-Stars or award winners can be inducted.</p>'}</div>`;
}

// =====================================================================
// 15. STADIUM: THE LOUD SECTION
// =====================================================================
STADIUM_UP.loud = { n: 'THE LOUD SECTION', d: 'A standing-room section behind the visitors: a bigger home-field edge and more false starts for road teams', cost: [18, 32, 50] };
const _x12HE = homeEdge;
homeEdge = function (t) { return _x12HE.apply(this, arguments) + stadLvl(t, 'loud') * 0.45; };
const _x12Snap = snapBall;
snapBall = function () {
  try {
    const P = M && M.play, L = x12L();
    if (P && !P.kick && !M.twoPt && M.phase === 'presnap' && L && M.opts.franchise && M.poss === 'away') {
      const lv = stadLvl(M.T.home.team, 'loud');
      if (lv && rnd() < lv * 0.007 * (GSET.pen != null ? GSET.pen : 1)) { GameUI.hidePresnap(); floatText(M.los, M.ballY - 4, 'TOO LOUD!', '#ffd000'); return preSnapFlag('FALSE START', M.poss); }
    }
  } catch (e) { }
  return _x12Snap.apply(this, arguments);
};

// =====================================================================
// 16. RECORD WATCH
// =====================================================================
function x12RecWatch() {
  const L = x12L(); if (!L || !L.records) return [];
  const all = [];
  for (const t of L.teams) for (const p of t.roster.concat(irOf(t))) all.push({ p, t });
  const out = [];
  for (const [k, n] of REC_KEYS) {
    const rec = (L.records.season[k] || [])[0]; if (!rec || !rec.v) continue;
    const best = all.filter(x => x.p.stats && x.p.stats[k]).sort((a, b) => b.p.stats[k] - a.p.stats[k])[0]; if (!best) continue;
    const v = best.p.stats[k], gp = best.p.stats.gp || L.week - 1 || 1, pace = Math.round(v / gp * 17);
    out.push({ k, n, rec, p: best.p, t: best.t, v, pace, broke: v > rec.v });
  }
  return out;
}
function x12RecCheck() {
  const L = x12L(); if (!L || L.phase !== 'regular') return;
  L.x12rb = L.x12rb || {};
  for (const r of x12RecWatch()) {
    const key = L.season + r.k;
    if (r.broke && !L.x12rb[key]) {
      L.x12rb[key] = 1;
      L.news.unshift(`RECORD BROKEN: ${r.t.abbr} ${r.p.pos} ${r.p.fn} ${r.p.ln} now has ${r.v} ${r.n.toLowerCase()}, passing ${r.rec.n}'s ${r.rec.v} (${r.rec.yr}).`);
      x12Mail(`rec-${key}`, 'LEAGUE OFFICE', `Record broken: ${r.n}`, `${r.p.fn} ${r.p.ln} (${r.t.abbr}) passed ${r.rec.n}'s single-season mark of ${r.rec.v}.`, [{ l: 'VIEW PLAYER', act: 'player', id: r.p.id }], r.t.id === L.user ? 2 : 0);
      try { x6Post('record', `${r.p.fn} ${r.p.ln} just broke the single-season ${r.n.toLowerCase()} record. History!`, r.t.id === L.user ? 1 : 0); } catch (e) { }
    }
  }
}
function x12RecHtml() {
  const L = x12L(); if (!L || L.phase !== 'regular' || L.week < 4) return '';
  const list = x12RecWatch().filter(r => r.broke || r.pace >= r.rec.v * 0.95).slice(0, 4);
  if (!list.length) return '';
  return `<div class="panel x12rec"><h3>RECORD WATCH</h3>${list.map(r => `<div class="goal"><span>${teamChip(r.t)} <span class="link" data-act="player" data-id="${r.p.id}">${esc(r.p.fn[0])}. ${esc(r.p.ln)}</span> <small class="muted">${r.n}</small></span><b class="${r.broke ? 'pos' : ''}">${r.broke ? 'NEW RECORD ' + r.v : `${r.v} · pace ${r.pace} / record ${r.rec.v}`}</b></div>`).join('')}</div>`;
}
const _x12AW = advanceWeek;
advanceWeek = function () {
  _x12AW.apply(this, arguments);
  try { x12RecCheck(); } catch (e) { console.warn(e); }
};

// =====================================================================
// 17. SEASON RECAP
// =====================================================================
const _x12Log = pbpLog;
pbpLog = function (txt, kind, side) {
  const r = _x12Log.apply(this, arguments);
  try {
    const L = x12L();
    if (L && M && M.opts && M.opts.franchise && !M.watch && (kind === 'score' || kind === 'big') && side === x12Us()) {
      const H = L.x12hl || (L.x12hl = {}), S = H[L.season] || (H[L.season] = []);
      S.push({ t: txt, w: L.phase === 'playoffs' ? 'PLAYOFFS' : 'WK ' + L.week, o: M.T[other(side)].team.abbr, sc: kind === 'score' ? 2 : 1 });
      if (S.length > 40) S.shift();
    }
  } catch (e) { }
  return r;
};
function x12RecapModal(season) {
  const L = x12L(); if (!L) return;
  season = season || L.season;
  const u = userTeam(), H = (L.history || []).find(h => h.season === season) || {};
  const champ = H.champ ? (H.champ.team != null ? L.teams[H.champ.team] : null) : (L.champions && L.champions[0] && L.champions[0].season === season ? L.teams[L.champions[0].team] : null);
  const hl = ((L.x12hl || {})[season] || []).slice().sort((a, b) => b.sc - a.sc).slice(0, 5);
  const top = u.roster.filter(p => p.stats).map(p => ({ p, v: offScore(p.stats) + defScore(p.stats) * 1.3 })).sort((a, b) => b.v - a.v).slice(0, 3);
  const st = L.teams.slice().sort((a, b) => (b.w + b.t / 2) - (a.w + a.t / 2)).findIndex(t => t.id === u.id) + 1;
  const nm = r => r ? `${r.pos} ${esc(r.n)} (${esc(r.tm)})` : '—';
  const slides = [
    `<h2>THE ${season} SEASON</h2><div class="x12big">${u.w}-${u.l}${u.t ? '-' + u.t : ''}</div><p>${esc(u.city)} ${esc(u.name)} · #${st} of ${L.teams.length} in the league</p>${champ ? `<p class="${champ.id === u.id ? 'pos' : ''}"><b>${champ.id === u.id ? '★ YOU WON THE CHAMPIONSHIP ★' : `CHAMPIONS: ${esc(champ.city)} ${esc(champ.name)}`}</b></p>` : ''}`,
    `<h2>YOUR TOP PLAYS</h2>${hl.length ? hl.map(h => `<p class="x12hl"><small>${h.w} vs ${esc(h.o)}</small><br>${esc(h.t)}</p>`).join('') : '<p class="muted">Play games yourself to fill your highlight reel.</p>'}`,
    `<h2>YOUR STARS</h2>${top.map(x => `<p><b>${x.p.pos} ${esc(x.p.fn)} ${esc(x.p.ln)}</b><br><small>${esc(statTxt(x.p.stats))}</small></p>`).join('') || '<p class="muted">—</p>'}`,
    `<h2>AWARDS</h2><p><b>MVP</b><br>${nm(H.mvp)}</p><p><b>OFFENSIVE PLAYER</b><br>${nm(H.opoy)}</p><p><b>DEFENSIVE PLAYER</b><br>${nm(H.dpoy)}</p><p><b>ROOKIE</b><br>${nm(H.roy)}</p>`,
    `<h2>SEE YOU NEXT SEASON</h2><p>The draft, free agency and training camp are next.</p>`,
  ];
  window._x12rc = { i: 0, slides, t: null };
  modal(`<div class="x12recap"><div id="x12slide" class="x12slide"></div><div class="x12dots" id="x12dots"></div><div class="center"><button class="btn sm" data-act="x12RC" data-d="-1">◀</button><button class="btn sm" data-act="closeModal">CLOSE</button><button class="btn sm" data-act="x12RC" data-d="1">▶</button></div></div>`, true);
  x12RCShow(0);
  L.x12recap = season;
}
function x12RCShow(i) {
  const R = window._x12rc; if (!R) return;
  R.i = clamp(i, 0, R.slides.length - 1);
  const el = $('#x12slide'); if (!el) { clearTimeout(R.t); return; }
  el.classList.remove('in'); void el.offsetWidth; el.innerHTML = R.slides[R.i]; el.classList.add('in');
  const d = $('#x12dots'); if (d) d.innerHTML = R.slides.map((_, k) => `<i class="${k === R.i ? 'on' : ''}"></i>`).join('');
  clearTimeout(R.t); if (R.i < R.slides.length - 1) R.t = setTimeout(() => x12RCShow(R.i + 1), 4500);
}

// =====================================================================
// 18. HUB: panels, pages, scouting, history, player cards
// =====================================================================
const _x12Home = Hub.r_home;
Hub.r_home = function () {
  let h = _x12Home.apply(this, arguments);
  try {
    const L = x12L(); let add = '';
    if (x12CampOpen()) add += `<div class="panel x12campp"><h3>TRAINING CAMP</h3><p class="small">Run 3 drills before the season: stop the needle in the green to raise ratings and learn a player's true ceiling.</p><div class="center"><button class="btn" data-act="x12Camp">OPEN CAMP ▶</button></div></div>`;
    if (L.phase === 'resign' || L.phase === 'draft' || L.phase === 'fa') add += `<div class="panel"><h3>${L.season} SEASON RECAP</h3><p class="small">Your record, top plays, stars and the award winners.</p><div class="center"><button class="btn" data-act="x12Recap">WATCH THE RECAP ▶</button></div></div>`;
    add += x12RecHtml() + x12TroHtml();
    if (add) { const re = /<div class="panel[^"]*"><h3>LOCKER ROOM/; h = re.test(h) ? h.replace(re, m => add + m) : h + add; }
  } catch (e) { console.warn(e); }
  return h;
};
const _x12Scout = Hub.r_scout;
Hub.r_scout = function () {
  let h = _x12Scout.apply(this, arguments);
  try { const c = x12CombineHtml(); if (c) h = h.includes('<div class="filters">') ? h.replace('<div class="filters">', c + '<div class="filters">') : h + c; } catch (e) { console.warn(e); }
  return h;
};
if (Hub.r_history) {
  const _x12Hist = Hub.r_history;
  Hub.r_history = function () { let h = _x12Hist.apply(this, arguments); try { h = x12RingHtml() + h; } catch (e) { } return h; };
}
const _x12Render = Hub.render;
Hub.render = function () {
  _x12Render.apply(this, arguments);
  try { if (Hub.tab === 'home') x12HomeBalance(); } catch (e) { console.warn(e); }
  try {
    const L = x12L();
    if (L && L.phase === 'resign' && L.x12recap !== L.season && !$('#modal.on') && !window._x12AutoTest) setTimeout(() => { if (!$('#modal.on')) x12RecapModal(L.season); }, 400);
  } catch (e) { }
};
// HOME: move practice, team ratings, the division table and the trophy case into the right-hand column
function x12HomeBalance() {
  const g = document.querySelector('#hubBody .homegrid'); if (!g || g.children.length < 2 || g.dataset.x12bal) return;
  let left = g.children[0], right = g.children[1];
  if (right.classList.contains('panel')) { const wrap = document.createElement('div'); g.insertBefore(wrap, right); wrap.appendChild(right); right = wrap; }
  const L = x12L(), u = L && userTeam();
  const divName = u && typeof CONFS !== 'undefined' ? (CONFS[u.conf] + ' ' + DIVS[u.div]).toUpperCase() : null;
  const want = h => /^THIS WEEK'?S PRACTICE|^TEAM RATINGS|^TROPHY CASE/.test(h) || (divName && h.startsWith(divName));
  const move = [...left.querySelectorAll(':scope > .panel, :scope > div > .panel')].filter(p => { const h = p.querySelector('h3'); return h && want(h.innerText.trim().toUpperCase()); });
  const first = right.firstChild;
  for (const p of move) right.insertBefore(p.parentElement !== left && p.parentElement.children.length === 1 ? p.parentElement : p, first);
  g.dataset.x12bal = '1';
  // league news scrolls inside its own box so the right column ends where the left one does
  const news = right.querySelector(':scope > .panel.news');
  if (news && left.offsetHeight) {
    const end = c => { const k = c.lastElementChild; return k ? k.offsetTop + k.offsetHeight - c.offsetTop : 0; };
    const over = end(right) - end(left);
    if (over > 0) { news.style.maxHeight = Math.max(260, news.offsetHeight - over) + 'px'; news.style.overflowY = 'auto'; }
  }
}
const _x12PM = playerModal;
playerModal = function (id) {
  _x12PM.apply(this, arguments);
  try {
    const f = findPlayer(id); if (!f) return;
    const top = $('#modal .pm-top');
    if (f.p.pos === 'QB' && top) top.insertAdjacentHTML('afterend', x12ZonesHtml(f.p));
    const c = f.p.contract;
    if (c && c.ntc && top) top.insertAdjacentHTML('afterend', '<p class="small"><span class="badge">NO-TRADE CLAUSE</span></p>');
    if (f.p.x12c && top) top.insertAdjacentHTML('afterend', `<p class="small">COMBINE: 40 YD ${f.p.x12c.f} · BENCH ${f.p.x12c.b} · 3-CONE ${f.p.x12c.c}${f.p.x12c.st ? ` · <b class="${f.p.x12c.st > 0 ? 'pos' : 'neg'}">STOCK ${f.p.x12c.st > 0 ? 'RISING' : 'FALLING'}</b>` : ''}</p>`);
  } catch (e) { }
};

// =====================================================================
// 19. PHOTO MODE (P while paused)
// =====================================================================
window.addEventListener('keydown', (e) => {
  if (!M || !M._loop) return;
  const k = e.key;
  if (M.x12photo && (k === 'p' || k === 'P' || k === 'Escape')) { e.stopImmediatePropagation(); e.preventDefault(); x12Photo(false); return; }
  if ((k === 'p' || k === 'P') && M.paused && !M.x12photo && M.phase !== 'final') { e.stopImmediatePropagation(); e.preventDefault(); x12Photo(true); }
}, true);
function x12Photo(on) {
  M.x12photo = !!on;
  document.body.classList.toggle('x12photo', !!on);
  const ov = $('#pauseOv'); if (ov) ov.classList.toggle('on', !on && M.paused);
  if (on) { try { toast('PHOTO MODE · arrow keys move the camera · P or ESC to exit'); } catch (e) { } }
  else if (M.paused) GameUI.pause(true);
}
// a clean frame: no pause dimmer, banners or scorebug while the photo is being lined up
if (typeof x9DrawHud === 'function') { const _x12H9 = x9DrawHud; x9DrawHud = function () { if (M && M.x12photo) return; return _x12H9.apply(this, arguments); }; }
const _x12RM = renderMatch;
renderMatch = function (ctx) {
  if (!M || !M.x12photo) return _x12RM.apply(this, arguments);
  const pz = M.paused, bn = M.banner; M.paused = false; M.banner = null;
  try { return _x12RM.apply(this, arguments); } finally { M.paused = pz; M.banner = bn; }
};
const _x12Pause = GameUI.pause;
GameUI.pause = function (on) {
  _x12Pause.apply(this, arguments);
  try { const box = $('#pauseOv .center'); if (on && box && !box.querySelector('[data-act="x12Photo"]')) box.insertAdjacentHTML('beforeend', '<button class="btn" data-act="x12Photo">PHOTO MODE (P)</button>'); } catch (e) { }
};

// =====================================================================
// 20. DIFFICULTY SLIDERS
// =====================================================================
if (GSET.intR == null) GSET.intR = 1;
if (GSET.injR == null) GSET.injR = 1;
if (GSET.aggr == null) GSET.aggr = 1;
SETTING_ROWS.push(
  ['intR', 'INTERCEPTIONS', [[0.5, 'FEWER'], [1, 'NORMAL'], [1.6, 'MORE']], 'How often contested throws get picked off, for both teams.'],
  ['injR', 'INJURIES', [[0, 'OFF'], [0.5, 'FEWER'], [1, 'NORMAL'], [1.6, 'MORE']], 'How often players get hurt, in games you play and games you sim.'],
  ['aggr', 'CPU AGGRESSION', [[0.6, 'CAUTIOUS'], [1, 'NORMAL'], [1.5, 'GUNSLINGER']], 'How often CPU coaches go for it on 4th down.'],
);
const _x12Hawk = x7Hawk;
x7Hawk = function () { return _x12Hawk.apply(this, arguments) * (GSET.intR != null ? GSET.intR : 1); };
const _x12Inj = maybeInjure;
maybeInjure = function (e, mult) { const r = GSET.injR != null ? GSET.injR : 1; if (!r) return; return _x12Inj.call(this, e, (mult || 1) * r); };
const _x12SimInj = simInjuries;
simInjuries = function (t) {
  const r = GSET.injR != null ? GSET.injR : 1;
  if (r <= 0) return;
  if (r < 1) { if (rnd() < r) _x12SimInj.apply(this, arguments); return; }
  _x12SimInj.apply(this, arguments);
  if (rnd() < r - 1) _x12SimInj.apply(this, arguments);
};
const _x124th = cpuFourthDown;
cpuFourthDown = function () {
  const r = _x124th.apply(this, arguments), a = GSET.aggr != null ? GSET.aggr : 1;
  try {
    if (a > 1 && r !== 'go' && M.togo <= 1 + (a - 1) * 6 && M.los >= 35 && rnd() < (a - 1) * 1.3) return 'go';
    if (a < 1 && r === 'go' && rnd() < (1 - a) * 1.6) return M.los >= 62 ? 'fg' : 'punt';
  } catch (e) { }
  return r;
};

// =====================================================================
// 21. LOGO SHAPES (rebrand) on chips and at midfield
// =====================================================================
const X12_LOGOS = [['oval', 'OVAL'], ['shield', 'SHIELD'], ['diamond', 'DIAMOND'], ['hex', 'HEXAGON'], ['circle', 'CIRCLE'], ['star', 'STAR BADGE']];
const _x12Chip = teamChip;
teamChip = function (t, big) {
  const h = _x12Chip.apply(this, arguments);
  return t && t.x12logo && t.x12logo !== 'oval' ? h.replace('class="chip', `class="chip x12lg-${t.x12logo}`) : h;
};
function x12LogoW(shape, dy, ry, rx) {
  const f = Math.abs(dy) / ry;
  switch (shape) {
    case 'diamond': return Math.round(rx * (1 - f));
    case 'hex': return Math.round(rx * (f < 0.5 ? 1 : 1 - (f - 0.5) * 1.4));
    case 'circle': { const r = ry; return Math.round(Math.sqrt(Math.max(0, r * r - dy * dy))); }
    case 'shield': return Math.round(dy < 0 ? rx : rx * Math.sqrt(Math.max(0, 1 - Math.pow(dy / ry, 1.6))) * (1 - f * 0.35));
    case 'star': { const w = rx * Math.sqrt(1 - f * f); return Math.round(w * (0.75 + 0.25 * Math.cos(f * 9))); }
    default: return Math.round(rx * Math.sqrt(1 - f * f));
  }
}
const _x12BrandModal = x6BrandModal;
x6BrandModal = function (mode) {
  _x12BrandModal.apply(this, arguments);
  try {
    const u = userTeam(), s = $('#x6Stripe'); if (!s) return;
    s.insertAdjacentHTML('afterend', `<label>Logo shape</label><select id="x12Logo">${X12_LOGOS.map(([k, n]) => `<option value="${k}" ${(u.x12logo || 'oval') === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`);
    const upd = () => { const ch = $('#x6Chip .x5chip'); if (ch) ch.className = 'x5chip x12lg-' + $('#x12Logo').value; };
    $('#x12Logo').addEventListener('change', upd); upd();
  } catch (e) { }
};
const _x12BrandGo = x6BrandGo;
x6BrandGo = function (mode) {
  const lg = $('#x12Logo') ? $('#x12Logo').value : null, u = userTeam(), before = u.biz.cash;
  const r = _x12BrandGo.apply(this, arguments);
  if (lg && u.biz.cash !== before) u.x12logo = lg;
  return r;
};

// =====================================================================
// 22. INPUT
// =====================================================================
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset;
  const acts = {
    x12Cel: () => x12CelPick(d.k),
    x12Chal: () => x12ChalGo(),
    x12GPSel: () => x12GPSel(d.k, b),
    x12GPGo: () => x12GPGo(!!d.skip),
    x12Camp: () => x12CampModal(),
    x12Drill: () => x12Drill(d.k),
    x12Stop: () => x12Stop(),
    x12CampEnd: () => x12CampEnd(),
    x12Counter: () => x12Counter(+d.id, +d.a),
    x12Ring: () => x12Ring(+d.id, +d.y),
    x12Recap: () => x12RecapModal(),
    x12RC: () => x12RCShow((window._x12rc ? window._x12rc.i : 0) + +d.d),
    x12Photo: () => x12Photo(true),
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { SFX.init(); SFX.click(); } catch (e) { } acts[d.act](); }
}, true);
window.addEventListener('keydown', (e) => {
  if (e.key === ' ' && window._x12R && window._x12R.on && $('#x12needle')) { e.preventDefault(); e.stopImmediatePropagation(); x12Stop(); }
}, true);
// weather and quarter checks ride on the frame
const _x12U2 = update;
update = function (dt) { try { if (M && M.T && !M.replay) x12Weather(); } catch (e) { } return _x12U2.apply(this, arguments); };

// =====================================================================
// 23. HELP, TIPS AND THE TOUR
// =====================================================================
TIPS.push(
  'TIP: Every QB has hot and cold zones. Check his player card and throw where he\'s hot.',
  'TIP: On defense, press J as the ball comes down to jump for it, and X next to the ball carrier to strip it.',
  'TIP: On offense, press J in the green as the pass comes down and your receiver high-points it for a surer catch.',
  'TIP: Three big plays in a row and your team catches fire for the rest of the drive.',
  'TIP: Think that diving try was a catch? Challenge it from the play-call screen.',
  'TIP: Pick a weekly GAME PLAN before kickoff. Hit the goals for coach XP.',
  'TIP: Paused? Press P for photo mode.',
  'TIP: Stars on losing teams ask out. The worse their team does, the cheaper they get in a trade.',
);
const _x12Help = showHelp;
showHelp = function () {
  _x12Help.apply(this, arguments);
  try {
    const h = $('#modal .help'); if (!h) return;
    h.insertAdjacentHTML('beforeend', `
    <h3>HOT ZONES & CLUTCH</h3><p>Every QB has <b>hot</b> (▲) and <b>cold</b> (▼) zones: short, mid and deep to the left, middle and right. See them on his player card. On 4th downs and in one-score games in the last two minutes it's <b>CLUTCH TIME</b>: composed players (high awareness) get better, shaky ones get worse.</p>
    <h3>BALL SKILLS ON DEFENSE</h3><p>When the ball is in the air near your player, a timing bar appears. Press <b>J</b> in the green to jump for an interception or a swat. Next to the ball carrier, press <b>X</b> to try to strip the ball (miss and you stumble).</p>
    <h3>JUMP BALLS ON OFFENSE</h3><p>After you throw, the same timing bar appears while the ball is in the air near your target. Press <b>J</b> in the green and he <b>high-points</b> it: a much better chance to make the catch, even with a defender draped on him. Yellow helps a little; jump too early and he's more likely to drop it.</p>
    <h3>ON FIRE</h3><p>Three big plays in a row (15+ yard gains or touchdowns, or sacks and takeaways on defense) put your team <b>ON FIRE</b>: +3 to every rating until the drive ends.</p>
    <h3>CELEBRATIONS</h3><p>After your touchdown, pick a celebration. Bigger celebrations fire up the crowd and fans but can draw a 15-yard unsportsmanlike flag on the kickoff.</p>
    <h3>CHALLENGE A CATCH</h3><p>Besides challenging the spot, you can now challenge a <b>near-catch ruled incomplete</b> (a diving try, a drop or a ball broken up at the catch). It uses one of your challenge flags. Win it and it's a catch; lose it and you're charged a timeout.</p>
    <h3>TRICK PLAYS</h3><p>New: <b>HOOK & LATERAL</b> (the receiver pitches to a trailing teammate) and <b>WILDCAT</b> (direct snap to the running back). Run the same trick twice and the defense starts to see it coming.</p>
    <h3>WEATHER</h3><p>Weather can change at the start of a quarter: rain rolls in or clears, snow gets heavier, the wind picks up.</p>
    <h3>GAME PLAN, CAMP & COMBINE</h3><p>Before each franchise game, pick <b>2 game-plan focuses</b> for a small boost and coach XP if you hit them. In the preseason, run <b>TRAINING CAMP</b>: 3 timing drills that raise ratings (up to potential) and reveal a player's ceiling. After week 15, prospects work out at <b>THE COMBINE</b> (SCOUTING): 40-yard dash, bench and 3-cone, and some stocks rise or fall.</p>
    <h3>CONTRACT TALKS</h3><p>When an extension offer comes up short, the agent <b>counters</b> with a number you can accept. Add a <b>NO-TRADE CLAUSE</b> or an <b>INCENTIVE PACKAGE</b> to make a deal more attractive without more salary.</p>
    <h3>TROPHIES, RING OF HONOR & RECORDS</h3><p>Every season at least two conference opponents on your schedule play you for a named <b>trophy</b>: win it for fans and owner goodwill (TROPHY CASE on HOME). Long-time stars who retire can enter your <b>RING OF HONOR</b> (LEAGUE HISTORY) and have their number retired. <b>RECORD WATCH</b> on HOME tracks anyone on pace for a single-season record.</p>
    <h3>STADIUM, RECAP & MORE</h3><p>New stadium upgrade: <b>THE LOUD SECTION</b> (bigger home edge, more false starts for visitors). After the playoffs, watch your <b>SEASON RECAP</b>. While paused, press <b>P</b> for <b>photo mode</b>. In SETTINGS, tune <b>INTERCEPTIONS</b>, <b>INJURIES</b> and <b>CPU AGGRESSION</b>. Rebrands can pick a <b>logo shape</b>.</p>`);
  } catch (e) { }
};
if (typeof x8Steps === 'function') {
  try {
    const _x12Steps = x8Steps;
    x8Steps = function () {
      const s = _x12Steps.apply(this, arguments);
      try {
        const i = s.findIndex(x => x.t === 'SCHEDULE');
        const add = [
          { t: 'GAME PLAN', tab: 'home', say: `Before every game you'll pick two focuses, like STOP THE RUN or AIR IT OUT. Hit them and you earn coach XP. Hit nothing and, well, we talk Monday.` },
          { t: 'TROPHY GAMES', tab: 'home', say: `Some conference rivals play us for a trophy every year. The TROPHY CASE on HOME shows who's holding what. The fans care. A lot.` },
        ];
        if (i >= 0) s.splice(i + 1, 0, ...add); else s.push(...add);
      } catch (e) { }
      return s;
    };
  } catch (e) { }
}

// =====================================================================
// 25. STARS ON LOSING TEAMS WANT OUT (and get cheaper the worse it gets)
// =====================================================================
// discount 0..0.4 of trade value: kicks in under a .450 record after 3 games, deeper with every loss
function x12OutDisc(t) {
  const g = t.w + t.l + (t.t || 0); if (g < 3) return 0;
  const pct = (t.w + (t.t || 0) / 2) / g; if (pct >= 0.45) return 0;
  return clamp((0.45 - pct) * 0.85 + (t.l >= 6 ? 0.05 : 0), 0.05, 0.4);
}
function x12IsStar(p, t) { return p.ovr >= 84 || (p.ovr >= 80 && t.roster.slice().sort((a, b) => b.ovr - a.ovr).indexOf(p) < 2); }
// close the "wants out" story in the inbox for a player whose situation cleared up
function x12CloseOutMail(p) {
  if (typeof x7Inbox !== 'function') return;
  try {
    for (const m of x7Inbox()) {
      if (m.done || !/wants out/i.test(m.subj || '')) continue;
      if ((m.acts || []).some(a => a.act === 'player' && +a.id === p.id)) { m.done = 'WITHDRAWN'; m.read = true; }
    }
  } catch (e) { }
}
// a team that has climbed back to .450 or better no longer has unhappy stars: drop the
// stale flags and the old discounted price right away instead of waiting for the next
// weekly advance, and keep the stored discount matched to the current record. runs on
// load so an old save doesn't keep showing "WANTS OUT · 21% less" for a 2-0 team
function x12OutSettle() {
  const L = x12L(); if (!L || !L.teams) return 0;
  let n = 0;
  for (const t of L.teams) {
    const disc = x12OutDisc(t);
    for (const p of (t.roster || [])) {
      if (!p.x12out) continue;
      if (disc > 0 && p.x12out.tid === t.id) { p.x12out.d = disc; continue; }
      delete p.x12out; n++;
      if (t.block) t.block = t.block.filter(id => id !== p.id);
      if (t.blockWhy) delete t.blockWhy[p.id];
      x12CloseOutMail(p);
    }
  }
  return n;
}
function x12OutCheck() {
  const L = x12L(); if (!L || L.phase !== 'regular') return;
  x12OutSettle();
  for (const t of L.teams) {
    if (t.id === L.user) continue;
    const disc = x12OutDisc(t);
    // stars give their team most of the season: new requests only come in the last 2 weeks before the trade deadline
    if (L.week < TRADE_DEADLINE - 1 || L.week > TRADE_DEADLINE) continue;
    const cap = disc >= 0.25 ? 2 : 1;
    let n = t.roster.filter(p => p.x12out).length;
    for (const p of t.roster.slice().sort((a, b) => b.ovr - a.ovr)) {
      if (n >= cap || !disc) break;
      if (p.x12out || !x12IsStar(p, t) || p.age >= 34 || tradeIneligible(p)) continue;
      if (rnd() < 0.03 + disc * 0.4) {
        n++;
        p.x12out = { tid: t.id, d: disc, s: L.season, w: L.week };
        const rec = `${t.w}-${t.l}${t.t ? '-' + t.t : ''}`;
        L.news.unshift(`REPORT: ${t.abbr} ${p.pos} ${p.fn} ${p.ln} (${p.ovr}) wants out of ${t.city} after a ${rec} start. The ${t.name} are listening to offers.`);
        x12Mail(`out-${p.id}-${L.season}`, 'LEAGUE INSIDER', `${p.pos} ${p.fn} ${p.ln} wants out`, `The ${t.name} are ${rec} and their ${p.ovr} OVR ${p.pos} has asked to be moved. They'll take about ${Math.round(disc * 100)}% less than his usual price, and the worse they do, the cheaper he gets.`, [{ l: 'VIEW PLAYER', act: 'player', id: p.id }], p.ovr >= 88 ? 2 : 1);
      }
    }
  }
}
function x12OutPts(p) { return p && p.x12out ? Math.round(p.x12out.d * 28) : 0; }
const _x12PV = playerValue;
playerValue = function (p) { return _x12PV.apply(this, arguments) - x12OutPts(p); };
const _x12Untouch = aiUntouchables;
aiUntouchables = function (t) { const s = _x12Untouch.apply(this, arguments); for (const p of t.roster) if (p.x12out) s.delete(p.id); return s; };
const _x12Market = ensureTradeMarket;
ensureTradeMarket = function () {
  const L = x12L(), had = L && L.tradeKey;
  _x12Market.apply(this, arguments);
  try {
    if (!L || L.tradeKey === had || !tradeWindowOpen()) return;
    for (const t of L.teams) {
      if (t.id === L.user) continue;
      const out = t.roster.filter(p => p.x12out); if (!out.length) continue;
      const disc = x12OutDisc(t);
      if (disc <= 0) { x12OutSettle(); continue; }
      t.block = [...new Set(out.map(p => p.id).concat(t.block || []))].slice(0, 4);
      t.blockWhy = t.blockWhy || {};
      for (const p of out) { p.x12out.d = disc; t.blockWhy[p.id] = `Wants out · ${Math.round(disc * 100)}% off his usual price`; }
    }
  } catch (e) { console.warn(e); }
};
const _x12Swap = swapPlayers;
swapPlayers = function (ta, p, tb, q) { for (const x of [p, q]) if (x) delete x.x12out; return _x12Swap.apply(this, arguments); };
const _x12AW2 = advanceWeek;
advanceWeek = function () { _x12AW2.apply(this, arguments); try { x12OutCheck(); } catch (e) { console.warn(e); } };
const _x12LL = loadLeague;
loadLeague = function () {
  const r = _x12LL.apply(this, arguments);
  const settle = L => { try { x12OutSettle(); } catch (e) { } return L; };
  return r && typeof r.then === 'function' ? r.then(settle) : settle(r);
};
const _x12PM2 = playerModal;
playerModal = function (id) {
  _x12PM2.apply(this, arguments);
  try {
    const f = findPlayer(id), top = $('#modal .pm-top');
    if (!f || !f.p.x12out || !top) return;
    // price the request off the record the card is showing, so a team that just got
    // to 2-0 can't keep an old "wants out" badge and an outdated discount
    const disc = x12OutDisc(f.t);
    if (disc <= 0) { delete f.p.x12out; return; }
    f.p.x12out.d = disc;
    top.insertAdjacentHTML('afterend', `<p class="small"><span class="badge r">WANTS OUT</span> The ${esc(f.t.name)} are ${f.t.w}-${f.t.l} and will take about <b>${Math.round(disc * 100)}% less</b> to move him.</p>`);
  } catch (e) { }
};

// =====================================================================
// 26. SIM REST OF GAME: the simmed part of the game counts toward player stats
// =====================================================================
const _x12SimEnd = simToEnd;
simToEnd = function () {
  try { x12SimRestStats(); } catch (e) { console.warn(e); }
  return _x12SimEnd.apply(this, arguments);
};
function x12SimRestStats() {
  if (!M || !M.T || M.phase === 'final' || M.x12simmed) return;
  const frac = clamp((Math.max(0, 4 - M.qtr) * M.qlen + M.clock) / (4 * M.qlen), 0, 1);
  if (frac < 0.01) return;
  M.x12simmed = true;
  const H = M.T.home.team, A = M.T.away.team, all = [];
  for (const t of [H, A]) for (const p of t.roster) all.push(p);
  const saved = all.map(p => p.stats);
  for (const p of all) p.stats = {};
  try {
    const R = [teamRatings(H), teamRatings(A)], r = simGame(H, A, false, true);
    simGameStats(H, A, R, r.hs, r.as); // a full game's worth, scaled to the part that was simmed
    const side = p => H.roster.includes(p) ? 'home' : 'away';
    const part = v => { const x = v * frac, f = Math.floor(x); return f + (rnd() < x - f ? 1 : 0); };
    for (const p of all) {
      for (const k in p.stats) {
        if (k === 'gp') continue;
        const v = part(p.stats[k]); if (!v) continue;
        addStat(p, k, v);
        const T = M.ts[side(p)];
        if (k === 'pyds') { T.pyds += v; T.yds += v; } else if (k === 'rush') { T.ryds += v; T.yds += v; }
        else if (k === 'sack') M.ts[other(side(p))].sacks += v;
      }
    }
  } finally { all.forEach((p, i) => { p.stats = saved[i]; }); }
}

// =====================================================================
// 24. STYLE
// =====================================================================
(function () {
  const css = `
  .x12zones{margin:6px 0;padding:6px 8px;border:2px solid #3a3460;background:#14112a}
  .x12grid div{display:flex;align-items:center;gap:3px;margin:2px 0}.x12grid i{display:inline-flex;width:26px;height:18px;align-items:center;justify-content:center;font-style:normal;background:#2a2650;color:#fff;font-size:10px}
  .x12grid i.hot{background:#b8361f}.x12grid i.cold{background:#1f5bb8}.x12grid small{margin-left:6px;color:#8f88c0}
  .x12cel{position:absolute;left:50%;top:18%;transform:translateX(-50%);display:flex;gap:6px;align-items:center;background:rgba(6,5,16,.92);border:2px solid #ffd000;padding:6px 8px;z-index:20}
  .x12cel b{color:#ffd000}.x12cel .btn{display:flex;flex-direction:column;line-height:1.2}.x12cel small{font-size:9px;opacity:.8}
  .x12gp{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;margin:8px 0}.x12gp .fopt.on{outline:3px solid #62ff8a}
  .x12gpres{margin:6px 0}
  .x12drills{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}.x12drills select{width:100%;margin:4px 0}
  .x12meter{position:relative;height:26px;background:#2a2650;border:2px solid #fff;margin:14px 0}.x12zone{position:absolute;top:0;bottom:0;background:#a08a10}.x12sweet{position:absolute;top:0;bottom:0;background:#2fbf5a}
  #x12needle{position:absolute;top:-6px;bottom:-6px;width:4px;margin-left:-2px;background:#fff;box-shadow:0 0 0 1px #000}
  .x12cl{margin:6px 0}.x12chk{display:block;margin:3px 0;cursor:pointer}.x12counter{margin-top:6px;border-color:#ffd000}
  .x12banners{display:flex;flex-wrap:wrap;gap:8px}.x12banner{display:flex;flex-direction:column;align-items:center;padding:10px 14px 16px;background:linear-gradient(#2a1f6a,#14112a);border:2px solid #ffd000;clip-path:polygon(0 0,100% 0,100% 85%,50% 100%,0 85%);min-width:120px}
  .x12banner b{color:#ffd000}.x12banner span{font-size:18px;color:#fff}.x12banner small{color:#bdb6e6}.x12banner.sm span{font-size:12px}
  .x12ceremony .x12banner{margin:10px auto;animation:x12drop 1.1s ease-out}@keyframes x12drop{from{transform:translateY(-60px);opacity:0}to{transform:none;opacity:1}}
  .x12recap{min-height:300px}.x12slide{min-height:240px;text-align:center}.x12slide.in{animation:x12in .5s ease-out}@keyframes x12in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
  .x12big{font-size:48px;color:#ffd000;margin:10px 0}.x12hl{margin:6px 0}.x12dots{display:flex;justify-content:center;gap:6px;margin:8px 0}.x12dots i{width:8px;height:8px;background:#3a3460}.x12dots i.on{background:#ffd000}
  body.x12photo #hud,body.x12photo .gbar,body.x12photo #pc,body.x12photo #x10bar,body.x12photo #x10tick,body.x12photo .pbpT,body.x12photo #pbpT,body.x12photo #pauseOv,body.x12photo #x12cel{display:none!important}
  .chip.x12lg-shield,.x5chip.x12lg-shield{clip-path:polygon(0 0,100% 0,100% 60%,50% 100%,0 60%);border-radius:0}
  .chip.x12lg-diamond,.x5chip.x12lg-diamond{clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
  .chip.x12lg-hex,.x5chip.x12lg-hex{clip-path:polygon(15% 0,85% 0,100% 50%,85% 100%,15% 100%,0 50%)}
  .chip.x12lg-circle,.x5chip.x12lg-circle{border-radius:50%}
  .chip.x12lg-star,.x5chip.x12lg-star{clip-path:polygon(50% 0,62% 30%,100% 30%,70% 52%,82% 100%,50% 72%,18% 100%,30% 52%,0 30%,38% 30%)}
  `;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();
