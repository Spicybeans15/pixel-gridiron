// Pixel Gridiron — extras, part 3.
// Franchise season settings (picked before every season, locked until the next one),
// a pregame screen with head-to-head stats, uniform picker and ball designs.
'use strict';

// ================= BALL DESIGNS =================
const BALLS = [
  ['classic', 'CLASSIC', '#7a3e12', '#5a2c0c', '#ffffff'],
  ['pro', 'PRO LEATHER', '#5a2b0c', '#3a1a06', '#ffffff'],
  ['college', 'COLLEGE STRIPES', '#7a3e12', '#ffffff', '#ffffff'],
  ['retro', 'RETRO WHITE', '#efe9da', '#b8af98', '#c0392b'],
  ['gold', 'GOLD', '#f0c030', '#a8800c', '#ffffff'],
  ['team', 'TEAM COLORS', null, null, null],
  ['neon', 'NEON', '#39ff88', '#169c4c', '#ffffff'],
  ['pink', 'PINK', '#ff6fb5', '#b83a7c', '#ffffff'],
];
if (GSET.ball == null) GSET.ball = 'classic';
window._x3BallPreview = null;
function x3BallCols() {
  const id = window._x3BallPreview || GSET.ball || 'classic';
  const b = BALLS.find(x => x[0] === id) || BALLS[0];
  if (b[0] !== 'team') return b;
  let t = window._x3BallTeam || null;
  try { if (!t && M && M.T) t = M.T[userSide()].team; } catch (e) { }
  if (!t) return BALLS[0];
  return [b[0], b[1], t.c1, shade(t.c1, -0.35), lum(t.c2) > 0.25 ? t.c2 : '#ffffff'];
}
drawBall = function (ctx, x, y, spin) {
  const [id, , body, dark, lace] = x3BallCols();
  ctx.fillStyle = body;
  if (spin % 2) { ctx.fillRect(x - 1, y - 1, 3, 2); }
  else {
    ctx.fillRect(x - 2, y - 1, 4, 2);
    ctx.fillStyle = dark;
    if (id === 'college') { ctx.fillRect(x - 2, y - 1, 1, 1); ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillStyle = '#5a2c0c'; ctx.fillRect(x - 2, y, 1, 1); }
    else ctx.fillRect(x - 2, y, 1, 1);
  }
  ctx.fillStyle = lace; ctx.fillRect(x, y - 1, 1, 1);
};

