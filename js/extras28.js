// ===================== extras28: the account button on the title screen =====================
// A big pixel-art account button in the bottom-right corner. Signed out it says CREATE ACCOUNT and
// opens the sign-up form; signed in it says LEADERBOARD. The arcade's leaderboard card goes away.
'use strict';

// a 16x16 pixel-art "person in a circle", drawn once as crisp SVG squares
function x28Icon() {
  const px = [];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const cx = x + 0.5, cy = y + 0.5;
    const ring = Math.hypot(cx - 8, cy - 8);
    if (ring > 7.6) continue;
    const head = Math.hypot(cx - 8, cy - 6.2) < 2.7;
    const body = cy > 10.4 && Math.hypot(cx - 8, cy - 15.6) < 5.4;
    const edge = ring > 6.6;
    px.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${edge ? '#000000' : head || body ? '#ffd000' : '#1b1733'}"/>`);
  }
  return `<svg class="x28ic" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${px.join('')}</svg>`;
}
function x28Refresh() {
  const b = document.querySelector('.x28acct'); if (!b) return;
  const on = !!(x17Cfg() && x17Sess()), s = on ? x17Sess() : null;
  b.querySelector('.x28t').textContent = on ? 'LEADERBOARD' : 'CREATE ACCOUNT';
  b.querySelector('.x28s').textContent = on ? (s.name || 'SIGNED IN') : 'SAVE ONLINE · RANK UP';
  b.title = on ? 'Online leaderboards' : 'Make a free account: online leaderboards and cloud saves';
}
(function () {
  const t = document.getElementById('title'); if (!t) return;
  t.insertAdjacentHTML('afterbegin', `<button class="btn x28acct" data-act="x28Acct">${x28Icon()}<span class="x28w"><b class="x28t"></b><small class="x28s"></small></span></button>`);
  const st = document.createElement('style');
  st.textContent = `.btn.x28acct,.btn.x28acct:active{position:absolute;top:auto;bottom:14px;right:12px;z-index:5;display:flex;align-items:center;gap:8px;padding:7px 12px 7px 8px;text-align:left}
  .btn.x28acct:active{transform:translateY(3px)}
  .x28ic{width:38px;height:38px;flex:none;image-rendering:pixelated}
  .x28w{display:flex;flex-direction:column;gap:3px}.x28t{font-size:11px}.x28s{font-size:7px;opacity:.8;text-transform:uppercase}`;
  document.head.appendChild(st);
  x28Refresh();
})();
// keep the label right when signing in or out
const _x28Sess = x17SetSess;
x17SetSess = function () { const r = _x28Sess.apply(this, arguments); try { x28Refresh(); } catch (e) { } return r; };
const _x28Title = showTitle;
showTitle = function () { const r = _x28Title.apply(this, arguments); try { x28Refresh(); } catch (e) { } return r; };

// the leaderboard now lives on the title screen, not in the arcade
const _x28Arc = x5ArcadeModal;
x5ArcadeModal = function () {
  const r = _x28Arc.apply(this, arguments);
  try { const c = $('#modal .x20arc[data-act="x17Board"]'); if (c) c.remove(); } catch (e) { }
  return r;
};

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act="x28Acct"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.init(); SFX.click(); } catch (e) { }
  if (!x17Sess()) { X17_TAB = 'up'; try { X25_TAB = 'daily'; } catch (e) { } }
  x17Board();
}, true);
