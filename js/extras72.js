// =====================================================================
// extras72: Phase C1, fewer clicks
// - CONTINUE on the title screen resumes the most recently played mode (Franchise, Commissioner, Career, College)
// - Enter fires a window's main button (ESC already closes it)
// - hold TAB to run at 3x during CPU possessions, kickoffs and replays
// - G calls your last play again; the last 3 calls sit on the play-call screen
// - number keys 1-9 jump to hub tabs; / or Ctrl+K opens a jump list
// =====================================================================
'use strict';
const X72K = 'pixelGridiron.x72last';
let _x72Last;
function x72LastSave() { if (_x72Last === undefined) _x72Last = xLoad(X72K, null); return _x72Last || null; }
function x72SetLast(mode, slot) { _x72Last = { mode, slot: slot || null, at: Date.now() }; xSave(X72K, _x72Last); }
const X72_NAMES = { franchise: 'FRANCHISE', commish: 'COMMISSIONER', career: 'CAREER', college: 'COLLEGE' };
const _x72SaveL = saveLeague;
saveLeague = function () { try { const L = window.LEAGUE; if (L && L.teams) x72SetLast(L.commish ? 'commish' : 'franchise', L.slot || 1); } catch (e) { } return _x72SaveL.apply(this, arguments); };
const _x72Save30 = x30Save;
x30Save = function () { try { x72SetLast(X30UI.mode === 'career' ? 'career' : 'college'); } catch (e) { } return _x72Save30.apply(this, arguments); };
const X72_OPEN = {
  franchise: L => playSlot(L.slot || 1),
  commish: L => playSlot(L.slot || 1),
  career: () => x72Enter(x31Enter, 'x31Cont'),
  college: () => x72Enter(x30Enter, 'x30Cont'),
};
async function x72Enter(fn, act) {
  await fn();
  await new Promise(r => setTimeout(r, 30));
  const b = document.querySelector(`#modal [data-act="${act}"]`); if (b) b.click();
}
function x72Continue() {
  const L = x72LastSave(); if (!L || !X72_OPEN[L.mode]) return false;
  try { X72_OPEN[L.mode](L); } catch (e) { console.warn('x72 continue', e); return false; }
  return true;
}
function x72TitleBtn() {
  try {
    const L = x72LastSave(), host = document.querySelector('#btnContinue'); if (!host) return;
    let b = document.querySelector('#x72cont');
    if (!L || !X72_NAMES[L.mode]) { if (b) b.remove(); return; }
    if (!b) { host.insertAdjacentHTML('beforebegin', '<button class="btn big" id="x72cont" data-act="x72Cont"></button>'); b = document.querySelector('#x72cont'); }
    b.textContent = `CONTINUE ▶ ${X72_NAMES[L.mode]}`;
  } catch (e) { }
}
if (typeof showTitle === 'function') { const _x72Title = showTitle; showTitle = function () { const r = _x72Title.apply(this, arguments); x72TitleBtn(); return r; }; }
setTimeout(x72TitleBtn, 400);

// ---------------------------------------------------------------------
// Enter fires the main button of an open window
// ---------------------------------------------------------------------
function x72MainBtn(box) { if (box.querySelector('[data-act="yes"], .btn.danger')) return null; return box.querySelector('.btn.big:not([disabled])') || box.querySelector('.btn:not([disabled])'); }
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.repeat) return;
  const m = document.querySelector('#modal.on'); if (!m) return;
  const tag = (document.activeElement && document.activeElement.tagName) || '';
  if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(tag)) return;
  if (M && M.x68b) return; // the 2P blind board uses its own keys
  const b = x72MainBtn(m); if (!b) return;
  e.preventDefault(); b.click();
});

// ---------------------------------------------------------------------
// hold TAB to fast-forward
// ---------------------------------------------------------------------
let x72Tab = false;
window.addEventListener('keydown', e => { if (e.key === 'Tab' && M && M._loop && !M.x5two) { x72Tab = true; e.preventDefault(); } }, true);
window.addEventListener('keyup', e => { if (e.key === 'Tab') x72Tab = false; }, true);
window.addEventListener('blur', () => { x72Tab = false; });
function x72FastOk() {
  if (!x72Tab || !M || M.x5two || M.phase === 'final') return false;
  if (M.replay) return true;
  if (M.play && M.play.kick) return true;
  return M.phase === 'live' && M.poss !== userSide();
}
const _x72Update = update;
update = function (dt) {
  if (x72FastOk()) { _x72Update.call(this, dt); if (x72FastOk()) _x72Update.call(this, dt); }
  return _x72Update.apply(this, arguments);
};

