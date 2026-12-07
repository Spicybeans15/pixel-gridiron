// ===================== extras11: huddles, a 40-second play clock for both teams,
// trench and special-teams stats, and position-specific SUPERMAX incentives =====================
'use strict';

// ---------------------------------------------------------------------
// 1. HUDDLE, BREAK, AND A 40-SECOND PLAY CLOCK
// ---------------------------------------------------------------------
// After the play call both teams gather in a huddle, break, and jog to their spots
// instead of appearing on the line. The play clock starts at 40 for both teams.
const X11_HUDDLE_T = 1.15;
const _x11Setup = setupPlay;
setupPlay = function (op, dp) {
  const reb = M && M.rebuild;
  const r = _x11Setup.apply(this, arguments);
  if (reb || !M || !M.play || M.play.kick) return r;
  M.pclk = 40;
  // a defending user gets a long look: the CPU QB surveys for 6 to 10 seconds
  M.play.cpuSnapAt = 6 + rnd() * 4;
  const rush = M.twoPt || M.hurry || (typeof cpuHurry === 'function' && cpuHurry()) || (M.watch && (M.wSpd || 1) > 1) || M.opts.practice;
  if (!rush) x11StartHuddle();
  return r;
};
function x11StartHuddle() {
  const los = M.los, by = clampY(M.ballY), H = { t: 0, list: [], clap: false };
  for (const side of ['off', 'def']) {
    const list = M.ents.filter(e => e.side === side).sort((a, b) => a.y - b.y);
    const n = list.length; if (!n) continue;
    const cx = side === 'off' ? los - 9 : los + 9.5, rad = side === 'off' ? 2.2 : 2.7;
    list.forEach((e, i) => {
      // a ring that keeps everyone in the same top-to-bottom order as his spot, so nobody crosses paths
      const fy = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, ox = Math.sqrt(Math.max(0, 1 - fy * fy)) * rad * (i % 2 ? 1 : -1);
      const hx = cx + ox, hy = clampY(by + fy * rad);
      H.list.push({ e, tx: e.x, ty: e.y, pose: e.pose, face: e.face, done: false });
      e.x = hx; e.y = hy; e.vx = 0; e.vy = 0;
      e.pose = 'stand'; e.face = cx >= hx ? 1 : -1;
    });
  }
  M.x11H = H;
  M.phase = 'huddle';
  if (typeof GameUI !== 'undefined' && GameUI.hidePresnap) GameUI.hidePresnap();
}
function x11EndHuddle() {
  const H = M.x11H; if (!H) return;
  for (const h of H.list) { const e = h.e; e.x = h.tx; e.y = h.ty; e.vx = 0; e.vy = 0; e.pose = h.pose; e.face = h.face; }
  M.x11H = null;
  M.phase = 'presnap'; M.presnapT = 0;
  if (typeof GameUI !== 'undefined') { GameUI.psMode = ''; GameUI.presnap(); }
}
function x11HuddleTick(dt) {
  const H = M.x11H; if (!H) { M.phase = 'presnap'; return; }
  H.t += dt;
  if (M.pclk != null) M.pclk = Math.max(1, M.pclk - dt);
  // the user's offense can skip straight to the line
  if (offC().isUser && H.t > 0.15 && (KEYS[' '] || KEYS.Enter || PTR.clickQueue.length)) {
    KEYS[' '] = false; KEYS.Enter = false; PTR.clickQueue.length = 0;
    return x11EndHuddle();
  }
  if (H.t < X11_HUDDLE_T) return;
  if (!H.clap) { H.clap = true; try { SFX.tone(220, 0.05, 'square', 0.03); } catch (e) { } }
  let left = 0;
  for (const h of H.list) {
    if (h.done) continue;
    const e = h.e, dx = h.tx - e.x, dy = h.ty - e.y, d = Math.hypot(dx, dy);
    const sp = 6.2 + (A(e, 'spd') - 50) * 0.04;
    if (d <= sp * dt || d < 0.06) { e.x = h.tx; e.y = h.ty; e.vx = 0; e.vy = 0; e.pose = h.pose; e.face = h.face; h.done = true; continue; }
    left++;
    e.x += dx / d * sp * dt; e.y += dy / d * sp * dt;
    e.pose = 'run'; e.stride = 0.75; e.phase += sp * dt * 0.3;
    if (Math.abs(dx) > 0.2) e.face = Math.sign(dx);
  }
  if (!left || H.t > 7) x11EndHuddle();
}
const _x11Update = update;
update = function (dt) {
  if (M && M.phase === 'huddle' && !M.paused && !M.replay) x11HuddleTick(dt);
  // the CPU offense's play clock runs too (the user's runs in presnapTick)
  if (M && M.phase === 'presnap' && !M.paused && M.pclk != null && !offC().isUser && !M.twoPt) M.pclk = Math.max(1, M.pclk - dt);
  return _x11Update.apply(this, arguments);
};
if (typeof GameUI !== 'undefined') {
  const _x11Presnap = GameUI.presnap;
  GameUI.presnap = function () { if (M && M.phase === 'huddle') return; return _x11Presnap.apply(this, arguments); };
}

