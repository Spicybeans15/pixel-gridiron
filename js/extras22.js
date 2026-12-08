// ===================== extras22: line battles, QB sneak, holdouts, weekly calls, breaking news, coach mode =====================
//  RELEASE BATTLES  at the snap every receiver fights the defender pressed on him. Strength decides most of it:
//                   a stronger corner holds a weaker receiver up longer, a stronger receiver blows right past.
//                   Player cards and scouting show a RELEASE (WR/TE) or PRESS (CB/S) grade.
//  QB SNEAK / PUSH  on short yardage the play-call screen offers a QB sneak or a QB push. After the snap
//                   a meter runs: press Space in the green for a surge (on defense: to anchor).
//  HOLDOUTS         unhappy, underpaid stars can hold out. Negotiate, talk to him, wait, or trade him.
//                   Three weeks unresolved and he demands a trade.
//  WEEKLY CALLS     one decision a week in the inbox, with the staff's plan if you don't answer.
//  BREAKING NEWS    big stories pop up as a banner.
//  PERSONALITY      personalities change over a career.
//  COACH MODE       you call the plays and make pre-snap adjustments; the players run them.
'use strict';

// ---------------------------------------------------------------------
// shared helpers
// ---------------------------------------------------------------------
function x22Grade(v) { return v >= 88 ? 'A+' : v >= 82 ? 'A' : v >= 77 ? 'B+' : v >= 72 ? 'B' : v >= 67 ? 'C+' : v >= 62 ? 'C' : 'D'; }
function x22IsRel(pos) { return pos === 'WR' || pos === 'TE' || pos === 'CB' || pos === 'S'; }
// how a player wins (or wins the jam) at the line, from his ratings
function x22RelP(p) {
  const a = p.a || {};
  return Math.round(p.pos === 'CB' || p.pos === 'S'
    ? (a.str || 50) * 0.55 + (a.cov || 50) * 0.3 + (a.agi || 50) * 0.15
    : (a.str || 50) * 0.55 + (a.agi || 50) * 0.25 + (a.spd || 50) * 0.2);
}
function x22RelE(e) {
  const g = k => A(e, k);
  return e.side === 'def' ? g('str') * 0.55 + g('cov') * 0.3 + g('agi') * 0.15 : g('str') * 0.55 + g('agi') * 0.25 + g('spd') * 0.2;
}
function x22Both() { return M && M.T && M.T.home.isUser && M.T.away.isUser; }
function x22Coach() { return !!GSET.x22coach && M && !M.watch && !x22Both() && (M.T.home.isUser || M.T.away.isUser); }

