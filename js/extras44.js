// =====================================================================
// extras44: College Mode phase 4, league and legacy
// - a tiered coach tree: 3 tracks x 4 tiers (learn them in order)
// - a COACHES POLL next to the media top 25, and head-to-head tiebreakers
// - league settings: a 4- or 8-team playoff and a conference editor (offseason)
// - a school editor for your program: name, nickname, abbreviation, colors
// - NIL offers to recruits from the booster wallet
// - College Mode achievements, and harder challenge tiers they unlock
// - jump to the pros: a decorated coach can take a Franchise head-coach job
// =====================================================================
'use strict';
function x44On(W) { return X30UI.mode === 'coach' && W && W.coach; }

// ---------- tiered coach tree ----------
X33_PERKS.push(
  ['x44rec', 'RECRUITING LEGEND', '15% more recruiting points every week'],
  ['x44dev', 'MASTER DEVELOPER', 'Every player gains an extra point each offseason'],
  ['x44big', 'BIG-GAME COACH', 'Your team gets an extra edge in rivalry and postseason games'],
  ['x44dyn', 'DYNASTY BUILDER', '20% more coach XP every season'],
);
const X44_TREE = [['RECRUITER', ['silver', 'road', 'closer', 'x44rec']], ['DEVELOPER', ['players', 'dev', 'portal', 'x44dev']], ['GAME DAY', ['plan', 'booster', 'x44big', 'x44dyn']]];
function x44Req(k) { for (const [, ks] of X44_TREE) { const i = ks.indexOf(k); if (i > 0) return ks[i - 1]; } return null; }
const _x44Pts = x30Points;
x30Points = function (W) { const v = _x44Pts.apply(this, arguments); return W && W.coach && x33Perk(W, 'x44rec') ? Math.round(v * 1.15) : v; };
const _x44Prog = x30Progress;
x30Progress = function (W) {
  const notes = _x44Prog.apply(this, arguments);
  try { if (x44On(W) && x33Perk(W, 'x44dev')) for (const n of notes) { const b = n.p.ovr; x30Grow(n.p, 1); n.d += n.p.ovr - b; } } catch (e) { console.warn(e); }
  return notes;
};
function x44BigGame(W, oppId) { return W.phase !== 'regular' || (oppId != null && x30Rival(W, W.user).id === oppId); }
const _x44HcR = x33HcR;
x33HcR = function (W, t) {
  const v = _x44HcR.apply(this, arguments);
  try { if (x44On(W) && t.id === W.user && x33Perk(W, 'x44big') && x44BigGame(W, null)) return v + 5; } catch (e) { }
  return v;
};
const _x44Ctx = mkCtx;
mkCtx = function (team) {
  const c = _x44Ctx.apply(this, arguments);
  try {
    const W = X30UI.W;
    if (team && M && M.opts && M.opts.x30 && x44On(W) && team.id === W.user && x33Perk(W, 'x44big')) {
      const opp = M.opts.home === team ? M.opts.away : M.opts.home;
      if (x44BigGame(W, opp && opp.id)) c.adj += 1;
    }
  } catch (e) { }
  return c;
};
const _x44End = x30SeasonEnd;
x30SeasonEnd = function (W) {
  const run = W.phase === 'done' && x44On(W);
  const r = _x44End.apply(this, arguments);
  try {
    if (run && W.review) {
      const C = W.coach, R = W.review;
      if (x33Perk(W, 'x44dyn')) { const add = Math.round(R.xp * 0.2); C.xp += add; R.xp += add; C.lvl = 1 + Math.floor(C.xp / 1500); }
      if (W.tier === 2) { const cut = round2(R.income * 0.25); W.prog.wallet = round2(Math.max(0, W.prog.wallet - cut)); R.income = round2(R.income - cut); }
      x44Check(W, true);
    }
  } catch (e) { console.warn(e); }
  return r;
};
function x44TreeHtml(W) {
  const pts = x33PerkPts(W), name = {}; for (const [k, n, d] of X33_PERKS) name[k] = [n, d];
  return `<div class="panel"><h3>COACH TREE · ${pts} POINT${pts === 1 ? '' : 'S'}</h3><p class="small muted">You get a point now and one for every coach level. Learn each track from the top down.</p>
    <div class="x44tree">${X44_TREE.map(([tn, ks]) => `<div><h3>${tn}</h3>${ks.map((k, i) => { const has = x33Perk(W, k), req = x44Req(k), open = !req || x33Perk(W, req);
      return `<div class="goal small ${open || has ? '' : 'x44lock'}"><span><b class="${has ? 'y' : ''}">${i + 1}. ${name[k][0]}</b><br><small class="muted">${name[k][1]}</small></span>${has ? '<b class="pos">✓</b>' : open ? `<button class="btn xs" data-act="x33Perk" data-k="${k}" ${pts ? '' : 'disabled'}>LEARN</button>` : '<small class="muted">LOCKED</small>'}</div>`; }).join('')}</div>`).join('')}</div></div>`;
}
const _x44ProgHtml = x30ProgramHtml;
x30ProgramHtml = function (W) {
  let h = _x44ProgHtml.apply(this, arguments);
  if (!x44On(W)) return h;
  try {
    const i = h.lastIndexOf('<div class="panel"><h3>COACH SKILLS');
    if (i >= 0) h = h.slice(0, i) + '</div>' + x44TreeHtml(W);
    h += x44LeagueHtml(W) + x44ProsHtml(W);
  } catch (e) { console.warn(e); }
  return h;
};

