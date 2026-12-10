// =====================================================================
// extras51: the athlete's ceiling and legacy (phase 9) — Career Mode
// - PHYSIQUE and CEILINGS at creation: height and weight shift ratings and rating ceilings,
//   and a pool of ceiling points (dearer the higher you go). The archetype label follows your build.
// - LEGACY meter: good games, rival wins, awards and degrees. Optional OVR CEILING MODE (off by default).
// - CEILING RAISERS earned from big awards and legacy tiers: +2 to one rating's ceiling
// - END-OF-SEASON COACH REVIEW: grades, next season's perk, captains, warnings, a revoked scholarship
// - LIVE GAME GRADE on the play-call screen, and benching for a quarter after a disastrous one (toggle)
// - EXAMS as a 5-question quiz from your major (the meter is still there)
// - 3 OFF-FIELD ABILITIES picked at creation; each sleeps while its meter (GPA, trust, fans) is low
// =====================================================================
'use strict';

const X51_HT = { QB: 75, RB: 70, WR: 73, TE: 77, OL: 77, DL: 76, LB: 74, CB: 71, S: 72, K: 72, P: 74 };
const X51_WT = { QB: 220, RB: 210, WR: 195, TE: 250, OL: 310, DL: 285, LB: 235, CB: 190, S: 205, K: 190, P: 205 };
const X51_HMOD = [{ agi: 3, spd: 1, str: -2, cth: -2, blk: -1 }, {}, { cth: 3, str: 1, blk: 1, agi: -3 }];
const X51_WMOD = [{ spd: 3, agi: 2, str: -3, blk: -2, tck: -1 }, {}, { str: 4, blk: 3, tck: 1, spd: -3, agi: -2 }];
const X51_POOL = 14;
const X51_AB = {
  acad: ['ACADEMICS', 'GPA 2.50+', [['FILM BRAIN', '+2 awareness in every game'], ['WEATHERPROOF', 'Never cold in bad weather; +2 hands and accuracy in rain and snow'], ['QUICK STUDY', 'Learn a new playbook in 2 games instead of 4']]],
  lead: ['LEADERSHIP', 'COACH TRUST 45+', [['CLUTCH', 'Heats up in the 4th quarter of close games'], ['STEADY', 'Never starts a game cold'], ['RALLY CRY', '+2 SETTLE DOWN talks a game']]],
  brand: ['BRAND', '1,000+ FANS', [['ROAD DOG', 'Never cold on the road'], ['SHOWTIME', 'Starts hot in rivalry and ranked games'], ['FAN FAVORITE', 'Your home crowd starts 15 louder']]],
};
const X51_TIERS = [[0, 'UNKNOWN'], [60, 'LOCAL HERO'], [150, 'CAMPUS STAR'], [280, 'PROGRAM LEGEND'], [450, 'ALL-TIME GREAT']];
const X51_BIG = ['THE GOLDEN HELMET', 'ALL-AMERICAN', 'NATIONAL CHAMPION'];

function x51Base(pos, k) { return OVR_W[pos] && OVR_W[pos][k] ? 90 : 80; }
function x51StepCost(v) { return v < 93 ? 1 : v < 96 ? 2 : 3; }
function x51PtsCost(pos, pts) { let s = 0; for (const k in pts) { const b = x51Base(pos, k); for (let i = 0; i < pts[k]; i++) s += x51StepCost(b + i); } return s; }
function x51Caps(pos, ht, wt, pts) {
  const o = {};
  for (const k of ATTRS) o[k] = clamp(x51Base(pos, k) + (X51_HMOD[ht][k] || 0) + (X51_WMOD[wt][k] || 0) + ((pts && pts[k]) || 0), 60, 99);
  return o;
}
function x51ArchOf(pos, caps, fallback) {
  const A = X31_ARCH[pos] || []; let best = null, bs = -1e9;
  for (const [n, ks] of A) { const s = ks.reduce((a, k) => a + caps[k] - x51Base(pos, k), 0); if (s > bs) { bs = s; best = n; } }
  return bs > 0 ? best : (fallback || best || 'ATHLETE');
}
function x51HtTxt(pos, i) { const v = (X51_HT[pos] || 73) + (i - 1) * 2; return `${Math.floor(v / 12)}'${v % 12}"`; }
function x51WtTxt(pos, i) { return `${(X51_WT[pos] || 210) + (i - 1) * (pos === 'OL' || pos === 'DL' ? 20 : 15)} LB`; }

// the athlete's ceiling state (older careers: no ceilings, everything 99)
function x51C(C) {
  C = C || window.X31C; if (!C) return null;
  if (!C.x51) {
    const caps = {}; for (const k of ATTRS) caps[k] = 99;
    C.x51 = { caps, ht: 1, wt: 1, abil: {}, leg: (C.awards || []).length * 15, tier: 0, tok: 0, earned: 0, raised: {}, cm: 0, bench: 1, rev: {}, warned: 0, cap: null, legacy: true };
    C.x51.tier = x51TierIdx(C.x51.leg);
  }
  return C.x51;
}
function x51TierIdx(v) { let i = 0; X51_TIERS.forEach(([t], j) => { if (v >= t) i = j; }); return i; }
function x51OvrCap(C) {
  const X = x51C(C); if (!X || !X.cm) return 99;
  const f = (C.stars || 3) >= 4.5 ? 0.7 : 1, L = X.leg;
  return L >= 400 * f ? 99 : L >= 220 * f ? 95 : L >= 100 * f ? 90 : 85;
}
function x51Active(C, k) {
  const X = x51C(C); if (!X) return null;
  for (const g in X51_AB) { if (X.abil[g] !== k) continue; return g === 'acad' ? C.gpa >= 2.5 : g === 'lead' ? C.trust >= 45 : (C.fans || 0) >= 1000; }
  return false;
}
function x51Has(C, k) { const X = C && C.x51; return !!X && Object.values(X.abil).includes(k) && x51Active(C, k); }