// ---------------------------------------------------------------------
// 1. RELEASE BATTLES
// ---------------------------------------------------------------------
const X22_REACH = 3.6;
function x22Release() {
  const P = M.play; if (!P || P.kick || P.isRun) return;
  const used = new Set();
  for (const s of P.skills) {
    if (s.role !== 'route' || (s.pos !== 'WR' && s.pos !== 'TE')) continue;
    // his man-cover defender if he's close, otherwise whoever is lined up on him
    let d = M.ents.find(e => e.side === 'def' && e.assign && e.assign.type === 'man' && e.assign.target === s && e.x - s.x < X22_REACH && Math.abs(e.y - s.y) < 2.4);
    if (!d) d = M.ents.filter(e => e.side === 'def' && (e.pos === 'CB' || e.pos === 'S' || e.pos === 'LB') && !used.has(e) && e.x - s.x < X22_REACH && e.x > s.x - 0.5 && Math.abs(e.y - s.y) < 2)
      .sort((a, b) => dist(a, s) - dist(b, s))[0];
    if (!d || used.has(d)) continue;
    used.add(d);
    const press = P.press || (d.assign && d.assign.type === 'man');
    const edge = x22RelE(d) - x22RelE(s) + (press ? 1 : -2) + gauss() * 6;
    s.x22rel = d.x22rel = edge;
    if (edge >= 5) {
      // the corner wins: the weaker the receiver, the longer he's stuck at the line
      const hold = clamp(0.25 + (edge - 5) * 0.04, 0.25, 1.1);
      s.stun = Math.max(s.stun || 0, hold * 0.55); s.slowT = Math.max(s.slowT || 0, hold); s.vx = s.vy = 0;
      floatText(s.x, s.y, edge >= 15 ? 'STONEWALLED' : 'HELD UP', '#ff9de0');
    } else if (edge <= -5) {
      // the receiver wins: the weaker the corner, the farther behind he ends up
      const beat = clamp(0.45 + (-edge - 5) * 0.035, 0.45, 1.15);
      d.stumble = Math.max(d.stumble || 0, 0.5); d.slowT = Math.max(d.slowT || 0, beat);
      if (-edge >= 13) d.stun = Math.max(d.stun || 0, 0.3);
      s.x22burst = clamp(0.5 + (-edge - 5) * 0.03, 0.5, 1.0);
      floatText(s.x, s.y, -edge >= 13 ? 'BLEW BY HIM!' : 'CLEAN RELEASE', '#7dff7d');
    } else { s.slowT = Math.max(s.slowT || 0, 0.12); d.slowT = Math.max(d.slowT || 0, 0.12); }
  }
}
const _x22Snap = snapExtras;
snapExtras = function () {
  const P = M.play, pre = M.parts ? M.parts.length : 0;
  const keep = new Map();
  if (P && !P.kick) for (const e of M.ents) keep.set(e, [e.slowT, e.stumble]);
  const r = _x22Snap.apply(this, arguments);
  try {
    if (P && !P.kick && !P.isRun) {
      // this replaces the old press jam: undo it and run the strength battle instead
      let jam = false;
      if (M.parts) for (let i = M.parts.length - 1; i >= pre; i--) if (M.parts[i].txt === 'JAMMED' || M.parts[i].txt === 'BEAT THE PRESS') { M.parts.splice(i, 1); jam = true; }
      if (jam) for (const [e, v] of keep) { e.slowT = v[0]; e.stumble = v[1]; }
      x22Release();
    }
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// 2. QB SNEAK / QB PUSH
// ---------------------------------------------------------------------
const X22_SN_T = 0.95; // the meter's sweep (seconds)
function x22SneakOp(k) {
  return k === 'push'
    ? { n: 'QB Push', f: 'iForm', t: 'run', c: 'QB', path: [[0.4, 0], [8, 0]], r: ['blk', 'blk', 'blk', 'blk', 'blk'], x22: 'push' }
    : { n: 'QB Sneak', f: 'singleback', t: 'run', c: 'QB', path: [[0.4, 0], [8, 0]], r: ['blk', 'blk', 'blk', 'blk', 'blk'], x22: 'sneak' };
}
function x22SnQ(k) { return k >= 0.62 && k <= 0.76 ? 2 : k >= 0.45 && k <= 0.92 ? 1 : 0; }
function x22SnUser() { // 'off', 'def' or null: who gets the meter
  if (x22Coach()) return null;
  return offC().isUser ? 'off' : defC().isUser ? 'def' : null;
}
function x22ShortYd() { return M && (M.togo <= 2 || 100 - M.los <= 3); }
const _x22Setup = setupPlay;
setupPlay = function (op, dp) {
  const r = _x22Setup.apply(this, arguments);
  try {
    const P = M.play;
    if (op && op.x22 && P && !P.kick) {
      P.x22sn = { k: op.x22, uq: null, res: null, done: false };
      if (op.x22 === 'push') { // the two backs line up right behind the QB to shove the pile
        const backs = P.skills.filter(s => s.pos === 'RB' || s.fb).slice(0, 2);
        backs.forEach((s, i) => { s.x = s.homeX = P.qb.x - 1.1; s.y = s.homeY = M.ballY + (i ? 0.8 : -0.8); s.pose = 'stance3'; });
      }
    }
  } catch (e) { console.warn(e); }
  return r;
};
// nobody is tackled out of the pile until the push is decided
const _x22CT = checkTackles;
checkTackles = function () {
  try { const S = M.play && M.play.x22sn; if (S && !S.done && M.phase === 'live') return; } catch (e) { }
  return _x22CT.apply(this, arguments);
};
function x22SneakResolve(S) {
  const P = M.play, qb = P.qb, los = M.los, by = M.ballY;
  const avg = (arr, f, d) => arr.length ? arr.reduce((s, e) => s + f(e), 0) / arr.length : d;
  const ol = avg(P.ol, o => A(o, 'blk') * 0.6 + A(o, 'str') * 0.4, 60);
  const box = M.ents.filter(e => e.side === 'def' && e.x < los + 3.5 && Math.abs(e.y - by) < 8);
  const dl = avg(box, d => A(d, 'str') * 0.6 + A(d, 'tck') * 0.4, 55);
  const u = x22SnUser();
  // timing: the user's press, or a ratings-weighted roll for the CPU side
  const roll = () => { const r = rnd(); return r < 0.2 ? 0 : r < 0.65 ? 1 : 2; };
  const oq = u === 'off' ? (S.uq == null ? 0 : S.uq) : roll();
  const dq = u === 'def' ? (S.uq == null ? 0 : S.uq) : roll();
  const mean = 1.35 + (ol - dl) * 0.04 + (A(qb, 'str') - 60) * 0.012 + [-0.7, 0.3, 1.1][oq] - [0, 0.4, 0.95][dq]
    + (S.k === 'push' ? 0.6 : 0) - Math.max(0, box.length - 7) * 0.15;
  let gain = clamp(mean + gauss() * 0.8, -1.5, 3.6);
  const brk = gain > 2.5 && oq === 2 && dq < 2 && rnd() < 0.35;
  if (brk) gain = 1.6;
  S.res = { gain, brk, x0: qb.x, t: 0, oq, dq };
  floatText(qb.x, qb.y - 2, brk ? "HE'S THROUGH!" : gain >= 1 ? (S.k === 'push' ? 'PUSHED IT!' : 'SURGE!') : gain > 0 ? 'INCHES' : 'STUFFED', brk || gain >= 1 ? '#7dff7d' : gain > 0 ? '#ffd000' : '#ff6060');
}
function x22SneakTick(dt) {
  const P = M.play, S = P && P.x22sn; if (!S || S.done || M.phase !== 'live' || P.over) return;
  const qb = P.qb, los = M.los, by = M.ballY;
  if (!S.res) {
    // the pile: everyone at the line leans in, the QB stays tucked behind his center
    qb.x = Math.min(qb.x, los - 0.35); qb.y += (by - qb.y) * Math.min(1, dt * 8); qb.vx *= 0.3; qb.vy *= 0.3;
    if (S.k === 'push') P.skills.filter(s => s.pos === 'RB' || s.fb).slice(0, 2).forEach((s, i) => { s.x = qb.x - 0.9; s.y = qb.y + (i ? 0.7 : -0.7); s.vx = s.vy = 0; s.pose = 'block'; });
    const k = P.t / X22_SN_T, u = x22SnUser();
    if ((u ? S.uq != null && P.t > S.pt + 0.12 : k >= 0.7) || k >= 1.05) x22SneakResolve(S);
    return;
  }
  const R = S.res;
  R.t += dt;
  const e = Math.min(1, R.t / 0.45), tx = Math.min(los + R.gain, 101), nx = R.x0 + (tx - R.x0) * (1 - Math.pow(1 - e, 2));
  const dx = nx - qb.x;
  qb.x = nx; qb.y += (by - qb.y) * Math.min(1, dt * 8); qb.vx = qb.vy = 0; qb.pose = 'carry';
  // the whole pile moves with him
  for (const o of M.ents) if (o !== qb && Math.abs(o.x - los) < 3.2 && Math.abs(o.y - by) < 6.5) { o.x += dx; o.vx = o.vy = 0; }
  if (e < 1) return;
  S.done = true;
  if (R.brk) { qb.vx = 5; return; } // he's through the line: the play stays live
  endPlay({ kind: 'tackle', spot: qb.x }, qb);
}
// Space times the surge (offense) or the anchor (defense)
window.addEventListener('keydown', ev => {
  try {
    if (ev.key !== ' ' || !M || M.phase !== 'live' || M.paused) return;
    const S = M.play && M.play.x22sn; if (!S || S.res || S.done || !x22SnUser()) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (S.uq != null) return;
    S.uq = x22SnQ(M.play.t / X22_SN_T); S.pt = M.play.t;
    const qb = M.play.qb, off = x22SnUser() === 'off';
    floatText(qb.x, qb.y + 2, (off ? ['LATE', 'GOOD PUSH', 'PERFECT SURGE'] : ['LATE', 'GOOD ANCHOR', 'PERFECT ANCHOR'])[S.uq], ['#ff6060', '#ffd000', '#7dff7d'][S.uq]);
  } catch (e) { }
}, true);
// the CPU sneaks too on 3rd or 4th and 1
const _x22CpuOff = cpuOffPlay;
cpuOffPlay = function () {
  const r = _x22CpuOff.apply(this, arguments);
  try { if (M && !offC().isUser && M.togo <= 1 && M.down >= 3 && !M.twoPt && rnd() < 0.3) return x22SneakOp(rnd() < 0.5 ? 'push' : 'sneak'); } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// 3. COACH MODE
// ---------------------------------------------------------------------
GSET.x22coach = GSET.x22coach ? 1 : 0;
SETTING_ROWS.push(['x22coach', 'COACH MODE', [[1, 'ON'], [0, 'OFF']], 'You call every play and make the pre-snap adjustments (audibles, hot routes, motion, shifts). Once the ball is snapped your players run it on their own. Also on the play-call screen.']);
try { X3_FREE.push('x22coach'); } catch (e) { }
let X22_US = null;
const _x22US = userSide;
userSide = function () { return X22_US || _x22US.apply(this, arguments); };
const _x22UP = updatePlay;
updatePlay = function (dt) {
  let back = null;
  if (M && M.phase === 'live' && x22Coach()) {
    X22_US = _x22US(); back = [M.T.home.isUser, M.T.away.isUser];
    M.T.home.isUser = M.T.away.isUser = false;
  }
  let r;
  try { r = _x22UP.apply(this, arguments); }
  finally { if (back) { M.T.home.isUser = back[0]; M.T.away.isUser = back[1]; X22_US = null; } }
  try {
    if (M && M.play && M.phase === 'live') {
      x22SneakTick(dt);
      // a receiver who won his release runs away from it
      for (const e of M.ents) if (e.x22burst > 0) {
        e.x22burst -= dt;
        if (!e.eng && !e.fall && e.stun <= 0 && e.role === 'route') { e.x += e.vx * dt * 0.35; e.y += e.vy * dt * 0.35; }
      }
    }
  } catch (e) { console.warn(e); }
  return r;
};

// play-call screen: QB sneak / push on short yardage, and the coach mode switch
const _x22PC = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  const r = _x22PC.apply(this, arguments);
  try {
    const pc = $('#pc'), grid = pc && pc.querySelector('.pcgrid'); if (!grid || !M) return r;
    const us = userSide(), onOff = M.poss === us;
    if (onOff && x22ShortYd()) grid.insertAdjacentHTML('beforebegin', `<div class="x22sy"><b>SHORT YARDAGE</b>
      <button class="pchip" data-act="x22Sneak" data-k="sneak">QB SNEAK</button>
      <button class="pchip" data-act="x22Sneak" data-k="push">QB PUSH</button>
      <span class="muted small">After the snap, press SPACE in the green to surge. The push adds two backs shoving from behind.</span></div>`);
    const two = pc.querySelector('.pc-two');
    if (two && !x22Both()) two.insertAdjacentHTML('beforeend', `<button class="btn sm ${GSET.x22coach ? 'on' : ''}" data-act="x22Coach">COACH MODE: ${GSET.x22coach ? 'ON' : 'OFF'}</button>`);
  } catch (e) { console.warn(e); }
  return r;
};

// HUD: the sneak meter and the coach mode tag
const _x22Bug = drawScoreBug;
drawScoreBug = function (ctx) {
  _x22Bug.apply(this, arguments);
  try {
    if (!M || M.phase !== 'live' || !M.play) return;
    const S = M.play.x22sn, u = S && !S.res && !S.done ? x22SnUser() : null;
    if (u) {
      const k = clamp(M.play.t / X22_SN_T, 0, 1), W = 90, x = Math.round(VIEW_W / 2 - W / 2), y = 62; // below the play banner
      ctx.fillStyle = 'rgba(6,5,16,0.85)'; ctx.fillRect(x - 2, y - 10, W + 4, 18);
      ctx.fillStyle = '#3a3460'; ctx.fillRect(x, y, W, 5);
      ctx.fillStyle = '#ffd000'; ctx.fillRect(x + Math.round(W * 0.45), y, Math.round(W * 0.47), 5);
      ctx.fillStyle = '#62ff8a'; ctx.fillRect(x + Math.round(W * 0.62), y, Math.round(W * 0.14), 5);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x + Math.round(W * k) - 1, y - 2, 2, 9);
      drawText(ctx, u === 'off' ? 'SPACE: SURGE!' : 'SPACE: ANCHOR!', VIEW_W / 2, y - 8, 1, '#ffffff', 'center');
    }
    if (x22Coach()) drawText(ctx, 'COACH MODE', 6, VIEW_H - 30, 1, '#7dd3ff', 'left', '#000');
  } catch (e) { }
};

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset, acts = {
    x22Sneak: () => { if (M && M.phase === 'playcall') callPlay(x22SneakOp(d.k)); },
    x22Coach: () => { GSET.x22coach = GSET.x22coach ? 0 : 1; saveGset(); if (M && M.phase === 'playcall') GameUI.showPlaycall(); toast(GSET.x22coach ? 'Coach mode on: call the plays, your players run them' : 'Coach mode off: you control the action again'); },
    x22HoTalk: () => x22HoTalk(d.id),
    x22HoWait: () => x22HoWait(d.id),
    x22Dec: () => x22Decide(+d.id),
  };
  if (acts[d.act]) { ev.stopPropagation(); acts[d.act](); }
});

