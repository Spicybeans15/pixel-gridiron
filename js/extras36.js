// =====================================================================
// extras36: Career Mode and College Mode cleanup
// College: the Rebuild Challenge really doubles XP, coordinator schemes pick your playbooks and
//   tilt sims, players get hurt (every team), real overtime in games you play, day and dusk
//   kickoffs, and a player card when you click a name.
// Career: kickers and punters get Player Lock (you kick, the coach runs the rest), a training
//   focus for the weekly plan, and a LEGACY tab after you retire.
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// live games: real overtime, varied kickoff times, kicker/punter lock
// ---------------------------------------------------------------------
const _x36Start = startMatch;
startMatch = function (opts) {
  try {
    if (opts && opts.x30) {
      opts.x36ot = true;
      // high school games stay under the Friday night lights; college games can be day, dusk or night
      const hsGame = opts.home && opts.home.id >= 900;
      if (!hsGame && opts.light === 'night') { const r = rnd(); opts.light = r < 0.4 ? 'day' : r < 0.65 ? 'dusk' : 'night'; }
    }
  } catch (e) { }
  return _x36Start.apply(this, arguments);
};
// games you play keep going into more overtime periods until somebody wins
const _x36CQ = checkQuarter;
checkQuarter = function () {
  const o = M && M.opts;
  if (!o || !o.x36ot || o.playoff) return _x36CQ.apply(this, arguments);
  o.playoff = true;
  try { return _x36CQ.apply(this, arguments); } finally { o.playoff = false; }
};
// kickers and punters: Player Lock follows your offense (the coach calls it) and you take your own kicks
function x36Kicker() { const C = window.X31C, me = C && X30UI.mode === 'career' && typeof x31Me === 'function' ? x31Me() : null; return me && (me.pos === 'K' || me.pos === 'P') ? me : null; }
const _x36Unit = x34Unit;
x34Unit = function (pos) { return pos === 'K' || pos === 'P' ? 'off' : _x36Unit.apply(this, arguments); };
const _x36Kick = startKick;
startKick = function (kind) {
  try {
    const me = x34Locked() && x36Kicker(), ctx = M.T[M.poss];
    // _x34Kick is the kick before Player Lock hands it to the CPU
    if (me && ctx && ctx.isUser && (me.pos === 'P' ? kind === 'punt' : kind !== 'punt')) return _x34Kick.apply(this, arguments);
  } catch (e) { }
  return _x36Kick.apply(this, arguments);
};
const _x36LockHtml = x34LockHtml;
x34LockHtml = function (C) {
  const h = _x36LockHtml.apply(this, arguments), me = x31Me();
  if (!me || (me.pos !== 'K' && me.pos !== 'P') || C.lock === false) return h;
  const what = me.pos === 'K' ? 'field goals, extra points and kickoffs' : 'punts';
  return h.replace(/In live games you control only[^<]*/, `In live games you take your own ${what} with the kick meter. The coach runs the offense while you watch from the sideline, and your defense's drives are simmed.`);
};

// ---------------------------------------------------------------------
// College Mode: Rebuild Challenge double XP
// ---------------------------------------------------------------------
const _x36SeasonEnd = x30SeasonEnd;
x30SeasonEnd = function (W) {
  const before = W && W.phase;
  _x36SeasonEnd.apply(this, arguments);
  try {
    if (before !== 'done' || W.phase !== 'off' || !W.coach || X30UI.mode !== 'coach') return;
    const C = W.coach, R = W.review || {};
    if (C.rebuild && R.xp) { C.xp += R.xp; R.xp *= 2; R.dbl = true; C.lvl = 1 + Math.floor(C.xp / 1500); }
    // a new season starts healthy
    for (const t of W.schools) for (const p of t.roster) if (p.inj && !p.x31me) p.inj = null;
  } catch (e) { console.warn(e); }
};
const _x36Take = x33TakeJob;
x33TakeJob = function (W) { if (W && W.coach) W.coach.rebuild = false; return _x36Take.apply(this, arguments); };
const _x36Off = x30OffHtml;
x30OffHtml = function (W) {
  let h = _x36Off.apply(this, arguments);
  try { if (W.offStep === 'review' && W.review && W.review.dbl) h = h.replace(/\+(\d[\d,]*) XP/, '+$1 XP (REBUILD CHALLENGE: DOUBLE)'); } catch (e) { }
  return h;
};

