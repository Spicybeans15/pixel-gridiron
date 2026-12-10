// =====================================================================
// extras52: a lightweight program economy and coaching career (phase 10)
// College Mode:
// - SEASON BUDGET: split the booster wallet four ways (staff, facilities, recruit NIL, roster NIL).
//   Stay on plan and the boosters give 10% more; blow a line and they give less. AUTO sets a split.
// - SUPPORT STAFF: one slot per prestige star, Bronze, Silver or Gold, hired before the season and locked in
// - FACILITY UPKEEP at season end; unpaid facilities slip a level, and rebuilding a level you had costs half
// - the JOB MARKET: flag interest in up to 3 hot-seat jobs during bowl season (it costs you COACH STABILITY
//   with recruits); a flagged job that opens comes to you first, and your school may offer an extension
// - COACH PAGES and your COACHING TREE: every head coach's record and stops; coordinators who leave
//   really become head coaches
// - STADIUM IDENTITY: your own crowd theme, when it happens, and 3 student-section chants
// Career Mode:
// - the pro chapter gets an AROUND THE LEAGUE scoreboard and news, and a MARKET VALUE line
// =====================================================================
'use strict';

function x52On(W) { return X30UI.mode === 'coach' && W && W.coach && W.prog && W === X30UI.W; }
function x52S(W) {
  if (!W.x52) W.x52 = { set: { upkeep: 1, budget: 1 }, bud: null, staff: null, held: {}, int: null, ident: null, hist: [], tree: [] };
  return W.x52;
}
const X52_CAT = { staff: ['STAFF', 'Coordinators, support staff, tutors'], fac: ['FACILITIES', 'Upgrades'], rnil: ['RECRUIT NIL', 'Paid on Signing Day'], ronil: ['ROSTER NIL', 'Retention deals'] };
const X52_SUG = { rec: { staff: 20, fac: 20, rnil: 45, ronil: 15 }, dev: { staff: 40, fac: 20, rnil: 25, ronil: 15 }, build: { staff: 20, fac: 45, rnil: 20, ronil: 15 }, mot: { staff: 25, fac: 20, rnil: 25, ronil: 30 }, tac: { staff: 35, fac: 20, rnil: 30, ronil: 15 } };
const X52_ACT = { x30Fac: 'fac', x33Hire: 'staff', x40Tutor: 'staff', x49Ret: 'ronil', x52Hire: 'staff' };

// ---------------------------------------------------------------------
// budget
// ---------------------------------------------------------------------
function x52Bud(W) {
  const S = x52S(W);
  if (!S.bud || S.bud.y !== W.year) {
    const prev = S.bud && S.bud.pct;
    S.bud = { y: W.year, total: Math.max(0, W.prog.wallet), pct: Object.assign({}, prev || X52_SUG[W.coach.bg] || X52_SUG.mot), spent: { staff: 0, fac: 0, rnil: 0, ronil: 0 } };
  }
  return S.bud;
}
function x52Pool(B, k) { return round2(B.total * B.pct[k] / 100); }
function x52Spend(W, cat, amt) { if (!x52On(W) || !(amt > 0)) return; const B = x52Bud(W); B.spent[cat] = round2((B.spent[cat] || 0) + amt); }
// track what every spending button takes out of the wallet
window.addEventListener('click', (ev) => {
  const b = ev.target.closest && ev.target.closest('[data-act]'); if (!b) return;
  const cat = X52_ACT[b.dataset.act], W = X30UI.W; if (!cat || !x52On(W)) return;
  x52Bud(W); const before = W.prog.wallet;
  setTimeout(() => { try { const d = round2(before - W.prog.wallet); if (d > 0) { x52Spend(W, cat, d); x30Save(); } } catch (e) { } }, 0);
}, true);
const _x52Sign = x30DoSigning;
x30DoSigning = function (W) {
  const on = x52On(W), before = on ? W.prog.wallet : 0;
  const r = _x52Sign.apply(this, arguments);
  try { if (on) x52Spend(W, 'rnil', round2(before - W.prog.wallet)); } catch (e) { }
  return r;
};
function x52BudHtml(W) {
  const B = x52Bud(W), S = x52S(W), sum = Object.values(B.pct).reduce((a, v) => a + v, 0);
  return `<div class="panel"><h3>SEASON BUDGET · ${money(B.total)}</h3>
    <p class="small muted">How the boosters' money gets spent this season. ${S.set.budget ? 'Stay inside every line and they give 10% more at season end; every line you blow costs 8%.' : 'Budget review is OFF in SETTINGS: this is just a guide.'}</p>
    ${Object.entries(X52_CAT).map(([k, [n, d]]) => { const pool = x52Pool(B, k), sp = B.spent[k] || 0, over = sp > pool + 0.005;
      return `<div class="goal small"><span><b>${n}</b> <small class="muted">${d}</small><br><span class="x52bar"><i style="width:${pool ? Math.min(100, sp / pool * 100) : sp ? 100 : 0}%;background:${over ? '#e04040' : '#58d854'}"></i></span> <small class="${over ? 'neg' : 'muted'}">${money(sp)} of ${money(pool)}${over ? ' · OVER' : ''}</small></span>
        <span><button class="btn xs" data-act="x52Pct" data-k="${k}" data-v="-5">−</button> <b>${B.pct[k]}%</b> <button class="btn xs" data-act="x52Pct" data-k="${k}" data-v="5" ${sum >= 100 ? 'disabled' : ''}>+</button></span></div>`; }).join('')}
    <p class="small">${sum < 100 ? `<b class="y">${100 - sum}% UNASSIGNED</b> · ` : ''}<button class="btn xs" data-act="x52Auto">AUTO: ${X30_BG[W.coach.bg] ? X30_BG[W.coach.bg][0] : 'BALANCED'} SPLIT</button></p></div>`;
}