// ---------------------------------------------------------------------
// 4. RELEASE / PRESS GRADES on player cards and in scouting
// ---------------------------------------------------------------------
const _x22PM = playerModal;
playerModal = function (id) {
  _x22PM.apply(this, arguments);
  try {
    const f = findPlayer(id); if (!f) return;
    const { p, t } = f, notes = [];
    if (x22IsRel(p.pos)) {
      const v = x22RelP(p), def = p.pos === 'CB' || p.pos === 'S';
      notes.push(`<b>${def ? 'PRESS' : 'RELEASE'}</b> <b class="${ovrCls(v)}">${v} (${x22Grade(v)})</b> <span class="muted">${def ? 'How long he can hold a receiver at the line. Strength matters most.' : 'How well he beats a jam at the line. Strength matters most.'}</span>`);
    }
    if (p.x22ho && p.inj && p.inj.x22ho) notes.push(`<span class="badge r">HOLDOUT</span> Not reporting until he gets a new deal. Week ${p.x22ho.weeks + 1} of his holdout.`);
    const ph = (p.x22pers || []).slice(-1)[0];
    if (ph && t && t.id === LEAGUE.user) notes.push(`<b>PERSONALITY</b> ${esc(p.pers)}. Was ${esc(ph.from)} until ${ph.s}: ${esc(ph.why)}`);
    if (!notes.length) return;
    const top = $('#modal .pm-top');
    if (top) top.insertAdjacentHTML('afterend', `<div class="x22notes small">${notes.map(n => `<p>${n}</p>`).join('')}</div>`);
    if (p.inj && p.inj.x22ho) document.querySelectorAll('#modal .flagbox').forEach(fb => { if (fb.textContent.includes('HOLDOUT')) fb.textContent = 'HOLDING OUT: he wants a new contract'; });
  } catch (e) { console.warn(e); }
};
const _x22Pros = prospectModal;
prospectModal = function (id) {
  _x22Pros.apply(this, arguments);
  try {
    const L = LEAGUE, p = L.draftClass && L.draftClass.find(x => x.id === id); if (!p || !x22IsRel(p.pos)) return;
    const lv = scoutView(p).lv, v = x22RelP(p), def = p.pos === 'CB' || p.pos === 'S';
    const shown = lv >= 3 ? v : lv >= 2 ? x22Grade(v) : '??';
    const rt = $('#modal .ratings'); if (rt) rt.insertAdjacentHTML('beforeend', `<div><small>${def ? 'PRESS' : 'RELEASE'}</small><b>${shown}</b></div>`);
    if (lv >= 2) {
      const line = def ? (v >= 78 ? 'A physical press corner who can hold receivers at the line.' : v < 62 ? 'Too light to press. Strong receivers will run right past him.' : '')
        : (v >= 78 ? 'Strong hands at the line: he beats the jam.' : v < 62 ? 'Gets held up by physical corners.' : '');
      const rep = $('#modal .panel p'); if (line && rep) rep.insertAdjacentHTML('beforeend', ' ' + esc(line));
    }
  } catch (e) { console.warn(e); }
};

