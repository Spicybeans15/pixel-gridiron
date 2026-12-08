// ===================== extras25: online leaderboards for every arcade mode =====================
// The daily challenge board (extras17) gets tabs for Red Zone Rush, Hail Mary, the two-minute drill,
// the kicking challenge, QB accuracy, the 40-yard dash and franchise titles.
// Each board keeps one all-time best per player in the arcade_scores table (see ONLINE_SETUP.md).
// Signing in, accounts and requests all go through extras17 (x17Api, x17Fresh).
'use strict';

const X25K = { posted: 'pixelGridiron.x25posted', titles: 'pixelGridiron.x25titles' };
// id: [tab label, local best getter, display, lower is better]
const X25_MODES = {
  rz: ['RED ZONE RUSH', () => { const v = x5Load('x20rz', { best: 0 }).best; return v > 0 ? v : null; }, v => v + ' PTS'],
  hail: ['HAIL MARY', () => { const v = x5Load('x20hail', { best: 0 }).best; return v > 0 ? v : null; }, v => 'STREAK ' + v],
  drill: ['TWO-MINUTE DRILL', () => { const v = x5Load('x5drill', { best: 0 }).best; return v > 0 ? v : null; }, v => (+v).toLocaleString() + ' PTS'],
  kick: ['KICKING', () => { const v = x5Load('x5kick', { long: 0 }).long; return v > 0 ? v : null; }, v => v + ' YD FG'],
  qb: ['QB ACCURACY', () => { try { const v = x16S().skills.qb; return v != null && v > 0 ? v : null; } catch (e) { return null; } }, v => v + ' PTS'],
  dash: ['40-YARD DASH', () => { try { const v = x16S().skills.dash; return v ? Math.round(v * 100) : null; } catch (e) { return null; } }, v => (v / 100).toFixed(2) + 's', true],
  titles: ['FRANCHISE TITLES', () => { x25NoteTitles(); const v = xLoad(X25K.titles, 0); return v > 0 ? v : null; }, v => v + (v === 1 ? ' TITLE' : ' TITLES')],
};
const X25_HOW = {
  rz: 'Most points in one Red Zone Rush (3:00 at their 20).',
  hail: 'Longest Hail Mary win streak.',
  drill: 'Best two-minute drill score. Win fast for more points.',
  kick: 'Longest field goal made in the kicking challenge.',
  qb: 'Best QB accuracy score (out of 20).',
  dash: 'Fastest 40-yard dash.',
  titles: 'Most championships won with one franchise.',
};
let X25_TAB = 'daily';

// franchise titles: remember the most won with any franchise played on this device
function x25NoteTitles() {
  try {
    const L = window.LEAGUE; if (!L || !L.champions) return;
    const n = L.champions.filter(c => c.team === L.user).length;
    if (n > xLoad(X25K.titles, 0)) xSave(X25K.titles, n);
  } catch (e) { }
}

// ---------- posting ----------
function x25Posted(uid) { const P = xLoad(X25K.posted, null); return P && P.uid === uid ? P : { uid, m: {} }; }
const x25Better = (k, a, b) => b == null || (X25_MODES[k][3] ? a < b : a > b);
let _x25Busy = false;
async function x25Sync(quiet) {
  if (_x25Busy || !x17Cfg() || !x17Sess()) return 0;
  _x25Busy = true;
  let n = 0;
  try {
    const s = await x17Fresh(); if (!s) return 0;
    const P = x25Posted(s.id);
    const todo = Object.keys(X25_MODES).map(k => [k, X25_MODES[k][1]()]).filter(([k, v]) => v != null && x25Better(k, v, P.m[k]));
    if (!todo.length) return 0;
    const mine = await x17Api(`/rest/v1/arcade_scores?user_id=eq.${s.id}&select=mode,score`) || [];
    const have = {}; for (const r of mine) have[r.mode] = r.score;
    for (const [k, v] of todo) {
      if (have[k] == null) await x17Api('/rest/v1/arcade_scores', { method: 'POST', body: { user_id: s.id, mode: k, name: s.name, score: v }, prefer: 'return=minimal' });
      else if (x25Better(k, v, have[k])) await x17Api(`/rest/v1/arcade_scores?user_id=eq.${s.id}&mode=eq.${k}`, { method: 'PATCH', body: { name: s.name, score: v }, prefer: 'return=minimal' });
      else { P.m[k] = have[k]; continue; }
      P.m[k] = v; n++;
    }
    xSave(X25K.posted, P);
    if (n && !quiet) toast(`Posted ${n} new best${n > 1 ? 's' : ''} to the leaderboards!`);
    else if (n) setTimeout(() => { try { toast(`NEW ONLINE BEST POSTED`); } catch (e) { } }, 300);
  } catch (e) { if (!quiet) toast(e.message, true); }
  finally { _x25Busy = false; }
  return n;
}
async function x25Top(k) {
  const ord = X25_MODES[k][3] ? 'score.asc' : 'score.desc';
  return await x17Api(`/rest/v1/arcade_scores?mode=eq.${k}&select=name,score,user_id&order=${ord},created_at.asc&limit=25`, { auth: false }) || [];
}

