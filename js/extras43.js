// =====================================================================
// extras43: Career Mode phase 4, the pro chapter
// - your pro games in Franchise Mode can be played with player lock (as him only)
// - a FORM score from his last 3 games, with an arrow
// - the PRO LADDER: rookie -> starter -> captain -> pro bowler -> all-pro -> champion -> legend,
//   with a comeback chapter if he loses his starting job
// - an AGENT desk: ask for an extension, or request a trade
// - more Combine Day events: bench press and a football IQ quiz
// - a legacy timeline, one row per pro season
// =====================================================================
'use strict';
const X43_GP = { A: 100, B: 80, C: 60, D: 40, F: 20 };
const X43_AGENTS = ['Dana Whitlock', 'Marcus Vale', 'Rita Okafor', 'Sam Brightwater', 'Lou Castellano', 'Jo Park'];
function x43Athletes(L) {
  const out = [];
  for (const t of L.teams) for (const p of t.roster.concat(t.ps || [])) if (p.x31career) out.push({ p, t });
  return out;
}
function x43Line(s) {
  const o = [];
  if (s.att) o.push(`${s.cmp || 0}/${s.att} ${s.pyds || 0} yds ${s.ptd || 0} TD${s.int ? ` ${s.int} INT` : ''}`);
  if (s.car) o.push(`${s.car} car ${s.rush || 0} yds${s.rutd ? ` ${s.rutd} TD` : ''}`);
  if (s.rec) o.push(`${s.rec} rec ${s.ryds || 0} yds${s.rtd ? ` ${s.rtd} TD` : ''}`);
  if (s.tkl || s.sack || s.dint || s.pd) o.push(`${s.tkl || 0} tkl${s.sack ? ` ${s.sack} sack` : ''}${s.dint ? ` ${s.dint} INT` : ''}${s.pd ? ` ${s.pd} PD` : ''}`);
  if (s.fgm || s.fga) o.push(`${s.fgm || 0}/${s.fga || 0} FG`);
  return o.join(' · ');
}
function x43Starter(t, p) { try { return depth(t, p.pos).slice(0, STARTERS[p.pos] || 1).includes(p); } catch (e) { return true; } }

// ---------- every franchise week: log the athlete's game for his form score ----------
const _x43Dev = leagueDevelopment;
leagueDevelopment = function (playedIds) {
  try {
    const L = LEAGUE;
    if (L && L.phase === 'regular') for (const { p, t } of x43Athletes(L)) {
      if (!playedIds || !playedIds.has(t.id)) continue;
      const g = (L.schedule[L.week - 1] || []).find(x => x.h === t.id || x.a === t.id); if (!g || !g.played) continue;
      const snap = p.x43snap && p.x43snap.s === L.season ? p.x43snap.v : {}, s = p.stats || {}, d = {};
      for (const k in s) if ((s[k] || 0) !== (snap[k] || 0)) d[k] = (s[k] || 0) - (snap[k] || 0);
      const won = g.h === t.id ? g.hs > g.as : g.as > g.hs;
      const grade = x31GameGrade(p, d, won);
      (p.x43log || (p.x43log = [])).push({ s: L.season, w: L.week, g: grade, line: x43Line(d), opp: L.teams[g.h === t.id ? g.a : g.h].abbr, won });
      if (p.x43log.length > 24) p.x43log.splice(0, p.x43log.length - 24);
      p.x43snap = { s: L.season, v: Object.assign({}, s) };
    }
  } catch (e) { console.warn(e); }
  return _x43Dev.apply(this, arguments);
};
// ---------- before stats reset: one timeline row per season ----------
const _x43Books = endOfSeasonBooks;
endOfSeasonBooks = function () {
  try {
    const L = LEAGUE;
    for (const { p, t } of x43Athletes(L)) {
      const tl = p.x43tl || (p.x43tl = []);
      if (tl.some(r => r.y === L.season)) continue;
      tl.push({ y: L.season, tm: t.abbr, c1: t.c1, c2: t.c2, ovr: p.ovr, rec: `${t.w}-${t.l}${t.t ? '-' + t.t : ''}`, line: statTxt(p.stats || {}) || 'no stats', st: x43Starter(t, p) });
    }
  } catch (e) { console.warn(e); }
  return _x43Books.apply(this, arguments);
};

