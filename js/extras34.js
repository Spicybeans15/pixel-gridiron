// =====================================================================
// extras34: CAREER MODE upgrades
// - player lock: you control only your athlete, and drives without him are simmed
// - a 4-game high school senior season before Senior Night
// - the pro chapter: follow him in your franchise league, train him, endorsements,
//   a Hall of Fame tracker and retirement
// - coach promises that matter, the Golden Helmet race, big-game scenes and bonus goals,
//   teammates and a position coach, a redshirt year, stat leaders, a trophy case,
//   mock drafts and team interviews before the draft
// =====================================================================
'use strict';
const X34_OFF = ['QB', 'RB', 'WR', 'TE', 'OL'], X34_DEF = ['DL', 'LB', 'CB', 'S'];

// ---------------------------------------------------------------------
// PLAYER LOCK
// ---------------------------------------------------------------------
function x34Unit(pos) { return X34_OFF.includes(pos) ? 'off' : X34_DEF.includes(pos) ? 'def' : null; }
const _x34Start = startMatch;
startMatch = function (opts) {
  try {
    const C = window.X31C;
    if (opts && opts.x30 && X30UI.mode === 'career' && C && C.lock !== false) {
      const me = x31Me(), unit = me && x34Unit(me.pos);
      if (unit && !me.inj) {
        opts.lockPid = me.id; opts.lockUnit = unit;
        // only a quarterback calls plays and throws; everyone else just plays his position
        opts.lockAuto = me.pos !== 'QB';
        // a backup watches from the sideline: his games sim drive by drive
        opts.lockBench = C.stage === 'college' && !x31Starter(C);
      }
    }
  } catch (e) { }
  return _x34Start.apply(this, arguments);
};
// player lock in a live game:
// - drives when your athlete's unit is on the sideline are simulated (all of them for a backup)
// - unless you're the QB, the coach calls every play, snaps the ball, and handles kicks and 2-point calls
function x34Locked() { return !!(M && M.opts && M.opts.lockPid); }
function x34Auto() { return x34Locked() && !!M.opts.lockAuto; }
const _x34ToPlay = toPlaycall;
toPlaycall = function () {
  _x34ToPlay.apply(this, arguments);
  try {
    if (!x34Locked() || M.phase !== 'playcall') return;
    const ours = M.poss === userSide(), mine = (M.opts.lockUnit === 'off') === ours;
    const poss = M.poss, down = M.down, los = M.los, twoPt = !!M.twoPt;
    const still = () => M && M.phase === 'playcall' && M.poss === poss && M.down === down && M.los === los && !!M.twoPt === twoPt;
    if ((!mine || M.opts.lockBench) && !twoPt) {
      GameUI.hidePlaycall();
      toast(M.opts.lockBench ? 'You\'re a backup: watching from the sideline...' : ours ? 'Your offense is on the field...' : 'Your defense is on the field...');
      return setTimeout(() => { if (still()) callPlay('sim'); }, 900);
    }
    if (!x34Auto() && !(twoPt && !mine)) return;
    // the coach makes the call
    GameUI.hidePlaycall();
    let call;
    if (ours) {
      if (M.down === 4 && !twoPt) { const d = cpuFourthDown(); if (d !== 'go') call = d; }
      if (!call && !twoPt && x34ShouldKneel()) call = 'kneel';
      if (!call) call = cpuOffPlay();
    } else call = cpuDefPlay();
    const nm = call === 'fg' ? 'FIELD GOAL' : call === 'punt' ? 'PUNT' : call === 'kneel' ? 'KNEEL' : (call.n || 'PLAY');
    x34CallBanner(nm);
    setTimeout(() => {
      if (!still()) return;
      if (call === 'kneel') { GameUI.hidePlaycall(); return doKneel(); }
      callPlay(call);
    }, 1100);
  } catch (e) { console.warn(e); }
};
// cpuShouldKneel() without its 'not the user' check
function x34ShouldKneel() {
  const diff = scoreDiff(); if (diff <= 0) return false;
  if (M.qtr >= 4) return M.clock <= (5 - M.down) * 40 - defC().to * 38 && M.clock > 0;
  if (M.qtr === 2) return M.clock < 28 && M.los < 60;
  return false;
}
function x34CallBanner(nm) {
  let el = document.getElementById('x34call');
  if (!el) { el = document.createElement('div'); el.id = 'x34call'; (document.getElementById('game') || document.body).appendChild(el); }
  el.innerHTML = `COACH'S CALL<b>${esc(nm)}</b>`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
// your athlete is the one marked before the snap, and the CPU offense doesn't stall for you
const _x34Setup = setupPlay;
setupPlay = function () {
  const r = _x34Setup.apply(this, arguments);
  try {
    if (x34Locked()) {
      const lock = M.ents.find(e => e.p && e.p.id === M.opts.lockPid && e.team.isUser);
      if (!(lock && lock.pos === 'QB' && lock.side === 'off')) M.ctrl = lock || null;
      if (x34Auto() && M.play && !offC().isUser) M.play.cpuSnapAt = 1.8;
    }
  } catch (e) { }
  return r;
};
// the ball is snapped for you
const _x34Upd = update;
update = function (dt) {
  try {
    if (x34Auto() && M.phase === 'presnap' && !M.paused && !M.replay && offC().isUser && M.play && !M.play.kick && (M.presnapT || 0) > 1.1) snapBall();
  } catch (e) { }
  return _x34Upd.apply(this, arguments);
};
// no audible / hot-route bar when you aren't the QB
if (typeof GameUI !== 'undefined') {
  const _ps = GameUI.presnap;
  GameUI.presnap = function () { if (x34Auto()) { this.hidePresnap && this.hidePresnap(); return; } return _ps.apply(this, arguments); };
  // the coach decides on extra points, two-point tries and onside kicks
  const _pat = GameUI.showPatChoice;
  GameUI.showPatChoice = function () {
    if (!x34Locked()) return _pat.apply(this, arguments);
    const us = userSide(), two = cpuGoesForTwo(us);
    x34CallBanner(two ? 'GO FOR TWO' : 'EXTRA POINT');
    setTimeout(() => { if (!M || M.phase !== 'decide') return; GameUI.hidePlaycall(); if (two) startTwoPt(us); else startKick('pat'); }, 1000);
  };
  const _kc = GameUI.showKickChoice;
  GameUI.showKickChoice = function () {
    if (!x34Locked()) return _kc.apply(this, arguments);
    const us = userSide(), down = M.score[other(us)] - M.score[us], onside = M.qtr >= 4 && M.clock < 150 && down > 0 && down <= 16;
    x34CallBanner(onside ? 'ONSIDE KICK' : 'KICKOFF');
    setTimeout(() => { if (!M || M.phase !== 'decide') return; GameUI.hidePlaycall(); if (onside) onsideKick(); else startKick('kickoff'); }, 1000);
  };
}
// your team's kicker kicks on his own (no aim meter)
const _x34Kick = startKick;
startKick = function (kind) {
  if (!x34Locked()) return _x34Kick.apply(this, arguments);
  const ctx = M.T[M.poss]; if (!ctx || !ctx.isUser) return _x34Kick.apply(this, arguments);
  ctx.isUser = false;
  try { return _x34Kick.apply(this, arguments); } finally { ctx.isUser = true; }
};
function x34LockHtml(C) {
  const me = x31Me(), unit = x34Unit(me.pos);
  if (!unit) return '';
  const off = C.lock === false;
  const how = me.pos === 'QB' ? 'You call the plays and throw the ball, like a real quarterback.'
    : me.pos === 'OL' ? 'The coach calls the plays and the ball is snapped for you; blocks are automatic, so watch him work.'
    : 'The coach calls every play and the ball is snapped for you. You never throw: just play your position.';
  return `<div class="x34lock"><button class="btn xs" data-act="x34Lock">PLAYER LOCK: ${off ? 'OFF' : 'ON'}</button> <small class="muted">${off ? 'You control the whole team in live games.' : `In live games you control only #${me.num} ${esc(me.fn || '')} ${esc(me.ln || '')}. ${how} Drives when the ${unit === 'off' ? 'defense' : 'offense'} is on the field are simmed, and if you're a backup the whole game is.`}</small></div>`;
}

// ---------------------------------------------------------------------
// HIGH SCHOOL SENIOR SEASON (4 games, then Senior Night)
// ---------------------------------------------------------------------
const X34_HS = [['NORTH RIDGE', 'Bulldogs', 'NRG', '#3a3a8a', '#e6e6e6'], ['LAKE CITY', 'Lakers', 'LKC', '#0e6a8a', '#ffd000'], ['ST. AMBROSE', 'Saints', 'STA', '#6a1a1a', '#d8c690'], ['CEDAR FALLS', 'Cougars', 'CFC', '#2a5a2a', '#f28c28'], ['IRON VALLEY', 'Hammers', 'IVH', '#4a4a4a', '#ff6a13'], ['SUMMIT', 'Eagles', 'SME', '#1d3557', '#a8dadc']];
const _x34Create = x31Create;
x31Create = function () {
  _x34Create.apply(this, arguments);
  const C = window.X31C; if (!C) return;
  C.stage = 'hs'; C.hsG = []; C.hsBonus = 0; C.lock = true;
  C.hsOpp = shuffle(X34_HS.slice()).slice(0, 4).map((o, i) => o.concat(0.3 + i * 0.15));
  x31Save();
};
const _x34BaseStars = x31BaseStars;
x31BaseStars = function (ovr) { const C = window.X31C; return _x34BaseStars.apply(this, arguments) + (C && C.stage !== 'college' && C.hsBonus || 0); };
function x34HsGrade(C, hs, as, line) {
  const won = hs > as, G = X31_GOALS[C.p.pos];
  let sc = 0, met = 0;
  for (const g of G) { const v = x31GoalVal(g[0], line, won); sc += typeof v === 'boolean' ? (v ? 1 : 0) : g[1] ? Math.min(1.25, v / g[1]) : 1; if (x31GoalMet(g, line, won)) met++; }
  const score = sc / G.length * 40 + met * 10 + (won ? 15 : 0) + (won && Math.abs(hs - as) <= 8 ? 10 : 0) - (line.int || 0) * 5;
  const grade = score >= 95 ? 'A+' : score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F';
  C.hsBonus = clamp(C.hsBonus + { 'A+': 0.25, A: 0.15, B: 0.05, C: -0.05, D: -0.15, F: -0.25 }[grade], -0.75, 0.75);
  const o = C.hsOpp[C.hsG.length];
  C.hsG.push({ opp: o[0], won, sc: `${Math.max(hs, as)}-${Math.min(hs, as)}`, line: x30LineTxt(line), grade });
  C.int = null; // scouts take another look
  x31Save(); x31Show();
  modal(`<h2>${won ? 'WIN' : 'LOSS'} ${Math.max(hs, as)}-${Math.min(hs, as)} vs ${esc(o[0])}</h2><p><b>${esc(C.p.fn)} ${esc(C.p.ln)}:</b> ${esc(x30LineTxt(line))}</p><p>GAME GRADE <b class="y">${grade}</b> · STOCK ${x30Stars(Math.round(x31BaseStars(C.p.ovr) * 2) / 2)}</p>
    <p class="small muted">${grade === 'A+' || grade === 'A' ? 'Scouts are buzzing.' : grade === 'B' ? 'A solid night.' : 'Scouts noticed. Not in a good way.'}</p><div class="center"><button class="btn" data-act="closeModal">CONTINUE</button></div>`);
}
function x34HsPlay(mode) {
  const C = X31C, i = C.hsG.length, o = C.hsOpp[i]; if (!o) return;
  const [us] = x31HsTeams(C), them = x30MkTeam([o[0], o[1], o[2], o[3], o[4], 'MW', o[5]], 901); them.city = o[0];
  C.starter = true;
  const fin = (hs, as, stats, pre) => { const line = x30AddLine({}, (stats && stats[C.p.id]) || {}); if (pre) x30AddLine(line, x30SimLine(C.p, 0.72)); x34HsGrade(C, hs, as, line); };
  if (mode === 'sim') { const r = simGame(us, them, true, true); if (r.hs === r.as) r.hs += 3; return fin(r.hs, r.as, { [C.p.id]: x30SimLine(C.p, 1, 2) }); }
  const W = { schools: { 900: us, 901: them }, user: 900, diff: C.diff };
  x30Kickoff(W, { h: 900, a: 901, name: `SENIOR SEASON · GAME ${i + 1}` }, mode, res => { x31Show(); fin(res.hs, res.as, res.stats, mode === 'q4' && !(res.pre && res.pre.seeded)); });
}
function x34HsHtml(C) {
  const p = C.p, i = C.hsG.length, o = C.hsOpp[i], sch = x31Interested(C).map(id => C.W.schools[id]);
  const games = C.hsG.map((g, k) => `<tr><td>GAME ${k + 1}</td><td>${g.won ? '<b class="pos">W</b>' : '<b class="neg">L</b>'} ${g.sc} vs ${esc(g.opp)}</td><td class="small">${esc(g.line)}</td><td><b>${g.grade}</b></td></tr>`).join('');
  const next = o ? `<h3>GAME ${i + 1} OF 4 · ${esc(C.hs.name)} VS ${esc(o[0])} ${esc(o[1].toUpperCase())}</h3>
      <p class="small muted">Every game moves your star rating. Big games get more scouts to Senior Night.</p>${x34LockHtml(C)}
      <div class="center"><button class="btn big" data-act="x34Hs" data-m="full">PLAY FULL GAME ▶</button><button class="btn" data-act="x34Hs" data-m="q4">PLAY THE 4TH QUARTER</button><button class="btn" data-act="x34Hs" data-m="sim">SIM GAME</button></div>`
    : `<h3>THE REGULAR SEASON IS OVER</h3><p>One game left: Senior Night against ${esc(x31Foe(C)[0])}, with the district title on the line.</p><div class="center"><button class="btn big" data-act="x34ToSN">ON TO SENIOR NIGHT ▶</button></div>`;
  return `<div class="homegrid"><div><div class="panel x30next"><h2 class="y" style="font-size:12px">SENIOR SEASON</h2>${next}</div>
    <div class="panel"><h3>YOUR GAMES</h3><table class="tbl">${games || '<tr><td class="muted">Your season starts now.</td></tr>'}</table></div></div>
    <div><div class="panel"><h3>RECRUITING STATUS</h3><p>${x30Stars(Math.round(x31BaseStars(p.ovr) * 2) / 2)} · OVR ${p.ovr}</p>${sch.map(t => `<div>${teamChip(t)} ${esc(t.city)} ${esc(t.name)} <small class="muted">${x30Stars(t.prest)}</small></div>`).join('')}</div>${x31CardHtml(C, p)}</div></div>`;
}

// ---------------------------------------------------------------------
// teammates, position coach, locker room
// ---------------------------------------------------------------------
const X34_ROOM = ['"Dining hall has waffles on Thursdays now. Life is good."', '"You see the film from last week? You were flying."', '"My mom sent cookies. I saved you, like, two."', '"Midterms are killing me. You studying tonight?"', '"Big crowd this week. Don\'t look up, just play."', '"Coach yelled at me for ten minutes today. Ten."'];
function x34Mates(C) {
  if (C.mates || C.stage !== 'college') return C.mates;
  const t = x31Team(), me = x31Me(); if (!t || !me) return null;
  const room = pick(t.roster.filter(q => q !== me && q.pos !== me.pos && q.cls <= 1)) || pick(t.roster.filter(q => q !== me));
  const riv = t.roster.filter(q => q !== me && q.pos === me.pos).sort((a, b) => b.ovr - a.ovr)[0];
  C.mates = { room: room ? { n: `${room.fn} ${room.ln}`, pos: room.pos } : null, rival: riv ? { n: `${riv.fn} ${riv.ln}`, id: riv.id } : null, coach: `Coach ${pick(X33_LN)}`, school: C.school };
  C.lr = [`${C.mates.coach} (${me.pos} coach): "Welcome. Nobody here cares where you came from. Show me."`];
  if (C.mates.room) C.lr.unshift(`${C.mates.room.n} (roommate, ${C.mates.room.pos}): "Top bunk's mine. Welcome to ${t.city}."`);
  return C.mates;
}
function x34LockerTalk(C, R) {
  const M8 = x34Mates(C); if (!M8 || !R) return;
  const out = [];
  const g = R.grade;
  out.push(`${M8.coach}: ${g === 'A' ? '"That is the standard. Stack another one."' : g === 'B' ? '"Good work. Clean up the little things."' : g === 'C' ? '"Average. We don\'t recruit average."' : g === 'D' || g === 'F' ? '"Film room. 6 AM. Bring a notebook."' : R.starter ? '' : '"Keep grinding. Your number is coming."'}`);
  if (M8.rival) out.push(R.starter ? `${M8.rival.n} is watching you take his reps. He's not happy about it.` : `${M8.rival.n} keeps the starting job this week.`);
  if (M8.room && rnd() < 0.6) out.push(`${M8.room.n}: ${pick(X34_ROOM)}`);
  C.lr = out.filter(x => !/: $/.test(x)).concat(C.lr || []).slice(0, 8);
}
function x34LockerHtml(C) {
  if (!x34Mates(C)) return '';
  return `<div class="panel"><h3>LOCKER ROOM</h3>${(C.lr || []).slice(0, 6).map(x => `<div class="small x30news">${esc(x)}</div>`).join('')}</div>`;
}

// ---------------------------------------------------------------------
// the college week: lock, promises, redshirt, big games, Golden Helmet, locker room
// ---------------------------------------------------------------------
function x34Mine(C) { return id => { const me = x31Me(); return me && id === me.id; }; }
const _x34WeekHtml = x31WeekHtml;
x31WeekHtml = function (C) {
  let h = _x34WeekHtml.apply(this, arguments);
  if (C.review) return h;
  const me = x31Me(), W = C.W, top = [];
  if (C.promScene === 'broken') top.push(`<div class="panel x30next"><h3>A BROKEN PROMISE</h3><p>Four games in, and you've barely seen the field. The coach who sat in your living room and promised you'd start as a freshman won't look you in the eye.</p>
    <div class="center"><button class="btn" data-act="x34Prom" data-c="stay">STAY AND FIGHT (+TRUST, +4 SP)</button><button class="btn" data-act="x34Prom" data-c="leave">I'M TRANSFERRING AFTER THE SEASON</button></div></div>`);
  if (me.cls === 0 && !C.rsUsed && W.phase === 'regular' && C.season && C.season.gp === 0 && W.week === 1 && !x31Starter(C))
    top.push(`<div class="panel"><h3>REDSHIRT THIS SEASON?</h3><p class="small">You're not starting yet. Sit out this year: you don't play, but you train with the team and grow more, and the year doesn't count against your eligibility.</p><div class="center"><button class="btn" data-act="x34Rs">REDSHIRT THIS YEAR</button></div></div>`);
  if (C.rs) top.push('<div class="panel"><p class="y">REDSHIRT YEAR: you are training, not playing. Your class stays the same next season.</p></div>');
  const g = x30UserGame(W);
  if (g) {
    const opp = W.schools[g.h === W.user ? g.a : g.h], big = W.phase !== 'regular' ? 'POSTSEASON' : x30Rival(W, W.user).id === opp.id ? 'RIVALRY WEEK' : x30RankOf(W, opp) && x30RankOf(W, opp) <= 10 ? 'TOP-10 OPPONENT' : '';
    if (big) h = h.replace('<div class="x30stakes">', `<div class="x30stakes"><div class="pos">★ ${big}: earn a B or better for +3 bonus skill points</div>`);
  }
  h = h.replace('<div class="center"><button class="btn big" data-act="x31Play"', x34LockHtml(C) + '<div class="center"><button class="btn big" data-act="x31Play"');
  return top.join('') + h + `<div class="homegrid"><div>${x34LockerHtml(C)}</div><div>${x33WatchHtml(W, x34Mine(C))}</div></div>`;
};
const _x34Play = x31PlayWeek;
x31PlayWeek = function (mode) {
  const C = X31C, W = C.W, me = x31Me(), g = x30UserGame(W);
  if (C.rs && me) me.inj = { type: 'Redshirt', wk: 2, rs: 1 };
  C.bigGoal = null;
  if (g) {
    const opp = W.schools[g.h === W.user ? g.a : g.h], rival = x30Rival(W, W.user).id === opp.id;
    const kind = W.phase !== 'regular' ? 'post' : rival ? 'rival' : x30RankOf(W, opp) && x30RankOf(W, opp) <= 10 ? 'ranked' : null;
    if (kind && !C.rs) {
      C.bigGoal = kind;
      const key = `${W.year}:${W.phase}:${W.week}`;
      if (mode !== 'sim' && C.bigSeen !== key) {
        C.bigSeen = key;
        const M8 = x34Mates(C) || {}, t = x31Team();
        const txt = kind === 'rival' ? `${x30Trophy(W.user)} week. The whole campus is painted ${t.name.toLowerCase()} colors and somebody stole ${opp.city}'s mascot costume again.` : kind === 'post' ? `${g.name || 'The postseason'}. Everything you did since August comes down to sixty minutes.` : `${opp.city} is ranked #${x30RankOf(W, opp)}. National TV. Scouts in the press box.`;
        return x31Story([
          { who: kind === 'rival' ? 'RIVALRY WEEK' : 'BIG GAME', art: x31Art('stands', C), txt },
          { who: M8.coach || 'POSITION COACH', art: x31Art('locker', { hs: t }), txt: `"Games like this make careers, ${me.fn}. Give me a B or better and I'll make sure the staff notices." (+3 bonus skill points)`, btn: 'TO THE FIELD ▶' },
        ], () => _x34Play.call(this, mode));
      }
    }
  }
  return _x34Play.apply(this, arguments);
};
const _x34After = x31AfterWeek;
x31AfterWeek = function () {
  const C = X31C, W = C.W, me = x31Me();
  try {
    // your real stat line joins the national leaderboards and the Golden Helmet race
    if (me && C.season && Array.isArray(W.schools)) x33Ps(W)[me.id] = { n: `${me.fn} ${me.ln}`, pos: me.pos, t: C.school, g: C.season.gp, l: Object.assign({}, C.season.line), me: 1 };
    const R = C.lastRecap;
    if (R && C.bigGoal) { if (R.grade === 'A' || R.grade === 'B') { C.sp += 3; R.sp += 3; R.notes.push('BIG GAME BONUS: +3 skill points'); } C.bigGoal = null; }
    if (R) x34LockerTalk(C, R);
    // did the coach keep his promise?
    if (!C.promChecked && !C.rs && me.cls === 0 && C.prom === 'START AS A FRESHMAN' && W.phase === 'regular' && W.week >= 5) {
      C.promChecked = true;
      if (C.season.gs < 2) C.promScene = 'broken';
      else { C.trust = clamp(C.trust + 3, 0, 100); (C.lr || (C.lr = [])).unshift(`${(x34Mates(C) || {}).coach || 'Your coach'}: "Told you you'd start. I keep my word."`); }
    }
  } catch (e) { console.warn(e); }
  return _x34After.apply(this, arguments);
};
const _x34SeasonEnd = x31SeasonEnd;
x31SeasonEnd = function (C) {
  const already = C.endDone === C.W.year;
  _x34SeasonEnd.apply(this, arguments);
  if (already) return;
  try {
    const W = C.W, me = x31Me(), S = C.seasons[C.seasons.length - 1];
    // the Golden Helmet goes to the top of the watch list
    const gh = x33GhWinner(W), tag = `${W.year} THE GOLDEN HELMET`;
    S.aw = (S.aw || []).filter(a => a !== 'THE GOLDEN HELMET'); C.awards = C.awards.filter(a => a !== tag);
    if (gh) { (W.ghHist || (W.ghHist = [])).unshift(gh); W.news.unshift(`${W.schools[gh.t].city} ${gh.pos} ${gh.n} wins the Golden Helmet.`); }
    if (gh && gh.id === me.id && S.gs >= 6) { S.aw.unshift('THE GOLDEN HELMET'); C.awards.push(tag); }
    const rank = x33Watch(W, 10).findIndex(x => x.id === me.id); S.ghRank = rank >= 0 ? rank + 1 : 0;
    if (C.rs) { me.inj = null; x30Grow(me, 3); S.rs = 1; S.aw.push('REDSHIRT'); S.ovr = me.ovr; }
  } catch (e) { console.warn(e); }
};
const _x34Next = x31NextSeason;
x31NextSeason = function () {
  const C = X31C, rs = C.rs;
  _x34Next.apply(this, arguments);
  if (rs) { const me = x31Me(); me.cls--; me.exp = me.cls; C.rs = false; x31Save(); x31Show(); }
};
const _x34EndHtml = x31SeasonEndHtml;
x31SeasonEndHtml = function (C) {
  let h = _x34EndHtml.apply(this, arguments);
  const me = x31Me(), S = C.seasons[C.seasons.length - 1];
  if (C.freeTransfer && me.cls < 3 && !h.includes('x31Portal')) h = h.replace('<div class="center">', `<p class="y">The coach broke his promise. You can transfer without it counting against you.</p><div class="center"><button class="btn" data-act="x31Portal">ENTER THE TRANSFER PORTAL</button>`);
  if (S && S.ghRank) h = h.replace('<p>NIL earnings', `<p>GOLDEN HELMET RACE: finished <b>#${S.ghRank}</b></p><p>NIL earnings`);
  return h;
};
const _x34Transfer = x31Transfer;
x31Transfer = function () {
  const C = X31C, free = C.freeTransfer;
  C.mates = null; C.lr = [];
  _x34Transfer.apply(this, arguments);
  if (free) { C.freeTransfer = false; C.transfers = Math.max(0, C.transfers - 1); x31Save(); }
};

// ---------------------------------------------------------------------
// trophy case and leaders tabs
// ---------------------------------------------------------------------
function x34TrophyHtml(C) {
  const me = x31Me(), cup = (a, big) => `<div class="x34tro ${big ? 'big' : ''}"><i></i><span>${esc(a)}</span></div>`;
  const big = a => /GOLDEN HELMET|NATIONAL CHAMPION|ALL-AMERICAN/.test(a);
  const schools = [...new Set(C.seasons.map(s => s.school).concat(C.school != null ? [C.school] : []))].map(id => C.W.schools[id]).filter(Boolean);
  return `<div class="homegrid"><div><div class="panel"><h3>TROPHY CASE</h3><div class="x34case">${C.awards.length ? C.awards.map(a => cup(a, big(a))).join('') : '<p class="muted small">Empty for now. Win some games.</p>'}</div></div></div>
    <div><div class="panel"><h3>KEEPSAKES</h3>
      ${C.snRes ? `<p>SENIOR NIGHT · ${esc(C.hs.name)} ${C.snRes.won ? 'won' : 'lost'} ${Math.max(C.snRes.hs, C.snRes.as)}-${Math.min(C.snRes.hs, C.snRes.as)} · grade <b>${C.snRes.grade}</b></p>` : ''}
      ${C.stars ? `<p>RECRUIT: ${x30Stars(C.stars)}</p>` : ''}
      ${schools.length ? `<p>SIGNING-DAY HAT${schools.length > 1 ? 'S' : ''}: ${schools.map(t => teamChip(t, true)).join(' ')}</p>` : ''}
      ${C.pro ? `<div class="x34card" style="--c1:${C.pro.c1};--c2:${C.pro.c2}"><b>${C.pro.pick ? `ROUND ${C.pro.round} · PICK ${C.pro.pick}` : 'UNDRAFTED'}</b><span>${esc(me.fn)} ${esc(me.ln)}</span><small>${esc(C.pro.city)} ${esc(C.pro.name)}</small></div>` : ''}
      ${C.retire ? `<p class="${C.retire.hof ? 'y' : ''}">${C.retire.hof ? 'HALL OF FAME: INDUCTED' : 'RETIRED'} · ${esc(C.retire.line || '')}</p>` : ''}</div></div></div>`;
}
const _x34Render = x31Render;
x31Render = function () {
  const C = window.X31C; if (!C) return _x34Render.apply(this, arguments);
  const want = X30UI.tab, extra = ['leaders', 'trophies'];
  if (extra.includes(want)) X30UI.tab = 'home';
  _x34Render.apply(this, arguments);
  try {
    if (C.stage === 'hs') {
      $('#x30Top').innerHTML = $('#x30Top').innerHTML.replace('RECRUITING</div>', 'SENIOR SEASON</div>');
      const b = document.querySelector('#x30Nav [data-t="home"]'); if (b) b.textContent = 'SENIOR SEASON';
      if (X30UI.tab === 'home' && !extra.includes(want)) $('#x30Body').innerHTML = x34HsHtml(C);
    }
    const nav = $('#x30Nav');
    if (C.stage === 'college' || C.stage === 'draft' || C.stage === 'pro' || C.stage === 'retired') nav.insertAdjacentHTML('beforeend', `<button class="tab" data-act="x30Tab" data-t="leaders">LEADERS</button>`);
    nav.insertAdjacentHTML('beforeend', `<button class="tab" data-act="x30Tab" data-t="trophies">TROPHY CASE</button>`);
    if (extra.includes(want)) {
      X30UI.tab = want;
      nav.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.t === want));
      $('#x30Body').innerHTML = want === 'leaders' ? x33LeadersHtml(C.W, x34Mine(C)) : x34TrophyHtml(C);
    }
  } catch (e) { console.warn(e); }
};

