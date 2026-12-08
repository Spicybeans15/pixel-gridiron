// ===================== extras26: career stats and achievements that always stick =====================
// 1. Storage-full protection: classic-game replays used to fill the browser's storage to the brim,
//    after which career and achievement saves failed silently. Replays now give way to progress.
// 2. Franchise championships count toward your career titles however the title game went:
//    played, watched or simmed. Each franchise season counts once.
// 3. Lifetime franchise titles (every franchise, deleted ones too) feed the FRANCHISE TITLES board.
// 4. Signed-in players get their career record and achievements backed up to their online account,
//    and restored on any device they sign in on.
'use strict';

const X26K = 'pixelGridiron.x26';
const X26_KEEP = [XK.car, XK.ach, XK.daily, X26K, 'pixelGridiron.x16'];
const X26_CLASSIC_MAX = 450000; // characters of storage the classic-game replays may use

// ---------- 1. storage-full protection ----------
function x26TrySet(k, s) { try { localStorage.setItem(k, s); return true; } catch (e) { return false; } }
// drop the oldest classic replay to make room; replays are nice to have, progress is not optional
function x26MakeRoom() {
  let C; try { C = JSON.parse(localStorage.getItem(X16K.classic) || '[]') || []; } catch (e) { C = []; }
  if (!C.length) return false;
  C.pop();
  if (!C.length || !x26TrySet(X16K.classic, JSON.stringify(C))) { try { localStorage.removeItem(X16K.classic); } catch (e) { } }
  return true;
}
let _x26Warned = false;
function x26Warn() {
  if (_x26Warned) return; _x26Warned = true;
  setTimeout(() => { try { toast('Browser storage is full, so some progress could not save. Delete an old franchise slot, or make a free account (title screen, bottom right) to back up your stats online.', true); } catch (e) { } }, 500);
}
xSave = function (k, v) {
  const s = JSON.stringify(v);
  if (x26TrySet(k, s)) return true;
  if (k !== X16K.classic) while (x26MakeRoom()) if (x26TrySet(k, s)) return true;
  if (X26_KEEP.includes(k)) x26Warn();
  return false;
};
// franchise saves get the same treatment
const _x26LSset = LS.set;
LS.set = function (k, v) {
  if (LS_DB.db && LS_BIG(k)) return _x26LSset.call(LS, k, v); // big saves go to IndexedDB, which has room
  if (x26TrySet(k, v)) return true;
  while (x26MakeRoom()) if (x26TrySet(k, v)) return true;
  return _x26LSset.call(LS, k, v);
};
// replays stay within a fixed budget instead of filling whatever space is left
const _x26Classic = x16SaveClassic;
x16SaveClassic = function () {
  const r = _x26Classic.apply(this, arguments);
  try {
    let C = JSON.parse(localStorage.getItem(X16K.classic) || '[]') || [];
    let s = JSON.stringify(C);
    while (C.length > 1 && s.length > X26_CLASSIC_MAX) { C.pop(); s = JSON.stringify(C); }
    if (s.length > X26_CLASSIC_MAX) localStorage.removeItem(X16K.classic); else x26TrySet(X16K.classic, s);
  } catch (e) { }
  return r;
};

// ---------- 2 + 3. championships ----------
function x26State() {
  const S = Object.assign({ ft: null, done: {} }, xLoad(X26K, {}));
  if (S.ft == null) { // first run: start from what this device already knows
    let n = +xLoad('pixelGridiron.x25titles', 0) || 0;
    try { const m = slotsMeta(); let sum = 0; for (const k in m) sum += (m[k] && m[k].titles) || 0; n = Math.max(n, sum); } catch (e) { }
    S.ft = n; xSave(X26K, S);
  }
  return S;
}
function x26Lid(L) { if (!L.x26id) L.x26id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); return L.x26id; }
// count one franchise championship; a played title game already added to the career record itself
function x26Title(L, season, played) {
  const S = x26State(), key = x26Lid(L) + ':' + season;
  if (S.done[key]) return false;
  S.done[key] = 1; S.ft = (S.ft || 0) + 1; xSave(X26K, S);
  if (!played) {
    const c = xCareer(); c.titles++; xSave(XK.car, c);
    xUnlock('champ'); if (c.titles >= 3) xUnlock('dynasty');
  }
  x26Soon();
  return true;
}
const _x26Rec = xRecordGame;
xRecordGame = function () {
  const r = _x26Rec.apply(this, arguments);
  try {
    const L = window.LEAGUE, us = userSide();
    if (L && M.opts.franchise && M.opts.title && M.score[us] > M.score[other(us)]) x26Title(L, L.season, true);
  } catch (e) { console.warn(e); }
  x26Soon();
  return r;
};
const _x26Champ = recordChampion;
recordChampion = function (champ) {
  const r = _x26Champ.apply(this, arguments);
  try { const L = window.LEAGUE; if (L && champ === L.user) x26Title(L, L.season, false); } catch (e) { console.warn(e); }
  return r;
};
// the FRANCHISE TITLES board counts every title across every franchise
try {
  X25_MODES.titles[1] = () => { const v = x26State().ft; return v > 0 ? v : null; };
  X25_HOW.titles = 'Total championships won across all your franchises.';
} catch (e) { }