// ---------- player lock in franchise games ----------
function x43UserAthlete(L) {
  const t = L && L.teams[L.user]; if (!t) return null;
  const p = t.roster.find(q => q.x31career); return p ? { p, t } : null;
}
const _x43Play = playFranchiseGame;
playFranchiseGame = function () {
  const L = LEAGUE, A = x43UserAthlete(L);
  if (A && L.x43lock == null && x34Unit(A.p.pos)) {
    window._x43Go = () => _x43Play.apply(this, arguments);
    return modal(`<h2>CAREER MODE: ${esc(A.p.fn)} ${esc(A.p.ln)}</h2><p>Your Career Mode athlete plays for this team. How do you want to play its games?</p>
      <div class="center"><button class="btn big" data-act="x43Lock" data-v="1">PLAY AS ${esc(A.p.ln.toUpperCase())} ONLY ▶</button><button class="btn" data-act="x43Lock" data-v="0">CONTROL THE WHOLE TEAM</button></div>
      <p class="small muted">With player lock you only play his snaps; the rest of the game is simmed. Change this any time on his PRO CAREER page.</p>`);
  }
  return _x43Play.apply(this, arguments);
};
const _x43Start = startMatch;
startMatch = function (opts) {
  try {
    const L = window.LEAGUE;
    if (opts && opts.franchise && L && L.x43lock) {
      const ut = opts.userSide === 'home' ? opts.home : opts.away, me = ut.roster.find(q => q.x31career && !q.inj), unit = me && x34Unit(me.pos);
      if (unit) { opts.lockPid = me.id; opts.lockUnit = unit; opts.lockAuto = me.pos !== 'QB'; opts.lockBench = !x43Starter(ut, me); opts.x43pro = true; }
    }
  } catch (e) { console.warn(e); }
  return _x43Start.apply(this, arguments);
};

