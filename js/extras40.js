// =====================================================================
// extras40: College Mode phase 2, roster decisions
// - a weekly practice plan per unit: FULL PADS / LIGHT / REST (growth vs injuries and mood)
// - redshirts: sit a freshman for the season and keep his year of eligibility
// - roster GPA: midterms can make a player ineligible; hire tutors
// - Players Leaving: try to talk early declarers into staying
// - new facilities: Academic Center, Medical Center, Film Room
// - mood with reasons on the player card
// =====================================================================
'use strict';
function x40On(W) { return X30UI.mode === 'coach' && W && W.coach && W === X30UI.W; }
const X40_OFF = ['QB', 'RB', 'WR', 'TE', 'OL'], X40_DEF = ['DL', 'LB', 'CB', 'S'];
const X40_PP = { full: ['FULL PADS', 'Fastest growth, more injuries, players grumble'], light: ['LIGHT', 'Normal growth and risk'], rest: ['REST', 'No growth, half the injuries, happier players'] };
function x40PP(W) { return W.pp || (W.pp = { off: 'light', def: 'light' }); }
function x40Unit(pos) { return X40_OFF.includes(pos) ? 'off' : X40_DEF.includes(pos) ? 'def' : null; }
function x40Fac(W) { const F = W.prog.fac; for (const k of ['acad', 'med', 'film']) if (F[k] == null) F[k] = 1; return F; }
function x40Gpa(p) { if (p.gpa == null) p.gpa = round2(clamp(2.95 + gauss() * 0.45, 1.6, 4)); return p.gpa; }
function x40Bump(p) {
  const w = OVR_W[p.pos] || {}, ks = ATTRS.filter(k => w[k] && p.a[k] < 99); if (!ks.length) return false;
  const k = pick(ks); p.a[k]++; p.ovr = calcOvr(p.pos, p.a); return true;
}

