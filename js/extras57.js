// =====================================================================
// extras57 (v1.04): opponents with a plan
// - every computer team has a coach style on each side of the ball
// - before the game it builds a plan against you, from your ratings and
//   your last 3 games; at halftime it adjusts to what is working for you
// - the film room shows their style and plan
// The computer never sees your call: plans shift its odds, nothing more.
// =====================================================================
'use strict';

const X57_DSTY = ['BLITZ HAPPY', "BEND DON'T BREAK", 'LOCKDOWN', 'SWARM'];
const X57_OSTY = ['AIR IT OUT', 'GROUND & POUND', 'BALANCED', 'QUICK GAME'];
const X57_DBASE = { '46 Bear': 'BLITZ HAPPY', 'Tampa 2': "BEND DON'T BREAK", 'Nickel 4-2-5': 'LOCKDOWN', '4-3 Over': 'SWARM', '3-4 Odd': 'BLITZ HAPPY', 'Dime 4-1-6': "BEND DON'T BREAK", '3-3-5 Stack': 'SWARM' };
const X57_OBASE = { 'Air Raid': 'AIR IT OUT', 'Air Coryell': 'AIR IT OUT', 'Shanahan Wide Zone': 'GROUND & POUND', 'West Coast': 'QUICK GAME', 'Erhardt-Perkins': 'BALANCED', 'Spread RPO': 'GROUND & POUND' };
const X57_DTR = { 'BLITZ HAPPY': 'BLITZ HAPPY', "BEND DON'T BREAK": "BEND DON'T BREAK", LOCKDOWN: 'LOCKDOWN', SWARM: 'SWARM' };
const X57_OTR = { 'AIR RAID': 'AIR IT OUT', 'GROUND & POUND': 'GROUND & POUND', BALANCED: 'BALANCED', SPREAD: 'QUICK GAME' };
const X57_DEEP = ['go', 'post', 'seam', 'fade', 'corner', 'deepOver', 'glance', 'sail', 'wheel'];
const X57_2HI = ['c2', 't2', 'c4', 'c6', 'c2i', '2m'];
const X57_LBL = { 'STOP THE RUN': 'LOADING THE BOX', 'TAKE AWAY DEEP': 'MORE DEEP ZONE', 'PRESSURE THE QB': 'BRINGING MORE HEAT', 'KEEP IT IN FRONT': 'KEEPING IT IN FRONT', 'RUN AT THEM': 'RUNNING AT YOU', 'ATTACK DEEP': 'TAKING SHOTS DEEP', 'GET IT OUT QUICK': 'GETTING IT OUT QUICK' };