// ratings never pass their ceilings
function x51Enforce(C) {
  const X = C && C.x51, me = C && x31Me(); if (!X || !me || !me.a) return;
  let ch = false; for (const k of ATTRS) if (me.a[k] > X.caps[k]) { me.a[k] = X.caps[k]; ch = true; }
  if (ch) me.ovr = calcOvr(me.pos, me.a);
}
const _x51Save = x31Save;
x31Save = function () { try { x51Enforce(window.X31C); } catch (e) { } return _x51Save.apply(this, arguments); };
// growth: points that would pass a ceiling go to ratings that still have room; OVR ceiling mode holds OVR down
const _x51Grow = x30Grow;
x30Grow = function (p, gain) {
  const C = window.X31C;
  if (!p || !p.x31me || !C || !C.x51) return _x51Grow.apply(this, arguments);
  const before = Object.assign({}, p.a);
  const r = _x51Grow.apply(this, arguments);
  try {
    const X = C.x51, target = p.ovr; let lost = false;
    for (const k of ATTRS) if (p.a[k] > X.caps[k]) { p.a[k] = X.caps[k]; lost = true; }
    p.ovr = calcOvr(p.pos, p.a);
    if (lost) { let g = 0; const keys = ATTRS.filter(k => OVR_W[p.pos][k]); while (p.ovr < target && g++ < 200) { const room = keys.filter(k => p.a[k] < X.caps[k]); if (!room.length) break; const k = pick(room); p.a[k]++; p.ovr = calcOvr(p.pos, p.a); } }
    const cap = x51OvrCap(C); let g = 0;
    while (p.ovr > cap && g++ < 200) { const up = ATTRS.filter(k => p.a[k] > before[k]); if (!up.length) break; const k = pick(up); p.a[k]--; p.ovr = calcOvr(p.pos, p.a); }
  } catch (e) { console.warn(e); }
  return r;
};
// buying a point: stop at the ceiling (runs before the Career Mode handler)
window.addEventListener('click', (ev) => {
  const b = ev.target.closest && ev.target.closest('[data-act="x31Up"]'); if (!b) return;
  const C = window.X31C, X = C && C.x51, me = C && x31Me(); if (!X || !me) return;
  const k = b.dataset.k;
  if (me.a[k] >= X.caps[k]) { ev.stopImmediatePropagation(); ev.preventDefault(); return toast(`${(ATTR_NAMES[k] || k).toUpperCase()} is at its ceiling (${X.caps[k]}). Earn a CEILING RAISER to push it higher.`, true); }
  if (X.cm && OVR_W[me.pos][k]) { const a = Object.assign({}, me.a); a[k]++; if (calcOvr(me.pos, a) > x51OvrCap(C)) { ev.stopImmediatePropagation(); ev.preventDefault(); return toast(`OVR CEILING ${x51OvrCap(C)}: grow your LEGACY to raise it.`, true); } }
}, true);

