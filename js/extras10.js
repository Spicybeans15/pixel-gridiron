// =====================================================================
// EXTRAS 10: All-Star Weekend, watch any game + live league scores, league share
// codes, the head coach skill tree, dynasty storylines and draft-day trades
// =====================================================================
const x10Save = () => { try { saveLeague(); } catch (e) { } };
function x10S() {
  const L = window.LEAGUE;
  const S = L.x10 || (L.x10 = {});
  S.coach = S.coach || { xp: 0, lvl: 1, pts: 0, perks: [], log: [] };
  S.asw = S.asw || {}; S.stories = S.stories || [];
  return S;
}
function x10Mail() { try { if (typeof x7Mail === 'function') x7Mail.apply(null, arguments); } catch (e) { } }
function x10Wk() { try { return x7Wk(); } catch (e) { return ''; } }
function x10Fans(d) { try { const u = userTeam(); if (u.fans != null) u.fans = clamp(u.fans + d, 0, 100); } catch (e) { } }
function x10Post(kind, txt, mood) { try { if (typeof x6Post === 'function') x6Post(kind, txt, mood); } catch (e) { } }

// =====================================================================
// 1. WATCH MODE: CPU vs CPU on the field (used by watch-any-game and the All-Star Game)
// =====================================================================
let X10W = null; // { stash: the league while the match runs }
function x10Play(home, away, o) {
  const L = window.LEAGUE, st = (L && L.settings) || {};
  SFX.init(); closeModal();
  X10W = { stash: L };
  window.LEAGUE = null; // keep franchise-only game hooks out of exhibition-style matches
  const cfg = {
    home, away, userSide: o.userSide || 'home', qlen: o.qlen || st.qlen || 180, difficulty: o.watch ? 0 : (st.diff || 0),
    playoff: !!o.playoff, title: !!o.title, x10: true, x10watch: !!o.watch,
    homeOff: home.offPB, homeDef: home.defPB, awayOff: away.offPB, awayDef: away.defPB,
  };
  cfg.onEnd = (res) => { x10Restore(); try { if (o.onEnd) o.onEnd(res); } catch (e) { console.warn(e); } x10Save(); Hub.show(); };
  try { startMatch(cfg); } catch (e) { x10Restore(); Hub.show(); toast('That game could not start.', true); console.warn(e); return; }
  if (o.watch) { M.watch = true; M.T.home.isUser = false; M.T.away.isUser = false; M._xEnded = true; M.wSpd = 1; }
  x10Bar();
}
function x10Restore() { if (X10W) { window.LEAGUE = X10W.stash; X10W = null; } }
function x10Leave() {
  try { stopMatch(); } catch (e) { }
  $('#final').classList.remove('on'); $('#pauseOv').classList.remove('on');
  x10Restore();
  if (window.LEAGUE) Hub.show(); else showTitle();
}
// the CPU calls both sides' plays while you watch
const _x10Upd = update;
update = function (dt) {
  if (M && M.watch && !M.paused) {
    if (M.phase === 'playcall') {
      M.wW = (M.wW == null ? 0.9 : M.wW) - dt;
      if (M.wW <= 0) {
        M.wW = null;
        if (M.down === 4 && !M.twoPt) { const d = cpuFourthDown(); if (d !== 'go') { startKick(d); return; } }
        if (cpuShouldKneel()) { doKneel(); return; }
        setupPlay(cpuOffPlay(), cpuDefPlay()); return;
      }
    }
    for (let i = 1; i < (M.wSpd || 1) && M.phase !== 'final' && M.phase !== 'playcall'; i++) _x10Upd(dt);
  }
  const r = _x10Upd(dt);
  if (M && M.x10tick && M.x10q !== Math.min(M.qtr, 5) + (M.phase === 'final' ? 10 : 0)) { M.x10q = Math.min(M.qtr, 5) + (M.phase === 'final' ? 10 : 0); x10Ticker(); }
  return r;
};
function x10Bar() {
  let bar = $('#x10bar');
  if (!bar) { const h = $('#hint'); if (!h) return; h.insertAdjacentHTML('afterend', '<div id="x10bar" class="x10bar"></div>'); bar = $('#x10bar'); }
  if (!M || !M.opts.x10) { bar.classList.remove('on'); bar.innerHTML = ''; return; }
  const sp = M.wSpd || 1;
  bar.innerHTML = M.watch
    ? `<b>WATCHING</b><span>SPEED</span>${[1, 2, 4].map(n => `<button class="btn xs ${sp === n ? 'on' : ''}" data-act="x10Spd" data-n="${n}">${n}X</button>`).join('')}<button class="btn xs" data-act="x10SimEnd">SIM TO END</button><button class="btn xs" data-act="x10Leave">LEAVE GAME</button>`
    : `<b>${esc(M.opts.title ? 'CHAMPIONSHIP' : 'ALL-STAR GAME')}</b><button class="btn xs" data-act="x10SimEnd">SIM TO END</button><button class="btn xs" data-act="x10Leave">LEAVE GAME</button>`;
  bar.classList.add('on');
}
const _x10Pause = GameUI.pause;
GameUI.pause = function (on) {
  _x10Pause.apply(this, arguments);
  if (!M || !M.opts.x10) return;
  const box = $('#pauseOv .center'); if (!box) return;
  box.querySelectorAll('[data-act="quitGame"],[data-act="simToEnd"]').forEach(b => b.remove());
  box.insertAdjacentHTML('beforeend', '<button class="btn" data-act="x10SimEnd">SIM REST OF GAME</button><button class="btn" data-act="x10Leave">LEAVE GAME</button>');
};
const _x10Final = GameUI.showFinal;
GameUI.showFinal = function () {
  _x10Final.apply(this, arguments);
  if (M && M.x10tick) { M.x10q = 14; x10Ticker(); }
  if (!M || !M.opts.x10) return;
  const f = $('#final');
  const h2 = f.querySelector('h2'); if (h2 && M.watch) { h2.textContent = 'FINAL'; h2.className = ''; }
  const c = f.querySelectorAll('.center'); const last = c[c.length - 1];
  if (last) last.innerHTML = '<button class="btn" data-act="boxScore">BOX SCORE</button><button class="btn big" data-act="finishGame">CONTINUE ▶</button>';
  const bar = $('#x10bar'); if (bar) bar.classList.remove('on');
};
// a run that never got handed off (the QB went down holding the ball) is the QB's carry
const _x10Log = logPlay;
logPlay = function (P, r, pre) {
  try { if (P && !P.carrier && !P.turnover && P.qb && M.ball && M.ball.holder === P.qb && r.kind !== 'inc') P.carrier = P.qb; } catch (e) { }
  return _x10Log.apply(this, arguments);
};
const _x10Open = GameUI.open;
GameUI.open = function () { _x10Open.apply(this, arguments); const bar = $('#x10bar'); if (bar) bar.classList.remove('on'); const tk = $('#x10tick'); if (tk) tk.remove(); };

// =====================================================================
// 2. AROUND THE LEAGUE: watch any game, live scores during your game
// =====================================================================
function x10Games() {
  const L = LEAGUE;
  if (L.phase === 'regular') return (L.schedule && L.schedule[L.week - 1]) || [];
  if (L.phase === 'playoffs' && L.playoffs) return L.playoffs.games;
  return [];
}
function x10WeekKey() { const L = LEAGUE; return L.season + '-' + L.phase + '-' + (L.phase === 'playoffs' ? L.playoffs.round : L.week); }
function x10Split(n) {
  const q = [0, 0, 0, 0]; let r = n;
  while (r > 0) {
    const c = r >= 7 && rnd() < 0.6 ? 7 : r >= 3 ? 3 : r;
    const a = Math.floor(rnd() * 4), b = Math.floor(rnd() * 4); // spread the scoring: the emptier of two random quarters
    q[q[a] <= q[b] ? a : b] += c; r -= c;
  }
  return q;
}
// the other games of the week are played alongside yours, so their scores can tick in quarter by quarter
function x10PreSim() {
  const L = LEAGUE, S = x10S(), key = x10WeekKey();
  if (S.pre && S.pre.k === key) return;
  const g = {}, po = L.phase === 'playoffs';
  x10Games().forEach((x, i) => {
    if (x.played || x.h === L.user || x.a === L.user) return;
    const r = simGame(L.teams[x.h], L.teams[x.a], po);
    g[i] = { hs: r.hs, as: r.as, qh: x10Split(r.hs), qa: x10Split(r.as) };
  });
  S.pre = { k: key, g };
}
function x10Ticker() {
  const S = window.LEAGUE && LEAGUE.x10; if (!M || !S || !S.pre) return;
  const fin = M.phase === 'final', done = fin ? 4 : clamp(M.qtr - 1, 0, 4);
  const gs = x10Games(), L = LEAGUE;
  const parts = Object.keys(S.pre.g).map(i => {
    const r = S.pre.g[i], g = gs[i]; if (!g) return '';
    const hs = fin ? r.hs : r.qh.slice(0, done).reduce((a, b) => a + b, 0), as = fin ? r.as : r.qa.slice(0, done).reduce((a, b) => a + b, 0);
    return `<span>${esc(L.teams[g.a].abbr)} ${as} · ${esc(L.teams[g.h].abbr)} ${hs}</span>`;
  }).filter(Boolean);
  if (!parts.length) return;
  let el = $('#x10tick');
  if (!el) { const hud = $('#hud'); if (!hud) return; hud.insertAdjacentHTML('afterend', '<div id="x10tick" class="x10tick"></div>'); el = $('#x10tick'); }
  const when = fin ? 'FINAL' : done === 0 ? 'KICKOFF' : done >= 4 ? 'LATE' : `END OF Q${done}`;
  el.innerHTML = `<b>AROUND THE LEAGUE · ${when}</b><div class="mq"><div>${parts.join('')}${parts.join('')}</div></div>`;
}
const _x10PFG = playFranchiseGame;
playFranchiseGame = function () {
  try { x10PreSim(); } catch (e) { console.warn(e); }
  _x10PFG.apply(this, arguments);
  try { if (M && M.opts.franchise) { M.x10tick = true; M.x10q = -1; } } catch (e) { }
};
const _x10SRW = simRestOfWeek;
simRestOfWeek = function () {
  try {
    const L = LEAGUE, S = x10S();
    if (S.pre && S.pre.k === x10WeekKey()) { const gs = L.schedule[L.week - 1]; for (const i in S.pre.g) { const g = gs[i], r = S.pre.g[i]; if (g && !g.played) applyResult(g, r.hs, r.as); } }
    S.pre = null;
  } catch (e) { console.warn(e); }
  return _x10SRW.apply(this, arguments);
};
function x10WatchGame(i) {
  const L = LEAGUE, g = x10Games()[i];
  if (!g || g.played) return toast('That game is already final.', true);
  const po = L.phase === 'playoffs', round = po ? L.playoffs.round : null;
  const h = L.teams[g.h], a = L.teams[g.a];
  x10Play(h, a, {
    watch: true, playoff: po, title: po && round === 3,
    onEnd: (res) => {
      const L2 = LEAGUE; if (g.played) return;
      let hs = res.home, as = res.away;
      if (po) { if (hs === as) { if (rnd() < 0.5) hs += 3; else as += 3; } g.hs = hs; g.as = as; g.played = true; }
      else {
        for (const id in res.stats) {
          const s = res.stats[id]; if (!s.p || s.p._filler) continue;
          s.p.stats = s.p.stats || {}; for (const k in s) if (k !== 'p' && k !== 'tm') s.p.stats[k] = (s.p.stats[k] || 0) + s[k];
        }
        for (const t of [h, a]) for (const pos of POS_LIST) for (const p of depth(t, pos).slice(0, STARTERS[pos])) addPS(p, 'gp', 1);
        applyResult(g, hs, as);
      }
      for (const x of res.injuries || []) { try { injurePlayer(x.side === 'home' ? h : a, x.p, x.inj, true); } catch (e) { } }
      const S = x10S(); if (S.pre && S.pre.g) delete S.pre.g[i];
      L2.news.unshift(`FINAL (watched): ${a.abbr} ${as} @ ${h.abbr} ${hs}${po ? ' · ' + PO_ROUNDS[round] : ''}.`);
      toast(`Final: ${a.abbr} ${as} @ ${h.abbr} ${hs}`);
      Hub.tab = 'schedule';
    },
  });
}
function x10AroundHtml(full) {
  const L = LEAGUE, gs = x10Games();
  if (!gs.length) return '';
  let list = gs.map((g, i) => ({ g, i })).filter(x => x.g.h !== L.user && x.g.a !== L.user);
  const ovr = x => teamRatings(L.teams[x.g.h]).ovr + teamRatings(L.teams[x.g.a]).ovr;
  if (!full) list = list.filter(x => !x.g.played).sort((a, b) => ovr(b) - ovr(a)).slice(0, 3);
  if (!list.length) return '';
  const label = L.phase === 'regular' ? `WEEK ${L.week}` : PO_ROUNDS[L.playoffs.round].toUpperCase();
  const row = ({ g, i }) => {
    const h = L.teams[g.h], a = L.teams[g.a];
    return `<div class="x10g">${teamChip(a)} <small>${record(a)}</small><span class="muted">@</span>${teamChip(h)} <small>${record(h)}</small>
      ${g.played ? `<b>${g.as}-${g.hs}</b>` : `<button class="btn xs" data-act="x10WatchG" data-i="${i}">WATCH ▶</button>`}</div>`;
  };
  return `<div class="panel x10around"><h3>AROUND THE LEAGUE · ${label}</h3>${list.map(row).join('')}
    <p class="small muted">${full ? 'Watch any game on the field: the CPU plays both sides. The result counts.' : 'Big matchups this week. Watch one on the field, or see every game in SCHEDULE.'}${full ? '' : ' <span class="link" data-act="tab" data-tab="schedule">ALL GAMES ▶</span>'}</p></div>`;
}

