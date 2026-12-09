// =====================================================================
// extras45: cloud saves for College Mode and Career Mode
// Signed-in players keep their 5 College Mode and 5 Career Mode slots in their online account
// (the mode_saves table, see ONLINE_SETUP.md). Same rules as franchise cloud saves:
//  - every save uploads a few seconds later
//  - signing in, the title screen and the slot pickers check the cloud: the newest copy of each slot wins
//  - a slot replaced by a newer copy keeps this device's copy as a backup
//  - deleting a slot deletes it everywhere
//  - the game you are playing right now is never replaced
// =====================================================================
'use strict';
const X45K = 'pixelGridiron.x45', X45_MODES = ['coach', 'career'], X45_SLOTS = 5;
const X45_NAME = { coach: 'College Mode', career: 'Career Mode' };
function x45State(uid) { const S = xLoad(X45K, null); return S && S.uid === uid ? S : { uid, del: {} }; }
function x45MetaOf(mode, n) { return ((x32Meta()[mode]) || {})[n] || null; }
function x45SetMetaRaw(mode, n, v) { const m = x32Meta(); m[mode] = m[mode] || {}; if (v) m[mode][n] = v; else delete m[mode][n]; LS.set(X32_META, JSON.stringify(m)); }
let _x45Busy = false, _x45Again = false, _x45Status = '', _x45Missing = false;

function x45Open(mode) {
  // the slot of the College or Career game on screen right now
  try { return !xOn('#title') && X30UI.mode === mode && (mode === 'career' ? window.X31C : X30UI.W) ? (X30UI.slot || 1) : 0; } catch (e) { return 0; }
}
function x45Err(e) {
  const m = String((e && e.message) || e);
  if (/mode_saves|schema cache|does not exist|\(404\)/i.test(m)) { _x45Missing = true; return 'The mode_saves table is not set up yet (see ONLINE_SETUP.md).'; }
  return m;
}
async function x45Sync(why) {
  await LS.ready;
  if (!x27On()) return;
  if (_x45Busy) { _x45Again = true; return; }
  _x45Busy = true; let pulled = 0, pushed = 0, removed = 0;
  try {
    const s = await x17Fresh(); if (!s) return;
    const S = x45State(s.id);
    const rows = await x17Api(`/rest/v1/mode_saves?select=mode,slot,saved,deleted&user_id=eq.${s.id}`) || [];
    _x45Missing = false;
    const R = {}; for (const r of rows) R[r.mode + '.' + r.slot] = r;
    for (const mode of X45_MODES) {
      const open = x45Open(mode);
      for (let n = 1; n <= X45_SLOTS; n++) {
        const id = mode + '.' + n, data = LS.get(x32Key(mode, n)), m = x45MetaOf(mode, n), r = R[id];
        let mine = data ? ((m && m.saved) || 0) : 0;
        const theirs = r ? +r.saved || 0 : 0;
        if (!data) {
          const gone = S.del[id] || 0;
          if (gone && (!r || theirs <= gone)) {
            if (r && !r.deleted) await x45Put(s, mode, n, { saved: gone, deleted: true, data: null, meta: null });
            delete S.del[id];
          } else if (r && !r.deleted) { if (await x45Pull(s, mode, n)) pulled++; delete S.del[id]; }
          continue;
        }
        delete S.del[id];
        if (!mine) { mine = Date.now(); x45SetMetaRaw(mode, n, Object.assign({}, m || {}, { saved: mine })); }
        if (r && r.deleted) {
          if (theirs > mine && open !== n) { x45Shelve(mode, n); removed++; }
          else { await x45Push(s, mode, n, mine); pushed++; }
        } else if (!r || mine > theirs) { await x45Push(s, mode, n, mine); pushed++; }
        else if (theirs > mine && open !== n) { if (await x45Pull(s, mode, n)) pulled++; }
      }
    }
    xSave(X45K, S);
    const here = X45_MODES.reduce((a, md) => a + [1, 2, 3, 4, 5].filter(n => LS.get(x32Key(md, n))).length, 0);
    _x45Status = `Synced ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · ${here} game${here === 1 ? '' : 's'} on this device`;
    if (pulled || removed) {
      x45Refresh();
      toast(pulled ? `Loaded ${pulled} College/Career save${pulled > 1 ? 's' : ''} from your account.` : 'A College/Career game deleted on another device was removed here (kept as a backup).');
    }
    if (why === 'manual') toast(pushed ? `Uploaded ${pushed} College/Career save${pushed > 1 ? 's' : ''}.` : 'College and Career saves are up to date.');
  } catch (e) {
    _x45Status = 'Not synced: ' + x45Err(e);
    if (why === 'manual' || why === 'signin') toast('College/Career cloud saves: ' + x45Err(e), true);
  } finally {
    _x45Busy = false;
    try { x45Badge(); } catch (e) { }
    if (_x45Again) { _x45Again = false; setTimeout(() => x45Sync(), 500); }
  }
}
async function x45Put(s, mode, n, body) {
  await x17Api('/rest/v1/mode_saves?on_conflict=user_id,mode,slot', { method: 'POST', body: Object.assign({ user_id: s.id, mode, slot: n }, body), prefer: 'resolution=merge-duplicates,return=minimal' });
}
async function x45Push(s, mode, n, saved) {
  let data = LS.get(x32Key(mode, n)); if (!data) return;
  if (!data.startsWith('gz:')) data = await gzEncode(data);
  await x45Put(s, mode, n, { saved, deleted: false, data, meta: x45MetaOf(mode, n) });
}
async function x45Pull(s, mode, n) {
  const r = (await x17Api(`/rest/v1/mode_saves?select=saved,meta,data&user_id=eq.${s.id}&mode=eq.${mode}&slot=eq.${n}`) || [])[0];
  if (!r || !r.data) return false;
  // refuse anything that isn't a real save of this mode
  let o = null; try { o = JSON.parse(await gzDecode(r.data)); } catch (e) { }
  if (!o || (mode === 'career' ? !(o.W && o.W.schools) : !(o.schools && o.coach))) return false;
  const key = x32Key(mode, n), cur = LS.get(key);
  if (cur && cur !== r.data) LS.set(key + '.bak', cur);
  if (!LS.set(key, r.data)) throw new Error('browser storage is full');
  x45SetMetaRaw(mode, n, Object.assign({}, r.meta || { t: 'SAVED GAME', s: '' }, { saved: +r.saved }));
  return true;
}
function x45Shelve(mode, n) {
  const key = x32Key(mode, n), cur = LS.get(key); if (cur) LS.set(key + '.bak', cur);
  LS.del(key); x45SetMetaRaw(mode, n, null);
}
function x45Refresh() {
  try { const h = $('#modal h2'); if (h && /SAVE SLOTS/.test(h.textContent)) x32Picker(/CAREER/.test(h.textContent) ? 'career' : 'coach', window._x32Pick || undefined); } catch (e) { }
}