// ---------- the pro hub ----------
function x43Form(p, L) {
  const log = (p.x43log || []).filter(r => r.s === L.season);
  if (!log.length) return null;
  const avg = a => Math.round(a.reduce((s, r) => s + X43_GP[r.g], 0) / a.length);
  const now = avg(log.slice(-3)), prev = log.length > 3 ? avg(log.slice(-4, -1)) : null;
  return { v: now, d: prev == null ? 0 : now - prev, last: log.slice(-5).reverse() };
}
const X43_LADDER = [
  ['ROOKIE', 'Make a pro roster', () => true],
  ['STARTER', 'Win a starting job', (p, t) => t && x43Starter(t, p)],
  ['CAPTAIN', 'Start with 80+ OVR in your 2nd season or later', (p, t) => t && x43Starter(t, p) && (p.yrs || 0) >= 1 && p.ovr >= 80],
  ['PRO BOWLER', 'Reach 86 OVR', p => p.ovr >= 86],
  ['ALL-PRO', 'Make an All-Pro team', p => (p.ap || 0) >= 1],
  ['CHAMPION', 'Win a title', p => (p.rings || 0) >= 1],
  ['LEGEND', 'Lock up the Hall of Fame', p => x34Hof(p) >= 100],
];
function x43Ladder(C, p, t) {
  const P = C.pro, done = P.lad || (P.lad = {}), out = [];
  X43_LADDER.forEach(([n], i) => {
    if (!done[n] && X43_LADDER[i][2](p, t)) { done[n] = 1; if (i > 0) { P.sp = (P.sp || 0) + 3; C.cash += 10000 * i; out.push(n); } }
  });
  // comeback chapter: he had the job and lost it
  const start = t && x43Starter(t, p);
  if (done.STARTER && !start && !p.inj && !P.cb) { P.cb = 1; out.push('COMEBACK'); }
  if (P.cb === 1 && start) { P.cb = 2; P.sp = (P.sp || 0) + 2; out.push('BACK'); }
  return out;
}
function x43Agent(C) { const P = C.pro; if (!P.agent) P.agent = { n: X43_AGENTS[(P.pid || 0) % X43_AGENTS.length], rel: 55 }; return P.agent; }
function x43HubHtml(C, L, p, t) {
  const P = C.pro, F = x43Form(p, L), A = x43Agent(C), c = p.contract, mine = t && t.id === L.user;
  const done = P.lad || {}, nextI = X43_LADDER.findIndex(([n]) => !done[n]);
  const ladder = X43_LADDER.map(([n, d], i) => `<div class="goal small"><span><b class="${done[n] ? 'y' : 'muted'}">${i + 1}. ${n}</b>${i === nextI ? ` <small>· NEXT: ${d}</small>` : ''}</span>${done[n] ? '<b class="pos">✓</b>' : ''}</div>`).join('');
  const tl = (p.x43tl || []).slice().reverse();
  const live = t ? `<tr><td>${L.season}</td><td>${teamChip(t)}</td><td>${t.w}-${t.l}</td><td>${p.ovr}</td><td class="small">${esc(statTxt(p.stats || {}) || 'season under way')}</td></tr>` : '';
  const canExt = c && c.yrs <= 1 && P.extY !== L.season && L.phase !== 'playoffs';
  const canTrade = t && !mine && P.trY !== L.season && L.phase !== 'playoffs';
  return `<div class="homegrid"><div>
    <div class="panel"><h3>FORM</h3>${F ? `<p>FORM <b class="${F.v >= 80 ? 'pos' : F.v < 50 ? 'neg' : 'y'}" style="font-size:16px">${F.v}</b> ${F.d > 0 ? `<b class="pos">▲ ${F.d}</b>` : F.d < 0 ? `<b class="neg">▼ ${-F.d}</b>` : ''}</p>
      ${F.last.map(r => `<div class="small">WK ${r.w} ${r.won ? 'W' : 'L'} vs ${esc(r.opp)} · <b class="${'AB'.includes(r.g) ? 'pos' : r.g === 'F' ? 'neg' : ''}">${r.g}</b> · ${esc(r.line || 'no stats')}</div>`).join('')}
      <p class="small muted">Your last 3 games, graded. Hot form keeps your agent happy.</p>` : '<p class="muted small">Play a week in your franchise and his form score shows up here.</p>'}</div>
    <div class="panel"><h3>PRO LADDER</h3>${P.cb === 1 ? '<p class="neg small"><b>COMEBACK CHAPTER:</b> you lost your starting job. Win it back for +2 skill points.</p>' : ''}${ladder}<p class="small muted">Every new step: +3 skill points and a bonus.</p></div>
    <div class="panel"><h3>PLAYER LOCK IN PRO GAMES</h3><p class="small">${L.x43lock ? 'ON: when your franchise team plays, you only play his snaps.' : L.x43lock === false ? 'OFF: you control the whole team.' : 'You\'ll be asked before your first game.'}${mine ? '' : ' (Only matters if he plays for the team you run in that save.)'}</p>
      <button class="btn xs" data-act="x43LockSet" data-v="${L.x43lock ? 0 : 1}">${L.x43lock ? 'TURN OFF' : 'TURN ON'}</button></div>
  </div><div>
    <div class="panel"><h3>AGENT: ${esc(A.n)}</h3><p class="small">RELATIONSHIP <b>${A.rel}</b>/100 · ${c ? `${money(c.sal)} a year, ${c.yrs} year${c.yrs === 1 ? '' : 's'} left` : 'no contract'}</p>
      <div class="goal small"><span>EXTENSION<br><small class="muted">${c && c.yrs > 1 ? 'Talk again when 1 year is left on your deal.' : P.extY === L.season ? 'Already asked this season.' : `Worth about ${money(marketValue(p, L.cap))} a year`}</small></span><button class="btn xs" data-act="x43Ext" ${canExt ? '' : 'disabled'}>ASK</button></div>
      <div class="goal small"><span>TRADE REQUEST<br><small class="muted">${mine ? 'You run this team. Use its Trade Hub.' : P.trY === L.season ? 'Already asked this season.' : 'Your agent pushes for a move to a team that needs you.'}</small></span><button class="btn xs danger" data-act="x43Trade" ${canTrade ? '' : 'disabled'}>REQUEST</button></div></div>
    <div class="panel"><h3>LEGACY TIMELINE</h3><table class="tbl"><tr><th>YEAR</th><th>TEAM</th><th>REC</th><th>OVR</th><th>SEASON</th></tr>${live}${tl.map(r => `<tr><td>${r.y}</td><td><span class="chip" style="background:${r.c1};border-color:${r.c2}">${esc(r.tm)}</span></td><td>${r.rec}</td><td>${r.ovr}</td><td class="small">${esc(r.line)}${r.st ? '' : ' · BACKUP'}</td></tr>`).join('')}</table>
      <p class="small muted">COLLEGE: ${C.awards.length} awards${C.pro.pick ? ` · drafted round ${C.pro.round}, pick ${C.pro.pick}` : ' · undrafted'}</p></div>
  </div></div>`;
}
const _x43ProLoad = x34ProLoad;
x34ProLoad = async function (C) {
  await _x43ProLoad.apply(this, arguments);
  try {
    const el = $('#x34pro'), L = window._x34L, p = window._x34P;
    if (!el || !L || !p || C.stage !== 'pro') return;
    let t = null; for (const tm of L.teams) if (tm.roster.includes(p) || (tm.ps || []).includes(p)) t = tm;
    const F = x43Form(p, L), A = x43Agent(C);
    if (F && C.pro.formS !== `${L.season}.${(p.x43log || []).length}`) { C.pro.formS = `${L.season}.${(p.x43log || []).length}`; A.rel = clamp(A.rel + (F.v >= 80 ? 2 : F.v < 45 ? -2 : 0), 0, 100); }
    const up = x43Ladder(C, p, t);
    C.pro.tl = (p.x43tl || []).slice();
    x31Save();
    el.insertAdjacentHTML('afterend', `<div id="x43hub">${x43HubHtml(C, L, p, t)}</div>`);
    for (const n of up) setTimeout(() => toast(n === 'COMEBACK' ? 'You lost your starting job. A comeback chapter begins.' : n === 'BACK' ? 'COMEBACK COMPLETE: you won your job back! +2 skill points' : `PRO LADDER: ${n}! +3 skill points`, n === 'COMEBACK'), 300);
  } catch (e) { console.warn(e); }
};
const _x43ProHtml = x31ProHtml;
x31ProHtml = function (C) { const old = $('#x43hub'); if (old) old.remove(); return _x43ProHtml.apply(this, arguments); };
async function x43SaveL(C, L) {
  await importSave(JSON.stringify(L), C.pro.slot);
  x31Save(); x31Render();
}
function x43Ext(C) {
  const L = window._x34L, p = window._x34P; if (!L || !p) return;
  const t = L.teams.find(tm => tm.roster.includes(p)), A = x43Agent(C), F = x43Form(p, L);
  const val = marketValue(p, L.cap), yrs = wantYears(p);
  C.pro.extY = L.season;
  const yes = rnd() < clamp(0.35 + (p.ovr - 70) * 0.03 + ((F ? F.v : 60) - 60) * 0.008 + A.rel * 0.003, 0.1, 0.95);
  if (t && t.id === L.user) {
    window.LEAGUE = L; const room = capSpace(t) + ((p.contract && p.contract.sal) || 0); window.LEAGUE = null;
    if (room < val) { x31Save(); x31Render(); return toast(`Your own team can't fit ${money(val)} under the cap.`, true); }
  }
  if (!yes) { A.rel = clamp(A.rel - 3, 0, 100); x31Save(); x31Render(); return toast(`${t ? t.city : 'The team'} passed. ${A.n}: "We'll get paid in free agency."`, true); }
  p.contract = makeContract(val, yrs, wantGtd(p)); p.extStart = L.season;
  A.rel = clamp(A.rel + 5, 0, 100);
  L.news = L.news || []; L.news.unshift(`${t ? t.abbr : ''} sign ${p.pos} ${p.fn} ${p.ln} to a ${yrs}-year extension at ${money(val)} a year.`);
  x43SaveL(C, L).then(() => toast(`SIGNED: ${yrs} years, ${money(val)} a year!`));
}
function x43Trade(C) {
  const L = window._x34L, p = window._x34P; if (!L || !p) return;
  const from = L.teams.find(tm => tm.roster.includes(p)); if (!from || from.id === L.user) return;
  C.pro.trY = L.season;
  const A = x43Agent(C);
  const cands = L.teams.filter(tm => tm !== from && tm.id !== L.user).map(tm => { const d = depth(tm, p.pos); return { tm, top: d[0] ? d[0].ovr : 0, q: d.slice().sort((a, b) => Math.abs(a.ovr - p.ovr + 3) - Math.abs(b.ovr - p.ovr + 3))[0] }; }).filter(o => o.q).sort((a, b) => a.top - b.top);
  if (!cands.length || rnd() > clamp(0.5 + A.rel * 0.006, 0, 0.95)) { A.rel = clamp(A.rel - 4, 0, 100); x31Save(); x31Render(); return toast(`No deal yet. ${from.city} won't move you this season.`, true); }
  const o = cands[rint(0, Math.min(2, cands.length - 1))];
  window.LEAGUE = L;
  try { swapPlayers(from, p, o.tm, o.q, true); } finally { window.LEAGUE = null; }
  L.news = L.news || []; L.news.unshift(`TRADE: ${from.abbr} send ${p.pos} ${p.fn} ${p.ln} to ${o.tm.abbr} for ${o.q.pos} ${o.q.fn} ${o.q.ln} after his trade request.`);
  Object.assign(C.pro, { team: o.tm.id, abbr: o.tm.abbr, city: o.tm.city, name: o.tm.name, c1: o.tm.c1, c2: o.tm.c2 });
  x43SaveL(C, L).then(() => toast(`TRADED to the ${o.tm.city} ${o.tm.name}!`));
}

