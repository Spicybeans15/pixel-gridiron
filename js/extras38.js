// =====================================================================
// extras38: College Mode history and stakes (phase 1)
// - program decisions (the shared event deck) and a press room after big games
// - THE COLLEGE GAZETTE: a headline every week
// - a record book (program and national season records) with a RECORD! splash
// - awards night: All-Americans, Coach of the Year and Golden Helmet finalists
// - a trophy shelf and a program Hall of Fame on the HISTORY tab
// - firm and stretch AD goals, AD temperament, a grace period for new hires,
//   and a WHY? breakdown of your job security
// =====================================================================
'use strict';
function x38On(W) { return X30UI.mode === 'coach' && W && W.coach && W === X30UI.W; }

// ---------------------------------------------------------------------
// program decisions
// ---------------------------------------------------------------------
const YE = {
  sec: (X, n) => { X.C.sec = clamp(X.C.sec + n, 0, 100); return `${x37Pct(n)} job security`; },
  cash: (X, m) => { if (m < 0 && X.W.prog.wallet < -m) return 'not enough booster money'; X.W.prog.wallet = round2(Math.max(0, X.W.prog.wallet + m)); return `${m >= 0 ? '+' : '-'}${money(Math.abs(m))} booster wallet`; },
  rp: (X, n) => { X.W.rp = Math.max(0, (X.W.rp || 0) + n); return `${x37Pct(n)} recruiting points this week`; },
  mor: (X, n) => { for (const p of X.u.roster) p.mor = clamp((p.mor == null ? 60 : p.mor) + n, 0, 100); return `team morale ${x37Pct(n)}`; },
  rec: (X, n) => { let k = 0; for (const r of X.W.recs || []) if (r.rec.commit == null && (r.rec.off || r.rec.tgt)) { r.rec.int += n; k++; } return k ? `${x37Pct(n)} interest from ${k} recruits` : ''; },
  xp: (X, n) => { X.C.xp += n; X.C.lvl = 1 + Math.floor(X.C.xp / 1500); return `+${n} coach XP`; },
  sus: (X, p, wk) => { if (!p || p.inj) return ''; p.inj = { type: 'Suspended', wk: wk || 1 }; return `${p.pos} ${p.fn} ${p.ln} suspended ${wk || 1} game${(wk || 1) > 1 ? 's' : ''}`; },
  flag: (X, f) => { (X.W.fl || (X.W.fl = {}))[f] = (X.W.wk || 0) + 1; return ''; },
  due: (X, id, w) => { (X.W.due || (X.W.due = [])).push({ id, at: (X.W.wk || 0) + w }); return ''; },
  news: (X, s) => { X.W.news.unshift(s); return ''; },
};
function x38Star(X) { const s = X.u.roster.filter(p => !p.inj).sort((a, b) => b.ovr - a.ovr); return s[Math.floor(rnd() * Math.min(6, s.length))]; }
function x38Pn(p) { return p ? `${p.pos} ${p.fn} ${p.ln}` : 'one of your starters'; }
const X38_DECK = [
  { id: 'nephew', who: 'A BIG BOOSTER', txt: X => `Your biggest booster wants his nephew on the roster as a walk-on. The kid is slow. The booster is not subtle about the check he'll write.`,
    ch: [['GIVE HIM A SPOT', X => [YE.cash(X, 1.5), YE.mor(X, -4)]], ['POLITELY REFUSE', X => [YE.sec(X, -3), YE.mor(X, 2)]]] },
  { id: 'curfew', who: 'CURFEW', txt: X => { X.W._p = x38Star(X); return `${x38Pn(X.W._p)} was out past curfew the night before a road trip. The whole team knows.`; },
    ch: [['SUSPEND HIM ONE GAME', X => [YE.sus(X, X.W._p, 1), YE.sec(X, 2), YE.mor(X, 2)]], ['HANDLE IT INTERNALLY', X => rnd() < 0.35 ? [YE.flag(X, 'cover'), YE.due(X, 'curfew2', 2)] : ['it stays quiet']]] },
  { id: 'curfew2', follow: true, who: 'THE STUDENT PAPER', txt: X => `The student paper ran the curfew story, and they're asking why nobody was punished.`,
    ch: [['OWN IT', X => [YE.sec(X, -4)]], ['NO COMMENT', X => [YE.sec(X, -8), YE.rec(X, -3)]]] },
  { id: 'trash', who: 'RIVAL COACH', txt: X => `${x30Rival(X.W, X.W.user).city}'s head coach told a radio show your program is "a nice little team."`,
    ch: [['FIRE BACK', X => [YE.mor(X, 6), YE.sec(X, -1), YE.flag(X, 'beef')]], ['TAKE THE HIGH ROAD', X => [YE.sec(X, 1)]], ['PIN IT ON THE LOCKER ROOM WALL', X => [YE.mor(X, 4)]]] },
  { id: 'tv', who: 'TV NETWORK', txt: X => `A TV network wants to move your next game to a late kickoff. More money, worse sleep for the players.`,
    ch: [['TAKE THE MONEY', X => [YE.cash(X, 0.9), YE.mor(X, -2)]], ['KEEP THE KICKOFF', X => [YE.mor(X, 1)]]] },
  { id: 'poach', who: 'YOUR STAFF', when: X => X.W.prog.oc || X.W.prog.dc, txt: X => { const k = X.W.prog.oc ? 'oc' : 'dc'; X.W._k = k; return `Another school is trying to hire your ${k === 'oc' ? 'offensive' : 'defensive'} coordinator ${X.W.prog[k].n} midseason.`; },
    ch: [['MATCH THEIR OFFER ($0.8M)', X => X.W.prog.wallet >= 0.8 ? [YE.cash(X, -0.8), 'he stays'] : ['not enough booster money: he leaves', (X.W.prog[X.W._k] = null, '')]], ['LET HIM GO', X => { const c = X.W.prog[X.W._k]; X.W.prog[X.W._k] = null; return [`${c ? c.n : 'He'} is gone`, YE.mor(X, -3)]; }]] },
  { id: 'tutor', who: 'ACADEMIC SERVICES', txt: X => `A tutor has been writing papers for three of your players. Nobody outside the building knows yet.`,
    ch: [['SELF-REPORT IT', X => [YE.sec(X, -4), YE.xp(X, 100)]], ['QUIETLY FIRE THE TUTOR', X => rnd() < 0.4 ? [YE.due(X, 'tutor2', 3)] : ['it goes away']]] },
  { id: 'tutor2', follow: true, who: 'THE COMMISSIONER', txt: X => `The conference found out about the tutor. They want to know why it wasn't reported.`,
    ch: [['ACCEPT THE PENALTY', X => [YE.sec(X, -12), YE.rec(X, -4)]]] },
  { id: 'naming', who: 'ATHLETIC DIRECTOR', txt: X => `A mattress company wants to put its name on your stadium. Fans hate the idea.`,
    ch: [['SIGN IT ($3M)', X => [YE.cash(X, 3), YE.sec(X, -2)]], ['KEEP THE OLD NAME', X => [YE.sec(X, 1)]]] },
  { id: 'dadjob', who: 'RECRUITING', when: X => (X.W.recs || []).some(r => r.rec.commit == null && r.rec.off), txt: X => `The father of one of your top targets is "looking for work." He mentions the equipment manager job.`,
    ch: [['HIRE HIM ($0.3M)', X => X.W.prog.wallet >= 0.3 ? [YE.cash(X, -0.3), YE.rec(X, 4)] : ['not enough booster money']], ['THAT\'S NOT HOW WE DO IT', X => [YE.sec(X, 1), YE.rec(X, -1)]]] },
  { id: 'unhappy', who: 'YOUR OFFICE', txt: X => { const b = X.u.roster.filter(p => (p.mor || 60) < 45 && !p.x31me).sort((a, b) => b.ovr - a.ovr)[0] || x38Star(X); X.W._p = b; return `${x38Pn(b)} knocks on your door. He's unhappy with his role and his parents are calling.`; },
    ch: [['PROMISE HIM MORE SNAPS', X => { if (X.W._p) X.W._p.mor = clamp((X.W._p.mor || 50) + 25, 0, 100); return ['he leaves smiling']; }], ['TELL HIM TO EARN IT', X => { if (X.W._p) X.W._p.mor = clamp((X.W._p.mor || 50) - 10, 0, 100); return [YE.mor(X, 2)]; }]] },
  { id: 'pads', who: 'PRACTICE', txt: X => `It's a short week. Do you practice in full pads or take it easy?`,
    ch: [['FULL PADS', X => { let k = 0; if (rnd() < 0.35) { const p = x38Star(X); if (p && !p.inj) { p.inj = { type: 'Practice injury', wk: rint(1, 2) }; k = p; } } return [YE.mor(X, -1), YE.xp(X, 40), k ? `${x38Pn(k)} got hurt in practice` : 'the team looks sharp']; }], ['SHELLS AND WALKTHROUGHS', X => [YE.mor(X, 3)]]] },
  { id: 'dinner', who: 'ALUMNI DINNER', txt: X => `The alumni association wants you as the speaker at their dinner. It's the night you'd usually spend on recruiting calls.`,
    ch: [['GIVE THE SPEECH', X => [YE.cash(X, 0.7), YE.rp(X, -10)]], ['STAY ON THE PHONES', X => [YE.rp(X, 5)]]] },
  { id: 'camp', who: 'YOUTH CAMP', txt: X => `Local high school coaches ask if you'll run a free youth camp on your day off.`,
    ch: [['RUN IT', X => { const reg = (W => { const t = x30User(W); return t.reg; })(X.W); if (reg) { X.W.pipes = X.W.pipes || {}; X.W.pipes[reg] = Math.min(5, (X.W.pipes[reg] || 0) + 0.5); } return ['your home-region pipeline grows', YE.rec(X, 1)]; }], ['TAKE THE DAY OFF', X => [YE.mor(X, 1)]]] },
  { id: 'fine', who: 'THE CONFERENCE', when: X => X.W.fl && X.W.fl.beef, txt: X => `The conference office didn't like your comments about the officials. They're issuing a fine.`,
    ch: [['PAY IT ($0.2M)', X => [YE.cash(X, -0.2)]], ['APPEAL', X => rnd() < 0.5 ? ['appeal won'] : [YE.cash(X, -0.4), YE.sec(X, -2)]]] },
  { id: 'ad', who: 'ATHLETIC DIRECTOR', when: X => X.C.sec < 40, txt: X => `The athletic director stops by your office. "Just checking in." He doesn't sit down.`,
    ch: [['PROMISE A BIG WIN', X => [YE.sec(X, 3), YE.flag(X, 'promise')]], ['SHOW HIM THE RECRUITING BOARD', X => [YE.sec(X, 1), YE.rec(X, 1)]]] },
  { id: 'gameday', who: 'GAME DAY', txt: X => `The marching band asks if the team will run out through a giant inflatable helmet this week.`,
    ch: [['ABSOLUTELY', X => [YE.mor(X, 4), YE.rec(X, 1)]], ['WE\'RE HERE TO WORK', X => [YE.mor(X, 1)]]] },
];
const X38_PRESS = { id: 'press', ch: [
  ['HUMBLE', X => { X.W.persona = X.W.persona || { h: 0, c: 0, f: 0 }; X.W.persona.h++; return [YE.sec(X, 2), YE.rec(X, 1)]; }],
  ['CONFIDENT', X => { X.W.persona = X.W.persona || { h: 0, c: 0, f: 0 }; X.W.persona.c++; return [YE.rec(X, 4)]; }],
  ['FIERY', X => { X.W.persona = X.W.persona || { h: 0, c: 0, f: 0 }; X.W.persona.f++; return [YE.mor(X, 6), YE.sec(X, -2)]; }],
] };
function x38X(W) { return { W, C: W.coach, u: x30User(W) }; }