// ---------------------------------------------------------------------
// before the draft: mock draft and team interviews
// ---------------------------------------------------------------------
const X34_IV = [
  ['Tell us about the worst game you ever played.', [['I own it. I watched that film ten times and fixed it.', 2], ['Honestly, my line let me down that day.', -2], ['I don\'t really have bad games.', -1]]],
  ['Why should we pick you over the next guy at your position?', [['Nobody will outwork me. Ask my coaches.', 2], ['My stats speak for themselves.', 0], ['Because I\'m better. Easy.', -1]]],
  ['How do you handle being benched?', [['I study harder and earn it back.', 2], ['I\'d ask for a trade, honestly.', -2], ['I\'d be frustrated, but I\'d stay ready.', 1]]],
  ['What do you do on a Friday night?', [['Film, then sleep. Game day is Saturday.', 1], ['Hang with my teammates, keep it low key.', 1], ['Wherever the party is!', -2]]],
  ['Who\'s the best player you ever faced?', [['A guy who made me better every rep in practice.', 2], ['Nobody special. I\'m the best I\'ve faced.', -1], ['Too many to name. I respect them all.', 1]]],
];
async function x34Mock(C) {
  const me = x31Me(); if (!me) return;
  let L = null; if (C.link) L = await parseSave(LS.get(slotKey(C.link))).catch(() => null);
  const pro = { pos: me.pos, ovr: me.ovr, pot: Math.min(me.pot, me.ovr + 6) };
  const aw = C.awards.join(' '), dv = draftValue(pro) + (/GOLDEN HELMET/.test(aw) ? 6 : 0) + (/ALL-AMERICAN/.test(aw) ? 3 : 0) + ((C.combine && C.combine.bonus) || 0);
  let mid, teams;
  if (L && L.draftClass) {
    mid = L.draftClass.filter(q => draftValue(q) > dv).length + 1;
    const order = L.teams.slice().sort((a, b) => (a.w - a.l) - (b.w - b.l) || teamRatings(a).ovr - teamRatings(b).ovr);
    teams = [0, 1, 2].map(k => order[(clamp(mid, 1, 224) - 1 + k * 2) % 32]).map(t => ({ abbr: t.abbr, city: t.city, name: t.name, c1: t.c1, c2: t.c2 }));
  } else {
    mid = clamp(Math.round((90 - dv) * 9), 1, 260);
    teams = shuffle(TEAM_DATA.slice()).slice(0, 3).map(d => ({ abbr: d[2], city: d[0], name: d[1], c1: d[3], c2: d[4] }));
  }
  C.mock = { mid, lo: Math.max(1, mid - 4), hi: mid + 6 };
  if (!C.iv) C.iv = teams.map((t, i) => ({ t, q: (i + rint(0, 4)) % X34_IV.length, a: null }));
  x31Save();
  if (X30UI.mode === 'career' && C.stage === 'draft') x31Render();
}
function x34PickTxt(n) { return n > 224 ? 'UNDRAFTED' : `ROUND ${Math.ceil(n / 32)} (PICK ${n})`; }
const _x34DraftHtml = x31DraftHtml;
x31DraftHtml = function (C) {
  if (C.stage === 'retired') return x34RetiredHtml(C);
  if (C.stage === 'hs') return '';
  const h = _x34DraftHtml.apply(this, arguments);
  if (C.stage !== 'draft') return h;
  if (!C.mock) { setTimeout(() => x34Mock(C), 0); return h; }
  const M8 = C.mock;
  const iv = (C.iv || []).map((x, i) => { const Q = X34_IV[x.q];
    return `<div class="panel"><h3>${teamChip(x.t)} INTERVIEW: ${esc(x.t.city)} ${esc(x.t.name)}</h3><p>"${esc(Q[0])}"</p>${x.a == null ? Q[1].map(([t], k) => `<button class="btn xs x34ans" data-act="x34Iv" data-i="${i}" data-k="${k}">${esc(t)}</button>`).join('') : `<p class="small">You: "${esc(Q[1][x.a][0])}" <b class="${Q[1][x.a][1] > 0 ? 'pos' : Q[1][x.a][1] < 0 ? 'neg' : 'muted'}">${Q[1][x.a][1] > 0 ? 'They loved it.' : Q[1][x.a][1] < 0 ? 'Their GM frowned.' : 'No reaction.'}</b></p>`}</div>`; }).join('');
  return `<div class="homegrid"><div>${h}<div class="panel"><h3>MOCK DRAFT</h3><p>Projected: <b class="y">${x34PickTxt(M8.mid)}</b></p><p class="small muted">Range: ${x34PickTxt(M8.lo)} to ${x34PickTxt(M8.hi)}. Good interviews move you up.</p></div></div><div>${iv}</div></div>`;
};