// ---------------------------------------------------------------------
// 5. HOLDOUTS
// ---------------------------------------------------------------------
function x22Mail(key, from, subj, body, acts, prio) { try { return x7Mail(key, from, subj, body, acts, prio); } catch (e) { return null; } }
function x22MailDone(mid, txt) { try { const m = x7Inbox().find(x => x.id === mid); if (m) m.done = txt; } catch (e) { } }
function x22Holdouts(t) { return t.roster.filter(p => p.x22ho && p.inj && p.inj.x22ho); }
function x22HoStart() {
  const L = LEAGUE, t = userTeam(); if (!L || !t || L.phase !== 'regular' || L.week > 12) return;
  const key = L.season + '-' + L.week; if (L.x22hoChk === key) return; L.x22hoChk = key;
  if (x22Holdouts(t).length) return;
  const c = t.roster.filter(p => {
    if (p.ovr < 78 || !p.contract || p.ext || p.inj || p.onIR || p.onPS || p.x22hoS === L.season || p.tradeReq) return false;
    ensureMor(p);
    const ratio = marketValue(p, L.cap) / Math.max(p.contract.sal, 0.5);
    return p.mor < 55 && (ratio >= 1.5 || p.contract.yrs === 1);
  });
  for (const p of c) {
    const w = { 'Money Motivated': 2, 'Diva': 1.5, 'Competitor': 0.8, 'Steady': 0.6, 'Team First': 0.25 }[p.pers] || 1;
    if (rnd() < 0.1 * w) { x22HoBegin(p); break; }
  }
}
function x22HoBegin(p) {
  const L = LEAGUE, mv = marketValue(p, L.cap);
  p.x22ho = { s: L.season, wk: L.week, weeks: 0 }; p.x22hoS = L.season;
  p.inj = { type: 'HOLDOUT', wk: 1, fresh: true, x22ho: 1 };
  L.news.unshift(`HOLDOUT: ${p.pos} ${p.fn} ${p.ln} is holding out for a new contract. He earns ${money(p.contract.sal)} a year and wants about ${money(mv)}.`);
  const m = x22Mail(`x22ho-${p.id}-${L.season}`, `AGENT OF ${x7Name(p).toUpperCase()}`, `${p.pos} ${x7Name(p)} is holding out`,
    `${x7Name(p)} (${p.ovr} OVR) won't practice or play until he gets a new deal. He makes ${money(p.contract.sal)} a year; his camp says he's worth about ${money(mv)}. Negotiate, talk to him yourself, wait him out, or explore a trade. If this drags past three weeks he'll demand a trade.`,
    [{ l: 'NEGOTIATE', act: 'negotiate', id: p.id, kind: 'ext', hot: true }, { l: 'TALK TO HIM', act: 'x22HoTalk', id: p.id }, { l: 'WAIT IT OUT', act: 'x22HoWait', id: p.id }, { l: 'EXPLORE TRADE', act: 'tradeLook', id: p.id }], 2);
  if (m) p.x22ho.mid = m.id;
}
function x22HoEnd(p, why, txt) {
  const L = LEAGUE;
  if (p.inj && p.inj.x22ho) delete p.inj;
  if (p.x22ho) x22MailDone(p.x22ho.mid, txt || 'ENDED');
  delete p.x22ho;
  if (why) L.news.unshift(why);
}
function x22HoTalk(id) {
  const f = findPlayer(+id) || findPlayer(id); if (!f || !f.p.x22ho) return;
  const p = f.p, L = LEAGUE, t = userTeam(), hc = t.coaches && t.coaches.HC;
  if (p.x22ho.talked === L.week) { toast(`${p.fn} won't take another meeting this week.`, true); return; }
  p.x22ho.talked = L.week;
  const ch = clamp(0.28 + (hc ? (hc.ovr - 70) * 0.01 : -0.1) + ({ 'Team First': 0.25, 'Steady': 0.1, 'Competitor': 0.05, 'Diva': -0.12, 'Money Motivated': -0.15 }[p.pers] || 0) + (t.w > t.l ? 0.08 : 0), 0.08, 0.75);
  if (rnd() < ch) { p.mor = Math.min(100, p.mor + 6); x22HoEnd(p, `${p.pos} ${p.fn} ${p.ln} has ended his holdout after a meeting with the head coach.`, 'HE REPORTED'); toast(`${p.fn} ${p.ln} agreed to report. Get his deal done soon.`); }
  else { p.mor = Math.max(0, p.mor - 4); toast(`${p.fn} ${p.ln} isn't budging. He wants to be paid.`, true); }
  saveLeague(); closeModal(); Hub.render();
}
function x22HoWait(id) {
  const f = findPlayer(+id) || findPlayer(id); if (!f || !f.p.x22ho) return;
  f.p.x22ho.wait = true; x22MailDone(f.p.x22ho.mid, 'WAITING HIM OUT');
  toast(`You'll wait ${f.p.fn} out. Each week he may give in, or he may ask to be traded.`);
  saveLeague(); Hub.render();
}
function x22HoWeek() {
  const L = LEAGUE, t = userTeam(); if (!t) return;
  for (const p of t.roster.concat(irOf(t))) {
    if (!p.x22ho) continue;
    if (!p.inj || !p.inj.x22ho) { delete p.x22ho; continue; }
    p.x22ho.weeks++;
    if (p.ext) { x22HoEnd(p, `${p.pos} ${p.fn} ${p.ln} signed his extension and ended his holdout.`, 'EXTENDED'); continue; }
    if (L.phase !== 'regular') { x22HoEnd(p, `${p.pos} ${p.fn} ${p.ln} reported for the playoffs.`, 'REPORTED'); continue; }
    if (p.x22ho.weeks >= 3) {
      p.mor = Math.max(0, p.mor - 8);
      p.tradeReq = { reason: `${p.fn} held out for three weeks without a new deal. He's done waiting and wants to be traded to a team that will pay him.`, kind: 'money', season: L.season, week: L.week };
      x22HoEnd(p, `REPORT: ${p.pos} ${p.fn} ${p.ln} demands a trade after a three-week holdout. He reports to the team in the meantime.`, 'DEMANDED A TRADE');
      continue;
    }
    if (rnd() < (p.x22ho.wait ? 0.16 : 0.1) * p.x22ho.weeks) { p.mor = Math.max(0, p.mor - 5); x22HoEnd(p, `${p.pos} ${p.fn} ${p.ln} has given up his holdout and reported to the team. He isn't happy about it.`, 'HE GAVE IN'); continue; }
    p.inj.fresh = true;
  }
}
const _x22Badge = injBadge;
injBadge = function (p) {
  if (p && p.inj && p.inj.x22ho) return ' <span class="badge r" title="Holding out for a new contract">HOLDOUT</span>';
  return _x22Badge.apply(this, arguments);
};