// ================= SEASON SETTINGS =================
// these five can always be changed; everything else is picked before the season and locked until the next one
const X3_FREE = ['shake', 'slowmo', 'angle', 'cam', 'speed'];
const x3Lock = () => SETTING_ROWS.map(r => r[0]).filter(k => !X3_FREE.includes(k));
const X3_QLEN = [[120, '2 MIN'], [180, '3 MIN'], [300, '5 MIN'], [480, '8 MIN']];
const X3_DIFFN = { rookie: -8, pro: 0, allpro: 5, hof: 9 };
window._x3Saved = null;
function x3Apply() {
  const L = window.LEAGUE; if (!L || !L.xSet) return;
  if (!window._x3Saved) { window._x3Saved = {}; for (const k of x3Lock()) window._x3Saved[k] = GSET[k]; }
  for (const k of x3Lock()) if (k in L.xSet.vals) GSET[k] = L.xSet.vals[k];
  if (typeof x2Crt === 'function') x2Crt();
}
function x3Restore() {
  const S = window._x3Saved; if (!S) return;
  for (const k in S) GSET[k] = S[k];
  window._x3Saved = null;
  if (typeof x2Crt === 'function') x2Crt();
}
// saving settings mid-franchise never overwrites your normal (non-franchise) settings with the season's
const _x3SaveGset = saveGset;
saveGset = function () {
  const S = window._x3Saved;
  if (!S) return _x3SaveGset.apply(this, arguments);
  const cur = {}; for (const k in S) { cur[k] = GSET[k]; GSET[k] = S[k]; }
  try { _x3SaveGset.apply(this, arguments); } finally { for (const k in cur) GSET[k] = cur[k]; if (typeof x2Crt === 'function') x2Crt(); }
};
function x3NeedsSeason() {
  const L = window.LEAGUE;
  return !!L && (L.phase === 'regular' || L.phase === 'playoffs') && (!L.xSet || L.xSet.season !== L.season);
}
function x3SeasonModal() {
  const L = LEAGUE;
  if (!window._x3Draft || window._x3Draft.season !== L.season) {
    const base = L.xSet ? L.xSet.vals : (window._x3Saved || GSET), vals = {};
    for (const k of x3Lock()) vals[k] = base[k] != null ? base[k] : GSET[k];
    // a brand-new franchise starts from the difficulty and game length picked on the team screen
    if (!L.xSet && L.settings) { const d = Object.keys(X3_DIFFN).find(k => X3_DIFFN[k] === L.settings.diff); if (d) vals.diff = d; }
    vals.qlen = (L.settings && L.settings.qlen) || 180;
    window._x3Draft = { season: L.season, vals };
  }
  const V = window._x3Draft.vals;
  const rows = SETTING_ROWS.filter(r => !X3_FREE.includes(r[0])).map(([k, label, opts, note]) => `<div class="setrow"><b>${label}</b><div class="pchips">${opts.map(([v, l]) => `<button class="pchip ${V[k] === v ? 'on' : ''}" data-act="x3Set" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>${note ? `<small>${esc(note)}</small>` : ''}</div>`).join('');
  const q = `<div class="setrow"><b>QUARTER LENGTH</b><div class="pchips">${X3_QLEN.map(([v, l]) => `<button class="pchip ${V.qlen === v ? 'on' : ''}" data-act="x3Set" data-k="qlen" data-v="${v}">${l}</button>`).join('')}</div><small>Longer quarters mean more plays and bigger stat lines.</small></div>`;
  modal(`<div class="x3season"><h2>${L.season} SEASON SETTINGS</h2>
    <p class="small">Pick your rules for the ${L.season} season. They're <b>locked in</b> for the whole season, playoffs included, and you'll choose again before next season.</p>
    <p class="small muted">Game speed, camera zoom, camera angle, screen shake and slow-mo can still be changed any time from SETTINGS or the pause menu.</p>
    ${q}${rows}
    <div class="center"><button class="btn big" data-act="x3LockIn">LOCK IN &amp; START THE SEASON ▶</button></div></div>`, true);
  const x = $('#modal .x'); if (x) x.remove(); // no closing without choosing
  window._x3SeasonOpen = true;
}
function x3LockIn() {
  const L = LEAGUE, V = window._x3Draft.vals, vals = {};
  for (const k of x3Lock()) vals[k] = V[k];
  L.xSet = { season: L.season, vals };
  L.settings = Object.assign({}, L.settings, { qlen: V.qlen, diff: X3_DIFFN[V.diff] != null ? X3_DIFFN[V.diff] : (L.settings || {}).diff || 0 });
  window._x3Draft = null; window._x3SeasonOpen = false;
  x3Apply(); saveLeague(); closeModal(); Hub.render();
  toast(`${L.season} settings locked in`);
}
let _x3Wait = 0;
function x3MaybePrompt() {
  if (!x3NeedsSeason() || !xOn('#hub')) return;
  if (xOn('#modal') && !window._x3SeasonOpen) { if (_x3Wait++ < 200) setTimeout(x3MaybePrompt, 600); return; }
  _x3Wait = 0;
  if (!xOn('#modal')) x3SeasonModal();
}
const _x3HubRender = Hub.render;
Hub.render = function () {
  x3Apply();
  _x3HubRender.apply(this, arguments);
  if (x3NeedsSeason()) setTimeout(x3MaybePrompt, 60);
};
const _x3ShowTitle = showTitle;
showTitle = function () { x3Restore(); return _x3ShowTitle.apply(this, arguments); };
// the settings screen greys out what's locked for the season
const _x3SettingsModal = settingsModal;
settingsModal = function () {
  _x3SettingsModal.apply(this, arguments);
  if (!window._x3Saved || !window.LEAGUE) return;
  const m = $('#modal'), lock = x3Lock();
  m.querySelectorAll('[data-act="gset"]').forEach(b => { if (lock.includes(b.dataset.k)) { b.disabled = true; b.title = 'Locked for this season'; } });
  m.querySelectorAll('.setrow').forEach(r => { const b = r.querySelector('[data-act="gset"]'); if (b && lock.includes(b.dataset.k)) r.classList.add('x3locked'); });
  const p = m.querySelector('p'); if (p) p.insertAdjacentHTML('afterend', `<p class="small warn">🔒 FRANCHISE ${LEAGUE.season}: rules are locked until next season. You can still change game speed, camera zoom, camera angle, screen shake and slow-mo.</p>`);
};

// ================= HEAD-TO-HEAD RECORD =================
function x3H2H() { const L = LEAGUE; if (!L.xH2H) L.xH2H = {}; return L.xH2H; }
function x3Log(g, po) {
  const L = window.LEAGUE; if (!L || !g || !g.played || (g.h !== L.user && g.a !== L.user)) return;
  const home = g.h === L.user, o = home ? g.a : g.h, H = x3H2H(), list = H[o] || (H[o] = []);
  const wk = po ? 'P' + (L.playoffs ? L.playoffs.round : 0) : L.week;
  if (list.some(x => x.s === L.season && x.w === wk)) return;
  list.push({ s: L.season, w: wk, us: home ? g.hs : g.as, them: home ? g.as : g.hs, home, po: !!po });
  if (list.length > 30) list.shift();
}
const _x3ApplyResult = applyResult;
applyResult = function (g) { const r = _x3ApplyResult.apply(this, arguments); try { x3Log(g, false); } catch (e) { } return r; };
const _x3AdvPO = advancePlayoffRound;
advancePlayoffRound = function () {
  let g = null; try { g = userPlayoffGame(); } catch (e) { }
  const r = _x3AdvPO.apply(this, arguments);
  try { if (g) x3Log(g, true); } catch (e) { }
  return r;
};

// ================= PREGAME SCREEN =================
(function () {
  document.querySelector('#hub').insertAdjacentHTML('afterend', `<section id="x3pre" class="screen"><div class="page" id="x3preBody"></div></section>`);
  const s = document.createElement('style');
  s.textContent = `
.x3locked { opacity:.45; }
.x3season .setrow { margin-bottom:6px; }
#x3pre .x3top { display:grid; grid-template-columns:1fr auto 1fr; gap:14px; align-items:center; text-align:center; padding:16px; background:linear-gradient(90deg, var(--c1a) 0%, var(--panel) 45%, var(--panel) 55%, var(--c1b) 100%); border:2px solid var(--line); box-shadow:4px 4px 0 #000; margin-bottom:12px; }
#x3pre .x3team b { display:block; font-size:14px; margin:6px 0 2px; }
#x3pre .x3team small { color:var(--mut); }
#x3pre .x3vs { font-size:22px; color:var(--acc); text-shadow:2px 2px 0 #000; }
#x3pre .x3lbl { font-size:9px; color:var(--acc2); letter-spacing:2px; }
#x3pre .x3grid { display:grid; grid-template-columns:1.2fr 1fr; gap:12px; }
#x3pre .x3tape td { padding:4px 6px; font-size:9px; }
#x3pre .x3tape td.n { width:42px; text-align:center; font-size:11px; }
#x3pre .x3tape td.n.w { color:var(--good); }
#x3pre .x3tape td.k { text-align:center; color:var(--mut); font-size:8px; width:110px; }
#x3pre .x3bar { display:flex; height:6px; background:#0b0820; }
#x3pre .x3bar i { display:block; height:6px; }
#x3pre .x3form span { display:inline-block; width:16px; text-align:center; margin-right:2px; font-size:8px; padding:2px 0; }
#x3pre .x3form .W { background:#1f7a3a; } #x3pre .x3form .L { background:#8a2333; } #x3pre .x3form .T { background:#555; }
#x3pre .x3mu td { font-size:8px; padding:3px 5px; }
#x3pre .x3kits { display:flex; gap:8px; flex-wrap:wrap; }
#x3pre .x3kit { display:flex; flex-direction:column; align-items:center; gap:3px; padding:6px; font-size:7px; min-width:74px; }
#x3pre .x3kit canvas { width:48px; height:90px; image-rendering:pixelated; background:#2f7a2f; border:1px solid #000; }
#x3pre .x3ball canvas { width:48px; height:24px; image-rendering:pixelated; background:#2f7a2f; border:1px solid #000; }
#x3pre .x3kit.on { border-color:var(--acc); box-shadow:0 0 0 2px var(--acc); }
#x3pre .x3go { display:flex; gap:10px; justify-content:center; margin:14px 0 30px; }
@media (max-width:800px) { #x3pre .x3grid { grid-template-columns:1fr; } }
`;
  document.head.appendChild(s);
})();
function x3Game() {
  const L = LEAGUE;
  const g = L.phase === 'playoffs' ? userPlayoffGame() : L.phase === 'regular' ? gameForTeam(L.week, L.user) : null;
  return g || null;
}
const x3Key = g => `${LEAGUE.season}|${LEAGUE.phase}|${LEAGUE.phase === 'playoffs' ? LEAGUE.playoffs.round : LEAGUE.week}|${g.h}|${g.a}`;
function x3Form(t) {
  const L = LEAGUE, out = [];
  for (let w = 1; w <= 18; w++) {
    const g = gameForTeam(w, t.id); if (!g || !g.played) continue;
    const us = g.h === t.id ? g.hs : g.as, th = g.h === t.id ? g.as : g.hs;
    out.push(us > th ? 'W' : us < th ? 'L' : 'T');
  }
  return out.slice(-5);
}
function x3Series(oid) {
  const L = LEAGUE, H = x3H2H(), list = (H[oid] || []).slice();
  // games from this season played before the record book existed
  for (let w = 1; w <= 18; w++) {
    const g = gameForTeam(w, L.user); if (!g || !g.played || (g.h !== oid && g.a !== oid)) continue;
    if (!list.some(x => x.s === L.season && x.w === w)) { const home = g.h === L.user; list.push({ s: L.season, w, us: home ? g.hs : g.as, them: home ? g.as : g.hs, home }); }
  }
  list.sort((a, b) => a.s - b.s || String(a.w).localeCompare(String(b.w), undefined, { numeric: true }));
  return list;
}
function x3KitPreview(cv, team, home, kit) {
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, cv.width, cv.height);
  const base = _xUniform(team, home), col = kit === 'auto' ? base : kitStyle(team, home, kit, base);
  try { _x3DrawPlayerRaw(c, 8, 26, { pose: 'stand', phase: 0, face: 1, col, skin: SKINS[2], stride: 0.6, pos: 'WR' }, 0); } catch (e) { }
}
const _x3DrawPlayerRaw = drawPlayer;
function x3Pregame() {
  const L = LEAGUE, g = x3Game(); if (!g) return playFranchiseGame();
  const me = userTeam(), home = g.h === L.user, o = L.teams[home ? g.a : g.h], ht = L.teams[g.h];
  const key = x3Key(g);
  let P = window._x3Pre;
  if (!P || P.key !== key) {
    P = window._x3Pre = { key, kit: 'auto', weather: pickWeather(ht, { franchise: true }), light: pickLight({ playoff: L.phase === 'playoffs' }) };
  }
  const po = L.phase === 'playoffs', rn = po ? PO_ROUNDS[L.playoffs.round] : null;
  const rival = o.conf === me.conf && o.div === me.div && !po;
  const ra = teamRatings(me), rb = teamRatings(o);
  const gp = t => Math.max(1, t.w + t.l + t.t);
  const row = (k, a, b, fmt, lowGood) => {
    const fa = fmt ? fmt(a) : Math.round(a), fb = fmt ? fmt(b) : Math.round(b);
    const wa = lowGood ? a < b : a > b, wb = lowGood ? b < a : b > a;
    const tot = Math.abs(a) + Math.abs(b) || 1, pa = Math.round(Math.abs(a) / tot * 100);
    return `<tr><td class="n ${wa ? 'w' : ''}">${fa}</td><td><div class="x3bar"><i style="width:${pa}%;background:${me.c1};border-right:1px solid #000"></i><i style="width:${100 - pa}%;background:${o.c1}"></i></div></td><td class="k">${k}</td><td><div class="x3bar"><i style="width:${100 - pa}%;background:${o.c1}"></i><i style="width:${pa}%;background:${me.c1}"></i></div></td><td class="n ${wb ? 'w' : ''}">${fb}</td></tr>`;
  };
  const f1 = v => (Math.round(v * 10) / 10).toFixed(1), sg = v => (v > 0 ? '+' : '') + Math.round(v);
  const tape = [
    row('OVERALL', ra.ovr, rb.ovr), row('OFFENSE', ra.off, rb.off), row('DEFENSE', ra.def, rb.def),
    row('PASSING', ra.pass, rb.pass), row('RUSHING', ra.run, rb.run), row('PASS DEFENSE', ra.pdef, rb.pdef), row('RUN DEFENSE', ra.rdef, rb.rdef), row('KICKING', ra.kick, rb.kick),
    row('POINTS / GAME', me.pf / gp(me), o.pf / gp(o), f1), row('ALLOWED / GAME', me.pa / gp(me), o.pa / gp(o), f1, true), row('POINT DIFF', me.pf - me.pa, o.pf - o.pa, sg),
  ].join('');
  // series
  const S = x3Series(o.id), sw = S.filter(x => x.us > x.them).length, sl = S.filter(x => x.us < x.them).length, st = S.length - sw - sl;
  const seriesTxt = !S.length ? 'First meeting since you took over.' : sw > sl ? `You lead the series ${sw}-${sl}${st ? '-' + st : ''}` : sl > sw ? `${esc(o.abbr)} lead the series ${sl}-${sw}${st ? '-' + st : ''}` : `Series tied ${sw}-${sl}${st ? '-' + st : ''}`;
  const meet = S.slice(-5).reverse().map(x => `<tr><td>${x.s}</td><td>${x.po ? 'PLAYOFFS' : 'WK ' + x.w}</td><td>${x.home ? 'VS' : '@'} ${esc(o.abbr)}</td><td class="${x.us > x.them ? 'pos' : x.us < x.them ? 'neg' : ''}"><b>${x.us > x.them ? 'W' : x.us < x.them ? 'L' : 'T'} ${x.us}-${x.them}</b></td></tr>`).join('');
  // key matchups
  const LA = lineup(me), LB = lineup(o);
  const best = (Lx, ps) => ps.map(p => Lx[p][0]).filter(Boolean).sort((a, b) => b.ovr - a.ovr)[0];
  const mus = [['QB', ['QB']], ['RB', ['RB']], ['WR1', ['WR']], ['TE', ['TE']], ['PASS RUSH', ['DL']], ['LB', ['LB']], ['CB1', ['CB']], ['K', ['K']]];
  const pcell = p => p ? `<span class="link" data-act="player" data-id="${p.id}">${p.pos} ${esc(pname(p))}</span> <b class="${ovrCls(p.ovr)}">${p.ovr}</b><br><small class="muted">${statLine(p)}</small>` : '<span class="muted">—</span>';
  const mu = mus.map(([k, ps]) => `<tr><td>${pcell(best(LA, ps))}</td><td class="muted">${k}</td><td>${pcell(best(LB, ps))}</td></tr>`).join('');
  const injs = t => { const x = t.roster.filter(p => p.inj && p.ovr >= 65).sort((a, b) => b.ovr - a.ovr).slice(0, 4); return x.length ? x.map(p => `${p.pos} ${esc(pname(p))} (${injLabel(p)})`).join('<br>') : '<span class="muted">Healthy</span>'; };
  const form = t => { const f = x3Form(t); return f.length ? f.map(r => `<span class="${r}">${r}</span>`).join('') : '<span class="muted">—</span>'; };
  const lightN = { day: 'DAY GAME', dusk: 'TWILIGHT', night: 'NIGHT GAME' }[P.light] || '';
  const wx = P.weather, wxN = wx.k === 'clear' ? 'CLEAR' : WX[wx.k].n;
  // kits
  const kitOpts = [['auto', 'AUTO']].concat(KITS);
  const kits = kitOpts.map(([k, n]) => `<button class="btn x3kit ${P.kit === k ? 'on' : ''}" data-act="x3Kit" data-k="${k}"><canvas width="16" height="30" data-kit="${k}"></canvas>${n}</button>`).join('');
  const balls = BALLS.map(([k, n]) => `<button class="btn x3kit x3ball ${(GSET.ball || 'classic') === k ? 'on' : ''}" data-act="x3Ball" data-k="${k}"><canvas width="8" height="4" data-ball="${k}"></canvas>${n}</button>`).join('');
  const body = $('#x3preBody');
  body.innerHTML = `<div class="pagehead"><h2>GAME DAY</h2><button class="btn sm" data-act="x3Back">◀ BACK TO THE OFFICE</button></div>
    <div class="x3top" style="--c1a:${me.c1}55;--c1b:${o.c1}55">
      <div class="x3team">${teamChip(me, true)}<b>${esc(me.city)} ${esc(me.name)}</b><small>${record(me)} · OVR ${ra.ovr}</small><div class="x3form">${form(me)}</div></div>
      <div><div class="x3lbl">${po ? esc(rn.toUpperCase()) : 'WEEK ' + L.week}${rival ? ' · RIVALRY' : ''}</div><div class="x3vs">${home ? 'VS' : '@'}</div><div class="x3lbl">${esc(ht.city.toUpperCase())}</div>
        <small class="muted">${lightN} · ${wxN} · WIND ${wx.wind} MPH</small></div>
      <div class="x3team">${teamChip(o, true)}<b>${esc(o.city)} ${esc(o.name)}</b><small>${record(o)} · OVR ${rb.ovr}</small><div class="x3form">${form(o)}</div></div>
    </div>
    <div class="x3grid">
      <div>
        <div class="panel"><h3>TALE OF THE TAPE</h3><table class="tbl x3tape">${tape}</table></div>
        <div class="panel"><h3>KEY MATCHUPS</h3><table class="tbl x3mu"><tr><th>${esc(me.abbr)}</th><th></th><th>${esc(o.abbr)}</th></tr>${mu}</table></div>
      </div>
      <div>
        <div class="panel"><h3>HEAD TO HEAD</h3><p><b>${seriesTxt}</b></p>${meet ? `<table class="tbl">${meet}</table>` : ''}</div>
        <div class="panel"><h3>INJURY REPORT</h3><table class="tbl"><tr><th>${esc(me.abbr)}</th><th>${esc(o.abbr)}</th></tr><tr><td class="small">${injs(me)}</td><td class="small">${injs(o)}</td></tr></table></div>
        <div class="panel"><h3>YOUR UNIFORM</h3><div class="x3kits">${kits}</div><p class="small muted">AUTO wears throwbacks in rivalry games and color rush in the Championship Bowl. ${esc(o.abbr)} switch to their home colors if you wear white.</p></div>
        <div class="panel"><h3>GAME BALL</h3><div class="x3kits">${balls}</div><p class="small muted">Your ball choice sticks for every game until you change it.</p></div>
      </div>
    </div>
    <div class="x3go"><button class="btn" data-act="x3Sim">SIM GAME</button><button class="btn big" data-act="x3Kick">KICK OFF ▶</button></div>`;
  body.querySelectorAll('canvas[data-kit]').forEach(cv => x3KitPreview(cv, me, home, cv.dataset.kit === 'auto' ? x3AutoKit(home, rival, po) : cv.dataset.kit));
  body.querySelectorAll('canvas[data-ball]').forEach(cv => {
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 8, 4);
    window._x3BallPreview = cv.dataset.ball; window._x3BallTeam = me;
    try { drawBall(c, 4, 2, 0); } finally { window._x3BallPreview = null; window._x3BallTeam = null; }
  });
  if (!xOn('#x3pre')) screen('x3pre');
}
function x3AutoKit(home, rival, po) {
  let k = GSET.kit || 'auto';
  if (k === 'auto') k = po && LEAGUE.playoffs.round === PO_ROUNDS.length - 1 ? 'alt' : rival ? 'throwback' : 'std';
  if (k === 'home' || k === 'std') k = home ? 'home' : 'away';
  return k;
}
// apply the pregame choices (forecast, lighting, uniform) and the season's settings when a franchise game starts
const _x3StartMatch = startMatch;
startMatch = function (opts) {
  if (opts && opts.franchise && window.LEAGUE) {
    x3Apply();
    const P = window._x3Pre, g = x3Game();
    if (P && g && P.key === x3Key(g)) {
      opts.weather = P.weather; opts.light = P.light;
      if (P.kit && P.kit !== 'auto') {
        const us = opts.userSide || 'home', them = us === 'home' ? 'away' : 'home';
        opts.kits = { [us]: P.kit, [them]: P.kit === 'away' ? 'home' : them === 'home' ? 'home' : 'away' };
      }
    }
  } else x3Restore();
  return _x3StartMatch.apply(this, arguments);
};

// ---------------- help ----------------
const _x3ShowHelp = showHelp;
showHelp = function () {
  _x3ShowHelp();
  const h = $('#modal .help'); if (!h) return;
  h.insertAdjacentHTML('afterbegin', `<h3>FRANCHISE GAME DAY</h3>
  <p><b>Season settings:</b> before every franchise season you pick difficulty, quarter length, pass assist, fumbles, penalties and the rest. They stay locked until next season. Game speed, camera zoom, camera angle, screen shake and slow-mo can be changed any time.</p>
  <p><b>Game day:</b> PLAY GAME opens a pregame screen with the tale of the tape, the head-to-head series, key matchups, injuries and the forecast. Pick your uniform and the game ball there, then KICK OFF.</p>`);
};

// ---------------- clicks ----------------
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]'); if (!el) return;
  const d = el.dataset;
  const stop = () => { ev.stopPropagation(); ev.preventDefault(); };
  switch (d.act) {
    case 'playGame': stop(); if (x3NeedsSeason()) return x3SeasonModal(); x3Pregame(); break;
    case 'simGame': if (x3NeedsSeason()) { stop(); x3SeasonModal(); } break;
    case 'gset': if (window._x3Saved && window.LEAGUE && x3Lock().includes(d.k)) { stop(); toast('Locked for this season. Pick it again before next season.', true); } break;
    case 'x3Set': {
      stop(); let v = d.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (v !== '' && !isNaN(+v)) v = +v;
      window._x3Draft.vals[d.k] = v; x3SeasonModal(); break;
    }
    case 'x3LockIn': stop(); x3LockIn(); break;
    case 'x3Back': stop(); Hub.show(); break;
    case 'x3Kit': stop(); if (window._x3Pre) { window._x3Pre.kit = d.k; x3Pregame(); } break;
    case 'x3Ball': stop(); GSET.ball = d.k; saveGset(); x3Pregame(); break;
    case 'x3Kick': stop(); playFranchiseGame(); break;
    case 'x3Sim': stop(); Hub.tab = 'home'; Hub.show(); simFranchiseGame(); Hub.render(); break;
  }
}, true);