function x57Hash(s) { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); }
function x57IsBlitz(dp) {
  if (!dp) return false;
  const f = FRONTS[dp.fr], dl = f && f.ids ? f.ids.DL : 4, extra = (dp.rush || []).filter(d => /^(LB|CB|S)/.test(d)).length;
  return dl + extra - (dp.drop || []).length > 4 + (dl === 3 ? 1 : 0) || !!(COVERAGES[dp.cov] && COVERAGES[dp.cov].extraRush);
}
function x57IsDeep(op) { return !!(op && op.t === 'pass' && (op.r || []).some(r => X57_DEEP.includes(r))); }
function x57IsQuick(op) { return !!(op && op.t === 'pass' && (op.drop === 'q' || op.screen != null)); }
// the college world this school belongs to, if any
function x57World(team) {
  // X30UI is a top-level const, so it is never on window: test the binding itself
  const W = typeof X30UI !== 'undefined' && X30UI.W;
  if (W && W.schools && W.schools[team.id] === team) return W;
  const C = window.X31C && X31C.W;
  if (C && C.schools && C.schools[team.id] === team) return C;
  return null;
}
function x57Coach(team) {
  const W = x57World(team);
  if (W) { try { const h = x33Hc(W)[team.id]; if (h) return { n: h.n, r: h.r }; } catch (e) { } return { n: '', r: 75 }; }
  const H = team.coaches && team.coaches.HC;
  return H ? { n: `${H.fn} ${H.ln}`, r: H.ovr } : { n: '', r: 75 };
}
function x57Style(team) {
  if (!team) return { d: 'SWARM', o: 'BALANCED', str: 2 };
  const c = x57Coach(team), Wu = x57World(team);
  let tr = '';
  if (Wu && Wu.user === team.id && typeof x36Schemes === 'function') { try { const S = x36Schemes(Wu); tr = `|${S.dtr || ''}|${S.otr || ''}`; } catch (e) { } }
  const sig = `${team.defPB}|${team.offPB}|${c.n}|${c.r}${tr}`;
  if (team.x57 && team.x57.sig === sig) return team.x57;
  let d = X57_DBASE[team.defPB] || 'SWARM', o = X57_OBASE[team.offPB] || 'BALANCED';
  // your own college program follows your coordinators
  const W = x57World(team);
  if (W && W.user === team.id && typeof x36Schemes === 'function') { try { const S = x36Schemes(W); if (X57_DTR[S.dtr]) d = X57_DTR[S.dtr]; if (X57_OTR[S.otr]) o = X57_OTR[S.otr]; } catch (e) { } }
  else {
    // one team in three leans a different way from its book
    const h = x57Hash((team.abbr || team.city || '') + c.n);
    if (h % 3 === 0) d = X57_DSTY[(X57_DSTY.indexOf(d) + 1 + (h >> 3) % 3) % 4];
    if ((h >> 5) % 3 === 0) o = X57_OSTY[(X57_OSTY.indexOf(o) + 1 + (h >> 7) % 3) % 4];
  }
  const str = c.r >= 85 ? 3 : c.r >= 70 ? 2 : 1;
  try { team.x57 = { d, o, str, sig }; } catch (e) { }
  return { d, o, str, sig };
}
function x57Scale(m, str) { return 1 + (m - 1) * [0.6, 1, 1.3][clamp(str || 2, 1, 3) - 1]; }
function x57DefStyleRaw(p, d) {
  const bl = x57IsBlitz(p);
  if (d === 'BLITZ HAPPY') return bl ? 2.5 : (p.cov === 'c0' || p.cov === 'c1') ? 1.5 : 1;
  if (d === "BEND DON'T BREAK") return (X57_2HI.includes(p.cov) ? 2 : 1) * (bl ? 0.4 : 1);
  if (d === 'LOCKDOWN') return COVERAGES[p.cov] && COVERAGES[p.cov].man ? 2 : 1;
  return 1;
}
function x57DefFocusRaw(p, f) {
  if (f === 'STOP THE RUN') return p.fr === 'dime' ? 0.5 : (p.fr === '46' || p.fr === '335' || (p.rush || []).length) ? 1.8 : 1;
  if (f === 'TAKE AWAY DEEP') return ['c2', 't2', 'c4', 'c6', 'c2i'].includes(p.cov) ? 1.8 : p.cov === 'c0' ? 0.4 : 1;
  if (f === 'PRESSURE THE QB') return x57IsBlitz(p) ? 1.8 : 1;
  if (f === 'KEEP IT IN FRONT') return ['c3', 'c4', 'c6'].includes(p.cov) ? 1.6 : p.cov === 'c0' ? 0.5 : 1;
  return 1;
}
// style x plan for one defensive call (floored)
function x57DefMult(dp, sty, focus, fstr) {
  const s = sty || {}, m = x57Scale(x57DefStyleRaw(dp, s.d), s.str) * (focus ? x57Scale(x57DefFocusRaw(dp, focus), fstr || s.str) : 1);
  return Math.max(0.15, m);
}
function x57OffStyleRaw(op, o) {
  if (o === 'AIR IT OUT') return x57IsDeep(op) ? 2 : 1;
  if (o === 'GROUND & POUND') return op.t === 'pass' && (op.drop === 'pa' || op.drop === 'boot') ? 1.5 : 1;
  if (o === 'QUICK GAME') return x57IsQuick(op) ? 2 : x57IsDeep(op) ? 0.6 : 1;
  return 1;
}
function x57OffFocusRaw(op, f) {
  if (f === 'RUN AT THEM') return op.t === 'run' ? 1.8 : 1;
  if (f === 'ATTACK DEEP') return x57IsDeep(op) ? 1.8 : 1;
  if (f === 'GET IT OUT QUICK') return x57IsQuick(op) ? 1.8 : 1;
  return 1;
}
function x57OffMult(op, sty, focus, fstr) {
  const s = sty || {}, m = x57Scale(x57OffStyleRaw(op, s.o), s.str) * (focus ? x57Scale(x57OffFocusRaw(op, focus), fstr || s.str) : 1);
  return Math.max(0.15, m);
}
const X57_RUNP = { 'AIR IT OUT': -0.15, 'GROUND & POUND': 0.2, 'QUICK GAME': -0.05, BALANCED: 0, 'RUN AT THEM': 0.15, 'ATTACK DEEP': -0.1, 'GET IT OUT QUICK': -0.05 };