// ---------- polls and tiebreakers ----------
function x44Beat(W, a, b) { return W.sched.some(wk => wk.some(g => g.r && ((g.h === a.id && g.a === b.id && g.r.hs > g.r.as) || (g.a === a.id && g.h === b.id && g.r.as > g.r.hs)))); }
const _x44Conf = x30ConfTable;
x30ConfTable = function (W, c) {
  const T = _x44Conf.apply(this, arguments);
  try {
    for (let i = 0; i + 1 < T.length; i++) { const A = T[i], B = T[i + 1]; if (A.cw - A.cl === B.cw - B.cl && A.w - A.l === B.w - B.l && x44Beat(W, B, A) && !x44Beat(W, A, B)) { T[i] = B; T[i + 1] = A; B.x44h2h = 1; } }
  } catch (e) { }
  return T;
};
function x44Coaches(W) {
  const sos = {};
  for (const t of W.schools) { let n = 0, w = 0; for (const wk of W.sched) for (const g of wk) if (g.r && (g.h === t.id || g.a === t.id)) { n++; w += W.schools[g.h === t.id ? g.a : g.h].w; } sos[t.id] = n ? w / n : 0; }
  return W.schools.slice().sort((a, b) => (b.w * 8 - b.l * 7 + sos[b.id] * 1.6 + b.prest * 0.8 + (W.champs[b.conf] === b.id ? 5 : 0)) - (a.w * 8 - a.l * 7 + sos[a.id] * 1.6 + a.prest * 0.8 + (W.champs[a.conf] === a.id ? 5 : 0)));
}
const _x44Stand = x30StandHtml;
x30StandHtml = function (W) {
  const h = _x44Stand.apply(this, arguments);
  try {
    const A = x30Ranks(W).slice(0, 10), B = x44Coaches(W).slice(0, 10);
    const col = (L, t) => `<div class="panel"><h3>${t}</h3><table class="tbl">${L.map((s, i) => `<tr class="${s.id === W.user ? 'x30me' : ''}"><td>${i + 1}</td><td>${teamChip(s)} ${esc(s.city)}</td><td>${s.w}-${s.l}</td></tr>`).join('')}</table></div>`;
    return `<div class="x30grid2">${col(A, 'MEDIA POLL · TOP 10')}${col(B, 'COACHES POLL · TOP 10')}</div><p class="small muted">The coaches poll counts strength of schedule more. Teams tied in the standings are split by head-to-head first. The playoff uses the media poll${W.po8 ? ' and takes 8 teams' : ''}.</p>` + h;
  } catch (e) { console.warn(e); return h; }
};

