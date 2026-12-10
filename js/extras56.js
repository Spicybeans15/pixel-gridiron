// =====================================================================
// extras56 (v1.03): job offers every offseason
// - Franchise: after the owner review, other teams call. Take a job or STAY.
// - College: offers come after any decent season (not just great ones),
//   including steps sideways, and you can STAY at your school.
// Staying shows loyalty: +4 job security.
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// Franchise
// ---------------------------------------------------------------------
function x56Pct(t) { const g = t.w + t.l + t.t; return g ? (t.w + t.t / 2) / g : 0.5; }
function x56FranOffers() {
  const L = LEAGUE, u = userTeam(), good = x56Pct(u) >= 0.6 || (L.champions[0] && L.champions[0].season === L.season && L.champions[0].team === u.id);
  const others = standingsSort(L.teams.filter(t => t.id !== L.user)); // best first
  const out = [];
  // teams at the bottom just fired their coach and want a fresh start
  const bottom = shuffle(others.slice(-10)).slice(0, x56Pct(u) >= 0.45 ? 2 : 1);
  out.push(...bottom);
  // a winner gets a call from a contender too
  if (good) { const top = others.slice(0, 12).filter(t => !out.includes(t)); if (top.length) out.unshift(pick(top)); }
  else if (x56Pct(u) >= 0.45) { const mid = others.slice(10, 22).filter(t => !out.includes(t)); if (mid.length) out.push(pick(mid)); }
  return out.slice(0, 3).map(t => t.id);
}
const _x56Review = ownerReview;
ownerReview = function () {
  const L = LEAGUE, was = L.owner && L.owner.reviewed;
  _x56Review.apply(this, arguments);
  try {
    if (was === L.season || !L.owner || L.owner.fired) return;
    L.x56jobs = { season: L.season, ids: x56FranOffers(), open: true };
    if (L.x56jobs.ids.length) L.news.unshift(`JOB OFFERS: ${L.x56jobs.ids.length} team${L.x56jobs.ids.length > 1 ? 's want' : ' wants'} to talk to you about running their team.`);
  } catch (e) { console.warn(e); }
};
function x56FranOpen() { const L = window.LEAGUE, J = L && L.x56jobs; return J && J.open && J.season === L.season && J.ids.length && L.phase !== 'regular' && L.phase !== 'playoffs' ? J : null; }
function x56FranHtml() {
  const J = x56FranOpen(); if (!J) return '';
  const L = LEAGUE, u = userTeam();
  return `<div class="panel x56jobs"><h3>JOB OFFERS</h3><p class="small">Other teams want you to run their team. Take a job and start fresh with a new roster, a new owner and new goals, or stay with ${esc(u.city)} (+4 job security for your loyalty).</p>
    <table class="tbl rows">${J.ids.map(id => { const t = L.teams[id], r = teamRatings(t); return `<tr><td>${teamChip(t)} ${esc(t.city)} ${esc(t.name)}</td><td>${record(t)}</td><td>OVR <span class="${ovrCls(r.ovr)}">${r.ovr}</span></td><td>CAP ${money(capSpace(t))}</td><td><button class="btn xs" data-act="x56Take" data-id="${id}">TAKE THE JOB</button></td></tr>`; }).join('')}</table>
    <div class="center"><button class="btn" data-act="x56Stay">STAY WITH ${esc(u.city.toUpperCase())}</button></div></div>`;
}
const _x56Owner = ownerModal;
ownerModal = function (o) {
  _x56Owner.apply(this, arguments);
  try {
    const cs = document.querySelectorAll('#modal .center'), h = x56FranHtml(), c = cs[cs.length - 1];
    if (h && c) c.insertAdjacentHTML('beforebegin', h);
  } catch (e) { console.warn(e); }
};
const _x56Home = Hub.r_home;
Hub.r_home = function () {
  const h = _x56Home.apply(this, arguments);
  try { const add = x56FranHtml(); if (add) return add + h; } catch (e) { console.warn(e); }
  return h;
};

