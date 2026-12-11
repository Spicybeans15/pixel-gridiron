// =====================================================================
// extras65: Phase B1, the Franchise front office
// - CPU roster brain: a needs list per team; no 1st-rounder where a young 80+ starter already plays
// - CPU-to-CPU trades must be fair (within 15%) and fill a need, with a news line saying why
// - CPU cap health: teams keep 5%+ cap room by cutting aging veterans with little dead money
// - a pick-value chart and a FAIR / LOPSIDED read on trades
// - REVENGE GAME: a player facing a former team gets +2 and a banner
// - owner archetypes: WIN-NOW, PROFIT-FIRST, PATIENT, MEDDLER
// - DYNASTY WATCH: titles in rolling 5- and 10-year windows
// - UNDO LAST SIM: one undo per week
// =====================================================================
'use strict';
function x65Starter(t, pos) { return depth(t, pos)[(STARTERS[pos] || 1) - 1] || null; }
function x65Needs(t) {
  const out = [];
  for (const pos of POS_LIST) {
    const d = depth(t, pos), n = STARTERS[pos] || 1;
    if (d.length < n) { out.push(pos); continue; }
    const st = d.slice(0, n);
    if (st.some(p => p.ovr < 70 || p.age > 31 || (p.contract && p.contract.yrs <= 1))) out.push(pos);
  }
  return out;
}
// a young, 80+ starter: no first-rounder at his position
function x65Locked(t, pos) { return depth(t, pos).slice(0, STARTERS[pos] || 1).some(p => p.age < 27 && p.ovr >= 80); }
const _x65Draft = aiDraftChoice;
aiDraftChoice = function (t, byUserBoard) {
  const L = LEAGUE, D = L.draft;
  if (!t || t.id === L.user || !D || D.pick >= 32) return _x65Draft.apply(this, arguments);
  const all = L.draftClass, keep = all.filter(p => !x65Locked(t, p.pos));
  if (!keep.length) return _x65Draft.apply(this, arguments);
  L.draftClass = keep;
  try { return _x65Draft.apply(this, arguments); } finally { L.draftClass = all; }
};

// ---------------------------------------------------------------------
// trade value: the pick chart and the FAIR meter
// ---------------------------------------------------------------------
function x65PickValue(round, pick, yearsOut) {
  const overall = (round - 1) * 32 + pick + 32 * (yearsOut || 0); // a future pick is worth about one round less
  return Math.round(1000 * Math.exp(-0.021 * (overall - 1)) + 10);
}
function x65SideVal(side) { return pkgVal(side.players || [], side.picks || []); }
function x65TradeFair(a, b) {
  const va = x65SideVal(a), vb = x65SideVal(b), ratio = vb > 0 ? va / vb : (va > 0 ? 9 : 1);
  return { ratio: Math.round(ratio * 1000) / 1000, label: Math.abs(ratio - 1) <= 0.15 ? 'FAIR' : 'LOPSIDED' };
}
function x65Fills(t, incoming) { const needs = x65Needs(t); return incoming.some(p => needs.includes(p.pos) || !x65Starter(t, p.pos) || p.ovr > x65Starter(t, p.pos).ovr); }
function x65CpuGate(a, ap, ak, b, bp, bk) {
  const L = LEAGUE;
  if (a.id === L.user || b.id === L.user || window.x66Force) return true;
  const f = x65TradeFair({ players: ap, picks: ak }, { players: bp, picks: bk });
  const fills = x65Fills(b, ap) || x65Fills(a, bp);
  const recent = ap.concat(bp).some(p => p.x65got && p.x65got.season === L.season);
  if (f.label !== 'FAIR' || !fills || recent) return false;
  (L.x65trades || (L.x65trades = [])).unshift({ season: L.season, week: L.week, a: a.id, b: b.id, ratio: f.ratio, fills });
  L.x65trades = L.x65trades.slice(0, 60);
  const got = (bp[0] || ap[0]);
  const who = bp.length && x65Fills(a, bp) ? [a, bp[0]] : [b, ap[0]];
  if (who[1] && L.news) L.news.unshift(`TRADE WIRE: ${who[0].abbr} needed a ${who[1].pos}, so they got ${who[1].fn} ${who[1].ln} (${who[1].ovr}).`);
  void got;
  return true;
}
const _x65Swap = swapPlayers;
swapPlayers = function (ta, p, tb, q, silent) {
  try {
    const L = LEAGUE;
    if (!x65CpuGate(ta, [p], [], tb, [q], [])) return false;
    for (const [x, from] of [[p, ta], [q, tb]]) { x.x65got = { season: L.season }; (x.x65former || (x.x65former = [])).includes(from.id) || x.x65former.push(from.id); }
  } catch (e) { console.warn('x65 swap', e); }
  return _x65Swap.apply(this, arguments);
};
const _x65Pkg = doPackage;
doPackage = function (a, ap, ak, b, bp, bk) {
  try {
    const L = LEAGUE;
    if (!x65CpuGate(a, ap, ak, b, bp, bk)) return false;
    for (const x of ap) { x.x65got = { season: L.season }; (x.x65former || (x.x65former = [])).includes(a.id) || x.x65former.push(a.id); }
    for (const x of bp) { x.x65got = { season: L.season }; (x.x65former || (x.x65former = [])).includes(b.id) || x.x65former.push(b.id); }
  } catch (e) { console.warn('x65 pkg', e); }
  return _x65Pkg.apply(this, arguments);
};
const _x65Release = releasePlayer;
releasePlayer = function (t, p) { try { (p.x65former || (p.x65former = [])).includes(t.id) || p.x65former.push(t.id); } catch (e) { } return _x65Release.apply(this, arguments); };