// ---------------------------------------------------------------------
// 6. WEEKLY DECISIONS
// ---------------------------------------------------------------------
const X22_DEC = {
  inj: {
    from: 'TEAM DOCTOR', subj: (a) => `${a.pos} ${x7Name(a)} tweaked his hamstring`,
    body: (a) => `${x7Name(a)} felt his hamstring tighten up in practice. He says he's fine. The staff's plan is to limit his snaps.`,
    opts: ['REST HIM', 'PLAY HIM', 'LIMIT HIS SNAPS'], staff: 2,
    tips: ['He misses this week and comes back fresh.', 'He plays full time. 30% chance it turns into a 2-4 week injury.', 'He plays. 12% chance it turns into a 2-4 week injury.'],
  },
  spat: {
    from: 'TEAM CAPTAINS', subj: (a, b) => `${x7Name(a)} and ${x7Name(b)} got into it at practice`,
    body: (a, b) => `${a.pos} ${x7Name(a)} and ${b.pos} ${x7Name(b)} had to be pulled apart after a drill. The locker room is watching how you handle it. The staff's plan is a team meeting.`,
    opts: ['TEAM MEETING', 'FINE THEM BOTH', 'LET IT GO'], staff: 0,
    tips: ['Clear the air: a small boost for the whole team.', 'Discipline: they sulk, everyone else respects it.', 'Could blow over. Could fester.'],
  },
  media: {
    from: 'MEDIA RELATIONS', subj: (a) => `Reporters are asking about ${x7Name(a)}`,
    body: (a) => `After a rough stretch the press wants to know if ${a.pos} ${x7Name(a)} is still your guy. The staff's plan is to back him publicly.`,
    opts: ['BACK HIM', 'CHALLENGE HIM', 'NO COMMENT'], staff: 0,
    tips: ['His confidence goes up.', 'He takes it personally, but works harder (extra XP).', 'Nothing changes.'],
  },
  prac: {
    from: 'COORDINATORS', subj: () => 'How hard do we practice this week?',
    body: () => `The coordinators want your call on this week's practice plan. The staff's plan is a film-heavy week.`,
    opts: ['FULL PADS', 'FILM SESSIONS', 'WALKTHROUGHS'], staff: 1,
    tips: ['Most XP for your starters, with a small injury risk.', 'Some XP, no risk.', 'Rested and happy, no XP.'],
  },
};
function x22Starters(t) { return t.roster.filter(p => !p.inj && !p.onIR && !p.onPS && p.pos !== 'K' && p.pos !== 'P' && depth(t, p.pos).indexOf(p) < (STARTERS[p.pos] || 1)); }
function x22DecMake() {
  const L = LEAGUE, t = userTeam(); if (!L || !t || L.phase !== 'regular' || L.week < 2) return;
  if (L.x22d && L.x22d.s === L.season && L.x22d.wk === L.week) return;
  const st = x22Starters(t); if (st.length < 4) return;
  const kinds = ['inj', 'spat', 'media', 'prac'].filter(k => !(L.x22d && L.x22d.kind === k));
  const kind = pick(kinds), D = { s: L.season, wk: L.week, kind, ids: [], done: false };
  if (kind === 'inj') D.ids = [pick(st.filter(p => p.ovr >= 70).concat(st).slice(0, 12)).id];
  else if (kind === 'spat') { const a = pick(st); let b = pick(st); for (let i = 0; i < 8 && b === a; i++) b = pick(st); if (a === b) return; D.ids = [a.id, b.id]; }
  else if (kind === 'media') { const qb = depth(t, 'QB')[0]; if (!qb) return; D.ids = [qb.id]; }
  const T = X22_DEC[kind], ps = D.ids.map(id => (findPlayer(id) || {}).p);
  L.x22d = D;
  const m = x22Mail(`x22d-${L.season}-${L.week}`, T.from, T.subj(...ps), T.body(...ps) + ' ' + T.opts.map((o, i) => `${o}: ${T.tips[i]}`).join(' '),
    T.opts.map((o, i) => ({ l: o + (i === T.staff ? ' (STAFF PLAN)' : ''), act: 'x22Dec', id: i, hot: i === T.staff })), 1);
  if (m) D.mid = m.id;
}
function x22DecApply(i, auto) {
  const L = LEAGUE, D = L.x22d, t = userTeam(); if (!D || D.done) return;
  const T = X22_DEC[D.kind], ps = D.ids.map(id => (findPlayer(id) || {}).p).filter(Boolean);
  const a = ps[0], b = ps[1], mor = (p, d) => { if (p) { ensureMor(p); p.mor = clamp(p.mor + d, 0, 100); } };
  let msg = '';
  if (D.kind === 'inj' && a) {
    if (i === 0) { if (!a.inj) a.inj = { type: 'Rested (hamstring)', wk: 1, fresh: false }; msg = `${x7Name(a)} will sit this week.`; }
    else { D.risk = i === 1 ? 0.3 : 0.12; msg = `${x7Name(a)} will play${i === 2 ? ' limited snaps' : ''}.`; }
  } else if (D.kind === 'spat') {
    if (i === 0) { for (const p of t.roster) mor(p, 2); mor(a, 3); mor(b, 3); msg = 'The team meeting cleared the air.'; }
    else if (i === 1) { for (const p of t.roster) mor(p, 1); mor(a, -8); mor(b, -8); msg = 'Both players were fined.'; }
    else if (rnd() < 0.5) { mor(a, -4); mor(b, -4); for (const p of t.roster) mor(p, -1); msg = 'It festered. The locker room is tense.'; }
    else msg = 'It blew over.';
  } else if (D.kind === 'media' && a) {
    if (i === 0) { mor(a, 7); msg = `${x7Name(a)} appreciated the support.`; }
    else if (i === 1) { mor(a, -5); a.xp = (a.xp || 0) + 20; msg = `${x7Name(a)} took it personally and is putting in extra work.`; }
    else msg = 'No comment.';
  } else if (D.kind === 'prac') {
    const st = x22Starters(t);
    if (i === 0) {
      for (const p of st) p.xp = (p.xp || 0) + 8;
      if (rnd() < 0.15 && st.length) { const v = pick(st); injurePlayer(t, v, { type: 'Practice injury', wk: rint(1, 2) }, false); msg = `Full pads paid off, but ${x7Name(v)} got hurt.`; }
      else msg = 'A hard, healthy week of practice.';
    } else if (i === 1) { for (const p of st) p.xp = (p.xp || 0) + 4; msg = 'The team spent the week in the film room.'; }
    else { for (const p of t.roster) mor(p, 2); msg = 'A light week. The players appreciated it.'; }
  }
  D.done = true; D.pick = i;
  x22MailDone(D.mid, (auto ? 'STAFF PLAN: ' : 'YOU CHOSE: ') + T.opts[i]);
  if (!auto && msg) toast(msg);
  if (msg) L.news.unshift(`Week ${D.wk}: ${msg}`);
}
function x22Decide(i) {
  const L = LEAGUE; if (!L || !L.x22d || L.x22d.done) return;
  x22DecApply(i, false); saveLeague(); Hub.render();
}