// ---------------------------------------------------------------------
// 2. TRENCH AND SPECIAL-TEAMS STATS (played games)
// ---------------------------------------------------------------------
// pbs pass-block snaps · prA pressures allowed · sa sacks allowed · rbs run-block snaps
// pnk pancake blocks · hold holding flags · qbp QB pressures (defense)
// pnt punts · pntY punt yards · i20 punts downed inside the 20
const _x11Windup = windup;
windup = function (qb) {
  try {
    const P = M.play;
    if (P && !P.kick && M.ball && M.ball.holder === qb && !P.x11pr) {
      let best = null, bd = 2.4;
      for (const e of M.ents) { if (e.side === qb.side || e.eng || e.fall) continue; const d = dist(e, qb); if (d < bd) { bd = d; best = e; } }
      if (best) P.x11pr = best;
    }
  } catch (e) { }
  return _x11Windup.apply(this, arguments);
};
const _x11Pen = rollPenalty;
rollPenalty = function () {
  const r = _x11Pen.apply(this, arguments);
  try { if (r && r.k === 'hold' && r.who && r.who.p && !r.who.p._filler) addStat(r.who.p, 'hold', 1); } catch (e) { }
  return r;
};
const _x11End = endPlay;
endPlay = function (res, who) {
  const P = M && M.play, was = !P || P.over;
  const r = _x11End.apply(this, arguments);
  if (was || !P || !P.over) return r;
  try { x11PlayStats(P, P.result || res); } catch (e) { }
  return r;
};
function x11PlayStats(P, res) {
  const real = e => e && e.p && !e.p._filler;
  if (P.kick === 'punt') {
    const pp = P.qb; if (!real(pp)) return;
    addStat(pp.p, 'pnt', 1);
    if (P.kickFrom != null && P.kickLand != null && res.kind !== 'kickoob') addStat(pp.p, 'pntY', Math.max(0, Math.round(P.kickLand - P.kickFrom)));
    else if (P.kickFrom != null) addStat(pp.p, 'pntY', Math.max(0, Math.round((res.spot || 0) - P.kickFrom)));
    if (res.kind !== 'touchback' && res.spot >= 80) addStat(pp.p, 'i20', 1);
    return;
  }
  if (P.kick || !P.ol || !P.ol.length) return;
  const ol = P.ol.filter(real);
  if (!P.isRun) {
    for (const e of ol) addStat(e.p, 'pbs', 1);
    const sack = res.kind === 'sack' || res.kind === 'safety' && P.carrier === P.qb && !P.qbRan;
    const pr = sack ? P.tackler : P.x11pr;
    if (real(pr) && pr.side !== 'off') {
      addStat(pr.p, 'qbp', 1);
      let o = null, od = 1e9; for (const e of ol) { const d = dist(e, pr); if (d < od) { od = d; o = e; } }
      if (o) { addStat(o.p, 'prA', 1); if (sack) addStat(o.p, 'sa', 1); }
    }
  } else {
    const gain = (res.spot != null ? res.spot : M.los) - M.los;
    for (const e of ol) {
      addStat(e.p, 'rbs', 1);
      if (rnd() < (gain >= 3 ? clamp(0.07 + (A(e, 'blk') - 60) * 0.004, 0.03, 0.22) : 0.015)) addStat(e.p, 'pnk', 1);
    }
    for (const s of P.skills || []) if (s.pos === 'TE' && real(s) && s !== P.carrier && gain >= 3 && rnd() < 0.08 + (A(s, 'blk') - 60) * 0.003) addStat(s.p, 'pnk', 1);
  }
}