// =====================================================================
// 3. ALL-STAR WEEKEND (after week 9): rosters, Skills Challenge and the All-Star Game
// =====================================================================
const X10_ASROS = { QB: 3, RB: 3, WR: 5, TE: 2, OL: 8, DL: 7, LB: 5, CB: 5, S: 4, K: 1, P: 1 };
function x10AS() { const L = window.LEAGUE; return L && L.x10 && L.x10.asw ? L.x10.asw[L.season] : null; }
function x10ASScore(x) { const s = x.p.stats || {}; return x.p.ovr + Math.min(10, (offScore(s) + defScore(s) * 1.4) / 22) + (s.fgm || 0) * 0.15; }
function x10MakeAllStars() {
  const L = LEAGUE, S = x10S();
  if (S.asw[L.season]) return;
  const all = leaguePlayers().filter(x => !x.p.onPS && !x.p.inj);
  const r = [[], []];
  for (let c = 0; c < 2; c++) for (const pos of POS_LIST)
    r[c].push(...all.filter(x => x.t.conf === c && x.p.pos === pos).sort((a, b) => x10ASScore(b) - x10ASScore(a)).slice(0, X10_ASROS[pos]).map(x => x.p.id));
  for (const k of Object.keys(S.asw)) if (+k < L.season - 1) delete S.asw[k];
  S.asw[L.season] = { r, game: null, skills: null };
  const u = userTeam();
  const mine = r[0].concat(r[1]).map(id => findPlayer(id)).filter(f => f && f.t && f.t.id === L.user).map(f => f.p);
  for (const p of r[0].concat(r[1]).map(id => findPlayer(id)).filter(Boolean).map(f => f.p)) p.x10as = (p.x10as || 0) + 1;
  for (const p of mine) { ensureMor(p); p.mor = Math.min(100, p.mor + 4); }
  L.news.unshift(`ALL-STAR WEEKEND: ${mine.length} of your players made the ${CONFS[u.conf]} All-Stars${mine.length ? ': ' + mine.map(p => p.pos + ' ' + pname(p)).join(', ') : ''}.`);
  x10Mail(`asw-${L.season}`, 'LEAGUE OFFICE', `All-Star Weekend: ${mine.length} of your players selected`,
    `The best players in each conference meet at the break. First the SKILLS CHALLENGE (QB accuracy, the 40-yard dash and the longest field goal), then the ALL-STAR GAME. Play it yourself as the ${CONFS[u.conf]} All-Stars, watch it, or sim it. It doesn't count in the standings.`,
    [{ l: 'ALL-STAR WEEKEND', act: 'tab', tab: 'allstar' }], 2);
  if (mine.length) x10Post('W', `${mine.length} ALL-STARS on our team?! Respect the ${u.abbr}!`, 1);
  x10StoryEvent('allstar', mine);
}
function x10ASTeam(c) {
  const L = LEAGUE, A = x10AS();
  const roster = A.r[c].map(id => findPlayer(id)).filter(f => f && f.t).map(f => f.p);
  const pool = leaguePlayers().filter(x => x.t.conf === c && !x.p.onPS && !roster.includes(x.p)).sort((a, b) => b.p.ovr - a.p.ovr);
  for (const pos of POS_LIST) {
    let have = roster.filter(p => p.pos === pos).length;
    for (const x of pool) { if (have >= Math.max(STARTERS[pos], 1) + (pos === 'K' || pos === 'P' ? 0 : 1)) break; if (x.p.pos === pos && !x.p.inj) { roster.push(x.p); have++; } }
  }
  const best = standingsSort(L.teams.filter(t => t.conf === c))[0];
  const col = c === 0 ? ['#1c4fd6', '#ffffff'] : ['#c8102e', '#ffffff'];
  return { id: 90 + c, city: CONFS[c].toUpperCase(), name: 'ALL-STARS', abbr: c === 0 ? 'LIB' : 'FRO', c1: col[0], c2: col[1], conf: c, div: 0, roster, coaches: best.coaches, offPB: best.offPB, defPB: best.defPB, w: 0, l: 0, t: 0, pf: 0, pa: 0, deadCap: 0, coachDead: 0, streak: '', x10star: true };
}
function x10ASMvp(res, winSide, teams) {
  const win = teams[winSide === 'home' ? 0 : 1];
  if (res && res.stats) {
    const best = Object.values(res.stats).filter(s => s.p && win.roster.includes(s.p)).map(s => ({ p: s.p, v: offScore(s) + defScore(s) * 1.3 })).sort((a, b) => b.v - a.v)[0];
    if (best) return { id: best.p.id, n: pname(best.p), pos: best.p.pos };
  }
  const p = win.roster.filter(p => ['QB', 'RB', 'WR', 'DL', 'CB'].includes(p.pos)).sort((a, b) => b.ovr - a.ovr + (rnd() - 0.5) * 8)[0];
  return p ? { id: p.id, n: pname(p), pos: p.pos } : null;
}
function x10ASGame(mode) {
  const L = LEAGUE, A = x10AS(), u = userTeam();
  if (!A || A.game) return;
  const teams = [x10ASTeam(0), x10ASTeam(1)];
  const done = (hs, as, res) => {
    const L2 = LEAGUE, A2 = x10AS(); if (!A2 || A2.game) return;
    const winSide = hs > as ? 'home' : 'away', mvp = x10ASMvp(res, winSide, teams), winConf = hs > as ? 0 : 1;
    A2.game = { hs, as, mvp, how: mode };
    L2.news.unshift(`ALL-STAR GAME: ${CONFS[1]} ${as}, ${CONFS[0]} ${hs}. MVP: ${mvp ? mvp.pos + ' ' + mvp.n : '—'}.`);
    if (winConf === u.conf) { x10XP(80, 'Your conference won the All-Star Game'); x10Fans(1); }
    if (mvp) { const f = findPlayer(mvp.id); if (f && f.t && f.t.id === L2.user) { f.p.mor = Math.min(100, (f.p.mor || 60) + 6); x10Post('W', `${mvp.n} is the ALL-STAR GAME MVP! Our guy!`, 1); } }
  };
  if (mode === 'sim') {
    const r = simGame(teams[0], teams[1], true, true);
    done(r.hs, r.as, null); x10Save(); Hub.render(); toast(`All-Star Game: ${CONFS[1]} ${r.as}, ${CONFS[0]} ${r.hs}`);
    return;
  }
  x10Play(teams[0], teams[1], {
    watch: mode === 'watch', userSide: u.conf === 0 ? 'home' : 'away', qlen: Math.min((L.settings && L.settings.qlen) || 180, 180),
    onEnd: (res) => { let hs = res.home, as = res.away; if (hs === as) { if (rnd() < 0.5) hs += 3; else as += 3; } done(hs, as, res); Hub.tab = 'allstar'; },
  });
}
// --- Skills Challenge ---
function x10Ent(x) { return { id: x.p.id, n: pname(x.p), pos: x.p.pos, tm: x.t ? x.t.abbr : 'FA', tid: x.t ? x.t.id : -1 }; }
function x10RunSkills(silent) {
  const L = LEAGUE, A = x10AS(); if (!A || A.skills) return;
  const pool = A.r[0].concat(A.r[1]).map(id => findPlayer(id)).filter(f => f && f.t).map(f => ({ p: f.p, t: f.t }));
  // QB accuracy: 8 targets from 10 to 45 yards, deeper targets are worth more
  const qb = pool.filter(x => x.p.pos === 'QB').sort((a, b) => (b.p.a.tha + b.p.a.thp * 0.3) - (a.p.a.tha + a.p.a.thp * 0.3)).slice(0, 4).map(x => {
    let v = 0; const line = [];
    for (const [d, pts] of [[10, 1], [10, 1], [20, 2], [20, 2], [30, 3], [30, 3], [40, 3], [45, 3]]) {
      const pr = clamp(0.5 + (x.p.a.tha - 70) * 0.018 + (x.p.a.thp - 70) * 0.004 * (d / 15) - d * 0.009, 0.08, 0.95);
      const hit = rnd() < pr; if (hit) v += pts; line.push(hit ? '✓' : '✕');
    }
    return Object.assign(x10Ent(x), { v, line: line.join(' '), tb: x.p.a.tha });
  }).sort((a, b) => b.v - a.v || b.tb - a.tb);
  // 40-yard dash
  const dash = pool.filter(x => ['RB', 'WR', 'CB', 'S'].includes(x.p.pos)).sort((a, b) => b.p.a.spd - a.p.a.spd).slice(0, 6).map(x =>
    Object.assign(x10Ent(x), { v: +(4.24 + (99 - x.p.a.spd) * 0.022 + (99 - x.p.a.agi) * 0.004 + gauss() * 0.045).toFixed(2) })).sort((a, b) => a.v - b.v);
  // longest field goal: the best legs in the league, 2 misses and you're out
  const ks = leaguePlayers().filter(x => x.p.pos === 'K').sort((a, b) => (b.p.a.kpw + b.p.a.kac * 0.5) - (a.p.a.kpw + a.p.a.kac * 0.5)).slice(0, 4);
  const fg = ks.map(x => {
    let best = 0, miss = 0, d = 45; const line = [];
    while (miss < 2 && d <= 72) { const ok = rnd() < fgProb(d, x.p.a.kac, x.p.a.kpw); if (ok) best = d; else miss++; line.push(d + (ok ? '✓' : '✕')); d += 3; }
    return Object.assign(x10Ent(x), { v: best, line: line.join(' ') });
  }).sort((a, b) => b.v - a.v);
  A.skills = { qb, dash, fg };
  const u = userTeam();
  for (const [ev, list, unit] of [['QB ACCURACY', qb, ' PTS'], ['40-YARD DASH', dash, 's'], ['LONGEST FIELD GOAL', fg, ' YDS']]) {
    const w = list[0]; if (!w) continue;
    L.news.unshift(`SKILLS CHALLENGE · ${ev}: ${w.pos} ${w.n} (${w.tm}) wins with ${w.v}${unit}.`);
    if (w.tid === L.user) {
      const f = findPlayer(w.id); if (f) { f.p.sp = (f.p.sp || 0) + 1; ensureMor(f.p); f.p.mor = Math.min(100, f.p.mor + 5); }
      x10XP(40, `${w.n} won the ${ev}`); x10Fans(1);
      x10Post('W', `${w.n} just won the ${ev}! Best in the league!`, 1);
    }
  }
  x10Save();
  if (!silent) x10SkillsModal();
}
function x10SkillsModal() {
  const A = x10AS(); if (!A || !A.skills) return;
  const L = LEAGUE;
  const tbl = (title, list, fmt, sub) => `<div class="x10sk"><h3>${title}</h3><small class="muted">${sub}</small><table class="tbl x10rev">${list.map((x, i) =>
    `<tr style="animation-delay:${0.15 + i * 0.35}s" class="${x.tid === L.user ? 'me' : ''}"><td>${i === 0 ? '<b class="x10crown">1ST</b>' : i + 1}</td><td>${x.pos} ${esc(x.n)} <small>${esc(x.tm)}</small></td><td><b>${fmt(x)}</b></td><td class="small muted">${esc(x.line || '')}</td></tr>`).join('')}</table></div>`;
  modal(`<h2>ALL-STAR SKILLS CHALLENGE</h2>
    ${tbl('QB ACCURACY', A.skills.qb, x => x.v + ' PTS', '8 targets from 10 to 45 yards. Deep targets are worth 3.')}
    ${tbl('40-YARD DASH', A.skills.dash, x => x.v.toFixed(2) + 's', 'The fastest All-Stars race the clock.')}
    ${tbl('LONGEST FIELD GOAL', A.skills.fg, x => x.v ? x.v + ' YDS' : 'NO MAKE', 'Starts at 45 yards, +3 each make. Two misses and you are out.')}
    <p class="small muted">Winners from your team earn a skill point, a morale boost and coach XP.</p>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
Hub.r_allstar = function () {
  const L = LEAGUE, A = x10AS(), u = userTeam();
  if (!A) return `<div class="panel"><h3>ALL-STAR WEEKEND</h3><p class="muted">All-Star Weekend comes after week 9. The best players in each conference are picked by rating and stats, then compete in the Skills Challenge and the All-Star Game.</p></div>`;
  const side = (c) => {
    const ps = A.r[c].map(id => findPlayer(id)).filter(Boolean);
    return `<div class="panel x10asr" style="--c:${c === 0 ? '#1c4fd6' : '#c8102e'}"><h3>${CONFS[c].toUpperCase()} ALL-STARS${c === u.conf ? ' <span class="badge g">YOUR CONFERENCE</span>' : ''}</h3>
      ${POS_LIST.map(pos => { const g = ps.filter(f => f.p.pos === pos); return g.length ? `<p class="small"><b class="x10pos">${pos}</b> ${g.map(f => `<span class="link ${f.t && f.t.id === L.user ? 'pos' : ''}" data-act="player" data-id="${f.p.id}">${esc(pname(f.p))} <small>${f.t ? esc(f.t.abbr) : 'FA'} ${f.p.ovr}</small></span>`).join(' · ')}</p>` : ''; }).join('')}</div>`;
  };
  const mine = A.r[0].concat(A.r[1]).map(id => findPlayer(id)).filter(f => f && f.t && f.t.id === L.user).length;
  const G = A.game, K = A.skills;
  const game = G ? `<p class="x10final">${CONFS[1].toUpperCase()} <b>${G.as}</b> · ${CONFS[0].toUpperCase()} <b>${G.hs}</b></p><p class="small">MVP: <b>${G.mvp ? esc(G.mvp.pos + ' ' + G.mvp.n) : '—'}</b></p>`
    : L.phase !== 'regular' ? '<p class="muted">The break is over.</p>'
    : `<div class="ng-btns"><button class="btn big" data-act="x10ASG" data-m="play">PLAY AS ${esc(CONFS[u.conf].toUpperCase())} ▶</button><button class="btn" data-act="x10ASG" data-m="watch">WATCH</button><button class="btn" data-act="x10ASG" data-m="sim">SIM</button></div>`;
  const skills = K ? `${[['QB ACCURACY', K.qb, ' PTS'], ['40-YARD DASH', K.dash, 's'], ['LONGEST FG', K.fg, ' YDS']].map(([n, l, un]) => l[0] ? `<p class="small"><b>${n}:</b> ${esc(l[0].pos + ' ' + l[0].n)} <small>${esc(l[0].tm)}</small> · ${l[0].v}${un}</p>` : '').join('')}<button class="btn xs" data-act="x10Skills">FULL RESULTS</button>`
    : `<p class="small">QB Accuracy · 40-Yard Dash · Longest Field Goal</p><button class="btn" data-act="x10Skills">RUN THE SKILLS CHALLENGE ▶</button>`;
  return `<div class="x10ashead"><h2>★ ${L.season} ALL-STAR WEEKEND ★</h2><p class="small">${mine} of your players were selected. All-Star games don't count in the standings or stats.</p></div>
    <div class="homegrid"><div><div class="panel"><h3>SKILLS CHALLENGE</h3>${skills}</div>${side(0)}</div>
    <div><div class="panel"><h3>ALL-STAR GAME</h3>${game}</div>${side(1)}</div></div>`;
};

// =====================================================================
// 4. HEAD COACH SKILL TREE
// =====================================================================
const X10_PERKS = {
  o1: { b: 'o', tier: 1, n: 'QB GURU', d: 'QB accuracy +3 on the field. Your QBs progress faster.', mod: { acc: 3, qbprog: 1 } },
  o2: { b: 'o', tier: 2, n: 'GROUND GAME', d: 'Run blocking +3, ball carrier elusiveness +2.', mod: { rblk: 3, elu: 2 } },
  o3: { b: 'o', tier: 3, n: 'AIR RAID', d: 'Catching +3, pass blocking +3, receivers run 2% faster.', mod: { cth: 3, blk: 3, rspd: 0.02 } },
  o4: { b: 'o', tier: 4, n: 'OFFENSIVE GENIUS', d: '+2.5 offense in simmed games. Accuracy and catching +2.', mod: { simOff: 2.5, acc: 2, cth: 2 } },
  d1: { b: 'd', tier: 1, n: 'PASS RUSH GURU', d: 'Pass rush +3. More sacks and hurries.', mod: { prs: 3 } },
  d2: { b: 'd', tier: 2, n: 'BALL HAWKS', d: 'Coverage +3 and +20% interceptions on contested throws.', mod: { cov: 3, int: 0.2 } },
  d3: { b: 'd', tier: 3, n: 'SURE TACKLERS', d: 'Tackling +4. Blitzers get home 4% faster.', mod: { tck: 4, blitz: 0.04 } },
  d4: { b: 'd', tier: 4, n: 'DEFENSIVE MASTERMIND', d: '+2.5 defense in simmed games. Pass rush and coverage +2.', mod: { simDef: 2.5, prs: 2, cov: 2 } },
  m1: { b: 'm', tier: 1, n: "PLAYERS' FAVORITE", d: 'Extension asks are 4% lower. Players want to stay.', mod: { extDisc: 0.04 } },
  m2: { b: 'm', tier: 2, n: 'THE CLOSER', d: 'Free agents ask you for 5% less.', mod: { faAppeal: 0.05 } },
  m3: { b: 'm', tier: 3, n: 'DEVELOPMENT GURU', d: 'Young players +1 progression, veterans decline 1 point slower.', mod: { youth: 1, vet: 1 } },
  m4: { b: 'm', tier: 4, n: 'CHALLENGE MASTER', d: 'A 3rd challenge flag in every game, kick accuracy +3, +1 in simmed games.', mod: { kick: 3, sim: 1 } },
};
const X10_TIER_LV = [0, 1, 3, 5, 7];
const X10_BRANCH = [['o', 'OFFENSE', 'Scheme your way to points.'], ['d', 'DEFENSE', 'Turn the defense into a wall.'], ['m', 'HEAD OF FOOTBALL', 'Contracts, development and game management.']];
function x10Need(lvl) { return 400 + lvl * 200; }
function x10Has(k) { const L = window.LEAGUE || (X10W && X10W.stash); return !!(L && L.x10 && L.x10.coach && L.x10.coach.perks.includes(k)); }
function x10XP(n, why) {
  const L = window.LEAGUE; if (!L || !L.teams) return;
  const C = x10S().coach;
  C.xp += n;
  C.log.unshift({ s: L.season, wk: x10Wk(), v: n, why }); C.log.length = Math.min(C.log.length, 14);
  while (C.xp >= x10Need(C.lvl)) {
    C.xp -= x10Need(C.lvl); C.lvl++; C.pts++;
    L.news.unshift(`COACH LEVEL UP! You reached level ${C.lvl} and earned a skill point.`);
    x10Mail(`clv-${C.lvl}`, 'FRONT OFFICE', `Coach level ${C.lvl}: you earned a skill point`, 'Unlock a perk in FRONT OFFICE > COACHING TRAITS. Higher tiers open up as you level up.', [{ l: 'COACHING TRAITS', act: 'tab', tab: 'coach' }], 1);
    window._x10Lv = C.lvl;
  }
}
function x10Unlock(k) {
  const C = x10S().coach, P = X10_PERKS[k];
  if (!P || C.perks.includes(k)) return;
  const prev = Object.keys(X10_PERKS).find(j => X10_PERKS[j].b === P.b && X10_PERKS[j].tier === P.tier - 1);
  if (C.pts < 1) return toast('No skill points. Win games to earn coach XP.', true);
  if (C.lvl < X10_TIER_LV[P.tier]) return toast(`Reach coach level ${X10_TIER_LV[P.tier]} first.`, true);
  if (prev && !C.perks.includes(prev)) return toast(`Unlock ${X10_PERKS[prev].n} first.`, true);
  C.perks.push(k); C.pts--;
  x10Save(); SFX.init(); SFX.td(); toast(`Unlocked ${P.n}!`); Hub.render();
}
const _x10Mods = getMods;
getMods = function (team) {
  const m = _x10Mods.apply(this, arguments);
  try {
    const L = window.LEAGUE || (X10W && X10W.stash);
    if (L && L.x10 && L.x10.coach && team && !team.x10star && L.teams && L.teams[L.user] === team)
      for (const k of L.x10.coach.perks) { const P = X10_PERKS[k]; if (P) for (const j in P.mod) m[j] = round2((m[j] || 0) + P.mod[j]); }
  } catch (e) { }
  return m;
};
const _x10SM = startMatch;
startMatch = function (opts) {
  const r = _x10SM.apply(this, arguments);
  try { if (M && opts && opts.franchise && x10Has('m4')) M.xChalLeft = 3; } catch (e) { }
  return r;
};
function x10FoNav(tab) {
  const L = LEAGUE, foTabs = [['front', 'COACHING STAFF'], ['contracts', 'CONTRACTS'], ['dev', 'DEVELOPMENT'], ['trade', 'TRADE HUB'], ['scout', L.phase === 'draft' ? 'DRAFT ROOM' : 'SCOUTING'], ['playbook', 'PLAYBOOK']];
  return `<div class="fonav">${foTabs.map(([k, n]) => `<button class="pchip ${tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${n}</button>`).join('')}</div>`;
}
Hub.r_coach = function () {
  const C = x10S().coach, need = x10Need(C.lvl);
  const node = (k) => {
    const P = X10_PERKS[k], own = C.perks.includes(k);
    const prev = Object.keys(X10_PERKS).find(j => X10_PERKS[j].b === P.b && X10_PERKS[j].tier === P.tier - 1);
    const lvOK = C.lvl >= X10_TIER_LV[P.tier], prevOK = !prev || C.perks.includes(prev), can = !own && lvOK && prevOK && C.pts > 0;
    return `<div class="x10perk ${own ? 'own' : can ? 'can' : 'lock'}"><small>TIER ${P.tier}${lvOK ? '' : ' · NEEDS COACH LV ' + X10_TIER_LV[P.tier]}</small><b>${esc(P.n)}</b><p class="small">${esc(P.d)}</p>
      ${own ? '<span class="badge g">✓ UNLOCKED</span>' : `<button class="btn xs" data-act="x10Perk" data-k="${k}" ${can ? '' : 'disabled'}>UNLOCK · 1 POINT</button>`}</div>`;
  };
  const branches = X10_BRANCH.map(([b, n, d]) => `<div class="x10branch"><h3>${n}</h3><small class="muted">${d}</small>${Object.keys(X10_PERKS).filter(k => X10_PERKS[k].b === b).map(node).join('<i class="x10link"></i>')}</div>`).join('');
  return x10FoNav('coach') + `<div class="capcards"><div class="panel"><small>HEAD COACH (YOU)</small><b>LEVEL ${C.lvl}</b><div class="capbar"><i style="width:${Math.round(C.xp / need * 100)}%"></i></div><small>${C.xp} / ${need} XP to level ${C.lvl + 1}</small></div>
      <div class="panel"><small>SKILL POINTS</small><b class="${C.pts ? 'pos' : ''}">${C.pts}</b><small>${C.perks.length} of ${Object.keys(X10_PERKS).length} perks unlocked</small></div>
      <div class="panel wide"><small>HOW TO EARN XP</small><p class="small">Win 120 · Tie 70 · Loss 50 · +30 for beating a winning team · Playoff win 250 · Championship 600 · Owner goal met 100 · All-Star wins · Storylines</p></div></div>
    <div class="x10tree">${branches}</div>
    <div class="panel"><h3>RECENT XP</h3>${C.log.length ? C.log.slice(0, 8).map(x => `<p class="small"><b class="pos">+${x.v}</b> ${esc(x.why)} <small class="muted">${x.s} ${esc(x.wk)}</small></p>`).join('') : '<p class="muted small">Play some games, Coach.</p>'}</div>`;
};
// XP for results
const _x10AR = applyResult;
applyResult = function (g, hs, as) {
  _x10AR.apply(this, arguments);
  try {
    const L = LEAGUE;
    if (L.phase === 'regular' && (g.h === L.user || g.a === L.user)) {
      const home = g.h === L.user, us = home ? hs : as, them = home ? as : hs, opp = L.teams[home ? g.a : g.h];
      x10XP((us > them ? 120 : us === them ? 70 : 50) + (us > them && opp.w > opp.l ? 30 : 0), `${us > them ? 'Win' : us === them ? 'Tie' : 'Loss'} vs ${opp.abbr} ${us}-${them}`);
    }
  } catch (e) { console.warn(e); }
};
const _x10OR = ownerReview;
ownerReview = function () {
  const L = LEAGUE, before = L.owner && L.owner.reviewed;
  _x10OR.apply(this, arguments);
  try { if (L.owner.reviewed !== before && L.owner.hist[0]) { const n = L.owner.hist[0].res.filter(r => r.met).length; if (n) x10XP(100 * n, `${n} owner goal${n > 1 ? 's' : ''} met`); } } catch (e) { }
};
const _x10APR = advancePlayoffRound;
advancePlayoffRound = function () {
  const L = LEAGUE, P = L.playoffs, S = x10S();
  try {
    if (S.pre && S.pre.k === x10WeekKey()) for (const i in S.pre.g) { const g = P.games[i], r = S.pre.g[i]; if (g && !g.played) { g.hs = r.hs; g.as = r.as; g.played = true; } }
    S.pre = null;
  } catch (e) { console.warn(e); }
  const ug = P.games.find(g => g.h === L.user || g.a === L.user), r0 = P.round, nChamps = L.champions.length;
  _x10APR.apply(this, arguments);
  try {
    if (ug) { const us = ug.h === L.user ? ug.hs : ug.as, th = ug.h === L.user ? ug.as : ug.hs; x10XP(us > th ? 250 : 80, `${us > th ? 'Won' : 'Lost'} the ${PO_ROUNDS[r0]}`); }
    if (L.champions.length > nChamps && L.champions[0].team === L.user) x10XP(600, 'Won the Championship Bowl');
    x10StoryEvent('po', { ug, r0 });
    x10Save();
  } catch (e) { console.warn(e); }
};

// =====================================================================
// 5. DYNASTY STORYLINES: arcs that run across seasons
// =====================================================================
const X10_TAUNT = ['your team is soft', 'you run a high school offense', 'you peaked two years ago', "you'll be watching the playoffs from your couch", "you couldn't coach a pickup game"];
const X10_JAB = ['Their QB looks scared back there.', "Tell them we're already game-planning the rematch.", "I don't lose sleep over that team.", 'They got lucky. Everybody knows it.', 'Our practice squad would beat them.'];
const X10_SORE = ['Whatever. We see them again.', 'No comment.', 'The refs gave that one away.', 'One game. Means nothing.'];
const X10_GLOAT = ['Like I said: soft.', 'Too easy.', 'Tell your coach to call me when he figures it out.', 'Same result next time.'];
function x10Stories() { return x10S().stories; }
function x10On(k) { return x10Stories().filter(s => s.k === k && s.st === 'on'); }
function x10Ch(s, txt, opening) {
  const L = LEAGUE;
  s.ch.push({ s: L.season, wk: x10Wk(), t: txt });
  L.news.unshift(`STORYLINE · ${s.title}: ${txt}`);
  x10Mail(`st-${s.id}-${s.ch.length}`, 'THE BEAT WRITER', `${opening ? 'NEW STORYLINE: ' : ''}${s.title}`, txt, [{ l: 'FEUDS', act: 'tab', tab: 'stories' }], opening ? 1 : 0);
}
function x10New(k, title, d, first) {
  const S = x10S(), L = LEAGUE;
  const s = { id: (S.sid = (S.sid || 0) + 1), k, title, st: 'on', s0: L.season, ch: [], d };
  S.stories.unshift(s);
  const old = S.stories.filter(x => x.st !== 'on'); if (old.length > 14) S.stories.splice(S.stories.indexOf(old[old.length - 1]), 1);
  x10Ch(s, first, true);
  return s;
}
function x10End(s, ok, txt, xp) { s.st = ok ? 'won' : 'lost'; s.s1 = LEAGUE.season; x10Ch(s, txt); if (xp) x10XP(xp, 'Storyline: ' + s.title); }
function x10UserP(id) { const f = findPlayer(id); return f && f.t && f.t.id === LEAGUE.user ? f.p : null; }
function x10PScore(p) { const s = p.stats || {}; return offScore(s) + defScore(s) * 1.4 + (s.fgm || 0) * 3; }
function x10StoryEvent(ev, data) {
  const L = window.LEAGUE; if (!L || !L.teams) return;
  const S = x10S(), u = userTeam();
  try {
    if (ev === 'week') {
      const wk = L.phase === 'regular' ? L.week - 1 : 18;
      const g = gameForTeam(wk, L.user);
      // --- FEUD with a division rival's head coach
      let feud = x10On('feud')[0];
      if (!feud && wk >= 2 && S.feudS !== L.season) {
        const riv = L.teams.filter(t => t.id !== L.user && t.conf === u.conf && t.div === u.div && t.coaches.HC).sort((a, b) => teamRatings(b).ovr - teamRatings(a).ovr)[0];
        if (riv && rnd() < 0.5) {
          S.feudS = L.season;
          const hc = riv.coaches.HC, nm = `${hc.fn} ${hc.ln}`;
          feud = x10New('feud', `THE FEUD: YOU vs ${nm.toUpperCase()}`, { tid: riv.id, cid: hc.id, coach: nm, w: 0, l: 0 },
            `${nm}, head coach of the ${riv.city} ${riv.name}, told reporters that ${pick(X10_TAUNT)}. It's personal now. First to 4 head-to-head wins takes the feud.`);
        }
      } else if (feud) {
        const d = feud.d, riv = L.teams[d.tid];
        if (!riv.coaches.HC || riv.coaches.HC.id !== d.cid) x10End(feud, true, `${d.coach} is out in ${riv.city}. You outlasted him. Feud over.`, 250);
        else if (g && g.played && (g.h === d.tid || g.a === d.tid)) {
          const us = g.h === L.user ? g.hs : g.as, th = g.h === L.user ? g.as : g.hs;
          if (us > th) { d.w++; x10Fans(2); } else if (us < th) { d.l++; x10Fans(-1); }
          const line = `${us > th ? 'You beat' : us < th ? 'You lost to' : 'You tied'} ${riv.abbr} ${us}-${th}. Feud: ${d.w}-${d.l}. ${d.coach}: "${pick(us >= th ? X10_SORE : X10_GLOAT)}"`;
          if (d.w >= 4) x10End(feud, true, `${line} That's 4. The feud is yours, and the fans will never let him forget it.`, 300), x10Fans(5);
          else if (d.l >= 4) { x10End(feud, false, `${line} That's 4 for him. He wins the feud. Painful.`); x10Fans(-3); }
          else x10Ch(feud, line);
        } else if (rnd() < 0.07) x10Ch(feud, `${d.coach} at his press conference: "${pick(X10_JAB)}"`);
      }
      // --- THE LAST RIDE: a veteran star's final season
      if (wk === 1 && !x10On('ride').length && S.rideS !== L.season) {
        const p = u.roster.filter(p => p.age >= 33 && p.ovr >= 76).sort((a, b) => b.ovr - a.ovr)[0];
        if (p && rnd() < 0.8) { S.rideS = L.season; x10New('ride', `THE LAST RIDE: ${p.pos} ${pname(p).toUpperCase()}`, { pid: p.id, s: L.season }, `${p.fn} ${p.ln} (${p.age}, ${p.ovr} OVR) says this is his final season. One more run, then he's done.`); }
      }
      for (const s of x10On('ride')) {
        const p = x10UserP(s.d.pid);
        if (!p) x10End(s, false, 'He finished his career somewhere else. Not how anybody wanted it to end.');
        else if (wk === 9) x10Ch(s, `Halfway through his farewell tour: ${statTxt(p.stats)}. Road crowds are giving him standing ovations.`);
      }
      // --- THE COMEBACK: a starter's season-ending injury
      for (const p of u.roster.concat(u.ir || [])) {
        if (!p.inj || !injOut(p) || p.ovr < 72) continue;
        if (x10Stories().some(s => s.k === 'back' && s.d.pid === p.id && (s.st === 'on' || s.d.s === L.season))) continue;
        if (x10On('back').length >= 2) break;
        x10New('back', `THE COMEBACK: ${p.pos} ${pname(p).toUpperCase()}`, { pid: p.id, s: L.season, ovr: p.ovr }, `${p.fn} ${p.ln} is out for the season (${p.inj.type}). The road back starts now. Can he return next season as good as ever?`);
      }
      for (const s of x10On('back')) {
        const p = x10UserP(s.d.pid);
        if (!p) { x10End(s, false, 'He was moved before he could finish his comeback with your team.'); continue; }
        if (L.season > s.d.s && wk >= 9 && !p.inj && (p.stats && p.stats.gp >= 4)) {
          x10End(s, true, `COMEBACK COMPLETE. ${p.fn} ${p.ln} is all the way back: ${statTxt(p.stats)}.`, 200);
          ensureMor(p); p.mor = Math.min(100, p.mor + 10); p.aw = (p.aw || []).concat(`${L.season} Comeback`);
        }
      }
      // --- THE CHOSEN ONE: midseason check on the rookie phenom
      for (const s of x10On('phenom')) {
        const p = x10UserP(s.d.pid);
        if (!p) { x10End(s, false, 'He was traded away before he could become a star here. The fans are still upset.'); continue; }
        if (wk === 9) x10Ch(s, `Year ${L.season - s.d.s + 1}, midseason: ${p.ovr} OVR. ${statTxt(p.stats)}.`);
      }
    }
    if (ev === 'allstar') {
      const ids = (data || []).map(p => p.id);
      for (const s of x10On('phenom').concat(x10On('ride'))) if (ids.includes(s.d.pid)) x10Ch(s, s.k === 'ride' ? 'One last All-Star nod. The other players lined up to shake his hand.' : 'Named an ALL-STAR. The hype is real.');
    }
    if (ev === 'awards') {
      const h = (L.history || []).find(x => x.season === L.season);
      for (const s of x10On('phenom')) if (h && h.roy && h.roy.id === s.d.pid) { x10Ch(s, 'ROOKIE OF THE YEAR! The Chosen One delivered in year one.'); x10XP(100, 'Your rookie won Rookie of the Year'); }
      for (const s of x10On('ride')) if (h && h.allPro && h.allPro.some(r => r.id === s.d.pid)) x10Ch(s, 'All-Pro in his final season. Going out on top.');
    }
    if (ev === 'po' && L.phase === 'resign' && S.poDone !== L.season) {
      S.poDone = L.season;
      const champ = L.champions[0] && L.champions[0].season === L.season && L.champions[0].team === L.user;
      const inPO = L.playoffs && L.playoffs.seeds.flat().includes(L.user);
      const res = champ ? 'won the Championship Bowl' : inPO ? 'were knocked out of the playoffs' : 'missed the playoffs';
      for (const s of x10On('drought')) {
        if (champ) { x10End(s, true, `THE DROUGHT IS OVER! After ${L.season - s.d.last} seasons, the trophy is coming home. Parade on Tuesday.`, 500); x10Fans(10); }
        else x10Ch(s, `${L.season}: you ${res}. ${L.season - s.d.last} seasons and counting.`);
      }
      for (const s of x10On('ride')) x10Ch(s, champ ? 'He goes out a CHAMPION. Storybook ending.' : `The season is over: you ${res}. His last game is in the books.`);
    }
    if (ev === 'draft') {
      if (!x10On('phenom').length) {
        const mine = (L.lastDraft || []).filter(x => x.tid === L.user && x.pick <= 20).sort((a, b) => a.pick - b.pick)[0];
        const p = mine && x10UserP(mine.pid);
        if (p) x10New('phenom', `THE CHOSEN ONE: ${p.pos} ${pname(p).toUpperCase()}`, { pid: p.id, s: L.season, ovr0: p.ovr },
          `You took ${p.fn} ${p.ln} at #${mine.pick}. He's ${p.ovr} OVR now. The city already calls him THE CHOSEN ONE. Can he become a superstar (85+ OVR) within 4 seasons?`);
      }
    }
    if (ev === 'roll') {
      for (const s of x10On('ride')) {
        const f = findPlayer(s.d.pid);
        if (f && f.t && f.t.id === L.user) {
          const t = f.t, p = f.p;
          t.roster = t.roster.filter(x => x !== p); if (t.ps) t.ps = t.ps.filter(x => x !== p); if (t.ir) t.ir = t.ir.filter(x => x !== p);
          p._lastTid = t.id;
          try { processRetirements([p]); } catch (e) { console.warn(e); }
          x10End(s, true, `${p.fn} ${p.ln} retires after ${p.exp} seasons. Thanks for the memories.`, 150); x10Fans(3);
        } else x10End(s, false, 'He played his last snap somewhere else.');
      }
      for (const s of x10On('phenom')) {
        const p = x10UserP(s.d.pid);
        if (!p) x10End(s, false, 'He is gone. The Chosen One never got his chance here.');
        else if (p.ovr >= 85) x10End(s, true, `A SUPERSTAR IS BORN. ${p.fn} ${p.ln} is now ${p.ovr} OVR (he came in at ${s.d.ovr0}).`, 300);
        else if (L.season - s.d.s >= 4) x10End(s, false, `Four seasons in he's ${p.ovr} OVR. A good player, but not the superstar the city was promised.`);
        else x10Ch(s, `Year ${L.season - s.d.s + 1}: now ${p.ovr} OVR (came in at ${s.d.ovr0}).`);
      }
      for (const s of x10On('back')) if (L.season > s.d.s + 1) x10End(s, false, `${s.title.replace('THE COMEBACK: ', '')} never made it all the way back.`);
      for (const s of x10On('feud')) if (L.season - s.s0 >= 3) x10End(s, s.d.w > s.d.l, s.d.w > s.d.l ? `Three seasons of trash talk, and you lead the series ${s.d.w}-${s.d.l}. Feud over, you win.` : `The feud fizzles out ${s.d.w}-${s.d.l}.`, s.d.w > s.d.l ? 150 : 0);
      // --- THE DROUGHT: 3+ completed seasons without a title
      if (!x10On('drought').length) {
        S.since = S.since || Math.min(L.season - 1, ...(L.history || []).map(h => h.season).concat([L.season - 1]));
        const titles = (L.champions || []).filter(c => c.team === L.user).map(c => c.season);
        const last = Math.max(S.since - 1, ...titles), gap = L.season - 1 - last;
        if (gap >= 3 && S.drEnd !== L.season) x10New('drought', 'THE DROUGHT', { last }, `${gap} seasons without a title. The fans are getting restless. Bring the trophy home.`);
      }
      for (const s of x10Stories()) if (s.k === 'drought' && s.st !== 'on' && s.s1 === L.season) S.drEnd = L.season;
    }
  } catch (e) { console.warn('storyline', e); }
}
const _x10AW = advanceWeek;
advanceWeek = function () {
  _x10AW.apply(this, arguments);
  try { const L = LEAGUE; x10StoryEvent('week'); if (L.phase === 'regular' && L.week === 10) x10MakeAllStars(); x10Save(); } catch (e) { console.warn(e); }
};
const _x10Awards = seasonAwards;
seasonAwards = function () { _x10Awards.apply(this, arguments); x10StoryEvent('awards'); };
const _x10Roll = rolloverSeason;
rolloverSeason = function () { _x10Roll.apply(this, arguments); x10StoryEvent('roll'); x10Save(); };
const _x10FD = finishDraft;
finishDraft = function () { _x10FD.apply(this, arguments); x10StoryEvent('draft'); };
Hub.r_stories = function () {
  const L = LEAGUE, list = x10Stories().slice().sort((a, b) => (a.st === 'on' ? 0 : 1) - (b.st === 'on' ? 0 : 1));
  const badge = s => s.st === 'on' ? '<span class="badge y">ONGOING</span>' : s.st === 'won' ? '<span class="badge g">✓ HAPPY ENDING</span>' : '<span class="badge r">ENDED</span>';
  const kind = { feud: 'RIVALRY', ride: 'FAREWELL', back: 'COMEBACK', phenom: 'ROOKIE', drought: 'TITLE QUEST' };
  return `<div class="panel"><h3>DYNASTY STORYLINES</h3><p class="small muted">Stories that play out over weeks and seasons: coaching feuds, a veteran's last ride, comebacks from injury, your top draft pick's rise and the hunt for a title. New chapters land in your inbox. Happy endings earn coach XP.</p></div>
    ${list.length ? list.map(s => `<div class="panel x10story ${s.st}"><div class="x10sh"><small>${kind[s.k] || ''} · SINCE ${s.s0}</small>${badge(s)}</div><h3>${esc(s.title)}</h3>
      <div class="x10ch">${s.ch.slice().reverse().map((c, i) => `<p class="${i === 0 ? '' : 'muted'}"><small>${c.s} ${esc(c.wk)}</small>${esc(c.t)}</p>`).join('')}</div></div>`).join('')
      : '<div class="panel"><p class="muted">No storylines yet. Play a few weeks and the drama will find you.</p></div>'}`;
};
function x10StoriesPanel() {
  const on = x10On('feud').concat(x10On('ride'), x10On('back'), x10On('phenom'), x10On('drought'));
  if (!on.length) return '';
  return `<div class="panel x10sp"><h3>STORYLINES</h3>${on.slice(0, 4).map(s => `<p class="small"><b>${esc(s.title)}</b><br><span class="muted">${esc(s.ch[s.ch.length - 1].t)}</span></p>`).join('')}<div class="center"><button class="btn xs" data-act="tab" data-tab="stories">ALL STORYLINES</button></div></div>`;
}