// ---------------------------------------------------------------------
// 7. PERSONALITY SHIFTS
// ---------------------------------------------------------------------
function x22Shift(p, to, why, t) {
  const L = LEAGUE; if (!to || to === p.pers) return;
  (p.x22pers = p.x22pers || []).push({ s: L.season, from: p.pers, to, why });
  if (p.x22pers.length > 5) p.x22pers.shift();
  const from = p.pers; p.pers = to;
  if (t && t.id === L.user) L.news.unshift(`PERSONALITY: ${p.pos} ${p.fn} ${p.ln} went from ${from} to ${to}. ${why}`);
}
function x22Personalities() {
  const L = LEAGUE;
  for (const t of L.teams) for (const p of t.roster) {
    if (!p.pers) continue;
    const rings = p.rings || 0, won = p.x22rg != null && rings > p.x22rg; p.x22rg = rings;
    const P = p.pers, r = rnd();
    if (won && P !== 'Competitor' && r < 0.25) x22Shift(p, 'Competitor', 'Winning a title changed him.', t);
    else if (P === 'Diva' && p.age >= 30 && (p.mor || 60) >= 62 && r < 0.35) x22Shift(p, 'Steady', 'He settled down as a veteran.', t);
    else if ((P === 'Steady' || P === 'Team First') && (p.noNeg || (p.tradeReq && p.tradeReq.denied) || (p.promise && p.promise.broken)) && r < 0.4) x22Shift(p, p.ovr >= 85 ? 'Diva' : 'Money Motivated', 'He feels the team let him down.', t);
    else if (P === 'Money Motivated' && p.ext && p.age >= 28 && r < 0.3) x22Shift(p, 'Steady', 'He got paid and relaxed.', t);
    else if (p.age >= 33 && P !== 'Team First' && r < 0.2) x22Shift(p, 'Team First', 'Late in his career, he cares most about the team.', t);
    else if (p.age <= 25 && p.ovr >= 85 && (P === 'Steady' || P === 'Team First') && r < 0.12) x22Shift(p, 'Diva', 'Stardom went to his head.', t);
  }
}