// the plan a computer team brings against you
function x57Plan(cpuTeam, userTeam) {
  if (!userTeam) return { d: null, o: null };
  const T = (userTeam.x57tend || []).reduce((a, g) => ({ r: a.r + (g.r || 0), p: a.p + (g.p || 0), b: a.b + (g.b || 0), dn: a.dn + (g.dn || 0) }), { r: 0, p: 0, b: 0, dn: 0 });
  let tr = null; try { tr = teamRatings(userTeam); } catch (e) { tr = { run: 70, pass: 70, rdef: 70, pdef: 70 }; }
  const n = T.r + T.p;
  const runSh = n >= 20 ? T.r / n : tr.run > tr.pass + 3 ? 0.6 : tr.pass > tr.run + 3 ? 0.4 : 0.5;
  let ol = 75; try { const L = lineup(userTeam).OL.slice(0, 5); if (L.length) ol = L.reduce((a, p) => a + p.ovr, 0) / L.length; } catch (e) { }
  const d = runSh > 0.55 ? 'STOP THE RUN' : tr.pass >= 80 && runSh < 0.45 ? 'TAKE AWAY DEEP' : ol < 70 ? 'PRESSURE THE QB' : 'KEEP IT IN FRONT';
  const o = tr.rdef < tr.pdef - 4 ? 'RUN AT THEM' : tr.pdef < tr.rdef - 4 ? 'ATTACK DEEP' : T.dn >= 15 && T.b / T.dn > 0.35 ? 'GET IT OUT QUICK' : 'BALANCED';
  return { d, o };
}