// ---------------------------------------------------------------------
// THE PRO CHAPTER
// ---------------------------------------------------------------------
const X34_BRANDS = ['BOLT SNEAKERS', 'THUNDER COLA', 'IRONCLAD TRUCKS', 'PIXEL PALACE GAMES', 'GRIDIRON GRILL', 'NORTHSTAR BANK', 'FROSTBITE SPORTS DRINK'];
function x34Hof(p) { return (p.ap || 0) * 12 + (p.rings || 0) * 8 + (p.aw || []).length * 6 + (p.yrs || 0) * 3 + Math.max(0, (p.peak || p.ovr) - 80) * 2; }
async function x34ProLoad(C) {
  const el = $('#x34pro'); if (!el || !C.pro) return;
  const L = await parseSave(LS.get(slotKey(C.pro.slot))).catch(() => null);
  if (!L) { el.innerHTML = '<h3>THAT FRANCHISE SAVE IS GONE</h3><p>Your pro career lived in that save. You can still retire and coach.</p>'; return; }
  let p = null, team = null, where = '';
  for (const t of L.teams) for (const q of t.roster.concat(t.ps || [])) if (q.id === C.pro.pid || (q.x31career && q.x31career.name === `${x31Me().fn} ${x31Me().ln}` && !C.pro.pid)) { p = q; team = t; }
  if (!p) { p = (L.fa || []).find(q => q.id === C.pro.pid || q.x31career); if (p) where = 'FREE AGENT'; }
  if (!p) {
    const h = (L.hof || []).find(x => x.id === C.pro.pid);
    C.stage = 'retired'; C.retire = C.retire || { hof: !!h, line: h ? h.line : '', yrs: h ? h.yrs : 0, by: 'league' };
    x31Save(); return x31Show();
  }
  window._x34L = L; window._x34P = p;
  if (!C.pro.pid) C.pro.pid = p.id;
  // endorsements every new pro season, skill points as the weeks go by
  const seen = C.pro.seen || C.pro.season || L.season;
  if (L.season > seen) {
    for (let y = seen + 1; y <= L.season; y++) { const amt = Math.round(Math.max(0, p.ovr - 60) * 1500 + (p.ap || 0) * 25000 + (p.rings || 0) * 20000); if (amt > 0) { (C.pro.deals || (C.pro.deals = [])).unshift({ y, b: pick(X34_BRANDS), amt }); C.cash += amt; } }
  }
  C.pro.seen = L.season;
  const wk = (L.season - (C.pro.season || L.season)) * 18 + (L.week || 0) + (L.phase === 'regular' ? 0 : 17);
  if (C.pro.wk == null) C.pro.wk = wk;
  if (wk > C.pro.wk) { C.pro.sp = (C.pro.sp || 0) + Math.floor((wk - C.pro.wk) * 0.6); C.pro.wk = wk; }
  x31Save();
  const s = p.stats || {}, cs = Object.assign({}, p.cs || {}); for (const k in s) cs[k] = (cs[k] || 0) + s[k];
  const hof = x34Hof(p), w = OVR_W[p.pos], keys = ATTRS.filter(k => w[k]);
  const c = p.contract;
  el.innerHTML = `<h3>${team ? teamChip(team, true) : ''} ${esc(p.fn)} ${esc(p.ln)} · ${p.pos} · ${team ? `${esc(team.city)} ${esc(team.name)}` : where}</h3>
    <p>OVR <b class="${ovrCls(p.ovr)}">${p.ovr}</b> · AGE ${p.age} · ${L.season} ${L.phase === 'regular' ? 'WEEK ' + L.week : String(L.phase || '').toUpperCase()}${c ? ` · CONTRACT ${money(c.sal)} × ${c.yrs} YR` : ''}</p>
    <p>THIS SEASON: ${esc(statTxt(s) || 'no stats yet')}</p><p>CAREER: ${esc(statTxt(cs) || 'no stats yet')} · ${p.yrs || 0} seasons${p.ap ? ` · ${p.ap}× ALL-PRO` : ''}${p.rings ? ` · ${p.rings}× CHAMPION` : ''}</p>
    ${(p.aw || []).length ? `<p class="y small">${p.aw.map(esc).join(' · ')}</p>` : ''}
    <p>HALL OF FAME TRACKER</p><div class="x30bar" style="width:100%"><i style="width:${clamp(hof, 0, 100)}%;background:${hof >= 100 ? '#ffd000' : '#58d854'}"></i></div><p class="small muted">${hof >= 100 ? 'A lock for the Hall of Fame.' : `${hof}/100: All-Pro nods, titles, awards and long careers get you in.`}</p>
    <h3>TRAINING · <b class="y">${C.pro.sp || 0}</b> SKILL POINTS</h3><p class="small muted">You earn points as the weeks go by in your franchise season. Spending them changes him in the franchise save.</p>
    ${keys.map(k => `<div class="x31rate"><span>${esc(ATTR_NAMES[k] || k).toUpperCase()}</span><div class="x30bar" style="width:100px"><i style="width:${p.a[k]}%"></i></div><b>${p.a[k]}</b><button class="btn xs" data-act="x34ProUp" data-k="${k}">+ (${x31Cost(p.a[k])})</button></div>`).join('')}
    <h3>ENDORSEMENTS · CASH $${Math.round(C.cash).toLocaleString()}</h3>${(C.pro.deals || []).slice(0, 5).map(d => `<div class="small">${d.y}: ${esc(d.b)} · $${d.amt.toLocaleString()}</div>`).join('') || '<p class="muted small">Play well and the brands will call after the season.</p>'}
    <div class="center"><button class="btn big" data-act="x31GoPro">PLAY IN FRANCHISE MODE ▶</button><button class="btn danger" data-act="x34Retire">RETIRE NOW</button><button class="btn" data-act="x30Quit">TITLE SCREEN</button></div>`;
}
x31ProHtml = function (C) {
  setTimeout(() => x34ProLoad(C), 0);
  return `<div class="panel x30next" id="x34pro"><h3>LOADING YOUR PRO CAREER…</h3></div><div class="panel"><h3>COLLEGE CAREER</h3>${x31CareerHtml(C)}</div>`;
};
async function x34Retire(C) {
  const L = window._x34L, p = window._x34P; if (!L || !p) return;
  for (const t of L.teams) { t.roster = t.roster.filter(q => q !== p); if (t.ps) t.ps = t.ps.filter(q => q !== p); }
  L.fa = (L.fa || []).filter(q => q !== p);
  const cs = Object.assign({}, p.cs || {}); for (const k in (p.stats || {})) cs[k] = (cs[k] || 0) + p.stats[k];
  const hof = x34Hof(p) >= 100, tm = L.teams.find(t => t.abbr === C.pro.abbr);
  if (hof) { L.hof = L.hof || []; L.hof.unshift({ id: p.id, n: `${p.fn} ${p.ln}`, pos: p.pos, num: p.num, tm: tm ? tm.abbr : '—', yr: L.season, yrs: p.yrs || p.exp, peak: p.peak || p.ovr, aw: (p.aw || []).slice(), ap: p.ap || 0, rings: p.rings || 0, line: statTxt(cs) }); }
  L.news = L.news || []; L.news.unshift(`${p.pos} ${p.fn} ${p.ln} retires after ${p.yrs || p.exp || 0} seasons.${hof ? ' He goes straight into the Hall of Fame.' : ''}`);
  await importSave(JSON.stringify(L), C.pro.slot);
  C.stage = 'retired'; C.retire = { hof, line: statTxt(cs), yrs: p.yrs || p.exp || 0, ap: p.ap || 0, rings: p.rings || 0, by: 'you' };
  x31Save();
  x31Story([
    { who: 'THE PODIUM', art: x31Art('stage', C), txt: `A room full of cameras. ${p.fn} ${p.ln} steps up to the microphone one last time. "From Senior Night in ${C.hs.name} to here. Thank you."` },
    hof ? { who: 'THE HALL OF FAME', art: x31Art('stage', C), txt: `A gold jacket. A bronze bust. ${p.fn} ${p.ln} is a Hall of Famer.`, btn: 'CONTINUE ▶' } : { who: 'THE HALL OF FAME', art: x31Art('locker', C), txt: `The Hall of Fame voters say not yet. ${p.fn} ${p.ln} walks away with his head high.`, btn: 'CONTINUE ▶' },
  ], () => x31Show());
}
function x34RetiredHtml(C) {
  const me = x31Me(), R = C.retire || {};
  return `<div class="panel x30next"><h3>${esc(me.fn)} ${esc(me.ln)} · RETIRED${R.hof ? ' · <span class="y">HALL OF FAME</span>' : ''}</h3>
    <p>${R.yrs || 0} pro seasons${R.ap ? ` · ${R.ap}× All-Pro` : ''}${R.rings ? ` · ${R.rings}× champion` : ''}${R.line ? ` · ${esc(R.line)}` : ''}</p>
    <p>COLLEGE AWARDS: ${C.awards.length} · CAREER EARNINGS $${Math.round(C.cash).toLocaleString()}</p>
    <div class="center"><button class="btn big" data-act="x31Coach">COACH IN COLLEGE MODE ▶</button><button class="btn" data-act="x30Quit">TITLE SCREEN</button></div>
    <h3>COLLEGE CAREER</h3>${x31CareerHtml(C)}</div>`;
}
// the career slot card names the stage
const _x34Sum = x32Sum;
x32Sum = function (mode, o) {
  const s = _x34Sum.apply(this, arguments);
  try { if (mode === 'career' && o.stage === 'hs') s.s = s.s.replace('DRAFT', 'SENIOR SEASON'); if (mode === 'career' && o.stage === 'retired') s.s = s.s.replace(/·[^·]*$/, '· RETIRED' + (o.retire && o.retire.hof ? ' (HALL OF FAME)' : '')); } catch (e) { }
  return s;
};

