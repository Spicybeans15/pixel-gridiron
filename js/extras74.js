// =====================================================================
// extras74: Phase C3, juice and flavor
// - HIT-STOP: big hits and sacks freeze the action for a few frames (off with REDUCE MOTION)
// - IMPACT FLASH: the tackler flashes white for two frames on a big hit
// - NICKNAMES from ratings ("JETS", "ICE", "BIG RIG"), editable on the player card, shown on TD banners
// =====================================================================
'use strict';
let X74_STOP = 0;
function x74HitStop(ms) {
  if (typeof x73Motion === 'function' && x73Motion()) return 0;
  const n = clamp(Math.round((ms || 80) / 1000 * 60), 0, 8);
  X74_STOP = Math.max(X74_STOP, n);
  return n;
}
const _x74Update = update;
update = function () {
  if (X74_STOP > 0 && M && M.phase === 'live') { X74_STOP--; return; }
  X74_STOP = 0;
  return _x74Update.apply(this, arguments);
};
const _x74Tackle = tackle;
tackle = function (d, c, sack, upended) {
  let impact = 0; try { impact = Math.hypot(c.vx - d.vx, c.vy - d.vy); } catch (e) { }
  const r = _x74Tackle.apply(this, arguments);
  try {
    if (impact > 9 || sack || upended) {
      x74HitStop(impact > 12 || upended ? 100 : 70);
      if (!(typeof x73Motion === 'function' && x73Motion())) { d.x74flash = 2; c.x74flash = 2; }
    }
  } catch (e) { }
  return r;
};
const _x74Render = renderMatch;
renderMatch = function () {
  const r = _x74Render.apply(this, arguments);
  try {
    if (M && M.ents) for (const e of M.ents) if (e.x74flash > 0) {
      const ctx = sceneCtx(), x = sx(e.x, M.camX), y = sy(e.y);
      ctx.save(); ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x - 3), Math.round(y - 9), 7, 10); ctx.restore();
      e.x74flash--;
    }
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// NICKNAMES
// ---------------------------------------------------------------------
const X74_NICKS = [
  [p => p.pos === 'K' && p.a.kac >= 90, 'ICE'],
  [p => p.pos === 'P' && p.a.kpw >= 90, 'THE BOOT'],
  [p => (p.pos === 'OL' || p.pos === 'DL') && p.a.str >= 90, 'BIG RIG'],
  [p => p.a.spd >= 95, 'JETS'],
  [p => p.pos === 'QB' && p.a.tha >= 92, 'THE SURGEON'],
  [p => p.pos === 'QB' && p.a.thp >= 94, 'CANNON'],
  [p => p.pos === 'CB' && p.a.cov >= 92, 'LOCKDOWN'],
  [p => p.pos === 'S' && p.a.tck >= 90, 'THE HAMMER'],
  [p => (p.pos === 'WR' || p.pos === 'TE') && p.a.cth >= 93, 'GLUE'],
  [p => p.pos === 'RB' && p.a.str >= 88, 'BULLDOZER'],
  [p => p.pos === 'RB' && p.a.agi >= 93, 'SHIFTY'],
  [p => p.pos === 'LB' && p.a.tck >= 92, 'TOLL BOOTH'],
  [p => p.pos === 'DL' && p.a.prs >= 92, 'SACK MAN'],
];
function x74Clean(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9 \-.!']/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); }
function x74Nick(p) {
  if (!p || !p.a) return null;
  if (typeof p.x74nick === 'string') return p.x74nick ? x74Clean(p.x74nick) : null;
  for (const [f, n] of X74_NICKS) { try { if (f(p)) return n; } catch (e) { } }
  return null;
}
const _x74Banner = queueBanner;
queueBanner = function (text, sub) {
  try {
    if (text && /TOUCHDOWN!|PICK SIX!|DEFENSIVE TD!/.test(text) && M && M.play && M.play.carrier && M.play.carrier.p) {
      const p = M.play.carrier.p, n = x74Nick(p);
      if (n) { const args = Array.from(arguments), nm = `${n} ${p.ln}`.toUpperCase().replace(/[^A-Z0-9 \-.!']/g, ''); args[1] = sub ? `${sub} · ${nm}` : nm; return _x74Banner.apply(this, args); }
    }
  } catch (e) { }
  return _x74Banner.apply(this, arguments);
};
const _x74PM = playerModal;
playerModal = function (id) {
  const r = _x74PM.apply(this, arguments);
  try {
    const f = findPlayer(id); if (!f) return r;
    const p = f.p, n = x74Nick(p), h = document.querySelector('#modal h2');
    if (h && !document.querySelector('#x74nk')) h.insertAdjacentHTML('afterend', `<p class="small" id="x74nk">NICKNAME: <b class="y">${n ? esc(n) : 'NONE'}</b> <input id="x74in" maxlength="14" placeholder="new nickname" style="width:120px"> <button class="btn xs" data-act="x74Set" data-id="${p.id}">SET</button> <button class="btn xs" data-act="x74Auto" data-id="${p.id}">AUTO</button></p>`);
  } catch (e) { }
  return r;
};
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('[data-act="x74Set"],[data-act="x74Auto"]'); if (!b) return;
  e.stopPropagation();
  const f = findPlayer(+b.dataset.id); if (!f) return;
  if (b.dataset.act === 'x74Auto') delete f.p.x74nick;
  else { const v = (document.querySelector('#x74in') || {}).value || ''; f.p.x74nick = x74Clean(v); }
  try { saveLeague(); } catch (er) { }
  playerModal(f.p.id);
}, true);
