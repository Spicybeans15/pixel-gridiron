// ===================== more save slots: College Mode and Career Mode get 5 each =====================
// Slot 1 uses the original key, so saves from before slots existed show up there.
'use strict';
const X32_SLOTS = 5, X32_META = 'pixelGridiron.modeSlots';
function x32Key(mode, n) { return n > 1 ? X30_KEY[mode] + '.s' + n : X30_KEY[mode]; }
function x32Meta() { try { return JSON.parse(LS.get(X32_META) || '{}'); } catch (e) { return {}; } }
function x32SetMeta(mode, n, v) { const m = x32Meta(); m[mode] = m[mode] || {}; if (v) m[mode][n] = v; else delete m[mode][n]; LS.set(X32_META, JSON.stringify(m)); }
function x32Sum(mode, o) {
  try {
    if (mode === 'coach') { const t = o.schools[o.user]; return { t: `${o.coach.fn} ${o.coach.ln}`, s: `${t.city} ${t.name} · ${o.year} · ${t.w}-${t.l}`, c1: t.c1, c2: t.c2, abbr: t.abbr, saved: Date.now() }; }
    const me = (o.school != null && o.W.schools[o.school].roster.find(x => x.x31me)) || o.p, t = o.school != null ? o.W.schools[o.school] : null;
    const where = o.stage === 'pro' && o.pro ? `${o.pro.city} ${o.pro.name} (PRO)` : t ? `${t.city} · ${X30_CLS[me.cls] || 'SR'} · ${o.W.year}` : o.stage === 'sn' ? 'SENIOR NIGHT' : o.stage === 'recruit' ? 'RECRUITING' : 'DRAFT';
    const c = o.stage === 'pro' && o.pro ? o.pro : t || o.hs;
    return { t: `#${me.num} ${me.fn} ${me.ln}`, s: `${me.pos} · OVR ${me.ovr} · ${where}`, c1: c.c1, c2: c.c2, abbr: c.abbr, saved: Date.now() };
  } catch (e) { return { t: 'SAVED GAME', s: '', saved: Date.now() }; }
}
// saving and loading go to the slot you're playing in
x30Save = function () {
  const mode = X30UI.mode, obj = mode === 'career' ? window.X31C : X30UI.W; if (!obj) return;
  const n = X30UI.slot || 1;
  (mode === 'career' ? obj.W : obj)._pid = _pid;
  const key = x32Key(mode, n), json = JSON.stringify(obj, (k, v) => k === 'pendingL' ? undefined : v);
  x32SetMeta(mode, n, x32Sum(mode, obj));
  gzEncode(json).then(s => LS.set(key, s)).catch(() => LS.set(key, json));
};
x30Load = async function (mode, n) {
  await LS.ready;
  const s = LS.get(x32Key(mode, n || X30UI.slot || 1)); if (!s) return null;
  try { const json = await gzDecode(s); const o = JSON.parse(json); const W = mode === 'career' ? o.W : o; if (W && W._pid) _pid = Math.max(_pid, W._pid); return o; } catch (e) { console.warn(e); return null; }
};
function x32Free(mode) { for (let n = 1; n <= X32_SLOTS; n++) if (!LS.get(x32Key(mode, n))) return n; return 0; }

// the slot picker
async function x32Picker(mode, pickOnly) {
  window.LEAGUE = null; try { SFX.init(); } catch (e) { }
  await LS.ready;
  const meta = (x32Meta()[mode]) || {}, name = mode === 'career' ? 'CAREER MODE' : 'COLLEGE MODE';
  for (let n = 1; n <= X32_SLOTS; n++) if (LS.get(x32Key(mode, n)) && !meta[n]) { const o = await x30Load(mode, n); if (o) { meta[n] = x32Sum(mode, o); x32SetMeta(mode, n, meta[n]); } }
  const cards = [];
  for (let n = 1; n <= X32_SLOTS; n++) {
    const has = !!LS.get(x32Key(mode, n)), x = meta[n] || {};
    if (!has) { cards.push(`<div class="slot empty"><small>SLOT ${n}</small><h3>EMPTY</h3><div class="ng-btns"><button class="btn" data-act="x32New" data-m="${mode}" data-n="${n}">${pickOnly ? 'USE THIS SLOT' : mode === 'career' ? 'NEW ATHLETE HERE' : 'NEW COACH HERE'}</button></div></div>`); continue; }
    cards.push(`<div class="slot" style="--c1:${x.c1 || '#333'};--c2:${x.c2 || '#999'}"><small>SLOT ${n}</small>
      <h3>${x.abbr ? `<span class="chip big" style="background:${x.c1};border-color:${x.c2}">${esc(x.abbr)}</span> ` : ''}${esc(x.t || 'SAVED GAME')}</h3><p class="small">${esc(x.s || '')}</p>
      <div class="ng-btns">${pickOnly ? `<button class="btn danger" data-act="x32New" data-m="${mode}" data-n="${n}">OVERWRITE</button>` : `<button class="btn big" data-act="x32Play" data-m="${mode}" data-n="${n}">PLAY ▶</button><button class="btn danger" data-act="x32Del" data-m="${mode}" data-n="${n}">DELETE</button>`}</div></div>`);
  }
  window._x32Pick = pickOnly || null;
  modal(`<h2>★ ${name} · SAVE SLOTS</h2><p class="small muted">${pickOnly ? 'Pick a slot for your new game.' : `You have ${X32_SLOTS} ${name} slots. The game saves automatically.`}</p><div class="slots">${cards.join('')}</div>
    <div class="center"><button class="btn" data-act="closeModal">BACK</button></div>`, true);
}
x30Enter = () => x32Picker('coach');
x31Enter = () => x32Picker('career');
// Career Mode -> College Mode: the coach gets a College Mode slot of his own
const _x32ToCoach = x31ToCoach;
x31ToCoach = function () {
  const n = x32Free('coach');
  if (n) { X30UI.slot = n; return _x32ToCoach.apply(this, arguments); }
  x32Picker('coach', 'fromCareer');
};

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x32"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  const d = b.dataset, mode = d.m, n = +d.n;
  if (d.act === 'x32Play') {
    X30UI.slot = n;
    x30Load(mode, n).then(o => {
      if (!o) return toast('That save could not be loaded.', true);
      closeModal(); X30UI.mode = mode; X30UI.tab = 'home';
      if (mode === 'career') { window.X31C = o; X30UI.W = o.W; x31Show(); } else { X30UI.W = o; x30Show('home'); }
    });
  } else if (d.act === 'x32New') {
    const go = () => {
      closeModal(); X30UI.slot = n;
      if (window._x32Pick === 'fromCareer') { window._x32Pick = null; return _x32ToCoach(); }
      if (mode === 'career') x31CreateModal(); else x30NewCoachModal();
    };
    if (LS.get(x32Key(mode, n))) askYes(`Replace the game in slot ${n}? This can't be undone.`, go); else go();
  } else if (d.act === 'x32Del') {
    askYes(`Delete the ${mode === 'career' ? 'Career Mode' : 'College Mode'} game in slot ${n}? This can't be undone.`, () => { LS.del(x32Key(mode, n)); x32SetMeta(mode, n, null); x32Picker(mode); });
  }
}, true);