// ---------- the board, with a tab for each mode ----------
function x25Tabs() {
  return `<div class="filters x25tabs">${[['daily', 'DAILY']].concat(Object.keys(X25_MODES).map(k => [k, X25_MODES[k][0]])).map(([k, n]) =>
    `<button class="pchip ${X25_TAB === k ? 'on' : ''}" data-act="x25Tab" data-t="${k}">${n}</button>`).join('')}</div>`;
}
// the daily board (drawn by extras17) gets the tab row as soon as it opens
const _x25Modal = modal;
modal = function (html) {
  if (typeof html === 'string' && /^<h2>🌐 LEADERBOARD/.test(html) && !/x25tabs/.test(html)) {
    const i = html.indexOf('</h2>') + 5;
    arguments[0] = html.slice(0, i) + x25Tabs() + html.slice(i);
  }
  return _x25Modal.apply(this, arguments);
};
const _x25Board = x17Board;
x17Board = async function (msg) {
  if (X25_TAB === 'daily') return _x25Board.apply(this, arguments);
  const k = X25_TAB, Md = X25_MODES[k], C = x17Cfg();
  const local = Md[1]();
  const top = `<h2>LEADERBOARD · ${Md[0]}</h2>${x25Tabs()}${msg ? `<p class="${msg.bad ? 'neg' : 'pos'}">${esc(msg.t)}</p>` : ''}
    <p class="small">${X25_HOW[k]} Your best on this device: <b>${local != null ? Md[2](local) : 'none yet'}</b></p>`;
  if (!C) {
    modal(`${top}<p class="warn">The online leaderboard isn't connected yet.</p><p class="small muted">Whoever runs this copy of the game can turn it on by following ONLINE_SETUP.md (a free Supabase project, about 10 minutes).</p>
      <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
    return;
  }
  const s = await x17Fresh();
  const acct = s
    ? `<p class="small">Signed in as <b>${esc(s.name)}</b> <button class="btn xs" data-act="x17Out">SIGN OUT</button> <span class="muted">Your new bests post automatically.</span></p>`
    : `<p class="small">Sign in on the <button class="pchip" data-act="x25Tab" data-t="daily">DAILY</button> tab (or create a free account there) to post your bests to every board.</p>`;
  modal(`${top}${acct}<div id="x17List"><p class="muted">Loading scores...</p></div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
  try {
    if (s) await x25Sync(true);
    const rows = await x25Top(k), el = $('#x17List'); if (!el || X25_TAB !== k) return;
    const mine = s && rows.findIndex(r => r.user_id === s.id);
    el.innerHTML = rows.length ? `<table class="tbl"><tr><th>#</th><th>PLAYER</th><th>BEST</th></tr>${rows.map((r, i) => `<tr class="${s && r.user_id === s.id ? 'me' : ''}"><td>${i + 1}</td><td>${esc(r.name)}</td><td><b>${esc(Md[2](+r.score))}</b></td></tr>`).join('')}</table>
      ${s && mine < 0 && local != null ? `<p class="small muted">You're not in the top 25 yet. Keep at it!</p>` : ''}`
      : '<p class="muted">No scores on this board yet. Be the first!</p>';
  } catch (e) { const el = $('#x17List'); if (el) el.innerHTML = `<p class="neg">Couldn't load the leaderboard: ${esc(e.message)}</p>`; }
};

// ---------- when to post: after games, skills runs, sign-in, and visits to the arcade ----------
const _x25End = endGame;
endGame = function () {
  const r = _x25End.apply(this, arguments);
  try { x25NoteTitles(); if (x17Cfg() && x17Sess()) setTimeout(() => x25Sync(true), 2500); } catch (e) { }
  return r;
};
const _x25SkDone = x16SkDone;
x16SkDone = function () {
  const r = _x25SkDone.apply(this, arguments);
  try { if (x17Cfg() && x17Sess()) setTimeout(() => x25Sync(true), 800); } catch (e) { }
  return r;
};
const _x25Arc = x5ArcadeModal;
x5ArcadeModal = function () {
  const r = _x25Arc.apply(this, arguments);
  try {
    const sm = $('#modal [data-act="x17Board"] small'); if (sm) sm.textContent = 'Online boards for the daily challenge and every arcade mode.';
    if (x17Cfg() && x17Sess()) x25Sync(true);
  } catch (e) { }
  return r;
};
// signing in (or creating an account) posts everything already earned on this device
const _x25SignIn = x17SignIn;
x17SignIn = async function () { const s = await _x25SignIn.apply(this, arguments); if (s) setTimeout(() => x25Sync(false), 300); return s; };
const _x25SignUp = x17SignUp;
x17SignUp = async function () { const s = await _x25SignUp.apply(this, arguments); if (s) setTimeout(() => x25Sync(false), 300); return s; };

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act="x25Tab"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.init(); SFX.click(); } catch (e) { }
  X25_TAB = b.dataset.t; x17Board();
}, true);
(function () {
  const st = document.createElement('style');
  st.textContent = '.x25tabs{flex-wrap:wrap;gap:4px;margin:4px 0 8px}.x25tabs .pchip{font-size:7px}';
  document.head.appendChild(st);
})();
