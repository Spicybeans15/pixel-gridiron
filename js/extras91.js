// =====================================================================
// extras91: College Mode playoff formats - the 12-team CFP, and a
// parameterized bracket builder that also covers a future 24-team field.
// - seeds 1-4 are the conference champions (24: the top 8 seeds get byes)
// - first round on campus, hosted by the better seed
// - quarterfinals at the New Year's Six bowls, semifinals at the two
//   playoff bowls, then the Grand Gridiron Classic
// - non-playoff teams still get a bowl game in the first round
// - league settings toggle: 4, 8, 12 or 24 teams
// (v1.52) also carries extras92's stadium-traditions engine and extras94's
// college desk (CFP rankings reveal, Heisman, bowl gifts, senior day and
// the spring game) - one college file keeps the loader script budget.
// =====================================================================
'use strict';

const X91_NY6 = ['Golden Gate Citrus Bowl', 'Bluegrass Bowl', 'Desert Mirage Bowl', 'Riverboat Bowl', 'Maple Leaf Bowl', 'Frostbite Bowl'];
const X91_REST = ['Cactus Bowl', 'Pizza Barn Bowl', 'Lumberyard Bowl', 'Corn Palace Bowl'];

// a plan is a list of rounds; each round is a list of [slotA, slotB].
// a slot is a seed index (number) or { w: round, m: match } for that winner.
function x91Plan(n) {
  const byes = n === 24 ? 8 : 4;
  const rounds = [];
  const first = [];
  for (let i = 0; i < (n - byes) / 2; i++) first.push([byes + i, n - 1 - i]);
  rounds.push(first);
  const second = [];
  for (let k = 0; k < byes; k++) second.push([k, { w: 0, m: byes - 1 - k }]);
  rounds.push(second);
  while (rounds[rounds.length - 1].length > 1) {
    const p = rounds.length - 1, c = rounds[p].length, r = [];
    for (let i = 0; i < c / 2; i++) r.push([{ w: p, m: i }, { w: p, m: c - 1 - i }]);
    rounds.push(r);
  }
  return rounds;
}
function x91On(W) { return !!(W && W.cfp12 && !W.po8); }
function x91N(W) { return W.cfp12 === 24 ? 24 : 12; }

function x91Winner(W, r, m) {
  const g = (W.post.x91.games[r] || [])[m];
  if (!g || !g.r) return null;
  return g.r.hs > g.r.as ? g.h : g.a;
}
function x91Slot(W, slot) {
  if (typeof slot === 'number') return W.post.x91.seeds[slot];
  return x91Winner(W, slot.w, slot.m);
}
function x91RoundName(X, r) {
  const plan = x91Plan(X.n), last = plan.length - 1;
  if (r === 0) return 'CFP FIRST ROUND';
  if (r === last - 2) return 'QUARTERFINALS';
  if (r === last - 1) return 'SEMIFINALS';
  return 'SECOND ROUND';
}
function x91GameName(W, r, i) {
  const X = W.post.x91, plan = x91Plan(X.n), last = plan.length - 1;
  if (r === 0) return `#${plan[0][i][0] + 1} VS #${plan[0][i][1] + 1} · CFP FIRST ROUND`;
  if (r === last - 2) return `${X91_NY6[i % X91_NY6.length]} · CFP QUARTERFINAL`;
  if (r === last - 1) return `${X30_SEMIS[i % X30_SEMIS.length]} · PLAYOFF SEMIFINAL`;
  return `CFP SECOND ROUND · GAME ${i + 1}`;
}
function x91BuildRound(W, r) {
  const X = W.post.x91, plan = x91Plan(X.n);
  return plan[r].map(([sa, sb], i) => ({ h: x91Slot(W, sa), a: x91Slot(W, sb), x91r: r, x91m: i, name: x91GameName(W, r, i) }));
}
function x91RestBowls(W) {
  const R = x30Ranks(W), seeds = W.post.x91.seeds, out = [];
  const pool = R.filter(t => seeds.indexOf(t.id) < 0 && t.w >= 6);
  for (let i = 0; i + 1 < pool.length && i / 2 < X91_REST.length; i += 2) out.push({ h: pool[i].id, a: pool[i + 1].id, name: X91_REST[i / 2], bowl: 1 });
  return out;
}
function x91Phase(n, r, last) {
  if (r === last - 1) return 'semi';
  if (n === 24) return r === 1 ? 'r16' : (r === 2 ? 'post' : 'r1');
  return r === 1 ? 'post' : 'r1';
}
function x91Headline(W, r) {
  const X = W.post.x91, gs = (X.games[r] || []).filter(g => !g.bowl);
  const ab = g => `${W.schools[g.h].abbr} vs ${W.schools[g.a].abbr}`;
  return `${x91RoundName(X, r)}: ${gs.map(ab).join(', ')}.`;
}