// ---------------------------------------------------------------------
// 3. THE SAME STATS FOR SIMULATED GAMES
// ---------------------------------------------------------------------
const _x11SimStats = simGameStats;
simGameStats = function (home, away, R, hs, as) {
  const snap = t => {
    const o = { att: 0, cmp: 0, car: 0, sk: {} };
    for (const p of t.roster) { const s = p.stats || {}; if (p.pos === 'QB') { o.att += s.att || 0; o.cmp += s.cmp || 0; } if (p.pos === 'QB' || p.pos === 'RB') o.car += s.car || 0; o.sk[p.id] = s.sack || 0; }
    return o;
  };
  const b = [snap(home), snap(away)];
  const r = _x11SimStats.apply(this, arguments);
  try {
    const a = [snap(home), snap(away)], T = [home, away], pts = [hs, as];
    for (let i = 0; i < 2; i++) x11SimSide(T[i], T[1 - i], b[i], a[i], b[1 - i], a[1 - i], pts[i]);
  } catch (e) { console.warn(e); }
  return r;
};
function x11W(list, f) { return list.map(f).map(v => Math.max(0.01, v)); }
function x11SimSide(t, o, b, a, ob, oa, pts) {
  const att = Math.max(0, a.att - b.att), cmp = Math.max(0, a.cmp - b.cmp), car = Math.max(0, a.car - b.car);
  // sacks this offense took = sacks the other defense made this game
  const sackers = [];
  let sk = 0;
  for (const p of o.roster) { const d = (oa.sk[p.id] || 0) - (ob.sk[p.id] || 0); if (d > 0) { sk += d; sackers.push([p, d]); } }
  const OL = depth(t, 'OL').slice(0, 5), TE = depth(t, 'TE')[0];
  const DL = depth(o, 'DL').slice(0, 4), LB = depth(o, 'LB').slice(0, 3), CB = depth(o, 'CB').slice(0, 3), S = depth(o, 'S').slice(0, 2);
  const avg = (l, k) => l.length ? l.reduce((s, p) => s + p.a[k], 0) / l.length : 60;
  const olB = avg(OL, 'blk'), dlP = avg(DL, 'prs'), dlS = avg(DL, 'str');
  // offensive line
  const hurries = Math.max(0, Math.round(att * clamp(0.17 + (dlP - olB) * 0.004 + gauss() * 0.04, 0.06, 0.4)));
  const wPass = x11W(OL, p => Math.pow(112 - p.a.blk, 1.6));
  const saS = splitInt(sk, wPass), prS = splitInt(hurries + sk, wPass);
  const pnkTot = Math.max(0, Math.round(car * clamp(0.16 + (olB - dlS) * 0.004 + gauss() * 0.03, 0.04, 0.32)));
  const blockers = TE ? OL.concat([TE]) : OL;
  const pnkS = splitInt(pnkTot, x11W(blockers, (p, i) => Math.pow(p.a.blk, 2) * (p === TE ? 0.45 : 1)));
  OL.forEach((p, i) => {
    addPS(p, 'pbs', att + sk); addPS(p, 'rbs', car);
    addPS(p, 'sa', saS[i]); addPS(p, 'prA', prS[i]);
    if (rnd() < clamp(0.075 - (p.a.blk - 60) * 0.0012, 0.02, 0.1)) addPS(p, 'hold', 1);
  });
  blockers.forEach((p, i) => addPS(p, 'pnk', pnkS[i]));
  // the other defense: pressures (every sack is one too), passes defended, forced fumbles
  for (const [p, d] of sackers) addPS(p, 'qbp', d);
  const rushers = DL.concat(LB);
  splitInt(hurries, x11W(rushers, p => (p.pos === 'DL' ? 0.2 : 0.05) * p.a.prs)).forEach((n, i) => addPS(rushers[i], 'qbp', n));
  const cov = CB.concat(S, LB);
  splitInt(Math.round(Math.max(0, att - cmp) * clamp(0.36 + gauss() * 0.06, 0.2, 0.55)), x11W(cov, p => (p.pos === 'CB' ? 0.3 : p.pos === 'S' ? 0.2 : 0.08) * p.a.cov / 70)).forEach((n, i) => addPS(cov[i], 'pd', n));
  const ffN = (rnd() < 0.55 ? 1 : 0) + (rnd() < 0.12 ? 1 : 0);
  const ffs = DL.concat(LB, S);
  splitInt(ffN, x11W(ffs, p => p.a.tck * (p.pos === 'S' ? 0.6 : 1))).forEach((n, i) => addPS(ffs[i], 'ff', n));
  // this team's punter
  const P = depth(t, 'P')[0];
  if (P) {
    const n = clamp(Math.round(4.4 - pts / 9 + gauss() * 1.1), 0, 9);
    if (n) {
      addPS(P, 'pnt', n);
      addPS(P, 'pntY', Math.round(n * (40.5 + (P.a.kpw - 60) * 0.17 + gauss() * 2.2)));
      let i20 = 0; for (let k = 0; k < n; k++) if (rnd() < clamp(0.3 + (P.a.kac - 60) * 0.005, 0.15, 0.6)) i20++;
      addPS(P, 'i20', i20);
    }
  }
}

