// =====================================================================
// extras66: Phase B2, the Commissioner reshapes the league
// - EXPANSION: add 2 or 4 teams through an expansion draft (each club protects N players)
// - REALIGN: move teams between the 8 divisions, or AUTO
// - RULE VOTES each offseason, with a VETO
// - FREEZE: one switch stops rule votes and every other automatic league change
// - TRADE REVIEW: CPU-to-CPU trades wait for your APPROVE or VETO
// - FINANCE MONITOR: every team's fans, cap room and dead money
// Only runs in Commissioner leagues (L.commish), except x66Expand, which tests may call directly.
// =====================================================================
'use strict';
function x66L() { return window.LEAGUE || null; }
function x66On() { const L = x66L(); return !!(L && L.commish); }

// ---------------------------------------------------------------------
// expansion
// ---------------------------------------------------------------------
const X66_CITIES = ['San Antonio', 'Portland', 'Salt Lake', 'Oklahoma City', 'Omaha', 'Albuquerque', 'Birmingham', 'Louisville', 'Sacramento', 'Honolulu', 'Austin', 'Raleigh'];
const X66_NAMES = ['Stallions', 'Lumberjacks', 'Comets', 'Thunder', 'Prospectors', 'Roadrunners', 'Ironmen', 'Mustangs', 'Pilots', 'Waves', 'Outlaws', 'Foxes'];
const X66_COLORS = [['#1e5d3a', '#e8c547'], ['#7a2230', '#d9d9d9'], ['#253a7a', '#f08a24'], ['#3b2a5c', '#7fd1c7'], ['#5b3a1e', '#f2e2b8'], ['#0f4c5c', '#e36414']];
function x66Abbr(city, used) {
  const w = city.toUpperCase().replace(/[^A-Z ]/g, '').split(' ');
  const opts = [w.length > 1 ? w[0][0] + w[1].slice(0, 2) : w[0].slice(0, 3), w[0].slice(0, 2) + w[0].slice(-1), w[0][0] + w[0].slice(-2)];
  for (const o of opts) if (!used.has(o)) return o;
  for (let i = 0; i < 26; i++) { const o = w[0].slice(0, 2) + String.fromCharCode(65 + i); if (!used.has(o)) return o; }
  return 'EXP';
}
// the division with the fewest teams gets the next new club
function x66SmallestDiv(L) {
  let best = null, n = 1e9;
  for (let c = 0; c < 2; c++) for (let d = 0; d < 4; d++) { const k = L.teams.filter(t => t.conf === c && t.div === d).length; if (k < n) { n = k; best = [c, d]; } }
  return best;
}
function x66NewTeam(L, k) {
  const used = new Set(L.teams.map(t => t.abbr)), usedCity = new Set(L.teams.map(t => t.city));
  const city = X66_CITIES.find(c => !usedCity.has(c)) || ('Expansion ' + (k + 1));
  const name = X66_NAMES[(L.teams.length + k) % X66_NAMES.length], col = X66_COLORS[(L.teams.length + k) % X66_COLORS.length];
  const [conf, div] = x66SmallestDiv(L);
  const t = { id: L.teams.length, city, name, abbr: x66Abbr(city, used), c1: col[0], c2: col[1], conf, div, roster: [], ps: [], coaches: {}, offPB: pick(Object.keys(OFF_PLAYBOOKS)), defPB: pick(Object.keys(DEF_PLAYBOOKS)), w: 0, l: 0, t: 0, pf: 0, pa: 0, deadCap: 0, coachDead: 0, streak: '', fans: 55, x66exp: L.season };
  for (const r of ['HC', 'OC', 'DC', 'ST']) t.coaches[r] = makeCoach(r);
  return t;
}
function x66Protected(t, n) { return new Set(t.roster.slice().sort((a, b) => playerValue(b) - playerValue(a)).slice(0, n).map(p => p.id)); }
function x66FillMin(L, t) {
  for (const pos of POS_LIST) while (depth(t, pos).length < (ROSTER_MIN[pos] || 1)) {
    let p = L.fa.filter(x => x.pos === pos).sort((a, b) => b.ovr - a.ovr)[0];
    if (!p) { p = makePlayer(pos, 50 + rnd() * 10, rint(22, 27)); L.fa.push(p); }
    signPlayer(t, p, makeContract(MIN_SALARY, 1, 0), true);
  }
}
function x66Expand(n, protectN) {
  const L = x66L(); if (!L) return [];
  n = n === 4 ? 4 : 2; protectN = Math.max(1, protectN || 30);
  const fresh = [];
  for (let k = 0; k < n; k++) { const t = x66NewTeam(L, k); L.teams.push(t); fresh.push(t); }
  // the pool: every unprotected player on the old clubs (at most 2 taken from any one club per round)
  const old = L.teams.filter(t => !fresh.includes(t)), prot = new Map(old.map(t => [t.id, x66Protected(t, protectN)]));
  const owner = new Map();
  let pool = [];
  for (const t of old) for (const p of t.roster) if (!prot.get(t.id).has(p.id)) { pool.push(p); owner.set(p.id, t); }
  const target = Object.values(ROSTER_START).reduce((a, b) => a + b, 0);
  const lost = new Map(old.map(t => [t.id, 0]));
  let guard = 0;
  while (pool.length && fresh.some(t => t.roster.length < target) && guard++ < 4000) {
    for (const t of fresh) {
      if (t.roster.length >= target || !pool.length) continue;
      const need = POS_LIST.filter(pos => depth(t, pos).length < (ROSTER_START[pos] || 1));
      const cand = pool.filter(p => lost.get(owner.get(p.id).id) < 6 && depth(owner.get(p.id), p.pos).length > (ROSTER_MIN[p.pos] || 1));
      const list = cand.length ? cand : pool;
      list.sort((a, b) => (need.includes(b.pos) ? 8 : 0) + playerValue(b) - ((need.includes(a.pos) ? 8 : 0) + playerValue(a)));
      const p = list[0], from = owner.get(p.id);
      from.roster = from.roster.filter(x => x !== p); lost.set(from.id, lost.get(from.id) + 1);
      pool = pool.filter(x => x !== p);
      t.roster.push(p); (p.x65former || (p.x65former = [])).push(from.id);
    }
  }
  for (const t of L.teams) x66FillMin(L, t);
  // a top-3 pick in the next draft for each new club
  L.x66expPicks = (L.x66expPicks || []).concat(fresh.map(t => t.id));
  try { if (typeof ensurePicks === 'function') ensurePicks(); } catch (e) { }
  // a new schedule only if this season has not started yet
  const started = (L.schedule || []).some(w => w.some(g => g.played));
  if (L.phase !== 'regular' || !started) L.schedule = makeSchedule(L.teams.length);
  L.news.unshift(`EXPANSION: the league grows to ${L.teams.length} teams. Welcome ${fresh.map(t => t.city + ' ' + t.name).join(' and ')}.`);
  (L.x66hist || (L.x66hist = [])).unshift({ season: L.season, kind: 'expand', txt: fresh.map(t => t.abbr).join(', ') });
  return fresh;
}
// every schedule fits the league's size
const _x66Sched = makeSchedule;
makeSchedule = function (nTeams) { const L = x66L(); if (L && L.teams && L.teams.length > nTeams && L.teams.length % 2 === 0) nTeams = L.teams.length; return _x66Sched.call(this, nTeams); };
// expansion clubs pick inside the top 3 of their first draft
const _x66StartDraft = startDraft;
startDraft = function (orderTeams) {
  const L = x66L(), want = (L && L.x66expPicks) || [];
  if (want.length && orderTeams) {
    const front = orderTeams.filter(t => want.includes(t.id)), rest = orderTeams.filter(t => !want.includes(t.id));
    orderTeams = rest.slice(0, 1).concat(front, rest.slice(1));
    L.x66expPicks = [];
  }
  return _x66StartDraft.call(this, orderTeams);
};