// ---------------------------------------------------------------------
// College
// ---------------------------------------------------------------------
const _x56CEnd = x30SeasonEnd;
x30SeasonEnd = function (W) {
  const r = _x56CEnd.apply(this, arguments);
  try {
    const R = W.review;
    if (!R || R.fired || R.x56 || X30UI.mode !== 'coach' || W !== X30UI.W || !W.coach) return r;
    R.x56 = 1;
    const u = x30User(W), have = R.offers || [], open = W.openJobs || [];
    if (have.length >= 3) return r;
    const lo = u.w >= 8 ? u.prest : u.w >= 5 ? u.prest - 1 : 0, hi = u.w >= 8 ? u.prest + 2 : u.prest + 1;
    let pool = W.schools.filter(t => t.id !== u.id && !have.includes(t.id) && t.prest >= lo && t.prest <= hi);
    if (u.w < 5) pool = pool.filter(t => open.includes(t.id) && t.prest <= u.prest); // a rough year: only jobs nobody else wants
    const ord = pool.filter(t => open.includes(t.id)).concat(shuffle(pool.filter(t => !open.includes(t.id))));
    const n = u.w >= 5 ? 3 : 1;
    R.offers = have.concat(ord.slice(0, Math.max(0, n - have.length)).map(t => t.id));
  } catch (e) { console.warn(e); }
  return r;
};
const _x56Off = x30OffHtml;
x30OffHtml = function (W) {
  let h = _x56Off.apply(this, arguments);
  try {
    const R = W.review || {};
    if (W.offStep === 'review' && X30UI.mode === 'coach') {
      const i = h.indexOf('<h3>JOB OFFERS</h3>');
      if (i >= 0 && !R.took) {
        h = h.replace('<p class="small">Bigger programs want you. Take a job now, or stay and keep building.</p>', '<p class="small">Other programs want you. Take a job now, or stay and keep building (+4 job security for your loyalty).</p>');
        const j = h.indexOf('</table>', h.indexOf('<h3>JOB OFFERS</h3>'));
        if (j >= 0) h = h.slice(0, j + 8) + `<div class="center"><button class="btn" data-act="x56CStay">STAY AT ${esc(x30User(W).city.toUpperCase())}</button></div>` + h.slice(j + 8);
      }
      if (R.x56stay) h = h.replace('<div class="center">', `<p class="pos">You turned down the offers and stayed at ${esc(x30User(W).city)}. +4 job security.</p><div class="center">`);
    }
  } catch (e) { console.warn(e); }
  return h;
};

document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-act^="x56"]'); if (!b) return;
  ev.stopImmediatePropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  const d = b.dataset;
  try {
    if (d.act === 'x56Take') {
      const L = LEAGUE, J = x56FranOpen(); if (!J || !J.ids.includes(+d.id)) return;
      J.open = false; takeJob(+d.id); closeModal(); saveLeague(); Hub.tab = 'home'; Hub.render();
      toast(`Welcome to ${L.teams[+d.id].city}!`);
    } else if (d.act === 'x56Stay') {
      const L = LEAGUE, J = x56FranOpen(); if (!J) return;
      J.open = false; L.owner.sec = clamp(L.owner.sec + 4, 0, 100);
      L.news.unshift(`You turned down other teams to stay with ${userTeam().city}. The owner noticed: job security +4.`);
      saveLeague(); closeModal(); Hub.render(); toast('You stayed. Job security +4.');
    } else if (d.act === 'x56CStay') {
      const W = X30UI.W, R = W && W.review; if (!R || !R.offers || !R.offers.length) return;
      R.offers = []; R.x56stay = 1; W.coach.sec = clamp(W.coach.sec + 4, 0, 100);
      W.news.unshift(`${W.coach.fn} ${W.coach.ln} turns down other programs to stay at ${x30User(W).city}.`);
      x30Save(); x30Render(); toast('You stayed. Job security +4.');
    }
  } catch (e) { console.warn(e); }
}, true);