// ---------------------------------------------------------------------
// creation: physique, ceiling points, abilities
// ---------------------------------------------------------------------
function x51BuilderHtml() {
  const B = window._x51B, pos = B.pos, caps = x51Caps(pos, B.ht, B.wt, B.pts), used = x51PtsCost(pos, B.pts);
  const keys = ATTRS.filter(k => OVR_W[pos][k]);
  const sel = (id, n, f) => `<select id="${id}">${[0, 1, 2].map(i => `<option value="${i}" ${B[n] === i ? 'selected' : ''}>${f(pos, i)}</option>`).join('')}</select>`;
  return `<div id="x51build"><h3>BUILD · ${esc(x51ArchOf(pos, caps, B.arch))}</h3>
    <div class="x30form"><label>HEIGHT${sel('x51ht', 'ht', x51HtTxt)}</label><label>WEIGHT${sel('x51wt', 'wt', x51WtTxt)}</label></div>
    <p class="small muted">Taller: better hands, less agility. Heavier: more strength and blocking, less speed. Size moves both your ratings and your ceilings.</p>
    <p class="small">CEILING POINTS <b class="${used > X51_POOL ? 'neg' : 'y'}">${X51_POOL - used}</b> LEFT · each point raises one rating's ceiling (1 point below 93, 2 below 96, 3 above)</p>
    <div class="x51caps">${keys.map(k => `<div class="x31rate"><span>${(ATTR_NAMES[k] || k).toUpperCase()}</span><b>${caps[k]}</b>
      <button class="btn xs" data-act="x51Pt" data-k="${k}" data-v="-1" ${(B.pts[k] || 0) > 0 ? '' : 'disabled'}>−</button><button class="btn xs" data-act="x51Pt" data-k="${k}" data-v="1" ${caps[k] >= 99 || used + x51StepCost(caps[k]) > X51_POOL ? 'disabled' : ''}>+</button></div>`).join('')}</div>
    <h3>OFF-FIELD ABILITIES</h3><p class="small muted">One from each. An ability sleeps while its meter is low.</p>
    <div class="x30form">${Object.entries(X51_AB).map(([g, [n, need, L]]) => `<label>${n} <small class="muted">(${need})</small><select id="x51ab_${g}">${L.map(([a, d]) => `<option value="${a}" ${B.abil[g] === a ? 'selected' : ''} title="${esc(d)}">${a}</option>`).join('')}</select><small class="muted" id="x51abd_${g}">${esc((L.find(x => x[0] === (B.abil[g] || L[0][0])) || L[0])[1])}</small></label>`).join('')}</div></div>`;
}
function x51BuilderDraw() {
  const el = $('#x51build'); if (!el) return;
  el.outerHTML = x51BuilderHtml();
  const B = window._x51B;
  $('#x51ht').onchange = e => { B.ht = +e.target.value; x51BuilderDraw(); };
  $('#x51wt').onchange = e => { B.wt = +e.target.value; x51BuilderDraw(); };
  for (const g in X51_AB) { const s = $('#x51ab_' + g); s.onchange = e => { B.abil[g] = e.target.value; x51BuilderDraw(); }; }
}
function x51Preset() {
  const B = window._x51B, pos = $('#x31pos').value, i = +($('#x31arch') || {}).value || 0, A = (X31_ARCH[pos] || [])[i];
  B.pos = pos; B.pts = {}; B.arch = A ? A[0] : null;
  if (A) for (const k of A[1]) B.pts[k] = 3;
  x51BuilderDraw();
}
const _x51CM = x31CreateModal;
x31CreateModal = function () {
  _x51CM.apply(this, arguments);
  try {
    const bg = [...document.querySelectorAll('#modal h3')].find(h => /BACKGROUND/.test(h.textContent)); if (!bg) return;
    window._x51B = { pos: 'QB', ht: 1, wt: 1, pts: {}, arch: null, abil: { acad: X51_AB.acad[2][0][0], lead: X51_AB.lead[2][0][0], brand: X51_AB.brand[2][0][0] } };
    bg.insertAdjacentHTML('beforebegin', '<div id="x51build"></div>');
    $('#x31pos').addEventListener('change', () => setTimeout(x51Preset, 0));
    $('#x31arch').addEventListener('change', x51Preset);
    x51Preset();
  } catch (e) { console.warn(e); }
};
const _x51Create = x31Create;
x31Create = function () {
  const B = window._x51B ? JSON.parse(JSON.stringify(window._x51B)) : null;
  const r = _x51Create.apply(this, arguments);
  try {
    const C = window.X31C; if (!C || !B || !C.p) return r;
    const p = C.p, pos = p.pos;
    if (x51PtsCost(pos, B.pts) > X51_POOL) B.pts = {};
    const caps = x51Caps(pos, B.ht, B.wt, B.pts);
    for (const k of ATTRS) { const d = Math.round(((X51_HMOD[B.ht][k] || 0) + (X51_WMOD[B.wt][k] || 0)) / 2); p.a[k] = clamp(p.a[k] + d, 20, caps[k]); }
    p.ovr = calcOvr(pos, p.a);
    C.x51 = { caps, ht: B.ht, wt: B.wt, abil: Object.assign({}, B.abil), leg: 0, tier: 0, tok: 0, earned: 0, raised: {}, cm: 0, bench: 1, rev: {}, warned: 0, cap: null };
    C.arch = x51ArchOf(pos, caps, C.arch);
    x31Save();
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// legacy: every game, every season
// ---------------------------------------------------------------------
function x51AddLeg(C, n, notes) {
  const X = x51C(C); if (!X || !n) return;
  const was = X.tier; X.leg += n; X.tier = x51TierIdx(X.leg);
  if (X.tier > was) {
    if (X.earned < 12) { X.tok++; X.earned++; }
    notes && notes.push(`LEGACY: you are now a ${X51_TIERS[X.tier][1]}! +1 CEILING RAISER`);
  }
}
const _x51After = x31AfterWeek;
x31AfterWeek = function () {
  try {
    const C = window.X31C, R = C && C.lastRecap;
    if (R && C.stage === 'college') {
      const X = x51C(C), notes = R.notes || (R.notes = []);
      let n = R.grade === 'A' ? 6 : R.grade === 'B' ? 3 : 0;
      const last = C.season && C.season.games[C.season.games.length - 1], riv = x30Rival(C.W, C.school);
      if (R.won && last && riv && last.opp === riv.abbr && R.grade !== '-') { n += 4; notes.push('RIVAL BEATEN: +4 legacy'); }
      x51AddLeg(C, n, notes);
      if (C._x51notes && C._x51notes.length) { notes.push(...C._x51notes); C._x51notes = []; }
    }
  } catch (e) { console.warn(e); }
  return _x51After.apply(this, arguments);
};
const _x51End = x31SeasonEnd;
x31SeasonEnd = function (C) {
  const run = C.endDone !== C.W.year;
  const r = _x51End.apply(this, arguments);
  try {
    if (!run) return r;
    const X = x51C(C), S = C.seasons[C.seasons.length - 1], me = x31Me(), t = x31Team(); if (!S) return r;
    C.x51left = 0;
    const aw = S.aw || [], notes = [];
    let n = 0;
    for (const a of aw) n += a === 'THE GOLDEN HELMET' ? 40 : a === 'NATIONAL CHAMPION' ? 30 : a === 'ALL-AMERICAN' ? 20 : /DEGREE/.test(a) ? 10 : /DEAN/.test(a) ? 5 : 15;
    x51AddLeg(C, n, notes);
    // ceiling raisers from the big awards
    let tk = 0;
    for (const a of aw) if ((X51_BIG.includes(a) || a === X31_AWARDS[me.pos]) && X.earned < 12) { X.tok++; X.earned++; tk++; }
    // the coach's review
    const gp = S.gp ? S.pts / S.gp : 0, gpa = S.gpa != null ? S.gpa : C.gpa;
    const L = v => v >= 4 ? 'A' : v >= 3 ? 'B' : v >= 2 ? 'C' : v >= 1 ? 'D' : 'F';
    const perf = gp >= 3.2 ? 4 : gp >= 2.6 ? 3 : gp >= 2 ? 2 : gp >= 1.4 ? 1 : 0;
    const acad = gpa >= 3.5 ? 4 : gpa >= 3 ? 3 : gpa >= 2.5 ? 2 : gpa >= 2 ? 1 : 0;
    const prac = C.trust >= 80 ? 4 : C.trust >= 65 ? 3 : C.trust >= 50 ? 2 : C.trust >= 35 ? 1 : 0;
    const all = (perf * 2 + acad + prac) / 4;
    const last = me.cls >= 3, ny = C.W.year + 1;
    const perk = X49_PERK[(t.id * 7 + ny) % X49_PERK.length];
    const rev = { y: C.W.year, school: C.school, g: [L(perf), L(acad), L(prac), L(all)], perk: last ? null : perk, cap: false, warn: false, revoked: false, tk };
    if (!last && C.trust >= 80 && all >= 3) { rev.cap = true; X.cap = ny; }
    else if (X.cap && X.cap <= C.W.year) X.cap = null;
    if (!last && C.trust < 25 && X.warned && perf <= 1) rev.revoked = true;
    else if (!last && C.trust < 30) rev.warn = true;
    X.warned = rev.warn ? 1 : 0;
    X.rev[C.W.year] = rev;
    if (rev.revoked) C.W.news.unshift(`${me.pos} ${me.fn} ${me.ln} loses his scholarship at ${t.city} and enters the transfer portal.`);
  } catch (e) { console.warn(e); }
  return r;
};
function x51RevHtml(C) {
  const X = x51C(C), y = C.seasons.length ? C.seasons[C.seasons.length - 1].year : C.W.year, R = X && X.rev[y]; if (!R) return '';
  const g = v => `<b class="${v === 'A' ? 'y' : v === 'F' || v === 'D' ? 'neg' : ''}">${v}</b>`;
  return `<div class="panel x51rev"><h3>COACH'S OFFICE · YEAR-END REVIEW</h3><div class="x51rg"><span>ON THE FIELD ${g(R.g[0])}</span><span>CLASSROOM ${g(R.g[1])}</span><span>PRACTICE ${g(R.g[2])}</span><span>OVERALL ${g(R.g[3])}</span></div>
    ${R.revoked ? '<p class="neg"><b>"We\'re going another direction. Your scholarship is not being renewed."</b> You have to find a new school, or stay on as a walk-on.</p>'
      : R.warn ? '<p class="neg">"I need more from you. Another year like this and your scholarship is in trouble." (Raise coach trust above 30.)</p>'
      : R.cap ? `<p class="y">"The guys voted. You're a TEAM CAPTAIN next season." (+1 SETTLE DOWN a game, and coach trust never drops below 55)</p>` : '<p>"Good year. Keep stacking them."</p>'}
    ${R.perk && !R.revoked ? `<p class="small">NEXT SEASON'S PERK: <b>${R.perk[0]}</b> <small class="muted">${esc(R.perk[1])}</small></p>` : ''}
    ${R.tk ? `<p class="small y">+${R.tk} CEILING RAISER${R.tk > 1 ? 'S' : ''} from your awards. Spend ${R.tk > 1 ? 'them' : 'it'} on MY PLAYER.</p>` : ''}</div>`;
}
const _x51EndHtml = x31SeasonEndHtml;
x31SeasonEndHtml = function (C) {
  let h = _x51EndHtml.apply(this, arguments);
  try {
    const X = x51C(C), y = C.seasons.length ? C.seasons[C.seasons.length - 1].year : 0, R = X && X.rev[y];
    if (R && R.revoked && !C.x51left) {
      h = h.replace(/<button class="btn[^"]*" data-act="x31Portal">[^<]*<\/button>/g, '')
        .replace(/<button class="btn[^"]*" data-act="x31Return">[^<]*<\/button>/, '<button class="btn big" data-act="x31Portal">FIND A NEW SCHOOL</button><button class="btn" data-act="x51Walk">STAY AS A WALK-ON</button>');
    }
    h = x51RevHtml(C) + h;
  } catch (e) { console.warn(e); }
  return h;
};
const _x51Next = x31NextSeason;
x31NextSeason = function () {
  const C = window.X31C, X = C && x51C(C), y = C && C.W.year, R = X && X.rev[y], stay = R && C.school === R.school;
  const r = _x51Next.apply(this, arguments);
  try {
    if (R && stay && R.perk && !R.revoked && !R.used) {
      R.used = 1; const P = R.perk[0];
      if (P === 'NIL BONUS') { C.cash += 5000; toast('Perk: $5,000 NIL bonus'); }
      if (P === 'FEATURED IN THE OFFENSE') C.trust = clamp(C.trust + 10, 0, 100);
      if (P === 'STARTING JOB') C.trust = Math.max(C.trust, 62);
    }
    if (R) R.used = 1;
    x31Save();
  } catch (e) { console.warn(e); }
  return r;
};
// a revoked scholarship: the portal is open no matter what, once
const _x51Portal = x31PortalModal;
x31PortalModal = function () {
  const r = _x51Portal.apply(this, arguments);
  try {
    const C = window.X31C, X = C && C.x51, y = C && C.seasons.length ? C.seasons[C.seasons.length - 1].year : 0;
    if (X && X.rev[y] && X.rev[y].revoked && !$('#modal [data-act="x31Transfer"]')) {
      const me = x31Me(), opts = C.W.schools.filter(t => t.id !== C.school).sort((a, b) => a.prest - b.prest).slice(0, 3);
      $('#modal .x49cols, #modal table').insertAdjacentHTML('afterend', `<p class="small">Smaller programs with room for you:</p>${opts.map(t => `<div class="goal"><span>${teamChip(t)} ${esc(t.city)} ${esc(t.name)} · DEPTH #${x31DepthRank(t, me)}</span><button class="btn xs" data-act="x31Transfer" data-id="${t.id}">TRANSFER</button></div>`).join('')}`);
    }
  } catch (e) { console.warn(e); }
  return r;
};
const _x51Transfer = x31Transfer;
x31Transfer = function (id) {
  const C = window.X31C, y = C && C.seasons.length ? C.seasons[C.seasons.length - 1].year : 0, rev = C && C.x51 && C.x51.rev[y] && C.x51.rev[y].revoked;
  const tr0 = C ? C.transfers : 0;
  const r = _x51Transfer.apply(this, arguments);
  try {
    if (rev) { C.transfers = tr0; C.x51left = 1; C.x51.warned = 0; x31Save(); } // a revoked scholarship doesn't use your one transfer
    if (x51Has(C, 'QUICK STUDY') && C.pen) { C.pen.n = Math.min(C.pen.n, 2); x31Save(); }
  } catch (e) { console.warn(e); }
  return r;
};
// captains keep the coach's ear
const _x51Apply = x31ApplyPlan;
x31ApplyPlan = function (C, me) {
  const out = _x51Apply.apply(this, arguments);
  try { const X = C.x51; if (X && X.cap === C.W.year && C.trust < 55) { C.trust = 55; out.push('CAPTAIN: the coach keeps you in the loop'); } } catch (e) { }
  return out;
};

// ---------------------------------------------------------------------
// MY PLAYER: ceilings, raisers, legacy; CAREER: the legacy panel
// ---------------------------------------------------------------------
function x51LegHtml(C) {
  const X = x51C(C), i = X.tier, nx = X51_TIERS[i + 1], top = X51_TIERS[X51_TIERS.length - 1][0];
  return `<div class="panel"><h3>LEGACY · <span class="y">${X51_TIERS[i][1]}</span></h3>
    <div class="x51leg"><i style="width:${Math.min(100, X.leg / top * 100)}%"></i>${X51_TIERS.slice(1).map(([v, n]) => `<s style="left:${v / top * 100}%" title="${n}"></s>`).join('')}</div>
    <p class="small">${Math.round(X.leg)} legacy points${nx ? ` · ${nx[0] - Math.round(X.leg)} to <b>${nx[1]}</b>` : ' · the very top'}</p>
    <p class="small muted">From A and B games, rival wins, awards, titles and degrees. The best ever at your position sit around ${top}.</p>
    ${X.cm ? `<p class="small">OVR CEILING MODE: your OVR can reach <b class="y">${x51OvrCap(C)}</b> right now.</p>` : ''}</div>`;
}
function x51AbHtml(C) {
  const X = x51C(C); if (!Object.keys(X.abil).length) return '';
  return `<div class="panel"><h3>OFF-FIELD ABILITIES</h3>${Object.entries(X51_AB).map(([g, [n, need, L]]) => { const a = X.abil[g]; if (!a) return ''; const on = x51Active(C, a), d = (L.find(x => x[0] === a) || [])[1] || '';
    return `<div class="goal small"><span><b class="${on ? 'y' : 'muted'}">${a}</b> <small class="muted">${n}</small><br><small class="muted">${esc(d)}</small></span><b class="${on ? 'pos' : 'neg'}">${on ? 'ACTIVE' : 'ASLEEP: ' + need}</b></div>`; }).join('')}</div>`;
}
function x51RaiseHtml(C, p) {
  const X = x51C(C); if (X.legacy && !X.tok) return '';
  const keys = ATTRS.filter(k => OVR_W[p.pos][k]);
  return `<div class="panel"><h3>CEILINGS${X.tok ? ` · <span class="y">${X.tok} RAISER${X.tok > 1 ? 'S' : ''}</span>` : ''}</h3>
    <p class="small muted">${X.legacy ? '' : `${x51HtTxt(p.pos, X.ht)} · ${x51WtTxt(p.pos, X.wt)} · `}Raisers come from big awards and legacy tiers: +2 to a ceiling (+1 above 95), 3 per rating, 12 per career (${X.earned}/12 earned).</p>
    ${X.tok ? `<select id="x51rk">${keys.filter(k => X.caps[k] < 99 && (X.raised[k] || 0) < 3).map(k => `<option value="${k}">${(ATTR_NAMES[k] || k).toUpperCase()} ${X.caps[k]}</option>`).join('')}</select> <button class="btn xs" data-act="x51Raise">RAISE CEILING</button>` : ''}</div>`;
}
const _x51Card = x31CardHtml;
x31CardHtml = function (C, p) {
  let h = _x51Card.apply(this, arguments);
  try {
    const X = C && C.x51; if (!X || !p || !p.x31me) return h;
    h = h.replace(/<b>(\d+)<\/b><button class="btn xs" data-act="x31Up" data-k="(\w+)">/g, (m, v, k) => `<b>${v}<small class="muted">/${X.caps[k]}</small></b><button class="btn xs" data-act="x31Up" data-k="${k}" ${+v >= X.caps[k] ? 'disabled' : ''}>`);
    if (X30UI.tab === 'player') h += x51RaiseHtml(C, p) + x51AbHtml(C) + (C.stage === 'college' ? x51LegHtml(C) : '');
  } catch (e) { console.warn(e); }
  return h;
};
const _x51Render = x31Render;
x31Render = function () {
  const r = _x51Render.apply(this, arguments);
  try {
    const C = window.X31C; if (!C || !C.x51) return r;
    if (X30UI.tab === 'career' && C.stage !== 'hs' && C.stage !== 'sn') { const b = $('#x30Body'); if (b && !b.querySelector('.x51leg')) b.insertAdjacentHTML('afterbegin', x51LegHtml(C)); }
    if (C.x51.cap === C.W.year && C.stage === 'college') { const s = $('#x30Top .x30sub'); if (s) s.insertAdjacentHTML('beforeend', ' · <b class="y">CAPTAIN</b>'); }
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// settings
// ---------------------------------------------------------------------
const _x51Set = x47SetHtml;
x47SetHtml = function () {
  let h = _x51Set.apply(this, arguments);
  try {
    const C = window.X31C; if (X30UI.mode !== 'career' || !C) return h;
    const X = x51C(C), o = (k, label, d) => `<div class="goal"><span><b>${label}</b><br><small class="muted">${d}</small></span><span>${[[1, 'ON'], [0, 'OFF']].map(([v, n]) => `<button class="btn xs ${X[k] === v ? 'on' : ''}" data-act="x51O" data-k="${k}" data-v="${v}">${n}</button>`).join(' ')}</span></div>`;
    h = h.replace('<div class="center"><button class="btn" data-act="closeModal">DONE', `<h3>ATHLETE</h3>${o('cm', 'OVR CEILING MODE', 'Your OVR is capped at 85, 90, 95, then 99 as your legacy grows (lower bars for 5-stars)')}${o('bench', 'BENCHING', 'A disastrous quarter (2 picks, 2 sacks allowed, 2 missed kicks) sits you for the next one')}<div class="center"><button class="btn" data-act="closeModal">DONE`);
  } catch (e) { console.warn(e); }
  return h;
};

// ---------------------------------------------------------------------
// game day: abilities, captain, live grade, benching
// ---------------------------------------------------------------------
function x51Game() { const C = window.X31C; return x50On() && X30UI.mode === 'career' && C && C.stage === 'college' && C.x51 ? C : null; }
const _x51Start = startMatch;
startMatch = function (opts) {
  const r = _x51Start.apply(this, arguments);
  try {
    const C = x51Game(); if (!C) return r;
    const me = x31Me(); if (!me || !M.pside || !M.pside[me.id]) return r;
    const side = M.pside[me.id], home = side === 'home', ctx = x50Ctx(), bad = M.wx && (M.wx.k !== 'clear' || M.wx.wind >= 14);
    M.x51 = { q: M.qtr, snap: {}, warned: 0, benched: 0 };
    const h = M.x50hc[me.id] || 0;
    if (h < 0 && (x51Has(C, 'STEADY') || (x51Has(C, 'ROAD DOG') && !home) || (x51Has(C, 'WEATHERPROOF') && bad))) { M.x50hc[me.id] = 0; delete M.x50why[me.id]; }
    if (x51Has(C, 'SHOWTIME') && ctx && (ctx.rival || ctx.ranked || ctx.post)) { M.x50hc[me.id] = 1; M.x50why[me.id] = 'SHOWTIME'; }
    if (x51Has(C, 'FAN FAVORITE') && home) { M.x50crowd = clamp((M.x50crowd || 0) + 15, 0, 100); M.x50base = M.x50crowd; }
    if (x51Has(C, 'RALLY CRY')) M.x50talk += 2;
    if (C.x51.cap === C.W.year) M.x50talk += 1;
  } catch (e) { console.warn(e); }
  return r;
};
const _x51A = A;
A = function (e, k) {
  let v = _x51A(e, k);
  try {
    if (M && M.x51 && e && e.p && e.p.x31me) {
      const C = window.X31C;
      if (k === 'awr' && x51Has(C, 'FILM BRAIN')) v += 2;
      if ((k === 'cth' || k === 'tha') && M.wx && (M.wx.k === 'rain' || M.wx.k === 'snow') && x51Has(C, 'WEATHERPROOF')) v += 2;
    }
  } catch (err) { }
  return v;
};
function x51Line() { const me = x31Me(), s = me && M.stats && M.stats[me.id]; const o = {}; if (s) for (const k in s) if (typeof s[k] === 'number') o[k] = s[k]; return o; }
// the grade he's on pace for (shown once an eighth of the game is gone)
function x51Grade() {
  const me = x31Me(), side = M.pside[me.id], won = M.score[side] >= M.score[other(side)];
  const ql = (M.opts && M.opts.qlen) || 120, el = Math.min(4, M.qtr - 1) * ql + (ql - Math.max(0, M.clock || 0));
  if (el < ql / 2) return '--';
  const f = Math.max(1, (ql * 4) / el), L = x51Line(), P = {};
  for (const k in L) P[k] = L[k] * f;
  return x31GameGrade(me, P, won);
}
const _x51Snap = snapBall;
snapBall = function () {
  try {
    const C = x51Game();
    if (C && M.x51 && M.phase === 'presnap') {
      const me = x31Me(), side = M.pside[me.id];
      // CLUTCH: the 4th quarter of a close game
      if (M.qtr >= 4 && Math.abs(M.score.home - M.score.away) <= 8 && x51Has(C, 'CLUTCH') && M.x50hc[me.id] !== 1) { M.x50hc[me.id] = 1; M.x50why[me.id] = 'CLUTCH'; floatText(M.los, M.ballY - 6, 'CLUTCH!', '#ff7a00'); }
      // the quarter that just ended
      if (M.qtr !== M.x51.q) {
        const cur = x51Line(), s = M.x51.snap, d = k => (cur[k] || 0) - (s[k] || 0);
        const bad = d('int') >= 2 || d('sa') >= 2 || d('fgx') >= 2;
        if (bad && C.x51.bench && !M.x51.benched && M.T[side] && M.T[side].isUser) {
          if (!M.x51.warned) { M.x51.warned = 1; queueBanner('COACH IS NOT HAPPY', 'ONE MORE QUARTER LIKE THAT AND YOU SIT', 2, '#ff5a6a'); }
          else { M.x51.benched = 1; (M.T[side].sub = M.T[side].sub || {})[me.id] = 14; C.trust = clamp(C.trust - 4, 0, 100); (C._x51notes = C._x51notes || []).push('BENCHED for a quarter after a rough stretch (-4 trust)'); queueBanner('BENCHED', 'YOU SIT FOR A QUARTER', 2, '#ff5a6a'); }
        }
        M.x51.q = M.qtr; M.x51.snap = cur;
      }
    }
  } catch (e) { console.warn(e); }
  return _x51Snap.apply(this, arguments);
};
const _x51PC = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  const r = _x51PC.apply(this, arguments);
  try {
    const C = x51Game(), bar = $('#pc .x50bar'); if (!C || !M.x51 || !bar) return r;
    const g = x51Grade(), me = x31Me(), out = (M.T[M.pside[me.id]].sub || {})[me.id];
    bar.insertAdjacentHTML('afterbegin', `<div><b>ON PACE FOR:</b> <b class="${g === 'A' ? 'y' : g === 'F' ? 'neg' : ''}">${g}</b>${out && M.x51.benched ? ` · <b class="neg">BENCHED (${out} SNAPS)</b>` : ''}${C.x51.cap === C.W.year ? ' · <b class="y">CAPTAIN</b>' : ''}</div>`);
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// exams as a quiz
// ---------------------------------------------------------------------
const X51_Q = {
  GEN: [['How many sides does a hexagon have?', '6', '8', '5'], ['Which planet is closest to the sun?', 'Mercury', 'Venus', 'Mars'], ['What is 15% of 200?', '30', '15', '20'], ['Which ocean is the largest?', 'Pacific', 'Atlantic', 'Indian'],
    ['How many continents are there?', '7', '5', '6'], ['Water freezes at how many degrees Fahrenheit?', '32', '0', '12'], ['Who painted the Mona Lisa?', 'Leonardo da Vinci', 'Michelangelo', 'Rembrandt'], ['Solve 3x = 21. What is x?', '7', '6', '8'],
    ['Which gas do plants take in from the air?', 'Carbon dioxide', 'Oxygen', 'Nitrogen'], ['Sociology mainly studies...', 'Society and groups', 'Rocks and minerals', 'The stars']],
  COMM: [["A news story's lede is...", 'Its opening sentence', 'Its photo caption', 'Its last paragraph'], ['In statistics, the median is...', 'The middle value', 'The most common value', 'The biggest value'], ['"Off the record" means...', 'Not for publication', 'Live on air', 'Already published'],
    ["The 5 W's: who, what, when, where and...", 'Why', 'Which', 'Whom'], ['A good speech usually opens with...', 'A hook', 'The conclusion', 'A list of sources'], ['In statistics, the mode is...', 'The most common value', 'The middle value', 'The range'],
    ['A style guide for news writers tells you...', 'How to write it consistently', 'Where to park', 'What to wear'], ['A press release is written by...', 'The organization itself', 'A rival paper', 'A judge']],
  BUS: [['Assets = Liabilities + ...', 'Equity', 'Revenue', 'Expenses'], ['Profit is revenue minus...', 'Expenses', 'Assets', 'Equity'], ['When a price goes up, demand usually...', 'Falls', 'Rises', 'Stays fixed'],
    ['The 4 Ps of marketing: product, price, place and...', 'Promotion', 'Profit', 'People'], ['A contract needs an offer, acceptance and...', 'Consideration', 'A notary', 'A lawyer'], ['In double-entry bookkeeping, debits go on the...', 'Left side', 'Right side', 'Bottom line'],
    ['Opportunity cost is...', 'The next best option you give up', "A store's rent", 'A sales discount'], ['A budget deficit means...', 'Spending more than you take in', 'Saving money', 'Paying no tax']],
  KIN: [['The largest bone in the body is the...', 'Femur', 'Tibia', 'Humerus'], ['How many bones are in the adult human body?', '206', '186', '250'], ['The muscle on the front of the upper arm is the...', 'Biceps', 'Triceps', 'Deltoid'],
    ['Proteins are built from...', 'Amino acids', 'Fatty acids', 'Simple sugars'], ['In ACL, the L stands for...', 'Ligament', 'Lateral', 'Lumbar'], ["The heart's main pumping chamber is the left...", 'Ventricle', 'Atrium', 'Aorta'],
    ["The body's main quick energy source is...", 'Carbohydrates', 'Vitamins', 'Water'], ['RICE for injuries: rest, ice, compression and...', 'Elevation', 'Exercise', 'Electrolytes']],
  ENG: [['The derivative of x squared is...', '2x', 'x', 'x cubed'], ["Newton's second law: force equals...", 'Mass times acceleration', 'Mass times speed', 'Weight times height'], ['The integral of 2x is...', 'x squared plus C', '2 plus C', '2x squared plus C'],
    ['For a body at rest, the forces on it add up to...', 'Zero', 'Its weight', 'Infinity'], ['The SI unit of force is the...', 'Newton', 'Joule', 'Watt'], ['Gravity near Earth accelerates things at about...', '9.8 meters per second squared', '1.6 meters per second squared', '98 meters per second squared'],
    ['In binary, 101 equals...', '5', '3', '101'], ['A loop in a program...', 'Repeats code', 'Deletes files', 'Draws a chart'], ['Work is force times...', 'Distance', 'Time', 'Mass']],
};
function x51Quiz(C, X, wk) {
  const bank = shuffle((X51_Q[X.maj || 'GEN'] || X51_Q.GEN).slice()).slice(0, 5);
  while (bank.length < 5) bank.push(pick(X51_Q.GEN));
  const prep = x46Prep(X), cut = prep >= 4;
  let i = 0, right = 0;
  const show = () => {
    const q = bank[i]; let opts = shuffle([0, 1, 2]);
    if (cut) { const wrong = opts.filter(o => o !== 0); opts = opts.filter(o => o !== wrong[0]); }
    modal(`<h2>${X46_EX[wk]} · QUESTION ${i + 1} OF 5</h2><p>${esc(q[0])}</p>${cut ? '<p class="small muted">Your study notes ruled one answer out.</p>' : ''}
      <div class="x51qa">${opts.map(o => `<button class="btn" data-act="x51Ans" data-ok="${o === 0 ? 1 : 0}">${esc(q[o + 1])}</button>`).join('')}</div><p class="small muted">${right} right so far</p>`);
  };
  window._x51Ans = ok => {
    const q = bank[i]; if (ok) right++;
    toast(ok ? 'Correct!' : `The answer was: ${q[1]}`, !ok);
    i++;
    if (i < 5) return show();
    closeModal();
    const msg = x46ExamApply(C, X, wk, right / 5);
    x31Save(); x31Render(); toast(`${right}/5 · ${msg}`);
  };
  show();
}
const _x51Class = x46ClassHtml;
x46ClassHtml = function (C) {
  let h = _x51Class.apply(this, arguments);
  try { h = h.replace('data-act="x46Exam">TAKE THE EXAM</button>', 'data-act="x46Exam">TAKE THE EXAM</button> <button class="btn xs" data-act="x51Quiz">ANSWER 5 QUESTIONS</button>'); } catch (e) { }
  return h;
};

// ---------------------------------------------------------------------
// clicks
// ---------------------------------------------------------------------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x51"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  const d = b.dataset;
  if (d.act === 'x51Pt') {
    const B = window._x51B; if (!B) return;
    const v = +d.v, cur = B.pts[d.k] || 0, nx = Math.max(0, cur + v), t = Object.assign({}, B.pts, { [d.k]: nx });
    if (x51PtsCost(B.pos, t) > X51_POOL) return toast('Not enough ceiling points.', true);
    B.pts = t; return x51BuilderDraw();
  }
  if (d.act === 'x51Ans') return window._x51Ans && window._x51Ans(d.ok === '1');
  const C = window.X31C; if (!C) return;
  const X = x51C(C);
  if (d.act === 'x51O') { X[d.k] = +d.v; x31Save(); return modal(x47SetHtml()); }
  if (d.act === 'x51Raise') {
    const k = ($('#x51rk') || {}).value; if (!k || !X.tok) return;
    const was = X.caps[k], add = was >= 95 ? 1 : 2;
    X.caps[k] = Math.min(99, was + add); X.raised[k] = (X.raised[k] || 0) + 1; X.tok--;
    x31Save(); x31Render();
    return modal(`<div class="x51splash"><h1>CEILING RAISED!</h1><p class="y">${(ATTR_NAMES[k] || k).toUpperCase()} ${was} ▶ ${X.caps[k]}</p></div><div class="center"><button class="btn" data-act="closeModal">NICE</button></div>`);
  }
  if (d.act === 'x51Walk') {
    const y = C.seasons.length ? C.seasons[C.seasons.length - 1].year : 0; if (X.rev[y]) X.rev[y].revoked = false;
    C.walk = true; C.x51left = 1; C.trust = 35; X.warned = 0;
    toast('You stay as a walk-on. Earn it back.'); return x31NextSeason();
  }
  if (d.act === 'x51Quiz') {
    const X46 = x46C(C), wk = C.W.week; if (!X46 || !X46_EX[wk] || X46.ex[wk] != null) return;
    return x51Quiz(C, X46, wk);
  }
}, true);

(function () {
  const st = document.createElement('style');
  st.textContent = `.x51caps{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:2px 10px}.x51caps .x31rate b{min-width:24px}
  .x51leg{position:relative;height:10px;border:2px solid #fff;margin:6px 0;background:#1a1530}.x51leg i{display:block;height:100%;background:#ffd000}.x51leg s{position:absolute;top:-4px;width:2px;height:14px;background:#3cbcfc}
  .x51rg{display:flex;gap:14px;flex-wrap:wrap;margin:6px 0}.x51qa{display:flex;flex-direction:column;gap:6px;margin:10px 0}.x51splash{text-align:center;padding:18px}.x51splash h1{color:#ffd000;font-size:22px;margin:0 0 10px}`;
  document.head.appendChild(st);
})();
