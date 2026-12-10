// =====================================================================
// extras53 (v1.00)
// - the pro league moves to the real pro cities with team names of its own,
//   and each team starts with its 2026 starters and key backups (rosters26.js)
// - new franchises get a 400M salary cap; contracts are still paid on the
//   old scale, so every team starts with lots of room
// - College and Career: game rules are picked before each season and locked
//   until the next one, like Franchise; mode rules lock during the season
// - layout fixes: the ceiling builder at creation and the MY PLAYER rating rows
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// the new league (new franchises and exhibitions only: saves keep their own teams)
// ---------------------------------------------------------------------
TEAM_DATA.splice(0, TEAM_DATA.length, ...X53_TEAMS);
COLD_CITIES.push('BUF', 'NE', 'NYK', 'NYE', 'PIT', 'CIN', 'CHI', 'GB', 'KC', 'DEN', 'WAS');
WET_CITIES.push('NE', 'PIT', 'JAX', 'MIA', 'TB', 'NYK', 'NYE');
EX_TEAMS = null;

const X53_CAP = 400;
function x53Real(code, ovr, age, name) {
  const pos = code === 'DE' ? 'DL' : code;
  let best = null;
  for (let i = 0; i < 40; i++) {
    const p = makePlayer(pos, ovr, age);
    if (code === 'DE' && p.a.str > p.a.prs) { const s = p.a.str; p.a.str = p.a.prs; p.a.prs = s; p.ovr = calcOvr(pos, p.a); }
    if (!best || Math.abs(p.ovr - ovr) < Math.abs(best.ovr - ovr)) best = p;
    if (Math.abs(p.ovr - ovr) <= 1) break;
  }
  const sp = name.indexOf(' ');
  best.fn = name.slice(0, sp); best.ln = name.slice(sp + 1);
  best.age = age; best.exp = Math.max(0, age - 22);
  best.pot = clamp(best.ovr + Math.max(0, 27 - age) * rint(1, 3), best.ovr, 99);
  best.x53real = 1;
  const mv = marketValue(best), yrs = age >= 33 ? rint(1, 2) : rint(1, 5);
  best.contract = makeContract(mv * (0.8 + rnd() * 0.35), yrs, wantGtd(best) * (0.5 + rnd() * 0.5));
  return best;
}
const _x53MakeTeam = makeTeam;
makeTeam = function (i) {
  const t = _x53MakeTeam.apply(this, arguments);
  try {
    const src = X53_ROSTERS[t.abbr]; if (!src) return t;
    const by = {};
    for (const s of src.split(';')) {
      const m = s.trim().match(/^(\w+) (\d+) (\d+) (.+)$/); if (!m) continue;
      const code = m[1], pos = code === 'DE' ? 'DL' : code;
      (by[pos] = by[pos] || []).push(x53Real(code, +m[2], +m[3], m[4]));
    }
    for (const pos in by) {
      // the generated players at this position, best first: the real ones take their places
      const gen = t.roster.filter(p => p.pos === pos).sort((a, b) => b.ovr - a.ovr);
      by[pos].forEach((p, k) => {
        const old = gen[k];
        if (old) { p.num = old.num; t.roster[t.roster.indexOf(old)] = p; } else t.roster.push(p);
      });
    }
    // no two teammates share a number
    const used = new Set();
    for (const p of t.roster.filter(q => q.x53real).concat(t.roster.filter(q => !q.x53real))) {
      const nr = NUM_RANGE[p.pos];
      for (let k = 0; used.has(p.num) && k < 60; k++) p.num = nr.length > 2 && k % 2 ? rint(nr[2], nr[3]) : rint(nr[0], nr[1]);
      used.add(p.num);
    }
    fitCap(t, CAP_START * (0.84 + rnd() * 0.12));
  } catch (e) { console.warn(e); }
  return t;
};
const _x53NewLeague = newLeague;
newLeague = function () {
  const L = _x53NewLeague.apply(this, arguments);
  L.cap = X53_CAP; L.x53cap = 1; L.x23cap = 1; // x23cap: the old "fixed cap" migration must not shrink anything
  L.news = (L.news || []).map(s => /^Welcome to the \d+ season!/.test(s) ? `Welcome to the ${L.season} season! Salary cap set at ${money(L.cap)}.` : s);
  return L;
};
// pay stays on the old scale: a 400M cap pays like the old 301.2M one
const _x53MV = marketValue;
marketValue = function (p, cap) {
  const L = window.LEAGUE && window.LEAGUE.x53cap ? window.LEAGUE : window._x34L && window._x34L.x53cap ? window._x34L : null;
  if (L && cap != null) cap = cap * CAP_START / X53_CAP;
  return _x53MV.call(this, p, cap);
};