// ---------- the 8-team playoff ----------
const _x44Games = x30Games;
x30Games = function (W) { if (W.phase === 'qf') return (W.post && W.post.qf) || []; return _x44Games.apply(this, arguments); };
const _x44Adv = x30Advance;
x30Advance = function (W, userRes) {
  if (W.phase === 'qf') {
    const ug = x30UserGame(W);
    if (ug && userRes) x30Record(W, ug, userRes.hs, userRes.as);
    for (const g of W.post.qf) if (!g.r) x30Sim(W, g);
    if (ug) x30AfterUserGame(W, ug);
    const Q = W.post.qf, wn = g => g.r.hs > g.r.as ? g.h : g.a;
    const semis = [{ h: wn(Q[0]), a: wn(Q[3]), semi: 1, name: X30_SEMIS[0] + ' · PLAYOFF SEMIFINAL' }, { h: wn(Q[1]), a: wn(Q[2]), semi: 1, name: X30_SEMIS[1] + ' · PLAYOFF SEMIFINAL' }];
    W.post.bowls = Q.concat(semis, W.post.rest || []); W.post.four = semis.flatMap(s => [s.h, s.a]); W.phase = 'post';
    W.news.unshift(`PLAYOFF SEMIFINALS: ${semis.map(s => W.schools[s.h].abbr + ' vs ' + W.schools[s.a].abbr).join(', ')}.`);
    return;
  }
  const was = W.phase;
  const r = _x44Adv.apply(this, arguments);
  try {
    if (was === 'ccg' && W.phase === 'post' && W.po8) {
      const R = x30Ranks(W), E = R.slice(0, 8);
      W.post.qf = [[0, 7], [1, 6], [2, 5], [3, 4]].map(([a, b]) => ({ h: E[a].id, a: E[b].id, qf: 1, name: `#${a + 1} VS #${b + 1} · PLAYOFF QUARTERFINAL` }));
      const elig = R.slice(8).filter(t => t.w >= 6), rest = [];
      for (let i = 0; i + 1 < elig.length && i / 2 < X30_BOWLS.length; i += 2) rest.push({ h: elig[i].id, a: elig[i + 1].id, name: X30_BOWLS[i / 2] });
      W.post.rest = rest; W.post.bowls = W.post.qf; W.post.four = E.slice(0, 4).map(t => t.id); W.phase = 'qf';
      if (/^PLAYOFF:/.test(W.news[0])) W.news.shift();
      W.news.unshift(`8-TEAM PLAYOFF: ${W.post.qf.map(g => W.schools[g.h].abbr + ' vs ' + W.schools[g.a].abbr).join(', ')}.`);
    }
  } catch (e) { console.warn(e); }
  return r;
};