// ---------- when to sync ----------
let _x45Timer = null;
function x45Soon(ms) { if (!x27On()) return; clearTimeout(_x45Timer); _x45Timer = setTimeout(() => x45Sync(), ms || 6000); }
const _x45Save = x30Save;
x30Save = function () { const r = _x45Save.apply(this, arguments); x45Soon(6000); return r; };
// a deleted slot is deleted everywhere (x32SetMeta(mode, n, null) only happens on delete)
const _x45SetMeta = x32SetMeta;
x32SetMeta = function (mode, n, v) {
  const r = _x45SetMeta.apply(this, arguments);
  if (!v) try { const s = x17Sess(); if (s && x17Cfg()) { const S = x45State(s.id); S.del[mode + '.' + n] = Date.now(); xSave(X45K, S); x45Soon(800); } } catch (e) { }
  return r;
};
const _x45Title = showTitle;
showTitle = function () { const r = _x45Title.apply(this, arguments); x45Soon(500); return r; };
const _x45In = x17SignIn;
x17SignIn = async function () { const s = await _x45In.apply(this, arguments); if (s) setTimeout(() => x45Sync('signin'), 1500); return s; };
const _x45Up = x17SignUp;
x17SignUp = async function () { const s = await _x45Up.apply(this, arguments); if (s) setTimeout(() => x45Sync('signin'), 1500); return s; };
setTimeout(() => x45Sync(), 4000);

// ---------- the slot pickers show the cloud status ----------
function x45Badge() {
  const el = $('#x45b'); if (!el) return;
  el.innerHTML = x27On()
    ? (_x45Missing ? `<span class="muted">Cloud saves for College and Career Mode aren't set up on the server yet.</span>`
      : `<span class="pos">✓ CLOUD SAVES ON</span> <span class="muted">${esc(_x45Busy ? 'Syncing...' : _x45Status || 'All 5 slots sync to your account.')}</span> <button class="btn xs" data-act="x45Now">SYNC NOW</button>`)
    : `<span class="muted">Sign in or make a free account to keep these games in your online account and play them on any device.</span> <button class="btn xs" data-act="x28Acct">SIGN IN</button>`;
}
const _x45Picker = x32Picker;
x32Picker = async function () {
  const r = await _x45Picker.apply(this, arguments);
  try {
    const h = $('#modal h2'); if (h && !$('#x45b')) { h.insertAdjacentHTML('afterend', '<p id="x45b" class="small x27b"></p>'); x45Badge(); }
    if (x27On() && !_x45Busy && !window._x45Quiet) { window._x45Quiet = true; setTimeout(() => { window._x45Quiet = false; }, 3000); x45Soon(300); }
  } catch (e) { }
  return r;
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act="x45Now"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.init(); SFX.click(); } catch (e) { }
  x45Sync('manual'); setTimeout(x45Badge, 50);
}, true);