// ---------------------------------------------------------------------
// support staff
// ---------------------------------------------------------------------
const X52_ST = {
  hours: ['QUALITY CONTROL', 'staff hours a week', [1, 2, 3]],
  rec: ['RECRUITING ANALYST', 'recruiting points a week', [3, 6, 9]],
  dev: ['STRENGTH COACH', '% better weekly growth', [1, 2, 3]],
  med: ['HEAD TRAINER', '% of new injuries shaken off', [15, 30, 45]],
  boost: ['DONOR RELATIONS', '% booster income', [5, 10, 15]],
};
const X52_TIER = [['BRONZE', 0.3], ['SILVER', 0.6], ['GOLD', 1]];
function x52Slots(W) { return clamp(Math.round(x30User(W).prest), 1, 5); }
function x52StaffY(W) { return W.phase === 'off' || W.phase === 'done' ? W.year + 1 : W.year; }
function x52CanHire(W) { return W.phase === 'off' || (W.phase === 'regular' && W.week <= 1 && !x30Games(W).some(g => g.r)); }
function x52Staff(W, y) { const S = x52S(W); if (!S.staff || S.staff.y !== y) { if (S.staff && S.staff.y > y) return []; S.staff = { y, list: [] }; } return S.staff.list; }
function x52Tier(W, k) { if (!x52On(W)) return 0; const S = x52S(W); if (!S.staff || S.staff.y !== W.year) return 0; const e = S.staff.list.find(s => s.k === k); return e ? e.t + 1 : 0; }
function x52StaffHtml(W) {
  const y = x52StaffY(W), S = x52S(W), cur = S.staff && S.staff.y === y ? S.staff.list : [], slots = x52Slots(W), open = x52CanHire(W);
  return `<div class="panel"><h3>SUPPORT STAFF · ${cur.length}/${slots} · ${y}</h3>
    <p class="small muted">One slot per prestige star. Hire ${W.phase === 'off' ? 'now for next season' : 'before the first game'}; they stay for the season.</p>
    ${Object.entries(X52_ST).map(([k, [n, d, v]]) => { const e = cur.find(s => s.k === k);
      return `<div class="goal small"><span><b class="${e ? 'y' : ''}">${n}</b>${e ? ` <span class="x30badge">${X52_TIER[e.t][0]}</span>` : ''}<br><small class="muted">+${v.join('/')} ${d}</small></span>
        ${e ? '<b class="pos">HIRED</b>' : open && cur.length < slots ? X52_TIER.map(([tn, c], i) => `<button class="btn xs" data-act="x52Hire" data-k="${k}" data-t="${i}">${tn} ${money(c)}</button>`).join(' ') : `<small class="muted">${open ? 'NO SLOTS' : 'HIRING CLOSED'}</small>`}</div>`; }).join('')}</div>`;
}
const _x52Max = x46Max;
x46Max = function (W) { return _x52Max.apply(this, arguments) + (X52_ST.hours[2][x52Tier(W, 'hours') - 1] || 0); };
const _x52Tick = x30RecruitTick;
x30RecruitTick = function (W) {
  // coach stability: every job you flag makes your pitch a little weaker
  const S = W && W.x52, n = x52On(W) && S && S.int && S.int.y === W.year ? S.int.ids.length : 0, saved = [];
  if (n) for (const r of W.recs || []) for (const b of (r.rec && r.rec.bid) || []) if (b.t === W.user) { saved.push([b, b.w]); b.w *= 1 - 0.08 * n; }
  let res;
  try { res = _x52Tick.apply(this, arguments); }
  finally { for (const [b, w] of saved) if (b.w !== undefined) b.w = w; }
  try { const t = x52Tier(W, 'rec'); if (t) W.rp += X52_ST.rec[2][t - 1]; } catch (e) { }
  return res;
};
const _x52Hook = window.x30UserGameHook;
window.x30UserGameHook = function (W, g, won) {
  _x52Hook && _x52Hook.apply(this, arguments);
  try {
    const t = x52Tier(W, 'dev'); if (!t || W.phase !== 'regular') return;
    let n = 0; for (const p of x30User(W).roster) if (!p.x31me && !p.inj && rnd() < 0.006 * t && x40Bump(p)) n++;
    if (n) W.news.unshift(`STRENGTH STAFF: ${n} player${n > 1 ? 's' : ''} took a step forward.`);
  } catch (e) { console.warn(e); }
};
const _x52Adv = x30Advance;
x30Advance = function (W, userRes) {
  const t = x52Tier(W, 'med'), u = t ? x30User(W) : null, hurt = u ? new Set(u.roster.filter(p => p.inj).map(p => p.id)) : null;
  const r = _x52Adv.apply(this, arguments);
  try {
    if (u) for (const p of u.roster) if (p.inj && !hurt.has(p.id) && !p.inj.x31s && rnd() < X52_ST.med[2][t - 1] / 100) { W.news.unshift(`TRAINER: ${p.pos} ${p.fn} ${p.ln} shakes off a ${String(p.inj.type || 'knock').toLowerCase()}.`); p.inj = null; }
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// facility upkeep and half-price rebuilds
// ---------------------------------------------------------------------
const X52_FN = { stad: 'STADIUM', wt: 'WEIGHT ROOM', prac: 'PRACTICE FACILITY', acad: 'ACADEMIC CENTER', med: 'MEDICAL CENTER', film: 'FILM ROOM' };
function x52Upkeep(W) { const F = x40Fac(W); return round2(Object.keys(F).reduce((s, k) => s + 0.12 * Math.max(0, (F[k] || 1) - 1), 0)); }
const _x52FacCost = x30FacCost;
x30FacCost = function (W, k) {
  const c = _x52FacCost.apply(this, arguments);
  try { const S = W.x52, lv = W.prog.fac[k]; if (S && S.held && S.held[k] > lv) return round2(c * 0.5); } catch (e) { }
  return c;
};

// ---------------------------------------------------------------------
// season end: coach records, budget review, staff bonus, upkeep, the job market
// ---------------------------------------------------------------------
function x52HcStats(h) { if (h.w == null) { h.w = 0; h.l = 0; h.tt = 0; h.stops = h.stops || []; } return h; }
const _x52End = x30SeasonEnd;
x30SeasonEnd = function (W) {
  const run = W.phase === 'done' && W.coach && X30UI.mode === 'coach';
  let names = null;
  if (run) try {
    const H = x33Hc(W); names = {};
    for (const t of W.schools) {
      if (t.id === W.user) continue;
      const h = x52HcStats(H[t.id] || (H[t.id] = x33NewHc(t.prest)));
      if (!h.stops.length) h.stops.push({ t: t.id, y: W.year - (h.yrs || 0) });
      if (h.ly !== W.year) { h.ly = W.year; h.w += t.w; h.l += t.l; if (W.natChamp === t.id) h.tt++; }
      names[t.id] = h;
    }
  } catch (e) { console.warn(e); }
  const r = _x52End.apply(this, arguments);
  if (!run || W.phase !== 'off') return r;
  try {
    const S = x52S(W), R = W.review || {}, u = x30User(W), C = W.coach, H = x33Hc(W);
    // your own stops
    const st = C.x52stops || (C.x52stops = []), last = st[st.length - 1];
    if (last && last.t === u.id) { last.y1 = W.year; last.w += u.w; last.l += u.l; } else st.push({ t: u.id, y0: W.year, y1: W.year, w: u.w, l: u.l });
    // fired CPU coaches go to the history pages
    for (const id in names) if (H[id] !== names[id]) { const o = names[id]; o.out = W.year; S.hist.unshift({ n: o.n, w: o.w, l: o.l, tt: o.tt, stops: o.stops.map(s => ({ t: s.t, y: s.y })), out: W.year, last: +id }); if (S.hist.length > 60) S.hist.pop(); }
    for (const t of W.schools) if (t.id !== u.id) { const h = x52HcStats(H[t.id]); if (!h.stops.length) h.stops.push({ t: t.id, y: W.year + 1 }); }
    // coordinators who left really become head coaches
    for (const s of R.poached || []) {
      const m = /^(OC|DC) (.+) \(to (.+)\)$/.exec(s); if (!m) continue;
      const to = W.schools.find(t => t.city === m[3]); if (!to || to.id === u.id) continue;
      const old = H[to.id]; if (old && old.n) S.hist.unshift({ n: old.n, w: old.w || 0, l: old.l || 0, tt: old.tt || 0, stops: (old.stops || []).slice(), out: W.year, last: to.id });
      H[to.id] = { n: m[2], r: clamp(Math.round(60 + to.prest * 4), 50, 90), yrs: 0, w: 0, l: 0, tt: 0, stops: [{ t: to.id, y: W.year + 1 }], tree: `${C.fn} ${C.ln}` };
      S.tree.unshift({ n: m[2], role: m[1], t: to.id, y: W.year });
    }
    // the budget review
    const B = S.bud;
    if (S.set.budget && B && B.y === W.year) {
      const over = Object.keys(X52_CAT).filter(k => (B.spent[k] || 0) > x52Pool(B, k) + 0.005), any = Object.values(B.spent).some(v => v > 0);
      const f = over.length ? -0.08 * over.length : any ? 0.1 : 0, add = round2(R.income * f);
      if (add) { W.prog.wallet = round2(Math.max(0, W.prog.wallet + add)); R.income = round2(R.income + add); }
      R.x52bud = { over: over.map(k => X52_CAT[k][0]), add };
    }
    // donor relations
    const bt = x52Tier(W, 'boost');
    if (bt) { const add = round2(R.income * X52_ST.boost[2][bt - 1] / 100); W.prog.wallet = round2(W.prog.wallet + add); R.income = round2(R.income + add); R.x52don = add; }
    // the extension bonus
    if (S.xpY === W.year && R.xp) { const add = Math.round(R.xp * 0.1); C.xp += add; C.lvl = 1 + Math.floor(C.xp / 1500); R.xp += add; R.x52xp = add; }
    // upkeep
    if (S.set.upkeep) {
      const F = x40Fac(W), cost = x52Upkeep(W), pay = Math.min(cost, W.prog.wallet), dropped = [];
      W.prog.wallet = round2(W.prog.wallet - pay);
      let owe = round2(cost - pay);
      while (owe > 0.001) {
        const k = Object.keys(F).filter(k => F[k] > 1).sort((a, b) => F[b] - F[a])[0]; if (!k) break;
        S.held[k] = Math.max(S.held[k] || 0, F[k]); F[k]--; owe = round2(owe - 0.12); dropped.push(X52_FN[k] || k.toUpperCase());
      }
      R.x52up = { cost, paid: round2(pay), dropped };
    }
    // the job market
    const I = S.int && S.int.y === W.year ? S.int.ids : [];
    if (I.length && !R.fired) {
      const opened = I.filter(id => (W.openJobs || []).includes(id));
      if (opened.length) R.offers = opened.concat((R.offers || []).filter(id => !opened.includes(id))).slice(0, 4);
      R.x52int = { opened, stayed: I.filter(id => !opened.includes(id)) };
      if (u.w >= 8 || C.sec >= 60) R.x52counter = 1; // only a coach they want to keep gets a counter-offer
    }
  } catch (e) { console.warn(e); }
  return r;
};
const _x52Off = x30OffHtml;
x30OffHtml = function (W) {
  let h = _x52Off.apply(this, arguments);
  try {
    if (!x52On(W) || W.offStep !== 'review') return h;
    const R = W.review || {}, add = [];
    if (R.x52bud) add.push(R.x52bud.over.length ? `<p class="neg">BUDGET: over on ${R.x52bud.over.join(', ')}. The boosters cut ${money(-R.x52bud.add)}.</p>` : R.x52bud.add ? `<p class="pos">BUDGET: you stuck to the plan. The boosters added ${money(R.x52bud.add)}.</p>` : '');
    if (R.x52don) add.push(`<p class="pos">DONOR RELATIONS brought in ${money(R.x52don)} more.</p>`);
    if (R.x52xp) add.push(`<p class="pos">EXTENSION BONUS: +${R.x52xp} XP.</p>`);
    if (R.x52up && R.x52up.cost) add.push(`<p class="${R.x52up.dropped.length ? 'neg' : ''}">FACILITY UPKEEP: ${money(R.x52up.paid)} of ${money(R.x52up.cost)} paid${R.x52up.dropped.length ? `. Not enough money: ${R.x52up.dropped.join(', ')} slipped a level (rebuilding it costs half).` : '.'}</p>`);
    if (R.x52int) add.push(`<p class="small">JOB MARKET: ${R.x52int.opened.length ? `${R.x52int.opened.map(id => esc(W.schools[id].city)).join(', ')} opened up and called you first.` : 'none of the jobs you flagged opened up.'}</p>`);
    if (R.x52counter === 1) add.push(`<div class="goal"><span><b class="y">${esc(x30User(W).city)} OFFERS AN EXTENSION</b><br><small class="muted">They heard you were looking. +20 job security and +10% XP next season.</small></span><button class="btn xs" data-act="x52Ext">SIGN IT</button></div>`);
    if (R.x52counter === 2) add.push('<p class="pos">You signed the extension.</p>');
    if (add.length) h = h.replace('<div class="center">', add.join('') + '<div class="center">');
  } catch (e) { console.warn(e); }
  return h;
};
const _x52Step = x30OffStep;
x30OffStep = function (step) {
  const W = X30UI.W;
  const r = _x52Step.apply(this, arguments);
  try { if (step === 'new' && W && W.x52) { W.x52.int = null; x30Save(); } } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// the job market panel (bowl season)
// ---------------------------------------------------------------------
function x52Hot(W) {
  const H = x33Hc(W), u = x30User(W);
  return W.schools.filter(t => t.id !== u.id && t.prest >= u.prest - 0.5).map(t => { const h = H[t.id] || {}, exp = 3 + t.prest * 1.3; return { t, h, heat: ((h.yrs || 0) >= 2 ? 1 : 0) + Math.max(0, exp - t.w) / 3 + (t.w <= 2 ? 1 : 0) }; })
    .filter(o => o.heat >= 1).sort((a, b) => b.heat - a.heat).slice(0, 6);
}
function x52Stab(W) { const S = x52S(W), n = S.int && S.int.y === W.year ? S.int.ids.length : 0; return ['A', 'B', 'C', 'D'][n]; }
function x52JobHtml(W) {
  if (['ccg', 'qf', 'post'].indexOf(W.phase) < 0 && !(W.phase === 'regular' && W.week >= 12)) return '';
  const S = x52S(W), I = S.int && S.int.y === W.year ? S.int.ids : [], L = x52Hot(W);
  return `<div class="panel"><h3>JOB MARKET · COACH STABILITY ${x52Stab(W)}</h3><p class="small muted">Flag interest in up to 3 jobs on the hot seat. If one opens, it calls you first. Recruits notice: every flag lowers your COACH STABILITY grade and your pitch.</p>
    ${L.map(o => `<div class="goal small"><span>${teamChip(o.t)} ${esc(o.t.city)} ${x30Stars(o.t.prest)} · ${o.t.w}-${o.t.l} · coach ${esc(o.h.n || '?')}</span>${I.includes(o.t.id) ? `<button class="btn xs on" data-act="x52Int" data-id="${o.t.id}">INTERESTED ✓</button>` : `<button class="btn xs" data-act="x52Int" data-id="${o.t.id}" ${I.length >= 3 ? 'disabled' : ''}>EXPRESS INTEREST</button>`}</div>`).join('') || '<p class="small muted">No coaches on the hot seat at programs your size or bigger.</p>'}</div>`;
}

// ---------------------------------------------------------------------
// coach pages and the coaching tree
// ---------------------------------------------------------------------
function x52Rec(w, l) { return `${w}-${l}`; }
function x52CoachModal(W, id, histI) {
  const S = x52S(W);
  let o, title;
  if (histI != null) { o = S.hist[histI]; title = `${o.n} · FORMER HEAD COACH`; }
  else if (id === W.user) { const C = W.coach; o = { n: `${C.fn} ${C.ln}`, w: C.w, l: C.l, tt: C.titles, stops: (C.x52stops || []).map(s => ({ t: s.t, y: s.y0, y1: s.y1, w: s.w, l: s.l })), you: 1 }; title = `${o.n} · YOU`; }
  else { const h = x52HcStats(x33Hc(W)[id] || {}); o = h; title = `${h.n} · ${W.schools[id].city.toUpperCase()}`; }
  const tree = S.tree.filter(x => o.you || x.n === o.n);
  modal(`<h2>${esc(title)}</h2><p>CAREER RECORD <b>${x52Rec(o.w || 0, o.l || 0)}</b> · NATIONAL TITLES <b>${o.tt || 0}</b>${o.r ? ` · COACH RATING <b>${o.r}</b>` : ''}${o.tree ? ` · <span class="y">FROM THE ${esc(o.tree.toUpperCase())} TREE</span>` : ''}</p>
    <h3>STOPS</h3><table class="tbl">${(o.stops || []).map(s => `<tr><td>${s.y}${s.y1 && s.y1 !== s.y ? '-' + s.y1 : ''}</td><td>${teamChip(W.schools[s.t])} ${esc(W.schools[s.t].city)}</td><td>${s.w != null ? x52Rec(s.w, s.l) : ''}</td></tr>`).join('') || '<tr><td class="muted">First job.</td></tr>'}</table>
    ${o.you ? `<h3>YOUR COACHING TREE</h3>${tree.length ? tree.map(x => `<div class="goal small"><span>${x.role} <b>${esc(x.n)}</b> · head coach at ${esc(W.schools[x.t].city)} since ${x.y + 1}</span><span>${(() => { const h = x33Hc(W)[x.t]; return h && h.n === x.n ? x52Rec(h.w || 0, h.l || 0) : '<small class="muted">moved on</small>'; })()}</span></div>`).join('') : '<p class="small muted">Hire good coordinators and win: other schools will hire them as head coaches.</p>'}` : ''}
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`);
}
function x52CoachesHtml(W) {
  const H = x33Hc(W), S = x52S(W);
  const rows = W.schools.filter(t => t.id !== W.user).map(t => ({ t, h: x52HcStats(H[t.id] || {}) })).sort((a, b) => (b.h.w - b.h.l) - (a.h.w - a.h.l)).slice(0, 12);
  return `<div class="panel"><h3>HEAD COACHES</h3><div class="goal small"><span>${teamChip(x30User(W))} <b>YOU</b> · ${x52Rec(W.coach.w, W.coach.l)}${S.tree.length ? ` · TREE: ${S.tree.length}` : ''}</span><button class="btn xs" data-act="x52Page" data-id="${W.user}">PAGE</button></div>
    ${rows.map(o => `<div class="goal small"><span>${teamChip(o.t)} ${esc(o.h.n || '?')} · ${x52Rec(o.h.w, o.h.l)} · ${o.h.yrs || 0} yr${o.h.yrs === 1 ? '' : 's'}${o.h.tree ? ' · <span class="y">YOUR TREE</span>' : ''}</span><button class="btn xs" data-act="x52Page" data-id="${o.t.id}">PAGE</button></div>`).join('')}
    ${S.hist.length ? `<p class="small muted">FORMER COACHES: ${S.hist.slice(0, 6).map((o, i) => `<a href="#" data-act="x52Page" data-h="${i}">${esc(o.n)}</a>`).join(' · ')}</p>` : ''}</div>`;
}

// ---------------------------------------------------------------------
// stadium identity
// ---------------------------------------------------------------------
const X52_TH = [['', 'SCHOOL COLORS'], ['white', 'WHITE OUT'], ['black', 'BLACK OUT'], ['rush', 'COLOR RUSH']];
const X52_TR = [['always', 'EVERY HOME GAME'], ['night', 'NIGHT GAMES'], ['ranked', 'RANKED GAMES'], ['rival', 'RIVALRY GAMES']];
function x52Ident(W) { const S = x52S(W); return S.ident || (S.ident = { th: 'white', tr: { ranked: 1 }, ch: ['', '', ''] }); }
function x52IdentModal(W) {
  const I = x52Ident(W);
  modal(`<h2>STADIUM IDENTITY</h2><div class="x30form"><label>SPECIAL CROWD<select id="x52th">${X52_TH.map(([k, n]) => `<option value="${k}" ${I.th === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <p class="small">WHEN:</p><div class="x52tr">${X52_TR.map(([k, n]) => `<label><input type="checkbox" id="x52tr_${k}" ${I.tr[k] ? 'checked' : ''}> ${n}</label>`).join('')}</div>
    <p class="small">STUDENT SECTION CHANTS (they ring out after big home plays):</p>
    <div class="x30form">${[0, 1, 2].map(i => `<label>CHANT ${i + 1}<input id="x52ch${i}" maxlength="24" value="${esc(I.ch[i] || '')}"></label>`).join('')}</div>
    <p class="small muted">Letters, numbers, spaces and . ' & - only.</p>
    <div class="center"><button class="btn" data-act="closeModal">CANCEL</button><button class="btn big" data-act="x52IdSave">SAVE ▶</button></div>`);
}
const _x52Start = startMatch;
startMatch = function (opts) {
  const r = _x52Start.apply(this, arguments);
  try {
    const W = X30UI.W;
    if (!opts || !opts.x30 || !x52On(W) || !M || !M.T || M.T.home.team.id !== W.user || !W.x52 || !W.x52.ident) return r;
    const I = W.x52.ident, ctx = x50Ctx(), night = ctx ? (ctx.g.h * 7 + W.week) % 3 === 0 : false;
    const hit = I.tr.always || (I.tr.night && night) || (I.tr.ranked && ctx && ctx.ranked) || (I.tr.rival && ctx && ctx.rival);
    const old = M.x50theme, th = hit && I.th ? I.th : null;
    if (old !== th) {
      M.x50theme = th;
      if (old) M.bannerQ = (M.bannerQ || []).filter(b => b.text !== X50_THEMES[old][0]);
      if (th) queueBanner(X50_THEMES[th][0], `${M.T.home.team.city.toUpperCase()} IS READY`, 2.2, '#ffd000');
    }
    M.x52ch = (I.ch || []).filter(Boolean);
  } catch (e) { console.warn(e); }
  return r;
};
const _x52Hype = hype;
hype = function (side, amt) {
  _x52Hype.apply(this, arguments);
  try { if (M && M.x52ch && M.x52ch.length && side === 'home' && amt >= 2 && !M.watch) pbpLog('THE STUDENT SECTION: ' + pick(M.x52ch), 'q'); } catch (e) { }
};

// ---------------------------------------------------------------------
// the PROGRAM tab, recruiting page and settings
// ---------------------------------------------------------------------
const _x52Prog = x30ProgramHtml;
x30ProgramHtml = function (W) {
  const h = _x52Prog.apply(this, arguments);
  if (!x52On(W)) return h;
  try {
    const S = x52S(W);
    return `<div class="homegrid"><div>${x52BudHtml(W)}${x52JobHtml(W)}<div class="panel"><h3>FACILITY UPKEEP</h3><p class="small">${S.set.upkeep ? `<b>${money(x52Upkeep(W))}</b> a season, paid at season end. Can't pay and facilities slip a level (rebuilding costs half).` : 'Upkeep is OFF in SETTINGS.'}</p></div>
      <div class="panel"><h3>STADIUM IDENTITY</h3><p class="small">${S.ident ? `${X52_TH.find(x => x[0] === S.ident.th)[1]} · ${X52_TR.filter(([k]) => S.ident.tr[k]).map(x => x[1]).join(', ') || 'NEVER'}${S.ident.ch.filter(Boolean).length ? ` · ${S.ident.ch.filter(Boolean).length} chants` : ''}` : 'Your crowd, your chants.'}</p><button class="btn xs" data-act="x52Id">EDIT STADIUM IDENTITY</button></div></div>
      <div>${x52StaffHtml(W)}${x52CoachesHtml(W)}</div></div>` + h;
  } catch (e) { console.warn(e); return h; }
};
const _x52RecH = x30RecruitHtml;
x30RecruitHtml = function (W) {
  let h = _x52RecH.apply(this, arguments);
  try { if (x52On(W)) { const g = x52Stab(W); if (g !== 'A') h = h.replace('<div class="filters">', `<p class="small neg">COACH STABILITY ${g}: recruits have heard you're looking at other jobs. Your pitch is weaker.</p><div class="filters">`); } } catch (e) { }
  return h;
};
const _x52Set = x47SetHtml;
x47SetHtml = function () {
  let h = _x52Set.apply(this, arguments);
  try {
    const W = X30UI.W; if (!x52On(W)) return h;
    const S = x52S(W), o = (k, label, d) => `<div class="goal"><span><b>${label}</b><br><small class="muted">${d}</small></span><span>${[[1, 'ON'], [0, 'OFF']].map(([v, n]) => `<button class="btn xs ${S.set[k] === v ? 'on' : ''}" data-act="x52O" data-k="${k}" data-v="${v}">${n}</button>`).join(' ')}</span></div>`;
    h = h.replace('<div class="center"><button class="btn" data-act="closeModal">DONE', `<h3>PROGRAM MONEY</h3>${o('upkeep', 'FACILITY UPKEEP', 'Facilities cost money to keep up every season')}${o('budget', 'BUDGET REVIEW', 'Boosters reward sticking to your season budget')}<div class="center"><button class="btn" data-act="closeModal">DONE`);
  } catch (e) { console.warn(e); }
  return h;
};

// ---------------------------------------------------------------------
// Career Mode: the pro chapter's league hub and market value
// ---------------------------------------------------------------------
const _x52ProLoad = x34ProLoad;
x34ProLoad = async function (C) {
  await _x52ProLoad.apply(this, arguments);
  try {
    const L = window._x34L, p = window._x34P, hub = $('#x43hub');
    if (!L || !p || !C || C.stage !== 'pro' || !hub || $('#x52pro')) return;
    let t = null; for (const tm of L.teams) if (tm.roster.includes(p) || (tm.ps || []).includes(p)) t = tm;
    const mv = marketValue(p, L.cap), H = C.pro.x52mv || (C.pro.x52mv = []), key = `${L.season}.${L.phase}.${L.week || 0}`;
    if (!H.length || H[H.length - 1].k !== key) { H.push({ k: key, v: round2(mv) }); if (H.length > 24) H.shift(); x31Save(); }
    const prev = H.length > 1 ? H[H.length - 2].v : null, d = prev != null ? round2(mv - prev) : 0;
    const wk = L.phase === 'regular' ? L.week - 1 : 0, games = wk >= 1 && L.schedule && L.schedule[wk - 1] ? L.schedule[wk - 1].filter(g => g.played) : [];
    const T = id => L.teams[id], mine = g => t && (g.h === t.id || g.a === t.id);
    const board = games.length ? games.slice().sort((a, b) => (mine(b) ? 1 : 0) - (mine(a) ? 1 : 0)).slice(0, 8).map(g => `<div class="small ${mine(g) ? 'y' : ''}">${esc(T(g.a).abbr)} ${g.as} @ ${esc(T(g.h).abbr)} ${g.hs}${mine(g) ? ' ◀ YOU' : ''}</div>`).join('') : '<p class="small muted">No games played yet this season.</p>';
    hub.insertAdjacentHTML('beforeend', `<div id="x52pro" class="homegrid"><div class="panel"><h3>AROUND THE LEAGUE${wk >= 1 ? ` · WEEK ${wk}` : ''}</h3>${board}
      <h3>NEWS</h3>${(L.news || []).slice(0, 5).map(n => `<p class="small">▶ ${esc(n)}</p>`).join('') || '<p class="small muted">Quiet week.</p>'}</div>
      <div class="panel"><h3>MARKET VALUE</h3><p>About <b class="y">${money(mv)}</b> a year ${d > 0 ? `<b class="pos">▲ ${money(d)}</b>` : d < 0 ? `<b class="neg">▼ ${money(-d)}</b>` : ''}</p>
      <div class="x52spark">${H.slice(-12).map(o => `<i style="height:${Math.max(4, Math.round(o.v / Math.max(...H.map(x => x.v)) * 40))}px"></i>`).join('')}</div>
      <p class="small muted">What a team would pay him on the open market, from his OVR, age and position. It moves with every week you play.</p></div></div>`);
  } catch (e) { console.warn(e); }
};

// ---------------------------------------------------------------------
// clicks
// ---------------------------------------------------------------------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x52"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  const W = X30UI.W; if (!x52On(W)) return;
  const d = b.dataset, S = x52S(W), save = () => { x30Save(); x30Render(); };
  if (d.act === 'x52Pct') {
    const B = x52Bud(W), v = +d.v, sum = Object.values(B.pct).reduce((a, x) => a + x, 0);
    if (v > 0 && sum + v > 100) return;
    B.pct[d.k] = clamp(B.pct[d.k] + v, 0, 100); return save();
  }
  if (d.act === 'x52Auto') { const B = x52Bud(W); B.pct = Object.assign({}, X52_SUG[W.coach.bg] || X52_SUG.mot); toast('Budget split set.'); return save(); }
  if (d.act === 'x52Hire') {
    if (!x52CanHire(W)) return toast('Staff hiring is closed until the offseason.', true);
    const y = x52StaffY(W), list = x52Staff(W, y), t = +d.t, c = X52_TIER[t][1];
    if (list.length >= x52Slots(W) || list.some(s => s.k === d.k)) return;
    if (W.prog.wallet < c) return toast('Not enough booster money.', true);
    W.prog.wallet = round2(W.prog.wallet - c); list.push({ k: d.k, t });
    W.news.unshift(`${x30User(W).city} hires a ${X52_TIER[t][0].toLowerCase()}-level ${X52_ST[d.k][0].toLowerCase()}.`);
    toast(`${X52_ST[d.k][0]} hired.`); return save();
  }
  if (d.act === 'x52Int') {
    const id = +d.id; if (!S.int || S.int.y !== W.year) S.int = { y: W.year, ids: [] };
    const I = S.int.ids, i = I.indexOf(id);
    if (i >= 0) I.splice(i, 1); else if (I.length < 3) I.push(id);
    return save();
  }
  if (d.act === 'x52Ext') {
    const R = W.review || {}; if (R.x52counter !== 1) return;
    W.coach.sec = clamp(W.coach.sec + 20, 0, 100); S.xpY = W.year + 1; R.x52counter = 2;
    W.news.unshift(`${W.coach.fn} ${W.coach.ln} signs a contract extension with ${x30User(W).city}.`);
    toast('Extension signed: +20 job security.'); return save();
  }
  if (d.act === 'x52Page') return x52CoachModal(W, d.id != null ? +d.id : null, d.h != null ? +d.h : null);
  if (d.act === 'x52Id') return x52IdentModal(W);
  if (d.act === 'x52IdSave') {
    const I = x52Ident(W);
    I.th = ($('#x52th') || {}).value || '';
    for (const [k] of X52_TR) I.tr[k] = $('#x52tr_' + k) && $('#x52tr_' + k).checked ? 1 : 0;
    I.ch = [0, 1, 2].map(i => x44Clean(($('#x52ch' + i) || {}).value, 24).toUpperCase());
    closeModal(); toast('Stadium identity saved.'); return save();
  }
  if (d.act === 'x52O') { S.set[d.k] = +d.v; x30Save(); return modal(x47SetHtml()); }
}, true);

(function () {
  const st = document.createElement('style');
  st.textContent = `.x52bar{display:inline-block;width:110px;height:6px;border:1px solid #fff;vertical-align:middle}.x52bar i{display:block;height:100%}
  .x52tr{display:flex;flex-wrap:wrap;gap:10px;font-size:9px;margin:4px 0}.x52spark{display:flex;align-items:flex-end;gap:3px;height:44px;margin:6px 0}.x52spark i{display:block;width:10px;background:#ffd000}`;
  document.head.appendChild(st);
})();
