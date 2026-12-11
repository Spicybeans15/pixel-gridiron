// =====================================================================
// extras64: Phase A5, stats that remember (saved leagues only)
// - threshold clubs: 1,000-yard rushers and receivers, 4,000 / 5,000-yard passers, 2,000-yard rushers,
//   10-sack, 100-tackle and 15-TD seasons, with a JOINS THE CLUB banner in the game it happens
// - career highs per game, with a CAREER HIGH banner when a player passes one mid-game
// - career milestone watch (10,000 rush yards, 300 pass TDs, 100 sacks ...)
// - a year-by-year table that follows a player across teams (a trade splits the season into two rows)
// - record progression chains: every holder of every league record, in order
// - weekly power rankings in the Franchise news
// Party games (x60IsParty) never write any of it.
// =====================================================================
'use strict';
const X64_CLUBS = [
  { id: 'rush1000', stat: 'rush', min: 1000, label: '1,000-YARD RUSHING CLUB' },
  { id: 'rush2000', stat: 'rush', min: 2000, label: '2,000-YARD RUSHING CLUB' },
  { id: 'rec1000', stat: 'ryds', min: 1000, label: '1,000-YARD RECEIVING CLUB' },
  { id: 'pass4000', stat: 'pyds', min: 4000, label: '4,000-YARD PASSING CLUB' },
  { id: 'pass5000', stat: 'pyds', min: 5000, label: '5,000-YARD PASSING CLUB' },
  { id: 'sack10', stat: 'sack', min: 10, label: '10-SACK CLUB' },
  { id: 'tkl100', stat: 'tkl', min: 100, label: '100-TACKLE CLUB' },
  { id: 'td15', stat: 'td', min: 15, label: '15-TOUCHDOWN CLUB' },
];
const X64_MILES = [['rush', 10000, 'CAREER RUSH YDS'], ['pyds', 40000, 'CAREER PASS YDS'], ['ptd', 300, 'CAREER PASS TDS'], ['ryds', 10000, 'CAREER REC YDS'], ['sack', 100, 'CAREER SACKS'], ['dint', 50, 'CAREER INTS']];
const X64_HI = ['pyds', 'ptd', 'rush', 'rutd', 'rec', 'ryds', 'rtd', 'tkl', 'sack', 'dint'];
const X64_HI_MIN = { pyds: 200, ptd: 3, rush: 80, rutd: 2, rec: 6, ryds: 80, rtd: 2, tkl: 8, sack: 2, dint: 2 };
function x64Val(s, stat) { if (!s) return 0; if (stat === 'td') return (s.rutd || 0) + (s.rtd || 0); return s[stat] || 0; }
function x64Saved() { const o = M && M.opts; return !!(o && (o.franchise || o.x30) && !x60IsParty()); }
function x64League() { return window.LEAGUE || null; }

// ---------------------------------------------------------------------
// clubs (season totals)
// ---------------------------------------------------------------------
function x64ClubCheck(L, p, t, extra) {
  if (!L || !p) return [];
  const C = L.x64clubs || (L.x64clubs = {}), out = [];
  for (const c of X64_CLUBS) {
    const v = x64Val(p.stats, c.stat) + x64Val(extra, c.stat);
    if (v < c.min) continue;
    const list = C[c.id] || (C[c.id] = []);
    const row = list.find(r => r.pid === p.id && r.season === L.season);
    if (row) { row.value = Math.max(row.value, v); continue; }
    list.push({ pid: p.id, season: L.season, value: v, n: `${p.fn} ${p.ln}`, pos: p.pos, tm: t ? t.abbr : '' });
    out.push(c);
    if (L.news && !extra) L.news.unshift(`JOINS THE CLUB: ${t ? t.abbr + ' ' : ''}${p.pos} ${p.fn} ${p.ln}: ${c.label.toLowerCase()} (${v}).`);
  }
  return out;
}
function x64ClubsAll(L) { for (const t of L.teams) for (const p of t.roster.concat(irOf(t))) x64ClubCheck(L, p, t); }