// =====================================================================
// 6. DRAFT-DAY TRADES: trade up, trade down, and CPU teams dealing with each other
// =====================================================================
function x10SV(n) { return 200 * Math.exp(-(n - 1) / 22) + 3; } // value of overall pick n
function x10Assets(tid, from) {
  const L = LEAGUE, D = L.draft, out = [];
  for (let i = Math.max(from, D.pick); i < D.order.length; i++) if (D.order[i] === tid) out.push({ slot: i, v: x10SV(i + 1), l: `#${i + 1} (R${Math.ceil((i + 1) / 32)})` });
  for (const k of picksOf(L.teams[tid])) if (k.yr > L.season) out.push({ kid: k.id, v: pickValue(k) * 0.9, l: pickLabel(k) });
  return out;
}
function x10MoveSlot(i, to) { const D = LEAGUE.draft, from = D.order[i], orig = D.via[i] != null ? D.via[i] : from; D.order[i] = to; D.via[i] = orig === to ? null : orig; }
function x10Give(assets, to) { const L = LEAGUE; for (const x of assets) { if (x.slot != null) x10MoveSlot(x.slot, to); else { const k = L.picks.find(k => k.id === x.kid); if (k) k.own = to; } } }
function x10Owns(tid, assets) { const L = LEAGUE, D = L.draft; return assets.every(x => x.slot != null ? D.order[x.slot] === tid && x.slot >= D.pick : L.picks.some(k => k.id === x.kid && k.own === tid)); }
function x10DLog(msg) { const L = LEAGUE, D = L.draft; D.x10 = D.x10 || {}; D.x10.log = [msg].concat(D.x10.log || []).slice(0, 12); L.news.unshift(msg); }
// teams picking soon after you call while you're on the clock
function x10DownOffers() {
  const L = LEAGUE, D = L.draft;
  if (!D || D.order[D.pick] !== L.user) return [];
  D.x10 = D.x10 || {};
  if (D.x10.at === D.pick) return D.x10.off || [];
  const val = x10SV(D.pick + 1), off = [];
  const cands = shuffle([...new Set(D.order.slice(D.pick + 1, D.pick + 28))].filter(t => t !== L.user));
  for (const tid of cands) {
    if (off.length >= 2) break;
    if (rnd() < 0.45) continue;
    const as = x10Assets(tid, D.pick + 1), first = as.find(x => x.slot != null);
    if (!first) continue;
    const want = val * (1.03 + rnd() * 0.14), pkg = [first]; let sum = first.v;
    for (const x of as.filter(x => x !== first).sort((a, b) => b.v - a.v)) { if (sum >= want) break; if (sum + x.v <= want * 1.12) { pkg.push(x); sum += x.v; } }
    if (sum < want * 0.97) { const fill = as.filter(x => !pkg.includes(x)).sort((a, b) => a.v - b.v).find(x => sum + x.v >= want * 0.97); if (fill) { pkg.push(fill); sum += fill.v; } }
    if (sum < want * 0.97) continue;
    off.push({ tid, pkg, v: Math.round(sum) });
  }
  D.x10.at = D.pick; D.x10.off = off;
  return off;
}
function x10DownAccept(i) {
  const L = LEAGUE, D = L.draft, o = (D.x10 && D.x10.off || [])[i];
  if (!o || D.order[D.pick] !== L.user) return toast('That offer is gone.', true);
  if (!x10Owns(o.tid, o.pkg)) { D.x10.off.splice(i, 1); Hub.render(); return toast('They no longer have those picks.', true); }
  const n = D.pick + 1, t = L.teams[o.tid];
  x10MoveSlot(D.pick, o.tid); x10Give(o.pkg, L.user);
  D.x10.off = []; D.x10.at = -1;
  x10DLog(`DRAFT TRADE: ${t.abbr} move up to #${n}. You get ${o.pkg.map(x => x.l).join(' + ')}.`);
  SFX.init(); SFX.td(); toast(`Trade done! You moved down and picked up ${o.pkg.length > 1 ? 'extra picks' : 'their pick'}.`);
  simDraft(false);
  if (LEAGUE.phase === 'fa') { Hub.tab = 'home'; toast('Draft complete! Free agency is open.'); }
  Hub.render();
}
function x10UpQuote(i) {
  const L = LEAGUE, D = L.draft, tid = D.order[i], t = L.teams[tid];
  if (tid === L.user || i < D.pick) return { err: 'That pick is not available.' };
  D.x10 = D.x10 || {}; D.x10.no = D.x10.no || {};
  if (D.x10.no[i]) return { err: `${t.abbr} already said no. They're taking their guy.` };
  const need = x10SV(i + 1) * (1.08 + ((tid * 7 + i) % 10) / 100);
  const as = x10Assets(L.user, i + 1);
  const desc = as.slice().sort((a, b) => b.v - a.v), asc = as.slice().sort((a, b) => a.v - b.v), pkg = [];
  let sum = 0;
  for (const x of desc) if (sum + x.v <= need * 1.2) { pkg.push(x); sum += x.v; }
  if (sum < need) { const fill = asc.find(x => !pkg.includes(x) && sum + x.v >= need); if (fill) { pkg.push(fill); sum += fill.v; } }
  if (sum < need) for (const x of asc) { if (sum >= need) break; if (!pkg.includes(x)) { pkg.push(x); sum += x.v; } }
  if (sum < need) return { err: `You don't have enough picks to move up to #${i + 1}.` };
  return { tid, i, pkg, sum, need };
}
function x10UpModal(i) {
  const q = x10UpQuote(+i); if (q.err) return toast(q.err, true);
  const L = LEAGUE, t = L.teams[q.tid];
  window._x10Q = q;
  modal(`<h2>TRADE UP TO #${q.i + 1}</h2><p>${teamChip(t)} ${esc(t.city)} ${esc(t.name)} will give you pick <b>#${q.i + 1}</b> (round ${Math.ceil((q.i + 1) / 32)}).</p>
    <div class="panel"><h3>THEY WANT</h3>${q.pkg.map(x => `<p>${esc(x.l)} <small class="muted">value ${Math.round(x.v)}</small></p>`).join('')}<p class="small muted">Total value ${Math.round(q.sum)} for a pick worth ${Math.round(x10SV(q.i + 1))}. Moving up always costs a little extra.</p></div>
    <div class="center"><button class="btn big" data-act="x10UpDo">MAKE THE TRADE</button><button class="btn" data-act="closeModal">NEVER MIND</button></div>`);
}
function x10UpDo() {
  const q = window._x10Q; window._x10Q = null; closeModal();
  const L = LEAGUE, D = L.draft; if (!q || !D) return;
  const t = L.teams[q.tid];
  if (D.order[q.i] !== q.tid || q.i < D.pick || !x10Owns(L.user, q.pkg)) { Hub.render(); return toast('The board changed. Try again.', true); }
  if (rnd() < 0.15) { D.x10.no[q.i] = 1; Hub.render(); return toast(`${t.abbr} hung up: "We love our guy at #${q.i + 1}."`, true); }
  x10MoveSlot(q.i, L.user); x10Give(q.pkg, q.tid);
  x10DLog(`DRAFT TRADE: You move up to #${q.i + 1} with ${t.abbr}, sending ${q.pkg.map(x => x.l).join(' + ')}.`);
  if (D.x10) { D.x10.at = -1; D.x10.off = []; }
  SFX.init(); SFX.td(); toast(`You traded up to #${q.i + 1}!`);
  Hub.render();
}
// CPU teams swap picks too
const _x10DS = draftSelect;
draftSelect = function (tid, p) {
  try {
    const L = LEAGUE, D = L.draft;
    if (tid !== L.user && D.pick < 96 && rnd() < 0.03) {
      const later = [...new Set(D.order.slice(D.pick + 4, D.pick + 30))].filter(x => x !== L.user && x !== tid);
      const up = later.length ? pick(later) : null;
      const first = up != null ? x10Assets(up, D.pick + 1).find(x => x.slot != null) : null;
      const fut = up != null ? picksOf(L.teams[up]).filter(k => k.yr > L.season && k.rd <= 3)[0] : null;
      if (first && first.v + (fut ? pickValue(fut) * 0.9 : 0) >= x10SV(D.pick + 1) * 0.95) {
        const n = D.pick + 1;
        x10MoveSlot(D.pick, up); x10MoveSlot(first.slot, tid); if (fut) fut.own = tid;
        x10DLog(`DRAFT TRADE: ${L.teams[up].abbr} trade up to #${n} with ${L.teams[tid].abbr} (who get #${first.slot + 1}${fut ? ' + ' + pickLabel(fut) : ''}).`);
        return _x10DS.call(this, up, aiDraftChoice(L.teams[up]));
      }
    }
  } catch (e) { console.warn(e); }
  return _x10DS.apply(this, arguments);
};
function x10DraftHtml() {
  const L = LEAGUE, D = L.draft; if (!D) return '';
  const mine = D.order[D.pick] === L.user, off = x10DownOffers(), log = (D.x10 && D.x10.log) || [];
  const nextMine = D.order.indexOf(L.user, D.pick + (mine ? 1 : 0));
  const stop = Math.min(D.order.length, D.pick + 14, nextMine >= 0 ? nextMine : 1e9);
  const ups = [];
  for (let i = D.pick; i < stop; i++) if (D.order[i] !== L.user) ups.push(i);
  return `<div class="panel x10dt"><h3>DRAFT-DAY TRADES</h3>
    ${mine ? (off.length ? off.map((o, i) => { const t = L.teams[o.tid]; return `<div class="x10off">${teamChip(t)} <span><b>${esc(t.abbr)}</b> want your #${D.pick + 1}. They offer <b>${o.pkg.map(x => esc(x.l)).join(' + ')}</b> <small class="muted">(value ${o.v} vs ${Math.round(x10SV(D.pick + 1))})</small></span><button class="btn xs" data-act="x10Down" data-i="${i}">TRADE DOWN</button></div>`; }).join('') : '<p class="small muted">Nobody is calling about your pick right now.</p>') : ''}
    ${ups.length ? `<p class="small">MOVE UP: get a team to swap its spot for your picks.</p><div class="x10ups">${ups.map(i => `<button class="btn xs" data-act="x10Up" data-i="${i}">#${i + 1} ${esc(L.teams[D.order[i]].abbr)}</button>`).join('')}</div>` : ''}
    ${log.length ? `<div class="x10dlog">${log.slice(0, 5).map(m => `<p class="small">${esc(m)}</p>`).join('')}</div>` : ''}
    <p class="small muted">Pick values drop fast: #1 is worth about four late first-rounders. Future picks count too.</p></div>`;
}

// =====================================================================
// 7. LEAGUE SHARE CODES: send your whole league to a friend
// =====================================================================
function x10CleanP(p) { p.stats = {}; delete p.userBid; delete p.bids; delete p.tradeReq; delete p.promise; delete p.tradeStatus; delete p.lastAuto; delete p.inj; }
async function x10ShareCode() {
  const L = LEAGUE, u = userTeam();
  const c = JSON.parse(JSON.stringify({ teams: L.teams, fa: L.fa || [], draftClass: L.draftClass || [], coachPool: L.coachPool || [] }));
  for (const t of c.teams) {
    t.w = 0; t.l = 0; t.t = 0; t.pf = 0; t.pa = 0; t.streak = ''; delete t.block;
    t.roster = t.roster.concat(t.ir || []); t.ir = [];
    for (const p of t.roster.concat(t.ps || [])) x10CleanP(p);
  }
  for (const p of c.fa.concat(c.draftClass)) x10CleanP(p);
  const data = Object.assign({ pg: 'league', v: 1, ver: GAME_VERSION_STR, season: L.season, cap: L.cap, from: `${u.city} ${u.name}` }, c);
  return 'PGL1:' + await gzEncode(JSON.stringify(data));
}
async function x10ReadShare(code) {
  code = String(code || '').trim();
  if (!code.startsWith('PGL1:')) throw new Error('that is not a league code (it should start with PGL1:)');
  const d = JSON.parse(await gzDecode(code.slice(5)));
  if (!d || d.pg !== 'league' || !Array.isArray(d.teams) || d.teams.length !== 32 || d.teams.some(t => !Array.isArray(t.roster) || !t.coaches)) throw new Error('the league data is incomplete');
  return d;
}
async function x10ShareModal() {
  modal('<h2>SHARE YOUR LEAGUE</h2><p class="muted">Packing up the league…</p>');
  let code;
  try { code = await x10ShareCode(); } catch (e) { return modal(`<h2>SHARE YOUR LEAGUE</h2><p class="neg">Could not build the code: ${esc(e.message)}</p>`); }
  const L = LEAGUE;
  modal(`<h2>SHARE YOUR LEAGUE</h2>
    <p>This code holds every team in your league as it is right now: rosters, ratings, contracts, coaches, custom teams, free agents and the draft class. Your franchise and save are not changed.</p>
    <p class="small">Your friend picks <b>NEW FRANCHISE</b>, then <b>LOAD A SHARED LEAGUE</b>, pastes the code (or opens the file) and chooses any team. Their league starts at week 1 of ${L.season}.</p>
    <textarea id="x10code" class="savecode" readonly>${esc(code)}</textarea>
    <p class="small muted">${Math.round(code.length / 1024)} KB</p>
    <div class="center"><button class="btn" data-act="x10Copy">COPY CODE</button><button class="btn" data-act="x10Dl">DOWNLOAD FILE</button><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
function x10ImportModal() {
  modal(`<h2>LOAD A SHARED LEAGUE</h2>
    <p>Paste a league code from a friend, or open a <b>.pgleague</b> file. You'll play in their league, with their teams and rosters, as any team you want.</p>
    <input type="file" id="x10file" accept=".pgleague,.txt">
    <textarea id="x10code" class="savecode" placeholder="PGL1:…"></textarea>
    <p id="x10msg" class="small"></p>
    <div class="center"><button class="btn big" data-act="x10Load">LOAD LEAGUE</button><button class="btn" data-act="closeModal">CANCEL</button></div>`, true);
}
function x10PickHtml(teams) {
  let html = '';
  for (let c = 0; c < 2; c++) {
    html += `<h3 class="conf">${CONFS[c]} Conference</h3><div class="pickgrid">`;
    for (const t of teams.filter(t => t.conf === c)) {
      const r = teamRatings(t);
      html += `<button class="pickteam" data-act="pickTeam" data-id="${t.id}" style="--c1:${t.c1};--c2:${t.c2}">${teamChip(t, true)}<span class="pt-name">${esc(t.city)}<br><b>${esc(t.name)}</b></span><span class="pt-ovr ${ovrCls(r.ovr)}">${r.ovr}</span><small>${DIVS[t.div]} · Cap space ${money(capSpace(t))}</small></button>`;
    }
    html += '</div>';
  }
  return html;
}
const _x10STP = showTeamPick;
showTeamPick = function () {
  _x10STP.apply(this, arguments);
  try {
    const body = $('#pickBody'); if (!body || !$('#teamPick').classList.contains('on')) return;
    const D = window._x10Shared;
    if (D) {
      const teams = JSON.parse(JSON.stringify(D.teams)); teams.forEach((t, i) => { t.id = i; });
      window._pickTeams = teams;
      body.innerHTML = x10PickHtml(teams);
      body.insertAdjacentHTML('afterbegin', `<div class="panel x10shared"><b>SHARED LEAGUE</b> from ${esc(D.from || 'a friend')} · ${D.season} season · made in v${esc(D.ver || '?')}<button class="btn xs" data-act="x10Unshare">USE A NEW RANDOM LEAGUE</button></div>`);
    } else body.insertAdjacentHTML('afterbegin', `<div class="panel x10shared"><span>Got a league code from a friend?</span><button class="btn xs" data-act="x10Import">LOAD A SHARED LEAGUE</button></div>`);
  } catch (e) { console.warn(e); }
};
const _x10NL = newLeague;
newLeague = function (userId, offPB, defPB) {
  const L = _x10NL.apply(this, arguments);
  const D = window._x10Shared; if (!D) return L;
  window._x10Shared = null;
  try {
    const d = JSON.parse(JSON.stringify(D));
    d.teams.forEach((t, i) => { t.id = i; t.ps = t.ps || []; t.ir = t.ir || []; });
    L.teams = d.teams; L.fa = d.fa || [];
    if (d.draftClass && d.draftClass.length) L.draftClass = d.draftClass;
    if (d.coachPool && d.coachPool.length) L.coachPool = d.coachPool;
    L.season = d.season || START_SEASON; L.cap = d.cap || capFor(L.season);
    const ut = L.teams[userId]; ut.offPB = offPB; ut.defPB = defPB;
    let mx = 0, mc = 0;
    for (const t of L.teams) { for (const p of t.roster.concat(t.ps, t.ir)) mx = Math.max(mx, p.id); for (const r in t.coaches) if (t.coaches[r]) mc = Math.max(mc, t.coaches[r].id); }
    for (const p of L.fa.concat(L.draftClass)) mx = Math.max(mx, p.id);
    for (const c of L.coachPool) mc = Math.max(mc, c.id);
    _pid = mx + 1; _cid = mc + 1;
    for (const t of L.teams) for (const pos of POS_LIST) while (depth(t, pos).length < ROSTER_MIN[pos]) { const p = makePlayer(pos, 50 + rnd() * 10, rint(22, 27)); p.contract = makeContract(MIN_SALARY, 1, 0); t.roster.push(p); }
    for (const t of L.teams) for (const p of t.roster.concat(t.ps)) if (!p.contract) p.contract = makeContract(MIN_SALARY, 1, 0);
    L.schedule = makeSchedule(32); L.picks = [];
    L.news = [`Welcome to a shared league from ${d.from || 'a friend'}: the ${L.season} season! Salary cap: ${money(L.cap)}.`];
    delete L.owner; ensureBiz();
  } catch (e) { console.warn(e); setTimeout(() => toast('That league code could not be used. You got a random league instead.', true), 300); }
  return L;
};

// =====================================================================
// 8. HUB: tabs, home panels, header
// =====================================================================
function x10Auto() {
  const L = window.LEAGUE; if (!L || !L.teams) return;
  const A = x10AS();
  if (A && L.phase !== 'regular') { if (!A.skills) x10RunSkills(true); if (!A.game) { const t0 = x10ASTeam(0), t1 = x10ASTeam(1), r = simGame(t0, t1, true, true); A.game = { hs: r.hs, as: r.as, mvp: x10ASMvp(null, r.hs > r.as ? 'home' : 'away', [t0, t1]), how: 'sim' }; } }
}
const _x10HomeR = Hub.r_home;
Hub.r_home = function () {
  let h = _x10HomeR.apply(this, arguments);
  try {
    const L = LEAGUE, A = x10AS();
    let add = '';
    if (A && L.phase === 'regular' && (!A.game || !A.skills)) add += `<div class="panel x10aspanel"><h3>★ ALL-STAR WEEKEND ★</h3><p class="small">${A.skills ? 'Skills Challenge done.' : 'The Skills Challenge is waiting.'} ${A.game ? '' : 'The All-Star Game is ready: play it, watch it or sim it.'}</p><div class="center"><button class="btn" data-act="tab" data-tab="allstar">GO TO ALL-STAR WEEKEND ▶</button></div></div>`;
    add += x10AroundHtml(false) + x10StoriesPanel();
    if (add) { const re = /<div class="panel[^"]*"><h3>LOCKER ROOM/; h = re.test(h) ? h.replace(re, m => add + m) : h + add; }
  } catch (e) { console.warn(e); }
  return h;
};
const _x10Sched = Hub.r_schedule;
Hub.r_schedule = function () { let h = _x10Sched.apply(this, arguments); try { h = x10AroundHtml(true) + h; } catch (e) { console.warn(e); } return h; };
const _x10Scout = Hub.r_scout;
Hub.r_scout = function () {
  let h = _x10Scout.apply(this, arguments);
  try { if (LEAGUE.draft) { const p = x10DraftHtml(); h = h.includes('<div class="filters">') ? h.replace('<div class="filters">', p + '<div class="filters">') : p + h; } } catch (e) { console.warn(e); }
  return h;
};
const _x10Render = Hub.render;
Hub.render = function () {
  try { x10S(); x10Auto(); } catch (e) { console.warn(e); }
  _x10Render.apply(this, arguments);
  try {
    const L = LEAGUE, S = x10S(), nav = $('#hubNav'), A = x10AS();
    if (nav) {
      const hist = nav.querySelector('[data-tab="history"]');
      if (hist && !nav.querySelector('[data-tab="stories"]')) hist.insertAdjacentHTML('afterend', `<button class="tab ${this.tab === 'stories' ? 'on' : ''}" data-act="tab" data-tab="stories">FEUDS${x10On('feud').concat(x10On('ride'), x10On('back'), x10On('phenom'), x10On('drought')).length ? ' <span class="x7cnt">' + x10Stories().filter(s => s.st === 'on').length + '</span>' : ''}</button>`);
      const sch = nav.querySelector('[data-tab="schedule"]');
      if (A && sch && !nav.querySelector('[data-tab="allstar"]')) sch.insertAdjacentHTML('afterend', `<button class="tab x10astab ${this.tab === 'allstar' ? 'on' : ''}" data-act="tab" data-tab="allstar">★ ALL-STAR${L.phase === 'regular' && (!A.game || !A.skills) ? ' <span class="x7cnt">!</span>' : ''}</button>`);
      if (this.tab === 'coach') { const fr = nav.querySelector('[data-tab="front"]'); if (fr) fr.classList.add('on'); }
    }
    const fo = document.querySelector('#hubBody .fonav:not(.x7rnav)');
    if (fo && !fo.querySelector('[data-tab="coach"]')) fo.insertAdjacentHTML('beforeend', `<button class="pchip ${this.tab === 'coach' ? 'on' : ''}" data-act="tab" data-tab="coach">COACHING TRAITS${S.coach.pts ? ` <span class="x7cnt">${S.coach.pts}</span>` : ''}</button>`);
    const sub = document.querySelector('#hubTop .ht-sub');
    if (sub && !sub.querySelector('.x10lv')) sub.insertAdjacentHTML('beforeend', ` · <span class="x10lv link" data-act="tab" data-tab="coach">COACH LV ${S.coach.lvl}${S.coach.pts ? ' ★' : ''}</span>`);
    const btns = document.querySelector('#hubTop .ht-btns');
    if (btns && !btns.querySelector('.x10share')) btns.insertAdjacentHTML('afterbegin', '<button class="btn sm x10share" data-act="x10Share" title="Share this league with a friend">SHARE LEAGUE</button>');
  } catch (e) { console.warn(e); }
  if (window._x10Lv) { toast(`COACH LEVEL ${window._x10Lv}! You earned a skill point.`); window._x10Lv = null; }
};
// All-Star appearances on the player card
const _x10PM = playerModal;
playerModal = function (id) {
  _x10PM.apply(this, arguments);
  try { const f = findPlayer(id); if (f && f.p.x10as) { const top = $('#modal .pm-top'); if (top) top.insertAdjacentHTML('afterend', `<p class="small x10asline">★ ${f.p.x10as}× ALL-STAR</p>`); } } catch (e) { }
};

// =====================================================================
// 9. INPUT
// =====================================================================
document.addEventListener('change', (ev) => {
  if (ev.target.id !== 'x10file') return;
  const f = ev.target.files && ev.target.files[0]; if (!f) return;
  f.text().then(s => { const ta = $('#x10code'); if (ta) ta.value = s.trim(); }).catch(() => { const m = $('#x10msg'); if (m) { m.textContent = 'Could not read that file.'; m.className = 'small neg'; } });
});
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset;
  const acts = {
    x10Spd: () => { if (M) { M.wSpd = +d.n; x10Bar(); } },
    x10SimEnd: () => { if (M && M.phase !== 'final') simToEnd(); },
    x10Leave: () => { if (M && M.phase !== 'final' && !M.watch && !confirm('Leave the game? It won\'t count.')) return; x10Leave(); },
    x10WatchG: () => x10WatchGame(+d.i),
    x10ASG: () => x10ASGame(d.m),
    x10Skills: () => { const A = x10AS(); if (A && A.skills) x10SkillsModal(); else { x10RunSkills(); Hub.render(); } },
    x10Perk: () => x10Unlock(d.k),
    x10Down: () => x10DownAccept(+d.i),
    x10Up: () => x10UpModal(+d.i),
    x10UpDo: () => x10UpDo(),
    x10Share: () => x10ShareModal(),
    x10Import: () => x10ImportModal(),
    x10Unshare: () => { window._x10Shared = null; showTeamPick(true); },
    x10Copy: () => { const ta = $('#x10code'); if (!ta) return; ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(() => toast('League code copied.')).catch(() => { try { document.execCommand('copy'); toast('League code copied.'); } catch (e) { toast('Select the code and copy it by hand.', true); } }); },
    x10Dl: () => { const ta = $('#x10code'); if (!ta) return; const u = userTeam(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ta.value], { type: 'text/plain' })); a.download = `pixel-gridiron-league-${u.abbr.toLowerCase()}-${LEAGUE.season}.pgleague`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast('Download started.'); },
    x10Load: () => {
      const ta = $('#x10code'), msg = $('#x10msg'); if (!ta) return;
      x10ReadShare(ta.value).then(D => { window._x10Shared = D; closeModal(); showTeamPick(true); toast(`Loaded ${D.from ? D.from + "'s" : 'a shared'} league. Pick your team!`); })
        .catch(e => { if (msg) { msg.textContent = 'Could not load it: ' + e.message; msg.className = 'small neg'; } });
    },
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { SFX.init(); SFX.click(); } catch (e) { } acts[d.act](); }
}, true);

// =====================================================================
// 10. HELP, TIPS AND THE TOUR
// =====================================================================
TIPS.push(
  'TIP: Watch any game around the league from SCHEDULE. The CPU plays both sides, and the result counts.',
  'TIP: Win games to level up as a coach. Spend skill points in FRONT OFFICE > COACHING TRAITS.',
  'TIP: After week 9 it\'s ALL-STAR WEEKEND: a Skills Challenge and the All-Star Game.',
  'TIP: On the clock in the draft? Teams call to trade up. Take their picks and move down.',
  'TIP: SHARE LEAGUE gives you a code. A friend can play your league as any team.',
  'TIP: Check FEUDS for feuds, comebacks and your rookie\'s rise to stardom.',
);
const _x10Help = showHelp;
showHelp = function () {
  _x10Help.apply(this, arguments);
  try {
    const h = $('#modal .help'); if (!h) return;
    h.insertAdjacentHTML('beforeend', `
    <h3>ALL-STAR WEEKEND</h3><p>After week 9 the best players in each conference are named <b>All-Stars</b> (rating plus stats). Run the <b>Skills Challenge</b> (QB Accuracy, 40-Yard Dash, Longest Field Goal), then <b>play</b> the All-Star Game as your conference, <b>watch</b> it or <b>sim</b> it. Winners from your team earn a skill point and morale. All-Star games don't count in the standings.</p>
    <h3>WATCH ANY GAME</h3><p><b>SCHEDULE</b> (and the AROUND THE LEAGUE box on HOME) lists every other game this week. Press <b>WATCH</b> to see it on the field with the CPU playing both sides, at 1X, 2X or 4X speed. The result and stats count. During your own games, scores from around the league tick in under the scoreboard after every quarter.</p>
    <h3>COACHING TRAITS</h3><p>You earn <b>coach XP</b> for wins, playoff runs, titles, owner goals and storylines. Each level gives a skill point. Spend points in <b>FRONT OFFICE > COACHING TRAITS</b> on three branches: OFFENSE, DEFENSE and HEAD OF FOOTBALL. Higher tiers need a higher coach level and the perk before them.</p>
    <h3>STORYLINES</h3><p>The <b>FEUDS</b> tab follows drama that spans seasons: a <b>feud</b> with a rival coach (first to 4 head-to-head wins), a veteran's <b>last ride</b>, a star's <b>comeback</b> from a season-ending injury, your first-round pick's rise as <b>the Chosen One</b>, and the <b>drought</b> until your next title. New chapters land in your inbox. Happy endings earn coach XP.</p>
    <h3>DRAFT-DAY TRADES</h3><p>In the <b>DRAFT ROOM</b>, teams picking after you call while you're on the clock: <b>TRADE DOWN</b> for more picks. Press a pick under <b>MOVE UP</b> to see what it costs to jump ahead. The CPU teams make deals with each other too.</p>
    <h3>SHARE YOUR LEAGUE</h3><p><b>SHARE LEAGUE</b> (top of the franchise screen) builds a code or file with every team, roster, coach and draft class. A friend picks NEW FRANCHISE > <b>LOAD A SHARED LEAGUE</b> and plays it as any team.</p>`);
  } catch (e) { }
};
if (typeof x8Steps === 'function') {
  const ADD = {
    'FRONT OFFICE': [{ t: 'COACHING TRAITS', sel: '#hubBody', tab: 'coach', say: `This one's about you, Coach. Wins, playoff runs, titles and owner goals earn you coach XP. Every level is a skill point for your tree: OFFENSE, DEFENSE or HEAD OF FOOTBALL. Pick a lane or mix it up.` }],
    'SCOUTING & DRAFT': [{ t: 'DRAFT-DAY TRADES', sel: '#hubBody', tab: 'scout', say: `On draft day the phones ring. When we're on the clock, teams behind us offer their picks to TRADE DOWN. Want a guy before somebody else grabs him? Use MOVE UP to see what it costs to jump ahead.` }],
    'SCHEDULE': [{ t: 'WATCH ANY GAME', sel: '#hubBody', tab: 'schedule', say: `Up top: AROUND THE LEAGUE. Hit WATCH on any game and the CPU plays it out on the field, and the result counts. While we play, the other scores tick in under the scoreboard every quarter.` }],
    'LEAGUE HISTORY': [
      { t: 'STORYLINES', sel: '#hubBody', tab: 'stories', say: `FEUDS is where the drama lives: a feud with a rival coach, a veteran's last ride, comebacks, our top pick's rise and the hunt for a title. They play out over seasons, and new chapters hit your inbox.` },
      { t: 'ALL-STAR WEEKEND', sel: '#hubBody', tab: 'allstar', say: `After week 9 it's ALL-STAR WEEKEND. The best in each conference compete in the Skills Challenge, then the All-Star Game. You can play it, watch it or sim it. Get me in there, Coach.` },
      { t: 'SHARE YOUR LEAGUE', sel: '.x10share', tab: 'home', say: `SHARE LEAGUE up top packs our whole league into a code. Send it to a friend and they can play it as any team, right from NEW FRANCHISE.` },
    ],
  };
  const _x10Steps = x8Steps;
  x8Steps = function () {
    const out = [];
    for (const s of _x10Steps.apply(this, arguments)) { out.push(s); if (ADD[s.t]) out.push(...ADD[s.t]); }
    return out;
  };
}

// =====================================================================
// 11. STYLE
// =====================================================================
(function x10Css() {
  const s = document.createElement('style');
  s.textContent = `
  .x10bar{display:none;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;margin:4px 0;font-size:11px;letter-spacing:1px}
  .x10bar.on{display:flex}
  .x10bar b{color:#7dfcff}
  .x10bar .btn.on{background:#ffd000;color:#000}
  .x10tick{display:flex;align-items:center;gap:8px;background:#0b0918;border:2px solid #2a2450;padding:3px 6px;font-size:10px;overflow:hidden;white-space:nowrap}
  .x10tick b{color:#ffd000;flex:none}
  .x10tick .mq{overflow:hidden;flex:1}
  .x10tick .mq>div{display:inline-block;animation:x10mq 28s linear infinite}
  .x10tick span{margin-right:22px;color:#fff}
  @keyframes x10mq{from{transform:translateX(0)}to{transform:translateX(-50%)}}
  @media (prefers-reduced-motion:reduce){.x10tick .mq>div{animation:none}}
  .x10g{display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px dashed #2a2450;flex-wrap:wrap}
  .x10g b{margin-left:auto;color:#ffd000}
  .x10g .btn{margin-left:auto}
  .x10ashead{text-align:center;margin:6px 0 12px}
  .x10ashead h2{color:#ffd000;text-shadow:3px 3px 0 #000}
  .x10asr{border-top:4px solid var(--c)}
  .x10pos{display:inline-block;min-width:26px;color:#7dfcff}
  .x10final{font-size:20px;text-align:center}
  .x10final b{color:#ffd000}
  .x10astab{color:#ffd000}
  .x10aspanel{border-color:#ffd000}
  .x10sk{margin-bottom:12px}
  .x10rev tr{animation:x10in .35s both}
  @keyframes x10in{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:none}}
  .x10crown{color:#ffd000}
  .x10tree{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:10px 0}
  .x10branch{display:flex;flex-direction:column;align-items:stretch;background:#100c20;border:2px solid #2a2450;padding:10px}
  .x10branch h3{margin:0;color:#7dfcff}
  .x10perk{border:2px solid #3a3460;background:#16122a;padding:8px;margin-top:6px}
  .x10perk b{display:block;color:#fff}
  .x10perk small{color:#9a94c0}
  .x10perk.own{border-color:#62ff8a;background:#10281a}
  .x10perk.can{border-color:#ffd000;box-shadow:0 0 0 2px #5a4f12}
  .x10perk.lock{opacity:.6}
  .x10link{display:block;width:4px;height:10px;margin:0 auto;background:#3a3460}
  .x10lv{color:#ffd000}
  .x10story.on{border-color:#ffd000}
  .x10story.won{border-color:#62ff8a}
  .x10sh{display:flex;justify-content:space-between;align-items:center}
  .x10ch p{margin:6px 0;padding-left:8px;border-left:3px solid #3a3460}
  .x10ch p:first-child{border-left-color:#ffd000}
  .x10ch small{display:block;color:#9a94c0}
  .x10dt{border-color:#7dfcff}
  .x10off{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px dashed #2a2450}
  .x10off span{flex:1}
  .x10ups{display:flex;gap:5px;flex-wrap:wrap;margin:4px 0 8px}
  .x10dlog{border-top:1px solid #2a2450;margin-top:6px;padding-top:4px}
  .x10shared{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap;border-color:#7dfcff}
  .x10asline{color:#ffd000;margin:4px 0}
  #x10code{width:100%;min-height:110px;font-size:10px;word-break:break-all}
  `;
  document.head.appendChild(s);
})();
