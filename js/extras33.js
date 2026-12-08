// =====================================================================
// extras33: COLLEGE MODE upgrades (and stats for the whole college world)
// - every starter in the country gets a stat line: leaderboards and the Golden Helmet watch
// - coaching carousel: job offers after good seasons, CPU coaches get fired and hired
// - transfer portal (coach's side), playing-time morale, an editable depth chart
// - game-day recruit visits, recruiting pipelines, a signing-day show, position needs
// - coordinators, a coach skill tree, program history, schedule control, realignment
// - ranking arrows and a game of the week
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// stats for every college starter (both modes)
// ---------------------------------------------------------------------
const X33_LINE = { QB: 1, RB: 1, WR: 3, TE: 1, DL: 2, LB: 2, CB: 2, S: 2, K: 1 };
function x33Ps(W) { return W.ps || (W.ps = {}); }
function x33AddGameStats(W, t, edge) {
  const ps = x33Ps(W);
  for (const pos in X33_LINE) {
    depth(t, pos).slice(0, X33_LINE[pos]).forEach((p, i) => {
      if (p.x31me || p.inj) return; // Career Mode adds your athlete's real line itself
      const share = pos === 'WR' ? [1, 0.8, 0.55][i] : i ? 0.85 : 1;
      const o = ps[p.id] || (ps[p.id] = { n: `${p.fn} ${p.ln}`, pos: p.pos, t: t.id, g: 0, l: {} });
      o.t = t.id; o.g++; x30AddLine(o.l, x30SimLine(p, share, edge));
    });
  }
}
const _x33Record = x30Record;
x30Record = function (W, g, hs, as) {
  _x33Record.apply(this, arguments);
  try { if (Array.isArray(W.schools)) { const e = clamp((hs - as) / 7, -3, 3); x33AddGameStats(W, W.schools[g.h], e); x33AddGameStats(W, W.schools[g.a], -e); } } catch (e) { console.warn(e); }
};
function x33Score(W, o) {
  const l = o.l, v = k => l[k] || 0, t = W.schools[o.t];
  const s = { QB: v('pyds') / 25 + v('ptd') * 4 - v('int') * 3 + v('rush') / 10 + v('rutd') * 6, RB: v('rush') / 10 + v('rutd') * 6 + v('ryds') / 10 + v('rtd') * 6,
    WR: v('ryds') / 10 + v('rtd') * 6, TE: v('ryds') / 9 + v('rtd') * 6, DL: (v('tkl') * 0.8 + v('sack') * 5) * 0.9,
    LB: (v('tkl') * 0.8 + v('sack') * 5 + v('dint') * 7 + v('pd') * 2) * 0.8, CB: (v('tkl') * 0.6 + v('dint') * 8 + v('pd') * 3) * 0.85, S: (v('tkl') * 0.7 + v('dint') * 8 + v('pd') * 3) * 0.85 }[o.pos] || 0;
  return s + (t ? t.w * 4 : 0);
}
function x33Watch(W, n) { return Object.entries(x33Ps(W)).map(([id, o]) => ({ id: +id, o, s: x33Score(W, o) })).sort((a, b) => b.s - a.s).slice(0, n || 5); }
function x33WatchHtml(W, mine) {
  const L = x33Watch(W, 5);
  return `<div class="panel"><h3>GOLDEN HELMET WATCH</h3>${L.length ? L.map((x, i) => { const t = W.schools[x.o.t], me = mine(x.id, t);
    return `<div class="small ${me ? 'y' : ''}">${i + 1}. ${teamChip(t)} ${x.o.pos} ${esc(x.o.n)}${me ? ' ◀' : ''}<br><small class="muted">${esc(x30LineTxt(x.o.l))}</small></div>`; }).join('') : '<p class="muted small">The race starts after week 1.</p>'}
    <p class="small muted">The top player at the end of the season wins the Golden Helmet.</p></div>`;
}
function x33GhWinner(W) { const w = x33Watch(W, 1)[0]; if (!w) return null; return { year: W.year, id: w.id, n: w.o.n, pos: w.o.pos, t: w.o.t }; }
const X33_CATS = [['pyds', 'PASSING YARDS'], ['ptd', 'PASSING TD'], ['rush', 'RUSHING YARDS'], ['ryds', 'RECEIVING YARDS'], ['td', 'TOUCHDOWNS'], ['tkl', 'TACKLES'], ['sack', 'SACKS'], ['dint', 'INTERCEPTIONS']];
function x33LeadersHtml(W, mine) {
  const F = X30UI.lf == null ? (X30UI.lf = 'ALL') : X30UI.lf;
  const rows = Object.entries(x33Ps(W)).map(([id, o]) => ({ id: +id, o, t: W.schools[o.t] })).filter(x => x.t && (F === 'ALL' || x.t.conf === +F));
  const val = (x, k) => k === 'td' ? (x.o.l.rutd || 0) + (x.o.l.rtd || 0) : x.o.l[k] || 0;
  const chips = [['ALL', 'NATIONAL']].concat(X30_CONFS.map((c, i) => [String(i), c])).map(([k, n]) => `<button class="pchip ${F === k ? 'on' : ''}" data-act="x33LF" data-v="${k}">${n}</button>`).join('');
  const box = ([k, n]) => { const top = rows.filter(x => val(x, k) > 0).sort((a, b) => val(b, k) - val(a, k)).slice(0, 8);
    return `<div class="panel"><h3>${n}</h3>${top.map((x, i) => `<div class="small ${mine(x.id, x.t) ? 'y' : ''}">${i + 1}. ${teamChip(x.t)} ${esc(x.o.n)} <small class="muted">${x.o.pos}</small> <b style="float:right">${val(x, k)}</b></div>`).join('') || '<p class="muted small">No stats yet.</p>'}</div>`; };
  return `<div class="panel"><h3>${W.year} STAT LEADERS</h3><div class="filters">${chips}</div></div><div class="x33grid4">${X33_CATS.map(box).join('')}</div>`;
}
const _x33NewSeason = x30NewSeason;
x30NewSeason = function (W) {
  try { x33Realign(W); } catch (e) { console.warn(e); }
  W.psLast = W.ps || {}; W.ps = {};
  _x33NewSeason.apply(this, arguments);
  W.prevRanks = null; x33PickGotw(W);
};