// seed the field: the four conference champs (or eight in a 24-team field)
// take the byes, then the best remaining teams fill it out by ranking.
function x91Start(W) {
  const n = x91N(W), R = x30Ranks(W), seeds = [];
  const champs = [0, 1, 2, 3].map(c => W.champs[c]).filter(id => id != null && id >= 0).map(id => W.schools[id]);
  champs.sort((a, b) => x30RankScore(W, b) - x30RankScore(W, a));
  for (const t of champs) if (seeds.length < Math.min(4, n) && seeds.indexOf(t) < 0) seeds.push(t);
  for (const t of R) { if (seeds.length >= n) break; if (seeds.indexOf(t) < 0) seeds.push(t); }
  if (seeds.length < n) return false;
  const X = { n, seeds: seeds.map(t => t.id), games: {}, round: 0 };
  W.post.x91 = X;
  W.post.four = X.seeds.slice(0, 4);
  X.games[0] = x91BuildRound(W, 0).concat(x91RestBowls(W));
  W.post.bowls = X.games[0];
  W.phase = 'r1';
  W.news.unshift(`PLAYOFF FIELD SET: ${n} teams. Seeds: ${X.seeds.map((id, i) => `#${i + 1} ${W.schools[id].abbr}`).join(', ')}.`);
  W.news.unshift(`The top ${n === 24 ? 8 : 4} seeds have byes. First-round games are on campus, hosted by the better seed.`);
  return true;
}

function x91CCG(W, userRes) {
  const ug = x30UserGame(W);
  if (ug && userRes) x30Record(W, ug, userRes.hs, userRes.as);
  for (const g of W.post.ccg) if (!g.r) x30Sim(W, g);
  if (ug) x30AfterUserGame(W, ug);
  for (const g of W.post.ccg) {
    const win = g.r.hs > g.r.as ? g.h : g.a;
    W.champs[g.conf] = win;
    W.news.unshift(`${W.schools[win].city} ${W.schools[win].name} win the ${X30_CONFS[g.conf]} title.`);
  }
  if (!x91Start(W)) { W.cfp12 = 0; _x91Adv(W); }
}

function x91Round(W, userRes) {
  const X = W.post.x91, cur = X.games[X.round] || [];
  const ug = cur.find(g => !g.r && (g.h === W.user || g.a === W.user)) || null;
  if (ug && userRes) x30Record(W, ug, userRes.hs, userRes.as);
  for (const g of cur) if (!g.r) x30Sim(W, g);
  if (ug) {
    x30AfterUserGame(W, ug);
    try { if ((ug.h === W.user) === (ug.r.hs > ug.r.as) && typeof x44Unlock === 'function') x44Unlock('BOWL'); } catch (e) { }
  }
  const plan = x91Plan(X.n), last = plan.length - 1;
  X.round++;
  if (X.round >= last) {
    const [sa, sb] = plan[last][0], h = x91Slot(W, sa), a = x91Slot(W, sb);
    W.post.final = { h, a, final: 1, name: 'GRAND GRIDIRON CLASSIC · NATIONAL TITLE' };
    W.phase = 'final';
    W.news.unshift(`NATIONAL TITLE: ${W.schools[h].abbr} vs ${W.schools[a].abbr} in the Grand Gridiron Classic.`);
    return;
  }
  X.games[X.round] = x91BuildRound(W, X.round);
  W.post.bowls = X.games[X.round];
  W.phase = x91Phase(X.n, X.round, last);
  W.news.unshift(x91Headline(W, X.round));
}

const _x91Adv = x30Advance;
x30Advance = function (W, userRes) {
  try {
    if (x91On(W)) {
      if (W.phase === 'ccg' && W.post && W.post.ccg) { x91CCG(W, userRes); return; }
      if (W.post && W.post.x91 && (W.phase === 'r1' || W.phase === 'r16' || W.phase === 'post' || W.phase === 'semi')) { x91Round(W, userRes); return; }
    }
  } catch (e) { console.warn('x91 advance', e); }
  return _x91Adv.apply(this, arguments);
};
const _x91Games = x30Games;
x30Games = function (W) {
  try {
    if (x91On(W) && W.post && W.post.x91 && (W.phase === 'r1' || W.phase === 'r16' || W.phase === 'post' || W.phase === 'semi')) return W.post.x91.games[W.post.x91.round] || [];
  } catch (e) { console.warn('x91 games', e); }
  return _x91Games.apply(this, arguments);
};

// ---------- presentation ----------
const _x91PhaseTxt = x30PhaseTxt;
x30PhaseTxt = function (W) {
  try {
    if (x91On(W) && W.post && W.post.x91) {
      if (W.phase === 'r1') return 'PLAYOFF FIRST ROUND';
      if (W.phase === 'r16') return 'PLAYOFF SECOND ROUND';
      if (W.phase === 'post') return 'PLAYOFF QUARTERFINALS';
      if (W.phase === 'semi') return 'PLAYOFF SEMIFINALS';
    }
  } catch (e) { }
  return _x91PhaseTxt.apply(this, arguments);
};
function x91BracketHtml(W) {
  const X = W.post.x91, plan = x91Plan(X.n), last = plan.length - 1, byes = X.n === 24 ? 8 : 4;
  const seedRows = X.seeds.map((id, i) => { const t = W.schools[id]; return `<div class="small"><b>#${i + 1}</b> ${teamChip(t)} ${esc(t.abbr)} <span class="muted">${t.w}-${t.l}</span></div>`; }).join('');
  const rounds = [];
  for (let r = 0; r < plan.length - 1; r++) {
    const gs = (X.games[r] || []).filter(g => !g.bowl);
    if (!gs.length) continue;
    rounds.push(`<div class="small"><b>${x91RoundName(X, r)}</b><br>${gs.map(g => { const H = W.schools[g.h], A = W.schools[g.a]; return g.r ? `${H.abbr} ${g.r.hs}-${g.r.as} ${A.abbr}` : `${H.abbr} vs ${A.abbr}`; }).join('<br>')}</div>`);
  }
  const f = W.post.final ? `<div class="small"><b>NATIONAL TITLE</b><br>${W.schools[W.post.final.h].abbr} vs ${W.schools[W.post.final.a].abbr}${W.post.final.r ? ` · ${W.post.final.r.hs}-${W.post.final.r.as}` : ''}</div>` : '';
  return `<div class="panel"><h3>${X.n}-TEAM COLLEGE FOOTBALL PLAYOFF</h3><div class="x91brk">${seedRows}</div><div class="x91rds">${rounds.join('')}${f}</div>
    <p class="small muted">Seeds 1-${byes} are the highest-ranked conference champions and earn a bye. First-round games are on campus; the quarterfinals and semifinals are at bowl sites.</p></div>`;
}
const _x91Sched = x30SchedHtml;
x30SchedHtml = function (W) {
  let h = _x91Sched.apply(this, arguments);
  try {
    if (x91On(W) && W.post && W.post.x91) {
      const X = W.post.x91, seen = [], rows = [];
      if (W.post.bowls) for (const g of W.post.bowls) seen.push(g);
      if (W.post.final) seen.push(W.post.final);
      const keys = Object.keys(X.games).map(Number).sort((a, b) => a - b);
      for (const r of keys) for (const g of X.games[r]) {
        if (g.bowl || (g.h !== W.user && g.a !== W.user) || seen.indexOf(g) >= 0) continue;
        const opp = W.schools[g.h === W.user ? g.a : g.h];
        const res = g.r ? (((g.h === W.user) === (g.r.hs > g.r.as)) ? '<b class="pos">W</b>' : '<b class="neg">L</b>') + ` ${Math.max(g.r.hs, g.r.as)}-${Math.min(g.r.hs, g.r.as)}` : '';
        rows.push(`<tr><td>${r === 0 ? 'R1' : r === 1 && X.n === 24 ? 'R16' : 'CFP'}</td><td>${g.h === W.user ? 'VS' : '@'} ${teamChip(opp)} ${x30Name(W, opp)}</td><td>${res}</td></tr>`);
      }
      if (rows.length) h = h.replace('</table>', rows.join('') + '</table>');
      h += x91BracketHtml(W);
    }
  } catch (e) { console.warn('x91 sched', e); }
  return h;
};

// ---------- the league setting ----------
const _x91League = x44LeagueHtml;
x44LeagueHtml = function (W) {
  let h = _x91League.apply(this, arguments);
  try {
    const canPO = W.phase === 'regular' || W.phase === 'off' || W.phase === 'done';
    const span = `<span><button class="btn xs ${!W.cfp12 && !W.po8 ? 'on' : ''}" data-act="x91Po" data-v="4" ${canPO ? '' : 'disabled'}>4 TEAMS</button><button class="btn xs ${W.po8 ? 'on' : ''}" data-act="x91Po" data-v="8" ${canPO ? '' : 'disabled'}>8 TEAMS</button><button class="btn xs ${W.cfp12 ? 'on' : ''}" data-act="x91Po" data-v="12" ${canPO ? '' : 'disabled'}>12 TEAMS</button><button class="btn xs ${W.cfp12 === 24 ? 'on' : ''}" data-act="x91Po" data-v="24" ${canPO ? '' : 'disabled'}>24 TEAMS</button></span>`;
    h = h.replace(/<span><button[^>]*data-act="x44Po"[\s\S]*?<\/span>/, span);
    h = h.replace('Takes effect when the conference title games end.', `12 teams is the default. ${canPO ? 'Takes effect when the conference title games end.' : 'Locked during the postseason.'}`);
  } catch (e) { console.warn('x91 league', e); }
  return h;
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act="x91Po"]'); if (!b) return;
  const W = X30UI.W, d = b.dataset;
  ev.stopPropagation(); ev.preventDefault();
  if (!x44On(W)) return;
  if (!(W.phase === 'regular' || W.phase === 'off' || W.phase === 'done')) return toast('Playoff format is locked during the postseason.', true);
  const v = +d.v;
  if (v === 4) { W.cfp12 = 0; W.po8 = false; }
  else if (v === 8) { W.cfp12 = 0; W.po8 = true; }
  else { W.cfp12 = v; W.po8 = false; }
  x30Save(); x30Render();
  return toast(`Playoff: ${v} teams.`);
}, true);