// ---------------------------------------------------------------------
// College Mode: coordinator schemes
// ---------------------------------------------------------------------
const X36_OPB = { 'AIR RAID': 'Air Raid', 'GROUND & POUND': 'Shanahan Wide Zone', BALANCED: 'West Coast', SPREAD: 'Spread RPO' };
const X36_DPB = { 'BLITZ HAPPY': '46 Bear', "BEND DON'T BREAK": 'Tampa 2', LOCKDOWN: 'Nickel 4-2-5', SWARM: '4-3 Over' };
function x36Schemes(W) {
  const P = (W && W.prog) || {}, oc = P.oc && X36_OPB[P.oc.tr], dc = P.dc && X36_DPB[P.dc.tr];
  return { off: OFF_PLAYBOOKS[oc] ? oc : null, def: DEF_PLAYBOOKS[dc] ? dc : null, otr: P.oc && P.oc.tr, dtr: P.dc && P.dc.tr };
}
// does the scheme fit the roster? pass schemes need a passing game, run schemes a running game
function x36Fit(W) {
  const S = x36Schemes(W), out = { off: 0, def: 0 };
  try {
    const R = teamRatings(x30User(W));
    if (S.otr === 'AIR RAID' || S.otr === 'SPREAD') out.off = R.pass >= R.run ? 1 : -1;
    else if (S.otr === 'GROUND & POUND') out.off = R.run >= R.pass ? 1 : -1;
    if (S.dtr === 'LOCKDOWN') out.def = R.pdef >= R.rdef ? 1 : -1;
    else if (S.dtr === 'SWARM' || S.dtr === 'BLITZ HAPPY') out.def = R.rdef >= R.pdef ? 1 : -1;
  } catch (e) { }
  return out;
}
function x36ApplySchemes(W) {
  if (!W || !W.coach || X30UI.mode !== 'coach') return;
  const u = x30User(W), S = x36Schemes(W);
  if (u && S.off) u.offPB = S.off;
  if (u && S.def) u.defPB = S.def;
}
const _x36Kickoff = x30Kickoff;
x30Kickoff = function (W) { try { if (W === X30UI.W) x36ApplySchemes(W); } catch (e) { } return _x36Kickoff.apply(this, arguments); };
const _x36Sim = simGame;
simGame = function (home, away) {
  const r = _x36Sim.apply(this, arguments);
  try {
    const W = X30UI.W;
    if (X30UI.mode === 'coach' && W && W.coach && Array.isArray(W.schools) && home && away && (home.id === W.user || away.id === W.user) && W.schools[home.id] === home) {
      const f = x36Fit(W), k = home.id === W.user ? 'hs' : 'as', o = k === 'hs' ? 'as' : 'hs', n = f.off + f.def;
      if (n > 0 && rnd() < 0.06 * n) r[k] += 3;
      if (n < 0 && rnd() < 0.06 * -n) r[o] += 3;
      if (r.hs === r.as) r[rnd() < 0.5 ? 'hs' : 'as'] += 3;
    }
  } catch (e) { }
  return r;
};
const _x36Prog = x30ProgramHtml;
x30ProgramHtml = function (W) {
  let h = _x36Prog.apply(this, arguments);
  try {
    if (X30UI.mode !== 'coach') return h;
    const S = x36Schemes(W), f = x36Fit(W), fit = v => v > 0 ? '<b class="pos">GOOD FIT</b>' : v < 0 ? '<b class="neg">POOR FIT</b>' : '<span class="muted">NEUTRAL</span>';
    const panel = `<div class="panel"><h3>SCHEMES</h3>
      <div class="goal"><span><b>OFFENSE</b> ${S.otr ? esc(S.otr) : 'NO COORDINATOR'}<br><small class="muted">${S.off ? `Runs the ${esc(S.off)} playbook in games you play` : 'Uses the school\'s old playbook'}</small></span>${S.otr ? fit(f.off) : ''}</div>
      <div class="goal"><span><b>DEFENSE</b> ${S.dtr ? esc(S.dtr) : 'NO COORDINATOR'}<br><small class="muted">${S.def ? `Runs the ${esc(S.def)} playbook in games you play` : 'Uses the school\'s old playbook'}</small></span>${S.dtr ? fit(f.def) : ''}</div>
      <p class="small muted">A scheme that fits your roster wins a few extra simmed games; a poor fit costs you some. AIR RAID and SPREAD want a passing game, GROUND & POUND a running game. LOCKDOWN wants good cover men, SWARM and BLITZ HAPPY a stout run defense.</p></div>`;
    h = h.replace('<div class="homegrid"><div class="panel"><h3>STAFF</h3>', panel + '<div class="homegrid"><div class="panel"><h3>STAFF</h3>');
    if (W.coach && W.coach.rebuild) h = h.replace(/<p>LEVEL (\d+) · XP/, '<p><b class="y">REBUILD CHALLENGE: DOUBLE XP</b></p><p>LEVEL $1 · XP');
  } catch (e) { console.warn(e); }
  return h;
};

