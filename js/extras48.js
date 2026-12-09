// =====================================================================
// extras48: a living world beyond your own team (phase 6)
// - SCORES: every game of every week with ranks, UPSET tags and a box score (both modes)
// - AROUND THE NATION at halftime of your live games
// - NEWS: previews, big results, players of the week, poll movers, the hot seat (both modes)
// - recruits on the sideline: names on the game card and a reaction after the game
// - a season archive for every school, and an all-time page for every program
// =====================================================================
'use strict';

function x48Key(W) { return `${W.phase}:${W.phase === 'regular' ? W.week : 0}`; }
function x48KeyGames(W, key) {
  const [ph, wk] = key.split(':'), P = W.post || {};
  if (ph === 'regular') return (W.sched || [])[+wk - 1] || [];
  if (ph === 'ccg') return P.ccg || [];
  if (ph === 'qf') return P.qf || [];
  if (ph === 'post') return (P.bowls || []).concat(P.rest || []);
  if (ph === 'final') return P.final ? [P.final] : [];
  return [];
}
function x48KeyTxt(key) {
  const [ph, wk] = key.split(':');
  return ph === 'regular' ? `WEEK ${wk}` : { ccg: 'CONF TITLES', qf: 'QUARTERFINALS', post: 'BOWLS', final: 'TITLE GAME' }[ph] || ph.toUpperCase();
}
function x48Rk(W, key) { const R = W.x48rks && W.x48rks[key]; return R || x33RankMap(W); }
function x48Won(g, id) { return g.r && ((g.h === id) === (g.r.hs > g.r.as)); }

// ---------------------------------------------------------------------
// per-game box scores: the top performers of each team
// ---------------------------------------------------------------------
function x48Score(pos, l) {
  const v = k => l[k] || 0;
  if (pos === 'QB') return v('pyds') / 25 + v('ptd') * 4 - v('int') * 3 + v('rush') / 10 + v('rutd') * 6;
  if (pos === 'RB') return v('rush') / 10 + v('rutd') * 6 + v('ryds') / 10 + v('rtd') * 6;
  if (pos === 'WR' || pos === 'TE') return v('ryds') / 10 + v('rtd') * 6;
  if (pos === 'K') return v('fgm') * 3 + v('xp');
  return v('tkl') * 0.8 + v('sack') * 5 + v('dint') * 7 + v('pd') * 2;
}
const _x48Add = x33AddGameStats;
x33AddGameStats = function (W, t, edge) {
  const cap = window._x48bx, ps = x33Ps(W), snap = {};
  if (cap) for (const pos in X33_LINE) for (const p of depth(t, pos).slice(0, X33_LINE[pos])) { const o = ps[p.id]; snap[p.id] = o ? Object.assign({}, o.l) : {}; }
  const r = _x48Add.apply(this, arguments);
  if (cap) {
    try {
      const best = {};
      for (const id in snap) {
        const o = ps[id]; if (!o) continue;
        const d = {}; for (const k in o.l) { const x = o.l[k] - (snap[id][k] || 0); if (x) d[k] = x; }
        const grp = ['QB', 'RB', 'K'].includes(o.pos) ? o.pos : o.pos === 'WR' || o.pos === 'TE' ? 'WR' : 'D';
        const s = x48Score(o.pos, d);
        if (grp === 'K' && !d.fgm && !d.fga && !d.xp) continue;
        if (!best[grp] || s > best[grp][3]) best[grp] = [o.pos, o.n, x30LineTxt(d), Math.round(s * 10) / 10, t.id];
      }
      cap[t.id] = ['QB', 'RB', 'WR', 'D', 'K'].map(k => best[k]).filter(Boolean);
    } catch (e) { console.warn(e); }
  }
  return r;
};
const _x48Record = x30Record;
x30Record = function (W, g, hs, as) {
  const mine = Array.isArray(W.schools);
  if (mine) window._x48bx = {};
  try { return _x48Record.apply(this, arguments); }
  finally { if (mine && window._x48bx) { const B = window._x48bx; if (B[g.h] || B[g.a]) g.bx = { h: B[g.h] || [], a: B[g.a] || [] }; window._x48bx = null; } }
};
// halftime scores are decided at the half: the full result is kept and used when the game is simmed
const _x48Sim = x30Sim;
x30Sim = function (W, g) {
  if (g.x48pre) { const p = g.x48pre; delete g.x48pre; x30Record(W, g, p.hs, p.as); return p; }
  return _x48Sim.apply(this, arguments);
};