// new College Mode worlds default to the 12-team bracket
const _x91New = x30NewWorld;
x30NewWorld = function () {
  const W = _x91New.apply(this, arguments);
  try { if (W && W.cfp12 == null) W.cfp12 = 12; } catch (e) { }
  return W;
};

(function () {
  const st = document.createElement('style');
  st.textContent = '.x91brk{display:grid;grid-template-columns:repeat(4,1fr);gap:0 8px}.x91rds{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;margin-top:6px}@media(max-width:700px){.x91brk{grid-template-columns:repeat(2,1fr)}}';
  document.head.appendChild(st);
})();
// =====================================================================
// extras92 (v1.52) - Stadium traditions engine (College Mode)
// - every school brings its own pregame, scoring, third-quarter and
//   victory traditions, plus the odd white-out / black-out / color rush
// - data driven: add or override a school by setting window.X92_CUSTOM
//   to { ABBR: { n, pre, score, q3, win, theme, crowd } } before load
// =====================================================================
'use strict';

// keyed by the real 2026 abbrs from college26.js (extras54 splices
// X54_SCHOOLS into X30_SCHOOLS, so these are the abbrs worlds use)
const X92_T = {
  MIA: { n: 'THE STORM CHAIN', pre: 'THE CHAIN COMES OUT OF THE CASE', score: 'CHAIN HIM!', theme: 'rush', crowd: 9 },
  FSU: { n: 'THE SPEAR CHOP', pre: 'THE STANDS CHOP IN UNISON', score: 'SPEARS UP!', crowd: 10 },
  CLEM: { n: 'THE ROCK WALK', pre: 'THE TEAM RUBS THE ROCK BEFORE KICKOFF', score: 'THE ROCK!', theme: 'rush', crowd: 9 },
  SCAR: { n: 'THE STORM SIREN', pre: 'THE SIREN DROPS AND THE CROWD LOSES IT', score: 'CROW! CROW!', crowd: 8 },
  UGA: { n: 'THE HEDGE WALK', pre: 'THE PACK WALKS BETWEEN THE HEDGES', win: 'the hedges shake one last time', crowd: 9 },
  UF: { n: 'THE CHOMP', pre: 'THE WHOLE STADIUM CHOMP TOGETHER', score: 'CHOMP! CHOMP!', crowd: 10 },
  TENN: { n: 'THE RIVER WALTZ', pre: 'THE BAND DROPS INTO THE RIVER WALTZ', crowd: 7 },
  VAN: { n: 'ANCHOR DOWN', pre: 'ANCHORS DROP IN EVERY SECTION', score: 'ANCHOR DOWN!', crowd: 4 },
  OSU: { n: 'THE SLOOPY BEAT', pre: 'THE BAND CUTS INTO SLOOPY', crowd: 9 },
  MICH: { n: 'THE WOLF HOWL', pre: 'EVERY FAN HOWLS AT ONCE', score: 'HOWL!', crowd: 9 },
  ND: { n: 'THE SHAMROCK SHUFFLE', pre: 'THE STUDENT BODY SHUFFLES IN STEP', score: 'LUCK OF THE SHAMROCK', crowd: 8 },
  PSU: { n: 'THE WHITEOUT', pre: 'THE STANDS GO WHITE AS SNOW', theme: 'white', crowd: 10 },
  IND: { n: 'THE CRIMSON SEA', pre: 'THE CRIMSON SEA SWAYS TOGETHER', score: 'CRIMSON SURGE!', crowd: 7 },
  PUR: { n: 'THE TRAIN WHISTLE', pre: 'A TRAIN WHISTLE SCREAMS OVER THE STANDS', score: 'FULL STEAM!', crowd: 5 },
  IOWA: { n: 'THE WAVE', pre: 'THE WHOLE STADIUM WAVES TO THE CHILDREN', win: 'the wave rolls on after the final whistle', crowd: 7 },
  NEB: { n: 'THE SEA OF RED', pre: 'THE SEA OF RED RISES AS ONE', score: 'HARVEST RISING!', crowd: 8 },
  ORE: { n: 'THE NEST ROAR', pre: 'THE NEST GETS SO LOUD THE PRESS BOX VIBRATES', theme: 'rush', crowd: 10 },
  UW: { n: 'THE RAIN GAUGE', pre: 'FANS CLAP OUT A RAINSTORM', q3: 'THE SKIES OPEN UP', crowd: 6 },
  USC: { n: 'THE LEGION MARCH', pre: 'THE LEGION MARCHES THROUGH THE TUNNEL', score: 'LEGION!', crowd: 8 },
  UCLA: { n: 'THE EIGHT CLAP', pre: 'EIGHT CLAPS ROLL THROUGH THE BOWL', score: 'CLAP IT OUT!', crowd: 6 },
  UTAH: { n: 'THE REDTAIL SCREECH', pre: 'A REDTAIL SCREECH CUTS THE AIR', q3: 'THE REDTAILS SWOOP LOW', crowd: 7 },
  BYU: { n: 'THE PEAK CALL', pre: 'FANS CALL ACROSS THE VALLEY', win: 'the peaks echo all night', crowd: 6 },
  ASU: { n: 'THE PITCHFORK', pre: 'PITCHFORKS RAISE AS ONE', score: 'FORK EM!', crowd: 7 },
  ARIZ: { n: 'THE STING', pre: 'THE ZOO STRIKES UP THE BAND', score: 'STUNG!', crowd: 5 },
  BAMA: { n: 'THE TIDE ROLL', pre: 'THE STANDS ROLL LIKE THE TIDE', score: 'ROLL!', theme: 'rush', crowd: 10 },
  AUB: { n: 'THE EAGLE FLIGHT', pre: 'AN EAGLE CIRCLES THE STADIUM BEFORE KICKOFF', win: 'the eagle lands one last time', crowd: 8 },
  LSU: { n: 'THE CAT CALL', pre: 'THE WHOLE BOWL SHOUTS FOR THE CAT', score: 'BAYOU ROAR!', theme: 'rush', crowd: 10 },
  MISS: { n: 'THE GROVE RUMBLE', pre: 'THE GROVE RUMBLES WITH THE CHEER', crowd: 6 },
  TEX: { n: 'THE HORN RAISE', pre: 'THE HORNS GO UP ACROSS THE STANDS', score: 'HORNS UP!', crowd: 9 },
  TAMU: { n: 'THE TWELFTH MAN', pre: 'THE TWELFTH MAN STANDS AS ONE', score: 'READY! READY!', crowd: 10 },
  OU: { n: 'THE WAGON WHEEL', pre: 'THE WAGON ROLLS PAST THE STANDS', score: 'BOOMER!', crowd: 8 },
  TTU: { n: 'THE TORTILLA TOSS', pre: 'TORTILLAS SAIL OUT OF EVERY SECTION', score: 'RIDE ON!', crowd: 7 },
};
try { if (window.X92_CUSTOM) Object.assign(X92_T, window.X92_CUSTOM); } catch (e) { }

