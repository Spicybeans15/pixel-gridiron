// =====================================================================
// extras55 (v1.02): College and Career team pages
// Click any school's logo, or its row in the standings, polls and schedule,
// to see its ratings, head coach and full roster, like Franchise's team page.
// =====================================================================
'use strict';

window._x55 = null;
function x55Coach(W, t) {
  if (X30UI.mode === 'coach' && W.coach && t.id === W.user) return `${W.coach.fn || ''} ${W.coach.ln || ''}`.trim() || 'YOU';
  const h = typeof x33Hc === 'function' ? x33Hc(W)[t.id] : null;
  return h ? h.n : '';
}
function x55TeamView(W, t, f) {
  const V = window._x55 = { id: t.id, f: f || (window._x55 && window._x55.id === t.id ? window._x55.f : 'ALL') };
  const r = teamRatings(t), mine = t.id === W.user;
  const card = (k, v) => `<div><small>${k}</small><b class="${ovrCls(v)}">${Math.round(v)}</b></div>`;
  const groups = { ALL: POS_LIST, OFF: ['QB', 'RB', 'WR', 'TE', 'OL'], DEF: ['DL', 'LB', 'CB', 'S'], ST: ['K', 'P'] };
  let rows = '';
  for (const pos of groups[V.f] || POS_LIST) {
    depth(t, pos).forEach((p, i) => {
      const st = i < (STARTERS[pos] || 1), dev = (mine || p.devK) && p.dev && X30_DEV[p.dev] ? X30_DEV[p.dev][0] : '?';
      rows += `<tr class="${st ? 'xst' : ''}"><td>${pos}${st ? ' ★' : ''}</td><td>${esc(p.fn)} ${esc(p.ln)}${p.x31me ? ' <span class="x30badge">YOU</span>' : ''}${p.inj ? ' <span class="badge r">INJ</span>' : ''}</td><td>${X30_CLS[p.cls] || 'SR'}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td class="small">${dev}</td>
        <td class="small">${KEY_ATTRS[p.pos].map(k => `${k.toUpperCase()} ${p.a[k]}`).join(' · ')}</td></tr>`;
    });
  }
  const rank = typeof x30RankOf === 'function' ? x30RankOf(W, t) : 0, hc = x55Coach(W, t);
  modal(`<div class="xtv-head">${teamChip(t, true).replace(/ data-xteam="\d+"/, '')}<div><h2>${rank ? '#' + rank + ' ' : ''}${esc(t.city)} ${esc(t.name)}${mine ? ' <span class="badge g">YOUR TEAM</span>' : ''}</h2>
      <p class="small">${t.w}-${t.l} · CONF ${t.cw || 0}-${t.cl || 0} · ${esc(X30_CONFS[t.conf] || '')} · ${x30Stars(t.prest)}${hc ? `<br>HEAD COACH ${esc(hc)}` : ''}<br>OFFENSE: ${esc(t.offPB)} · DEFENSE: ${esc(t.defPB)}</p></div></div>
    <div class="xtv-rate">${card('OVR', r.ovr)}${card('OFFENSE', r.off)}${card('DEFENSE', r.def)}${card('PASSING', r.pass)}${card('RUSHING', r.run)}${card('PASS D', r.pdef)}${card('RUN D', r.rdef)}${card('KICKING', r.kick)}</div>
    <div class="filters">${Object.keys(groups).map(k => `<button class="pchip ${V.f === k ? 'on' : ''}" data-act="x55F" data-k="${k}">${k}</button>`).join('')}<span class="muted">★ = starter · ${t.roster.length} players</span></div>
    <table class="tbl rows xtv-tbl"><tr><th>POS</th><th>NAME</th><th>CLASS</th><th>OVR</th><th>DEV</th><th>KEY RATINGS</th></tr>${rows}</table>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
function x55W() { return (X30UI.mode === 'coach' || X30UI.mode === 'career') && X30UI.W && X30UI.W.schools ? X30UI.W : null; }
document.addEventListener('click', ev => {
  const W = x55W(); if (!W || !xOn('#x30')) return;
  const f = ev.target.closest && ev.target.closest('[data-act="x55F"]');
  if (f) { ev.stopImmediatePropagation(); ev.preventDefault(); const t = W.schools[window._x55 && window._x55.id]; if (t) x55TeamView(W, t, f.dataset.k); return; }
  let tid = null;
  const chip = ev.target.closest && ev.target.closest('[data-xteam]');
  if (chip && !chip.closest('[data-act]')) tid = +chip.dataset.xteam;
  else if (!ev.target.closest('[data-act], a, input, select, button')) {
    // a click anywhere on a team's row in a table (its name, record, rating)
    const tr = ev.target.closest('#x30Body tr'), cs = tr ? tr.querySelectorAll('[data-xteam]') : [];
    if (cs.length === 1) tid = +cs[0].dataset.xteam;
  }
  if (tid == null || isNaN(tid) || !W.schools[tid]) return;
  ev.stopImmediatePropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  x55TeamView(W, W.schools[tid]);
}, true);
(function () {
  const st = document.createElement('style');
  st.textContent = `#x30Body tr:has([data-xteam]) td{cursor:pointer}#x30Body tr:has([data-xteam]):hover td{background:rgba(255,208,0,.06)}#x30 [data-xteam]{cursor:pointer}`;
  document.head.appendChild(st);
})();