// ---------------------------------------------------------------------
// CPU cap health: keep 5% room
// ---------------------------------------------------------------------
function x65CapFix(t) {
  const L = LEAGUE, want = L.cap * 0.05;
  let guard = 0;
  while (capSpace(t) < want && guard++ < 2) {
    const cands = t.roster.filter(p => p.contract && depth(t, p.pos).length > (ROSTER_MIN[p.pos] || 1) && !x65Locked(t, p.pos))
      .map(p => ({ p, dead: (p.contract.gtd || 0) + (p.ext ? p.ext.gtd : 0), save: p.contract.sal - ((p.contract.gtd || 0) + (p.ext ? p.ext.gtd : 0)) }))
      .filter(x => x.save > 0.4 && (x.p.age >= 29 || x.p.ovr < 72))
      .sort((a, b) => (b.save - b.dead * 0.5 + b.p.age * 0.1) - (a.save - a.dead * 0.5 + a.p.age * 0.1));
    if (!cands.length) break;
    releasePlayer(t, cands[0].p);
  }
}
function x65CapAll() { const L = LEAGUE; for (const t of L.teams) if (t.id !== L.user) x65CapFix(t); }

// ---------------------------------------------------------------------
// owners, dynasties, revenge
// ---------------------------------------------------------------------
const X65_OWNERS = ['WIN-NOW', 'PROFIT-FIRST', 'PATIENT', 'MEDDLER'];
const X65_OWNER_WHY = { 'WIN-NOW': 'Judges you on wins this season, playoffs most of all.', 'PROFIT-FIRST': 'Watches revenue and payroll before the standings.', PATIENT: 'Gives a rebuild time if the young players grow.', MEDDLER: 'Has opinions on your roster and lets you know.' };
function x65OwnerType(t) { if (t.x65owner) return t.x65owner; let h = 0; const s = String(t.abbr) + t.id; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return X65_OWNERS[h % 4]; }
function x65Dynasty(L, tid) {
  const ch = (L.champions || []).map(c => c.season != null ? c : { season: c.yr, team: c.team }).filter(c => c.team === tid);
  const s = L.season;
  return { five: ch.filter(c => c.season > s - 5).length, ten: ch.filter(c => c.season > s - 10).length };
}
function x65Revenge(p, oppTeam) {
  if (!p || !oppTeam) return false;
  if ((p.x65former || []).includes(oppTeam.id)) return true;
  return (p.x64years || []).some(r => r.tid === oppTeam.id && !r.before);
}
const _x65Start = startMatch;
startMatch = function (opts) {
  const r = _x65Start.apply(this, arguments);
  try {
    M.x65rev = {};
    if (opts && opts.franchise && window.LEAGUE) {
      const names = [];
      for (const s of ['home', 'away']) {
        const opp = M.T[other(s)].team;
        for (const pos in M.T[s].Lfull) for (const p of M.T[s].Lfull[pos]) if (p && !p._filler && x65Revenge(p, opp)) { M.x65rev[p.id] = 1; names.push(`${M.T[s].team.abbr} ${p.pos} ${pname(p)}`); }
      }
      if (names.length) { M.x65revTxt = names[0]; queueBanner('REVENGE GAME', `${names[0]} FACES HIS OLD TEAM`, 1.6, '#ff9a3c'); }
    }
  } catch (e) { console.warn('x65 start', e); }
  return r;
};
const _x65A = A;
A = function (e, k) { const v = _x65A.apply(this, arguments); try { if (M.x65rev && e && e.p && M.x65rev[e.p.id]) return v + 2; } catch (er) { } return v; };