function x92On() { return !!(M && M.opts && M.opts.x30 && M.T && M.T.home && !M.watch); }

const _x92Start = startMatch;
startMatch = function (opts) {
  const r = _x92Start.apply(this, arguments);
  try {
    if (x92On() && M.T.home.team) {
      const t = X92_T[M.T.home.team.abbr];
      if (t) {
        M.x92 = { t, abbr: M.T.home.team.abbr, q3: false, scored: 0 };
        if (t.crowd && M.x50crowd != null) { M.x50crowd = clamp(M.x50crowd + t.crowd, 0, 100); M.x50base = M.x50crowd; }
        if (t.theme && !M.x50theme) M.x50theme = t.theme;
        if (t.pre) queueBanner(t.n, t.pre, 2.6, '#ffd000');
      }
    }
  } catch (e) { console.warn('x92 start', e); }
  return r;
};

// scoring traditions fire on home touchdowns
const _x92Fin = finishPlay;
finishPlay = function () {
  let hs = null;
  try { if (M && M.score) hs = M.score.home; } catch (e) { }
  const r = _x92Fin.apply(this, arguments);
  try {
    const X = M && M.x92;
    if (X && X.t.score && hs != null && M.score.home > hs && M.qtr > 0) {
      X.scored++;
      queueBanner(X.t.n, X.t.score, 1.4, '#ffd000');
      if (M.x50crowd != null) M.x50crowd = clamp(M.x50crowd + 4, 0, 100);
    }
  } catch (e) { }
  return r;
};