// ---------- Combine Day: bench press and a football IQ quiz ----------
const X43_IQ = [
  ['How many points is a safety worth?', ['2', '1', '3'], 0],
  ['Down 8 late, you score a touchdown. What now?', ['Kick the extra point', 'Go for 2 to tie', 'Take a knee'], 1],
  ['20 seconds left, no timeouts, you catch it in bounds. What now?', ['Huddle up', 'Spike the ball to stop the clock', 'Run the ball'], 1],
  ['The defense blitzes and nobody is deep. Where does the ball go?', ['Hold it and wait', 'Quick to the hot route', 'Hand it off'], 1],
  ['In Cover 2, where is the soft spot?', ['Deep down the middle', 'Between the corner and safety on the sideline', 'At the line of scrimmage'], 1],
  ['What does a defense give up with an 8-man box?', ['Room against the pass', 'Run lanes', 'Field goals'], 0],
];
function x43IQ(C) {
  const qs = shuffle(X43_IQ.slice()).slice(0, 3); let i = 0, ok = 0;
  const ask = () => {
    if (i >= qs.length) { closeModal(); C.combine.iq = ok; C.combine.bonus = (C.combine.bonus || 0) + ok; x31Save(); toast(`FOOTBALL IQ: ${ok}/3`); return x34Mock(C).then(() => x31Render()); }
    const [q, a] = qs[i];
    modal(`<h2>FOOTBALL IQ TEST · ${i + 1}/3</h2><p>${esc(q)}</p><div class="center">${a.map((t, k) => `<button class="btn" data-act="x43IqA" data-k="${k}">${esc(t)}</button>`).join('')}</div>`);
  };
  window._x43IqA = k => { if (k === qs[i][2]) ok++; i++; ask(); };
  ask();
}
const _x43Draft = x31DraftHtml;
x31DraftHtml = function (C) {
  let h = _x43Draft.apply(this, arguments);
  try {
    if (C.stage !== 'draft' || !C.combine) return h;
    const K = C.combine;
    const panel = `<div class="panel"><h3>COMBINE DAY: MORE EVENTS</h3>
      <div class="goal"><span>BENCH PRESS<br><small class="muted">${K.bench != null ? `${K.bench} reps` : '3 meter pushes: hit the green'}</small></span>${K.bench != null ? '<b class="pos">✓</b>' : '<button class="btn xs" data-act="x43Bench">START</button>'}</div>
      <div class="goal"><span>FOOTBALL IQ TEST<br><small class="muted">${K.iq != null ? `${K.iq}/3 correct` : '3 questions'}</small></span>${K.iq != null ? '<b class="pos">✓</b>' : '<button class="btn xs" data-act="x43IQ">START</button>'}</div>
      <p class="small muted">Good results raise your draft stock.</p></div>`;
    h = h.replace('<div class="panel"><h3>MOCK DRAFT</h3>', panel + '<div class="panel"><h3>MOCK DRAFT</h3>');
  } catch (e) { console.warn(e); }
  return h;
};
// the retired page shows the timeline too
const _x43Ret = x34RetiredHtml;
x34RetiredHtml = function (C) {
  const h = _x43Ret.apply(this, arguments);
  const tl = (C.pro && C.pro.tl) || []; if (!tl.length) return h;
  return h + `<div class="panel"><h3>LEGACY TIMELINE</h3><table class="tbl"><tr><th>YEAR</th><th>TEAM</th><th>REC</th><th>OVR</th><th>SEASON</th></tr>${tl.slice().reverse().map(r => `<tr><td>${r.y}</td><td><span class="chip" style="background:${r.c1};border-color:${r.c2}">${esc(r.tm)}</span></td><td>${r.rec}</td><td>${r.ovr}</td><td class="small">${esc(r.line)}</td></tr>`).join('')}</table></div>`;
};

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x43"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  const d = b.dataset, C = window.X31C;
  if (d.act === 'x43Lock') { LEAGUE.x43lock = d.v === '1'; saveLeague(); closeModal(); const go = window._x43Go; window._x43Go = null; if (go) go(); return; }
  if (!C) return;
  if (d.act === 'x43LockSet') { const L = window._x34L; if (!L) return; L.x43lock = d.v === '1'; return x43SaveL(C, L).then(() => toast(`Player lock in pro games is ${L.x43lock ? 'ON' : 'OFF'}.`)); }
  if (d.act === 'x43Ext') return askYes('Have your agent ask for an extension? If they say no, your agent takes it personally.', () => { closeModal(); x43Ext(C); });
  if (d.act === 'x43Trade') return askYes('Request a trade? If it goes through, you join a new team right away.', () => { closeModal(); x43Trade(C); });
  if (d.act === 'x43IQ') return x43IQ(C);
  if (d.act === 'x43IqA') return window._x43IqA && window._x43IqA(+d.k);
  if (d.act === 'x43Bench') {
    const me = x31Me();
    return x39Reps('COMBINE · BENCH PRESS', '225 pounds', 3, 1.9, res => {
      const avg = res.reduce((a, b) => a + b, 0) / res.length;
      C.combine.bench = Math.round(8 + (me.a.str - 40) * 0.35 + avg * 10);
      C.combine.bonus = (C.combine.bonus || 0) + Math.round(avg * 3);
      x31Save(); toast(`BENCH PRESS: ${C.combine.bench} reps`);
      x34Mock(C).then(() => x31Render());
    });
  }
}, true);
