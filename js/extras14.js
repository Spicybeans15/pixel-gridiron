// ===================== extras14: weekly schedule and film study =====================
// Franchise weeks get a 5-day schedule. Each day is PRACTICE, FILM or REST.
//  - PRACTICE days scale the weekly practice plan (XP, game edge and injury risk). Three days is the usual week.
//  - FILM days study the next opponent's offense: each day breaks down 3 of their plays in the FILM ROOM, and
//    you can WATCH TAPE of them playing another team. Every play you study or see on tape is one your defense
//    can recognize in the game: before the snap it shows their routes, and your defenders get a boost that play.
//  - REST days keep the locker room fresh: none at all costs morale, two or more lift it.
'use strict';

const X14_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
const X14_ACT = {
  prac: { n: 'PRACTICE', c: '#7dff7d' },
  film: { n: 'FILM', c: '#7dd8ff' },
  rest: { n: 'REST', c: '#ffd000' },
};
const X14_ORDER = ['prac', 'film', 'rest'];
const X14_PER_DAY = 3;   // opponent plays broken down per film day
const X14_BONUS = 4;     // defender rating boost on a recognized play

function x14L() { return window.LEAGUE && LEAGUE.teams ? LEAGUE : null; }
function x14Week() {
  const L = x14L(); if (!L) return null;
  const W = L.xWeek || (L.xWeek = { days: ['prac', 'film', 'prac', 'prac', 'rest'] });
  if (!Array.isArray(W.days) || W.days.length !== 5) W.days = ['prac', 'film', 'prac', 'prac', 'rest'];
  return W;
}
function x14Count(k) { const W = x14Week(); return W ? W.days.filter(d => d === k).length : 0; }
// next opponent, and a key for this week's matchup so film resets when the week moves on
function x14Opp() {
  const L = x14L(); if (!L) return null;
  let g = null;
  if (L.phase === 'regular') { g = gameForTeam(L.week, L.user); if (g && g.played) g = null; }
  else if (L.phase === 'playoffs') g = userPlayoffGame();
  if (!g) return null;
  const o = L.teams[g.h === L.user ? g.a : g.h];
  return o ? { team: o, key: `${L.season}|${L.phase}|${L.phase === 'playoffs' ? (L.playoffs && L.playoffs.round) : L.week}|${o.id}` } : null;
}
function x14PB(team) { const pb = OFF_PLAYBOOKS[team.offPB]; return pb ? pb.plays : []; }
// the film file on this week's opponent: plays seen on tape
function x14Film(o) {
  const L = x14L(); if (!L || !o) return null;
  if (!L.xFilm || L.xFilm.key !== o.key) L.xFilm = { key: o.key, tape: [], tapes: 0 };
  return L.xFilm;
}
// which of their plays the film room breaks down: a fixed order for this matchup, 3 more per film day
function x14Studied(o) {
  if (!o) return new Set();
  const plays = x14PB(o.team), F = x14Film(o);
  let h = 0; for (const ch of o.key) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const order = plays.map((p, i) => ({ n: p.n, k: Math.sin(h + i * 12.9898) * 43758.5453 % 1 })).sort((a, b) => a.k - b.k).map(x => x.n);
  const s = new Set(order.slice(0, x14Count('film') * X14_PER_DAY));
  if (x14Count('film') > 0) for (const n of F.tape) s.add(n);
  return s;
}
function x14ReadChance() { const f = x14Count('film'); return f ? Math.min(0.8, 0.35 + f * 0.15) : 0; }
const x14Save = () => { try { saveLeague(); } catch (e) { } };
const x14Up = s => s.replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase();

