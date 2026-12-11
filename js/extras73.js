// =====================================================================
// extras73: Phase C2, clarity and accessibility
// - one glossary: hover tooltips on abbreviations, and a GLOSSARY section under HELP
// - REDUCE MOTION: one switch for shake, slow-mo, confetti and flashes
// - COLORBLIND meters: blue/orange stripes instead of green, plus ▼ brackets on every good zone
// - TEXT SIZE for menus, VERY SLOW game speed, and REBIND KEYS for the defender moves
// =====================================================================
'use strict';
const X73_GLOSSARY = {
  OVR: 'Overall rating: how good the player is right now at his position.',
  POT: 'Potential: the overall rating he could grow into.',
  POS: 'Position.', QB: 'Quarterback', RB: 'Running back', WR: 'Wide receiver', TE: 'Tight end', OL: 'Offensive line', DL: 'Defensive line', LB: 'Linebacker', CB: 'Cornerback', S: 'Safety', K: 'Kicker', P: 'Punter',
  SPD: 'Speed', STR: 'Strength', AGI: 'Agility', AWR: 'Awareness', CTH: 'Catching', THP: 'Throw power', THA: 'Throw accuracy', BLK: 'Blocking', TCK: 'Tackling', COV: 'Coverage', PRS: 'Pass rush', KPW: 'Kick power', KAC: 'Kick accuracy',
  MORALE: 'How happy the player is. Low morale hurts play and can lead to trade requests.',
  SP: 'Skill points: spend them on the player card to raise ratings.',
  R: 'Rookie', MAX: 'This player has maxed out his ratings.',
  CAP: 'The salary cap: the most a team may spend on player pay in a season.', 'CAP HIT': 'What this contract counts against the cap this season.',
  YRS: 'Years left on the contract.', GTD: 'Guaranteed money: paid even if the player is released.', 'GTD LEFT': 'Guaranteed money still owed.',
  YAC: 'Yards after catch.', TD: 'Touchdown', INT: 'Interception', FG: 'Field goal', PAT: 'Point after touchdown (extra point).', YDS: 'Yards', ATT: 'Attempts', COMP: 'Completions', CMP: 'Completions', REC: 'Receptions', TKL: 'Tackles', SACK: 'A tackle of the quarterback behind the line before he throws.',
  'COVER 2': 'Two deep safeties split the field in half.', 'COVER 3': 'Three deep defenders split the field in thirds.', 'COVER 1': 'Man coverage with one deep safety.', 'COVER 0': 'All-out man coverage with no deep help: usually a blitz.',
  BLITZ: 'Extra defenders rush the passer.', 'SIM PRESSURE': 'A four-man rush that looks like a blitz, with a surprise rusher and a dropper.', STACK: 'Linebackers lined up right behind the linemen.',
  RPO: 'Run-pass option: the QB reads a defender and hands off or throws.', NIL: 'Name, image and likeness money paid to college athletes.', 'PORTAL': 'The transfer portal: college players looking for a new school.', REDSHIRT: 'A college season sat out without losing a year of eligibility.',
};
function x73Gloss(s) { const k = String(s || '').trim().toUpperCase(); return X73_GLOSSARY[k] || null; }
document.addEventListener('mouseover', e => {
  const el = e.target && e.target.closest && e.target.closest('th, .badge, .x73g'); if (!el || el.title) return;
  const g = x73Gloss(el.textContent); if (g) el.title = g;
});
function x73GlossHtml() {
  const groups = { RATINGS: ['OVR', 'POT', 'SPD', 'STR', 'AGI', 'AWR', 'CTH', 'THP', 'THA', 'BLK', 'TCK', 'COV', 'PRS', 'KPW', 'KAC', 'SP', 'MORALE'], POSITIONS: ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K', 'P'], STATS: ['YDS', 'ATT', 'CMP', 'REC', 'YAC', 'TD', 'INT', 'TKL', 'SACK', 'FG', 'PAT'], DEFENSE: ['COVER 0', 'COVER 1', 'COVER 2', 'COVER 3', 'BLITZ', 'SIM PRESSURE', 'STACK', 'RPO'], CONTRACTS: ['CAP', 'CAP HIT', 'YRS', 'GTD', 'GTD LEFT'], COLLEGE: ['NIL', 'PORTAL', 'REDSHIRT'] };
  return `<h3>GLOSSARY</h3><input id="x73gq" placeholder="search, like COV or CAP" autocomplete="off" style="width:100%"><div id="x73gl">${Object.entries(groups).map(([g, ks]) => `<p class="x73gg"><b class="y">${g}</b><br>${ks.map(k => `<span class="x73gi" data-k="${esc(k)}"><b>${esc(k)}</b> ${esc(X73_GLOSSARY[k])}<br></span>`).join('')}</p>`).join('')}</div>`;
}
document.addEventListener('input', e => {
  if (!e.target || e.target.id !== 'x73gq') return;
  const q = e.target.value.trim().toUpperCase();
  document.querySelectorAll('#x73gl .x73gi').forEach(s => { s.style.display = !q || s.textContent.toUpperCase().includes(q) ? '' : 'none'; });
});
const _x73Help = showHelp;
showHelp = function () { _x73Help.apply(this, arguments); try { const h = document.querySelector('#modal .help'); if (h && !h.querySelector('#x73gq')) h.insertAdjacentHTML('beforeend', x73GlossHtml()); } catch (e) { } };

// ---------------------------------------------------------------------
// settings rows
// ---------------------------------------------------------------------
if (GSET.x73motion === undefined) GSET.x73motion = false;
if (!GSET.x73cb) GSET.x73cb = 'off';
if (!GSET.x73text) GSET.x73text = 1;
(function () {
  const sp = SETTING_ROWS.find(r => r[0] === 'speed'); if (sp && !sp[2].some(o => o[0] === 0.6)) sp[2].unshift([0.6, 'VERY SLOW']);
  SETTING_ROWS.push(['x73motion', 'REDUCE MOTION', [[false, 'OFF'], [true, 'ON']], 'Turns off camera shake, slow motion, confetti and flashes.']);
  SETTING_ROWS.push(['x73cb', 'COLORBLIND METERS', [['off', 'OFF'], ['protan', 'PROTAN'], ['deutan', 'DEUTAN'], ['tritan', 'TRITAN']], 'Meter zones use blue and orange stripes instead of green and red.']);
  SETTING_ROWS.push(['x73text', 'TEXT SIZE', [[1, 'NORMAL'], [1.5, 'LARGE'], [2, 'X-LARGE']], 'Bigger text on menus and windows.']);
})();
function x73Motion() { return !!GSET.x73motion; }
function x73ApplyText() {
  const z = GSET.x73text || 1;
  let st = document.querySelector('#x73txt'); if (!st) { st = document.createElement('style'); st.id = 'x73txt'; document.head.appendChild(st); }
  st.textContent = z > 1 ? `#modal > *, #hub, #x30Body, #x30Nav { zoom: ${z}; }` : '';
}
x73ApplyText();
const _x73SetModal = settingsModal;
settingsModal = function () {
  x73ApplyText();
  _x73SetModal.apply(this, arguments);
  try {
    const box = document.querySelector('#modal .center:last-child') || document.querySelector('#modal .center');
    const rows = Object.entries(X73_ACTS).map(([a, [def, label]]) => { const k = x73KeyFor(a); return `<div class="setrow"><b>${label}</b><div class="pchips"><button class="pchip ${X73_WAIT === a ? 'on' : ''}" data-act="x73Bind" data-a="${a}">${X73_WAIT === a ? 'PRESS A KEY' : esc(k.toUpperCase())}</button>${k !== def ? `<span class="small muted">default ${esc(def.toUpperCase())}</span>` : ''}</div></div>`; }).join('');
    const html = `<div class="x73keys"><h3>REBIND KEYS</h3>${rows}<div class="center"><button class="btn xs" data-act="x73Reset">RESET KEYS</button></div></div>`;
    if (box) box.insertAdjacentHTML('beforebegin', html);
  } catch (e) { }
};

// ---------------------------------------------------------------------
// REDUCE MOTION
// ---------------------------------------------------------------------
function x73Calm() { if (!M) return; M.shake = 0; M.slowT = 0; if (M.confetti && M.confetti.length) M.confetti.length = 0; if (M.flash) M.flash = 0; }
const _x73Tackle = tackle;
tackle = function () { const r = _x73Tackle.apply(this, arguments); if (x73Motion()) x73Calm(); return r; };
const _x73Update = update;
update = function () { const r = _x73Update.apply(this, arguments); if (x73Motion()) x73Calm(); return r; };

// ---------------------------------------------------------------------
// COLORBLIND meters and ▼ brackets
// ---------------------------------------------------------------------
const X73_CB = { off: ['#2f8f3f', '#7dff7d'], protan: ['#2f6fd0', '#ffb000'], deutan: ['#2f6fd0', '#ffb000'], tritan: ['#d03f8f', '#40e0ff'] };
function x73ZoneCol() { return (X73_CB[GSET.x73cb] || X73_CB.off)[0]; }
function x73Arrow(ctx, x, y, col) { ctx.fillStyle = col; ctx.fillRect(x - 2, y, 5, 1); ctx.fillRect(x - 1, y + 1, 3, 1); ctx.fillRect(x, y + 2, 1, 1); }
const _x73Meter = drawKickMeter;
drawKickMeter = function (ctx) {
  _x73Meter.apply(this, arguments);
  try {
    const km = M.km; if (!km) return;
    const kind = km.kind, place = kind === 'fg' || kind === 'pat', dist = Math.round(100 - M.los + 17);
    const W = 150, X = Math.round((VIEW_W - W) / 2), Y = VIEW_H - 58, ax = X + 18, aw = W - 18;
    let g0, g1;
    if (place) { const z = clamp(3.05 / fgAimSpread(dist), 0, 1); g0 = -z; g1 = z; }
    else { const sp = kind === 'kickoff' ? 30 : 24, c0 = kind === 'kickoff' ? MID_Y : M.ballY; g0 = clamp((0.5 - c0) / sp, -1, 0); g1 = clamp((FIELD_W - 0.5 - c0) / sp, 0, 1); }
    const x0 = Math.round(ax + (g0 + 1) / 2 * aw), w = Math.max(2, Math.round((g1 - g0) / 2 * aw));
    const [col, mid] = X73_CB[GSET.x73cb] || X73_CB.off;
    if (GSET.x73cb && GSET.x73cb !== 'off') {
      for (let i = 0; i < w; i++) { ctx.fillStyle = (i >> 1) % 2 ? col : '#1a2a50'; ctx.fillRect(x0 + i, Y, 1, 6); }
      ctx.fillStyle = mid; ctx.fillRect(Math.round(ax + aw / 2) - 1, Y, 2, 6);
      const am = Math.round(ax + ((km.stage === 0 ? km.aim : km.aimL) + 1) / 2 * (aw - 1));
      ctx.fillStyle = '#ffffff'; ctx.fillRect(am - 1, Y - 2, 3, 10); ctx.fillStyle = '#120e1e'; ctx.fillRect(am, Y - 1, 1, 8);
    }
    x73Arrow(ctx, x0, Y - 4, '#ffffff'); x73Arrow(ctx, x0 + w - 1, Y - 4, '#ffffff');
    M.x73zone = { col, br: true, x0, w };
  } catch (e) { }
};

// ---------------------------------------------------------------------
// REBIND KEYS (defender moves and sprint)
// ---------------------------------------------------------------------
const X73_ACTS = { jump: ['j', 'JUMP THE ROUTE'], swat: ['k', 'SWAT'], strip: ['b', 'STRIP'], sprint: ['Shift', 'SPRINT'] };
let X73_WAIT = null;
function x73Keys() { return GSET.x73keys || (GSET.x73keys = {}); }
function x73KeyFor(a) { return x73Keys()[a] || X73_ACTS[a][0]; }
function x73Norm(k) { return k && k.length === 1 ? k.toLowerCase() : k; }
function x73Bind(a, key) {
  if (!X73_ACTS[a] || !key || key === 'Escape' || /^[1-5]$/.test(key)) return false;
  const K = x73Keys(); key = x73Norm(key);
  for (const o in K) if (o !== a && K[o] === key) delete K[o];
  if (key === X73_ACTS[a][0]) delete K[a]; else K[a] = key;
  saveGset(); return true;
}
function x73Route(key) {
  const k = x73Norm(key), K = x73Keys();
  for (const a in K) if (K[a] === k) return { to: X73_ACTS[a][0] };
  for (const a in K) if (X73_ACTS[a][0] === k) return { block: true };
  return null;
}
function x73SetKey(def, on) { KEYS[def] = on; if (def.length === 1) KEYS[def.toUpperCase()] = on; }
window.addEventListener('keydown', e => {
  if (X73_WAIT && !document.querySelector('#modal.on')) X73_WAIT = null;
  if (X73_WAIT) { if (e.key === 'Escape') { X73_WAIT = null; settingsModal(); e.stopImmediatePropagation(); return; } e.preventDefault(); e.stopImmediatePropagation(); x73Bind(X73_WAIT, e.key); X73_WAIT = null; settingsModal(); return; }
  if (!M || !M._loop || document.querySelector('#modal.on')) return;
  const r = x73Route(e.key); if (!r) return;
  e.stopImmediatePropagation(); e.preventDefault();
  if (r.to) x73SetKey(r.to, true);
}, true);
window.addEventListener('keyup', e => {
  if (!M || !M._loop) return;
  const r = x73Route(e.key); if (!r) return;
  e.stopImmediatePropagation();
  if (r.to) x73SetKey(r.to, false);
}, true);
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('[data-act="x73Bind"],[data-act="x73Reset"]'); if (!b) return;
  e.stopPropagation();
  if (b.dataset.act === 'x73Reset') { GSET.x73keys = {}; saveGset(); X73_WAIT = null; }
  else X73_WAIT = b.dataset.a;
  settingsModal();
}, true);
document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-act="gset"]'); if (b && b.dataset.k === 'x73text') setTimeout(x73ApplyText, 0); });