// ---------------------------------------------------------------------
// weekly bookkeeping: ranks at kickoff, weeks ranked, last week's slate, the archive
// ---------------------------------------------------------------------
function x48Post(W, id) {
  const P = W.post || {}; let po = '';
  const lost = list => (list || []).some(g => g && g.r && (g.h === id || g.a === id) && !x48Won(g, id));
  const played = list => (list || []).some(g => g && (g.h === id || g.a === id));
  if (W.natChamp === id) po = 'NC';
  else if (P.final && played([P.final])) po = 'F';
  else if (played((P.bowls || []).filter(g => g.semi))) po = 'SF';
  else if (played(P.qf)) po = 'QF';
  else if (played((P.bowls || []).concat(P.rest || []))) po = lost((P.bowls || []).concat(P.rest || [])) ? 'BL' : 'BW';
  return po;
}
function x48Archive(W) {
  const R = x33RankMap(W), cf = {};
  for (let c = 0; c < X30_CONFS.length; c++) { try { x30ConfTable(W, c).forEach((t, i) => cf[t.id] = i + 1); } catch (e) { } }
  const champs = Object.values(W.champs || {});
  const t = W.schools.map(s => [s.w, s.l, R[s.id] || 0, cf[s.id] || 0, x48Post(W, s.id), champs.includes(s.id) ? 1 : 0]);
  const gh = (W.ghHist || [])[0];
  const A = W.x48arc || (W.x48arc = []);
  if (A.some(x => x.y === W.year)) return;
  A.unshift({ y: W.year, nc: W.natChamp, u: W.user, gh: gh && gh.year === W.year ? `${gh.pos} ${gh.n}` : '', t });
}
const _x48Advance = x30Advance;
x30Advance = function (W, userRes) {
  const key = x48Key(W), wasReg = W.phase === 'regular', wasFinal = W.phase === 'final';
  try {
    if (W.x48yr !== W.year) { W.x48yr = W.year; W.x48rks = {}; }
    (W.x48rks || (W.x48rks = {}))[key] = x33RankMap(W);
  } catch (e) { }
  const r = _x48Advance.apply(this, arguments);
  try {
    if (x48KeyGames(W, key).some(g => g.r)) W.x48last = key;
    if (wasReg) {
      const wk = W.x48wk || (W.x48wk = {});
      x30Ranks(W).slice(0, 25).forEach((t, i) => { const a = wk[t.id] || (wk[t.id] = [0, 0]); a[0]++; if (!i) a[1]++; });
    }
    if (wasFinal && W.phase === 'done') x48Archive(W);
  } catch (e) { console.warn(e); }
  return r;
};
// pros produced: early declarations and graduating seniors good enough for the draft
const _x48Leaving = x30Leaving;
x30Leaving = function (W) {
  const out = _x48Leaving.apply(this, arguments);
  try {
    if (Array.isArray(out) && W.x48proY !== W.year) {
      W.x48proY = W.year; const P = W.x48pro || (W.x48pro = {});
      for (const x of out) if (x.why === 'DECLARED' || x.p.ovr >= 72) P[x.t.id] = (P[x.t.id] || 0) + 1;
    }
  } catch (e) { }
  return out;
};