// ---------------------------------------------------------------------
// in the game: clubs, career highs and milestones as they happen
// ---------------------------------------------------------------------
function x64Check(p, stat, value) {
  if (!p || p._filler || !x64Saved()) return null;
  const L = x64League(), G = M.x64said || (M.x64said = {}), team = M.T[M.pside[p.id]], ab = team ? team.team.abbr + ' ' : '';
  const nm = `${ab}${p.pos} ${pname(p)}`;
  // a club, counting this game on top of the season so far
  if (L && M.opts.franchise) {
    for (const c of X64_CLUBS) {
      if (c.stat !== stat && !(c.stat === 'td' && (stat === 'rutd' || stat === 'rtd'))) continue;
      const before = x64Val(p.stats, c.stat), now = before + x64Val(M.stats[p.id], c.stat);
      const key = 'c' + c.id + p.id;
      if (before < c.min && now >= c.min && !G[key]) { G[key] = 1; if (typeof x62Banner === 'function') x62Banner('JOINS THE CLUB', `${nm} · ${c.label}`); return 'club'; }
    }
  }
  // a career high
  const hi = (p.x64hi || {})[stat] || 0;
  if (value > hi && value >= (X64_HI_MIN[stat] || 1) && hi > 0 && !G['h' + stat + p.id]) { G['h' + stat + p.id] = 1; if (typeof x62Banner === 'function') x62Banner('CAREER HIGH', `${nm} · ${value} ${stat.toUpperCase()}`); return 'high'; }
  // a career milestone
  for (const [k, m, n] of X64_MILES) {
    if (k !== stat) continue;
    const before = ((p.cs || {})[k] || 0) + ((p.stats || {})[k] || 0), now = before + value;
    if (before < m && now >= m && !G['m' + k + p.id]) { G['m' + k + p.id] = 1; if (typeof x62Banner === 'function') x62Banner('MILESTONE', `${nm} · ${m} ${n}`); return 'mile'; }
  }
  return null;
}
const _x64Fin = finishPlay;
finishPlay = function () {
  const P = M.play;
  const r = _x64Fin.apply(this, arguments);
  try {
    if (!P || !x64Saved()) return r;
    for (const e of [P.carrier, P.passer]) {
      if (!e || !e.p) continue;
      const s = M.stats[e.p.id]; if (!s) continue;
      for (const k of X64_HI) if (s[k]) { if (x64Check(e.p, k, s[k])) break; }
    }
  } catch (e) { console.warn('x64 fin', e); }
  return r;
};
// after the game: store career highs (saved games only)
function x64StoreHighs() {
  if (!x64Saved() || M.x64stored) return;
  M.x64stored = true;
  for (const id in M.stats) {
    const s = M.stats[id], p = s && s.p; if (!p || p._filler) continue;
    const H = p.x64hi || (p.x64hi = {});
    for (const k of X64_HI) if ((s[k] || 0) > (H[k] || 0)) H[k] = s[k];
  }
}
const _x64End = endGame;
endGame = function () {
  try { x64StoreHighs(); } catch (e) { console.warn('x64 end', e); }
  return _x64End.apply(this, arguments);
};