// start of the third quarter
const _x92Up = update;
update = function (dt) {
  const r = _x92Up.apply(this, arguments);
  try {
    const X = M && M.x92;
    if (X && !X.q3 && M.qtr >= 3 && !M.replay) { X.q3 = true; if (X.t.q3) queueBanner(X.t.n, X.t.q3, 2.2, '#ffd000'); }
  } catch (e) { }
  return r;
};

// a home victory tradition
const _x92End = endGame;
endGame = function () {
  try {
    const X = M && M.x92;
    if (X && X.t.win && M.T.home.isUser && M.score.home > M.score.away) {
      pbpLog(`TRADITION: ${X.t.n} - ${X.t.win}`, 'q');
      setTimeout(() => { try { toast(`${X.t.n}: ${X.t.win}.`); } catch (e) { } }, 700);
    }
  } catch (e) { }
  return _x92End.apply(this, arguments);
};

// the game card names the tradition so fans know what they are walking into
const _x92Card = x30GameCard;
x30GameCard = function (W, g) {
  let h = _x92Card.apply(this, arguments);
  try {
    if (!h || !g || !W || !W.schools) return h;
    const H = W.schools[g.h], t = H && X92_T[H.abbr];
    if (t && t.pre) h = h.replace('<div class="x30stakes">', `<div class="small x92tr"><b>TRADITION:</b> ${esc(t.n)} - ${esc(t.pre.toLowerCase())}</div><div class="x30stakes">`);
  } catch (e) { console.warn('x92 card', e); }
  return h;
};