// ---------------------------------------------------------------------
// College Mode: injuries
// ---------------------------------------------------------------------
const X36_INJ = [['Ankle sprain', 1, 2], ['Hamstring', 1, 3], ['Concussion', 1, 2], ['Shoulder', 2, 4], ['Knee sprain', 2, 5], ['Broken hand', 3, 5], ['High ankle sprain', 3, 6], ['Torn ACL', 99, 99]];
function x36InjLabel(p) { return p.inj ? `${p.inj.type}${p.inj.season ? ' · OUT FOR THE SEASON' : ` · ${p.inj.wk} WK${p.inj.wk > 1 ? 'S' : ''}`}` : ''; }
function x36InjWeek(W) {
  const news = [];
  for (const t of W.schools) {
    for (const p of t.roster) if (p.inj && !p.x31me && !p.inj.season) { p.inj.wk--; if (p.inj.wk <= 0) { p.inj = null; if (t.id === W.user) news.push(`${p.pos} ${p.fn} ${p.ln} is back from injury.`); } }
    for (const pos of POS_LIST) {
      if (pos === 'K' || pos === 'P') continue;
      for (const p of depth(t, pos).slice(0, STARTERS[pos] || 1)) {
        if (p.inj || p.x31me || rnd() > 0.011) continue;
        const r = rnd(), I = r < 0.02 ? X36_INJ[7] : X36_INJ[Math.floor(rnd() * 7)];
        p.inj = I[1] >= 99 ? { type: I[0], wk: 99, season: true } : { type: I[0], wk: rint(I[1], I[2]) };
        if (t.id === W.user) news.push(`INJURY: ${p.pos} ${p.fn} ${p.ln} (${p.ovr}), ${x36InjLabel(p).toLowerCase()}.`);
        else if (p.ovr >= 80 && p.inj.wk >= 3) news.push(`${t.city} loses ${p.pos} ${p.fn} ${p.ln}: ${x36InjLabel(p).toLowerCase()}.`);
      }
    }
  }
  for (const n of news.reverse()) W.news.unshift(n);
  W.x36inj = news.filter(n => n.startsWith('INJURY')).length;
}
const _x36GameHook = window.x30UserGameHook;
window.x30UserGameHook = function (W) {
  _x36GameHook && _x36GameHook.apply(this, arguments);
  try { if (W.coach && X30UI.mode === 'coach' && W === X30UI.W) x36InjWeek(W); } catch (e) { console.warn(e); }
};
const _x36After = x30AfterAdvance;
x30AfterAdvance = function () {
  const W = X30UI.W, n = W && X30UI.mode === 'coach' ? W.x36inj : 0;
  if (W) W.x36inj = 0;
  const r = _x36After.apply(this, arguments);
  if (n) setTimeout(() => toast(`${n} of your players got hurt. Check the ROSTER tab.`, true), 2600);
  return r;
};