// ---------------------------------------------------------------------
// G: same play again; the last 3 calls as quick picks
// ---------------------------------------------------------------------
let X72_RECENT = [];
function x72Recent() { return X72_RECENT.map(x => x.n); }
const _x72Call = callPlay;
callPlay = function (choice) {
  try {
    if (choice && typeof choice === 'object' && choice.n && M && M.poss === userSide() && !M.x5two && OFF_PLAYBOOKS[M.T[userSide()].offPB] && OFF_PLAYBOOKS[M.T[userSide()].offPB].plays.includes(choice)) {
      X72_RECENT = [choice].concat(X72_RECENT.filter(x => x.n !== choice.n)).slice(0, 3);
    }
  } catch (e) { }
  return _x72Call.apply(this, arguments);
};
function x72PcOpen() { const pc = document.querySelector('#pc'); return !!(pc && pc.classList.contains('on')); }
function x72Again() {
  if (!M || M.x5two || M.phase !== 'playcall' || M.poss !== userSide() || !M.lastOp || !x72PcOpen() || document.querySelector('#pc .fourth')) return false;
  try { GameUI.hidePlaycall(); } catch (e) { }
  callPlay(M.lastOp);
  return true;
}
window.addEventListener('keydown', e => {
  if ((e.key === 'g' || e.key === 'G') && !e.repeat && !document.querySelector('#modal.on') && M && M._loop && !M.x5two) {
    if (x72Again()) { e.preventDefault(); e.stopImmediatePropagation(); }
  }
}, true);
const _x72ShowPC = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  _x72ShowPC.apply(this, arguments);
  try {
    const pc = document.querySelector('#pc');
    if (!pc || M.x5two || M.poss !== userSide() || pc.querySelector('.fourth') || pc.querySelector('.x72rec')) return;
    const pb = OFF_PLAYBOOKS[M.T[userSide()].offPB], list = X72_RECENT.filter(x => pb && pb.plays.includes(x));
    if (!list.length) return;
    const bt = pc.querySelector('.pc-btns');
    const html = `<div class="x72rec small">RECENT: ${list.map((x, i) => `<button class="btn xs" data-act="x72Re" data-n="${esc(x.n)}">${esc(x.n)}</button>`).join(' ')} <span class="muted">G = SAME PLAY</span></div>`;
    if (bt) bt.insertAdjacentHTML('beforebegin', html); else pc.insertAdjacentHTML('beforeend', html);
  } catch (e) { }
};

// ---------------------------------------------------------------------
// hub: number keys and the jump list
// ---------------------------------------------------------------------
function x72HubOn() { const h = document.querySelector('#hub'); return !!(h && h.classList.contains('on') && !(M && M._loop)); }
function x72Typing() { const t = (document.activeElement && document.activeElement.tagName) || ''; return /INPUT|TEXTAREA|SELECT/.test(t); }
function x72Tabs() { return Array.from(document.querySelectorAll('#hubNav .tab')); }
function x72Jump() {
  const tabs = x72Tabs().map(b => ({ n: b.textContent.replace(/^\d\s*/, '').trim(), b }));
  modal(`<h2>JUMP TO</h2><input id="x72q" placeholder="type a screen, like DEPTH or TRADE" autocomplete="off" style="width:100%">
    <div id="x72list" class="x72list">${tabs.map((t, i) => `<div class="x72item" data-i="${i}">${esc(t.n)}</div>`).join('')}</div>`, true);
  window._x72tabs = tabs;
  const q = document.querySelector('#x72q'); if (q) q.focus();
}
function x72JumpMatches(s) { s = String(s || '').trim().toUpperCase(); return (window._x72tabs || []).filter(t => !s || t.n.toUpperCase().includes(s)); }
document.addEventListener('input', e => {
  if (!e.target || e.target.id !== 'x72q') return;
  const m = x72JumpMatches(e.target.value), el = document.querySelector('#x72list');
  if (el) el.innerHTML = m.map(t => `<div class="x72item">${esc(t.n)}</div>`).join('') || '<p class="small muted">No match.</p>';
});
document.addEventListener('keydown', e => {
  if (e.target && e.target.id === 'x72q' && e.key === 'Enter') { const m = x72JumpMatches(e.target.value)[0]; e.preventDefault(); closeModal(); if (m) m.b.click(); return; }
  if (!x72HubOn() || x72Typing()) return;
  if (document.querySelector('#modal.on')) return;
  if (e.key === '/' || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) { e.preventDefault(); x72Jump(); return; }
  if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) {
    const b = x72Tabs()[+e.key - 1]; if (b) { e.preventDefault(); b.click(); }
  }
});
const _x72HubRender = Hub.render;
Hub.render = function () {
  const r = _x72HubRender.apply(this, arguments);
  try { x72Tabs().forEach((b, i) => { if (i < 9 && !b.querySelector('.x72k')) b.insertAdjacentHTML('afterbegin', `<small class="x72k">${i + 1}</small>`); }); } catch (e) { }
  return r;
};
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('[data-act="x72Cont"],[data-act="x72Re"]'); if (!b) return;
  e.stopPropagation();
  if (b.dataset.act === 'x72Cont') x72Continue();
  else { const pb = M && OFF_PLAYBOOKS[M.T[userSide()].offPB], p = pb && pb.plays.find(x => x.n === b.dataset.n); if (p && M && M.phase === 'playcall') { GameUI.hidePlaycall(); callPlay(p); } }
}, true);
(function () {
  const st = document.createElement('style');
  st.textContent = '.x72k{opacity:.55;font-size:9px;margin-right:4px}.x72rec{margin:6px 0;text-align:center}.x72item{padding:4px 6px;border-bottom:1px solid rgba(255,255,255,.08)}.x72item:first-child{background:rgba(255,208,0,.12)}';
  document.head.appendChild(st);
})();
