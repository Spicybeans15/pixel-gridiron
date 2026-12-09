// =====================================================================
// extras46: academics, College Mode and Career Mode
// Career: pick a MAJOR, take 4 classes a season with their own grades, spend weekly energy on
//   study, skip class for extra energy (grades fall fast), take MIDTERMS (week 6) and FINALS (week 12),
//   Dean's List / Academic All-American / a degree, and academic probation below 2.0
// College: 20 STAFF HOURS a week split between practice, recruiting, academics and boosters,
//   plus a season-end academic report for the program
// =====================================================================
'use strict';
const X46_MAJ = {
  GEN: ['GENERAL STUDIES', 1.5, 'The easiest classes. No bonus.', ['INTRO TO SOCIOLOGY', 'WORLD HISTORY', 'ART APPRECIATION', 'COLLEGE ALGEBRA']],
  COMM: ['COMMUNICATIONS', 2, 'SOCIAL & BRAND brings 50% more fans', ['PUBLIC SPEAKING', 'MEDIA WRITING', 'INTRO TO JOURNALISM', 'STATISTICS']],
  BUS: ['BUSINESS', 2.5, 'Every SOCIAL & BRAND point also earns $250', ['ACCOUNTING I', 'MICROECONOMICS', 'MARKETING', 'BUSINESS LAW']],
  KIN: ['KINESIOLOGY', 2.5, 'REST restores extra health', ['ANATOMY', 'EXERCISE SCIENCE', 'NUTRITION', 'SPORTS MEDICINE']],
  ENG: ['ENGINEERING', 3.2, 'Hardest grades. Every 2 ACADEMICS points also give +1 skill point', ['CALCULUS II', 'PHYSICS', 'STATICS', 'INTRO TO PROGRAMMING']],
};
const X46_EX = { 6: 'MIDTERMS', 12: 'FINALS' };
function x46Pts(g) { return g >= 93 ? 4 : g >= 90 ? 3.7 : g >= 87 ? 3.3 : g >= 83 ? 3 : g >= 80 ? 2.7 : g >= 77 ? 2.3 : g >= 73 ? 2 : g >= 70 ? 1.7 : g >= 67 ? 1.3 : g >= 60 ? 1 : 0; }
function x46Let(g) { return g >= 93 ? 'A' : g >= 90 ? 'A-' : g >= 87 ? 'B+' : g >= 83 ? 'B' : g >= 80 ? 'B-' : g >= 77 ? 'C+' : g >= 73 ? 'C' : g >= 70 ? 'C-' : g >= 67 ? 'D+' : g >= 60 ? 'D' : 'F'; }
function x46FromGpa(gpa) { return clamp(58 + gpa * 9, 40, 98); }
function x46Gpa(X) { return round2(X.cls.reduce((s, c) => s + x46Pts(c.g), 0) / X.cls.length); }
function x46C(C) {
  if (C.stage !== 'college') return null;
  const W = C.W;
  let X = C.x46;
  if (!X) X = C.x46 = { maj: null, yr: null, cls: [], prep: [], ex: {}, hist: [], prob: false, last: null };
  if (X.yr !== W.year) {
    const M = X46_MAJ[X.maj || 'GEN'], base = x46FromGpa(C.gpa);
    X.yr = W.year; X.ex = {}; X.prep = [];
    X.cls = M[3].map(n => ({ n, g: clamp(Math.round(base + gauss() * 3), 40, 99) }));
    X.last = C.gpa;
  }
  return X;
}
function x46ExamApply(C, X, wk, score) {
  const ex = Math.round(55 + score * 45);
  for (const c of X.cls) c.g = clamp(Math.round(c.g * 0.7 + (ex + gauss() * 4) * 0.3), 0, 100);
  X.ex[wk] = ex; C.gpa = x46Gpa(X); X.last = C.gpa;
  return `${X46_EX[wk]}: you scored ${ex}% · GPA ${C.gpa.toFixed(2)}`;
}
function x46Prep(X) { return (X.prep || []).slice(-3).reduce((s, v) => s + v, 0); }

