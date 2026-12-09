// =====================================================================
// extras39: Career Mode phase 2, control and relationships
// - practice drills: one graded drill a week, Bronze / Silver / Gold
// - the trust ladder: coach's call → pick 1 of 3 → full playbook → audibles
// - position battles: challenge the player ahead of you to a 3-rep duel
// - relationship meters (head coach, position coach, roommate, rival, family) with WHY?
// - a health pool: games and hard practice wear you down, rest restores it
// - offensive linemen time their punch at the snap
// - a look editor (skin, hair) and a home region
// =====================================================================
'use strict';
function x39On() { const C = window.X31C; return X30UI.mode === 'career' && C && C.stage === 'college' ? C : null; }
function x39WkKey(W) { return `${W.year}:${W.phase}:${W.week}`; }

// ---------------------------------------------------------------------
// relationships
// ---------------------------------------------------------------------
const X39_REL = [['hc', 'HEAD COACH'], ['pc', 'POSITION COACH'], ['room', 'ROOMMATE'], ['riv', 'POSITION RIVAL'], ['fam', 'FAMILY']];
const X39_RELFX = {
  hc: ['70+: +1 coach trust after every game you play', '30 or less: -1 trust after every game'],
  pc: ['70+: Gold drills give +1 extra skill point', '30 or less: drills are harder to medal in'],
  room: ['70+: +1 energy every week (you sleep well)', '25 or less: -1 energy (you don\'t)'],
  riv: ['70+: he shares film with you: +1 skill point a week', '25 or less: he badmouths you to the coaches'],
  fam: ['70+: GPA stays steadier', '30 or less: homesick, -1 energy'],
};
function x39Rel(C) { return C.rel || (C.rel = { hc: 50, pc: 50, room: 55, riv: 40, fam: 70 }); }
function x39RelAdd(C, k, n, why) {
  if (!n) return; const R = x39Rel(C); R[k] = clamp(Math.round(R[k] + n), 0, 100);
  (C.relLog || (C.relLog = [])).unshift({ k, n, why, wk: C.W.phase === 'regular' ? `WK ${C.W.week}` : String(C.W.phase).toUpperCase() }); C.relLog = C.relLog.slice(0, 40);
}
const X39_RELN = Object.fromEntries(X39_REL);
function x39RelWhy(C) {
  const M8 = (typeof x34Mates === 'function' ? x34Mates(C) : null) || {}, R = x39Rel(C);
  const who = { hc: 'Head coach', pc: M8.coach || 'Position coach', room: M8.room ? M8.room.n : 'Roommate', riv: M8.rival ? M8.rival.n : 'Position rival', fam: 'Mom and Jamie' };
  return `<h2>RELATIONSHIPS</h2>${X39_REL.map(([k, n]) => `<div class="panel"><h3>${n} · ${esc(who[k])} · ${R[k]}/100</h3><div class="x30bar" style="width:100%"><i style="width:${R[k]}%"></i></div>
    <p class="small">${X39_RELFX[k].map(esc).join('<br>')}</p>
    ${(C.relLog || []).filter(x => x.k === k).slice(0, 5).map(x => `<div class="small"><b class="${x.n > 0 ? 'pos' : 'neg'}">${x.n > 0 ? '+' : ''}${x.n}</b> ${esc(x.why)} <small class="muted">${esc(x.wk)}</small></div>`).join('') || '<p class="small muted">No changes yet.</p>'}</div>`).join('')}
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`;
}
// what each event choice does to your relationships (by card id, one entry per choice)
const X39_EVREL = {
  party: [{ room: 5, pc: -2 }, { fam: 2 }, { pc: 3 }], roomclass: [{ room: 10 }, { room: -6 }], roomthanks: [{ room: 3 }],
  trash: [{ riv: -12, hc: -2 }, { hc: 2 }, { riv: 12 }], feud2: [{ riv: -8, hc: -3 }, { hc: 4, riv: 3 }], dawn: [{ pc: 6 }, { pc: -1 }],
  mom: [{ fam: 10 }, { fam: -2 }], momgame: [{ fam: 4 }], family: [{ fam: 12 }, { fam: -6 }], family2: [{ fam: 4 }],
  gaming: [{ room: 5 }, { room: -1 }], captain: [{ hc: 6 }, { hc: 2, riv: 4 }], mentor: [{ pc: 3 }, {}], portaldm: [{ hc: -8 }, { hc: 4 }],
  benched: [{ pc: 5, hc: 2 }, { hc: -10, pc: -4 }], phone: [{ hc: -1 }, { hc: -4 }], special: [{ hc: 4, pc: 2 }, { hc: -3 }],
  chem: [{ pc: 2 }, {}], chem2: [{ pc: 2 }, {}], chem3: [{ pc: 3 }, {}], prof: [{ fam: 3 }, { fam: -2 }], cram: [{ fam: 2, pc: -2 }, {}, { pc: 2, fam: -2 }],
  hospital: [{ fam: 2, hc: 1 }, {}], bag2: [{ hc: 3 }, { hc: -6 }], prank: [{ room: 4, hc: -4 }, { hc: 2 }], fight: [{ hc: 3 }, { room: 3, hc: -3 }],
  tweak: [{ hc: 2 }, { hc: -1 }], hshonor: [{ fam: 8 }, { fam: 2 }], senior: [{ fam: 5, hc: 2 }, {}], scout: [{ hc: -2 }, { hc: 2 }],
};
const _x39Resolve = x37Resolve;
x37Resolve = function (deck, X, S, i) {
  const id = S && S.ev && S.ev.id;
  const r = _x39Resolve.apply(this, arguments);
  try {
    const C = x39On(); if (C && S === C && r && X39_EVREL[id] && X39_EVREL[id][i]) {
      const fx = X39_EVREL[id][i], out = [];
      for (const k in fx) { x39RelAdd(C, k, fx[k], `${r.pick.toLowerCase()} (${(S.evLog[0] || {}).who || 'event'})`); out.push(`${X39_RELN[k].toLowerCase()} ${fx[k] > 0 ? '+' : ''}${fx[k]}`); }
      r.res = r.res.concat(out);
    }
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// health pool
// ---------------------------------------------------------------------
function x39Hp(C) { if (C.hp == null || C.hpY !== C.W.year) { C.hpY = C.W.year; C.hp = clamp(100 - Math.round((C.wear || 0) / 3), 60, 100); } return C.hp; }
function x39HpTxt(hp) { return hp >= 75 ? '<b class="pos">FRESH</b>' : hp >= 50 ? '<b class="y">WORN</b>' : '<b class="neg">BEAT UP</b>'; }

// ---------------------------------------------------------------------
// the trust ladder
// ---------------------------------------------------------------------
const X39_LAD_QB = [[0, 'COACH\'S CALL', 'The coach calls every play. You still throw it.'], [45, 'PICK 1 OF 3', 'The coach gives you a shortlist of 3 plays.'], [65, 'FULL PLAYBOOK', 'Call any play in the book.'], [85, 'AUDIBLES', 'Change the play at the line.']];
const X39_LAD = [[0, 'COACH\'S CALL', 'The coach calls every play for your unit.'], [75, 'PICK 1 OF 3', 'Earn a say: choose from 3 plays when your unit is on the field.']];
function x39Ladder(C, me) { return me.pos === 'QB' ? X39_LAD_QB : X39_LAD; }
function x39Tier(C, me) { const L = x39Ladder(C, me); let t = 0; L.forEach((x, i) => { if (C.trust >= x[0]) t = i; }); return t; }
function x39LadderHtml(C, me) {
  if (!x34Unit(me.pos)) return '';
  const L = x39Ladder(C, me), t = x39Tier(C, me);
  return `<p class="small">PLAY CALLING: <b class="y">${L[t][1]}</b>${L[t + 1] ? ` <small class="muted">· ${L[t + 1][1]} at ${L[t + 1][0]} trust</small>` : ''}</p>`;
}
const _x39Start = startMatch;
startMatch = function (opts) {
  try {
    const C = x39On();
    if (opts && opts.x30 && C && C.lock !== false) {
      const me = x31Me(), unit = me && x34Unit(me.pos);
      if (unit && !me.inj) {
        const t = x39Tier(C, me);
        opts.x39tier = t; opts.x39qb = me.pos === 'QB';
        if (me.pos === 'QB' && t === 0) opts.x39qbAuto = true;
        if (me.pos === 'OL') opts.x39ol = me.id;
      }
    }
  } catch (e) { }
  const r = _x39Start.apply(this, arguments);
  try { if (M && M.opts && M.opts.x39qbAuto) M.opts.lockAuto = true; } catch (e) { }
  return r;
};
function x39Mine() { const ours = M.poss === userSide(); return (M.opts.lockUnit === 'off') === ours; }
// non-QBs with enough trust (and QBs between the ladder steps) get a shortlist
const _x39ToPlay = toPlaycall;
toPlaycall = function () {
  let flip = false;
  try {
    if (M && M.opts && M.opts.lockPid && !M.opts.lockBench && !M.opts.x39qb && M.opts.x39tier >= 1 && M.opts.lockAuto && x39Mine() && !M.twoPt) { M.opts.lockAuto = false; flip = true; M.x39short = true; }
    else if (M && M.opts && M.opts.x39qb && M.opts.x39tier === 1) M.x39short = true;
    else if (M) M.x39short = false;
  } catch (e) { }
  try { return _x39ToPlay.apply(this, arguments); } finally { if (flip) M.opts.lockAuto = true; }
};
if (typeof GameUI !== 'undefined') {
  const _x39Pc = GameUI.showPlaycall;
  GameUI.showPlaycall = function () {
    const r = _x39Pc.apply(this, arguments);
    try {
      if (!M || !M.x39short || !M.opts || !M.opts.lockPid) return r;
      const cards = [...document.querySelectorAll('#pc .pcard')]; if (cards.length <= 3) return r;
      const key = `${M.poss}|${M.down}|${Math.round(M.los)}|${M.qtr}|${Math.round(M.clock)}`;
      if (!M.x39keep || M.x39keep.k !== key) {
        // the coach's own pick is always on the shortlist
        const rec = cards.findIndex(c => c.classList.contains('xpick'));
        const rest = shuffle(cards.map((_, i) => i).filter(i => i !== rec));
        M.x39keep = { k: key, i: (rec >= 0 ? [rec] : []).concat(rest).slice(0, 3) };
      }
      cards.forEach((c, i) => { c.style.display = M.x39keep.i.includes(i) ? '' : 'none'; });
      // no filters or trick plays off the shortlist
      document.querySelectorAll('#pc .xpcf, #pc .xtrick').forEach(el => { el.style.display = 'none'; });
      const head = document.querySelector('#pc .pc-head');
      if (head && !head.querySelector('.x39sl')) head.insertAdjacentHTML('beforeend', `<div class="x39sl">COACH'S SHORTLIST · PICK 1 OF 3</div>`);
    } catch (e) { console.warn(e); }
    return r;
  };
  // audibles and hot routes only at the top of the ladder
  const _x39Ps = GameUI.presnap;
  GameUI.presnap = function () {
    try { if (M && M.opts && M.opts.lockPid && M.opts.x39qb && M.opts.x39tier < 3 && M.poss === userSide()) { this.hidePresnap && this.hidePresnap(); return; } } catch (e) { }
    return _x39Ps.apply(this, arguments);
  };
}

// ---------------------------------------------------------------------
// offensive line: time the punch at the snap
// ---------------------------------------------------------------------
function x39OlEnt() { if (!M || !M.opts || !M.opts.x39ol || !M.ents) return null; return M.ents.find(e => e.p && e.p.id === M.opts.x39ol && e.team && e.team.isUser && e.side === 'off') || null; }
const _x39Snap = snapBall;
snapBall = function () {
  const r = _x39Snap.apply(this, arguments);
  try {
    if (M && M.phase === 'live' && M.opts && M.opts.x39ol && M.poss === userSide() && M.play && !M.play.kick && !M.twoPt && !M.opts.lockBench) {
      const e = x39OlEnt(); if (e) { M.x39snap = performance.now(); M.x39done = false; x39Cue('PUNCH!', ''); const C = window.X31C; if (C) { C._punch = C._punch || { hit: 0, tot: 0 }; C._punch.tot++; } }
    }
  } catch (e) { }
  return r;
};
function x39Cue(txt, cls) {
  let el = document.getElementById('x39cue');
  if (!el) { el = document.createElement('div'); el.id = 'x39cue'; (document.getElementById('game') || document.body).appendChild(el); }
  el.textContent = txt; el.className = cls || ''; void el.offsetWidth; el.classList.add('on');
}
function x39Punch() {
  if (!M || !M.x39snap || M.x39done || M.phase !== 'live') return;
  M.x39done = true;
  const dt = performance.now() - M.x39snap, e = x39OlEnt();
  if (dt <= 420 && e) { e.x39punch = true; x39Cue('GREAT PUNCH!', 'good'); const C = window.X31C; if (C && C._punch) C._punch.hit++; try { SFX.tone(880, 0.06, 'square', 0.05); } catch (er) { } }
  else x39Cue('LATE', 'late');
}
window.addEventListener('keydown', (ev) => { if ([' ', 'Enter', 'x', 'X', 'f', 'F'].includes(ev.key)) x39Punch(); }, true);
window.addEventListener('pointerdown', (ev) => { if (ev.target && ev.target.closest && ev.target.closest('#game canvas, #game')) x39Punch(); }, true);
const _x39Setup = setupPlay;
setupPlay = function () { try { if (M && M.ents) for (const e of M.ents) e.x39punch = false; if (M) M.x39snap = 0; } catch (e) { } return _x39Setup.apply(this, arguments); };
const _x39A = A;
A = function (e, k) { const v = _x39A(e, k); return e && e.x39punch && k === 'blk' ? v + 8 : v; };
const _x39Blk = x7Blk;
x7Blk = function (b) { return _x39Blk(b) + (b && b.x39punch ? 0.9 : 0); };

// ---------------------------------------------------------------------
// practice drills and position battles (a 3-rep meter)
// ---------------------------------------------------------------------
const X39_DRILL = { QB: 'THROW ON TARGET', RB: 'BALL SECURITY GAUNTLET', WR: 'ROUTE AND CATCH', TE: 'BLOCK AND RELEASE', OL: 'PASS-SET PUNCH', DL: 'GET-OFF SPRINT', LB: 'READ AND FILL', CB: 'MIRROR DRILL', S: 'RANGE BALL', K: 'FIELD GOAL ACCURACY', P: 'HANG TIME' };
const X39_DATTR = { QB: 'tha', RB: 'agi', WR: 'cth', TE: 'cth', OL: 'blk', DL: 'prs', LB: 'tck', CB: 'cov', S: 'cov', K: 'kac', P: 'kpw' };
function x39Reps(title, sub, n, speed, done, vs) {
  const res = [];
  const rep = () => {
    const i = res.length;
    modal(`<h2>${esc(title)}</h2><p class="small">${esc(sub)} · REP ${i + 1} OF ${n}</p>
      ${vs ? `<p class="small">YOU ${vs.me.join(' ')} · ${esc(vs.name)} ${vs.them.slice(0, i).map(x => x ? '■' : '□').join(' ')}</p>` : `<p class="small">${res.map(x => x >= 0.8 ? '★' : x >= 0.55 ? '■' : '□').join(' ')}</p>`}
      <div class="x31meter"><i id="x39mk"></i><b></b></div>
      <div class="center"><button class="btn big" data-act="x39Stop">STOP!</button></div>`);
    let x = 0, v = speed * (1 + i * 0.18), on = true;
    const step = () => { if (!on) return; x += v; if (x >= 100 || x <= 0) v = -v; const el = $('#x39mk'); if (!el) { on = false; return; } el.style.left = x + '%'; requestAnimationFrame(step); };
    requestAnimationFrame(step);
    window._x39Stop = () => { on = false; res.push(clamp(1 - Math.abs(x - 50) / 50, 0, 1)); if (vs) vs.me.push(res[i] >= vs.thr[i] ? '■' : '□'); if (res.length >= n) { closeModal(); done(res); } else rep(); };
  };
  rep();
}
function x39Medal(avg, C) { const hard = x39Rel(C).pc <= 30 ? 0.06 : 0; return avg >= 0.82 + hard ? 'GOLD' : avg >= 0.58 + hard ? 'SILVER' : 'BRONZE'; }
function x39DrillDone(C, medal, sim) {
  const me = x31Me(), k = X39_DATTR[me.pos], out = [];
  C.drillKey = x39WkKey(C.W);
  (C.medals || (C.medals = { GOLD: 0, SILVER: 0, BRONZE: 0 }))[medal]++;
  if (medal === 'GOLD') { const sp = 2 + (x39Rel(C).pc >= 70 ? 1 : 0); C.sp += sp; out.push(`+${sp} skill points`); if (me.a[k] < 99) { me.a[k]++; me.ovr = calcOvr(me.pos, me.a); out.push(`${ATTR_NAMES[k]} +1`); } C.trust = clamp(C.trust + 3, 0, 100); out.push('+3 trust'); x39RelAdd(C, 'pc', 3, 'gold medal in practice'); }
  else if (medal === 'SILVER') { C.sp += 1; C.trust = clamp(C.trust + 1, 0, 100); out.push('+1 skill point', '+1 trust'); x39RelAdd(C, 'pc', 1, 'silver medal in practice'); }
  else if (sim) x39RelAdd(C, 'pc', -1, 'went through the motions in practice');
  x31Save(); x31Render();
  toast(`${medal} MEDAL${out.length ? ': ' + out.join(' · ') : ''}`, medal === 'BRONZE');
}
function x39Battle(C) {
  const me = x31Me(), t = x31Team();
  const ahead = t.roster.filter(q => q.pos === me.pos && q !== me && !q.inj).sort((a, b) => b.ovr - a.ovr);
  const n = STARTERS[me.pos] || 1, target = ahead[n - 1];
  if (!target) return null;
  const myEff = me.ovr + (C.trust - 50) / 8 + x39BatBoost(C);
  return myEff >= target.ovr - 6 ? { p: target, gap: Math.round(target.ovr - myEff) } : null;
}
function x39BatBoost(C) { return C.batB && C.batB.y === C.W.year ? C.batB.v : 0; }
const _x39Starter = x31Starter;
x31Starter = function (C) {
  const b = C && C.batB && C.W && C.batB.y === C.W.year ? C.batB.v : 0, me = b ? x31Me() : null;
  if (!me) return _x39Starter.apply(this, arguments);
  me.ovr += b; try { return _x39Starter.apply(this, arguments); } finally { me.ovr -= b; }
};

// ---------------------------------------------------------------------
// the week
// ---------------------------------------------------------------------
const _x39Energy = x31Energy;
x31Energy = function (C) {
  let e = _x39Energy.apply(this, arguments);
  try { if (C.stage === 'college') { const R = x39Rel(C); if (R.room >= 70) e++; if (R.room <= 25) e--; if (R.fam <= 30) e--; } } catch (er) { }
  return e;
};
const _x39Apply = x31ApplyPlan;
x31ApplyPlan = function (C, me) {
  const P = Object.assign({}, C.plan);
  const out = _x39Apply.apply(this, arguments);
  try {
    if (C.stage !== 'college') return out;
    x39Hp(C);
    C.hp = clamp(C.hp - P.train * 1.5 + (P.rest || 0) * 5 + 3, 0, 100);
    if (P.film >= 2) x39RelAdd(C, 'pc', 1, 'extra film study');
    if (P.acad >= 2) x39RelAdd(C, 'fam', 1, 'good grades');
    if (P.rest >= 2) x39RelAdd(C, 'room', 1, 'hung out on rest days');
    const R = x39Rel(C);
    if (R.fam >= 70) C.gpa = clamp(C.gpa + 0.03, 0, 4);
    if (R.riv >= 70) { C.sp += 1; out.push('+1 SP: your rival shared his film'); }
    if (R.riv <= 25 && rnd() < 0.2) { C.trust = clamp(C.trust - 2, 0, 100); out.push('Your rival badmouthed you to the coaches (-2 trust)'); }
    if (C.homeReg && x31Team() && x31Team().reg === C.homeReg) { C.fans = Math.round(C.fans * 1.02); x39RelAdd(C, 'fam', 1, 'they drove to the game'); }
  } catch (e) { console.warn(e); }
  return out;
};
const _x39Grade = x31GameGrade;
x31GameGrade = function (p, l, won) {
  let g = _x39Grade.apply(this, arguments);
  try {
    const C = window.X31C;
    if (p && p.x31me && C && p.pos === 'OL' && C._punch && C._punch.tot >= 5 && C._punch.hit / C._punch.tot >= 0.7) { const L = 'FDCBA'; g = L[Math.min(4, L.indexOf(g) + 1)] || g; }
  } catch (e) { }
  return g;
};
const _x39Play = x31PlayWeek;
x31PlayWeek = function (mode) { try { const C = x39On(); if (C) C._punch = { hit: 0, tot: 0 }; } catch (e) { } return _x39Play.apply(this, arguments); };
const _x39After = x31AfterWeek;
x31AfterWeek = function () {
  const C = X31C;
  try {
    const R = C.lastRecap;
    if (R && C.stage === 'college') {
      const me = x31Me(), played = R.line !== 'DID NOT PLAY', rel = x39Rel(C);
      if (played) {
        const d = { A: [3, 2], B: [1, 1], C: [0, 0], D: [-1, -1], F: [-3, -2] }[R.grade] || [0, 0];
        x39RelAdd(C, 'hc', d[0], `${R.grade} game vs ${R.opp}`); x39RelAdd(C, 'pc', d[1], `${R.grade} game vs ${R.opp}`);
        if (rel.hc >= 70) { C.trust = clamp(C.trust + 1, 0, 100); R.notes.push('Head coach believes in you: +1 trust'); }
        if (rel.hc <= 30) { C.trust = clamp(C.trust - 1, 0, 100); R.notes.push('Head coach is losing patience: -1 trust'); }
        if (R.starter && rnd() < 0.35) x39RelAdd(C, 'riv', -1, 'you started over him');
        // health
        x39Hp(C); const wear = R.starter ? rint(5, 9) : 2;
        C.hp = clamp(C.hp - wear, 0, 100); C.wear = (C.wear || 0) + (R.starter ? 1 : 0.3);
        if (C.hp < 45 && !me.inj && rnd() < (45 - C.hp) / 100 * 0.6) { const wk = rint(1, 3); me.inj = { type: pick(['Hamstring', 'Shoulder', 'Knee sprain']), wk }; R.notes.push(`WORN DOWN AND INJURED: out ${wk} week${wk > 1 ? 's' : ''}`); }
        if (C._punch && C._punch.tot) R.notes.push(`PASS-SET PUNCHES: ${C._punch.hit}/${C._punch.tot} on time${C._punch.tot >= 5 && C._punch.hit / C._punch.tot >= 0.7 ? ' (grade +1)' : ''}`);
      } else x39RelAdd(C, 'riv', 1, 'he started, you watched');
      if (C.W.phase === 'regular' && rnd() < 0.5) x39RelAdd(C, 'fam', -1, 'you haven\'t called home');
    }
  } catch (e) { console.warn(e); }
  return _x39After.apply(this, arguments);
};
const _x39Week = x31WeekHtml;
x31WeekHtml = function (C) {
  let h = _x39Week.apply(this, arguments);
  if (C.review || C.stage !== 'college') return h;
  try {
    const me = x31Me(), key = x39WkKey(C.W), g = x30UserGame(C.W), R = x39Rel(C), hp = x39Hp(C);
    const drilled = C.drillKey === key, med = C.medals || { GOLD: 0, SILVER: 0, BRONZE: 0 };
    const bat = !me.inj && g && !x31Starter(C) ? x39Battle(C) : null, batOk = bat && (C.batWk == null || (C.wk || 0) - C.batWk >= 3 || C.batWkY !== C.W.year);
    const called = C.callKey === key;
    const practice = `<div class="panel"><h3>PRACTICE FIELD</h3>
      <div class="goal"><span><b>${X39_DRILL[me.pos]}</b><br><small class="muted">One drill a week. GOLD: +2 SP, +1 ${esc(ATTR_NAMES[X39_DATTR[me.pos]] || '')}, +3 trust. SILVER: +1 SP, +1 trust.</small></span>
        <span>${drilled ? '<b class="pos">DONE ✓</b>' : g ? `<button class="btn xs" data-act="x39Drill">RUN DRILL</button> <button class="btn xs" data-act="x39DrillSim">SIM (BRONZE)</button>` : ''}</span></div>
      <p class="small">MEDALS: <b class="y">${med.GOLD}</b> GOLD · ${med.SILVER} SILVER · ${med.BRONZE} BRONZE</p>
      ${bat ? `<div class="goal"><span><b>POSITION BATTLE</b><br><small class="muted">Challenge ${esc(bat.p.fn)} ${esc(bat.p.ln)} (OVR ${bat.p.ovr}) to a 3-rep duel. Win 2 and you jump him for the rest of the season.</small></span><span>${batOk ? '<button class="btn xs" data-act="x39Battle">CHALLENGE</button>' : '<small class="muted">AGAIN IN A FEW WEEKS</small>'}</span></div>` : ''}
      ${x39BatBoost(C) ? `<p class="small pos">You won a position battle this season (+${x39BatBoost(C)} on the depth chart).</p>` : ''}</div>`;
    const relHtml = `<div class="panel"><h3>RELATIONSHIPS <button class="btn xs" data-act="x39Why">WHY?</button></h3>
      ${X39_REL.map(([k, n]) => `<div class="x39rel"><span>${n}</span><div class="x30bar"><i style="width:${R[k]}%;background:${R[k] >= 70 ? '#58d854' : R[k] <= 30 ? '#ff5a6a' : '#ffd000'}"></i></div><b>${R[k]}</b></div>`).join('')}
      <div class="center"><button class="btn xs" data-act="x39Call" ${called ? 'disabled' : ''}>${called ? 'CALLED HOME ✓' : 'CALL HOME (ONCE A WEEK)'}</button></div>
      <p class="small">HEALTH ${x39HpTxt(hp)} ${Math.round(hp)}/100</p><div class="x30bar" style="width:100%"><i style="width:${hp}%;background:${hp >= 75 ? '#58d854' : hp >= 50 ? '#ffd000' : '#ff5a6a'}"></i></div>
      <p class="small muted">Games and TRAINING wear you down; REST and the week off bring you back. Below 45, injuries get much more likely.</p></div>`;
    h = h.replace('<div><div class="panel"><h3>DEPTH CHART</h3>', `<div>${practice}${relHtml}<div class="panel"><h3>DEPTH CHART</h3>`);
    h = h.replace('Trust plus OVR wins the job.</p>', `Trust plus OVR wins the job.</p>${x39LadderHtml(C, me)}`);
  } catch (e) { console.warn(e); }
  return h;
};

// ---------------------------------------------------------------------
// look editor and home region (MY PLAYER)
// ---------------------------------------------------------------------
const _x39Ath = x35Ath;
x35Ath = function (C) {
  const r = _x39Ath.apply(this, arguments);
  try { const p = (C && C.p) || (C === window.X31C ? x31Me() : null); if (p && p.hairI != null) r.hair = X35_HAIR[p.hairI]; } catch (e) { }
  return r;
};
const _x39Card = x31CardHtml;
x31CardHtml = function (C, p) {
  const h = _x39Card.apply(this, arguments);
  if (X30UI.tab !== 'player' || !p || !p.x31me) return h;
  try {
    const A = x35Ath(C), sw = (arr, act, cur) => arr.map((c, i) => `<button class="x39sw ${c === cur ? 'on' : ''}" data-act="${act}" data-i="${i}" style="background:${c}" aria-label="color ${i + 1}"></button>`).join('');
    const t = C.stage === 'college' ? x31Team() : null;
    return h + `<div class="panel"><h3>LOOK</h3><div class="x39look"><div class="x37evart">${x31Art('locker', C)}</div><div>
      <p class="small">SKIN</p><div>${sw(SKINS, 'x39Skin', A.skin)}</div><p class="small">HAIR</p><div>${sw(X35_HAIR, 'x39Hair', A.hair)}</div></div></div></div>
      <div class="panel"><h3>HOME REGION</h3>${C.homeReg ? `<p><b class="y">${X30_REG[C.homeReg]}</b></p>${t ? (t.reg === C.homeReg ? '<p class="small pos">HOMETOWN HERO: you play close to home. +2% fans a week and your family comes to games.</p>' : `<p class="small muted">${esc(t.city)} is in the ${X30_REG[t.reg]}. Play for a school in your home region to become a HOMETOWN HERO.</p>`) : ''}`
      : `<p class="small">Where did you grow up? You can only pick once. Playing for a school in your home region makes you a HOMETOWN HERO (+fans, family at games).</p><select id="x39reg">${Object.entries(X30_REG).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select> <button class="btn xs" data-act="x39Reg">SET HOME</button>`}</div>`;
  } catch (e) { console.warn(e); return h; }
};
const _x39CM = x31CreateModal;
x31CreateModal = function () {
  _x39CM.apply(this, arguments);
  try { const t = $('#x31town'); if (t) t.closest('label').insertAdjacentHTML('afterend', `<label>HOME REGION<select id="x39reg0">${Object.entries(X30_REG).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>`); } catch (e) { }
};
const _x39Create = x31Create;
x31Create = function () { const el = $('#x39reg0'), v = el ? el.value : null; const r = _x39Create.apply(this, arguments); try { if (v && window.X31C) X31C.homeReg = v; } catch (e) { } return r; };

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x39"]'); if (!b) return;
  const C = window.X31C; if (!C || X30UI.mode !== 'career') return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.init(); SFX.click(); } catch (e) { }
  const me = x31Me(), a = b.dataset.act;
  if (a === 'x39Stop') return window._x39Stop && window._x39Stop();
  if (a === 'x39Why') return modal(x39RelWhy(C), true);
  if (a === 'x39Skin') { me.skin = SKINS[+b.dataset.i]; x31Save(); return x31Render(); }
  if (a === 'x39Hair') { me.hairI = +b.dataset.i; x31Save(); return x31Render(); }
  if (a === 'x39Reg') { const v = $('#x39reg').value; if (!C.homeReg && X30_REG[v]) { C.homeReg = v; x31Save(); x31Render(); toast(`Home region: ${X30_REG[v]}`); } return; }
  if (a === 'x39Call') { const k = x39WkKey(C.W); if (C.callKey === k) return; C.callKey = k; x39RelAdd(C, 'fam', 4, 'called home'); x31Save(); x31Render(); return toast('Mom says she\'s proud of you. Jamie says hi. (+4 family)'); }
  if (C.stage !== 'college') return;
  if (a === 'x39DrillSim') { if (C.drillKey === x39WkKey(C.W)) return; return x39DrillDone(C, 'BRONZE', true); }
  if (a === 'x39Drill') {
    if (C.drillKey === x39WkKey(C.W)) return;
    return x39Reps(`PRACTICE · ${X39_DRILL[me.pos]}`, 'Stop the marker in the middle. 3 reps, each faster.', 3, 1.5, (res) => { const avg = res.reduce((s, x) => s + x, 0) / res.length; x39DrillDone(C, x39Medal(avg, C), false); });
  }
  if (a === 'x39Battle') {
    const B = x39Battle(C); if (!B) return toast('No position battle available.', true);
    C.batWk = C.wk || 0; C.batWkY = C.W.year;
    const p = B.p, thr = [0, 1, 2].map(() => clamp(0.55 + (p.ovr - me.ovr) * 0.02 + (rnd() - 0.5) * 0.3, 0.3, 0.92));
    const vs = { name: `${p.fn} ${p.ln}`.toUpperCase(), me: [], them: thr.map(() => true), thr };
    return x39Reps(`POSITION BATTLE vs ${vs.name}`, 'Beat his mark on each rep. Win 2 of 3.', 3, 1.7, (res) => {
      const wins = res.filter((x, i) => x >= thr[i]).length;
      if (wins >= 2) { C.batB = { y: C.W.year, v: Math.min(8, x39BatBoost(C) + 4) }; C.trust = clamp(C.trust + 6, 0, 100); x39RelAdd(C, 'riv', -4, 'you beat him in a position battle'); x39RelAdd(C, 'pc', 3, 'won a position battle'); toast(`YOU WON THE BATTLE ${wins}-${3 - wins}! You move up the depth chart.`); }
      else { C.trust = clamp(C.trust - 2, 0, 100); x39RelAdd(C, 'riv', 3, 'he beat you fair and square'); toast(`${p.fn} ${p.ln} keeps the job (${wins}-${3 - wins}). -2 trust.`, true); }
      x31Save(); x31Render();
    }, vs);
  }
}, true);

(function () {
  const st = document.createElement('style');
  st.textContent = `.x39rel{display:grid;grid-template-columns:110px 1fr 28px;gap:6px;align-items:center;font-size:8px;margin:3px 0}.x39rel .x30bar{width:100%}
  .x39sl{color:#ffd000;font-size:9px;margin-top:4px}.x39look{display:flex;gap:10px;align-items:flex-start}.x39sw{width:22px;height:22px;border:2px solid #222;margin:2px;cursor:pointer}.x39sw.on{border-color:#ffd000;outline:2px solid #fff}
  #x39cue{position:absolute;left:50%;top:28%;transform:translate(-50%,-50%);font-size:22px;color:#fff;text-shadow:3px 3px 0 #000;pointer-events:none;opacity:0;z-index:30}
  #x39cue.on{animation:x39c .7s steps(4) forwards}#x39cue.good{color:#58d854}#x39cue.late{color:#ff5a6a}@keyframes x39c{0%{opacity:1;transform:translate(-50%,-50%) scale(1.2)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-70%)}}`;
  document.head.appendChild(st);
})();