// ---------- home panel: the week's schedule, inside THIS WEEK'S PRACTICE ----------
function x14SchedHtml() {
  const W = x14Week(); if (!W) return '';
  const o = x14Opp(), pr = x14Count('prac'), fi = x14Count('film'), re = x14Count('rest');
  const days = W.days.map((d, i) => `<button class="x14day" data-act="x14Day" data-i="${i}" title="Click to change" style="--c:${X14_ACT[d].c}"><small>${X14_DAYS[i]}</small><b>${X14_ACT[d].n}</b></button>`).join('');
  const notes = [];
  notes.push(`<b>${pr}</b> practice day${pr === 1 ? '' : 's'}${pr !== 3 ? ` (${Math.round(pr / 3 * 100)}% of a normal week's XP and game edge)` : ''}`);
  if (fi) notes.push(`<b>${fi}</b> film day${fi === 1 ? '' : 's'}: ${fi * X14_PER_DAY} of their plays broken down, ${Math.round(x14ReadChance() * 100)}% read chance`);
  notes.push(re === 0 ? '<b class="neg">no rest</b>: morale -1' : re >= 2 ? `<b>${re}</b> rest days: morale +1` : '1 rest day');
  let film = '';
  if (o) {
    const S = x14Studied(o), tot = x14PB(o.team).length;
    film = fi
      ? `<p class="small">FILM ON ${esc(o.team.abbr)}: <b>${Math.min(S.size, tot)}/${tot}</b> plays studied. <button class="btn xs" data-act="x14Room">FILM ROOM</button> <button class="btn xs" data-act="x14Tape">WATCH TAPE</button></p>`
      : `<p class="small muted">Schedule a FILM day to study ${esc(o.team.abbr)}'s plays before the game.</p>`;
  }
  return `<small>WEEK SCHEDULE</small><div class="x14week">${days}</div><p class="small">${notes.join(' · ')}</p>${film}`;
}
const _x14Home = Hub.r_home;
Hub.r_home = function () {
  let h = _x14Home.apply(this, arguments);
  try {
    const tag = '<div class="panel x6prac"><h3>THIS WEEK\'S PRACTICE</h3>';
    if (h.includes(tag)) h = h.replace(tag, tag + x14SchedHtml());
  } catch (e) { console.warn(e); }
  return h;
};

// ---------- film room: the opponent's plays, drawn up ----------
function x14Room() {
  const o = x14Opp(); if (!o) return toast('No opponent this week.', true);
  if (!x14Count('film')) return toast('Schedule a FILM day first.', true);
  const S = x14Studied(o), plays = x14PB(o.team), F = x14Film(o);
  const run = plays.filter(p => p.t === 'run').length;
  const cards = plays.map((p, i) => S.has(p.n)
    ? `<div class="pcard static"><canvas class="diag" width="120" height="66" data-kind="off" data-pb="${esc(o.team.offPB)}" data-i="${i}"></canvas><b>${esc(p.n)}</b><small>${esc(FORMS[p.f].name)} · ${p.t === 'run' ? 'RUN' : 'PASS'}${F.tape.includes(p.n) ? ' · ON TAPE' : ''}</small></div>`
    : `<div class="pcard static x14lock"><div class="x14q">?</div><b>NOT STUDIED</b><small>More film days or tape</small></div>`).join('');
  modal(`<h2>FILM ROOM · ${esc(o.team.city)} ${esc(o.team.name)}</h2>
    <p class="small">Offense: <b>${esc(o.team.offPB)}</b> · about <b>${Math.round(run / Math.max(1, plays.length) * 100)}%</b> runs in their book. Studied plays are ones your defense can read in the game: <b>${Math.round(x14ReadChance() * 100)}%</b> of the time you'll see their routes before the snap and your defenders get <b>+${X14_BONUS}</b> that play.</p>
    <div class="pcgrid">${cards}</div>
    <div class="center"><button class="btn" data-act="x14Tape">WATCH TAPE</button> <button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
  drawAllDiagrams($('#modal'));
}

// ---------- tape: watch the opponent play someone else; every play they run goes in the file ----------
let X14T = null;
function x14Tape() {
  const L = x14L(), o = x14Opp(); if (!L || !o) return toast('No opponent this week.', true);
  if (!x14Count('film')) return toast('Schedule a FILM day first.', true);
  const F = x14Film(o);
  if (F.tapes >= x14Count('film')) return toast(`One tape per film day: you've watched ${F.tapes}. Add a FILM day for more.`, true);
  F.tapes++;
  // their last opponent if they've played one, otherwise anybody but you
  let vs = null;
  for (let w = L.week - 1; w >= 1 && !vs; w--) { const g = gameForTeam(w, o.team.id); if (g && g.played) { const t = L.teams[g.h === o.team.id ? g.a : g.h]; if (t && t.id !== L.user) vs = t; } }
  if (!vs) vs = pick(L.teams.filter(t => t.id !== L.user && t.id !== o.team.id));
  X14T = { opp: o.team.id, L, F, n: 0 };
  x14Save();
  x10Play(o.team, vs, { watch: true, qlen: 75, onEnd: () => x14TapeDone() });
  if (M) M.x14tape = true;
  toast(`TAPE: ${o.team.abbr} vs ${vs.abbr}. Every play ${o.team.abbr} runs goes in your film file.`);
}
function x14TapeDone() {
  const T = X14T; X14T = null; if (!T) return;
  try { saveLeague(); } catch (e) { }
  setTimeout(() => { try { toast(`Tape done: ${T.n} new ${T.n === 1 ? 'play' : 'plays'} in the film file.`); } catch (e) { } }, 300);
}
const _x14Leave = x10Leave;
x10Leave = function () { const tape = !!X14T; _x14Leave.apply(this, arguments); if (tape) x14TapeDone(); };

// ---------- in games ----------
const _x14Setup = setupPlay;
setupPlay = function (op, dp) {
  const r = _x14Setup.apply(this, arguments);
  try { x14AfterSetup(op); } catch (e) { console.warn('x14 setup', e); }
  return r;
};
function x14AfterSetup(op) {
  const P = M.play; if (!P || P.kick || !op) return;
  // on tape: log and label every play the opponent runs
  if (M.x14tape && X14T) {
    if (M.rebuild || offC().team.id !== X14T.opp || op.trick) return;
    if (!X14T.F.tape.includes(op.n)) { X14T.F.tape.push(op.n); X14T.n++; }
    if (typeof x9Flash === 'function') x9Flash(op.n, 'ON TAPE - INTO YOUR FILE', '#7dd8ff', 1.6);
    return;
  }
  // your game: the defense recognizes a play it studied
  const X = M.x14; if (!X || !defC().isUser || offC().team.id !== X.opp) { P.x14Read = false; return; }
  if (M.rebuild && M.x14op === op) { P.x14Read = M.x14was; }
  else { M.x14op = op; M.x14was = P.x14Read = X.seen.has(op.n) && rnd() < X.chance; if (P.x14Read) X.reads++; }
  if (!P.x14Read) return;
  // show their assignments over the receivers (and the runner) before the snap
  if (P.isRun && P.runner) P.runner.tag = 'RUN';
  for (const s of P.skills) if (s.role === 'route' && s.rname && !s.rname.startsWith('x9c_')) s.tag = x14Up(s.rname);
  if (!M.rebuild && typeof x9Flash === 'function') x9Flash(op.n, `FILM READ! DEFENSE +${X14_BONUS}`, '#7dd8ff', 2.2);
}
const _x14A = A;
A = function (e, k) {
  const v = _x14A(e, k);
  return M && M.play && M.play.x14Read && e && e.side === 'def' && e.team && e.team.isUser ? v + X14_BONUS : v;
};
const _x14Start = startMatch;
startMatch = function (opts) {
  // practice days scale the weekly practice plan's game edge
  _x14Start(opts);
  try {
    if (!opts.franchise || !x14L() || !M) return;
    const L = x14L(), us = M.T.home.team.id === L.user ? 'home' : M.T.away.team.id === L.user ? 'away' : null; if (!us) return;
    const pr = x14Count('prac');
    if (pr !== 3 && typeof x6Prac === 'function') { const I = X6_INT[x6Prac().int]; if (I && I.edge) M.T[us].adj += I.edge * (pr / 3 - 1); }
    const o = x14Opp(), them = M.T[us === 'home' ? 'away' : 'home'].team;
    if (o && o.team.id === them.id && x14Count('film')) {
      M.x14 = { opp: them.id, seen: x14Studied(o), chance: x14ReadChance(), reads: 0 };
      M.alerts.push({ txt: `Film study: ${M.x14.seen.size} ${them.abbr} plays studied. Watch for FILM READ before the snap.`, good: true });
    }
  } catch (e) { console.warn(e); }
};

// ---------- the week: practice days scale XP and injury risk, rest days set the mood ----------
const _x14Prac = x6RunPractice;
x6RunPractice = function () {
  const W = x14Week(); if (!W) return _x14Prac.apply(this, arguments);
  const pr = x14Count('prac'), re = x14Count('rest'), m = pr / 3;
  const P = x6Prac(), I = X6_INT[P.int], F = X6_FOCUS[P.focus], fb = F.pos.length ? 0.12 : 0.03;
  const keep = { xp: I.xp, inj: I.inj };
  let r;
  try {
    I.xp = (I.xp + fb) * m - fb; I.inj = I.inj * m;
    r = _x14Prac.apply(this, arguments);
  } finally { I.xp = keep.xp; I.inj = keep.inj; }
  const d = re === 0 ? -1 : re >= 2 ? 1 : 0, u = userTeam();
  if (d) for (const p of u.roster) { ensureMor(p); p.mor = clamp(p.mor + d, 0, 100); }
  const fi = x14Count('film');
  P.last = `${pr}/${fi}/${re} practice/film/rest · ` + (P.last || '') + (d ? ` · rest days: morale ${d > 0 ? '+1' : '-1'}` : '');
  return r;
};

// ---------- clicks ----------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset, acts = {
    x14Day: () => { const W = x14Week(); if (!W) return; const i = +d.i; W.days[i] = X14_ORDER[(X14_ORDER.indexOf(W.days[i]) + 1) % X14_ORDER.length]; x14Save(); Hub.render(); },
    x14Room: () => x14Room(),
    x14Tape: () => { closeModal(); x14Tape(); },
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { SFX.init(); SFX.click(); } catch (e) { } acts[d.act](); }
}, true);