// ---------------------------------------------------------------------
// THE COLLEGE GAZETTE
// ---------------------------------------------------------------------
function x38Gaz(W, h, sub) { (W.gaz || (W.gaz = [])).unshift({ y: W.year, wk: W.phase === 'regular' ? `WEEK ${W.week}` : x30PhaseTxt(W), h, sub: sub || '' }); W.gaz = W.gaz.slice(0, 10); }
function x38WeekPaper(W) {
  const u = x30User(W), L = W.last, games = x30Games(W).filter(g => g.r);
  const opp = L ? W.schools[L.opp] : null, rk = t => x30RankOf(W, t);
  const sc = g => `${Math.max(g.r.hs, g.r.as)}-${Math.min(g.r.hs, g.r.as)}`;
  // upsets: a top-10 team loses to someone ranked much lower
  const ups = games.map(g => { const w = W.schools[g.r.hs > g.r.as ? g.h : g.a], l = W.schools[g.r.hs > g.r.as ? g.a : g.h]; return { g, w, l, rl: l.x38pr || 99, rw: w.x38pr || 99 }; }).filter(x => x.rl <= 10 && x.rw > x.rl + 8).sort((a, b) => a.rl - b.rl);
  let h, sub;
  if (L && opp && x30Rival(W, u.id).id === opp.id) { h = L.won ? `${u.city.toUpperCase()} KEEPS ${x30Trophy(u.id)}` : `${opp.city.toUpperCase()} TAKES ${x30Trophy(u.id)}`; sub = `${L.won ? u.city : opp.city} wins the rivalry game ${Math.max(L.hs, L.as)}-${Math.min(L.hs, L.as)}.`; }
  else if (L && L.won && opp && (opp.x38pr || 99) <= 10 && (u.x38pr || 99) > (opp.x38pr || 99)) { h = `UPSET! ${u.city.toUpperCase()} STUNS #${opp.x38pr} ${opp.city.toUpperCase()}`; sub = `Fans storm the field after a ${Math.max(L.hs, L.as)}-${Math.min(L.hs, L.as)} win.`; }
  else if (ups.length) { const x = ups[0]; h = `${x.w.city.toUpperCase()} SHOCKS #${x.rl} ${x.l.city.toUpperCase()}`; sub = `${x.w.city} wins ${sc(x.g)}.${L ? ` Elsewhere, ${u.city} ${L.won ? 'beat' : 'lost to'} ${opp.city} ${Math.max(L.hs, L.as)}-${Math.min(L.hs, L.as)}.` : ''}`; }
  else if (L && opp) { h = L.won ? `${u.city.toUpperCase()} HANDLES ${opp.city.toUpperCase()}` : `${opp.city.toUpperCase()} BEATS ${u.city.toUpperCase()}`; const top = x30Ranks(W)[0]; sub = `${Math.max(L.hs, L.as)}-${Math.min(L.hs, L.as)}. ${top.city} stays #1 at ${top.w}-${top.l}.`; }
  else { const top = x30Ranks(W)[0]; h = `${top.city.toUpperCase()} ROLLS ON`; sub = `The #1 team is ${top.w}-${top.l}.`; }
  x38Gaz(W, h, sub);
}
// ranks before this week's games, so upsets are measured against where teams stood
function x38SnapRanks(W) { const R = x30Ranks(W); W.schools.forEach(t => { t.x38pr = 0; }); R.slice(0, 25).forEach((t, i) => { t.x38pr = i + 1; }); }