// ---------------------------------------------------------------------
// 4. POSITION-SPECIFIC SUPERMAX INCENTIVES
// ---------------------------------------------------------------------
// t: 'sum' (reach n) · 'max' (stay at or under n, needs 12 games played) · 'rate' (a ratio over a minimum sample)
const X11_INC = {
  QB: [{ t: 'sum', a: ['pyds'], n: 3900, l: 'PASS YDS' }, { t: 'sum', a: ['ptd'], n: 31, l: 'PASS TD' },
    { t: 'rate', a: ['cmp'], b: ['att'], x: 100, n: 66, min: 200, u: '%', l: 'COMPLETION %' }, { t: 'max', a: ['int'], n: 14, l: 'INTS' }],
  RB: [{ t: 'sum', a: ['rush'], n: 1150, l: 'RUSH YDS' }, { t: 'sum', a: ['rutd'], n: 12, l: 'RUSH TD' },
    { t: 'rate', a: ['rush'], b: ['car'], x: 1, n: 4.4, min: 150, d: 1, l: 'YDS PER CARRY' }, { t: 'sum', a: ['rush', 'ryds'], n: 1400, l: 'SCRIMMAGE YDS' }],
  WR: [{ t: 'sum', a: ['ryds'], n: 1000, l: 'REC YDS' }, { t: 'sum', a: ['rec'], n: 80, l: 'CATCHES' }, { t: 'sum', a: ['rtd'], n: 9, l: 'REC TD' },
    { t: 'rate', a: ['ryds'], b: ['rec'], x: 1, n: 12.8, min: 40, d: 1, l: 'YDS PER CATCH' }],
  TE: [{ t: 'sum', a: ['ryds'], n: 580, l: 'REC YDS' }, { t: 'sum', a: ['rec'], n: 56, l: 'CATCHES' }, { t: 'sum', a: ['rtd'], n: 4, l: 'REC TD' },
    { t: 'sum', a: ['pnk'], n: 6, l: 'PANCAKE BLOCKS' }],
  OL: [{ t: 'rate', a: ['prA'], b: ['pbs'], x: 100, inv: true, n: 96.8, min: 250, u: '%', d: 1, l: 'PASS BLOCK WIN %' }, { t: 'max', a: ['sa'], n: 4, l: 'SACKS ALLOWED' },
    { t: 'sum', a: ['pnk'], n: 14, l: 'PANCAKE BLOCKS' }, { t: 'max', a: ['hold'], n: 2, l: 'HOLDING FLAGS' }],
  DL: [{ t: 'sum', a: ['sack'], n: 7, l: 'SACKS' }, { t: 'sum', a: ['qbp'], n: 28, l: 'QB PRESSURES' }, { t: 'sum', a: ['tkl'], n: 48, l: 'TACKLES' },
    { t: 'sum', a: ['ff'], n: 2, l: 'FORCED FUMBLES' }],
  LB: [{ t: 'sum', a: ['tkl'], n: 112, l: 'TACKLES' }, { t: 'sum', a: ['sack'], n: 2, l: 'SACKS' }, { t: 'sum', a: ['pd'], n: 4, l: 'PASSES DEFENDED' },
    { t: 'sum', a: ['ff'], n: 2, l: 'FORCED FUMBLES' }],
  CB: [{ t: 'sum', a: ['dint'], n: 3, l: 'INTS' }, { t: 'sum', a: ['pd'], n: 14, l: 'PASSES DEFENDED' }, { t: 'sum', a: ['tkl'], n: 62, l: 'TACKLES' }],
  S: [{ t: 'sum', a: ['dint'], n: 2, l: 'INTS' }, { t: 'sum', a: ['pd'], n: 8, l: 'PASSES DEFENDED' }, { t: 'sum', a: ['tkl'], n: 85, l: 'TACKLES' }],
  K: [{ t: 'sum', a: ['fgm'], n: 26, l: 'FGS MADE' }, { t: 'rate', a: ['fgm'], b: ['fgm', 'fgx'], x: 100, n: 84, min: 20, u: '%', l: 'FG %' },
    { t: 'sum', a: ['xp'], n: 36, l: 'EXTRA POINTS' }],
  P: [{ t: 'rate', a: ['pntY'], b: ['pnt'], x: 1, n: 44.5, min: 25, d: 1, l: 'PUNT AVG' }, { t: 'sum', a: ['i20'], n: 14, l: 'PUNTS INSIDE 20' }],
};
function x11Lbl(i) {
  if (i.t === 'max') return `${i.n} OR FEWER ${i.l}`;
  if (i.t === 'rate') return `${i.l} ${i.n}${i.u || ''}+`;
  return `${Number(i.n).toLocaleString()} ${i.l}`;
}
x7MakeInc = function (p) {
  const defs = (X11_INC[p.pos] || []).slice();
  const f = clamp(0.88 + (p.ovr - 70) * 0.012, 0.85, 1.12);
  while (defs.length > 3) defs.splice(Math.floor(rnd() * defs.length), 1);
  return defs.map(d => {
    let n = d.n;
    if (d.t === 'sum') { const v = d.n * f; n = v >= 100 ? Math.round(v / 25) * 25 : Math.max(1, Math.round(v)); }
    return Object.assign({ k: 'x11' }, d, { n });
  });
};
const _x11IncRes = x7IncRes;
x7IncRes = function (p, c) {
  const base = _x11IncRes(p, Object.assign({}, c, { inc: (c.inc || []).filter(i => i.k !== 'x11') }));
  const s = p.stats || {}, L = x7L(), gp = s.gp || 0, over = L.phase !== 'regular';
  const sum = keys => keys.reduce((t, k) => t + (s[k] || 0), 0);
  const out = [];
  let bi = 0;
  for (const i of c.inc || []) {
    if (i.k !== 'x11') { out.push(base[bi++]); continue; }
    let cur, ok;
    if (i.t === 'sum') { const v = sum(i.a); ok = v >= i.n; cur = `${v.toLocaleString()}/${Number(i.n).toLocaleString()}`; }
    else if (i.t === 'max') { const v = sum(i.a); ok = v <= i.n && gp >= 12; cur = v > i.n ? `${v} — MISSED` : gp >= 12 ? `${v} ✓ (${gp} GP)` : `${v} so far · ${gp}/12 GP`; }
    else {
      const den = sum(i.b), num = sum(i.a);
      const v = den ? (i.inv ? (1 - num / den) : num / den) * i.x : 0;
      ok = den >= i.min && v >= i.n;
      const vs = den ? v.toFixed(i.d != null ? i.d : 0) + (i.u || '') : '—';
      cur = den >= i.min ? vs : `${vs} · ${den}/${i.min} ${i.b.length > 1 || i.b[0] === 'fgm' ? 'ATT' : i.b[0] === 'pbs' ? 'SNAPS' : i.b[0] === 'pnt' ? 'PUNTS' : i.b[0] === 'car' ? 'CARRIES' : i.b[0] === 'rec' ? 'CATCHES' : 'ATT'}`;
    }
    out.push({ lbl: x11Lbl(i), cur, ok: !!ok });
  }
  return out;
};
x7IncHtml = function (p) {
  const L = x7L(), c = p.contract;
  let h = '';
  if (c && c.inc) {
    const r = x7IncRes(p, c), all = r.every(x => x.ok);
    h += `<div class="panel x7inc"><h3>CONTRACT INCENTIVES <small class="muted">${c.incEv === L.season ? 'GRADED' : L.season + ' SEASON'} · ${p.pos}</small></h3>
      ${r.map(x => `<div class="goal"><span>${esc(x.lbl)}</span><b class="${x.ok ? 'pos' : 'muted'}">${x.ok ? '✓ ' : ''}${esc(x.cur)}</b></div>`).join('')}
      <p class="small">Hit ALL of them and he's entitled to a <b class="o-elite">SUPERMAX</b> of <b>${money(c.smax)}/yr</b> for 5 years (set when he signed).${all && c.incEv !== L.season ? ' <b class="pos">On track right now!</b>' : ''}</p></div>`;
  }
  const lbl = i => i.k === 'x11' ? x11Lbl(i) : i.k === 'PO' || i.k === 'PW' ? i.l : `${i.n} ${i.l}`;
  if (p.ext && p.ext.inc) h += `<p class="small muted">His extension includes incentives too: ${p.ext.inc.map(lbl).join(', ')} · SUPERMAX ${money(p.ext.smax)}/yr.</p>`;
  if ((p.ext && p.ext.smaxed) || (c && c.smaxed)) h += '<p class="small"><span class="badge g">SUPERMAX</span> He earned and signed a supermax deal.</p>';
  return h;
};
// existing deals swap their team-record incentives for ones built around the player's own position
const _x11Ensure = x7EnsureInc;
x7EnsureInc = function () {
  const r = _x11Ensure.apply(this, arguments);
  try {
    const L = x7L(); if (!L || L.xIncV2) return r;
    L.xIncV2 = 1;
    const u = userTeam(); let n = 0;
    for (const p of u.roster.concat(psOf(u), u.ir || [])) for (const c of [p.contract, p.ext]) {
      if (!c || !c.inc || c.smaxed || c.incEv === L.season) continue;
      if (c.inc.some(i => i.k !== 'x11')) { c.inc = x7MakeInc(p, c.sal); n++; }
    }
    if (n) x7Mail('inc-v2', 'CAP MANAGER', 'Incentives now fit each position', `Supermax incentives are now built around each player's job instead of team wins. Linemen are graded on pass-block win rate, sacks allowed, pancakes and holding flags; pass rushers on sacks and QB pressures; corners on picks and passes defended; kickers on FG%; punters on average and kicks inside the 20. ${n} deal${n > 1 ? 's were' : ' was'} updated. Open any player card to see his targets.`, [{ l: 'ROSTER', act: 'tab', tab: 'roster' }], 1);
  } catch (e) { console.warn(e); }
  return r;
};