// ---------------------------------------------------------------------
// clicks
// ---------------------------------------------------------------------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x34"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.init(); SFX.click(); } catch (e) { }
  const d = b.dataset, C = window.X31C; if (!C) return;
  try {
    if (d.act === 'x34Lock') { C.lock = C.lock === false; x31Save(); return x31Render(); }
    if (d.act === 'x34Hs') return x34HsPlay(d.m);
    if (d.act === 'x34ToSN') { C.stage = 'sn'; C.int = null; x31Save(); return x31Show(); }
    if (d.act === 'x34Rs') return askYes('Redshirt this season? You won\'t play at all this year, but you\'ll grow more and keep a year of eligibility.', () => { closeModal(); C.rs = true; C.rsUsed = true; x31Save(); x31Render(); toast('Redshirt year.'); });
    if (d.act === 'x34Prom') {
      if (d.c === 'stay') { C.trust = clamp(C.trust + 10, 0, 100); C.sp += 4; toast('You stay and fight.'); }
      else { C.freeTransfer = true; C.trust = clamp(C.trust - 5, 0, 100); toast('You can transfer after the season without it counting.'); }
      C.promScene = null; x31Save(); return x31Render();
    }
    if (d.act === 'x34Iv') { const x = C.iv[+d.i]; if (!x || x.a != null) return; x.a = +d.k; C.combine = C.combine || {}; C.combine.bonus = (C.combine.bonus || 0) + X34_IV[x.q][1][x.a][1]; C.mock = null; x31Save(); return x31Render(); }
    if (d.act === 'x34ProUp') {
      const p = window._x34P, k = d.k; if (!p || p.a[k] >= 99) return;
      const c = x31Cost(p.a[k]); if ((C.pro.sp || 0) < c) return toast('Not enough skill points.', true);
      C.pro.sp -= c; p.a[k]++; p.ovr = calcOvr(p.pos, p.a); if (p.ovr > p.pot) p.pot = p.ovr;
      x31Save(); return importSave(JSON.stringify(window._x34L), C.pro.slot).then(() => x34ProLoad(C)).catch(e => console.warn(e));
    }
    if (d.act === 'x34Retire') return askYes('Retire now? He leaves your franchise team, and the Hall of Fame voters decide on his career.', () => { closeModal(); x34Retire(C); });
  } catch (e) { console.warn(e); toast('Something went wrong.', true); }
}, true);