// ---------------------------------------------------------------------
// record book
// ---------------------------------------------------------------------
const X38_RECS = [['pyds', 'PASSING YARDS', 4300], ['ptd', 'PASSING TD', 40], ['rush', 'RUSHING YARDS', 1900], ['ryds', 'RECEIVING YARDS', 1650], ['td', 'TOUCHDOWNS', 24], ['tkl', 'TACKLES', 145], ['sack', 'SACKS', 17], ['dint', 'INTERCEPTIONS', 10]];
function x38Val(o, k) { return k === 'td' ? (o.l.rutd || 0) + (o.l.rtd || 0) : o.l[k] || 0; }
function x38Book(W) {
  const B = W.rb || (W.rb = { nat: {}, prog: {} });
  for (const [k, , v] of X38_RECS) if (!B.nat[k]) B.nat[k] = { v, n: 'A legend of the 1980s', t: null, y: 'OLD' };
  const u = x30User(W);
  if (!B.prog[u.id]) { B.prog[u.id] = {}; for (const [k, , v] of X38_RECS) B.prog[u.id][k] = { v: Math.round(v * (0.4 + u.prest * 0.06)), n: 'A school legend', t: u.id, y: 'OLD' }; }
  return B;
}
function x38CheckRecords(W) {
  const B = x38Book(W), ps = x33Ps(W), out = [];
  B.seen = B.seen || {};
  for (const [id, o] of Object.entries(ps)) for (const [k, nm] of X38_RECS) {
    const v = x38Val(o, k); if (!v) continue;
    for (const sc of ['nat', 'prog']) {
      const book = sc === 'nat' ? B.nat : (o.t === W.user ? B.prog[W.user] : null); if (!book) continue;
      const r = book[k];
      if (v > r.v) {
        const fresh = !(r.y === W.year && r.pid === +id);
        const old = { v: r.v, n: r.n, y: r.y };
        book[k] = { v, n: `${o.pos} ${o.n}`, t: o.t, y: W.year, pid: +id };
        const key = `${sc}:${k}:${W.year}:${id}`;
        if (fresh && o.t === W.user && !B.seen[key]) { B.seen[key] = 1; out.push({ sc, nm, v, who: `${o.pos} ${o.n}`, old }); }
      }
    }
  }
  return out;
}
function x38Splash(list) {
  if (!list.length) return;
  const r = list.find(x => x.sc === 'nat') || list[0];
  setTimeout(() => {
    modal(`<div class="x38rec"><div class="x38big">RECORD!</div><p class="y">${r.sc === 'nat' ? 'NATIONAL' : 'SCHOOL'} SEASON RECORD · ${esc(r.nm)}</p>
      <p><b>${esc(r.who)}</b>: ${r.v.toLocaleString()}</p><p class="small muted">Old record: ${r.old.v.toLocaleString()} by ${esc(r.old.n)}${r.old.y !== 'OLD' ? ` (${r.old.y})` : ''}</p>
      ${list.length > 1 ? `<p class="small">Also: ${list.filter(x => x !== r).map(x => `${x.sc === 'nat' ? 'national' : 'school'} ${x.nm.toLowerCase()}`).map(esc).join(', ')}</p>` : ''}
      <div class="center"><button class="btn big" data-act="closeModal">WHAT A SEASON ▶</button></div></div>`);
    try { SFX.tone(660, 0.1, 'square', 0.05); setTimeout(() => SFX.tone(880, 0.18, 'square', 0.05), 120); } catch (e) { }
  }, 900);
}