// ---------------------------------------------------------------------
// College and Career: season settings, locked until next season
// ---------------------------------------------------------------------
function x53Obj() {
  const m = X30UI.mode;
  if (m === 'career') { const C = window.X31C; return C && (C.stage === 'college' || C.stage === 'hs') && C.W && C.W.year ? C : null; }
  if (m === 'coach') return X30UI.W || null;
  return null;
}
function x53W(o) { return o && o === window.X31C ? o.W : o; }
function x53In(o) { const W = x53W(o); return !!W && W.phase !== 'off' && W.phase !== 'done'; }
function x53Cur(o) { const W = x53W(o); return !!o && !!o.x53set && o.x53set.season === W.year; }
function x53Locked(o) { return x53Cur(o) && x53In(o); }
function x53Needs(o) { return !!o && x53In(o) && !x53Cur(o); }
function x53Apply(o) {
  if (!x53Cur(o)) return;
  if (!window._x3Saved) { window._x3Saved = {}; for (const k of x3Lock()) window._x3Saved[k] = GSET[k]; }
  const V = o.x53set.vals;
  for (const k of x3Lock()) if (k in V) GSET[k] = V[k];
  const d = X3_DIFFN[V.diff] != null ? X3_DIFFN[V.diff] : 0, W = x53W(o);
  W.diff = d; if (o === window.X31C) o.diff = d;
  if (typeof x2Crt === 'function') x2Crt();
}
function x53Mode(o) { return o === window.X31C ? 'CAREER' : 'COLLEGE'; }
function x53SeasonModal(o) {
  const W = x53W(o);
  if (!window._x53Draft || window._x53Draft.season !== W.year) {
    const base = o.x53set ? o.x53set.vals : (window._x3Saved || GSET), vals = {};
    for (const k of x3Lock()) vals[k] = base[k] != null ? base[k] : GSET[k];
    if (!o.x53set) { const d = Object.keys(X3_DIFFN).find(k => X3_DIFFN[k] === (W.diff || 0)); if (d) vals.diff = d; }
    vals.qlen = (o.x53set && o.x53set.vals.qlen) || 120;
    window._x53Draft = { season: W.year, vals };
  }
  const V = window._x53Draft.vals;
  const rows = SETTING_ROWS.filter(r => !X3_FREE.includes(r[0])).map(([k, label, opts, note]) => `<div class="setrow"><b>${label}</b><div class="pchips">${opts.map(([v, l]) => `<button class="pchip ${V[k] === v ? 'on' : ''}" data-act="x53Set" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>${note ? `<small>${esc(note)}</small>` : ''}</div>`).join('');
  const q = `<div class="setrow"><b>QUARTER LENGTH</b><div class="pchips">${X3_QLEN.map(([v, l]) => `<button class="pchip ${V.qlen === v ? 'on' : ''}" data-act="x53Set" data-k="qlen" data-v="${v}">${l}</button>`).join('')}</div><small>For games you play in full. Longer quarters mean more plays and bigger stat lines.</small></div>`;
  modal(`<div class="x3season"><h2>${W.year} SEASON SETTINGS · ${x53Mode(o)}</h2>
    <p class="small">Pick your rules for the ${W.year} season. They're <b>locked in</b> for the whole season, playoffs included, and you'll choose again before next season.</p>
    <p class="small muted">Game speed, camera zoom, camera angle, screen shake and slow-mo can still be changed any time. The ${x53Mode(o)} rules in SETTINGS (progression speed and the rest) can only be changed between seasons.</p>
    ${q}${rows}
    <div class="center"><button class="btn big" data-act="x53LockIn">LOCK IN &amp; START THE SEASON ▶</button></div></div>`, true);
  const x = $('#modal .x'); if (x) x.remove();
  window._x53Open = true;
}
function x53LockIn() {
  const o = x53Obj(), D = window._x53Draft; if (!o || !D) return closeModal();
  const vals = { qlen: D.vals.qlen };
  for (const k of x3Lock()) vals[k] = D.vals[k];
  o.x53set = { season: x53W(o).year, vals };
  window._x53Draft = null; window._x53Open = false;
  x53Apply(o);
  if (o === window.X31C) x31Save(); else if (typeof x30Save === 'function') x30Save();
  closeModal(); toast(`${o.x53set.season} settings locked in`);
  if (o === window.X31C) x31Render(); else x30Render();
}
let _x53Wait = 0;
function x53Maybe() {
  const o = x53Obj();
  if (!x53Needs(o) || !xOn('#x30')) return;
  if (xOn('#modal') && !window._x53Open) { if (_x53Wait++ < 200) setTimeout(x53Maybe, 700); return; }
  _x53Wait = 0;
  if (!xOn('#modal')) x53SeasonModal(o);
}
const _x53Render30 = x30Render;
x30Render = function () {
  try { const o = x53Obj(); if (o) x53Apply(o); } catch (e) { console.warn(e); }
  const r = _x53Render30.apply(this, arguments);
  try { if (x53Needs(x53Obj())) setTimeout(x53Maybe, 80); } catch (e) { }
  return r;
};
const _x53Render31 = x31Render;
x31Render = function () {
  try { const o = x53Obj(); if (o) x53Apply(o); } catch (e) { console.warn(e); }
  const r = _x53Render31.apply(this, arguments);
  try { if (x53Needs(x53Obj())) setTimeout(x53Maybe, 80); } catch (e) { }
  return r;
};
// a played game uses the locked difficulty and quarter length
// Franchise's startMatch wrapper (extras3) restores the global settings for every non-franchise game,
// which used to wipe the season rules applied here; hold that restore while a College/Career game starts
const _x53Restore = x3Restore;
x3Restore = function () { if (window._x53Hold) return; return _x53Restore.apply(this, arguments); };
const _x53Start = startMatch;
startMatch = function (o) {
  let hold = false;
  try {
    if (o && o.x30 && !o.watch) {
      const ob = x53Obj();
      if (ob && x53Cur(ob)) {
        x53Apply(ob); hold = true;
        const V = ob.x53set.vals;
        o.difficulty = X3_DIFFN[V.diff] != null ? X3_DIFFN[V.diff] : o.difficulty;
        if (o.qlen === 120 && V.qlen) o.qlen = V.qlen;
      }
    }
  } catch (e) { console.warn(e); }
  window._x53Hold = hold;
  try { return _x53Start.apply(this, arguments); } finally { window._x53Hold = false; }
};
// GAME SETTINGS greys out what's locked
const _x53SetModal = settingsModal;
settingsModal = function () {
  _x53SetModal.apply(this, arguments);
  try {
    // M is a top-level let (never on window): during a College/Career game, test the match itself
    const inGame = typeof M !== 'undefined' && M && M.opts && M.opts.x30 && xOn('#game');
    const o = x53Obj(); if (!x53Cur(o) || !window._x3Saved || !xOn('#x30') && !inGame) return;
    const m = $('#modal'), lock = x3Lock();
    m.querySelectorAll('.warn').forEach(p => { if (/FRANCHISE/.test(p.textContent)) p.remove(); });
    m.querySelectorAll('[data-act="gset"]').forEach(b => { if (lock.includes(b.dataset.k)) { b.disabled = true; b.title = 'Locked for this season'; } });
    m.querySelectorAll('.setrow').forEach(r => { const b = r.querySelector('[data-act="gset"]'); if (b && lock.includes(b.dataset.k)) r.classList.add('x3locked'); });
    const p = m.querySelector('p');
    if (p) p.insertAdjacentHTML('afterend', `<p class="small warn">${x53Mode(o)} ${o.x53set.season}: rules are locked until next season. You can still change game speed, camera zoom, camera angle, screen shake and slow-mo.</p>`);
  } catch (e) { console.warn(e); }
};
// mode rules (progression, league rules, athlete, program money) only change between seasons
const X53_RULE = { x47O: ['sp', 'grow', 'cxp'], x49O: null, x51O: null, x52O: null };
function x53IsRule(b) { const r = X53_RULE[b.dataset.act]; return r !== undefined && (r === null || r.includes(b.dataset.k)); }
const _x53SetHtml = x47SetHtml;
x47SetHtml = function () {
  let h = _x53SetHtml.apply(this, arguments);
  try {
    const o = x53Obj(); if (!x53Locked(o)) return h;
    const wrap = document.createElement('div'); wrap.innerHTML = h;
    wrap.querySelectorAll('[data-act]').forEach(b => { if (x53IsRule(b)) { b.disabled = true; b.title = 'Locked until the season ends'; } });
    const p = wrap.querySelector('p');
    if (p) { p.textContent = 'Saved with this game.'; p.insertAdjacentHTML('afterend', `<p class="small warn">SEASON ${o.x53set.season}: the ${x53Mode(o)} rules below are locked until the season ends. Story scenes, warnings${o === window.X31C ? ' and plan presets' : ' and the recruiting coordinator'} can still be changed.</p>`); }
    h = wrap.innerHTML;
  } catch (e) { console.warn(e); }
  return h;
};
window.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-act]'); if (!b) return;
  if (x53IsRule(b) && x53Locked(x53Obj())) { e.stopImmediatePropagation(); e.preventDefault(); toast('Locked until the season ends.', true); }
}, true);
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset;
  if (d.act === 'x53Set') {
    e.stopImmediatePropagation();
    const D = window._x53Draft; if (!D) return;
    let v = d.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (v !== '' && !isNaN(+v)) v = +v;
    D.vals[d.k] = v; const o = x53Obj(); if (o) x53SeasonModal(o);
  } else if (d.act === 'x53LockIn') { e.stopImmediatePropagation(); x53LockIn(); }
}, true);

// ---------------------------------------------------------------------
// layout fixes: rating rows and the ceiling builder
// ---------------------------------------------------------------------
(function () {
  const st = document.createElement('style');
  st.textContent = `.x31rate{grid-template-columns:130px 110px 52px auto}.x31rate>b{white-space:nowrap}.x31rate>button{justify-self:start;width:auto;min-width:0}
  .x51caps{grid-template-columns:repeat(auto-fill,minmax(240px,1fr))!important;gap:4px 16px!important}
  .x51caps .x31rate{grid-template-columns:minmax(0,1fr) 28px 26px 26px;gap:4px}
  .x51caps .x31rate>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .x51caps .x31rate>button{justify-self:stretch;padding-left:0;padding-right:0;text-align:center}`;
  document.head.appendChild(st);
})();