(function () {
  const st = document.createElement('style');
  st.textContent = `.x14week{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin:4px 0}
  .x14day{background:var(--panel);border:2px solid var(--line);color:var(--txt);padding:4px 2px;cursor:pointer;font-family:inherit;text-align:center}
  .x14day small{margin:0!important;font-size:7px}.x14day b{display:block;font-size:8px;color:var(--c)}
  .x14day:hover{border-color:var(--c)}
  .x14lock{display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:.55}
  .x14q{width:120px;height:66px;display:flex;align-items:center;justify-content:center;background:#1d3d20;font-size:20px;color:#7dd8ff}`;
  document.head.appendChild(st);
})();

// ---------- help ----------
TIPS.push(
  'TIP: Schedule a FILM day to study your next opponent. Your defense can read the plays it has seen.',
  'TIP: WATCH TAPE on a film day: every play the opponent runs on tape goes into your film file.',
);
const _x14Help = showHelp;
showHelp = function () {
  _x14Help.apply(this, arguments);
  const h = $('#modal .help'); if (!h) return;
  h.insertAdjacentHTML('afterbegin', `<h3>WEEK SCHEDULE & FILM STUDY</h3>
  <p>In franchise mode, THIS WEEK'S PRACTICE has a 5-day schedule. Click a day to switch it between <b>PRACTICE</b>, <b>FILM</b> and <b>REST</b>.</p>
  <p><b>Practice days</b> scale the practice plan: 3 is a normal week; more builds XP faster with more injury risk, fewer builds less.</p>
  <p><b>Film days</b> study your next opponent's offense. Each one breaks down ${X14_PER_DAY} of their plays in the <b>FILM ROOM</b> and lets you <b>WATCH TAPE</b> once: every play they run on tape is added to your film file. When they run a play you've studied, your defense may read it: their routes show before the snap and your defenders get +${X14_BONUS} that play.</p>
  <p><b>Rest days</b> keep the room fresh: no rest costs morale, two or more lift it.</p>`);
};