// ---------------------------------------------------------------------
// AD goals: firm and stretch, temperament, grace period
// ---------------------------------------------------------------------
const X38_TEMP = [['PATIENT', 0.7], ['BALANCED', 1], ['IMPATIENT', 1.35]];
function x38Temp(W) { return X38_TEMP[x30User(W).id % 3]; }
const _x38Goals = x30Goals;
x30Goals = function (W) { _x38Goals.apply(this, arguments); try { const g = W.goals || [], u = x30User(W); const firm = g.find(x => x.k === (u.prest >= 4 ? 'conf' : u.prest >= 2 ? 'bowl' : 'wins')) || g[0]; for (const x of g) x.firm = x === firm; } catch (e) { } };
const _x38GoalTxt = x30GoalTxt;
x30GoalTxt = function (W, x) { const t = _x38GoalTxt.apply(this, arguments); return X30UI.mode === 'coach' && x && x.firm != null ? `${t} · ${x.firm ? 'FIRM' : 'STRETCH'}` : t; };
function x38Grace(W) { return Math.max(0, 2 - (W.coach.yrs || 0)); }
function x38SecParts(W, final) {
  const u = x30User(W), [tn, m] = x38Temp(W), parts = [];
  for (const g of W.goals || []) {
    const met = x30GoalMet(W, g), firm = g.firm != null ? g.firm : g === W.goals[0];
    const v = firm ? (met ? 10 : -Math.round(22 * m)) : (met ? 14 : -Math.round(6 * m));
    parts.push([`${_x38GoalTxt(W, g)} (${firm ? 'firm' : 'stretch'}, ${met ? 'met' : final ? 'missed' : 'not yet'})`, v]);
  }
  if (W.natChamp === u.id) parts.push(['National title', 25]);
  else if (W.champs && W.champs[u.conf] === u.id) parts.push(['Conference title', 6]);
  return parts;
}
function x38WhyHtml(W) {
  const C = W.coach, [tn] = x38Temp(W), g = x38Grace(W), L = W.lastSb;
  const row = ([t, v]) => `<div class="goal"><span class="small">${esc(t)}</span><b class="${v >= 0 ? 'pos' : 'neg'}">${x37Pct(v)}</b></div>`;
  return `<h2>JOB SECURITY: ${C.sec}/100</h2>
    <p>ATHLETIC DIRECTOR: <b>${tn}</b>. ${tn === 'PATIENT' ? 'Misses cost you less here.' : tn === 'IMPATIENT' ? 'Misses cost you a lot more here.' : 'Misses cost the normal amount.'}</p>
    <p>${g ? `<b class="pos">GRACE PERIOD:</b> you can't be fired for ${g} more season${g > 1 ? 's' : ''}.` : 'No grace period: below 15 at the end of a season and you\'re fired.'}</p>
    <div class="panel"><h3>IF THE SEASON ENDED TODAY</h3>${x38SecParts(W, false).map(row).join('')}<p class="small muted">FIRM goals are what the AD expects. Missing one hurts. STRETCH goals are a bonus: hitting one pays more than a firm goal.</p></div>
    ${L ? `<div class="panel"><h3>LAST SEASON (${L.y})</h3>${L.parts.map(row).join('')}${L.grace ? '<p class="small pos">The grace period kept you from being fired.</p>' : ''}</div>` : ''}
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`;
}

// ---------------------------------------------------------------------
// season end: security, awards night, records, hall of fame
// ---------------------------------------------------------------------
function x38Awards(W) {
  const ps = Object.entries(x33Ps(W)).map(([id, o]) => ({ id: +id, o, s: x33Score(W, o) }));
  const AA = { QB: 1, RB: 2, WR: 3, TE: 1, DL: 2, LB: 2, CB: 2, S: 2 }, aa = [];
  for (const pos in AA) ps.filter(x => x.o.pos === pos).sort((a, b) => b.s - a.s).slice(0, AA[pos]).forEach(x => aa.push({ id: x.id, n: x.o.n, pos, t: x.o.t, line: x30LineTxt(x.o.l) }));
  const coy = W.schools.slice().sort((a, b) => (b.w - (3 + b.prest * 1.3)) - (a.w - (3 + a.prest * 1.3)) || b.w - a.w)[0];
  const hc = coy.id === W.user ? `${W.coach.fn} ${W.coach.ln}` : ((x33Hc(W)[coy.id] || {}).n || 'Its head coach');
  const gh4 = x33Watch(W, 4).map(x => ({ id: x.id, n: x.o.n, pos: x.o.pos, t: x.o.t, line: x30LineTxt(x.o.l) }));
  return { y: W.year, aa, coy: { t: coy.id, n: hc, rec: `${coy.w}-${coy.l}` }, gh4 };
}
function x38AwardsStory(W) {
  const A = (W.aw || [])[0]; if (!A || W.awShown === A.y) return;
  W.awShown = A.y;
  const u = x30User(W), sch = id => W.schools[id] ? W.schools[id].city : '';
  const mine = A.aa.filter(x => x.t === W.user);
  const panels = [{ who: 'AWARDS NIGHT', art: x31Art('stage', { hs: u }), txt: `The finalists for the Golden Helmet: ${A.gh4.map(x => `${x.pos} ${x.n} (${sch(x.t)})`).join(', ')}.` }];
  if (A.gh4[0]) panels.push({ who: 'THE GOLDEN HELMET', art: x31Art('stage', { hs: W.schools[A.gh4[0].t] || u }), txt: `"And the Golden Helmet goes to... ${A.gh4[0].pos} ${A.gh4[0].n}, ${sch(A.gh4[0].t)}!" ${A.gh4[0].line}.` });
  panels.push({ who: 'ALL-AMERICANS', art: x31Art('stage', { hs: u }), txt: mine.length ? `${mine.length} of your players made the All-American team: ${mine.map(x => `${x.pos} ${x.n}`).join(', ')}.` : `None of your players made the All-American team this year. ${A.aa.length} players from around the country did.` });
  panels.push({ who: 'COACH OF THE YEAR', art: x31Art('stage', { hs: W.schools[A.coy.t] || u }), txt: A.coy.t === W.user ? `Coach of the Year: YOU. ${u.city} went ${A.coy.rec}, way past what anyone expected. (+300 XP, +5 job security)` : `Coach of the Year goes to ${A.coy.n} of ${sch(A.coy.t)} (${A.coy.rec}).`, btn: 'BACK TO THE OFFICE ▶' });
  setTimeout(() => x31Story(panels, () => { x30Show('home'); }), 300);
}
const _x38SeasonEnd = x30SeasonEnd;
x30SeasonEnd = function (W) {
  const before = W && W.phase, coach = x38On(W);
  if (coach && before === 'done') { try { x38Splash(x38CheckRecords(W)); } catch (e) { console.warn(e); } }
  _x38SeasonEnd.apply(this, arguments);
  try {
    if (!coach || before !== 'done' || W.phase !== 'off') return;
    const C = W.coach, R = W.review || {};
    // job security, rebuilt from firm and stretch goals
    const parts = x38SecParts(W, true), newD = parts.reduce((s, x) => s + x[1], 0);
    C.sec = clamp(C.sec - (R.dSec || 0) + newD, 0, 100);
    const grace = x38Grace(W) > 0 && C.sec < 15;
    if (grace) C.sec = 15;
    R.dSec = newD; R.fired = C.sec < 15 && !grace;
    W.lastSb = { y: W.year, parts, grace };
    C.yrs = (C.yrs || 0) + 1;
    // awards night
    const A = x38Awards(W);
    (W.aw || (W.aw = [])).unshift(A); W.aw = W.aw.slice(0, 30);
    if (A.coy.t === W.user) { C.coy = (C.coy || 0) + 1; C.xp += 300; C.lvl = 1 + Math.floor(C.xp / 1500); C.sec = clamp(C.sec + 5, 0, 100); R.coy = true; }
    for (const x of A.aa.filter(x => x.t === W.user)) W.news.unshift(`ALL-AMERICAN: ${x.pos} ${x.n}.`);
    // program hall of fame: Golden Helmet winners and All-Americans from your school
    const H = W.phof || (W.phof = []), add = (n, pos, why) => { if (!H.some(h => h.n === n && h.pos === pos)) H.push({ n, pos, y: W.year, s: W.user, why }); else { const h = H.find(h => h.n === n && h.pos === pos); if (!h.why.includes(why)) h.why += ` · ${why}`; } };
    if (A.gh4[0] && A.gh4[0].t === W.user) add(A.gh4[0].n, A.gh4[0].pos, `${W.year} GOLDEN HELMET`);
    for (const x of A.aa.filter(x => x.t === W.user)) add(x.n, x.pos, `${W.year} ALL-AMERICAN`);
  } catch (e) { console.warn(e); }
};
const _x38Off = x30OffHtml;
x30OffHtml = function (W) {
  let h = _x38Off.apply(this, arguments);
  try {
    if (x38On(W) && W.offStep === 'review') {
      const R = W.review || {};
      h = h.replace(/<p>JOB SECURITY /, `${R.coy ? '<p class="y">COACH OF THE YEAR! +300 XP, +5 job security</p>' : ''}<p>JOB SECURITY <button class="btn xs" data-act="x38Why">WHY?</button> `);
      if (W.lastSb && W.lastSb.grace) h = h.replace(/(→ <b>\d+<\/b>)/, '$1 <b class="pos">GRACE PERIOD: you keep your job</b>');
      x38AwardsStory(W);
    }
  } catch (e) { console.warn(e); }
  return h;
};
const _x38Start = x30StartCoach;
x30StartCoach = function (W) { if (W && W.coach) W.coach.yrs = 0; const r = _x38Start.apply(this, arguments); try { if (W.coach) W.coach.yrs = W.coach.yrs || 0; } catch (e) { } return r; };
const _x38Take = x33TakeJob;
x33TakeJob = function (W) { if (W && W.coach) W.coach.yrs = 0; return _x38Take.apply(this, arguments); };

// ---------------------------------------------------------------------
// weekly hooks
// ---------------------------------------------------------------------
const _x38Kick = x30Kickoff;
x30Kickoff = function (W) { try { if (x38On(W)) x38SnapRanks(W); } catch (e) { } return _x38Kick.apply(this, arguments); };
const _x38PlayUser = x30PlayUser;
x30PlayUser = function (mode) { try { const W = X30UI.W; if (x38On(W) && mode === 'sim') x38SnapRanks(W); } catch (e) { } return _x38PlayUser.apply(this, arguments); };
const _x38Hook = window.x30UserGameHook;
window.x30UserGameHook = function (W, g, won) {
  _x38Hook && _x38Hook.apply(this, arguments);
  if (!x38On(W)) return;
  try {
    W.wk = (W.wk || 0) + 1;
    x38WeekPaper(W);
    const recs = x38CheckRecords(W);
    if (recs.length) { x38Gaz(W, `RECORD! ${recs[0].who.toUpperCase()} BREAKS THE ${recs[0].sc === 'nat' ? 'NATIONAL' : 'SCHOOL'} MARK`, `${recs[0].v.toLocaleString()} ${recs[0].nm.toLowerCase()} this season.`); x38Splash(recs); }
    // the press room after big games, or a program decision
    if (!W.ev) {
      const opp = W.schools[g.h === W.user ? g.a : g.h], rival = x30Rival(W, W.user).id === opp.id, ranked = (opp.x38pr || 0) > 0 && opp.x38pr <= 15, post = W.phase !== 'regular';
      const upsetLoss = !won && (x30User(W).x38pr || 99) < (opp.x38pr || 99);
      const lastPress = W.evLog && W.evLog[0] && W.evLog[0].who === 'PRESS CONFERENCE' && W.evLog[0].wk >= W.wk - 2;
      if ((rival || post || upsetLoss || (ranked && !lastPress)) && rnd() < (rival || post ? 0.8 : 0.5)) {
        const q = rival ? `What does ${x30Trophy(W.user)} mean to this program?` : post ? 'Sum up your postseason.' : upsetLoss ? `You were favored and lost. What happened?` : won ? `Big win over a ranked team. Is this program back?` : `You hung with a ranked team. Moral victory?`;
        W.ev = { id: 'press', who: 'PRESS CONFERENCE', art: 'stage', txt: `A reporter: "${q}"`, ch: ['HUMBLE', 'CONFIDENT', 'FIERY'] };
      } else if (rnd() < 0.55) { const X = x38X(W), c = x37Pick(X38_DECK, X, W); if (c) W.ev = x37Make(c, X, W); }
    }
  } catch (e) { console.warn(e); }
};
const _x38Home = x30HomeHtml;
x30HomeHtml = function (W) {
  let h = _x38Home.apply(this, arguments);
  if (!x38On(W)) return h;
  try {
    const [tn] = x38Temp(W), gr = x38Grace(W);
    h = h.replace(`<h3>ATHLETIC DIRECTOR'S GOALS</h3>`, `<h3>ATHLETIC DIRECTOR'S GOALS <button class="btn xs" data-act="x38Why">WHY?</button></h3><p class="small">AD: <b>${tn}</b>${gr ? ` · <b class="pos">GRACE PERIOD ${gr} SEASON${gr > 1 ? 'S' : ''}</b>` : ''}</p>`);
    const G = W.gaz || [];
    const gaz = `<div class="panel x38gaz"><h3>THE COLLEGE GAZETTE</h3>${G.length ? `<div class="x38head">${esc(G[0].h)}</div><p class="small">${esc(G[0].sub)}</p>${G.slice(1, 4).map(x => `<div class="small muted">${esc(x.wk)}: ${esc(x.h)}</div>`).join('')}` : '<p class="muted small">The first edition comes out after week 1.</p>'}</div>`;
    h = h.replace('<div class="panel"><h3>NEWS</h3>', gaz + '<div class="panel"><h3>NEWS</h3>');
    const ev = W.ev ? x37EvHtml(W.ev, 'x38Ev', { hs: x30User(W) }) : '';
    return ev + h;
  } catch (e) { console.warn(e); return h; }
};
// HISTORY: record book, awards, trophy shelf, program hall of fame
const _x38Hist = x33HistoryHtml;
x33HistoryHtml = function (W) {
  let h = _x38Hist.apply(this, arguments);
  try {
    const B = x38Book(W), u = x30User(W), sch = id => W.schools[id] ? W.schools[id].abbr : '';
    const tbl = (book) => `<table class="tbl"><tr><th>RECORD</th><th></th><th>HOLDER</th><th>YEAR</th></tr>${X38_RECS.map(([k, n]) => { const r = book[k]; return r ? `<tr><td>${n}</td><td><b>${r.v.toLocaleString()}</b></td><td class="small">${esc(r.n)}${r.t != null && W.schools[r.t] ? ` <small class="muted">${esc(sch(r.t))}</small>` : ''}</td><td>${r.y}</td></tr>` : ''; }).join('')}</table>`;
    const H = W.phist || [], cups = [];
    for (const x of H) { const s = W.schools[x.s] ? W.schools[x.s].abbr : ''; if (x.nat) cups.push([`${x.year} NATIONAL CHAMPIONS ${s}`, 1]); if (x.conf) cups.push([`${x.year} CONFERENCE CHAMPIONS ${s}`, 0]); if (x.bowl && x.bowl.won) cups.push([`${x.year} ${x.bowl.n} ${s}`, 0]); }
    for (const x of W.rivh || []) if (x.win === x.a) cups.push([`${x.year} ${x30Trophy(x.a)}`, 0]);
    for (const A of W.aw || []) if (A.coy.t === W.user || (W.coach && A.coy.n === `${W.coach.fn} ${W.coach.ln}`)) cups.push([`${A.y} COACH OF THE YEAR`, 1]);
    const shelf = cups.map(([n, big]) => `<div class="x34tro ${big ? 'big' : ''}"><i></i><span>${esc(n)}</span></div>`).join('');
    const hof = (W.phof || []).slice().reverse().map(x => `<div class="small">${x.pos} ${esc(x.n)} <small class="muted">${esc(sch(x.s))} · ${esc(x.why)}</small></div>`).join('');
    const A = (W.aw || [])[0];
    const aw = A ? `<p class="small">${A.y} GOLDEN HELMET FINALISTS: ${A.gh4.map(x => `${x.pos} ${esc(x.n)} (${esc(sch(x.t))})`).join(', ')}</p><p class="small">COACH OF THE YEAR: ${esc(A.coy.n)} (${esc(sch(A.coy.t))}, ${A.coy.rec})</p><p class="small">ALL-AMERICANS: ${A.aa.map(x => `<span class="${x.t === W.user ? 'y' : ''}">${x.pos} ${esc(x.n)} (${esc(sch(x.t))})</span>`).join(', ')}</p>` : '<p class="muted small">Awards night happens after the season.</p>';
    return h + `<div class="panel"><h3>TROPHY SHELF</h3><div class="x34case">${shelf || '<p class="muted small">Win something and it goes here.</p>'}</div></div>
      <div class="homegrid"><div class="panel"><h3>${esc(u.city)} RECORD BOOK · SEASON</h3>${tbl(B.prog[u.id])}</div><div class="panel"><h3>NATIONAL RECORD BOOK · SEASON</h3>${tbl(B.nat)}</div></div>
      <div class="homegrid"><div class="panel"><h3>AWARDS NIGHT</h3>${aw}</div><div class="panel"><h3>PROGRAM HALL OF FAME</h3>${hof || '<p class="muted small">Golden Helmet winners and All-Americans you coach are inducted here.</p>'}</div></div>`;
  } catch (e) { console.warn(e); return h; }
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act="x38Ev"], [data-act="x38Why"], [data-act="x30Play"]'); if (!b) return;
  const W = X30UI.W; if (!x38On(W)) return;
  if (b.dataset.act === 'x30Play') { if (W.ev) { ev.stopPropagation(); ev.preventDefault(); toast('Make this week\'s decision first (top of the page).', true); window.scrollTo(0, 0); } return; }
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.init(); SFX.click(); } catch (e) { }
  if (b.dataset.act === 'x38Why') return modal(x38WhyHtml(W), true);
  const P = W.ev; if (!P) return;
  const r = x37Resolve(P.id === 'press' ? [X38_PRESS] : X38_DECK, x38X(W), W, +b.dataset.i);
  x30Save(); x30Render();
  if (r) toast(`${r.pick}${r.res.length ? ': ' + r.res.join(' · ') : ''}`);
}, true);

(function () {
  const st = document.createElement('style');
  st.textContent = `.x38rec{text-align:center;padding:10px}.x38big{font-size:40px;color:#ffd000;text-shadow:4px 4px 0 #c8202a;margin:10px 0 16px;animation:x38p .6s steps(2) infinite}@keyframes x38p{50%{transform:scale(1.08)}}
  .x38head{font-size:11px;line-height:1.5;color:#ffd000;margin-bottom:4px}.x38gaz{background:#15122a}`;
  document.head.appendChild(st);
})();