(function () {
  const st = document.createElement('style');
  st.textContent = `.x34lock{margin:6px 0;font-size:8px}.x34ans{display:block;margin:4px 0;text-align:left;white-space:normal}
  .x34case{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px}
  .x34tro{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:7px;text-align:center;color:var(--txt)}
  .x34tro i{display:block;width:26px;height:30px;background:#c0c0c0;clip-path:polygon(0 0,100% 0,85% 45%,60% 60%,60% 80%,80% 80%,80% 100%,20% 100%,20% 80%,40% 80%,40% 60%,15% 45%)}
  .x34tro.big i{background:#ffd000;width:34px;height:40px}
  .x34card{display:inline-flex;flex-direction:column;gap:4px;padding:10px 14px;border:3px solid var(--c2);background:var(--c1);color:#fff;font-size:9px;margin-top:6px}`;
  document.head.appendChild(st);
})();

// help additions for v0.80
(function () {
  if (typeof showHelp !== 'function') return;
  const _h = showHelp;
  showHelp = function () {
    _h.apply(this, arguments);
    try {
      const h = $('#modal .help'); if (!h) return;
      h.insertAdjacentHTML('beforeend', `<h3>CAREER MODE: PLAYING AS YOURSELF</h3><p>With PLAYER LOCK on, you control only your athlete. Unless you're the quarterback, the coach calls every play, the ball is snapped for you, and kicks and 2-point tries are the coach's call too: receivers and backs run their routes while the CPU quarterback throws, and defenders play their spot. A quarterback calls his own plays and throws. When your side is off the field, or you're a backup, those drives sim. Turn the lock off on the week screen.</p>
      <h3>COLLEGE MODE: RUNNING A PROGRAM</h3><p>Use the DEPTH tab to set starters; good backups who sit lose MOOD and may transfer. In the offseason, sign up to 6 transfers from the portal. Invite recruits to a home game with GAME DAY, hire coordinators and learn coach skills in PROGRAM, and swap non-conference games on the SCHEDULE tab before week 1.</p>`);
    } catch (e) { }
  };
})();