// ---------- in the game ----------
function x57On() { return !!(M && M.x57 && !(M.opts && M.opts.x24)); }
const _x57Start = startMatch;
startMatch = function (opts) {
  // remember how you played, for next week's plan
  try {
    // the wrapped function carries the mark, so a copied opts with a new onEnd still gets wrapped
    if (opts && !opts.x24 && !opts.watch && typeof opts.onEnd === 'function' && !opts.onEnd.x57w) {
      const end = opts.onEnd;
      opts.onEnd = function () { try { x57Record(); } catch (e) { console.warn(e); } return end.apply(this, arguments); };
      opts.onEnd.x57w = 1;
    }
  } catch (e) { }
  const r = _x57Start.apply(this, arguments);
  try {
    M.x57 = null;
    if (!M || !opts || opts.x24) return r;
    const hu = M.T.home.isUser, au = M.T.away.isUser;
    if (hu && au) return r; // 2-player: no computer play caller
    M.x57 = {}; M.x57count = { r: 0, p: 0, b: 0, dn: 0 };
    M.x57yds = { home: { run: [0, 0], short: [0, 0], deep: [0, 0] }, away: { run: [0, 0], short: [0, 0], deep: [0, 0] } };
    for (const s of ['home', 'away']) {
      const me = M.T[s], opp = M.T[other(s)], sty = x57Style(me.team);
      const plan = !me.isUser && opp.isUser ? x57Plan(me.team, opp.team) : { d: null, o: null };
      M.x57[s] = { sty, plan, half: { d: null, o: null } };
    }
    const cs = hu ? 'away' : au ? 'home' : null;
    if (cs && M.alerts) { const S = M.x57[cs].sty; M.alerts.push({ txt: `Their coach: ${S.d} defense, ${S.o} offense.`, good: true }); }
  } catch (e) { console.warn('x57 start', e); M.x57 = null; }
  return r;
};
function x57Record() {
  if (!M || !M.x57count) return;
  const us = M.T.home.isUser ? 'home' : M.T.away.isUser ? 'away' : null; if (!us) return;
  const t = M.T[us].team; if (!t) return;
  const L = (t.x57tend || []).slice(-2); L.push(Object.assign({}, M.x57count)); t.x57tend = L;
}
// the engine's down-and-distance weight for a defensive call (engine.js cpuDefPlay)
function x57BaseDef(p) {
  const passDown = M.togo >= 7 && M.down >= 2, blitz = (p.rush || []).length > 0 || p.cov === 'c0';
  let w = 1;
  if (passDown && ['c4', 'c2', '2m', 'pv'].includes(p.cov)) w += 1.2;
  if (passDown && blitz) w += 0.5;
  if (M.togo <= 3 && (p.cov === 'c1' || p.cov === 'c0' || p.fr === '46')) w += 1;
  if (p.cov === 'pv' && !(M.qtr >= 4 && M.clock < 90 && scoreDiff() < 0)) w = 0.1;
  return w;
}
function x57Pick(list, wf) {
  const w = list.map(wf), tot = w.reduce((a, b) => a + b, 0);
  let r = rnd() * tot;
  for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
}
function x57HalfStr(X) { return X.sty.d === 'SWARM' ? Math.min(3, X.sty.str + 1) : X.sty.str; }
const _x57Def = cpuDefPlay;
cpuDefPlay = function () {
  const orig = _x57Def.apply(this, arguments);
  try {
    if (!x57On()) return orig;
    if (M.x9 && M.x9.keyed && offC().isUser) return orig; // keying on a play you repeat
    const side = M.poss === 'home' ? 'away' : 'home', X = M.x57[side]; if (!X) return orig;
    const pb = DEF_PLAYBOOKS[defC().defPB]; if (!pb || !pb.plays.includes(orig)) return orig;
    if (orig.cov === 'pv' && M.qtr >= 4 && M.clock < 90) return orig;
    // the 0.15 floor is on the style/plan multiplier; the engine's own down-and-distance weight (prevent 0.1) stands
    return x57Pick(pb.plays, p => x57BaseDef(p) * Math.max(0.15, x57DefMult(p, X.sty, X.plan.d) * (X.half.d ? x57DefMult(p, X.sty, X.half.d, x57HalfStr(X)) : 1)));
  } catch (e) { console.warn('x57 def', e); return orig; }
};
const _x57Off = cpuOffPlay;
cpuOffPlay = function () {
  const was = M && M.x15Beat; if (M) M.x15Beat = false;
  const orig = _x57Off.apply(this, arguments);
  try {
    if (!x57On()) { if (M && !M.x15Beat) M.x15Beat = was; return orig; }
    if (M.x15Beat) return orig; // they saw the blitz: quick throw
    M.x15Beat = was;
    const X = M.x57[M.poss]; if (!X) return orig;
    const pb = OFF_PLAYBOOKS[offC().offPB]; if (!pb || !pb.plays.includes(orig)) return orig; // sneaks, trick plays
    if (M.qtr >= 4 && M.clock < 150 && scoreDiff() < 0) return orig; // late and trailing: keep the clock plan
    let runP = M.togo >= 7 ? 0.15 : M.togo <= 2 ? 0.6 : 0.45;
    runP += (X57_RUNP[X.sty.o] || 0) + (X57_RUNP[X.plan.o] || 0) + (X57_RUNP[X.half.o] || 0);
    runP = clamp(runP, 0.05, 0.85);
    const want = rnd() < runP ? 'run' : 'pass', opts = pb.plays.filter(p => p.t === want);
    const list = opts.length ? opts : pb.plays;
    return x57Pick(list, p => x57OffMult(p, X.sty, X.plan.o) * (X.half.o ? x57OffMult(p, X.sty, X.half.o, x57HalfStr(X)) : 1));
  } catch (e) { console.warn('x57 off', e); return orig; }
};
// yards by kind of play, and how you call your own plays
const _x57Setup = setupPlay;
setupPlay = function (op, dp) {
  try {
    if (x57On() && !M.rebuild) {
      const pv = M.x57prev;
      if (pv && M.ts[pv.side]) { const b = M.x57yds[pv.side][pv.k]; b[0] += M.ts[pv.side].yds - pv.yds; b[1]++; }
      M.x57prev = op && dp ? { side: M.poss, yds: M.ts[M.poss].yds, k: op.t === 'run' ? 'run' : x57IsDeep(op) ? 'deep' : 'short' } : null;
      const C = M.x57count;
      if (op && dp && C) {
        if (offC().isUser) { if (op.t === 'run') C.r++; else C.p++; }
        if (defC().isUser) { C.dn++; if (x57IsBlitz(dp)) C.b++; }
      }
    }
  } catch (e) { console.warn('x57 track', e); }
  const r = _x57Setup.apply(this, arguments);
  try {
    // one label (the flash fits 26 characters); wait a snap if a FILM READ is showing
    if (x57On() && M.x57msg && !M.x57shown && M.qtr >= 3 && !M.rebuild && !(M.play && M.play.x54Read) && typeof x9Flash === 'function') { M.x57shown = 1; x9Flash("THEY'RE ADJUSTING", M.x57msg.split(' · ')[0], '#ff9a3c', 2.4); }
  } catch (e) { }
  return r;
};
// halftime: they adjust to whatever is working for you
function x57Half() {
  if (!x57On() || M.x57halfDone) return;
  M.x57halfDone = 1;
  const us = M.T.home.isUser && !M.T.away.isUser ? 'home' : M.T.away.isUser && !M.T.home.isUser ? 'away' : null; if (!us) return;
  const cpu = other(us), X = M.x57[cpu]; if (!X) return;
  const best = B => { let k = null, v = -1; for (const n of ['run', 'short', 'deep']) { const b = B[n]; if (b[1] >= 3 && b[0] / b[1] > v) { v = b[0] / b[1]; k = n; } } return k; };
  const kd = best(M.x57yds[us]), ko = best(M.x57yds[cpu]);
  X.half.d = kd ? { run: 'STOP THE RUN', deep: 'TAKE AWAY DEEP', short: 'KEEP IT IN FRONT' }[kd] : null;
  X.half.o = ko ? { run: 'RUN AT THEM', deep: 'ATTACK DEEP', short: 'GET IT OUT QUICK' }[ko] : null;
  const parts = [X.half.d, X.half.o].filter(Boolean).map(f => X57_LBL[f]);
  M.x57msg = parts.length ? parts.join(' · ') : null;
}
function x57HalfNote() {
  try {
    const b = document.querySelector('[data-act="half2"]');
    if (M && M.x57msg && b && !document.querySelector('.x57half')) b.parentElement.insertAdjacentHTML('beforebegin', `<p class="y x57half">THEY'RE ADJUSTING · ${esc(M.x57msg)}</p>`);
  } catch (e) { }
}
const _x57HalfUI = GameUI.showHalftime;
GameUI.showHalftime = function () {
  try { x57Half(); } catch (e) { console.warn('x57 half', e); }
  const r = _x57HalfUI.apply(this, arguments);
  x57HalfNote();
  return r;
};
// the halftime show (extras.js) draws the panel itself afterwards
if (typeof xHalftimePanel === 'function') {
  const _x57HP = xHalftimePanel;
  xHalftimePanel = function () { try { x57Half(); } catch (e) { } const r = _x57HP.apply(this, arguments); x57HalfNote(); return r; };
}