// ---------------------------------------------------------------------
// realignment: 2 conferences x 4 divisions
// ---------------------------------------------------------------------
function x66Realign(divisions) {
  const L = x66L(); if (!L || !Array.isArray(divisions) || divisions.length !== 8) return false;
  const ids = [].concat(...divisions);
  if (ids.length !== L.teams.length || new Set(ids).size !== ids.length || divisions.some(d => !d.length)) return false;
  divisions.forEach((d, i) => { for (const id of d) { const t = L.teams[id]; if (t) { t.conf = i < 4 ? 0 : 1; t.div = i % 4; } } });
  L.news.unshift('REALIGNMENT: the league has new divisions.');
  return true;
}
function x66AutoRealign() {
  const L = x66L(); if (!L) return false;
  const ids = L.teams.map(t => t.id), divs = [[], [], [], [], [], [], [], []];
  ids.forEach((id, i) => divs[Math.floor(i / Math.ceil(ids.length / 8))].push(id));
  for (let i = 0; i < 8; i++) if (!divs[i].length) { const from = divs.reduce((a, d, j) => d.length > divs[a].length ? j : a, 0); divs[i].push(divs[from].pop()); }
  return x66Realign(divs);
}

// ---------------------------------------------------------------------
// offseason rule votes
// ---------------------------------------------------------------------
const X66_RULES = [
  { id: 'capUp', txt: 'RAISE THE SALARY CAP 5%', apply: L => { L.cap = round2(L.cap * 1.05); if (L.commish) L.commish.cap = L.cap; }, undo: L => { L.cap = round2(L.cap / 1.05); if (L.commish) L.commish.cap = L.cap; } },
  { id: 'capDown', txt: 'CUT THE SALARY CAP 5%', apply: L => { L.cap = round2(L.cap * 0.95); if (L.commish) L.commish.cap = L.cap; }, undo: L => { L.cap = round2(L.cap / 0.95); if (L.commish) L.commish.cap = L.cap; } },
  { id: 'deadline', txt: 'NO TRADE DEADLINE', apply: L => { L.commish.deadline = true; }, undo: L => { L.commish.deadline = false; } },
  { id: 'noInj', txt: 'NO INJURIES', apply: L => { L.commish.noInj = true; }, undo: L => { L.commish.noInj = false; } },
  { id: 'review', txt: 'COMMISSIONER REVIEWS CPU TRADES', apply: L => { L.commish.x66review = true; }, undo: L => { L.commish.x66review = false; } },
];
function x66RuleVote() {
  const L = x66L(); if (!L || !L.commish || L.x66freeze) return [];
  const live = X66_RULES.filter(r => !(r.id === 'deadline' && L.commish.deadline) && !(r.id === 'noInj' && L.commish.noInj) && !(r.id === 'review' && L.commish.x66review));
  const picks = shuffle(live.slice()).slice(0, rint(2, 3)), out = [], n = L.teams.length - 1;
  for (const r of picks) {
    const yes = rint(Math.floor(n * 0.4), n), no = n - yes, passed = yes >= Math.ceil(n * 0.75);
    if (passed) r.apply(L);
    out.push({ rule: r.id, txt: r.txt, yes, no, passed, season: L.season });
  }
  L.x66votes = out;
  L.news.unshift(`RULE VOTES: ${out.map(v => `${v.txt} ${v.passed ? 'PASSED' : 'FAILED'} ${v.yes}-${v.no}`).join(' · ')}`);
  return out;
}
function x66Veto(i) {
  const L = x66L(), v = L && L.x66votes && L.x66votes[i]; if (!v || !v.passed || v.vetoed) return false;
  const r = X66_RULES.find(x => x.id === v.rule); if (r) r.undo(L);
  v.vetoed = true; v.passed = false; L.news.unshift(`VETO: the commissioner struck down "${v.txt}".`);
  return true;
}
function x66Offseason() {
  const L = x66L(); if (!L || !L.commish || L.x66freeze) return null;
  return x66RuleVote();
}
const _x66Roll = rolloverSeason;
rolloverSeason = function () {
  const r = _x66Roll.apply(this, arguments);
  try { x66Offseason(); } catch (e) { console.warn('x66 offseason', e); }
  return r;
};