// BETA tags: a corner badge on the Career/College screen and on their title-screen buttons
(function () {
  const st = document.createElement('style');
  st.textContent = `#x34call{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:40;pointer-events:none;background:rgba(18,14,30,.92);border:3px solid #ffd000;color:#ffd000;font-size:9px;letter-spacing:1px;padding:8px 14px;text-align:center;opacity:0}#x34call b{display:block;color:#fff;font-size:13px;margin-top:4px}#x34call.on{animation:x34call 1.6s ease forwards}@keyframes x34call{0%{opacity:0}10%{opacity:1}75%{opacity:1}100%{opacity:0}}
  #x30 .x34beta{position:fixed;right:10px;bottom:10px;z-index:30;pointer-events:none;background:#ff4f6d;color:#fff;font-size:9px;letter-spacing:1px;padding:4px 7px 3px;box-shadow:2px 2px 0 #000;text-shadow:1px 1px 0 #7a0a20}
  .menu .x34mode{position:relative}
  .menu .x34mode .x34bt{position:absolute;top:-7px;right:-6px;background:#ff4f6d;color:#fff;font-size:7px;letter-spacing:1px;padding:2px 4px 1px;box-shadow:2px 2px 0 #000;text-shadow:1px 1px 0 #7a0a20}`;
  document.head.appendChild(st);
  const tag = () => {
    const s = document.getElementById('x30');
    if (s && !s.querySelector('.x34beta')) s.insertAdjacentHTML('beforeend', '<div class="x34beta">BETA</div>');
    // Commissioner, Career and College buttons use the same yellow as NEW FRANCHISE
    for (const b of document.querySelectorAll('.menu .x29menu, .menu .x30menu')) {
      const beta = b.classList.contains('x30menu');
      b.classList.remove('x29menu', 'x30menu'); b.classList.add('x34mode');
      if (beta && !b.querySelector('.x34bt')) b.insertAdjacentHTML('beforeend', '<span class="x34bt">BETA</span>');
    }
  };
  tag();
})();