// ---------------------------------------------------------------------
// 8. BREAKING NEWS
// ---------------------------------------------------------------------
const X22_BIG = /requested a trade|demands a trade|^TRADE:|^INJURY:|^HOLDOUT:|FIRED|HALL OF FAME|franchise tag|suspend|SUPERMAX|^PERSONALITY:|\((8[5-9]|9\d)\)/i;
const X22_Q = [];
function x22NewsScan() {
  const L = LEAGUE; if (!L || !L.news) return;
  const top = L.news.slice(0, 30);
  if (!L.x22seen) { L.x22seen = top.slice(); return; } // first look at this save: nothing is "breaking"
  const seen = new Set(L.x22seen), fresh = top.filter(s => !seen.has(s));
  L.x22seen = top.slice();
  for (const s of fresh.reverse()) if (X22_BIG.test(s)) X22_Q.push(s);
  if (X22_Q.length > 4) X22_Q.splice(0, X22_Q.length - 4);
  x22NewsNext();
}
function x22NewsNext() {
  let el = $('#x22brk');
  if (!el) { el = document.createElement('div'); el.id = 'x22brk'; el.title = 'Click to dismiss'; el.addEventListener('click', () => { clearTimeout(el._t); el.classList.remove('on'); setTimeout(x22NewsNext, 250); }); document.body.appendChild(el); }
  if (el.classList.contains('on') || !X22_Q.length) return;
  const s = X22_Q.shift();
  el.innerHTML = `<b>BREAKING</b><span>${esc(s.replace(/^(REPORT|TRADE|INJURY|HOLDOUT|PERSONALITY):\s*/i, ''))}</span>`;
  el.classList.add('on');
  try { SFX.click(); } catch (e) { }
  el._t = setTimeout(() => { el.classList.remove('on'); setTimeout(x22NewsNext, 300); }, 5200);
}