// ---------- 4. online backup for signed-in players ----------
function x26Pack() { return { car: xCareer(), ach: xAchGot(), ft: x26State().ft || 0, t: Date.now() }; }
// take whichever device has played more games, and keep every achievement and record from both
function x26Merge(b) {
  if (!b || !b.car) return false;
  let ch = false;
  const c = xCareer(), rc = b.car;
  if ((rc.g || 0) > c.g) { for (const k of ['g', 'w', 'l', 't', 'pf', 'pa', 'pyds', 'ryds', 'td', 'sacks', 'ints']) c[k] = rc[k] || 0; ch = true; }
  for (const k of ['titles', 'long', 'best', 'daily', 'practice']) if ((rc[k] || 0) > (c[k] || 0)) { c[k] = rc[k]; ch = true; }
  const a = xAchGot();
  for (const k in b.ach || {}) if (ACH_N[k] && !a[k]) { a[k] = b.ach[k]; ch = true; }
  const S = x26State();
  if ((b.ft || 0) > (S.ft || 0)) { S.ft = b.ft; ch = true; }
  if (ch) { xSave(XK.car, c); xSave(XK.ach, a); xSave(X26K, S); }
  return ch;
}
const x26Same = (b, p) => !!b && !!b.car && JSON.stringify([b.car, b.ach, b.ft]) === JSON.stringify([p.car, p.ach, p.ft]);
let _x26Busy = false, _x26Timer = null;
async function x26Cloud() {
  if (_x26Busy || !x17Cfg() || !x17Sess()) return;
  _x26Busy = true;
  try {
    const s = await x17Fresh(); if (!s) return;
    const u = await x17Api('/auth/v1/user');
    const remote = u && u.user_metadata && u.user_metadata.pg;
    if (x26Merge(remote)) { try { xTitleInfo(); } catch (e) { } }
    const p = x26Pack();
    if (!x26Same(remote, p)) await x17Api('/auth/v1/user', { method: 'PUT', body: { data: { pg: p, name: s.name } } });
    try { x25Sync(true); } catch (e) { }
  } catch (e) { console.warn('stats backup', e); }
  finally { _x26Busy = false; }
}
function x26Soon() { clearTimeout(_x26Timer); _x26Timer = setTimeout(x26Cloud, 3000); }
const _x26In = x17SignIn;
x17SignIn = async function () { const s = await _x26In.apply(this, arguments); if (s) setTimeout(x26Cloud, 600); return s; };
const _x26Up = x17SignUp;
x17SignUp = async function () { const s = await _x26Up.apply(this, arguments); if (s) setTimeout(x26Cloud, 600); return s; };
setTimeout(x26Cloud, 2500);

// the trophy room says where your stats live
const _x26Trophy = xTrophyRoom;
xTrophyRoom = function () {
  _x26Trophy.apply(this, arguments);
  try {
    const p = $('#modal .small.muted'); if (!p) return;
    const S = x26State();
    p.insertAdjacentHTML('afterend', `<p class="small">FRANCHISE TITLES (ALL FRANCHISES): <b>${S.ft || 0}</b> · ${x17Cfg() && x17Sess() ? '<span class="pos">✓ Backed up to your online account</span>' : '<span class="muted">Make a free account (title screen, bottom right) to back these up online.</span>'}</p>`);
  } catch (e) { }
};