// ---------------------------------------------------------------------
// year by year, across teams
// ---------------------------------------------------------------------
function x64Minus(a, b) { const o = {}; for (const k in a || {}) { const v = (a[k] || 0) - ((b || {})[k] || 0); if (typeof a[k] === 'number' && v) o[k] = v; } return o; }
function x64Seed(p) {
  if (p.x64years) return p.x64years;
  p.x64years = [];
  if (p.cs && Object.keys(p.cs).length) p.x64years.push({ season: 0, tid: null, stats: Object.assign({}, p.cs), before: true });
  return p.x64years;
}
function x64Split(p, tid) {
  const L = x64League(); if (!L || !p || L.phase !== 'regular' || !p.stats) return;
  const part = x64Minus(p.stats, p.x64part);
  if (!Object.keys(part).length) return;
  x64Seed(p).push({ season: L.season, tid, stats: part });
  p.x64part = Object.assign({}, p.stats);
}
const _x64Swap = swapPlayers;
swapPlayers = function (ta, p, tb, q) {
  try { x64Split(p, ta.id); x64Split(q, tb.id); } catch (e) { console.warn('x64 swap', e); }
  return _x64Swap.apply(this, arguments);
};
const _x64Pkg = doPackage;
doPackage = function (a, ap, ak, b, bp, bk) {
  try { for (const p of ap || []) x64Split(p, a.id); for (const q of bp || []) x64Split(q, b.id); } catch (e) { console.warn('x64 package', e); }
  return _x64Pkg.apply(this, arguments);
};
const _x64Books = endOfSeasonBooks;
endOfSeasonBooks = function () {
  const L = LEAGUE;
  let rows = [];
  try { rows = leaguePlayers().concat(L.fa.map(p => ({ p, t: null }))); for (const { p } of rows) if (p.stats && Object.keys(p.stats).length) x64Seed(p); x64ClubsAll(L); } catch (e) { console.warn('x64 books', e); }
  const r = _x64Books.apply(this, arguments);
  try {
    for (const { p, t } of rows) {
      if (!p.stats || !Object.keys(p.stats).length) continue;
      const part = x64Minus(p.stats, p.x64part);
      if (Object.keys(part).length) x64Seed(p).push({ season: L.season, tid: t ? t.id : null, stats: part });
      delete p.x64part;
    }
    x64Chains(L);
  } catch (e) { console.warn('x64 books2', e); }
  return r;
};
// record chains: every time the top mark changes hands, the new holder is added
function x64Chains(L) {
  const C = L.x64chains || (L.x64chains = {});
  for (const [k] of REC_KEYS) {
    const top = ((L.records && L.records.season[k]) || [])[0]; if (!top || !top.v) continue;
    const ch = C[k] || (C[k] = []), last = ch[ch.length - 1];
    if (!last || top.v > last.value) ch.push({ value: top.v, pid: top.id, season: top.yr, n: top.n, tm: top.tm });
  }
}
function x64ChainTxt(L, k) { return ((L.x64chains || {})[k] || []).map(c => `${c.value} (S${c.season} ${c.n})`).join(' ▶ '); }

// ---------------------------------------------------------------------
// weekly: clubs, power rankings
// ---------------------------------------------------------------------
function x64Power(L) {
  const rows = L.teams.map(t => { const g = (t.w || 0) + (t.l || 0) + (t.t || 0); return { t, s: (g ? ((t.w || 0) + (t.t || 0) * 0.5) / g : 0.5) * 100 + ((t.pf || 0) - (t.pa || 0)) / Math.max(1, g) * 0.8 + (t.ovr || 0) * 0.05 }; }).sort((a, b) => b.s - a.s);
  const prev = L.x64pr || {}, now = {};
  rows.forEach((r, i) => { now[r.t.id] = i + 1; });
  L.x64pr = now;
  return rows.map((r, i) => ({ t: r.t, rank: i + 1, move: prev[r.t.id] ? prev[r.t.id] - (i + 1) : 0 }));
}
const _x64AW = advanceWeek;
advanceWeek = function () {
  const r = _x64AW.apply(this, arguments);
  try {
    const L = LEAGUE; if (!L || L.phase !== 'regular') return r;
    x64ClubsAll(L);
    const pr = x64Power(L), u = pr.find(x => x.t.id === L.user);
    const arrow = m => m > 0 ? '▲' + m : m < 0 ? '▼' + -m : '·';
    L.news.unshift(`POWER RANKINGS: ${pr.slice(0, 5).map(x => `${x.rank}. ${x.t.abbr} ${arrow(x.move)}`).join(' · ')}${u && u.rank > 5 ? ` · ${u.rank}. ${u.t.abbr} ${arrow(u.move)}` : ''}`);
  } catch (e) { console.warn('x64 aw', e); }
  return r;
};

