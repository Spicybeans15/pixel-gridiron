// ===================== extras27: cloud saves for franchises =====================
// Signed-in players keep their 3 franchise slots in their online account (the franchise_saves table,
// see ONLINE_SETUP.md), so the same franchises load on any device they sign in on.
//  - every autosave uploads a few seconds later
//  - signing in, the title screen and the SAVES screen check the cloud: the newest copy of each slot wins
//  - a slot that gets replaced by a newer copy keeps the old one as its backup (RESTORE BACKUP)
//  - deleting a slot deletes it everywhere
'use strict';

const X27K = 'pixelGridiron.x27';
const x27On = () => !!(x17Cfg() && x17Sess());
function x27State(uid) { const S = xLoad(X27K, null); return S && S.uid === uid ? S : { uid, del: {} }; }
function x27Meta() { return slotsMeta(); }
function x27SetMeta(n, meta) { const m = slotsMeta(); if (meta) m[n] = meta; else delete m[n]; LS.set(SLOT_META, JSON.stringify(m)); }

let _x27Busy = false, _x27Again = false, _x27Status = '', _x27Quiet = false;
// one pass over all three slots
// the online table holds slots 1-3; slots 4 and up stay on this device
const X27_CLOUD = 3;
async function x27Sync(why) {
  await LS.ready;
  if (!x27On()) return;
  if (_x27Busy) { _x27Again = true; return; }
  _x27Busy = true; let pulled = 0, pushed = 0, removed = 0;
  try {
    const s = await x17Fresh(); if (!s) return;
    const S = x27State(s.id);
    const rows = await x17Api(`/rest/v1/franchise_saves?select=slot,saved,deleted&user_id=eq.${s.id}`) || [];
    const R = {}; for (const r of rows) R[r.slot] = r;
    // never replace the franchise you're in the middle of; on the title screen nothing is open
    const L = window.LEAGUE, open = !xOn('#title') && L ? L.slot : 0;
    for (let n = 1; n <= X27_CLOUD; n++) {
      const data = LS.get(slotKey(n)), m = x27Meta()[n], r = R[n];
      let mine = data ? ((m && m.saved) || 0) : 0;
      const theirs = r ? +r.saved || 0 : 0;
      if (!data) {
        const gone = S.del[n] || 0;
        if (gone && (!r || theirs <= gone)) { // deleted here: delete it in the cloud too
          if (r && !r.deleted) await x27Put(s, n, { saved: gone, deleted: true, data: null, meta: null });
          delete S.del[n];
        } else if (r && !r.deleted) { await x27Pull(s, n); pulled++; delete S.del[n]; }
        continue;
      }
      delete S.del[n];
      if (!mine) { mine = Date.now(); x27SetMeta(n, Object.assign({}, m || {}, { saved: mine })); } // older saves without a time
      if (r && r.deleted) {
        if (theirs > mine && open !== n) { x27Shelve(n); removed++; } // deleted on another device after this one last played it
        else { await x27Push(s, n, mine); pushed++; }
      } else if (!r || mine > theirs) { await x27Push(s, n, mine); pushed++; }
      else if (theirs > mine && open !== n) { await x27Pull(s, n); pulled++; }
    }
    xSave(X27K, S);
    const here = slotNums().filter(n => n <= X27_CLOUD && LS.get(slotKey(n))).length;
    const acct = (await x17Api(`/rest/v1/franchise_saves?select=slot&deleted=eq.false&user_id=eq.${s.id}`) || []).length;
    const fr = k => k + (k === 1 ? ' franchise' : ' franchises');
    _x27Status = `Synced ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · ${fr(here)} on this device · ${fr(acct)} in your account`;
    if (pulled || removed) {
      try { $('#btnContinue').style.display = hasSave() ? '' : 'none'; } catch (e) { }
      if (xOn('#title') && $('#modal .slots')) { _x27Quiet = true; savesModal(); _x27Quiet = false; }
      toast(pulled ? `Loaded ${pulled} franchise save${pulled > 1 ? 's' : ''} from your account.` : 'A franchise deleted on another device was removed here (kept as a backup).');
    }
    if (why === 'manual') toast(pushed ? `Uploaded ${pushed} franchise${pushed > 1 ? 's' : ''} to your account.` : pulled ? 'Cloud saves are up to date.'
      : here ? 'Everything was already in sync.' : acct ? 'Everything was already in sync.' : 'No franchises on this device or in your account yet. Sign in where you play your franchise and press SYNC NOW there.');
  } catch (e) {
    _x27Status = 'Not synced: ' + e.message;
    if (why === 'manual' || why === 'signin') toast('Cloud saves: ' + e.message, true);
  } finally {
    _x27Busy = false;
    try { x27Badge(); } catch (e) { }
    if (_x27Again) { _x27Again = false; setTimeout(() => x27Sync(), 500); }
  }
}
async function x27Put(s, n, body) {
  await x17Api('/rest/v1/franchise_saves?on_conflict=user_id,slot', { method: 'POST', body: Object.assign({ user_id: s.id, slot: n }, body), prefer: 'resolution=merge-duplicates,return=minimal' });
}
async function x27Push(s, n, saved) {
  let data = LS.get(slotKey(n)); if (!data) return;
  if (!data.startsWith('gz:')) data = await gzEncode(data);
  await x27Put(s, n, { saved, deleted: false, data, meta: x27Meta()[n] || null });
}
async function x27Pull(s, n) {
  const r = (await x17Api(`/rest/v1/franchise_saves?select=saved,meta,data&user_id=eq.${s.id}&slot=eq.${n}`) || [])[0];
  if (!r || !r.data) return;
  await parseSave(r.data); // refuse anything that isn't a real save
  const cur = LS.get(slotKey(n));
  if (cur && cur !== r.data) LS.set(bakKey(n), cur); // keep this device's copy as the slot's backup
  if (!LS.set(slotKey(n), r.data)) throw new Error('browser storage is full');
  x27SetMeta(n, Object.assign({}, r.meta || { legacy: true }, { saved: +r.saved, bak: cur ? Date.now() : undefined }));
}
// a slot deleted on another device: move it to the backup instead of erasing it
function x27Shelve(n) {
  const cur = LS.get(slotKey(n)); if (cur) LS.set(bakKey(n), cur);
  LS.del(slotKey(n)); x27SetMeta(n, null);
}