// ---------- league settings, conference editor and school editor ----------
function x44LeagueHtml(W) {
  const canPO = W.phase === 'regular' || W.phase === 'off' || W.phase === 'done', off = W.phase === 'off';
  const opts = W.schools.map(t => `<option value="${t.id}">${esc(t.abbr)} ${esc(t.city)} · ${X30_CONFS[t.conf]}</option>`).join('');
  return `<div class="homegrid"><div class="panel"><h3>LEAGUE SETTINGS</h3>
    <div class="goal"><span>PLAYOFF FORMAT<br><small class="muted">${canPO ? 'Takes effect when the conference title games end.' : 'Locked during the postseason.'}</small></span>
      <span><button class="btn xs ${W.po8 ? '' : 'on'}" data-act="x44Po" data-v="4" ${canPO ? '' : 'disabled'}>4 TEAMS</button><button class="btn xs ${W.po8 ? 'on' : ''}" data-act="x44Po" data-v="8" ${canPO ? '' : 'disabled'}>8 TEAMS</button></span></div>
    <h3>CONFERENCE EDITOR</h3>${off ? `<p class="small muted">Swap two schools between conferences. Next season's schedule uses the new lineups.</p>
      <div class="x30form"><select id="x44a">${opts}</select><select id="x44b">${opts}</select></div><div class="center"><button class="btn xs" data-act="x44Swap">SWAP CONFERENCES</button></div>` : '<p class="small muted">Open in the offseason, after the national title game.</p>'}
    </div><div class="panel"><h3>YOUR SCHOOL</h3>${teamChip(x30User(W), true)}<p class="small">${esc(x30User(W).city)} ${esc(x30User(W).name)}</p><div class="center"><button class="btn xs" data-act="x44Edit">EDIT SCHOOL</button></div></div></div>`;
}
function x44Clean(s, n) { return String(s || '').replace(/[^A-Za-z0-9 .'&-]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }
function x44EditModal(W) {
  const t = x30User(W);
  modal(`<h2>EDIT SCHOOL</h2><div class="x30form">
    <label>CITY / SCHOOL<input id="x44c" value="${esc(t.city)}" maxlength="16"></label><label>NICKNAME<input id="x44n" value="${esc(t.name)}" maxlength="14"></label>
    <label>ABBREVIATION<input id="x44ab" value="${esc(t.abbr)}" maxlength="4"></label><label>MAIN COLOR<input id="x44c1" type="color" value="${t.c1}"></label><label>SECOND COLOR<input id="x44c2" type="color" value="${t.c2}"></label></div>
    <p class="small muted">Letters, numbers, spaces and . ' & - only.</p>
    <div class="center"><button class="btn" data-act="closeModal">CANCEL</button><button class="btn big" data-act="x44EditSave">SAVE ▶</button></div>`);
}

// ---------- NIL offers to recruits ----------
const X44_NIL = [0, 0.1, 0.2, 0.4, 0.7, 1.1];
function x44Pledged(W) { return round2((W.recs || []).reduce((s, r) => s + (r.rec.nil && (r.rec.commit == null || r.rec.commit === W.user) ? r.rec.nil : 0), 0)); }
const _x44Rec = x30RecruitHtml;
x30RecruitHtml = function (W) {
  let h = _x44Rec.apply(this, arguments);
  if (!x44On(W)) return h;
  try {
    const byId = {}; for (const r of W.recs) byId[r.id] = r;
    h = h.replace(/(<button class="btn xs" data-act="x30R" data-k="visit" data-id="(\d+)">VISIT<\/button>)/g, (m, b, id) => {
      const R = byId[id] && byId[id].rec; if (!R || !R.off) return m;
      return b + (R.nil ? ` <span class="x30badge">NIL ${money(R.nil)}</span>` : ` <button class="btn xs" data-act="x44Nil" data-id="${id}">NIL</button>`);
    });
    h = h.replace('<div class="filters">', `<p class="small">BOOSTER WALLET <b class="y">${money(W.prog.wallet)}</b> · NIL PLEDGED <b>${money(x44Pledged(W))}</b> <small class="muted">(paid on Signing Day, only for recruits who sign with you)</small></p><div class="filters">`);
  } catch (e) { console.warn(e); }
  return h;
};
function x44NilModal(W, id) {
  const r = W.recs.find(x => x.id === id); if (!r) return;
  const R = r.rec, E = X44_NIL[R.stars] || 0.2, wants = R.deal.includes('NIL'), free = round2(W.prog.wallet - x44Pledged(W));
  const tiers = [['LOWBALL', round2(E * 0.6), 5], ['FAIR', E, 11], ['BIG MONEY', round2(E * 1.5), 20]];
  modal(`<h2>NIL OFFER · ${esc(r.fn)} ${esc(r.ln)}</h2><p>${x30Stars(R.stars)} ${r.pos} · he expects about <b>${money(E)}</b>${wants ? ' · <b class="y">NIL MONEY is one of his priorities</b>' : ''}</p>
    <p class="small muted">Free to pledge: ${money(free)}. The money leaves the booster wallet on Signing Day, only if he signs with you. One offer per recruit.</p>
    ${tiers.map(([n, a, g]) => `<div class="goal"><span><b>${n}</b> ${money(a)}<br><small class="muted">+${Math.round(g * (wants ? 1.5 : 1))} interest</small></span><button class="btn xs" data-act="x44NilGo" data-id="${id}" data-a="${a}" data-g="${Math.round(g * (wants ? 1.5 : 1))}" ${a <= free ? '' : 'disabled'}>OFFER</button></div>`).join('')}
    <div class="center"><button class="btn" data-act="closeModal">CANCEL</button></div>`);
}
const _x44Sign = x30DoSigning;
x30DoSigning = function (W) {
  const r = _x44Sign.apply(this, arguments);
  try {
    if (x44On(W)) {
      let paid = 0; for (const x of W.recs || []) if (x.rec.nil && x.rec.commit === W.user) paid += x.rec.nil;
      paid = round2(Math.min(paid, W.prog.wallet));
      if (paid > 0) { W.prog.wallet = round2(W.prog.wallet - paid); W.news.unshift(`Boosters pay ${money(paid)} in NIL deals to your signing class.`); }
      const mine = (W.recs || []).filter(x => x.rec.commit === W.user);
      if (mine.some(x => x.rec.stars >= 5)) x44Unlock('FIVE');
      if (mine.some(x => x.rec.gb === 'GEM')) x44Unlock('GEM');
    }
  } catch (e) { console.warn(e); }
  return r;
};

// ---------- achievements and challenge tiers ----------
const X44_ACH = [
  ['WIN1', 'FIRST WIN', 'Win a game'], ['WIN10', 'DOUBLE DIGITS', 'Win 10 games in a season'], ['UNBEAT', 'PERFECT SEASON', 'Finish a season unbeaten'],
  ['BOWL', 'BOWL WINNER', 'Win a bowl or playoff game'], ['CONF', 'CONFERENCE CHAMPS', 'Win a conference title'], ['NATTY', 'NATIONAL CHAMPS', 'Win the national title'],
  ['TITLES3', 'DYNASTY', 'Win 3 national titles'], ['RIVAL', 'RIVALRY WEEK', 'Beat your rival'], ['FIVE', 'FIVE-STAR GET', 'Sign a 5-star recruit'],
  ['FLIP', 'FLIPPED HIM', 'Flip another school\'s verbal commit'], ['GEM', 'HIDDEN GEM', 'Sign a recruit labeled GEM'], ['LVL10', 'VETERAN COACH', 'Reach coach level 10'],
  ['PROS', 'THE NEXT LEVEL', 'Take a pro head-coach job'],
];
const X44_KEY = 'pixelGridiron.collegeAch';
function x44Ach() { try { return JSON.parse(LS.get(X44_KEY) || '{}'); } catch (e) { return {}; } }
function x44Unlock(k) {
  const A = x44Ach(); if (A[k]) return;
  A[k] = new Date().toISOString().slice(0, 10); LS.set(X44_KEY, JSON.stringify(A));
  const a = X44_ACH.find(x => x[0] === k); if (a) setTimeout(() => toast(`ACHIEVEMENT: ${a[1]}!`), 400);
}
function x44Check(W, end) {
  if (!x44On(W)) return;
  const u = x30User(W), C = W.coach;
  if (u.w >= 1 || C.w >= 1) x44Unlock('WIN1');
  if (u.w >= 10) x44Unlock('WIN10');
  if ((W.rivh || []).some(x => x.win === W.user)) x44Unlock('RIVAL');
  if (W.news.slice(0, 40).some(n => /^FLIP! /.test(n))) x44Unlock('FLIP');
  if (C.lvl >= 10) x44Unlock('LVL10');
  if (C.titles >= 3) x44Unlock('TITLES3');
  if (W.champs && W.champs[u.conf] === u.id) x44Unlock('CONF');
  if (W.post && W.post.bowls && W.post.bowls.some(g => g.r && (g.h === u.id || g.a === u.id) && ((g.h === u.id) === (g.r.hs > g.r.as)))) x44Unlock('BOWL');
  if (end) { if (W.natChamp === u.id) x44Unlock('NATTY'); if (u.l === 0 && u.w > 0) x44Unlock('UNBEAT'); }
}
const _x44After = x30AfterAdvance;
x30AfterAdvance = function () { try { x44Check(X30UI.W, false); } catch (e) { } return _x44After.apply(this, arguments); };
const X44_TIERS = [['STANDARD', 'The normal game', null], ['HOT SEAT', 'Job security starts at 35. Every missed goal hurts more.', 'CONF'], ['DYNASTY KILLER', 'CPU schools recruit 25% harder and your boosters give 25% less.', 'NATTY']];
const _x44New = x30NewCoachModal;
x30NewCoachModal = function () {
  const r = _x44New.apply(this, arguments);
  window._x44tier = 0;
  try {
    const A = x44Ach();
    const html = `<h3>CHALLENGE</h3><div class="x30pick">${X44_TIERS.map(([n, d, need], i) => { const ok = !need || A[need]; return `<label class="pbopt ${ok ? '' : 'x44lock'}"><input type="radio" name="x44tier" value="${i}" ${i === 0 ? 'checked' : ''} ${ok ? '' : 'disabled'}><b>${n}</b><small>${ok ? d : `LOCKED: earn ${X44_ACH.find(x => x[0] === need)[1]} in College Mode`}</small></label>`; }).join('')}</div>`;
    const btns = document.querySelector('#modal [data-act="x30Jobs"]');
    if (btns) btns.parentElement.insertAdjacentHTML('beforebegin', html);
  } catch (e) { console.warn(e); }
  return r;
};
const _x44Start = x30StartCoach;
x30StartCoach = function (W) {
  const fresh = !W.coach;
  const r = _x44Start.apply(this, arguments);
  try {
    if (fresh && W.coach) {
      W.tier = +(window._x44tier || 0);
      if (W.tier === 1) W.coach.sec = Math.min(W.coach.sec, 35);
    }
  } catch (e) { console.warn(e); }
  return r;
};
const _x44Tick = x30RecruitTick;
x30RecruitTick = function (W) {
  const r = _x44Tick.apply(this, arguments);
  try { if (x44On(W) && W.tier === 2) for (const x of W.recs) { if (x.rec.bid) for (const b of x.rec.bid) b.i += 1.6; x.rec.topInt += 1.6; } } catch (e) { }
  return r;
};
const _x44Review = x30OffHtml;
x30OffHtml = function (W) {
  try { if (x44On(W) && W.tier === 1 && W.offStep === 'review' && W.review && !W.review.x44) { W.review.x44 = 1; const extra = W.review.miss * 6; W.coach.sec = clamp(W.coach.sec - extra, 0, 100); W.review.dSec -= extra; W.review.fired = W.coach.sec < 15; } } catch (e) { }
  return _x44Review.apply(this, arguments);
};
const _x44Hist = x33HistoryHtml;
x33HistoryHtml = function (W) {
  const h = _x44Hist.apply(this, arguments), A = x44Ach(), n = X44_ACH.filter(a => A[a[0]]).length;
  return h + `<div class="panel"><h3>COLLEGE MODE ACHIEVEMENTS · ${n}/${X44_ACH.length}</h3><div class="x44ach">${X44_ACH.map(([k, t, d]) => `<div class="goal small"><span><b class="${A[k] ? 'y' : 'muted'}">${t}</b><br><small class="muted">${d}</small></span>${A[k] ? '<b class="pos">✓</b>' : ''}</div>`).join('')}</div>
    <p class="small muted">Achievements count across all your College Mode saves. A conference title unlocks the HOT SEAT challenge; a national title unlocks DYNASTY KILLER.</p></div>`;
};

// ---------- jump to the pros ----------
function x44ProsOk(W) { const C = W.coach; return C.titles >= 1 || C.lvl >= 8; }
function x44ProsHtml(W) {
  const C = W.coach;
  if (C.pro) return `<div class="panel"><h3>THE PROS</h3><p class="small">You took the ${esc(C.pro.name)} job in franchise slot ${C.pro.slot}.</p><div class="center"><button class="btn xs" data-act="x44GoPro">OPEN THAT FRANCHISE ▶</button></div></div>`;
  return `<div class="panel"><h3>THE PROS ARE CALLING</h3>${x44ProsOk(W) ? `<p class="small">Pro teams want to talk. Take a head-coach job and start a new Franchise save. This College Mode save stays as it is.</p><div class="center"><button class="btn xs" data-act="x44Pros">HEAR THE OFFERS</button></div>` : `<p class="small muted">Win a national title or reach coach level 8 and pro teams will call. (Level ${C.lvl} now.)</p>`}</div>`;
}
function x44ProsModal(W) {
  const free = firstFreeSlot();
  const offers = shuffle(TEAM_DATA.map((d, i) => ({ i, d }))).slice(0, 3);
  modal(`<h2>PRO HEAD-COACH OFFERS</h2>${free ? `<p class="small">Your new Franchise goes in empty slot ${free}.</p>` : '<p class="neg">All your franchise slots are in use. Delete one in SAVES first, then come back.</p>'}
    <table class="tbl rows">${offers.map(o => `<tr><td><span class="chip" style="background:${o.d[3]};border-color:${o.d[4]}">${esc(o.d[2])}</span> ${esc(o.d[0])} ${esc(o.d[1])}</td><td><button class="btn xs" data-act="x44ProTake" data-i="${o.i}" ${free ? '' : 'disabled'}>TAKE THE JOB</button></td></tr>`).join('')}</table>
    <div class="center"><button class="btn" data-act="closeModal">NOT YET</button></div>`, true);
}
async function x44ProTake(W, i) {
  const slot = firstFreeSlot(); if (!slot) return toast('All franchise slots are in use.', true);
  const oldPid = _pid;
  const L = newLeague(i, Object.keys(OFF_PLAYBOOKS)[0], Object.keys(DEF_PLAYBOOKS)[0]);
  L.settings = { diff: W.diff || 0, qlen: 180 }; L.slot = slot;
  const t = L.teams[i], C = W.coach;
  L.news.unshift(`${t.city} ${t.name} hire college coach ${C.fn} ${C.ln} (${C.w}-${C.l}, ${C.titles} national title${C.titles === 1 ? '' : 's'}) as head coach.`);
  L._pid = Math.max(L._pid || 0, ...[].concat(...L.teams.map(x => x.roster)).map(p => p.id || 0)) + 1;
  _pid = Math.max(oldPid, _pid);
  await importSave(JSON.stringify(L), slot);
  C.pro = { slot, name: `${t.city} ${t.name}` };
  W.news.unshift(`Coach ${C.ln} takes the ${t.city} ${t.name} job in the pros.`);
  x44Unlock('PROS');
  x30Save(); closeModal(); playSlot(slot);
}

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x44"]'); if (!b) return;
  const d = b.dataset, W = X30UI.W;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  if (!x44On(W)) return;
  if (d.act === 'x44Po') { W.po8 = d.v === '8'; x30Save(); x30Render(); return toast(`Playoff: ${W.po8 ? 8 : 4} teams.`); }
  if (d.act === 'x44Swap') {
    const a = W.schools[+$('#x44a').value], c = W.schools[+$('#x44b').value];
    if (!a || !c || a.conf === c.conf) return toast('Pick two schools from different conferences.', true);
    const k = a.conf; a.conf = c.conf; c.conf = k;
    W.news.unshift(`REALIGNMENT: ${a.city} moves to the ${X30_CONFS[a.conf]}, ${c.city} to the ${X30_CONFS[c.conf]}.`);
    x30Save(); x30Render(); return toast(`${a.abbr} and ${c.abbr} swapped conferences.`);
  }
  if (d.act === 'x44Edit') return x44EditModal(W);
  if (d.act === 'x44EditSave') {
    const t = x30User(W), city = x44Clean($('#x44c').value, 16), name = x44Clean($('#x44n').value, 14), ab = x44Clean($('#x44ab').value, 4).toUpperCase().replace(/ /g, '');
    if (!city || !name || ab.length < 2) return toast('Fill in a city, a nickname and a 2-4 letter abbreviation.', true);
    if (W.schools.some(s => s !== t && s.abbr === ab)) return toast('Another school already uses that abbreviation.', true);
    Object.assign(t, { city, name, abbr: ab, c1: $('#x44c1').value, c2: $('#x44c2').value });
    closeModal(); x30Save(); x30Render(); return toast('School updated.');
  }
  if (d.act === 'x44Nil') return x44NilModal(W, +d.id);
  if (d.act === 'x44NilGo') {
    const r = W.recs.find(x => x.id === +d.id); if (!r || r.rec.nil) return;
    const a = +d.a; if (a > round2(W.prog.wallet - x44Pledged(W)) + 1e-6) return toast('Not enough booster money left to pledge.', true);
    r.rec.nil = a; r.rec.int += +d.g;
    closeModal(); x30Save(); x30Render(); return toast(`NIL offer made: ${money(a)}. +${d.g} interest`);
  }
  if (d.act === 'x44Pros') return x44ProsModal(W);
  if (d.act === 'x44ProTake') return askYes('Start a new Franchise as this team\'s head coach? Your College Mode save stays as it is.', () => { closeModal(); x44ProTake(W, +d.i); });
  if (d.act === 'x44GoPro') { x30Save(); return playSlot(W.coach.pro.slot); }
}, true);
document.addEventListener('change', (ev) => { if (ev.target && ev.target.name === 'x44tier') window._x44tier = +ev.target.value; });
(function () {
  const st = document.createElement('style');
  st.textContent = `.x44tree{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.x44tree h3{font-size:9px}.x44lock{opacity:.45}.x44ach{display:grid;grid-template-columns:repeat(2,1fr);gap:0 10px}.btn.xs.on{background:#ffd000;color:#120e1e}@media(max-width:700px){.x44tree,.x44ach{grid-template-columns:1fr}}`;
  document.head.appendChild(st);
})();