// skip class: +2 energy this week; probation: -2 energy
const _x46Energy = x31Energy;
x31Energy = function (C) {
  let e = _x46Energy.apply(this, arguments);
  try { if (C.stage === 'college') { if (C.plan && C.plan.skip) e += 2; if (C.x46 && C.x46.prob) e -= 2; } } catch (er) { }
  return e;
};
const _x46Apply = x31ApplyPlan;
x31ApplyPlan = function (C, me) {
  const X = x46C(C), fans0 = C.fans;
  if (X && X.last != null && Math.abs(C.gpa - X.last) > 0.001) { const d = (C.gpa - X.last) * 10; for (const c of X.cls) c.g = clamp(c.g + d, 0, 100); }
  const out = _x46Apply.apply(this, arguments);
  if (!X) return out;
  try {
    const W = C.W, M = X46_MAJ[X.maj || 'GEN'], P = C.plan; // the plan as it ran (trimmed to your energy)
    const decay = M[1] + (P.skip ? 4 : 0), study = (P.acad || 0) * 3;
    for (const c of X.cls) c.g = clamp(Math.round((c.g + study - decay + gauss() * 0.8) * 10) / 10, 0, 100);
    X.prep.push(P.acad || 0); if (X.prep.length > 4) X.prep.shift();
    if (X.maj === 'ENG' && P.acad >= 2) { C.sp += Math.floor(P.acad / 2); out.push(`+${Math.floor(P.acad / 2)} SP from engineering classes`); }
    if (X.maj === 'COMM' && P.brand) C.fans += Math.round((C.fans - fans0) * 0.5);
    if (X.maj === 'BUS' && P.brand) { C.cash += P.brand * 250; out.push(`+$${(P.brand * 250).toLocaleString()} from your business side gig`); }
    if (X.maj === 'KIN' && P.rest && C.hp != null) C.hp = clamp(C.hp + P.rest * 2, 0, 100);
    if (P.skip) out.push('You skipped class: your grades dropped fast');
    C.plan.skip = false;
    const wk = W.phase === 'regular' ? W.week : 0;
    if (X46_EX[wk] && X.ex[wk] == null) out.push(x46ExamApply(C, X, wk, clamp(0.4 + x46Prep(X) * 0.07 + rnd() * 0.15, 0, 1)) + ' (you didn\'t sit down to study for it)');
    C.gpa = x46Gpa(X); X.last = C.gpa;
    if (X.prob && C.gpa >= 2.5) { X.prob = false; out.push('Off academic probation: your energy is back'); }
  } catch (e) { console.warn(e); }
  return out;
};
// season end: honors, a degree, probation
const _x46End = x31SeasonEnd;
x31SeasonEnd = function (C) {
  const run = C.endDone !== C.W.year;
  const r = _x46End.apply(this, arguments);
  try {
    const X = C.x46; if (!run || !X || !X.cls.length) return r;
    const S = C.seasons[C.seasons.length - 1], me = x31Me(), gpa = x46Gpa(X), aw = [];
    X.hist.push({ y: C.W.year, gpa, maj: X.maj || 'GEN' });
    if (gpa >= 3.5) aw.push("DEAN'S LIST");
    if (gpa >= 3.3 && S.gs >= 6) aw.push('ACADEMIC ALL-AMERICAN');
    const cum = X.hist.reduce((s, h) => s + h.gpa, 0) / X.hist.length;
    if (me.cls >= 3 && cum >= 2 && !X.deg) { X.deg = X46_MAJ[X.maj || 'GEN'][0]; aw.push(`DEGREE IN ${X.deg}`); }
    X.prob = gpa < 2;
    for (const a of aw) { S.aw.push(a); C.awards.push(`${C.W.year} ${a}`); }
    S.gpa = gpa;
  } catch (e) { console.warn(e); }
  return r;
};
const _x46EndHtml = x31SeasonEndHtml;
x31SeasonEndHtml = function (C) {
  let h = _x46EndHtml.apply(this, arguments);
  try {
    const S = C.seasons[C.seasons.length - 1], X = C.x46;
    if (S && S.gpa != null) h = h.replace('<p>NIL earnings:', `<p>SEASON GPA <b class="${S.gpa >= 3.5 ? 'y' : S.gpa < 2 ? 'neg' : ''}">${S.gpa.toFixed(2)}</b>${X && X.prob ? ' · <b class="neg">ACADEMIC PROBATION: -2 energy every week until your GPA reaches 2.50</b>' : ''}</p><p>NIL earnings:`);
  } catch (e) { }
  return h;
};
function x46ClassHtml(C) {
  const X = x46C(C); if (!X) return '';
  const W = C.W, wk = W.phase === 'regular' ? W.week : 0, M = X46_MAJ[X.maj || 'GEN'], gpa = x46Gpa(X);
  const next = [6, 12].find(w => w >= wk && X.ex[w] == null);
  const maj = X.maj ? `<p class="small">MAJOR: <b>${M[0]}</b> · ${esc(M[2])}</p>`
    : `<p class="small y">PICK YOUR MAJOR (you can't change it later):</p>${Object.entries(X46_MAJ).map(([k, m]) => `<div class="goal small"><span><b>${m[0]}</b> <small class="muted">${'★'.repeat(Math.max(1, Math.round((m[1] - 1) * 1.6)))} difficulty</small><br><small class="muted">${esc(m[2])}</small></span><button class="btn xs" data-act="x46Maj" data-k="${k}">PICK</button></div>`).join('')}`;
  return `<div class="panel"><h3>CLASSES · GPA <span class="${gpa >= 3.5 ? 'y' : gpa < 2 ? 'neg' : ''}">${gpa.toFixed(2)}</span>${X.prob ? ' · <span class="neg">PROBATION</span>' : ''}</h3>${maj}
    ${X.cls.map(c => `<div class="x31rate"><span>${esc(c.n)}</span><div class="x30bar" style="width:90px"><i style="width:${c.g}%;background:${c.g >= 83 ? '#58d854' : c.g >= 70 ? '#ffd000' : '#e04040'}"></i></div><b>${x46Let(c.g)}</b></div>`).join('')}
    <p class="small muted">Every class loses about ${M[1]} points a week. Each ACADEMICS point adds 3 to every class.</p>
    ${X46_EX[wk] && X.ex[wk] == null ? `<div class="goal"><span><b class="y">${X46_EX[wk]} THIS WEEK</b><br><small class="muted">Your study in the last 3 weeks (${x46Prep(X)} points) slows the meter down.</small></span><button class="btn xs" data-act="x46Exam">TAKE THE EXAM</button></div>`
      : next ? `<p class="small">${X46_EX[next]} IN WEEK ${next}.${Object.keys(X.ex).length ? ` Midterm: ${X.ex[6]}%.` : ''}</p>` : `<p class="small">Exams done: ${Object.entries(X.ex).map(([w, v]) => `${X46_EX[w]} ${v}%`).join(' · ')}</p>`}
    <div class="goal small"><span><b>SKIP CLASS THIS WEEK</b><br><small class="muted">+2 energy, but every class drops 4 more points</small></span><button class="btn xs ${C.plan.skip ? 'x40on' : ''}" data-act="x46Skip">${C.plan.skip ? 'SKIPPING ✓' : 'SKIP'}</button></div>
    <p class="small muted">3.50+ for the season: Dean's List. 3.30+ as a starter: Academic All-American. Below 2.00 at midterm week: suspended; below 2.00 for the season: probation.</p></div>`;
}
const _x46Week = x31WeekHtml;
x31WeekHtml = function (C) {
  let h = _x46Week.apply(this, arguments);
  try {
    if (C.stage !== 'college' || C.review) return h;
    const tag = '<p class="small muted">Your plan happens when you play or sim this week\'s game.</p></div>';
    h = h.replace(tag, tag + x46ClassHtml(C));
    h = h.replace(/Below 2\.0 at midterms \(week 7\) means a suspension/, 'Study for your classes (see CLASSES)');
  } catch (e) { console.warn(e); }
  return h;
};