// ---------------------------------------------------------------------
// HOME: milestone watch under record watch; the player card's year-by-year table
// ---------------------------------------------------------------------
function x64MileWatch(L) {
  const out = [];
  for (const t of L.teams) for (const p of t.roster) for (const [k, m, n] of X64_MILES) {
    const v = ((p.cs || {})[k] || 0) + ((p.stats || {})[k] || 0);
    if (v < m && v >= m * 0.93) out.push({ p, t, k, m, n, need: m - v });
  }
  return out.sort((a, b) => a.need / a.m - b.need / b.m).slice(0, 5);
}
if (typeof x12RecHtml === 'function') {
  const _x64Rec = x12RecHtml;
  x12RecHtml = function () {
    let h = _x64Rec.apply(this, arguments);
    try {
      const L = LEAGUE; if (!L || L.phase !== 'regular') return h;
      const mw = x64MileWatch(L);
      if (mw.length) h += `<div class="panel x64mile"><h3>MILESTONE WATCH</h3>${mw.map(r => `<div class="goal"><span>${teamChip(r.t)} <span class="link" data-act="player" data-id="${r.p.id}">${esc(r.p.fn[0])}. ${esc(r.p.ln)}</span> <small class="muted">${r.m.toLocaleString()} ${r.n.toLowerCase()}</small></span><b>NEEDS ${r.need.toLocaleString()}</b></div>`).join('')}</div>`;
      const n = (L.x64clubs ? Object.values(L.x64clubs).reduce((a, l) => a + l.filter(x => x.season === L.season).length, 0) : 0);
      if (n) h += `<div class="panel x64clubs"><h3>CLUBS THIS SEASON</h3>${X64_CLUBS.map(c => { const l = ((L.x64clubs || {})[c.id] || []).filter(x => x.season === L.season); return l.length ? `<div class="goal"><span>${esc(c.label)}</span><b>${l.map(x => esc(x.tm + ' ' + x.n.split(' ').slice(-1)[0])).join(', ')}</b></div>` : ''; }).join('')}</div>`;
    } catch (e) { console.warn('x64 home', e); }
    return h;
  };
}
function x64YearsHtml(p) {
  const L = x64League(); if (!L || !p || !p.x64years || !p.x64years.length) return '';
  const cols = [['pyds', 'PASS'], ['ptd', 'PTD'], ['rush', 'RUSH'], ['rutd', 'RTD'], ['rec', 'REC'], ['ryds', 'RYDS'], ['rtd', 'TD'], ['tkl', 'TKL'], ['sack', 'SCK'], ['dint', 'INT']].filter(([k]) => p.x64years.some(r => r.stats[k]));
  const tm = id => id == null ? '-' : (L.teams[id] ? L.teams[id].abbr : '-');
  const hi = p.x64hi ? Object.entries(p.x64hi).filter(([, v]) => v).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(' · ') : '';
  return `<div class="x64yrs"><h4>YEAR BY YEAR</h4><table class="tbl"><tr><th>YR</th><th>TM</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr>${p.x64years.map(r => `<tr><td>${r.before ? 'EARLIER' : 'S' + r.season}</td><td>${tm(r.tid)}</td>${cols.map(([k]) => `<td>${r.stats[k] || 0}</td>`).join('')}</tr>`).join('')}</table>${hi ? `<p class="small muted">CAREER HIGHS (ONE GAME): ${esc(hi)}</p>` : ''}</div>`;
}
// add the table to the player card when it opens
document.addEventListener('click', e => {
  const el = e.target && e.target.closest && e.target.closest('[data-act="player"]'); if (!el) return;
  setTimeout(() => {
    try {
      const L = x64League(); if (!L) return;
      const id = el.dataset.id; let p = null;
      for (const t of L.teams) { p = t.roster.concat(irOf(t)).find(x => String(x.id) === String(id)); if (p) break; }
      if (!p) p = L.fa.find(x => String(x.id) === String(id));
      const box = document.querySelector('#modal .mbox'); if (!p || !box || box.querySelector('.x64yrs')) return;
      const h = x64YearsHtml(p); if (h) box.insertAdjacentHTML('beforeend', h);
    } catch (er) { }
  }, 30);
}, true);