// ---------------------------------------------------------------------
// schedule built from conference membership (so realignment works), realignment every 4 years
// ---------------------------------------------------------------------
x30Schedule = function (W) {
  const S = [], conf = c => W.schools.filter(t => t.conf === c).map(t => t.id).sort((a, b) => a - b);
  const pairs = [[[0, 1], [2, 3]], [[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  for (let w = 0; w < 5; w++) {
    const g = [];
    for (const [x, y] of pairs[w]) { const A = conf(x), B = conf(y); for (let i = 0; i < 8; i++) { const a = A[i], b = B[(i + w + 1) % 8]; g.push((i + w) % 2 ? { h: a, a: b } : { h: b, a }); } }
    S.push(g);
  }
  for (let r = 0; r < 7; r++) {
    const g = [];
    for (let c = 0; c < 4; c++) {
      const ids = conf(c), arr = [ids[0]].concat(ids.slice(1).map((_, i) => ids[1 + ((i + r) % 7)]));
      for (let i = 0; i < 4; i++) { const a = arr[i], b = arr[7 - i]; g.push((r + i) % 2 ? { h: a, a: b, cf: 1 } : { h: b, a, cf: 1 }); }
    }
    S.push(g);
  }
  W.sched = S;
};
function x33Realign(W) {
  W.y0 = W.y0 || W.year;
  const next = W.year + 1; if ((next - W.y0) % 4 || next === W.y0) return;
  const avg = c => { const T = W.schools.filter(t => t.conf === c); return T.reduce((s, t) => s + t.prest, 0) / T.length; };
  const cs = [0, 1, 2, 3].sort((a, b) => avg(b) - avg(a)), strong = cs[0], weak = cs[3];
  // rivals move together, so every rivalry game survives
  const pairs = c => { const out = []; for (const t of W.schools) if (t.conf === c && t.id % 2 === 0 && W.schools[t.id + 1].conf === c) out.push([t, W.schools[t.id + 1]]); return out; };
  const ps = pairs(strong).sort((a, b) => (a[0].prest + a[1].prest) - (b[0].prest + b[1].prest))[0];
  const pw = pairs(weak).sort((a, b) => (b[0].prest + b[1].prest) - (a[0].prest + a[1].prest))[0];
  if (!ps || !pw) return;
  for (const t of ps) t.conf = weak; for (const t of pw) t.conf = strong;
  W.news.unshift(`REALIGNMENT: ${pw[0].city} and ${pw[1].city} move to the ${X30_CONFS[strong]}; ${ps[0].city} and ${ps[1].city} move to the ${X30_CONFS[weak]}.`);
  (W.realign || (W.realign = [])).unshift({ year: next, up: pw.map(t => t.id), down: ps.map(t => t.id), to: strong, from: weak });
}
// swap a non-conference opponent (before the season starts)
function x33SwapOpts(W, wk) {
  const S = W.sched[wk], u = W.user, me = W.schools[u], ug = S.find(g => g.h === u || g.a === u); if (!ug) return [];
  const A = ug.h === u ? ug.a : ug.h, mine = new Set(W.sched.slice(0, 5).map(s => { const g = s.find(x => x.h === u || x.a === u); return g ? (g.h === u ? g.a : g.h) : -1; }));
  return W.schools.filter(t => t.id !== u && t.conf !== me.conf && !mine.has(t.id)).filter(t => {
    const gB = S.find(g => g.h === t.id || g.a === t.id); if (!gB) return false; const C = gB.h === t.id ? gB.a : gB.h;
    return C !== u && W.schools[C].conf !== W.schools[A].conf;
  });
}
function x33Swap(W, wk, B) {
  const S = W.sched[wk], u = W.user, ug = S.find(g => g.h === u || g.a === u), A = ug.h === u ? ug.a : ug.h, gB = S.find(g => g.h === B || g.a === B);
  if (!gB || gB === ug) return;
  if (ug.h === u) ug.a = B; else ug.h = B;
  if (gB.h === B) gB.h = A; else gB.a = A;
}
function x33SchedOpen(W) { return W.phase === 'regular' && W.week === 1 && !W.sched[0].some(g => g.r); }

// ---------------------------------------------------------------------
// rankings movement and the game of the week (both modes)
// ---------------------------------------------------------------------
function x33RankMap(W) { const m = {}; x30Ranks(W).slice(0, 25).forEach((t, i) => m[t.id] = i + 1); return m; }
function x33PickGotw(W) {
  if (W.phase !== 'regular' || !W.sched || !W.sched[W.week - 1]) { W.gotw = null; return; }
  const R = x33RankMap(W); let best = null, bs = 99;
  for (const g of W.sched[W.week - 1]) { const a = R[g.h], b = R[g.a]; if (a && b && Math.max(a, b) < bs) { bs = Math.max(a, b); best = g; } }
  if (!best) best = W.sched[W.week - 1].slice().sort((x, y) => (x30RankScore(W, W.schools[y.h]) + x30RankScore(W, W.schools[y.a])) - (x30RankScore(W, W.schools[x.h]) + x30RankScore(W, W.schools[x.a])))[0];
  W.gotw = best ? { h: best.h, a: best.a, wk: W.week } : null;
}
const _x33Advance = x30Advance;
x30Advance = function (W, userRes) {
  const regular = W.phase === 'regular', prev = regular ? x33RankMap(W) : null, gw = regular && W.gotw && W.gotw.wk === W.week ? W.gotw : null;
  _x33Advance.apply(this, arguments);
  try {
    if (prev) W.prevRanks = prev;
    if (gw) { const g = (W.sched[gw.wk - 1] || []).find(x => x.h === gw.h && x.a === gw.a); if (g && g.r) { const w = W.schools[g.r.hs > g.r.as ? g.h : g.a], l = W.schools[g.r.hs > g.r.as ? g.a : g.h]; W.news.unshift(`GAME OF THE WEEK: ${w.city} beat ${l.city} ${Math.max(g.r.hs, g.r.as)}-${Math.min(g.r.hs, g.r.as)}.`); } }
    if (W.phase === 'regular') x33PickGotw(W); else W.gotw = null;
  } catch (e) { console.warn(e); }
};
function x33Arrow(W, t, i) {
  const p = W.prevRanks && W.prevRanks[t.id];
  if (!W.prevRanks) return '';
  if (!p) return ' <b class="pos">NEW</b>';
  const d = p - (i + 1); return d > 0 ? ` <b class="pos">▲${d}</b>` : d < 0 ? ` <b class="neg">▼${-d}</b>` : ' <small class="muted">–</small>';
}
function x33GotwHtml(W) {
  if (W.gotw === undefined) x33PickGotw(W);
  const g = W.gotw; if (!g || W.phase !== 'regular') return '';
  const H = W.schools[g.h], A = W.schools[g.a];
  return `<div class="panel"><h3>GAME OF THE WEEK</h3><p>${teamChip(A)} ${x30Name(W, A)} <small class="muted">(${A.w}-${A.l})</small> @ ${teamChip(H)} ${x30Name(W, H)} <small class="muted">(${H.w}-${H.l})</small></p></div>`;
}

// ---------------------------------------------------------------------
// coaches around the country (coaching carousel)
// ---------------------------------------------------------------------
const X33_FN = ['Bill', 'Mack', 'Dale', 'Rusty', 'Lou', 'Gene', 'Hal', 'Curt', 'Wade', 'Buck', 'Ray', 'Earl', 'Vince', 'Dwight', 'Les', 'Otis', 'Abe', 'Russ'];
const X33_LN = ['Hartley', 'Coburn', 'Pruitt', 'Lomax', 'Bevins', 'Stroud', 'McCall', 'Tibbs', 'Ostrander', 'Kittle', 'Dunbar', 'Whitlock', 'Garrity', 'Fenwick', 'Royce', 'Haskins', 'Quarles', 'Merriman'];
function x33NewHc(prest) { return { n: `${pick(X33_FN)} ${pick(X33_LN)}`, r: clamp(Math.round(48 + prest * 5 + gauss() * 8), 40, 92), yrs: 0 }; }
function x33Hc(W) { if (!W.hc) { W.hc = {}; for (const t of W.schools) W.hc[t.id] = x33NewHc(t.prest); } return W.hc; }
function x33HcR(W, t) { if (X30UI.mode === 'coach' && W.coach && t.id === W.user) return 50 + W.coach.lvl * 3 + (x33Perk(W, 'plan') ? 6 : 0); const h = x33Hc(W)[t.id]; return h ? h.r : 60; }
const _x33Sim = simGame;
simGame = function (home, away) {
  const r = _x33Sim.apply(this, arguments);
  try {
    const W = X30UI.W;
    if (W && Array.isArray(W.schools) && home && away && home.college && W.schools[home.id] === home && W.schools[away.id] === away) {
      const d = (x33HcR(W, home) - x33HcR(W, away)) / 10;
      if (rnd() < Math.abs(d) * 0.06) r[d > 0 ? 'hs' : 'as'] += 3;
      // your coordinators
      if (X30UI.mode === 'coach' && W.prog && (home.id === W.user || away.id === W.user) && rnd() < x33CoordPow(W) * 0.025) r[home.id === W.user ? 'hs' : 'as'] += 3;
      if (r.hs === r.as) r[rnd() < 0.5 ? 'hs' : 'as'] += 3;
    }
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// coordinators and the coach skill tree (College Mode)
// ---------------------------------------------------------------------
const X33_OCT = ['AIR RAID', 'GROUND & POUND', 'BALANCED', 'SPREAD'], X33_DCT = ['BLITZ HAPPY', "BEND DON'T BREAK", 'LOCKDOWN', 'SWARM'];
function x33Coord(side) { const r = clamp(Math.round(1 + rnd() * 4.4), 1, 5); return { n: `${pick(X33_FN)} ${pick(X33_LN)}`, r, tr: pick(side === 'oc' ? X33_OCT : X33_DCT) }; }
function x33CoordCands(W) { if (!W.coordC) W.coordC = { oc: [0, 1, 2].map(() => x33Coord('oc')), dc: [0, 1, 2].map(() => x33Coord('dc')) }; return W.coordC; }
function x33CoordCost(r) { return round2(0.4 * r * r); }
function x33CoordPow(W) { const P = W.prog || {}; return ((P.oc ? P.oc.r : 1) + (P.dc ? P.dc.r : 1) - 2); }
const _x33MkCtx = mkCtx;
mkCtx = function (team, side, isUser) {
  const c = _x33MkCtx.apply(this, arguments);
  try {
    const W = X30UI.W;
    if (team && team.college && M && M.opts && M.opts.x30 && W && W.coach && X30UI.mode === 'coach' && team.id === W.user) c.adj += x33CoordPow(W) * 0.25 + (x33Perk(W, 'plan') ? 1 : 0);
  } catch (e) { }
  return c;
};
const X33_PERKS = [
  ['silver', 'SILVER TONGUE', 'Recruits gain 10% more interest from everything you do'],
  ['dev', 'TALENT DEVELOPER', 'Half your players get an extra point of growth each offseason'],
  ['closer', 'CLOSER', 'More last-minute flips to you on signing day'],
  ['portal', 'PORTAL KING', 'Transfers are 20% more likely to say yes'],
  ['booster', 'BOOSTER CLUB', 'Booster income is 25% higher'],
  ['plan', 'GAME PLANNER', 'Your team plays with an edge in every game'],
  ['road', 'ROAD WARRIOR', 'One extra home visit every week'],
  ['players', "PLAYERS' COACH", 'Backups lose morale half as fast'],
];
function x33Perk(W, k) { return !!(W && W.coach && W.coach.perks && W.coach.perks[k]); }
function x33PerkPts(W) { const C = W.coach; return Math.max(0, C.lvl - Object.keys(C.perks || {}).length); }

// ---------------------------------------------------------------------
// morale, depth chart, transfer portal (College Mode)
// ---------------------------------------------------------------------
function x33Mor(p) { if (p.mor == null) p.mor = 60; return p.mor; }
function x33MoraleTick(W) {
  const u = x30User(W), slow = x33Perk(W, 'players') ? 0.5 : 1;
  for (const pos in ROSTER_START) {
    const d = depth(u, pos), n = STARTERS[pos] || 1, last = d[Math.min(n, d.length) - 1];
    d.forEach((p, i) => {
      x33Mor(p);
      if (i < n) p.mor += 3;
      else if (last && p.ovr >= last.ovr - 3 && p.cls >= 1) p.mor -= 4 * slow;
      else if (p.cls >= 2) p.mor -= 1 * slow;
      p.mor = clamp(Math.round(p.mor), 0, 100);
    });
  }
}
function x33MoodTxt(p) { const m = x33Mor(p); return m >= 65 ? '<b class="pos">HAPPY</b>' : m >= 40 ? '<span class="muted">OK</span>' : '<b class="neg">UPSET</b>'; }
const _x33Depth = depth;
depth = function (team, pos) {
  const arr = _x33Depth.apply(this, arguments);
  try {
    const W = X30UI.W;
    if (X30UI.mode !== 'coach' || !W || !W.dc || !W.dc[pos] || !team || !team.college || !Array.isArray(W.schools) || W.schools[W.user] !== team) return arr;
    const ord = W.dc[pos], ix = p => { const i = ord.indexOf(p.id); return i < 0 ? 999 : i; };
    return arr.slice().sort((a, b) => (!!a.inj - !!b.inj) || ix(a) - ix(b) || b.ovr - a.ovr);
  } catch (e) { return arr; }
};
function x33DepthHtml(W) {
  const u = x30User(W);
  const box = pos => { const d = depth(u, pos), n = STARTERS[pos] || 1;
    return `<div class="panel"><h3>${pos} <small class="muted">${n} START${n > 1 ? '' : 'S'}</small>${W.dc && W.dc[pos] ? ` <button class="btn xs" data-act="x33DcReset" data-pos="${pos}">RESET</button>` : ''}</h3>${d.map((p, i) => `<div class="x33dc ${i < n ? 'st' : ''}"><span>${i + 1}. ${esc(p.fn)} ${esc(p.ln)} <small class="muted">${X30_CLS[p.cls] || 'SR'}</small>${p.inj ? ' <b class="neg">INJ</b>' : ''}</span><b class="${ovrCls(p.ovr)}">${p.ovr}</b>${x33MoodTxt(p)}<span><button class="btn xs" data-act="x33Dc" data-pos="${pos}" data-id="${p.id}" data-v="-1" ${i ? '' : 'disabled'}>▲</button><button class="btn xs" data-act="x33Dc" data-pos="${pos}" data-id="${p.id}" data-v="1" ${i < d.length - 1 ? '' : 'disabled'}>▼</button></span></div>`).join('')}</div>`; };
  return `<div class="panel"><h3>DEPTH CHART</h3><p class="small muted">Move players up and down. Starters (highlighted) play; backups who think they should start lose morale, and upset players may enter the transfer portal in the offseason.</p></div><div class="x33grid4">${POS_LIST.map(box).join('')}</div>`;
}
function x33DcMove(W, pos, id, v) {
  const u = x30User(W), d = depth(u, pos).map(p => p.id), i = d.indexOf(id), j = i + v;
  if (i < 0 || j < 0 || j >= d.length) return;
  [d[i], d[j]] = [d[j], d[i]];
  (W.dc || (W.dc = {}))[pos] = d;
}
function x33RosterHtml(W) {
  const u = x30User(W), rows = u.roster.slice().sort((a, b) => POS_LIST.indexOf(a.pos) - POS_LIST.indexOf(b.pos) || b.ovr - a.ovr);
  return `<div class="panel"><h3>ROSTER · ${u.roster.length} PLAYERS · TEAM OVR ${x30Ovr(u)}</h3><p class="small muted">Dev traits show after a player's first season. MOOD drops for good backups who aren't playing.</p>
    <table class="tbl rows"><tr><th>NAME</th><th>POS</th><th>CLASS</th><th>OVR</th><th>DEV</th><th>STARS</th><th>MOOD</th></tr>
    ${rows.map(p => `<tr><td>${esc(p.fn)} ${esc(p.ln)}${p.xfer ? ' <span class="x30badge">TRANSFER</span>' : ''}</td><td>${p.pos}</td><td>${X30_CLS[p.cls] || 'SR'}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td>${p.devK ? X30_DEV[p.dev][0] : '?'}</td><td class="small">${p.stars ? x30Stars(p.stars) : ''}</td><td class="small">${x33MoodTxt(p)}</td></tr>`).join('')}</table></div>`;
}
function x33PortalInit(W) {
  if (W.portal) return;
  const u = x30User(W), leaving = new Set((W.leaving || []).map(x => x.id));
  const out = u.roster.filter(p => !leaving.has(p.id) && !p.x31me && p.cls < 3 && x33Mor(p) < 35 && rnd() < 0.7);
  u.roster = u.roster.filter(p => !out.includes(p));
  const list = [];
  for (const t of W.schools) {
    if (t.id === W.user) continue;
    for (const pos in ROSTER_START) depth(t, pos).slice(STARTERS[pos] || 1).forEach(p => {
      if (p.cls < 2 || (p.cls === 2 && p.ovr < 74)) if (p.ovr >= x30Base(t.prest) - 7 && rnd() < 0.2) list.push({ p, from: t.id });
    });
  }
  for (const o of list) { const t = W.schools[o.from]; t.roster = t.roster.filter(p => p !== o.p); }
  list.sort((a, b) => b.p.ovr - a.p.ovr);
  W.portal = { list: list.slice(0, 45), extra: list.slice(45), out: out.map(p => ({ p, from: W.user })), signed: 0, tried: {} };
  if (out.length) W.news.unshift(`${out.length} of your players entered the transfer portal.`);
}
function x33PortalChance(W, o) {
  const u = x30User(W), from = W.schools[o.from], p = o.p, better = u.roster.filter(q => q.pos === p.pos && q.ovr > p.ovr).length;
  return clamp(0.35 + (u.prest - from.prest) * 0.08 + (better < (STARTERS[p.pos] || 1) ? 0.25 : -0.1) + (x33Perk(W, 'portal') ? 0.2 : 0), 0.08, 0.95);
}
function x33PortalOffer(W, id) {
  const P = W.portal, o = P && P.list.find(x => x.p.id === id); if (!o || P.tried[id]) return;
  if (P.signed >= 6) return toast('You can sign 6 transfers a year.', true);
  P.tried[id] = 1;
  if (rnd() < x33PortalChance(W, o)) {
    P.list = P.list.filter(x => x !== o); P.signed++;
    o.p.mor = 70; o.p.xfer = 1; x30User(W).roster.push(o.p);
    W.news.unshift(`TRANSFER: ${o.p.pos} ${o.p.fn} ${o.p.ln} joins from ${W.schools[o.from].city}.`);
    toast(`${o.p.fn} ${o.p.ln} is coming!`);
  } else toast(`${o.p.fn} ${o.p.ln} picked another school.`, true);
}
function x33PortalClose(W) {
  const P = W.portal; if (!P || P.closed) return;
  for (const o of P.list.concat(P.extra, P.out)) {
    const opts = W.schools.filter(t => t.id !== o.from && t.id !== W.user && Math.abs(t.prest - W.schools[o.from].prest) <= 1.5);
    const t = opts.length ? pick(opts) : W.schools[o.from];
    delete o.p.xfer; t.roster.push(o.p);
  }
  P.closed = true; P.list = []; P.extra = []; P.out = [];
}
function x33PortalHtml(W) {
  const P = W.portal || { list: [], out: [] };
  return `<div class="panel x30next"><h3>TRANSFER PORTAL</h3>
    ${P.out.length ? `<p class="neg">LEAVING YOUR TEAM: ${P.out.map(o => `${o.p.pos} ${esc(o.p.fn)} ${esc(o.p.ln)} (${o.p.ovr})`).join(', ')}</p>` : '<p class="small muted">Nobody on your team entered the portal.</p>'}
    <p>Sign up to 6 players who want a new school. Each one answers right away. <b>${P.signed || 0}/6</b> signed.</p>
    <table class="tbl rows"><tr><th>NAME</th><th>POS</th><th>CLASS</th><th>OVR</th><th>FROM</th><th>CHANCE</th><th></th></tr>
    ${P.list.map(o => `<tr><td>${esc(o.p.fn)} ${esc(o.p.ln)}</td><td>${o.p.pos}</td><td>${X30_CLS[o.p.cls] || 'SR'}</td><td class="${ovrCls(o.p.ovr)}">${o.p.ovr}</td><td>${teamChip(W.schools[o.from])}</td><td>${Math.round(x33PortalChance(W, o) * 100)}%</td><td>${P.tried[o.p.id] ? '<small class="muted">SAID NO</small>' : `<button class="btn xs" data-act="x33Xfer" data-id="${o.p.id}">OFFER</button>`}</td></tr>`).join('') || '<tr><td>The portal is empty.</td></tr>'}</table>
    <div class="center"><button class="btn big" data-act="x30Off" data-s="signing">NEXT: SIGNING DAY ▶</button></div></div>`;
}

// ---------------------------------------------------------------------
// recruiting: game-day visits, pipelines, position needs, signing-day flips
// ---------------------------------------------------------------------
function x33NextHome(W) { const g = W.phase === 'regular' ? x30UserGame(W) : null; return g && g.h === W.user ? g : null; }
const _x33RecAct = x30RecruitAct;
x30RecruitAct = function (k, id) {
  const W = X30UI.W;
  if (k === 'gday') {
    const r = W.recs.find(x => x.id === +id); if (!r || r.rec.commit != null) return;
    if (!x33NextHome(W)) return toast('Game-day visits need a home game this week.', true);
    if (r.rec.gd === W.week) return;
    if ((W.gdv || 0) >= 4) return toast('4 game-day visits a week.', true);
    if (W.rp < 8) return toast('Not enough recruiting points this week.', true);
    W.rp -= 8; W.gdv = (W.gdv || 0) + 1; r.rec.gd = W.week; r.rec.tgt = true; return true;
  }
  if (k === 'visit' && x33Perk(W, 'road') && (W.visits || 0) >= 3 && !W.roadUsed) { W.visits = 2; W.roadUsed = true; }
  return _x33RecAct.apply(this, arguments);
};
const _x33Tick = x30RecruitTick;
x30RecruitTick = function (W) { _x33Tick.apply(this, arguments); W.gdv = 0; W.roadUsed = false; };
const _x33Mult = x30Mult;
x30Mult = function (W, r) {
  let m = _x33Mult.apply(this, arguments);
  try { m *= 1 + 0.06 * ((W.pipes || {})[r.rec.reg] || 0); if (x33Perk(W, 'silver')) m *= 1.1; } catch (e) { }
  return m;
};
function x33Needs(W) {
  const u = x30User(W), out = [];
  for (const pos in ROSTER_START) {
    const stay = u.roster.filter(p => p.pos === pos && (p.cls < 2 || (p.cls === 2 && p.ovr < 74))).length;
    const com = W.recs.filter(r => r.rec.commit === W.user && r.pos === pos).length;
    out.push([pos, ROSTER_START[pos] + (pos === 'K' || pos === 'P' ? 0 : 1) - stay - com]);
  }
  return out;
}
const _x33RecHtml = x30RecruitHtml;
x30RecruitHtml = function (W) {
  let h = _x33RecHtml.apply(this, arguments);
  try {
    const home = x33NextHome(W), byId = {}; for (const r of W.recs) byId[r.id] = r;
    h = h.replace(/(<button class="btn xs" data-act="x30R" data-k="visit" data-id="(\d+)">VISIT<\/button>)/g, (m, b, id) => {
      const R = byId[id] && byId[id].rec; if (!R) return m;
      return b + (R.gd === W.week ? ' <b class="pos small">GAME DAY ✔</b>' : home ? ` <button class="btn xs" data-act="x30R" data-k="gday" data-id="${id}">GAME DAY</button>` : '');
    });
    const needs = x33Needs(W).map(([p, n]) => `<span class="pchip ${n > 0 ? 'x33need' : ''}">${p} ${n > 0 ? 'NEED ' + n : 'OK'}</span>`).join(' ');
    const pipes = Object.entries(W.pipes || {}).filter(([, v]) => v >= 1).map(([k, v]) => `${X30_REG[k]} ${'■'.repeat(Math.floor(v))}`).join(' · ');
    const extra = `<p class="small">NEXT YEAR'S NEEDS: ${needs}</p>
      <p class="small muted">GAME DAY (8 pts, 4 a week, home games only): the recruit watches your next home game. A win fires him up, a big win even more.${pipes ? ` PIPELINES: ${pipes}` : ' Sign players from the same region year after year to build a pipeline there.'}</p>`;
    h = h.replace('<div class="filters">', extra + '<div class="filters">');
  } catch (e) { console.warn(e); }
  return h;
};
function x33GameDay(W, g, won) {
  const opp = W.schools[g.h === W.user ? g.a : g.h], big = x30Rival(W, W.user).id === opp.id || x30RankOf(W, opp) > 0;
  let n = 0;
  for (const r of W.recs) { const R = r.rec; if (R.gd !== W.week || R.commit != null) continue; R.int += won ? (12 + (big ? 8 : 0)) * x30Mult(W, r) : 3; R.gd = null; n++; }
  if (n) W.news.unshift(`${n} recruit${n > 1 ? 's' : ''} watched the ${won ? 'win' : 'loss'} from the sideline.`);
}
const _x33GameHook = window.x30UserGameHook;
window.x30UserGameHook = function (W, g, won) {
  _x33GameHook && _x33GameHook.apply(this, arguments);
  if (!W.coach || X30UI.mode !== 'coach') return;
  try { x33GameDay(W, g, won); x33MoraleTick(W); } catch (e) { console.warn(e); }
};
function x33SigningShow(W) {
  if (W.signShow === W.year) return;
  W.signShow = W.year;
  const flips = [], lost = [], ch = x33Perk(W, 'closer') ? 0.5 : 0.3;
  // settle undecided recruits the same way signing day will, so the show sees the real class
  for (const r of W.recs || []) { const R = r.rec; if (R.commit == null) R.commit = R.off && R.int > R.topInt && W.user != null ? W.user : R.top; }
  for (const r of W.recs || []) {
    const R = r.rec;
    if (R.commit !== W.user && R.off && R.int >= R.topInt - 6 && rnd() < ch) { R.commit = W.user; flips.push(r); }
    else if (R.commit === W.user && R.stars >= 4 && R.topInt > R.int - 10 && rnd() < 0.12) { R.commit = R.top; lost.push(r); }
  }
  // pipelines grow where you sign players
  const P = W.pipes || (W.pipes = {});
  for (const k in P) { P[k] = Math.max(0, P[k] - 0.25); if (!P[k]) delete P[k]; }
  for (const r of W.recs || []) if (r.rec.commit === W.user) P[r.rec.reg] = Math.min(5, (P[r.rec.reg] || 0) + 0.5);
  const mine = (W.recs || []).filter(r => r.rec.commit === W.user), top = mine.slice().sort((a, b) => b.rec.stars - a.rec.stars || b.ovr - a.ovr)[0];
  const u = x30User(W), panels = [{ who: 'SIGNING DAY', art: x31Art('table', { hs: u }), txt: `The ${u.city} war room is packed. Fax machines, phones, a whiteboard full of names. ${mine.length} recruits are expected to sign.` }];
  if (top) panels.push({ who: 'THE BIG NAME', art: x31Art('table', { hs: u }), txt: `${x30Stars(top.rec.stars)} ${top.pos} ${top.fn} ${top.ln} picks up the ${u.name} hat. It's official!` });
  for (const r of flips.slice(0, 3)) panels.push({ who: 'FLIP!', art: x31Art('table', { hs: u }), txt: `Last-minute flip! ${x30Stars(r.rec.stars)} ${r.pos} ${r.fn} ${r.ln} was leaning to ${W.schools[r.rec.top].city}, but he signs with ${u.city}!` });
  for (const r of lost.slice(0, 2)) panels.push({ who: 'HEARTBREAK', art: x31Art('locker', { hs: u }), txt: `Bad news. ${r.pos} ${r.fn} ${r.ln} flips to ${W.schools[r.rec.top].city} at the last second.` });
  panels.push({ who: 'THE CLASS', art: x31Art('table', { hs: u }), txt: `${mine.length} signed${flips.length ? `, ${flips.length} flipped to you` : ''}${lost.length ? `, ${lost.length} lost` : ''}. Now the work starts.`, btn: 'SEE THE CLASS ▶' });
  W.flips = { won: flips.map(r => r.id), lost: lost.map(r => r.id) };
  setTimeout(() => x31Story(panels, () => { }), 60);
}

// ---------------------------------------------------------------------
// season end and offseason (College Mode)
// ---------------------------------------------------------------------
const _x33SeasonEnd = x30SeasonEnd;
x30SeasonEnd = function (W) {
  const before = W.phase;
  _x33SeasonEnd.apply(this, arguments);
  if (before !== 'done' || W.phase !== 'off' || !W.coach || X30UI.mode !== 'coach') return;
  try {
    const u = x30User(W), C = W.coach, R = W.review;
    // booster club
    if (x33Perk(W, 'booster')) { const add = round2(R.income * 0.25); W.prog.wallet = round2(W.prog.wallet + add); R.income = round2(R.income + add); }
    // the Golden Helmet
    const gh = x33GhWinner(W);
    if (gh) { (W.ghHist || (W.ghHist = [])).unshift(gh); W.news.unshift(`${W.schools[gh.t].city} ${gh.pos} ${gh.n} wins the Golden Helmet.`); if (gh.t === u.id) { W.buzzPos = gh.pos; R.gh = gh.n; } }
    // program history
    const bowl = W.post && W.post.bowls ? W.post.bowls.find(g => g.h === u.id || g.a === u.id) : null;
    const riv = x30Rival(W, u.id), rg = W.sched.flat().find(g => g.r && ((g.h === u.id && g.a === riv.id) || (g.a === u.id && g.h === riv.id)));
    (W.phist || (W.phist = [])).unshift({ year: W.year, s: u.id, w: u.w, l: u.l, rank: x30RankOf(W, u), conf: W.champs[u.conf] === u.id, nat: W.natChamp === u.id, bowl: bowl ? { n: bowl.name, won: (bowl.h === u.id) === (bowl.r.hs > bowl.r.as), sc: `${Math.max(bowl.r.hs, bowl.r.as)}-${Math.min(bowl.r.hs, bowl.r.as)}` } : null, gh: R.gh || null });
    if (rg) (W.rivh || (W.rivh = [])).unshift({ year: W.year, a: u.id, b: riv.id, win: rg.r.hs > rg.r.as ? rg.h : rg.a, sc: `${Math.max(rg.r.hs, rg.r.as)}-${Math.min(rg.r.hs, rg.r.as)}` });
    // CPU coaches: hot seats, firings and hires
    const H = x33Hc(W), open = [];
    for (const t of W.schools) {
      if (t.id === u.id) continue;
      const h = H[t.id] || (H[t.id] = x33NewHc(t.prest)); h.yrs++;
      const exp = 3 + t.prest * 1.3;
      if ((h.yrs >= 2 && t.w <= exp - 3 && rnd() < 0.7) || (t.w <= 2 && rnd() < 0.5)) { W.news.unshift(`${t.city} fires head coach ${h.n} after a ${t.w}-${t.l} season.`); H[t.id] = x33NewHc(t.prest); open.push(t.id); }
      else if (t.w >= 10 && rnd() < 0.3) h.r = Math.min(95, h.r + 2);
    }
    W.openJobs = open;
    // your coordinators get poached after big seasons
    if (u.w >= 9) for (const k of ['oc', 'dc']) { const c = W.prog[k]; if (c && c.r >= 4 && rnd() < 0.4) { const to = pick(W.schools.filter(t => t.id !== u.id)); W.news.unshift(`${k.toUpperCase()} ${c.n} leaves to become head coach at ${to.city}.`); R.poached = (R.poached || []).concat(`${k.toUpperCase()} ${c.n} (to ${to.city})`); W.prog[k] = null; } }
    W.coordC = null;
    // job offers from bigger programs
    if (!R.fired) {
      const good = u.w >= Math.round(3 + u.prest * 1.3) + 2 || W.champs[u.conf] === u.id || W.natChamp === u.id;
      if (good) {
        const cands = W.schools.filter(t => t.id !== u.id && t.prest > u.prest && t.prest <= u.prest + 2);
        const first = cands.filter(t => open.includes(t.id)), rest = shuffle(cands.filter(t => !open.includes(t.id)));
        R.offers = first.concat(rest).slice(0, 3).map(t => t.id);
      }
    }
  } catch (e) { console.warn(e); }
};
function x33TakeJob(W, id) {
  const old = x30User(W), t = W.schools[id];
  x33Hc(W)[old.id] = x33NewHc(old.prest);
  W.user = id; W.coach.sec = 60; W.dc = {}; W.pipes = {}; W.leaving = null;
  W.prog.fac = { stad: clamp(Math.round(t.prest), 1, 5), wt: 1, prac: 1 }; W.prog.wallet = round2(W.prog.wallet * 0.5 + 2);
  W.review.took = id; W.review.offers = [];
  for (const p of t.roster) p.mor = 60;
  W.news.unshift(`${W.coach.fn} ${W.coach.ln} leaves ${old.city} to become the head coach of ${t.city} ${t.name}.`);
  x30Save(); x30Render(); toast(`Welcome to ${t.city}, Coach.`);
}
const _x33OffHtml = x30OffHtml;
x30OffHtml = function (W) {
  if (W.offStep === 'portal') return x33PortalHtml(W);
  let h = _x33OffHtml.apply(this, arguments);
  try {
    const R = W.review || {};
    if (W.offStep === 'review') {
      let add = '';
      if (R.gh) add += `<p class="y">Your ${esc(R.gh)} won the Golden Helmet! Recruits at his position are buzzing.</p>`;
      if (R.poached) add += `<p class="neg">Coordinator${R.poached.length > 1 ? 's' : ''} hired away: ${R.poached.map(esc).join(', ')}. Hire a new one in the PROGRAM tab.</p>`;
      if (R.offers && R.offers.length && !R.fired) add += `<div class="panel"><h3>JOB OFFERS</h3><p class="small">Bigger programs want you. Take a job now, or stay and keep building.</p><table class="tbl rows">${R.offers.map(id => { const t = W.schools[id]; return `<tr><td>${teamChip(t)} ${esc(t.city)} ${esc(t.name)}${(W.openJobs || []).includes(id) ? ' <small class="muted">(just fired its coach)</small>' : ''}</td><td>${x30Stars(t.prest)}</td><td>OVR ${x30Ovr(t)}</td><td><button class="btn xs" data-act="x33Job" data-id="${id}">TAKE THE JOB</button></td></tr>`; }).join('')}</table></div>`;
      if (R.took) add += `<p class="pos">You're the new head coach of ${esc(W.schools[R.took].city)}.</p>`;
      h = h.replace('<div class="center">', add + '<div class="center">');
    }
    if (W.offStep === 'leaving') h = h.replace('data-s="signing">NEXT: SIGNING DAY ▶', 'data-s="portal">NEXT: TRANSFER PORTAL ▶');
  } catch (e) { console.warn(e); }
  return h;
};
const _x33OffStep = x30OffStep;
x30OffStep = function (step) {
  const W = X30UI.W;
  try {
    if (step === 'portal') x33PortalInit(W);
    if (step === 'signing') { x33PortalClose(W); x33SigningShow(W); }
  } catch (e) { console.warn(e); }
  if (step === 'progress' && x33Perk(W, 'dev')) {
    _x33OffStep.apply(this, arguments);
    for (const o of W.progNotes || []) if (rnd() < 0.5) { const b = o.p.ovr; x30Grow(o.p, 1); o.d += o.p.ovr - b; }
    x30Save(); x30Render(); return;
  }
  _x33OffStep.apply(this, arguments);
  if (step === 'new') {
    W.portal = null; W.flips = null; W.coordC = null;
    if (W.buzzPos) { for (const r of W.recs) if (r.pos === W.buzzPos) r.rec.int += 6; W.buzzPos = null; }
    for (const p of x30User(W).roster) delete p.xfer;
    x30Save(); x30Render();
  }
};

// ---------------------------------------------------------------------
// College Mode screens
// ---------------------------------------------------------------------
function x33Mine(W) { return (id, t) => t && t.id === W.user; }
x30HomeHtml = function (W) {
  const g = x30UserGame(W), u = x30User(W);
  let main;
  if (W.phase === 'done' || W.phase === 'off') main = x30OffHtml(W);
  else if (g) main = x30GameCard(W, g);
  else main = `<div class="panel"><h3>${x30PhaseTxt(W)}</h3><p>${W.phase === 'post' || W.phase === 'final' ? 'Your season is over. Watch the rest of the postseason play out.' : 'You are not in this round.'}</p><div class="center"><button class="btn big" data-act="x30Play" data-m="sim">SIM ${W.phase === 'final' ? 'THE TITLE GAME' : 'THIS ROUND'} ▶</button></div></div>`;
  const goals = (W.goals || []).map(x => `<div class="goal"><span>${esc(x30GoalTxt(W, x))}</span><b class="${x30GoalMet(W, x) ? 'pos' : 'muted'}">${x30GoalMet(W, x) ? '✔' : '…'}</b></div>`).join('');
  const commits = W.recs.filter(r => r.rec.commit === W.user).length;
  return `<div class="homegrid"><div>${main}${x33GotwHtml(W)}
    <div class="panel"><h3>NEWS</h3>${W.news.slice(0, 10).map(n => `<div class="small x30news">${esc(n)}</div>`).join('')}</div></div>
    <div><div class="panel"><h3>ATHLETIC DIRECTOR'S GOALS</h3>${goals}<p class="small muted">Miss them and your job security drops. Below 15 at the end of a season, you're fired. Beat them and bigger programs call.</p></div>
    <div class="panel"><h3>RECRUITING</h3><p>${commits} commit${commits === 1 ? '' : 's'} · ${W.rp} points left this week</p><div class="center"><button class="btn xs" data-act="x30Tab" data-t="recruit">RECRUITING BOARD ▶</button></div></div>
    ${x33WatchHtml(W, x33Mine(W))}
    <div class="panel"><h3>TOP 10</h3>${x30Ranks(W).slice(0, 10).map((t, i) => `<div class="small ${t.id === W.user ? 'y' : ''}">${i + 1}. ${teamChip(t)} ${esc(t.city)} ${t.w}-${t.l}${x33Arrow(W, t, i)}</div>`).join('')}</div></div></div>`;
};
const _x33SchedHtml = x30SchedHtml;
x30SchedHtml = function (W) {
  let h = _x33SchedHtml.apply(this, arguments);
  if (X30UI.mode !== 'coach' || !x33SchedOpen(W)) return h;
  const u = W.user;
  const rows = [0, 1, 2, 3, 4].map(wk => { const g = W.sched[wk].find(x => x.h === u || x.a === u), opp = W.schools[g.h === u ? g.a : g.h];
    return `<tr><td>WK ${wk + 1}</td><td>${teamChip(opp)} ${esc(opp.city)}</td><td><select data-x33wk="${wk}"><option value="">KEEP</option>${x33SwapOpts(W, wk).map(t => `<option value="${t.id}">${t.abbr} ${esc(t.city)} ${x30Stars(t.prest)}</option>`).join('')}</select></td></tr>`; }).join('');
  return `<div class="panel"><h3>NON-CONFERENCE SCHEDULE</h3><p class="small muted">Before week 1 you can change your non-conference opponents: schedule easy wins, or a big name to impress recruits.</p><table class="tbl">${rows}</table></div>` + h;
};
const _x33ProgHtml = x30ProgramHtml;
x30ProgramHtml = function (W) {
  const h = _x33ProgHtml.apply(this, arguments), P = W.prog, C = W.coach, cand = x33CoordCands(W);
  const coord = k => { const c = P[k]; return `<div class="goal"><span><b>${k === 'oc' ? 'OFFENSIVE' : 'DEFENSIVE'} COORDINATOR</b><br>${c ? `${esc(c.n)} · ${'★'.repeat(c.r)}${'☆'.repeat(5 - c.r)} · ${esc(c.tr)}` : '<small class="muted">A grad assistant is calling plays</small>'}</span></div>
    ${cand[k].map((x, i) => `<div class="goal small"><span>${esc(x.n)} · ${'★'.repeat(x.r)}${'☆'.repeat(5 - x.r)} · ${esc(x.tr)}</span><button class="btn xs" data-act="x33Hire" data-k="${k}" data-i="${i}">HIRE ${money(x33CoordCost(x.r))}</button></div>`).join('')}`; };
  const pts = x33PerkPts(W);
  return h + `<div class="homegrid"><div class="panel"><h3>STAFF</h3>${coord('oc')}${coord('dc')}<p class="small muted">Better coordinators give your team an edge in every game, played or simmed. Great ones get hired away after big seasons.</p></div>
    <div class="panel"><h3>COACH SKILLS · ${pts} POINT${pts === 1 ? '' : 'S'}</h3><p class="small muted">You get a point now and one for every coach level.</p>
    ${X33_PERKS.map(([k, n, d]) => { const has = x33Perk(W, k); return `<div class="goal"><span><b class="${has ? 'y' : ''}">${n}</b><br><small class="muted">${d}</small></span>${has ? '<b class="pos">✔</b>' : `<button class="btn xs" data-act="x33Perk" data-k="${k}" ${pts ? '' : 'disabled'}>LEARN</button>`}</div>`; }).join('')}</div></div>`;
};
function x33HistoryHtml(W) {
  const H = W.phist || [], C = W.coach;
  const ban = H.filter(x => x.nat).map(x => `<div class="x33ban gold">${x.year}<br>NATIONAL<br>CHAMPS</div>`).concat(H.filter(x => x.conf && !x.nat).map(x => `<div class="x33ban">${x.year}<br>CONF<br>CHAMPS</div>`)).join('');
  const riv = (W.rivh || []).map(x => `<div class="small">${x.year}: ${teamChip(W.schools[x.win])} ${esc(W.schools[x.win].city)} won ${x.sc} · ${x30Trophy(x.a)}</div>`).join('');
  const gh = (W.ghHist || []).slice(0, 8).map(x => `<div class="small">${x.year}: ${x.pos} ${esc(x.n)} · ${esc(W.schools[x.t].city)}</div>`).join('');
  return `<div class="homegrid"><div><div class="panel"><h3>COACH ${esc(C.fn)} ${esc(C.ln)}</h3><p>CAREER RECORD <b>${C.w}-${C.l}</b> · NATIONAL TITLES <b>${C.titles}</b> · LEVEL ${C.lvl}</p>${ban ? `<div class="x33bans">${ban}</div>` : ''}</div>
    <div class="panel"><h3>SEASON BY SEASON</h3><table class="tbl"><tr><th>YEAR</th><th>SCHOOL</th><th>RECORD</th><th>RANK</th><th>POSTSEASON</th></tr>${H.map(x => `<tr><td>${x.year}</td><td>${teamChip(W.schools[x.s])}</td><td>${x.w}-${x.l}</td><td>${x.rank ? '#' + x.rank : '-'}</td><td class="small">${x.nat ? '<b class="y">NATIONAL CHAMPIONS</b> ' : ''}${x.conf ? 'CONF CHAMPS · ' : ''}${x.bowl ? `${x.bowl.won ? 'W' : 'L'} ${x.bowl.sc} ${esc(x.bowl.n)}` : ''}${x.gh ? ` · GOLDEN HELMET: ${esc(x.gh)}` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Your first season is under way.</td></tr>'}</table></div></div>
    <div><div class="panel"><h3>RIVALRY: ${x30Trophy(W.user)}</h3>${riv || '<p class="muted small">No rivalry games yet.</p>'}</div>
    <div class="panel"><h3>GOLDEN HELMET WINNERS</h3>${gh || '<p class="muted small">None yet.</p>'}</div>
    <div class="panel"><h3>PAST NATIONAL CHAMPIONS</h3>${W.hist.slice(0, 10).map(x => `<div class="small">${x.year}: ${esc(W.schools[x.champ].city)}</div>`).join('') || '<p class="muted small">None yet.</p>'}</div>
    ${(W.realign || []).length ? `<div class="panel"><h3>REALIGNMENT</h3>${W.realign.map(r => `<div class="small">${r.year}: ${r.up.map(id => W.schools[id].abbr).join(', ')} to ${X30_CONFS[r.to]} · ${r.down.map(id => W.schools[id].abbr).join(', ')} to ${X30_CONFS[r.from]}</div>`).join('')}</div>` : ''}</div></div>`;
}
x30Render = function () {
  if (X30UI.mode === 'career' && window.x31Render) return x31Render();
  const W = X30UI.W; if (!W) return showTitle();
  const u = x30User(W), C = W.coach;
  $('#x30Top').innerHTML = `<div class="x30team">${teamChip(u, true)}<div><div class="x30tn">${esc(u.city)} ${esc(u.name)}</div>
    <div class="x30sub"><span class="x30badge">COLLEGE MODE</span> ${u.w}-${u.l} · ${W.year} · ${x30PhaseTxt(W)} · ${x30Stars(u.prest)}</div></div></div>
    <div class="x30coach"><b>COACH ${esc(C.fn)} ${esc(C.ln)}</b><br><small>LV ${C.lvl} · JOB SECURITY <span class="${C.sec >= 50 ? 'pos' : C.sec >= 25 ? '' : 'neg'}">${C.sec}</span></small></div>
    <div class="x30btns"><button class="btn sm" data-act="help">?</button><button class="btn sm" data-act="x30Quit">SAVE & EXIT</button></div>`;
  const tabs = [['home', 'HOME'], ['roster', 'ROSTER'], ['depth', 'DEPTH CHART'], ['recruit', 'RECRUITING'], ['sched', 'SCHEDULE'], ['stand', 'STANDINGS'], ['leaders', 'LEADERS'], ['program', 'PROGRAM'], ['history', 'HISTORY']];
  $('#x30Nav').innerHTML = tabs.map(([k, n]) => `<button class="tab ${X30UI.tab === k ? 'on' : ''}" data-act="x30Tab" data-t="${k}">${n}</button>`).join('');
  const f = { home: x30HomeHtml, roster: x33RosterHtml, depth: x33DepthHtml, recruit: x30RecruitHtml, sched: x30SchedHtml, stand: x30StandHtml, leaders: w => x33LeadersHtml(w, x33Mine(w)), program: x30ProgramHtml, history: x33HistoryHtml }[X30UI.tab] || x30HomeHtml;
  $('#x30Body').innerHTML = f(W);
};

// ---------------------------------------------------------------------
// clicks
// ---------------------------------------------------------------------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x33"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.init(); SFX.click(); } catch (e) { }
  const d = b.dataset, W = X30UI.W; if (!W) return;
  try {
    if (d.act === 'x33LF') { X30UI.lf = d.v; return X30UI.mode === 'career' ? x31Render() : x30Render(); }
    if (d.act === 'x33Dc') { x33DcMove(W, d.pos, +d.id, +d.v); x30Save(); return x30Render(); }
    if (d.act === 'x33DcReset') { delete W.dc[d.pos]; x30Save(); return x30Render(); }
    if (d.act === 'x33Xfer') { x33PortalOffer(W, +d.id); x30Save(); return x30Render(); }
    if (d.act === 'x33Job') return askYes(`Leave ${x30User(W).city} for ${W.schools[+d.id].city}? Your recruits who already committed stay with your old school.`, () => { closeModal(); x33TakeJob(W, +d.id); });
    if (d.act === 'x33Hire') {
      const c = x33CoordCands(W)[d.k][+d.i], cost = x33CoordCost(c.r);
      if (W.prog.wallet < cost) return toast('Not enough booster money.', true);
      W.prog.wallet = round2(W.prog.wallet - cost); W.prog[d.k] = c; W.coordC[d.k].splice(+d.i, 1);
      W.news.unshift(`${c.n} is your new ${d.k === 'oc' ? 'offensive' : 'defensive'} coordinator.`); x30Save(); x30Render(); return toast(`Hired ${c.n}.`);
    }
    if (d.act === 'x33Perk') { if (!x33PerkPts(W)) return; (W.coach.perks || (W.coach.perks = {}))[d.k] = 1; x30Save(); x30Render(); return toast('New coach skill learned.'); }
  } catch (e) { console.warn(e); toast('Something went wrong.', true); }
}, true);
document.addEventListener('change', (ev) => {
  const s = ev.target.closest('[data-x33wk]'); if (!s || !s.value) return;
  const W = X30UI.W; if (!W || !x33SchedOpen(W)) return;
  x33Swap(W, +s.dataset.x33wk, +s.value); x33PickGotw(W); x30Save(); x30Render(); toast('Schedule changed.');
});

(function () {
  const st = document.createElement('style');
  st.textContent = `.x33grid4{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
  .x33dc{display:grid;grid-template-columns:1fr 30px 50px auto;gap:6px;align-items:center;font-size:9px;padding:3px 0;border-bottom:1px solid #2a2350}.x33dc.st{background:rgba(88,216,84,.08)}
  .x33need{background:#5a1f2a;color:#fff}
  .x33bans{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.x33ban{width:64px;padding:8px 2px 14px;background:#3a2a6a;color:#fff;font-size:7px;text-align:center;line-height:1.6;clip-path:polygon(0 0,100% 0,100% 100%,50% 86%,0 100%)}.x33ban.gold{background:#b8860b;color:#120e1e}
  #x30 select[data-x33wk]{background:var(--panel);color:var(--txt);border:2px solid var(--line);font-family:inherit;font-size:9px}`;
  document.head.appendChild(st);
})();