// ---------------------------------------------------------------------
// SCORES
// ---------------------------------------------------------------------
function x48Keys(W) {
  const k = [];
  if (!W.sched) return k;
  const lastWk = W.phase === 'regular' ? W.week : 12;
  for (let i = 1; i <= lastWk; i++) k.push(`regular:${i}`);
  const P = W.post || {};
  if (P.ccg) k.push('ccg:0'); if (P.qf) k.push('qf:0'); if (P.bowls) k.push('post:0'); if (P.final) k.push('final:0');
  return k;
}
function x48BoxHtml(W, g) {
  const B = g.bx; if (!B) return '<div class="small muted">No box score for this game.</div>';
  const side = (id, L) => `<div><b>${esc(W.schools[id].city.toUpperCase())}</b>${(L || []).map(x => `<div class="small">${x[0]} ${esc(x[1])}: ${esc(x[2] || '-')}</div>`).join('')}</div>`;
  return `<div class="x48box">${side(g.a, B.a)}${side(g.h, B.h)}</div>`;
}
function x48ScoresHtml(W) {
  const keys = x48Keys(W); if (!keys.length) return '<div class="panel"><p class="muted">No games yet.</p></div>';
  let key = X30UI.x48k; if (!keys.includes(key)) key = keys[keys.length - 1];
  if (!x48KeyGames(W, key).some(g => g.r) && keys.length > 1 && !X30UI.x48k) key = keys[keys.length - 2] || key;
  const R = x48Rk(W, key), G = x48KeyGames(W, key).slice();
  const rk = id => R[id] ? `<b class="y">#${R[id]}</b> ` : '';
  G.sort((a, b) => Math.min(R[a.h] || 99, R[a.a] || 99) - Math.min(R[b.h] || 99, R[b.a] || 99));
  const rows = G.map((g, i) => {
    const H = W.schools[g.h], A = W.schools[g.a], mine = g.h === W.user || g.a === W.user;
    let res = '<small class="muted">UPCOMING</small>', up = '';
    if (g.r) {
      res = `<b>${g.r.as}-${g.r.hs}</b> <small class="muted">FINAL</small>`;
      const win = g.r.hs > g.r.as ? g.h : g.a, lose = win === g.h ? g.a : g.h;
      if (R[lose] && (!R[win] || R[win] > R[lose])) up = ' <b class="neg">UPSET</b>';
    }
    const open = X30UI.x48o === `${key}:${i}`;
    return `<div class="x48row ${mine ? 'y' : ''}" data-act="x48Box" data-k="${key}" data-i="${i}"><span>${rk(g.a)}${teamChip(A)} ${esc(A.city)} <small class="muted">@</small> ${rk(g.h)}${teamChip(H)} ${esc(H.city)}${g.name ? ` <small class="muted">${esc(g.name)}</small>` : ''}</span><span>${res}${up}</span></div>${open && g.r ? x48BoxHtml(W, g) : ''}`;
  }).join('');
  const chips = keys.map(k => `<button class="pchip ${k === key ? 'on' : ''}" data-act="x48K" data-k="${k}">${x48KeyTxt(k)}</button>`).join('');
  return `<div class="panel"><h3>NATIONAL SCOREBOARD · ${W.year}</h3><div class="filters">${chips}</div>
    <p class="small muted">Ranks are as of kickoff. Click a final for its box score.</p>${rows || '<p class="muted">No games.</p>'}</div>`;
}