// stats on player cards for the new numbers
if (typeof statTxt === 'function') {
  const _x11StatTxt = statTxt;
  statTxt = function (s) {
    s = s || {};
    const base = _x11StatTxt.apply(this, arguments);
    const extra = [];
    if ((s.pbs || 0) >= 50) extra.push(`${((1 - (s.prA || 0) / s.pbs) * 100).toFixed(1)}% pass-block win, ${s.sa || 0} sacks allowed, ${s.pnk || 0} pancakes`);
    if ((s.pnt || 0) >= 5) extra.push(`${s.pnt} punts, ${(s.pntY / s.pnt).toFixed(1)} avg, ${s.i20 || 0} inside 20`);
    if (!extra.length) return base;
    return (base === 'No stats' ? '' : base + ' · ') + extra.join(' · ');
  };
}

// ---------------------------------------------------------------------
// 5. HELP, TIPS
// ---------------------------------------------------------------------
try {
  TIPS.push(
    'TIP: Both teams huddle after the play call. On offense, press SPACE to skip the huddle and hurry to the line.',
    'TIP: Supermax incentives fit the job: linemen chase pass-block win %, pancakes and a clean sheet on sacks allowed.',
    'TIP: On defense you have a long look before the CPU snaps. Shift the line, press, spy or load the box.');
} catch (e) { }
const _x11Help = showHelp;
showHelp = function () {
  _x11Help.apply(this, arguments);
  try {
    const h = $('#modal .help'); if (!h) return;
    h.insertAdjacentHTML('beforeend', `<h3>HUDDLE & PLAY CLOCK</h3><p>After the play call both teams huddle, break and jog to the line. The <b>play clock</b> starts at <b>40</b> for both teams. On offense, press <b>SPACE</b> to skip the huddle; let the clock run out and it's <b>delay of game</b>. On defense the CPU QB surveys for several seconds, so you have time for pre-snap adjustments.</p>
    <h3>POSITION INCENTIVES</h3><p>Superstar contracts carry incentives built around the player's position: passing and rushing numbers for the backfield, catches and yards for receivers, <b>pass-block win %</b>, <b>sacks allowed</b>, <b>pancakes</b> and <b>holding flags</b> for linemen, sacks and <b>QB pressures</b> for pass rushers, picks and <b>passes defended</b> for the secondary, <b>FG%</b> for kickers and <b>punt average</b> and <b>inside-20s</b> for punters. "Or fewer" targets need 12 games played.</p>`);
  } catch (e) { }
};