// ---------- when to sync ----------
let _x27Timer = null;
function x27Soon(ms) { if (!x27On()) return; clearTimeout(_x27Timer); _x27Timer = setTimeout(() => x27Sync(), ms || 6000); }
const _x27Save = saveLeague;
saveLeague = function () { const r = _x27Save.apply(this, arguments); x27Soon(6000); return r; };
const _x27Del = deleteSlot;
deleteSlot = function (n) {
  const r = _x27Del.apply(this, arguments);
  try { const s = x17Sess(); if (s && x17Cfg()) { const S = x27State(s.id); S.del[n] = Date.now(); xSave(X27K, S); x27Soon(800); } } catch (e) { }
  return r;
};
const _x27Imp = importSave;
importSave = async function () { const r = await _x27Imp.apply(this, arguments); x27Soon(800); return r; };
const _x27Title = showTitle;
showTitle = function () { const r = _x27Title.apply(this, arguments); x27Soon(400); return r; };
const _x27In = x17SignIn;
x17SignIn = async function () { const s = await _x27In.apply(this, arguments); if (s) setTimeout(() => x27Sync('signin'), 900); return s; };
const _x27Up = x17SignUp;
x17SignUp = async function () { const s = await _x27Up.apply(this, arguments); if (s) setTimeout(() => x27Sync('signin'), 900); return s; };
setTimeout(() => x27Sync(), 3000);

// ---------- the SAVES screen shows the cloud status ----------
function x27Badge() {
  const el = $('#x27b'); if (!el) return;
  el.innerHTML = x27On()
    ? `<span class="pos">✓ CLOUD SAVES ON</span> <span class="muted">${esc(_x27Busy ? 'Syncing...' : _x27Status || 'Franchise slots 1-3 sync to your account. Slots 4-10 stay on this device.')}</span> <button class="btn xs" data-act="x27Now">SYNC NOW</button>`
    : `<span class="muted">Sign in or make a free account to keep these franchises in your online account and play them on any device.</span> <button class="btn xs" data-act="x28Acct">SIGN IN</button>`;
}
const _x27Saves = savesModal;
savesModal = function () {
  const r = _x27Saves.apply(this, arguments);
  try {
    const h = $('#modal h2'); if (h && !$('#x27b')) { h.insertAdjacentHTML('afterend', '<p id="x27b" class="small x27b"></p>'); x27Badge(); }
    if (x27On() && !_x27Busy && !_x27Quiet && !arguments.length) x27Soon(300);
  } catch (e) { }
  return r;
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act="x27Now"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.init(); SFX.click(); } catch (e) { }
  x27Sync('manual'); setTimeout(x27Badge, 50);
}, true);
(function () { const st = document.createElement('style'); st.textContent = '.x27b{margin:2px 0 8px}'; document.head.appendChild(st); })();