// ---------------------------------------------------------------------
// NEWS
// ---------------------------------------------------------------------
function x48Pow(W) {
  const G = W.x48last ? x48KeyGames(W, W.x48last) : [], all = [];
  for (const g of G) if (g.bx) for (const L of [g.bx.h, g.bx.a]) for (const x of L || []) all.push(x);
  const top = f => all.filter(f).sort((a, b) => b[3] - a[3])[0];
  return [['OFFENSE', top(x => ['QB', 'RB', 'WR', 'TE'].includes(x[0]))], ['DEFENSE', top(x => !['QB', 'RB', 'WR', 'TE', 'K'].includes(x[0]))], ['SPECIAL TEAMS', top(x => x[0] === 'K')]];
}
function x48Movers(W) {
  const P = W.prevRanks; if (!P) return null;
  const now = x30Ranks(W).slice(0, 25), out = { up: null, down: null, newIn: [], gone: [] };
  now.forEach((t, i) => {
    const p = P[t.id];
    if (!p) out.newIn.push(t); else { const d = p - (i + 1); if (!out.up || d > out.up[1]) out.up = [t, d]; if (!out.down || d < out.down[1]) out.down = [t, d]; }
  });
  const ids = new Set(now.map(t => t.id));
  for (const id in P) if (!ids.has(+id)) out.gone.push(W.schools[+id]);
  return out;
}
function x48NewsHtml(W, C) {
  const R = x33RankMap(W), nm = t => `${R[t.id] ? '#' + R[t.id] + ' ' : ''}${esc(t.city)}`;
  // previews
  const up = x30Games(W).filter(g => !g.r).sort((a, b) => ((R[a.h] || 40) + (R[a.a] || 40)) - ((R[b.h] || 40) + (R[b.a] || 40))).slice(0, 3);
  const prev = up.map(g => { const H = W.schools[g.h], A = W.schools[g.a], fav = x30Ovr(H) + 2 >= x30Ovr(A) ? H : A;
    return `<div class="small">▶ ${teamChip(A)} ${nm(A)} (${A.w}-${A.l}) @ ${teamChip(H)} ${nm(H)} (${H.w}-${H.l})<br><small class="muted">${g.name ? esc(g.name) + '. ' : ''}The edge: ${esc(fav.city)}, OVR ${x30Ovr(fav)}.</small></div>`; }).join('');
  // results
  const last = W.x48last ? x48KeyGames(W, W.x48last).filter(g => g.r) : [], LR = W.x48last ? x48Rk(W, W.x48last) : {};
  const big = last.filter(g => LR[g.h] || LR[g.a] || g.h === W.user || g.a === W.user).sort((a, b) => Math.min(LR[a.h] || 99, LR[a.a] || 99) - Math.min(LR[b.h] || 99, LR[b.a] || 99)).slice(0, 8);
  const res = big.map(g => { const win = g.r.hs > g.r.as ? g.h : g.a, lose = win === g.h ? g.a : g.h, W1 = W.schools[win], L1 = W.schools[lose], u = LR[lose] && (!LR[win] || LR[win] > LR[lose]);
    return `<div class="small">${u ? '<b class="neg">UPSET</b> ' : ''}${LR[win] ? '#' + LR[win] + ' ' : ''}${esc(W1.city)} ${Math.max(g.r.hs, g.r.as)}, ${LR[lose] ? '#' + LR[lose] + ' ' : ''}${esc(L1.city)} ${Math.min(g.r.hs, g.r.as)}</div>`; }).join('');
  // players of the week
  const pow = x48Pow(W).map(([k, x]) => x ? `<div class="small"><b>${k}:</b> ${x[0]} ${esc(x[1])}, ${teamChip(W.schools[x[4]])} ${esc(W.schools[x[4]].city)}<br><small class="muted">${esc(x[2])}</small></div>` : '').join('');
  // poll movers
  const M = x48Movers(W);
  const mov = M ? `${M.up && M.up[1] > 0 ? `<div class="small">BIGGEST RISER: ${teamChip(M.up[0])} ${esc(M.up[0].city)} <b class="pos">▲${M.up[1]}</b></div>` : ''}${M.down && M.down[1] < 0 ? `<div class="small">BIGGEST FALL: ${teamChip(M.down[0])} ${esc(M.down[0].city)} <b class="neg">▼${-M.down[1]}</b></div>` : ''}
    ${M.newIn.length ? `<div class="small">NEW: ${M.newIn.map(t => esc(t.abbr)).join(', ')}</div>` : ''}${M.gone.length ? `<div class="small muted">DROPPED OUT: ${M.gone.map(t => esc(t.abbr)).join(', ')}</div>` : ''}` : '';
  // hot seat
  const hot = W.phase === 'regular' && W.week > 3 ? W.schools.filter(t => t.id !== W.user && t.prest >= 3 && t.l - t.w >= 2).sort((a, b) => b.prest * (b.l - b.w) - a.prest * (a.l - a.w)).slice(0, 4) : [];
  const hs = hot.map(t => `<div class="small">${teamChip(t)} ${esc(t.city)} (${t.w}-${t.l}): ${t.l - t.w >= 4 ? 'the boosters want a change' : 'pressure is building'}</div>`).join('');
  const mine = C ? `<div class="panel"><h3>YOUR HEADLINES</h3>${(C.paper || []).slice(0, 4).map(x => `<div class="small">${esc(String(x.wk))}: ${esc(x.h)}</div>`).join('') || '<p class="muted small">Nothing yet.</p>'}</div>` : '';
  const tag = W.x48last ? x48KeyTxt(W.x48last) : 'LAST WEEK';
  return `<div class="homegrid"><div>${mine}
    <div class="panel"><h3>COMING UP</h3>${prev || '<p class="muted small">No games left this round.</p>'}</div>
    <div class="panel"><h3>${tag}: BIG RESULTS</h3>${res || '<p class="muted small">Results show up after the first week.</p>'}</div>
    <div class="panel"><h3>PLAYERS OF THE WEEK</h3>${pow || '<p class="muted small">Named after the first week.</p>'}</div></div>
    <div><div class="panel"><h3>POLL MOVERS</h3>${mov || '<p class="muted small">The poll moves after week 1.</p>'}</div>
    <div class="panel"><h3>HOT SEAT WATCH</h3>${hs || '<p class="muted small">No coach is in trouble yet.</p>'}</div>
    ${C ? x48ArchiveHtml(W).join('') : ''}</div></div>`;
}