// =====================================================================
// College Mode: staff hours
// =====================================================================
const X46_H = { prac: ['PRACTICE', 'Players improve faster'], rec: ['RECRUITING', '+2 recruiting points per hour'], acad: ['ACADEMICS', 'Study hall raises team GPA'], boost: ['BOOSTERS', 'Donor meetings fill the booster wallet'] };
function x46On(W) { return X30UI.mode === 'coach' && W && W.coach && W === X30UI.W; }
function x46Max(W) { return 20 + Math.floor((W.coach.lvl || 1) / 5) * 2; }
function x46H(W) { if (!W.hrs) W.hrs = { prac: 5, rec: 5, acad: 5, boost: 5 }; return W.hrs; }
function x46Used(H) { return H.prac + H.rec + H.acad + H.boost; }
const _x46Hook = window.x30UserGameHook;
window.x30UserGameHook = function (W, g, won) {
  _x46Hook && _x46Hook.apply(this, arguments);
  if (!x46On(W) || W.phase !== 'regular') return;
  try {
    const H = x46H(W), u = x30User(W); let grew = 0;
    for (const p of u.roster) {
      if (p.x31me) continue;
      if (!p.inj && rnd() < H.prac * 0.004 && x40Bump(p)) grew++;
      x40Gpa(p); p.gpa = round2(clamp(p.gpa + H.acad * 0.004, 0.5, 4));
    }
    W.prog.wallet = round2(W.prog.wallet + H.boost * 0.015);
    if (grew) W.news.unshift(`STAFF HOURS: ${grew} player${grew > 1 ? 's' : ''} improved from extra practice.`);
  } catch (e) { console.warn(e); }
};
const _x46Tick = x30RecruitTick;
x30RecruitTick = function (W) {
  const r = _x46Tick.apply(this, arguments);
  try { if (x46On(W)) { W.rp += x46H(W).rec * 2; if (W.aprPen === W.year) W.rp = Math.round(W.rp * 0.85); } } catch (e) { }
  return r;
};
const _x46Home = x30HomeHtml;
x30HomeHtml = function (W) {
  let h = _x46Home.apply(this, arguments);
  if (!x46On(W) || W.phase !== 'regular') return h;
  try {
    const H = x46H(W), max = x46Max(W), used = x46Used(H);
    const row = k => `<div class="goal"><span><b>${X46_H[k][0]}</b><br><small class="muted">${X46_H[k][1]}</small></span><span><button class="btn xs" data-act="x46H" data-k="${k}" data-v="-1">−</button> <b>${H[k]}</b> <button class="btn xs" data-act="x46H" data-k="${k}" data-v="1">+</button></span></div>`;
    const gp = x30User(W).roster.map(x40Gpa), avg = gp.reduce((s, x) => s + x, 0) / (gp.length || 1);
    const panel = `<div class="panel"><h3>STAFF HOURS · ${used}/${max}</h3>${Object.keys(X46_H).map(row).join('')}
      <p class="small muted">Spend your staff's week. TEAM GPA ${avg.toFixed(2)}: below 2.50 at season's end costs 15% of next year's recruiting points; 3.20+ earns an academic honor.${W.aprPen === W.year ? ' <b class="neg">ACADEMIC PENALTY THIS SEASON.</b>' : ''} Every 5 coach levels adds 2 hours.</p></div>`;
    h = h.replace('<div class="panel"><h3>RECRUITING</h3>', panel + '<div class="panel"><h3>RECRUITING</h3>');
  } catch (e) { console.warn(e); }
  return h;
};
// the academic report at season's end
const _x46CEnd = x30SeasonEnd;
x30SeasonEnd = function (W) {
  const run = W.phase === 'done' && x46On(W);
  const r = _x46CEnd.apply(this, arguments);
  try {
    if (run && W.review) {
      const u = x30User(W), gp = u.roster.map(x40Gpa), avg = round2(gp.reduce((s, x) => s + x, 0) / (gp.length || 1));
      const stars = u.roster.filter(p => p.gpa >= 3.5 && p.ovr >= 70).sort((a, b) => b.ovr - a.ovr).slice(0, 3);
      let txt = `TEAM GPA ${avg.toFixed(2)}`;
      if (avg < 2.5) { W.aprPen = W.year + 1; txt += ' · ACADEMIC PENALTY: 15% fewer recruiting points next season'; W.news.unshift(`ACADEMICS: ${u.city}'s team GPA of ${avg.toFixed(2)} draws a recruiting penalty.`); }
      else if (avg >= 3.2) { W.coach.sec = clamp(W.coach.sec + 3, 0, 100); W.review.dSec += 3; txt += ' · ACADEMIC HONOR: +3 job security'; W.news.unshift(`ACADEMICS: ${u.city} earns an academic honor with a ${avg.toFixed(2)} team GPA.`); }
      if (stars.length) { txt += ` · ACADEMIC ALL-AMERICANS: ${stars.map(p => `${p.pos} ${p.ln}`).join(', ')}`; }
      W.review.x46 = txt;
    }
  } catch (e) { console.warn(e); }
  return r;
};
const _x46Off = x30OffHtml;
x30OffHtml = function (W) {
  let h = _x46Off.apply(this, arguments);
  try { if (x46On(W) && W.offStep === 'review' && W.review && W.review.x46) h = h.replace('<p>JOB SECURITY', `<p class="small">${esc(W.review.x46)}</p><p>JOB SECURITY`); } catch (e) { }
  return h;
};

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x46"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  const d = b.dataset;
  if (d.act === 'x46H') {
    const W = X30UI.W; if (!x46On(W)) return;
    const H = x46H(W), v = +d.v;
    if (v > 0 && x46Used(H) >= x46Max(W)) return toast('No staff hours left this week.', true);
    H[d.k] = clamp(H[d.k] + v, 0, 12); x30Save(); return x30Render();
  }
  const C = window.X31C; if (!C) return;
  const X = x46C(C); if (!X) return;
  if (d.act === 'x46Maj') { X.maj = d.k; const M = X46_MAJ[d.k], base = x46FromGpa(C.gpa); X.cls = M[3].map(n => ({ n, g: clamp(Math.round(base + gauss() * 3), 40, 99) })); X.last = C.gpa; x31Save(); x31Render(); return toast(`Major: ${M[0]}`); }
  if (d.act === 'x46Skip') {
    C.plan.skip = !C.plan.skip;
    if (!C.plan.skip && x31PlanCost(C.plan) > x31Energy(C)) { C.plan.skip = true; return toast('Trim your plan first: you are using the extra energy.', true); }
    x31Save(); return x31Render();
  }
  if (d.act === 'x46Exam') {
    const W = C.W, wk = W.week; if (!X46_EX[wk] || X.ex[wk] != null) return;
    return x39Reps(X46_EX[wk], 'Stop in the green to answer right', 3, clamp(2.6 - x46Prep(X) * 0.25, 1.2, 2.6), res => {
      const s = res.reduce((a, v) => a + v, 0) / res.length, msg = x46ExamApply(C, X, wk, s);
      x31Save(); x31Render(); toast(msg);
    });
  }
}, true);