// ---------------------------------------------------------------------
// weekly: practice, GPA, redshirts, medical
// ---------------------------------------------------------------------
const _x40Inj = x36InjWeek;
x36InjWeek = function (W) {
  // a REST unit skips half of this week's injury rolls (the roll skips flagged players)
  const tmp = [];
  try {
    if (x40On(W) && W.user != null) { const PP = x40PP(W), u = x30User(W); for (const p of u.roster) { const un = x40Unit(p.pos); if (un && PP[un] === 'rest' && !p.x31me && rnd() < 0.5) { p.x31me = true; tmp.push(p); } } }
  } catch (e) { }
  try { return _x40Inj.apply(this, arguments); } finally { for (const p of tmp) delete p.x31me; }
};
const _x40Hook = window.x30UserGameHook;
window.x30UserGameHook = function (W, g, won) {
  _x40Hook && _x40Hook.apply(this, arguments);
  if (!x40On(W)) return;
  try {
    const u = x30User(W), PP = x40PP(W), F = x40Fac(W), news = [];
    let grew = 0;
    for (const p of u.roster) {
      const un = x40Unit(p.pos);
      if (un && !p.inj) {
        const m = PP[un];
        if (rnd() < ({ full: 0.07, light: 0.03, rest: 0 }[m] + (m !== 'rest' ? (F.film - 1) * 0.006 : 0)) && x40Bump(p)) grew++;
        x33Mor(p); p.mor = clamp(p.mor + (m === 'full' ? -1 : m === 'rest' ? 1 : 0), 0, 100);
      }
      // the medical center speeds recovery
      if (p.inj && !p.inj.season && p.inj.wk > 1 && rnd() < (F.med - 1) * 0.1) p.inj.wk--;
      // grades
      x40Gpa(p);
      p.gpa = round2(clamp(p.gpa + (rnd() - 0.52) * 0.12 + (W.tutorY === W.year ? 0.025 : 0) + (F.acad - 1) * 0.008, 0.5, 4));
      // redshirts burn after 4 games
      if (p.rs) { const s = x33Ps(W)[p.id]; if (s && s.g > 4) { p.rs = false; p.rsU = true; news.push(`${p.pos} ${p.fn} ${p.ln} played his 5th game: his redshirt is burned.`); } }
    }
    // full pads: a few more knocks
    for (const un of ['off', 'def']) if (PP[un] === 'full') for (const pos of (un === 'off' ? X40_OFF : X40_DEF)) for (const p of depth(u, pos).slice(0, STARTERS[pos] || 1)) {
      if (p.inj || rnd() > 0.007) continue; const I = X36_INJ[Math.floor(rnd() * 5)]; p.inj = { type: I[0], wk: rint(I[1], I[2]) };
      news.push(`PRACTICE INJURY: ${p.pos} ${p.fn} ${p.ln}, ${x36InjLabel(p).toLowerCase()}.`);
    }
    if (grew) news.push(`PRACTICE: ${grew} player${grew > 1 ? 's' : ''} improved this week.`);
    // midterms
    if (W.phase === 'regular' && W.week >= 7 && W.midY !== W.year) {
      W.midY = W.year;
      const out = u.roster.filter(p => !p.x31me && x40Gpa(p) < 2);
      for (const p of out) if (!p.inj) p.inj = { type: 'Academically ineligible', wk: 1 };
      news.push(out.length ? `MIDTERMS: ${out.length} player${out.length > 1 ? 's are' : ' is'} academically ineligible this week: ${out.map(p => `${p.pos} ${p.ln}`).join(', ')}.` : 'MIDTERMS: everybody passed. Nobody is ineligible.');
    }
    for (const n of news.reverse()) W.news.unshift(n);
  } catch (e) { console.warn(e); }
};
// redshirted freshmen sit at the bottom of the depth chart
const _x40Depth = depth;
depth = function (team, pos) {
  const arr = _x40Depth.apply(this, arguments);
  try {
    if (X30UI.mode === 'coach' && team && team.college && X30UI.W && team.id === X30UI.W.user && arr.some(p => p.rs)) return arr.filter(p => !p.rs).concat(arr.filter(p => p.rs));
  } catch (e) { }
  return arr;
};
// a redshirt year doesn't count: the class stays, the player still grows (a bit more)
const _x40Prog = x30Progress;
x30Progress = function (W) {
  const keep = [];
  try { if (x40On(W) && W.user != null) for (const p of x30User(W).roster) if (p.rs) keep.push([p, p.cls]); } catch (e) { }
  const r = _x40Prog.apply(this, arguments);
  for (const [p, c] of keep) { p.cls = c; p.exp = c; p.rs = false; p.rsU = true; x30Grow(p, rint(1, 3)); }
  try { if (keep.length) W.news.unshift(`REDSHIRTS: ${keep.map(([p]) => `${p.pos} ${p.ln}`).join(', ')} keep${keep.length === 1 ? 's' : ''} a year of eligibility.`); } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// screens
// ---------------------------------------------------------------------
const _x40Home = x30HomeHtml;
x30HomeHtml = function (W) {
  let h = _x40Home.apply(this, arguments);
  if (!x40On(W) || W.phase === 'off') return h;
  try {
    const PP = x40PP(W);
    const row = (un, n) => `<div class="goal"><span><b>${n}</b><br><small class="muted">${esc(X40_PP[PP[un]][1])}</small></span><span>${Object.keys(X40_PP).map(k => `<button class="btn xs ${PP[un] === k ? 'x40on' : ''}" data-act="x40PP" data-u="${un}" data-v="${k}">${X40_PP[k][0]}</button>`).join(' ')}</span></div>`;
    const pp = `<div class="panel"><h3>PRACTICE PLAN</h3>${row('off', 'OFFENSE')}${row('def', 'DEFENSE')}<p class="small muted">Takes effect every game week. The Film Room adds growth, the Medical Center speeds recovery.</p></div>`;
    h = h.replace('<div class="panel"><h3>RECRUITING</h3>', pp + '<div class="panel"><h3>RECRUITING</h3>');
  } catch (e) { console.warn(e); }
  return h;
};
const _x40Roster = x33RosterHtml;
x33RosterHtml = function (W) {
  let h = _x40Roster.apply(this, arguments);
  if (!x40On(W)) return h;
  try {
    const u = x30User(W);
    for (const p of u.roster) if (p.rs) h = h.split(`data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}</a>`).join(`data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}</a> <span class="x30badge">RS</span>`);
    const rs = u.roster.filter(p => p.rs).length, gp = u.roster.map(x40Gpa), avg = gp.reduce((s, x) => s + x, 0) / (gp.length || 1);
    const risk = u.roster.filter(p => !p.x31me && p.gpa < 2.3).sort((a, b) => a.gpa - b.gpa);
    const tut = W.tutorY === W.year;
    const acad = `<div class="homegrid"><div class="panel"><h3>ACADEMICS · TEAM GPA ${avg.toFixed(2)}</h3>
      ${risk.length ? risk.slice(0, 8).map(p => `<div class="goal"><span><a class="x36pl" data-act="x36P" data-id="${p.id}">${p.pos} ${esc(p.fn)} ${esc(p.ln)}</a></span><b class="${p.gpa < 2 ? 'neg' : 'y'}">GPA ${p.gpa.toFixed(2)}</b></div>`).join('') : '<p class="small pos">Nobody is at risk.</p>'}
      <p class="small muted">Below 2.00 at midterms (week 7) means a one-game suspension.</p>
      <div class="center"><button class="btn xs" data-act="x40Tutor" ${tut ? 'disabled' : ''}>${tut ? 'TUTORS HIRED ✓' : `HIRE TUTORS FOR THE SEASON ${money(0.4)}`}</button></div></div>
      <div class="panel"><h3>REDSHIRTS · ${rs}</h3><p class="small">Freshmen you redshirt sit at the bottom of the depth chart and keep a year of eligibility (and grow a little extra). Play one in more than 4 games and the redshirt is burned. Open a freshman's player card to redshirt him.</p></div></div>`;
    return acad + h;
  } catch (e) { console.warn(e); return h; }
};
const _x40Prog2 = x30ProgramHtml;
x30ProgramHtml = function (W) {
  const h = _x40Prog2.apply(this, arguments);
  if (!x40On(W)) return h;
  try {
    const F = x40Fac(W);
    const fac = [['acad', 'ACADEMIC CENTER', 'Players\' GPAs drift up instead of down'], ['med', 'MEDICAL CENTER', 'Injured players come back sooner'], ['film', 'FILM ROOM', 'Practice develops players faster']];
    return h + `<div class="panel"><h3>MORE FACILITIES</h3>${fac.map(([k, n, d]) => `<div class="goal"><span><b>${n}</b> LV ${F[k]}/5<br><small class="muted">${d}</small></span>${F[k] < 5 ? `<button class="btn xs" data-act="x30Fac" data-k="${k}">UPGRADE ${money(x30FacCost(W, k))}</button>` : '<b class="pos">MAX</b>'}</div>`).join('')}</div>`;
  } catch (e) { console.warn(e); return h; }
};
// Players Leaving: talk early declarers into one more year
function x40PersChance(W, p) { const u = x30User(W); return clamp(0.3 + (x33Mor(p) - 60) / 150 + u.prest * 0.03 - (p.ovr - 74) * 0.03 + (W.coach.lvl - 1) * 0.02, 0.05, 0.75); }
const _x40Off = x30OffHtml;
x30OffHtml = function (W) {
  let h = _x40Off.apply(this, arguments);
  try {
    if (!x40On(W) || W.offStep !== 'leaving' || !W.leaving) return h;
    const u = x30User(W), left = 2 - (W.persY === W.year ? W.persN || 0 : 0);
    const dec = W.leaving.filter(x => x.why === 'DECLARED').map(x => ({ x, p: u.roster.find(p => p.id === x.id) })).filter(o => o.p);
    const tried = W.persTried || [];
    const kept = (W.persKept || []).filter(k => k.y === W.year);
    if (!dec.length && !kept.length) return h;
    const panel = `<div class="panel"><h3>TALK THEM INTO STAYING · ${left} TR${left === 1 ? 'Y' : 'IES'} LEFT</h3>
      ${dec.map(({ p }) => `<div class="goal"><span>${p.pos} ${esc(p.fn)} ${esc(p.ln)} <small class="muted">OVR ${p.ovr} · MOOD ${x33Mor(p)} · ~${Math.round(x40PersChance(W, p) * 100)}%</small></span>${tried.includes(p.id) ? '<b class="neg">HE\'S GONE</b>' : `<button class="btn xs" data-act="x40Pers" data-id="${p.id}" ${left > 0 ? '' : 'disabled'}>MAKE YOUR PITCH</button>`}</div>`).join('')}
      ${kept.map(k => `<div class="small pos">✓ ${esc(k.n)} is coming back for his senior year.</div>`).join('')}
      <p class="small muted">Happy players and good programs keep their stars. You get 2 tries each offseason.</p></div>`;
    h = h.replace('<div class="center"><button class="btn big" data-act="x30Off"', panel + '<div class="center"><button class="btn big" data-act="x30Off"');
  } catch (e) { console.warn(e); }
  return h;
};
// the player card: GPA, redshirt, and why he feels the way he does
function x40MoodWhy(W, t, p) {
  const out = [], pos = p.pos, d = depth(t, pos), n = STARTERS[pos] || 1, i = d.indexOf(p), last = d[Math.min(n, d.length) - 1];
  if (i >= 0 && i < n) out.push([3, 'starting every week']);
  else if (last && p.ovr >= last.ovr - 3 && p.cls >= 1) out.push([-4, 'good enough to start but sitting']);
  else if (p.cls >= 2) out.push([-1, 'an upperclassman stuck on the bench']);
  const un = x40Unit(pos), PP = x40PP(W);
  if (un && PP[un] === 'full') out.push([-1, 'full-pads practices']);
  if (un && PP[un] === 'rest') out.push([1, 'light practice weeks']);
  if (p.inj) out.push([0, 'injured: waiting to get back']);
  if (p.x40stay) out.push([0, 'came back after you talked him into staying']);
  return out;
}
const _x40Card = x36PlayerCard;
x36PlayerCard = function (id) {
  _x40Card.apply(this, arguments);
  try {
    const W = X30UI.W; if (!x40On(W)) return;
    const f = x36Find(W, id); if (!f || f.t.id !== W.user) return;
    const p = f.p, why = x40MoodWhy(W, f.t, p), gpa = x40Gpa(p);
    const canRs = p.cls === 0 && !p.rsU && !p.x31me;
    const html = `<div class="panel"><h3>MOOD ${x33Mor(p)}/100 · GPA <span class="${gpa < 2 ? 'neg' : gpa < 2.3 ? 'y' : ''}">${gpa.toFixed(2)}</span></h3>
      ${why.map(([v, t]) => `<div class="small">${v ? `<b class="${v > 0 ? 'pos' : 'neg'}">${v > 0 ? '+' : ''}${v}/WK</b>` : '·'} ${esc(t)}</div>`).join('') || '<p class="small muted">Nothing is moving his mood right now.</p>'}
      ${p.rs ? `<p class="small y">REDSHIRTED this season.</p><button class="btn xs" data-act="x40Rs" data-id="${p.id}">REMOVE REDSHIRT</button>` : canRs ? `<button class="btn xs" data-act="x40Rs" data-id="${p.id}">REDSHIRT HIM THIS SEASON</button>` : p.rsU ? '<p class="small muted">Redshirt year already used.</p>' : ''}</div>`;
    const btns = [...document.querySelectorAll('[data-act="closeModal"]')], last = btns[btns.length - 1];
    if (last && last.parentElement) last.parentElement.insertAdjacentHTML('beforebegin', html);
  } catch (e) { console.warn(e); }
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x40"]'); if (!b) return;
  const W = X30UI.W; if (!x40On(W)) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.init(); SFX.click(); } catch (e) { }
  const a = b.dataset.act;
  if (a === 'x40PP') { x40PP(W)[b.dataset.u] = b.dataset.v; x30Save(); return x30Render(); }
  if (a === 'x40Tutor') {
    if (W.tutorY === W.year) return; if (W.prog.wallet < 0.4) return toast('Not enough booster money.', true);
    W.prog.wallet = round2(W.prog.wallet - 0.4); W.tutorY = W.year;
    for (const p of x30User(W).roster) if (x40Gpa(p) < 2.6) p.gpa = round2(p.gpa + 0.2);
    x30Save(); x30Render(); return toast('Tutors hired. Struggling players get a boost right away.');
  }
  if (a === 'x40Rs') {
    const f = x36Find(W, +b.dataset.id); if (!f) return; const p = f.p;
    if (p.rs) p.rs = false; else if (p.cls === 0 && !p.rsU) { const s = x33Ps(W)[p.id]; if (s && s.g > 4) return toast('He has already played more than 4 games.', true); p.rs = true; }
    x30Save(); closeModal(); x30Render(); return x36PlayerCard(p.id);
  }
  if (a === 'x40Pers') {
    if (W.persY !== W.year) { W.persY = W.year; W.persN = 0; W.persTried = []; W.persKept = []; }
    if (W.persN >= 2) return;
    const u = x30User(W), p = u.roster.find(q => q.id === +b.dataset.id); if (!p) return;
    W.persN++;
    if (rnd() < x40PersChance(W, p)) {
      W.leaving = W.leaving.filter(x => x.id !== p.id); p.x40stay = true; p.mor = clamp(x33Mor(p) + 10, 0, 100);
      W.persKept.push({ y: W.year, n: `${p.pos} ${p.fn} ${p.ln}` }); W.news.unshift(`${p.pos} ${p.fn} ${p.ln} is returning to ${u.city} for his senior year!`);
      toast(`${p.fn} ${p.ln}: "Alright, coach. One more year."`);
    } else { W.persTried.push(p.id); toast(`${p.fn} ${p.ln}: "Sorry, coach. My mind's made up."`, true); }
    x30Save(); x30Render();
  }
}, true);
(function () {
  const st = document.createElement('style');
  st.textContent = `.btn.x40on{background:#ffd000;color:#120e1e}`;
  document.head.appendChild(st);
})();