// ---------------------------------------------------------------------
// season archive and program pages
// ---------------------------------------------------------------------
const X48_PO = { NC: 'NATIONAL CHAMPION', F: 'TITLE GAME', SF: 'PLAYOFF SEMIFINAL', QF: 'PLAYOFF QUARTERFINAL', BW: 'BOWL WIN', BL: 'BOWL LOSS' };
function x48Program(W, id) {
  const A = W.x48arc || [], s = W.schools[id], o = { w: 0, l: 0, nc: 0, cc: 0, po: 0, bw: 0, bl: 0, best: null, yrs: A.length };
  for (const y of A) {
    const r = y.t[id]; if (!r) continue;
    o.w += r[0]; o.l += r[1];
    if (r[4] === 'NC') o.nc++; if (r[5]) o.cc++;
    if (['NC', 'F', 'SF', 'QF'].includes(r[4])) o.po++;
    if (r[4] === 'BW') o.bw++; if (r[4] === 'BL') o.bl++;
    if (!o.best || r[0] > o.best[1][0]) o.best = [y.y, r];
  }
  const wk = (W.x48wk || {})[id] || [0, 0];
  o.wr = wk[0]; o.no1 = wk[1]; o.pro = (W.x48pro || {})[id] || 0;
  o.cur = W.phase !== 'done' && W.phase !== 'off' || !A.some(y => y.y === W.year) ? `${s.w}-${s.l}` : '';
  return o;
}
function x48ProgHtml(W, id) {
  const s = W.schools[id]; if (!s) return '';
  const o = x48Program(W, id), A = W.x48arc || [];
  const since = A.length ? A[A.length - 1].y : W.year;
  const yrs = A.filter(y => y.t[id]).slice(0, 8).map(y => { const r = y.t[id]; return `<div class="small">${y.y}: ${r[0]}-${r[1]}${r[2] ? ` · #${r[2]}` : ''}${r[3] ? ` · ${r[3]}${r[3] === 1 ? 'ST' : r[3] === 2 ? 'ND' : r[3] === 3 ? 'RD' : 'TH'} IN CONF` : ''}${r[5] ? ' · <b class="y">CONF CHAMPS</b>' : ''}${r[4] ? ` · ${X48_PO[r[4]]}` : ''}</div>`; }).join('');
  const ban = `${o.nc ? `<div class="x33ban gold">${o.nc}X<br>NATIONAL<br>CHAMPS</div>` : ''}${o.cc ? `<div class="x33ban">${o.cc}X<br>CONF<br>CHAMPS</div>` : ''}`;
  return `<div class="x48prog"><p>${teamChip(s, true)} <b>${esc(s.city)} ${esc(s.name)}</b> · ${x30Stars(s.prest)} · ${X30_CONFS[s.conf]}</p>${ban ? `<div class="x33bans">${ban}</div>` : ''}
    <table class="tbl"><tr><td>RECORD SINCE ${since}</td><td><b>${o.w}-${o.l}</b>${o.cur ? ` <small class="muted">(+ ${o.cur} this season)</small>` : ''}</td></tr>
    <tr><td>NATIONAL TITLES</td><td>${o.nc}</td></tr><tr><td>CONFERENCE TITLES</td><td>${o.cc}</td></tr><tr><td>PLAYOFF TRIPS</td><td>${o.po}</td></tr>
    <tr><td>BOWL RECORD</td><td>${o.bw}-${o.bl}</td></tr><tr><td>WEEKS RANKED / AT #1</td><td>${o.wr} / ${o.no1}</td></tr><tr><td>PROS PRODUCED</td><td>${o.pro}</td></tr>
    ${o.best ? `<tr><td>BEST SEASON</td><td>${o.best[0]}: ${o.best[1][0]}-${o.best[1][1]}</td></tr>` : ''}</table>${yrs ? `<h3>RECENT SEASONS</h3>${yrs}` : ''}</div>`;
}
function x48ArchiveHtml(W) {
  const A = W.x48arc || [];
  const y = A.find(x => x.y === X30UI.x48y) || A[0];
  let arc = '<p class="muted small">Each finished season is saved here: every school\'s record, final rank and bowl.</p>';
  if (y) {
    const top = y.t.map((r, id) => [id, r]).filter(x => x[1][2]).sort((a, b) => a[1][2] - b[1][2]).slice(0, 10);
    const cc = y.t.map((r, id) => [id, r]).filter(x => x[1][5]);
    if (!y.gh) { const g = (W.ghHist || []).find(x => x.year === y.y); if (g) y.gh = `${g.pos} ${g.n}`; }
    arc = `<div class="filters">${A.slice(0, 12).map(x => `<button class="pchip ${x === y ? 'on' : ''}" data-act="x48Y" data-y="${x.y}">${x.y}</button>`).join('')}</div>
      <p><b class="y">${y.y} NATIONAL CHAMPION:</b> ${y.nc != null && W.schools[y.nc] ? `${teamChip(W.schools[y.nc])} ${esc(W.schools[y.nc].city)}` : '-'}${y.gh ? `<br><small>GOLDEN HELMET: ${esc(y.gh)}</small>` : ''}</p>
      <p class="small">CONFERENCE CHAMPIONS: ${cc.map(x => esc(W.schools[x[0]].abbr)).join(', ') || '-'}</p>
      ${top.map(([id, r]) => `<div class="small">${r[2]}. ${teamChip(W.schools[id])} ${esc(W.schools[id].city)} ${r[0]}-${r[1]}${r[4] ? ` · ${X48_PO[r[4]]}` : ''}</div>`).join('')}`;
  }
  const pid = X30UI.x48p != null ? X30UI.x48p : W.user;
  const opts = W.schools.slice().sort((a, b) => a.city.localeCompare(b.city)).map(s => `<option value="${s.id}" ${s.id === pid ? 'selected' : ''}>${esc(s.city)} ${esc(s.name)}</option>`).join('');
  return [`<div class="panel"><h3>SEASON ARCHIVE</h3>${arc}</div>`, `<div class="panel"><h3>PROGRAM PAGE</h3><select data-x48p="1">${opts}</select>${x48ProgHtml(W, pid)}</div>`];
}

// ---------------------------------------------------------------------
// recruits on the sideline
// ---------------------------------------------------------------------
const X48_REACT = {
  big: ['loved the student section', 'was on his feet the whole fourth quarter', 'texted his mom a video of the band', 'asked for a picture with the mascot'],
  win: ['liked what he saw', 'said the atmosphere was loud', 'stayed for the alma mater'],
  loss: ['left at halftime', 'liked the band more than the defense', 'looked at his phone a lot'],
};
const _x48GameDay = x33GameDay;
x33GameDay = function (W, g, won) {
  const vis = (W.recs || []).filter(r => r.rec.gd === W.week && r.rec.commit == null).map(r => [r, r.rec.int]);
  const out = _x48GameDay.apply(this, arguments);
  try {
    const marg = g.r ? Math.abs(g.r.hs - g.r.as) : 0;
    for (const [r, i0] of vis) {
      const d = Math.round(r.rec.int - i0), why = pick(won ? (marg >= 14 ? X48_REACT.big : X48_REACT.win) : X48_REACT.loss);
      W.news.unshift(`SIDELINE: ${r.pos} ${r.fn} ${r.ln} ${why} (${d >= 0 ? '+' : ''}${d} interest).`);
      const L = r.rec.why || (r.rec.why = []); L.unshift(`${d >= 0 ? '+' : ''}${d} game-day visit: ${why}`); r.rec.why = L.slice(0, 6);
    }
  } catch (e) { console.warn(e); }
  return out;
};
const _x48Card = x30GameCard;
x30GameCard = function (W, g) {
  let h = _x48Card.apply(this, arguments);
  try {
    if (h && X30UI.mode === 'coach' && W.recs) {
      const v = W.recs.filter(r => r.rec.gd === W.week && r.rec.commit == null);
      if (v.length) h = h.replace('<div class="x30stakes">', `<div class="small x48side"><b>ON THE SIDELINE:</b> ${v.map(r => `${x30Stars(r.rec.stars)} ${r.pos} ${esc(r.ln)}`).join(', ')}</div><div class="x30stakes">`);
    }
  } catch (e) { }
  return h;
};

// ---------------------------------------------------------------------
// AROUND THE NATION at halftime
// ---------------------------------------------------------------------
function x48HalfHtml(W) {
  const R = x33RankMap(W), G = x30Games(W).filter(g => !g.r && g.h !== W.user && g.a !== W.user);
  G.sort((a, b) => Math.min(R[a.h] || 99, R[a.a] || 99) - Math.min(R[b.h] || 99, R[b.a] || 99));
  const rows = G.slice(0, 6).map(g => {
    if (!g.x48pre) { const r = simGame(W.schools[g.h], W.schools[g.a], true, true); g.x48pre = { hs: r.hs, as: r.as }; }
    if (!g.x48half) { const f = () => 0.35 + rnd() * 0.25; g.x48half = [Math.round(g.x48pre.as * f()), Math.round(g.x48pre.hs * f())]; }
    const A = W.schools[g.a], H = W.schools[g.h];
    return `<div class="small">${R[g.a] ? '#' + R[g.a] + ' ' : ''}${esc(A.abbr)} ${g.x48half[0]} @ ${R[g.h] ? '#' + R[g.h] + ' ' : ''}${esc(H.abbr)} ${g.x48half[1]} <small class="muted">HALF</small></div>`;
  }).join('');
  return rows ? `<div class="x48half"><b class="y">AROUND THE NATION</b>${rows}</div>` : '';
}
const _x48HalfPanel = xHalftimePanel;
xHalftimePanel = function () {
  const r = _x48HalfPanel.apply(this, arguments);
  try {
    const W = X30UI.W, ch = $('#pc .choice');
    if (ch && M && M.opts && M.opts.x30 && W && W.schools && !ch.querySelector('.x48half')) { const h = x48HalfHtml(W); if (h) ch.insertAdjacentHTML('beforeend', h); }
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// tabs: SCORES and NEWS in both modes, the archive in College HISTORY
// ---------------------------------------------------------------------
const X48_TABS = [['scores', 'SCORES'], ['news', 'NEWS']];
function x48Nav(after) {
  if (X30UI.tab === 'scores' && X30UI._x48t !== 'scores') { X30UI.x48k = null; X30UI.x48o = null; }
  X30UI._x48t = X30UI.tab;
  const nav = $('#x30Nav'); if (!nav) return;
  const ref = nav.querySelector(`[data-t="${after}"]`);
  const html = X48_TABS.map(([k, n]) => `<button class="tab ${X30UI.tab === k ? 'on' : ''}" data-act="x30Tab" data-t="${k}">${n}</button>`).join('');
  if (ref) ref.insertAdjacentHTML('afterend', html); else nav.insertAdjacentHTML('beforeend', html);
  if (X48_TABS.some(x => x[0] === X30UI.tab)) nav.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === X30UI.tab));
}
const _x48Render = x30Render;
x30Render = function () {
  const r = _x48Render.apply(this, arguments);
  try {
    if (X30UI.mode !== 'coach' || !X30UI.W) return r;
    x48Nav('stand');
    if (X30UI.tab === 'scores') $('#x30Body').innerHTML = x48ScoresHtml(X30UI.W);
    if (X30UI.tab === 'news') $('#x30Body').innerHTML = x48NewsHtml(X30UI.W, null);
  } catch (e) { console.warn(e); }
  return r;
};
const _x48Render31 = x31Render;
x31Render = function () {
  const C = window.X31C, want = X30UI.tab, mine = X48_TABS.some(x => x[0] === want) && C && C.stage === 'college';
  if (mine) X30UI.tab = 'home';
  const r = _x48Render31.apply(this, arguments);
  try {
    if (C && C.stage === 'college') {
      if (mine) X30UI.tab = want;
      x48Nav('stand');
      if (mine) $('#x30Body').innerHTML = want === 'scores' ? x48ScoresHtml(C.W) : x48NewsHtml(C.W, C);
    }
  } catch (e) { console.warn(e); }
  return r;
};
const _x48Hist = x33HistoryHtml;
x33HistoryHtml = function (W) {
  let h = _x48Hist.apply(this, arguments);
  try { const [a, p] = x48ArchiveHtml(W); h += `<div class="homegrid"><div>${a}</div><div>${p}</div></div>`; } catch (e) { console.warn(e); }
  return h;
};

// ---------------------------------------------------------------------
// clicks
// ---------------------------------------------------------------------
function x48Re() { return X30UI.mode === 'career' ? x31Render() : x30Render(); }
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x48"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  const d = b.dataset;
  if (d.act === 'x48K') { X30UI.x48k = d.k; X30UI.x48o = null; return x48Re(); }
  if (d.act === 'x48Box') { const id = `${d.k}:${d.i}`; X30UI.x48k = d.k; X30UI.x48o = X30UI.x48o === id ? null : id; return x48Re(); }
  if (d.act === 'x48Y') { X30UI.x48y = +d.y; return x48Re(); }
}, true);
document.addEventListener('change', (ev) => {
  const s = ev.target.closest && ev.target.closest('select[data-x48p]'); if (!s) return;
  X30UI.x48p = +s.value; x48Re();
}, true);

(function () {
  const st = document.createElement('style');
  st.textContent = `.x48row{display:flex;justify-content:space-between;gap:8px;padding:4px 2px;border-bottom:1px dotted #3a3a5a;font-size:9px;cursor:pointer;line-height:1.6}
  .x48row:hover{background:#1a1a3a}.x48box{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:6px;background:#0c0c22;border:1px solid #3a3a5a;margin:2px 0 6px}
  .x48half{margin-top:8px;padding:6px;border:2px dashed #ffd000;line-height:1.7}.x48side{margin:4px 0;color:#3cbcfc}.x48prog .tbl td{font-size:9px}`;
  document.head.appendChild(st);
})();