// ---------------------------------------------------------------------
// College Mode: roster with injuries, and a player card for every name
// ---------------------------------------------------------------------
x33RosterHtml = function (W) {
  const u = x30User(W), rows = u.roster.slice().sort((a, b) => POS_LIST.indexOf(a.pos) - POS_LIST.indexOf(b.pos) || b.ovr - a.ovr);
  const hurt = rows.filter(p => p.inj);
  return `${hurt.length ? `<div class="panel"><h3>INJURY REPORT</h3>${hurt.map(p => `<div class="goal"><span><a class="x36pl" data-act="x36P" data-id="${p.id}">${p.pos} ${esc(p.fn)} ${esc(p.ln)}</a> <small class="muted">OVR ${p.ovr}</small></span><b class="neg">${esc(x36InjLabel(p).toUpperCase())}</b></div>`).join('')}<p class="small muted">Injured players drop to the bottom of the depth chart until they're healthy.</p></div>` : ''}
    <div class="panel"><h3>ROSTER · ${u.roster.length} PLAYERS · TEAM OVR ${x30Ovr(u)}</h3><p class="small muted">Click a name for the player card. Dev traits show after a player's first season. MOOD drops for good backups who aren't playing.</p>
    <table class="tbl rows"><tr><th>NAME</th><th>POS</th><th>CLASS</th><th>OVR</th><th>DEV</th><th>STARS</th><th>MOOD</th></tr>
    ${rows.map(p => `<tr><td><a class="x36pl" data-act="x36P" data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}</a>${p.xfer ? ' <span class="x30badge">TRANSFER</span>' : ''}${p.inj ? ' <b class="neg">INJ</b>' : ''}</td><td>${p.pos}</td><td>${X30_CLS[p.cls] || 'SR'}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td>${p.devK ? X30_DEV[p.dev][0] : '?'}</td><td class="small">${p.stars ? x30Stars(p.stars) : ''}</td><td class="small">${x33MoodTxt(p)}</td></tr>`).join('')}</table></div>`;
};
function x36Find(W, id) { for (const t of W.schools) { const p = t.roster.find(q => q.id === id); if (p) return { p, t }; } return null; }
function x36PlayerCard(id) {
  const W = X30UI.W; if (!W) return;
  const f = x36Find(W, id); if (!f) return;
  const { p, t } = f, w = OVR_W[p.pos] || {};
  const order = ATTRS.slice().sort((a, b) => (w[b] || 0) - (w[a] || 0)).filter(k => w[k]);
  const bars = order.map(k => `<div class="attr ${w[k] ? 'key' : ''}"><span>${ATTR_NAMES[k] || k}</span><i><b style="width:${p.a[k]}%" class="${ovrCls(p.a[k])}bg"></b></i><em>${p.a[k]}</em></div>`).join('');
  let line = ''; try { const s = typeof x33Ps === 'function' ? x33Ps(W)[p.id] : null; if (s && s.l) line = x30LineTxt(s.l); } catch (e) { }
  const st = depth(t, p.pos), slot = st.indexOf(p) + 1, n = STARTERS[p.pos] || 1;
  modal(`<h2>${p.pos} ${esc(p.fn)} ${esc(p.ln)}${p.num != null ? ` <small>#${p.num}</small>` : ''}</h2>
    <p>${teamChip(t)} ${esc(t.city)} ${esc(t.name)} · ${X30_CLS[p.cls] || 'SR'} · OVR <b class="${ovrCls(p.ovr)}">${p.ovr}</b>${p.stars ? ` · ${x30Stars(p.stars)}` : ''}</p>
    <p class="small">DEPTH: ${slot && slot <= n ? '<b class="pos">STARTER</b>' : `#${slot || '?'} AT ${p.pos}`} · DEV: ${p.devK ? X30_DEV[p.dev][0] : 'UNKNOWN'} · MOOD: ${x33MoodTxt(p)}${p.inj ? ` · <b class="neg">${esc(x36InjLabel(p).toUpperCase())}</b>` : ''}${p.xfer ? ' · TRANSFER' : ''}</p>
    <div class="panel"><h3>RATINGS</h3>${bars}</div>
    <div class="panel"><h3>${W.year} SEASON</h3><p class="small">${line ? esc(line) : '<span class="muted">No stats yet this season.</span>'}</p></div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
document.addEventListener('click', (ev) => {
  // names in the depth chart open the card too
  const dc = ev.target.closest('.x33dc > span:first-child');
  const b = ev.target.closest('[data-act="x36P"]');
  let id = b ? +b.dataset.id : null;
  if (!b && dc) { const btn = dc.parentElement.querySelector('[data-id]'); if (btn) id = +btn.dataset.id; }
  if (id == null || X30UI.mode !== 'coach') return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.init(); SFX.click(); } catch (e) { }
  x36PlayerCard(id);
}, true);