(function () {
  const st = document.createElement('style');
  st.textContent = '.x92tr{color:#ffd000;margin:2px 0 4px}';
  document.head.appendChild(st);
})();
// =====================================================================
// extras94 (v1.52) - the college desk
// - weekly CFP rankings reveal and a CFP RANKINGS home panel
// - Heisman finalists, a Heisman watch list and the ceremony
// - bowl gift suite reward screen
// - senior day tag and pregame banner
// - a spring game you can play in the offseason
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// Heisman race: the best skill player on the best teams
// ---------------------------------------------------------------------
function x94Hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function x94Cand(W) {
  const out = [];
  for (const t of x30Ranks(W).slice(0, 14)) {
    const sk = t.roster.filter(p => p.pos === 'QB' || p.pos === 'RB' || p.pos === 'WR' || p.pos === 'TE');
    if (!sk.length) continue;
    const p = sk.slice().sort((a, b) => b.ovr - a.ovr)[0];
    const posBoost = p.pos === 'QB' ? 9 : p.pos === 'RB' ? 4 : p.pos === 'WR' ? 2 : 0;
    const jitter = (x94Hash(String(p.id || p.fn + p.ln) + '|' + W.year) % 1000) / 1000 * 11;
    out.push({ p, t, score: p.ovr + t.w * 2.4 + t.prest * 3 + posBoost + jitter });
  }
  return out.sort((a, b) => b.score - a.score);
}
function x94Tag(c) { return `${esc(c.p.fn)} ${esc(c.p.ln)} · ${c.p.pos} · ${c.t.abbr}`; }

// ---------------------------------------------------------------------
// weekly CFP rankings reveal
// ---------------------------------------------------------------------
const _x94Week = window.x30WeekHook;
window.x30WeekHook = function (W) {
  const ret = _x94Week ? _x94Week.apply(this, arguments) : undefined;
  try {
    if (!W || X30UI.mode !== 'coach' || W.phase !== 'regular') return ret;
    const wk = W.week;
    if (wk < 9 || wk > 12) return ret;
    const top = x30Ranks(W).slice(0, 12), mine = top.findIndex(t => t.id === W.user);
    W.news.unshift(`CFP RANKINGS AFTER WEEK ${wk}: ${top.slice(0, 4).map((t, i) => `${i + 1}. ${t.abbr}`).join(' · ')}${mine >= 0 ? ` · YOUR TEAM IS #${mine + 1}` : ''}.`);
    const msg = `CFP RANKINGS: ${top.slice(0, 4).map(t => t.abbr).join(', ')}${mine >= 0 ? ' — you are #' + (mine + 1) : ''}`;
    setTimeout(() => { try { if (X30UI.W === W) toast(msg); } catch (e) { } }, 450);
  } catch (e) { console.warn('x94 week', e); }
  return ret;
};

// ---------------------------------------------------------------------
// bowls: the gift suite
// ---------------------------------------------------------------------
const X94_GIFTS = ['a smart watch', 'wireless headphones', 'a tablet', 'a leather duffel bag', 'custom team cleats', 'a portable speaker', 'a $550 gift card', 'a game console', 'sunglasses and a watch roll', 'a vintage team jacket'];
function x94Picks(n) {
  const a = X94_GIFTS.slice(), out = [];
  while (out.length < n && a.length) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]);
  return out;
}
function x94GiftModal(W) {
  if (!W || X30UI.W !== W || !W.x94gift) return;
  const g = W.x94gift;
  modal(`<h2>BOWL GIFT SUITE</h2><p class="small muted">${esc(g.bowl || 'BOWL GAME')}</p>
    <p>Every player on the roster leaves with:</p>
    <ul>${g.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
    <div class="center"><button class="btn big" data-act="closeModal">NICE ▶</button></div>`);
}
const _x94UG = window.x30UserGameHook;
window.x30UserGameHook = function (W, g, won) {
  const ret = _x94UG ? _x94UG.apply(this, arguments) : undefined;
  try {
    if (!W || X30UI.mode !== 'coach' || !won) return ret;
    const nm = (g && g.name) || '';
    if (!/BOWL/i.test(nm)) return ret;
    const items = x94Picks(3);
    W.x94gift = { bowl: nm, items, year: W.year };
    W.news.unshift(`BOWL GIFT SUITE (${nm}): every player gets ${items.join(', ')}.`);
    setTimeout(() => { try { x94GiftModal(W); } catch (e) { } }, 900);
  } catch (e) { console.warn('x94 gift', e); }
  return ret;
};