// control hints for the player lock: no throwing or switching hints unless you're the QB
const _x34Hint = typeof x9Hint === 'function' ? x9Hint : null;
x9Hint = function (h) {
  if (_x34Hint) h = _x34Hint(h);
  try {
    if (!x34Auto()) return h;
    const me = M.ctrlEnt, B = M.ball;
    if (M.phase === 'presnap') return offC().isUser ? 'GET SET… THE BALL IS SNAPPED FOR YOU' : 'GET SET… FIND YOUR MAN';
    if (M.phase !== 'live') return h;
    if (!me) return B && B.state === 'air' ? 'BALL IN THE AIR…' : 'YOUR PLAYER ISN\'T IN THIS PART OF THE PLAY';
    if (B && B.holder === me) return h;
    if (me.side === 'off') return 'ARROWS: STEER YOUR ROUTE · Z SPRINT · GET OPEN: THE QB DECIDES WHERE TO THROW';
    return 'ARROWS: MOVE · Z SPRINT · V DIVE TACKLE · STAY WITH YOUR MAN';
  } catch (e) { return h; }
};

// ---------------------------------------------------------------------
// EARLY-DEVELOPMENT NOTICE for Career Mode and College Mode
// shown once per game version on startup, and the first time a beta mode is opened each session
// ---------------------------------------------------------------------
const X34_NOTICE_KEY = 'pixelGridiron.betaNotice';
let x34NoticeSession = false;
function x34Notice(then) {
  if (document.getElementById('x34notice')) return;
  x34NoticeSession = true;
  try { localStorage.setItem(X34_NOTICE_KEY, String(GAME_VERSION.n)); } catch (e) { }
  const el = document.createElement('div'); el.id = 'x34notice';
  el.innerHTML = `<div class="x34nbox" role="dialog" aria-modal="true" aria-labelledby="x34nh">
    <div class="x34ntag">BETA</div>
    <h2 id="x34nh">A QUICK HEADS-UP</h2>
    <p><b class="y">CAREER MODE</b> and <b class="y">COLLEGE MODE</b> are brand new and still in very early development.</p>
    <p>We apologize if you run into bugs, or gameplay that doesn't work quite right yet. We're working on them, and updates are coming often.</p>
    <p class="x34nok"><b>FRANCHISE MODE</b> is up and running as it normally is.</p>
    <p class="small muted">Thanks for playing, and for your patience!</p>
    <button class="btn big" data-act="x34NoticeOk">GOT IT ▶</button>
  </div>`;
  el._then = then;
  document.body.appendChild(el);
  setTimeout(() => { const b = el.querySelector('button'); if (b) b.focus(); }, 30);
}
function x34NoticeClose() {
  const el = document.getElementById('x34notice'); if (!el) return;
  const then = el._then; el.remove();
  if (typeof then === 'function') then();
}
// on window (capture) so it runs before the mode buttons' own handlers
window.addEventListener('click', (ev) => {
  const t = ev.target.closest && ev.target.closest('[data-act]'); if (!t) return;
  if (t.dataset.act === 'x34NoticeOk') { ev.stopImmediatePropagation(); ev.preventDefault(); return x34NoticeClose(); }
  // the first time this session someone opens a beta mode, show the notice before it
  if ((t.dataset.act === 'x31Enter' || t.dataset.act === 'x30Enter') && !x34NoticeSession && t.closest('#title')) {
    ev.stopImmediatePropagation(); ev.preventDefault();
    x34Notice(() => t.click());
  }
}, true);
document.addEventListener('keydown', (e) => { if ((e.key === 'Escape' || e.key === 'Enter') && document.getElementById('x34notice')) { e.preventDefault(); e.stopPropagation(); x34NoticeClose(); } }, true);
window.addEventListener('load', () => {
  let seen = null; try { seen = localStorage.getItem(X34_NOTICE_KEY); } catch (e) { }
  if (seen !== String(GAME_VERSION.n)) setTimeout(() => x34Notice(), 700);
});
(function () {
  const st = document.createElement('style');
  st.textContent = `#x34notice{position:fixed;inset:0;z-index:9000;background:rgba(5,4,12,.82);display:flex;align-items:center;justify-content:center;padding:16px}
  #x34notice .x34nbox{position:relative;width:min(680px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--panel,#1c1636);border:4px solid #ffd000;box-shadow:0 8px 0 #000;padding:34px 32px 28px;text-align:center;animation:x34pop .25s ease-out}
  #x34notice h2{color:#ffd000;font-size:22px;margin:4px 0 18px;letter-spacing:2px}
  #x34notice p{font-size:12px;line-height:1.9;margin:0 0 14px;color:var(--txt,#fff)}
  #x34notice .x34nok{background:rgba(88,216,84,.12);border:2px solid #58d854;padding:10px;color:#58d854}
  #x34notice .x34nok b{color:#58d854}
  #x34notice .btn{margin-top:8px}
  #x34notice .x34ntag{display:inline-block;background:#ff4f6d;color:#fff;font-size:10px;letter-spacing:2px;padding:5px 12px 4px;box-shadow:2px 2px 0 #000;text-shadow:1px 1px 0 #7a0a20}
  @media(max-width:520px){#x34notice .x34nbox{padding:26px 16px 20px}#x34notice h2{font-size:16px}#x34notice p{font-size:10px}}
  @keyframes x34pop{from{transform:scale(.9);opacity:0}to{transform:scale(1);opacity:1}}`;
  document.head.appendChild(st);
})();