// ---------------------------------------------------------------------
// trade review: CPU-to-CPU deals wait for the commissioner
// ---------------------------------------------------------------------
let _x66Forcing = false; window.x66Force = false;
function x66Held(a, b) { const L = x66L(); return !!(L && L.commish && L.commish.x66review && !_x66Forcing && a.id !== L.user && b.id !== L.user); }
const _x66Swap = swapPlayers;
swapPlayers = function (ta, p, tb, q, silent) {
  const L = x66L();
  if (L && ta && tb && x66Held(ta, tb)) {
    (L.x66pending || (L.x66pending = [])).push({ kind: 'swap', a: ta.id, b: tb.id, ap: [p.id], bp: [q.id], season: L.season, week: L.week });
    x66Trim(L);
    return false;
  }
  return _x66Swap.apply(this, arguments);
};
const _x66Pkg = doPackage;
doPackage = function (a, ap, ak, b, bp, bk) {
  const L = x66L();
  if (L && a && b && x66Held(a, b)) {
    (L.x66pending || (L.x66pending = [])).push({ kind: 'pkg', a: a.id, b: b.id, ap: ap.map(p => p.id), bp: bp.map(p => p.id), ak: ak.map(k => k.id), bk: bk.map(k => k.id), season: L.season, week: L.week });
    x66Trim(L);
    return false;
  }
  return _x66Pkg.apply(this, arguments);
};
// drop deals from past seasons or whose players have moved on; keep the newest 30
function x66Trim(L) {
  if (!L || !L.x66pending) return;
  const on = (tid, ids) => { const t = L.teams[tid]; return !!t && (ids || []).every(id => t.roster.some(p => p.id === id)); };
  L.x66pending = L.x66pending.filter(x => x.season === L.season && on(x.a, x.ap) && on(x.b, x.bp)).slice(-30);
}
function x66PendTxt(x) {
  const L = x66L(), a = L.teams[x.a], b = L.teams[x.b];
  const nm = (t, ids) => ids.map(id => { const p = t.roster.find(y => y.id === id); return p ? `${p.pos} ${pname(p)}` : '?'; }).join(' + ');
  return `${a.abbr} send ${nm(a, x.ap) || 'picks'} to ${b.abbr} for ${nm(b, x.bp) || 'picks'}`;
}
function x66Approve(i) {
  const L = x66L(), x = L && L.x66pending && L.x66pending[i]; if (!x) return false;
  L.x66pending.splice(i, 1);
  const a = L.teams[x.a], b = L.teams[x.b];
  const ap = x.ap.map(id => a.roster.find(p => p.id === id)), bp = x.bp.map(id => b.roster.find(p => p.id === id));
  if (ap.some(p => !p) || bp.some(p => !p)) return false; // somebody moved on since
  _x66Forcing = true; window.x66Force = true;
  try {
    if (x.kind === 'swap') swapPlayers(a, ap[0], b, bp[0], false);
    else doPackage(a, ap, (L.picks || []).filter(k => (x.ak || []).includes(k.id)), b, bp, (L.picks || []).filter(k => (x.bk || []).includes(k.id)));
  } finally { _x66Forcing = false; window.x66Force = false; }
  return true;
}
function x66VetoTrade(i) {
  const L = x66L(), x = L && L.x66pending && L.x66pending[i]; if (!x) return false;
  L.x66pending.splice(i, 1);
  L.news.unshift(`VETO: the commissioner blocked a trade (${x66PendTxt(x)}).`);
  return true;
}