// ---------------------------------------------------------------------
// Heisman finalists (once the playoff field is set) and the ceremony
// ---------------------------------------------------------------------
const _x94Adv = x30Advance;
x30Advance = function (W, userRes) {
  const before = W && W.phase;
  const ret = _x94Adv.apply(this, arguments);
  try {
    if (!W || X30UI.mode !== 'coach') return ret;
    if (before === 'ccg' && W.phase !== 'ccg' && !W.x94final) {
      const C = x94Cand(W).slice(0, 4);
      W.x94final = C.map(c => ({ n: c.p.fn + ' ' + c.p.ln, pos: c.p.pos, t: c.t.abbr, pid: c.p.id, tid: c.t.id }));
      W.news.unshift(`HEISMAN FINALISTS: ${W.x94final.map(x => `${x.n} (${x.t})`).join(', ')}.`);
    }
    if (W.phase === 'done' && !W.x94heisman) {
      const C = x94Cand(W).slice(0, 4), win = C[0];
      W.x94heisman = { year: W.year, n: win.p.fn + ' ' + win.p.ln, pos: win.p.pos, t: win.t.abbr, tid: win.t.id };
      W.news.unshift(`HEISMAN TROPHY: ${W.x94heisman.n} of ${win.t.city} takes home the trophy.`);
      setTimeout(() => { try { if (X30UI.W === W) x94Ceremony(W, C); } catch (e) { } }, 800);
    }
  } catch (e) { console.warn('x94 advance', e); }
  return ret;
};
function x94Ceremony(W, C) {
  const win = C[0];
  modal(`<h2>HEISMAN TROPHY CEREMONY</h2><p class="small muted">${W.year} · NEW YORK</p>
    <p>The finalists:</p>
    <table class="tbl">${C.map((c, i) => `<tr class="${i === 0 ? 'x30me' : ''}"><td>${teamChip(c.t)}</td><td>${esc(c.p.fn)} ${esc(c.p.ln)}</td><td>${c.p.pos}</td><td>${esc(c.t.city)}</td><td>${i === 0 ? '<b class="y">WINNER</b>' : ''}</td></tr>`).join('')}</table>
    <p class="center y"><b>${esc(win.p.fn)} ${esc(win.p.ln)} wins the Heisman Trophy.</b></p>
    <div class="center"><button class="btn big" data-act="closeModal">CONTINUE ▶</button></div>`);
}

// ---------------------------------------------------------------------
// senior day: the last home game of the regular season
// ---------------------------------------------------------------------
function x94SeniorDay(W) {
  if (!W || W.phase !== 'regular' || W.week < 10) return false;
  const u = W.user, cur = (W.sched[W.week - 1] || []).find(g => g.h === u);
  if (!cur) return false;
  for (let i = W.week; i < 12; i++) if ((W.sched[i] || []).some(g => g.h === u)) return false;
  return true;
}
const _x94Card = x30GameCard;
x30GameCard = function (W, g) {
  let h = _x94Card.apply(this, arguments);
  try {
    if (!h || !W || !g || !x94SeniorDay(W)) return h;
    h = h.replace('<div class="center">', '<div class="small x94sd"><b class="y">SENIOR DAY:</b> the last home game for this senior class — send them out right</div><div class="center">');
  } catch (e) { console.warn('x94 card', e); }
  return h;
};
const _x94Start = startMatch;
startMatch = function (opts) {
  let sd = false;
  try { sd = !!(opts && opts.x30 && opts.userSide === 'home' && X30UI.mode === 'coach' && x94SeniorDay(X30UI.W)); } catch (e) { }
  const ret = _x94Start.apply(this, arguments);
  try { if (sd && M) queueBanner('SENIOR DAY', 'HONORING THE SENIORS BEFORE KICKOFF', 3, '#ffd000'); } catch (e) { }
  return ret;
};