// ---------- film: their style and plan ----------
function x57CtxUser() {
  try {
    const m = typeof X30UI !== 'undefined' && X30UI.mode;
    if (m === 'coach' && X30UI.W && xOn('#x30')) return x30User(X30UI.W);
    if (m === 'career' && window.X31C && X31C.W && xOn('#x30')) return X31C.W.schools[X31C.W.user];
    if (window.LEAGUE) return userTeam();
  } catch (e) { }
  return null;
}
function x57MeFor(team) { const W = x57World(team); return W ? W.schools[W.user] : window.LEAGUE ? userTeam() : null; }
const _x57Seen = x54Seen;
x54Seen = function (team, key, n) {
  try {
    // the user facing this team: its own college world's user school, else the franchise team (not the visible screen,
    // which has already switched to the game when kickoff calls this)
    const me = x57MeFor(team);
    const pl = x54DefPlays(team), sty = x57Style(team), plan = x57Plan(team, me);
    const base = x54Order(pl, key), rank = {}; base.forEach((nm, i) => rank[nm] = (i + 1) / (base.length + 1));
    const order = pl.slice().sort((a, b) => rank[a.n] / x57DefMult(a, sty, plan.d) - rank[b.n] / x57DefMult(b, sty, plan.d)).map(p => p.n);
    return new Set(order.slice(0, Math.max(0, n)));
  } catch (e) { return _x57Seen.apply(this, arguments); }
};
function x57PlanHtml(team, user, studied) {
  const S = x57Style(team), P = x57Plan(team, user);
  let lean = '';
  if (studied && P.d) {
    const top = x54DefPlays(team).slice().sort((a, b) => x57DefMult(b, S, P.d) - x57DefMult(a, S, P.d)).slice(0, 3).map(p => esc(p.n));
    lean = ` They lean on: <b>${top.join(', ')}</b>.`;
  }
  return `<p class="small x57plan">THEIR GAME PLAN: <b>${esc(S.d)}</b> defense · <b>${esc(S.o)}</b> offense · plan against you: <b>${studied ? esc(P.d || '?') + ' / ' + esc(P.o || '?') : '?'}</b>.${lean}${studied ? '' : ' Study film to learn their plan.'}</p>`;
}
const _x57Room = x54RoomModal;
x54RoomModal = function () {
  const r = _x57Room.apply(this, arguments);
  try {
    const X = x54Ctx(); const g = document.querySelector('#modal .pcgrid');
    if (X && g && !document.querySelector('#modal .x57plan')) g.insertAdjacentHTML('beforebegin', x57PlanHtml(X.o.team, x57MeFor(X.o.team), X.n > 0));
  } catch (e) { console.warn('x57 room', e); }
  return r;
};
const _x57FRoom = x14Room;
x14Room = function () {
  const r = _x57FRoom.apply(this, arguments);
  try {
    const o = x14Opp(), g = [...document.querySelectorAll('#modal .pcgrid')].pop();
    if (o && g && !document.querySelector('#modal .x57plan')) g.insertAdjacentHTML('beforebegin', x57PlanHtml(o.team, userTeam(), !!x14Count('film')));
  } catch (e) { console.warn('x57 froom', e); }
  return r;
};