// ---------------------------------------------------------------------
// UNDO LAST SIM: a snapshot before each week, one undo per week
// ---------------------------------------------------------------------
let _x65Snap = null, _x65Used = null;
function x65Id(L) { return [L.slot, L.user, (L.teams || []).map(t => t.abbr + t.city).join(',')].join('|'); }
function x65SnapOk() { const L = window.LEAGUE; return !!(_x65Snap && L && _x65Snap.id === x65Id(L) && _x65Used !== _x65Snap.key); }
function x65Snapshot() { const L = window.LEAGUE; if (!L) return; _x65Snap = { id: x65Id(L), key: x65Id(L) + ':' + L.season + ':' + L.week, json: JSON.stringify(L), pid: typeof _pid !== 'undefined' ? _pid : null }; }
function x65Undo() {
  if (!x65SnapOk()) return false;
  const L = JSON.parse(_x65Snap.json);
  L.slot = window.LEAGUE ? window.LEAGUE.slot : L.slot;
  window.LEAGUE = L;
  try { if (typeof ensureBiz === 'function') ensureBiz(); } catch (e) { }
  _x65Used = _x65Snap.key;
  L.news.unshift(`UNDO: week ${L.week} is back to before the sim.`);
  try { saveLeague(); } catch (e) { }
  return true;
}
const _x65AW = advanceWeek;
advanceWeek = function () {
  try { if (LEAGUE && LEAGUE.phase === 'regular') x65Snapshot(); } catch (e) { }
  const r = _x65AW.apply(this, arguments);
  try {
    const L = LEAGUE;
    x65CapAll();
    if (L.phase === 'regular' && L.week === 2) { const u = userTeam(); L.news.unshift(`YOUR OWNER is ${x65OwnerType(u)}: ${X65_OWNER_WHY[x65OwnerType(u)]}`); }
  } catch (e) { console.warn('x65 aw', e); }
  return r;
};
if (typeof Hub !== 'undefined' && Hub.r_home) {
  const _x65Home = Hub.r_home;
  Hub.r_home = function () {
    let h = _x65Home.apply(this, arguments);
    try {
      const L = LEAGUE; if (!L) return h;
      const u = userTeam(), o = x65OwnerType(u), dy = x65Dynasty(L, L.user);
      let add = `<div class="panel x65fo"><h3>FRONT OFFICE</h3><div class="goal"><span>OWNER</span><b title="${esc(X65_OWNER_WHY[o])}">${o}</b></div><p class="small muted">${esc(X65_OWNER_WHY[o])}</p>`;
      if (dy.five >= 2) add += `<p class="pos">DYNASTY WATCH: ${dy.five} TITLES IN 5 YEARS${dy.ten > dy.five ? ` · ${dy.ten} IN 10` : ''}</p>`;
      if (x65SnapOk() && L.phase === 'regular') add += `<div class="center"><button class="btn xs" data-act="x65Undo">◀ UNDO LAST SIM</button></div>`;
      add += '</div>';
      h += add;
    } catch (e) { console.warn('x65 home', e); }
    return h;
  };
}
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('[data-act="x65Undo"]'); if (!b) return;
  e.stopPropagation();
  if (x65Undo()) { try { Hub.render(); } catch (er) { } if (window.toast) toast('Last sim undone.'); }
}, true);