// ---------------------------------------------------------------------
// home page: CFP RANKINGS replace TOP 10 after week 9, plus Heisman watch,
// the latest gift suite and the spring-game button
// ---------------------------------------------------------------------
function x94RankPanel(W) {
  const reveal = !(W.phase === 'regular' && W.week < 9);
  const R = x30Ranks(W), list = reveal ? R.slice(0, 12) : R.slice(0, 10);
  const rows = list.map((t, i) => `<div class="small ${t.id === W.user ? 'y' : ''}">${i + 1}. ${teamChip(t)} ${esc(t.city)} ${t.w}-${t.l}</div>`).join('');
  const C = x94Cand(W).slice(0, 3);
  const watch = C.length ? '<div class="small muted">HEISMAN WATCH</div>' + C.map((c, i) => `<div class="small">${i + 1}. <b class="${c.t.id === W.user ? 'y' : ''}">${esc(c.p.fn)} ${esc(c.p.ln)}</b> · ${c.p.pos} · ${esc(c.t.abbr)}</div>`).join('') : '';
  const h = W.x94heisman && W.x94heisman.year === W.year ? `<div class="small y"><b>HEISMAN:</b> ${esc(W.x94heisman.n)} (${esc(W.x94heisman.t)})</div>` : '';
  const gift = W.x94gift && W.x94gift.year === W.year ? `<div class="small muted">BOWL GIFTS: ${esc(W.x94gift.items.join(', '))}</div>` : '';
  const spring = (W.phase === 'done' || W.phase === 'off') ? `<div class="panel"><h3>SPRING PRACTICE</h3><p class="small muted">Get one more look at the roster before next season.</p><div class="center"><button class="btn xs" data-act="x94Spring">PLAY THE SPRING GAME ▶</button></div></div>` : '';
  return `${spring}<div class="panel"><h3>${reveal ? 'CFP RANKINGS' : 'TOP 10'}</h3>${rows}${watch}${h}${gift}</div>`;
}
const _x94Home = x30HomeHtml;
x30HomeHtml = function (W) {
  const h = _x94Home.apply(this, arguments);
  try {
    if (!W) return h;
    return h.replace(/<div class="panel"><h3>TOP 10<\/h3>[\s\S]*$/, x94RankPanel(W) + '</div></div>');
  } catch (e) { console.warn('x94 home', e); return h; }
};

// ---------------------------------------------------------------------
// spring game: an exhibition that can reveal a spring standout
// ---------------------------------------------------------------------
function x94Spring() {
  const W = X30UI.W;
  if (!W || X30UI.mode !== 'coach') return;
  const u = x30User(W), others = W.schools.filter(t => t.id !== W.user);
  const opp = others[Math.floor(Math.random() * others.length)];
  closeModal();
  startMatch({
    home: u, away: opp, userSide: 'home', qlen: 120, difficulty: W.diff || 0, exhibition: true, x30: true,
    homeOff: u.offPB, homeDef: u.defPB, awayOff: opp.offPB, awayDef: opp.defPB, light: 'day',
    onEnd: (res) => {
      try {
        const won = res.home > res.away, hs = Math.max(res.home, res.away), as = Math.min(res.home, res.away);
        let msg = '';
        const sk = u.roster.filter(p => p.cls < 3 && ['QB', 'RB', 'WR', 'TE', 'LB', 'CB', 'S', 'DE', 'DT'].indexOf(p.pos) >= 0);
        if (won && sk.length) {
          const p = sk[Math.floor(Math.random() * sk.length)];
          p.ovr = Math.min(99, p.ovr + 1);
          msg = `SPRING STANDOUT: ${p.fn} ${p.ln} (+1 OVR)`;
        }
        W.news.unshift(`SPRING GAME: ${won ? 'WIN' : 'LOSS'} ${hs}-${as} vs ${opp.abbr}.${msg ? ' ' + msg + '.' : ''}`);
        x30Save();
        setTimeout(() => { try { toast(`SPRING GAME · ${won ? 'WIN' : 'LOSS'} ${hs}-${as}${msg ? ' · ' + msg : ''}`, !won); } catch (e) { } }, 300);
      } catch (e) { console.warn('x94 spring end', e); }
    },
  });
}
document.addEventListener('click', (e) => {
  const b = e.target && e.target.closest && e.target.closest('[data-act="x94Spring"]');
  if (!b) return;
  e.preventDefault();
  try { x94Spring(); } catch (err) { console.warn('x94 spring', err); }
}, true);

// ---------------------------------------------------------------------
// css
// ---------------------------------------------------------------------
try {
  const st = document.createElement('style');
  st.textContent = '.x94sd{color:#9fd8ff;margin:3px 0}';
  document.head.appendChild(st);
} catch (e) { }