// ---------------------------------------------------------------------
// franchise hooks
// ---------------------------------------------------------------------
const _x22Render = Hub.render;
Hub.render = function () {
  try { if (LEAGUE && userTeam()) { x22HoStart(); x22DecMake(); for (const p of x22Holdouts(userTeam())) if (p.ext) x22HoEnd(p, `${p.pos} ${p.fn} ${p.ln} signed his extension and ended his holdout.`, 'EXTENDED'); } } catch (e) { console.warn(e); }
  const r = _x22Render.apply(this, arguments);
  try { x22NewsScan(); } catch (e) { console.warn(e); }
  return r;
};
const _x22AW = advanceWeek;
advanceWeek = function () {
  const L = LEAGUE;
  try {
    if (L.x22d && !L.x22d.done && L.x22d.s === L.season) x22DecApply(X22_DEC[L.x22d.kind].staff, true);
    for (const p of userTeam().roster.concat(irOf(userTeam()))) if (p.inj && p.inj.x22ho) p.inj.fresh = true; // a holdout isn't an injury that heals
  } catch (e) { console.warn(e); }
  const r = _x22AW.apply(this, arguments);
  try {
    x22HoWeek();
    const D = L.x22d;
    if (D && D.risk && !D.riskDone) {
      D.riskDone = true;
      const a = (findPlayer(D.ids[0]) || {}).p;
      if (a && !a.inj && rnd() < D.risk) injurePlayer(userTeam(), a, { type: 'Hamstring strain', wk: rint(2, 4) }, false);
    }
    saveLeague();
  } catch (e) { console.warn(e); }
  return r;
};
const _x22Roll = rolloverSeason;
rolloverSeason = function () {
  try { for (const t of LEAGUE.teams) for (const p of t.roster.concat(irOf(t))) if (p.inj && p.inj.x22ho) { delete p.inj; delete p.x22ho; } } catch (e) { }
  const r = _x22Roll.apply(this, arguments);
  try { x22Personalities(); } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// styles, tips, help
// ---------------------------------------------------------------------
(function () {
  const st = document.createElement('style');
  st.textContent = `.x22sy{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:4px 0 6px;padding:5px 8px;border:2px solid #ffd000;background:rgba(255,208,0,.08)}
  .x22sy b{color:#ffd000;font-size:10px;margin-right:4px}.x22sy .muted{flex-basis:100%;font-size:8px}
  .x22notes p{margin:3px 0}
  #x22brk{position:fixed;left:50%;top:10px;transform:translate(-50%,-140%);z-index:9999;display:flex;align-items:center;gap:10px;max-width:min(680px,92vw);padding:8px 12px;background:#14101f;border:3px solid #ff3b4e;box-shadow:0 4px 0 #000;color:#fff;font-size:10px;line-height:1.5;cursor:pointer;transition:transform .25s}
  #x22brk.on{transform:translate(-50%,0)}#x22brk b{background:#ff3b4e;color:#fff;padding:3px 6px;white-space:nowrap;animation:x22blink 1s steps(2) infinite}
  @keyframes x22blink{50%{background:#a8001a}}`;
  document.head.appendChild(st);
})();
TIPS.push('TIP: Strength wins at the line. A strong receiver blows past a weak corner; a strong corner holds a weak receiver up. Check RELEASE and PRESS grades on player cards.',
  'TIP: On 3rd or 4th and short, try a QB SNEAK or QB PUSH and press Space in the green to surge.',
  'TIP: Turn on COACH MODE in settings (or on the play-call screen) to call the plays and let your players run them.');
const _x22Help = showHelp;
showHelp = function () {
  _x22Help.apply(this, arguments);
  try {
    const h = $('#modal .help'); if (!h) return;
    h.insertAdjacentHTML('afterbegin', `<h3>LINE BATTLES, SNEAKS AND COACH MODE</h3>
      <p><b>Release battles:</b> at the snap each receiver fights the defender lined up on him. Strength counts most. A stronger corner holds a weaker receiver at the line longer (HELD UP); a stronger receiver blows right past a weaker corner (BLEW BY HIM). Press coverage helps the corner. Player cards and scouting show a <b>RELEASE</b> grade for receivers and tight ends and a <b>PRESS</b> grade for corners and safeties.</p>
      <p><b>QB sneak and QB push:</b> on short yardage the play-call screen offers both. After the snap a meter runs: press <b>Space</b> in the green to surge. The push lines up two backs behind the QB to shove the pile. On defense, press Space in the green to anchor.</p>
      <p><b>Coach mode:</b> you call every play and make pre-snap changes; once the ball is snapped your players run it themselves. Switch it in Settings or on the play-call screen.</p>
      <p><b>Franchise:</b> underpaid, unhappy stars may <b>hold out</b>. Negotiate, talk to him, wait him out or trade him; after three weeks he demands a trade. Each week the inbox has a decision with the staff's plan, which happens if you don't answer. Big stories pop up as <b>BREAKING</b> news, and personalities change over a career.</p>`);
  } catch (e) { }
};