// ---------------------------------------------------------------------
// the commissioner page: a LEAGUE OFFICE tab
// ---------------------------------------------------------------------
function x66OfficeHtml() {
  const L = x66L(), C = L.commish || {};
  const off = L.phase !== 'regular' && L.phase !== 'playoffs';
  let h = `<div class="homegrid"><div><div class="panel"><h3>LEAGUE CHANGES</h3>
    <div class="goal"><span><b>FREEZE HISTORY</b><br><small class="muted">Stops rule votes and every automatic league change.</small></span><button class="btn xs ${L.x66freeze ? 'on' : ''}" data-act="x66Freeze">${L.x66freeze ? 'ON' : 'OFF'}</button></div>
    <div class="goal"><span><b>REVIEW CPU TRADES</b><br><small class="muted">CPU-to-CPU trades wait for your APPROVE or VETO.</small></span><button class="btn xs ${C.x66review ? 'on' : ''}" data-act="x66Review">${C.x66review ? 'ON' : 'OFF'}</button></div>
    <h3>EXPANSION</h3><p class="small muted">${L.teams.length} teams. Each club protects 30 players; the new clubs draft from the rest and pick in the top 3 of the next draft.</p>
    <div class="center">${off ? `<button class="btn xs" data-act="x66Expand" data-n="2">+2 TEAMS</button> <button class="btn xs" data-act="x66Expand" data-n="4">+4 TEAMS</button>` : '<span class="small muted">Expansion opens in the offseason.</span>'}</div>
    <h3>DIVISIONS</h3><div class="center"><button class="btn xs" data-act="x66Auto">AUTO REALIGN</button></div></div>`;
  if ((L.x66votes || []).length) h += `<div class="panel"><h3>${L.season} RULE VOTES</h3>${L.x66votes.map((v, i) => `<div class="goal"><span>${esc(v.txt)} <small class="muted">${v.yes}-${v.no}</small></span><b>${v.vetoed ? 'VETOED' : v.passed ? 'PASSED' : 'FAILED'}</b>${v.passed && !v.vetoed ? ` <button class="btn xs" data-act="x66VetoRule" data-i="${i}">VETO</button>` : ''}</div>`).join('')}</div>`;
  h += '</div><div>';
  x66Trim(L); const pend = L.x66pending || [];
  h += `<div class="panel"><h3>TRADES WAITING (${pend.length})</h3>${pend.length ? pend.map((x, i) => `<div class="goal"><span class="small">${esc(x66PendTxt(x))}</span><span><button class="btn xs" data-act="x66Ok" data-i="${i}">✓</button> <button class="btn xs" data-act="x66No" data-i="${i}">✕</button></span></div>`).join('') : '<p class="small muted">None right now.</p>'}</div>`;
  h += `<div class="panel"><h3>FINANCE MONITOR</h3><table class="tbl"><tr><th>TEAM</th><th>FANS</th><th>CAP ROOM</th><th>DEAD</th></tr>${L.teams.slice().sort((a, b) => capSpace(a) - capSpace(b)).map(t => `<tr><td>${esc(t.abbr)}</td><td>${t.fans == null ? '-' : t.fans}</td><td class="${capSpace(t) < L.cap * 0.05 ? 'neg' : ''}">${money(capSpace(t))}</td><td>${money(t.deadCap || 0)}</td></tr>`).join('')}</table></div>`;
  return h + '</div></div>';
}
if (typeof Hub !== 'undefined' && Hub.r_commish) {
  const _x66Commish = Hub.r_commish;
  Hub.r_commish = function () {
    if (Hub.x29t === 'x66') {
      const h = _x66Commish.apply(this, arguments);
      try { return h.replace(/<p class="small muted">COMMISSIONER MODE[\s\S]*$/, m => m.split('</p>')[0] + '</p>' + x66OfficeHtml()); } catch (e) { console.warn('x66 office', e); return h; }
    }
    return _x66Commish.apply(this, arguments);
  };
}
const _x66Render = Hub.render;
Hub.render = function () {
  const r = _x66Render.apply(this, arguments);
  try {
    const nav = document.querySelector('.x29nav');
    if (nav && !nav.querySelector('[data-t="x66"]')) {
      nav.insertAdjacentHTML('beforeend', `<button class="pchip ${Hub.x29t === 'x66' ? 'on' : ''}" data-act="x29Tab" data-t="x66">LEAGUE OFFICE</button>`);
      if (Hub.x29t === 'x66') nav.querySelectorAll('.pchip').forEach(b => b.classList.toggle('on', b.dataset.t === 'x66'));
    }
  } catch (e) { }
  return r;
};
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('[data-act^="x66"]'); if (!b) return;
  const L = x66L(); if (!L || !L.commish) return;
  e.stopPropagation();
  const act = b.dataset.act, i = +b.dataset.i;
  if (act === 'x66Freeze') L.x66freeze = !L.x66freeze;
  else if (act === 'x66Review') L.commish.x66review = !L.commish.x66review;
  else if (act === 'x66Expand') x66Expand(+b.dataset.n, 30);
  else if (act === 'x66Auto') x66AutoRealign();
  else if (act === 'x66VetoRule') x66Veto(i);
  else if (act === 'x66Ok') x66Approve(i);
  else if (act === 'x66No') x66VetoTrade(i);
  try { saveLeague(); Hub.render(); } catch (er) { console.warn(er); }
}, true);