// ---------------------------------------------------------------------
// Career Mode: training focus, LEGACY tab
// ---------------------------------------------------------------------
const _x36Plan = x31ApplyPlan;
x31ApplyPlan = function (C, me) {
  const out = _x36Plan.apply(this, arguments);
  try {
    const P = C.plan, k = P.attr;
    if (P.train && k && me.a[k] != null && me.a[k] < 99) {
      C.focF = (C.focF || 0) + P.train * 0.5;
      let n = 0; while (C.focF >= 1 && me.a[k] < 99) { C.focF--; me.a[k]++; n++; }
      if (n) { me.ovr = calcOvr(me.pos, me.a); out.push(`focus drills: ${ATTR_NAMES[k] || k} +${n}`); }
    }
  } catch (e) { console.warn(e); }
  return out;
};
const _x36Week = x31WeekHtml;
x31WeekHtml = function (C) {
  let h = _x36Week.apply(this, arguments);
  try {
    const me = x31Me(), ks = ATTRS.filter(k => OVR_W[me.pos][k]);
    if (!ks.includes(C.plan.attr)) C.plan.attr = ks[0];
    const sel = `<div class="goal"><span><b>TRAINING FOCUS</b><br><small class="muted">Every 2 training sessions also add +1 to this rating</small></span><select id="x36focus">${ks.map(k => `<option value="${k}" ${k === C.plan.attr ? 'selected' : ''}>${ATTR_NAMES[k] || k} ${me.a[k]}</option>`).join('')}</select></div>`;
    h = h.replace(/(Practice drills: 1-2 skill points each<\/small><\/span>[\s\S]*?<\/div>)/, '$1' + sel);
  } catch (e) { console.warn(e); }
  return h;
};
document.addEventListener('change', (ev) => {
  if (ev.target && ev.target.id === 'x36focus' && window.X31C) { X31C.plan.attr = ev.target.value; x31Save(); toast(`Training focus: ${ATTR_NAMES[ev.target.value] || ev.target.value}`); }
});
const _x36Render = x31Render;
x31Render = function () {
  const r = _x36Render.apply(this, arguments);
  try {
    const C = window.X31C, b = document.querySelector('#x30Nav [data-t="home"]');
    if (C && b && b.textContent === 'DRAFT') { if (C.stage === 'retired') b.textContent = 'LEGACY'; else if (C.stage === 'pro') b.textContent = 'PRO CAREER'; }
  } catch (e) { }
  return r;
};

(function () {
  const st = document.createElement('style');
  st.textContent = '.x36pl{cursor:pointer;color:inherit;text-decoration:underline dotted}.x36pl:hover{color:#ffd000}.x33dc>span:first-child{cursor:pointer}.x33dc>span:first-child:hover{color:#ffd000}#x36focus{font:inherit;font-size:9px;background:#000;color:#fff;border:2px solid #fff;padding:2px}';
  document.head.appendChild(st);
})();
