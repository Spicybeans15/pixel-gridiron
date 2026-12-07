// =====================================================================
// extras6.js — franchise menu upgrades:
//   owner goal bonuses + stretch goals + mid-season check-in, a "next
//   actions" to-do list, a season calendar, coordinator poaching,
//   captains & chemistry, weekly practice plans, free-agent bidding wars,
//   a franchise history page, rebrand / relocate, and a fan feed.
// =====================================================================

const x6L = () => window.LEAGUE;
const x6Save = () => { try { saveLeague(); } catch (e) { } };
const X6_INREG = () => { const L = x6L(); return L && (L.phase === 'regular' || L.phase === 'playoffs'); };

// ---------------------------------------------------------------------
// 1. OWNER GOALS: cash bonuses, a stretch goal, a mid-season check-in
// ---------------------------------------------------------------------
function x6Stretch(base) {
  const top = base.some(g => g.k === 'poWin');
  if (top) return { k: 'champ', txt: 'STRETCH: Win the Championship Bowl', bonus: 40, stretch: true };
  const w = base.find(g => g.k === 'wins'), n = Math.min(14, (w ? w.n : 8) + 3);
  return { k: 'wins', n, txt: `STRETCH: Win ${n}+ games`, bonus: 25, stretch: true };
}
function x6DecorateGoals(goals) {
  for (const g of goals) if (g.bonus == null) g.bonus = g.k === 'poWin' || g.k === 'div' ? 15 : 10;
  if (!goals.some(g => g.stretch)) goals.push(x6Stretch(goals));
  return goals;
}
const _x6MakeGoals = makeOwnerGoals;
makeOwnerGoals = function () { return x6DecorateGoals(_x6MakeGoals.apply(this, arguments)); };
function x6EnsureOwner() {
  const L = x6L(); if (!L) return;
  ensureBiz();
  if (L.owner && L.owner.goals && !L.owner.goals.some(g => g.stretch)) x6DecorateGoals(L.owner.goals);
}
const _x6OwnerReview = ownerReview;
ownerReview = function () {
  const L = x6L(); ensureBiz();
  const O = L.owner, already = O.reviewed === L.season;
  const all = O.goals.slice(), stretch = all.filter(g => g.stretch);
  O.goals = all.filter(g => !g.stretch); // stretch goals never cost you job security
  const r = _x6OwnerReview.apply(this, arguments);
  O.goals = all;
  if (already) return r;
  try {
    const u = userTeam();
    let cash = 0; const paid = [];
    for (const g of all) if (goalMet(g)) { cash += g.bonus || 0; paid.push(g.txt.replace('STRETCH: ', '')); }
    const st = stretch.filter(goalMet);
    if (st.length) { O.sec = clamp(O.sec + 6 * st.length, 0, 100); if (O.hist[0]) O.hist[0].sec = O.sec; if (L._owner) L._owner.sec = O.sec; }
    if (cash) {
      u.biz.cash = round2(u.biz.cash + cash);
      L.news.unshift(`OWNER BONUS: ${money(cash)} added to team funds for hitting: ${paid.join(', ')}.${st.length ? ' The stretch goal earned extra job security too.' : ''}`);
      x6Post('owner', `The owner just cut a ${money(cash)} check for the stadium fund. Big season!`);
    }
    if (L._owner) L._owner.bonus = cash;
    x6RecordSeason(); // the history page
  } catch (e) { console.warn(e); }
  return r;
};
function x6PaceNote() {
  const L = x6L(), u = userTeam(), g = u.w + u.l + u.t;
  const w = L.owner.goals.find(x => x.k === 'wins' && !x.stretch);
  if (!w || !g) return '';
  const pace = Math.round((u.w + u.t / 2) / g * 17);
  return pace >= w.n ? `You're on pace for ${pace} wins. Keep it up.` : `You're on pace for ${pace} wins and I asked for ${w.n}. Pick it up.`;
}

// ---------------------------------------------------------------------
// 10. FAN FEED (posts after games, trades, signings, upgrades, moves)
// ---------------------------------------------------------------------
const X6_HANDLES = ['GridironGran', 'TailgateTony', 'BlitzBecca', 'PixelPete88', 'FourthAndLong', 'NachoLibre22', 'EndZoneEddie', 'BleacherBarb', 'FoamFingerFrank', 'SeasonTicketSue', 'CoachCouch', 'RedZoneRita', 'HailMaryMo', 'SidelineSam', 'TurfTalkTim', 'PuntGodPaul'];
const X6_POSTS = {
  bigW: ['WHAT A WIN. {opp} never stood a chance. {score}!!', 'Put that one in the trophy case. {score} over {opp}.', '{star} is HIM. Absolute clinic today.', 'I have watched this team for 30 years. That was beautiful.'],
  W: ['A win is a win. {score} over {opp}.', 'Ugly but I\'ll take it. {rec} now.', 'Shoutout to {star}. Carried us today.', 'Let\'s gooo! {rec}!'],
  closeW: ['MY HEART. {score} over {opp}, I need a nap.', 'Never in doubt (it was very much in doubt).', 'That ending!! {star} with the clutch gene.'],
  L: ['Tough one. {opp} got us {score}.', 'Somebody explain that play call to me.', 'We\'ll bounce back. Still {rec}.', 'The defense took the day off. {score}.'],
  bigL: ['Embarrassing. {score}. I want my money back.', 'Fire. Everyone. {score} to {opp}??', 'Turned it off at halftime. Not watching that again.', 'Sell the team. {score}.'],
  closeL: ['So close. {score}. That one hurts.', 'One play away. ONE. {score}.', 'Refs had a great game for {opp}.'],
  T: ['A tie?? What do I even do with that.', 'Nobody wins, nobody goes home happy.'],
  trade: ['Trading for {name}? I like it. Win now!', 'Not sure about the {name} trade but in the GM we trust.', 'Wait, we traded {name}?? Why??'],
  sign: ['WELCOME {name}!! Just bought the jersey.', 'Big signing. {name} picked us over everyone.', 'Free agency W. {name} is a {abbr} now.'],
  stadium: ['New {up} at the stadium is incredible. Worth the trip alone.', 'Owner is spending money! {up} looks amazing.'],
  owner: [],
  rebrand: ['New look, who dis? Loving the {name} rebrand.', 'Not sure about the new colors... but they\'re growing on me.', 'Already bought the new {name} hat.'],
  move: ['WELCOME TO {city}!! We finally have a team!', '{old} fans are heartbroken. {city} fans are partying.', 'Season tickets for the {city} {name}? Sign me up.'],
  heat: ['I can\'t STAND {opp}. Circle the date.', 'Beating {opp} is better than a playoff win. Fight me.'],
};
function x6Post(kind, text, mood) {
  const L = x6L(); if (!L) return;
  L.xFeed = L.xFeed || [];
  const h = X6_HANDLES[Math.floor(rnd() * X6_HANDLES.length)];
  L.xFeed.unshift({ h, t: text, k: kind, wk: L.phase === 'regular' ? 'WK ' + L.week : L.phase.toUpperCase(), s: L.season, m: mood == null ? (kind === 'L' || kind === 'bigL' || kind === 'closeL' ? -1 : 1) : mood, likes: Math.round(20 + rnd() * 400 * (0.5 + (userTeam().fans || 50) / 100)) });
  L.xFeed.length = Math.min(L.xFeed.length, 16);
}
function x6Fill(s, v) { return s.replace(/\{(\w+)\}/g, (_, k) => v[k] != null ? v[k] : ''); }
function x6GamePosts(g, us, them, opp) {
  const d = us - them, u = userTeam();
  const kind = d === 0 ? 'T' : d > 0 ? (d >= 17 ? 'bigW' : d <= 3 ? 'closeW' : 'W') : (d <= -17 ? 'bigL' : d >= -3 ? 'closeL' : 'L');
  const star = u.roster.slice().sort((a, b) => b.ovr - a.ovr).find(p => p.pos !== 'OL' && p.pos !== 'K' && p.pos !== 'P');
  const v = { opp: opp.abbr, score: `${Math.max(us, them)}-${Math.min(us, them)}`, rec: record(u), star: star ? star.ln : 'the QB' };
  const pool = X6_POSTS[kind].slice();
  const n = 1 + (Math.abs(d) >= 14 || Math.abs(d) <= 3 ? 1 : 0);
  for (let i = 0; i < n && pool.length; i++) x6Post(kind, x6Fill(pool.splice(Math.floor(rnd() * pool.length), 1)[0], v));
  if (typeof x5Heat === 'function' && x5Heat(opp.id) >= 60) x6Post('heat', x6Fill(pick(X6_POSTS.heat), v));
}
function x6FeedHtml(n) {
  const L = x6L(), F = (L.xFeed || []).slice(0, n || 6), u = userTeam();
  const fc = u.fans >= 65 ? '#62ff8a' : u.fans >= 40 ? '#ffd000' : '#ff5a6a';
  return `<div class="panel x6feed"><h3>FAN FEED <small style="color:${fc}">FAN HAPPINESS ${u.fans}/100</small></h3>
    ${F.length ? F.map(p => `<div class="x6post ${p.m < 0 ? 'neg' : ''}"><b>@${esc(p.h)}</b> <small>${esc(p.wk)}</small><p>${esc(p.t)}</p><small class="muted">♥ ${p.likes}</small></div>`).join('') : '<p class="muted small">The fans will have plenty to say after your next game.</p>'}</div>`;
}

// ---------------------------------------------------------------------
// 5. CAPTAINS & CHEMISTRY
// ---------------------------------------------------------------------
const X6_OFF = ['QB', 'RB', 'WR', 'TE', 'OL'], X6_DEF = ['DL', 'LB', 'CB', 'S'];
function x6InitChem() {
  const L = x6L(); if (!L || L.xChemInit) return;
  for (const p of userTeam().roster.concat(psOf(userTeam()))) if (p.xTy == null) { p.xTy = Math.min(2, Math.floor((p.exp || 0) / 2)); p.xTid = L.user; }
  L.xChemInit = true;
}
function x6Starters(t, side) {
  const out = [];
  for (const pos of side === 'off' ? X6_OFF : X6_DEF) for (const p of depth(t, pos).slice(0, STARTERS[pos])) out.push(p);
  return out;
}
function x6Yrs(p) { const L = x6L(); return p.xTid === L.user ? (p.xTy || 0) : 0; }
function x6Chem(t) {
  t = t || userTeam(); x6InitChem();
  const calc = side => { const s = x6Starters(t, side); if (!s.length) return 0; const avg = s.reduce((a, p) => a + Math.min(4, x6Yrs(p)), 0) / s.length; return Math.round(clamp(avg / 3, 0, 1) * 100); };
  const off = calc('off'), def = calc('def');
  return { off, def, all: Math.round((off + def) / 2) };
}
function x6Caps() {
  const L = x6L(), u = userTeam(); L.xCap = L.xCap || {};
  const get = k => { const id = L.xCap[k]; return id != null ? u.roster.find(p => p.id === id) || null : null; };
  return { off: get('off'), def: get('def') };
}
function x6CapEdge() { // in-game rating edge from captains + chemistry
  const C = x6Caps(), ch = x6Chem();
  let e = ch.all / 100 * 0.8;
  for (const c of [C.off, C.def]) if (c && !c.inj) { ensureMor(c); e += c.mor >= 60 ? 0.3 : c.mor < 40 ? -0.3 : 0.1; }
  return Math.round(e * 10) / 10;
}
function x6CapPanel() {
  const L = x6L(), u = userTeam(), C = x6Caps(), ch = x6Chem();
  const opt = (side, cur) => {
    const pool = u.roster.filter(p => (side === 'off' ? X6_OFF.concat(['K', 'P']) : X6_DEF).includes(p.pos)).sort((a, b) => b.ovr - a.ovr).slice(0, 18);
    return `<select data-x6cap="${side}"><option value="">— none —</option>${pool.map(p => `<option value="${p.id}" ${cur && cur.id === p.id ? 'selected' : ''}>${p.pos} ${esc(pname(p))} (${p.ovr})${x6Yrs(p) ? ' · ' + x6Yrs(p) + ' yrs here' : ''}</option>`).join('')}</select>`;
  };
  const bar = (v, n) => `<div class="x6chem"><small>${n}</small><div class="gauge"><b style="width:${v}%;background:${v >= 66 ? '#62ff8a' : v >= 33 ? '#ffd000' : '#ff7a5a'}"></b></div><b>${v}</b></div>`;
  return `<div class="panel x6caps"><h3>CAPTAINS & CHEMISTRY</h3>
    <div class="two"><div><small>OFFENSIVE CAPTAIN</small>${opt('off', C.off)}</div><div><small>DEFENSIVE CAPTAIN</small>${opt('def', C.def)}</div></div>
    ${bar(ch.off, 'OFFENSE')}${bar(ch.def, 'DEFENSE')}
    <p class="small muted">Chemistry grows the longer your starters play together here (it maxes out at 3 seasons). Happy captains lift the whole locker room every week, unhappy ones drag it down. Together they're worth <b class="pos">+${x6CapEdge()}</b> ratings in games you play.</p></div>`;
}

// ---------------------------------------------------------------------
// 6. WEEKLY PRACTICE PLAN
// ---------------------------------------------------------------------
const X6_FOCUS = {
  bal: { n: 'BALANCED', d: 'A little of everything.', mods: {}, pos: [] },
  pass: { n: 'PASSING', d: '+accuracy, +catching, +pass blocking', mods: { acc: 2, cth: 2, blk: 1 }, pos: ['QB', 'WR', 'TE'] },
  run: { n: 'RUSHING', d: '+run blocking, +elusiveness', mods: { rblk: 2, elu: 2 }, pos: ['RB', 'OL'] },
  passd: { n: 'PASS DEFENSE', d: '+coverage, +pass rush', mods: { cov: 2, prs: 2 }, pos: ['CB', 'S', 'DL'] },
  rund: { n: 'RUN DEFENSE', d: '+tackling, +strength', mods: { tck: 2, str: 1 }, pos: ['LB', 'DL', 'S'] },
  kick: { n: 'SPECIAL TEAMS', d: '+kick accuracy, +punt distance', mods: { kick: 3, punt: 2 }, pos: ['K', 'P'] },
};
const X6_INT = {
  light: { n: 'LIGHT', d: 'Morale +1, a little less XP, no practice injuries.', xp: -0.1, mor: 1, inj: 0, edge: -0.2 },
  normal: { n: 'NORMAL', d: 'The usual week.', xp: 0.06, mor: 0, inj: 0.01, edge: 0 },
  hard: { n: 'HARD', d: 'Much more XP for the focus group and +0.4 game edge, but morale -1 and real injury risk.', xp: 0.25, mor: -1, inj: 0.06, edge: 0.4 },
};
function x6Prac() { const L = x6L(); return L.xPrac || (L.xPrac = { focus: 'bal', int: 'normal' }); }
function x6PracPanel() {
  const P = x6Prac(), F = X6_FOCUS[P.focus], I = X6_INT[P.int];
  return `<div class="panel x6prac"><h3>THIS WEEK'S PRACTICE</h3>
    <small>FOCUS</small><div class="filters">${Object.entries(X6_FOCUS).map(([k, f]) => `<button class="pchip ${P.focus === k ? 'on' : ''}" data-act="x6Focus" data-k="${k}">${f.n}</button>`).join('')}</div>
    <small>INTENSITY</small><div class="filters">${Object.entries(X6_INT).map(([k, f]) => `<button class="pchip ${P.int === k ? 'on' : ''}" data-act="x6Int" data-k="${k}">${f.n}</button>`).join('')}</div>
    <p class="small"><b>${F.n}:</b> ${esc(F.d)}${F.pos.length ? ` in games you play, plus bonus XP for ${F.pos.join('/')}` : ''}. <b>${I.n}:</b> ${esc(I.d)}</p>
    ${P.last ? `<p class="small muted">Last week: ${esc(P.last)}</p>` : ''}</div>`;
}
function x6RunPractice() {
  const L = x6L(), u = userTeam(), P = x6Prac(), F = X6_FOCUS[P.focus], I = X6_INT[P.int];
  const notes = [];
  const group = u.roster.filter(p => !p.inj && (F.pos.length ? F.pos.includes(p.pos) : true));
  let xpTot = 0;
  for (const p of group) {
    if (isMaxed(p)) continue;
    const x = Math.round(SP_XP * (I.xp + (F.pos.length ? 0.12 : 0.03)));
    if (x <= 0) continue;
    p.xp = (p.xp || 0) + x; xpTot += x;
    while (p.xp >= SP_XP) { p.xp -= SP_XP; p.sp = (p.sp || 0) + 1; }
  }
  if (xpTot) notes.push(`+${xpTot} XP to ${F.pos.length ? F.pos.join('/') : 'the roster'}`);
  if (I.mor) { for (const p of u.roster) { ensureMor(p); p.mor = clamp(p.mor + I.mor, 0, 100); } notes.push(`morale ${I.mor > 0 ? '+' : ''}${I.mor}`); }
  if (I.inj && rnd() < I.inj * (F.pos.length ? 1 : 1.5)) {
    const pool = group.filter(p => !p.inj && p.pos !== 'K' && p.pos !== 'P');
    if (pool.length) { const p = pick(pool); injurePlayer(u, p, { wk: rnd() < 0.7 ? 1 : 2, type: 'Pulled hamstring (practice)' }); notes.push(`${p.pos} ${pname(p)} got hurt in practice`); }
  }
  // captains set the tone for the week
  const C = x6Caps();
  for (const c of [C.off, C.def]) if (c) {
    ensureMor(c);
    const d = c.mor >= 60 ? 1 : c.mor < 40 ? -1 : 0;
    if (d) { for (const p of u.roster) if (p !== c) { ensureMor(p); p.mor = clamp(p.mor + d, 0, 100); } notes.push(`captain ${pname(c)} ${d > 0 ? 'lifted' : 'dragged down'} the room`); }
  }
  P.last = notes.join(' · ') || 'a quiet week';
}

// ---------------------------------------------------------------------
// 4. COORDINATOR POACHING
// ---------------------------------------------------------------------
function x6PoachCheck() {
  const L = x6L(), u = userTeam(); if (!u.coaches) return;
  const list = [];
  for (const r of ['OC', 'DC', 'ST']) {
    const c = u.coaches[r]; if (!c || c.ovr < 76 || c._x6kept === L.season) continue;
    const ch = (c.ovr - 70) * 0.025 + (c.abil.length >= 3 ? 0.1 : 0);
    if (rnd() < ch) {
      const t = pick(L.teams.filter(x => x.id !== L.user));
      list.push({ role: r, cid: c.id, tid: t.id, raise: round2(Math.max(0.4, c.sal * 0.45)) });
    }
  }
  if (list.length) { L._x6Poach = list; for (const x of list) L.news.unshift(`RUMOR: the ${L.teams[x.tid].city} ${L.teams[x.tid].name} want to hire your ${COACH_ROLES[x.role].toLowerCase()} ${u.coaches[x.role].fn} ${u.coaches[x.role].ln} as their head coach.`); }
}
function x6PoachModal() {
  const L = x6L(), u = userTeam(), x = (L._x6Poach || [])[0]; if (!x) return;
  const c = u.coaches[x.role]; if (!c || c.id !== x.cid) { L._x6Poach.shift(); return x6PoachModal(); }
  const t = L.teams[x.tid], room = round2(COACH_BUDGET - coachSpend(u)), ok = room >= x.raise;
  modal(`<h2>COACH POACHING</h2><p>${teamChip(t)} The <b>${esc(t.city)} ${esc(t.name)}</b> want your ${COACH_ROLES[x.role].toLowerCase()} <b>${esc(c.fn)} ${esc(c.ln)}</b> (${c.ovr} OVR) to be their new head coach.</p>
    <div class="abils">${c.abil.map(a => `<div class="abil"><b>★ ${esc(a)}</b><small>${esc(ABILITIES[a].desc)}</small></div>`).join('')}</div>
    <p class="small">Keep him with a raise of <b>${money(x.raise)}/yr</b> and one more year on his deal. Coaching budget left: <b class="${ok ? 'pos' : 'neg'}">${money(room)}</b>.</p>
    <div class="center"><button class="btn big" data-act="x6Keep" ${ok ? '' : 'disabled'}>PAY HIM · KEEP HIM</button><button class="btn danger" data-act="x6Let">LET HIM GO</button></div>
    ${ok ? '' : '<p class="small muted center">Not enough coaching budget. Free some up in Coaching Staff, or let him go.</p>'}`);
}
function x6PoachAnswer(keep) {
  const L = x6L(), u = userTeam(), x = L._x6Poach.shift(), c = u.coaches[x.role], t = L.teams[x.tid];
  if (keep) { c.sal = round2(c.sal + x.raise); c.yrs = (c.yrs || 0) + 1; c._x6kept = L.season; L.news.unshift(`${u.abbr} kept ${COACH_ROLES[x.role].toLowerCase()} ${c.fn} ${c.ln} with a raise.`); toast(`${c.fn} ${c.ln} stays!`); }
  else {
    u.coaches[x.role] = null;
    if (t.coaches) t.coaches.HC = Object.assign({}, c, { role: 'HC', id: c.id, sal: round2(c.sal * 2.5) });
    L.news.unshift(`${c.fn} ${c.ln} leaves ${u.abbr} to become head coach of the ${t.city} ${t.name}. Hire a replacement in Coaching Staff.`);
    toast(`${c.fn} ${c.ln} is gone. Hire a new ${x.role}.`);
  }
  if (!L._x6Poach.length) L._x6Poach = null;
  x6Save(); closeModal();
  if (L._x6Poach) setTimeout(x6PoachModal, 50); else Hub.render();
}

// ---------------------------------------------------------------------
// 8. FRANCHISE HISTORY (season-by-season timeline)
// ---------------------------------------------------------------------
function x6RecordSeason() {
  const L = x6L(), u = userTeam();
  L.xSeasons = L.xSeasons || [];
  if (L.xSeasons.some(s => s.season === L.season && s.tid === u.id)) return;
  const P = L.playoffs, inPO = !!(P && P.seeds && P.seeds.flat().includes(u.id)), wins = (L.poWins && L.poWins[u.id]) || 0;
  const champ = L.champions[0] && L.champions[0].season === L.season && L.champions[0].team === u.id;
  const result = champ ? 'CHAMPIONS' : inPO ? (wins >= 3 ? 'Lost the Championship Bowl' : `Lost in the ${PO_ROUNDS[wins]}`) : 'Missed the playoffs';
  const sc = p => { const s = p.stats || {}; return offScore(s) + defScore(s) * 1.2; };
  const best = u.roster.slice().sort((a, b) => sc(b) - sc(a))[0];
  L.xSeasons.unshift({ season: L.season, tid: u.id, name: `${u.city} ${u.name}`, abbr: u.abbr, c1: u.c1, c2: u.c2, rec: record(u), w: u.w, l: u.l, pf: u.pf, pa: u.pa, result, champ, po: inPO, poW: wins,
    best: best ? `${best.pos} ${best.fn} ${best.ln}` : '', bestLine: best && typeof x5Line === 'function' ? x5Line(best.stats || {}).replace('a quiet day', '') : '', sec: L.owner.sec, fans: u.fans });
}
function x6HistoryHtml() {
  const L = x6L(), u = userTeam(), S = (L.xSeasons || []).slice();
  // seasons played before this update: rebuild a row from the owner's reviews
  for (const h of L.owner.hist || []) if (!S.some(s => s.season === h.season)) {
    const c = L.champions.find(x => x.season === h.season && x.team === u.id);
    S.push({ season: h.season, name: `${u.city} ${u.name}`, abbr: u.abbr, c1: u.c1, c2: u.c2, rec: h.rec, result: c ? 'CHAMPIONS' : '', champ: !!c, sec: h.sec, old: true });
  }
  S.sort((a, b) => b.season - a.season);
  const tot = S.reduce((a, s) => { const [w, l] = String(s.rec).split('-').map(Number); a.w += w || 0; a.l += l || 0; return a; }, { w: 0, l: 0 });
  const titles = S.filter(s => s.champ).length, po = S.filter(s => s.po).length;
  const rn = u.retiredNums || [], lg = u.legends || [];
  return `<div class="capcards"><div class="panel"><small>SEASONS</small><b>${S.length}</b></div><div class="panel"><small>ALL-TIME RECORD</small><b>${tot.w}-${tot.l}</b></div><div class="panel"><small>PLAYOFF TRIPS</small><b>${po}</b></div><div class="panel"><small>TITLES</small><b class="${titles ? 'o-elite' : ''}">${titles}</b></div></div>
    <div class="x6tl">${S.map(s => `<div class="x6season ${s.champ ? 'champ' : ''}"><div class="x6yr">${s.season}</div><div class="x6dot" style="background:${s.c1 || '#888'};border-color:${s.c2 || '#fff'}"></div>
      <div class="x6sbody"><b>${esc(s.name)}</b> <span class="muted">${esc(s.rec)}</span>${s.champ ? ' <span class="badge g">🏆 CHAMPIONS</span>' : s.result ? ` <small>${esc(s.result)}</small>` : ''}
      ${s.best ? `<p class="small">Team MVP: ${esc(s.best)}${s.bestLine ? ` <span class="muted">· ${esc(s.bestLine)}</span>` : ''}</p>` : ''}
      ${s.pf != null ? `<p class="small muted">${s.pf} points for · ${s.pa} against · job security ${s.sec} · fans ${s.fans}</p>` : `<p class="small muted">Job security after the season: ${s.sec}</p>`}</div></div>`).join('') || '<p class="muted">Finish your first season to start the timeline.</p>'}</div>
    <div class="panel"><h3>RING OF HONOR</h3>${rn.length ? rn.map(r => `<span class="ringnum">${r.num}<small>${esc(r.n)}</small></span>`).join('') : `<p class="muted small">No numbers retired yet${lg.length ? ` · ${lg.length} legend${lg.length === 1 ? '' : 's'} eligible in RETIRED NUMBERS` : ''}.</p>`}</div>`;
}

// ---------------------------------------------------------------------
// 3. CALENDAR  +  2. NEXT-ACTION ALERTS
// ---------------------------------------------------------------------
function x6Calendar(compact) {
  const L = x6L();
  const items = [
    { k: 'reg', n: 'REGULAR SEASON', sub: 'Weeks 1-18', on: L.phase === 'regular' },
    { k: 'dl', n: 'TRADE DEADLINE', sub: `After week ${TRADE_DEADLINE}`, on: L.phase === 'regular' && L.week === TRADE_DEADLINE, done: L.phase !== 'regular' || L.week > TRADE_DEADLINE },
    { k: 'po', n: 'PLAYOFFS', sub: PO_ROUNDS.map(r => r.replace('Conference Championship', 'Conf.').replace('Championship Bowl', 'Bowl')).join(' · '), on: L.phase === 'playoffs' },
    { k: 'rev', n: 'OWNER REVIEW', sub: 'Goals graded, bonuses paid', on: false },
    { k: 'resign', n: 'RE-SIGN', sub: 'Extend expiring deals', on: L.phase === 'resign' },
    { k: 'draft', n: 'DRAFT', sub: DRAFT_ROUNDS + ' rounds', on: L.phase === 'draft' },
    { k: 'fa', n: 'FREE AGENCY', sub: '3 days of bidding', on: L.phase === 'fa' },
    { k: 'new', n: `${L.phase === 'regular' || L.phase === 'playoffs' ? L.season + 1 : L.season + (L.phase === 'fa' || L.phase === 'draft' || L.phase === 'resign' ? 0 : 1)} KICKOFF`, sub: 'New owner goals', on: false },
  ];
  const order = ['reg', 'dl', 'po', 'rev', 'resign', 'draft', 'fa', 'new'];
  const cur = items.findIndex(i => i.on);
  items.forEach((it, i) => { if (it.done == null) it.done = cur >= 0 && i < cur; });
  if (L.phase === 'regular') items[1].done = L.week > TRADE_DEADLINE;
  const prog = L.phase === 'regular' ? `<div class="x6wk">${Array.from({ length: 18 }, (_, i) => `<i class="${i + 1 < L.week ? 'done' : i + 1 === L.week ? 'now' : ''} ${i + 1 === TRADE_DEADLINE ? 'dl' : ''}" title="Week ${i + 1}"></i>`).join('')}</div><p class="small muted">Week ${L.week} of 18 · ${L.week <= TRADE_DEADLINE ? `trade deadline in ${TRADE_DEADLINE - L.week + 1} week${TRADE_DEADLINE - L.week ? 's' : ''}` : 'the trade window is closed until the offseason'}</p>` : '';
  if (compact) {
    const nxt = items.slice(Math.max(0, cur)).filter(i => !i.done).slice(0, 3);
    return `<div class="panel x6cal small"><h3>COMING UP</h3>${prog}<div class="x6up">${nxt.map((i, j) => `<span class="${j === 0 ? 'now' : ''}">${i.n}<small>${esc(i.sub)}</small></span>`).join('<em>▶</em>')}</div><button class="btn xs" data-act="tab" data-tab="schedule">FULL CALENDAR</button></div>`;
  }
  void order;
  return `<div class="panel x6cal"><h3>${L.season} SEASON CALENDAR</h3>${prog}<div class="x6line">${items.map(i => `<div class="x6m ${i.on ? 'now' : i.done ? 'done' : ''}"><i></i><b>${i.n}</b><small>${esc(i.sub)}</small></div>`).join('')}</div></div>`;
}
function x6Todo() {
  const L = x6L(), u = userTeam(), out = [];
  const add = (lvl, txt, tab, btn, act) => out.push({ lvl, txt, tab, btn, act });
  const sp = u.roster.concat(psOf(u)).reduce((s, p) => s + (p.sp || 0), 0);
  if (sp >= 3) add(1, `${sp} unspent skill points on your roster.`, 'dev', 'DEVELOP');
  const reqs = u.roster.filter(p => p.tradeReq && !p.tradeReq.denied);
  if (reqs.length) add(2, `${reqs.length} player${reqs.length > 1 ? 's want' : ' wants'} a trade. Meet with ${reqs.length > 1 ? 'them' : 'him'}.`, 'home', 'LOCKER ROOM');
  if (capSpace(u) < 0) add(3, `You're ${money(-capSpace(u))} over the cap. Cut or trade someone.`, 'contracts', 'CONTRACTS');
  if (u.roster.length > ROSTER_MAX) add(3, `Roster is over the limit (${u.roster.length}/${ROSTER_MAX}).`, 'roster', 'ROSTER');
  const short = POS_LIST.filter(pos => depth(u, pos).filter(p => !p.inj).length < STARTERS[pos]);
  if (short.length) add(3, `Not enough healthy players at ${short.join(', ')}. Sign or promote someone.`, 'fa', 'FREE AGENCY');
  const irable = u.roster.filter(p => p.inj && p.inj.wk >= IR_MIN && !p.onIR);
  if (irable.length && u.roster.length >= ROSTER_MAX - 1) add(1, `${irable.length} long-term injur${irable.length > 1 ? 'ies' : 'y'} could go on IR to free roster spots.`, 'roster', 'ROSTER');
  if (L.phase === 'regular' && L.week <= TRADE_DEADLINE && L.week >= TRADE_DEADLINE - 2) add(2, `Trade deadline after week ${TRADE_DEADLINE}: ${TRADE_DEADLINE - L.week + 1} week${TRADE_DEADLINE - L.week ? 's' : ''} left to deal.`, 'trade', 'TRADE HUB');
  const inc = (L.incoming || []).length;
  if (inc && tradeWindowOpen()) add(1, `${inc} trade offer${inc > 1 ? 's' : ''} waiting for your players.`, 'trade', 'TRADE HUB');
  const exp = u.roster.filter(p => p.contract && p.contract.yrs === 1 && !p.ext && p.ovr >= 75);
  if (exp.length && (L.phase === 'resign' || (L.phase === 'regular' && L.week >= 12))) add(L.phase === 'resign' ? 3 : 1, `${exp.length} good player${exp.length > 1 ? 's have' : ' has'} an expiring contract${exp.length > 1 ? 's' : ''}.`, 'contracts', 'EXTEND');
  if (L.scoutPts > 0 && ((L.phase === 'regular' && L.week >= 12) || L.phase === 'playoffs' || L.phase === 'resign')) add(1, `${L.scoutPts} scouting points unused before the draft.`, 'scout', 'SCOUT');
  if (u.coaches) { const vac = Object.keys(COACH_ROLES).filter(r => !u.coaches[r]); if (vac.length) add(2, `Coaching vacanc${vac.length > 1 ? 'ies' : 'y'}: ${vac.join(', ')}.`, 'front', 'HIRE'); }
  if (L.phase === 'fa') { const bids = pendingUserBids().length; add(bids ? 1 : 2, bids ? `${bids} offer${bids > 1 ? 's' : ''} out to free agents. Check the bidding wars.` : 'Free agency is open and you have no offers out.', 'fa', 'FREE AGENTS'); }
  const C = x6Caps(); if (!C.off || !C.def) add(1, 'Name your team captains for a chemistry and morale boost.', 'home', 'CAPTAINS', 'x6GoCaps');
  const cheap = Object.entries(STADIUM_UP).filter(([k, up]) => { const lv = stadLvl(u, k); return lv < up.cost.length && u.biz.cash >= up.cost[lv]; });
  if (cheap.length) add(0, `You can afford a stadium upgrade (${cheap.map(([, up]) => up.n.toLowerCase()).slice(0, 2).join(', ')}).`, 'owner', 'BUILD');
  if (L.phase === 'regular' && L.week >= 6) { const w = L.owner.goals.find(g => g.k === 'wins' && !g.stretch); const g = u.w + u.l + u.t; if (w && g && Math.round((u.w + u.t / 2) / g * 17) < w.n) add(2, `Owner goal at risk: on pace for ${Math.round((u.w + u.t / 2) / g * 17)} wins, goal is ${w.n}.`, 'owner', 'OWNER'); }
  return out.sort((a, b) => b.lvl - a.lvl);
}
function x6TodoPanel() {
  const T = x6Todo();
  const cls = ['', '', 'warn', 'neg'];
  return `<div class="panel x6todo ${T.some(t => t.lvl >= 3) ? 'alertp' : ''}"><h3>TO DO <small class="muted">${T.length ? T.length + ' item' + (T.length > 1 ? 's' : '') : 'all clear'}</small></h3>
    ${T.length ? T.slice(0, 6).map(t => `<div class="x6task ${cls[t.lvl]}"><span>${t.lvl >= 3 ? '!' : t.lvl === 2 ? '•' : '·'}</span><p>${esc(t.txt)}</p><button class="btn xs" data-act="${t.act || 'tab'}" data-tab="${t.tab}">${t.btn}</button></div>`).join('') : '<p class="small muted">Nothing urgent. Go win some football games.</p>'}</div>`;
}

// ---------------------------------------------------------------------
// 7. FREE AGENT BIDDING WARS
// ---------------------------------------------------------------------
function x6Leader(p) {
  const o = faChances(p, p.userBid).filter(x => x.tid !== 'wait').sort((a, b) => b.pct - a.pct)[0];
  return o || null;
}
function x6BidWars() {
  const L = x6L(); if (L.phase === 'resign') return '';
  ensureBids();
  const mine = pendingUserBids().filter(p => (p.bids || []).length);
  const hot = L.fa.filter(p => !p.userBid && (p.bids || []).length >= 2).sort((a, b) => b.ovr - a.ovr).slice(0, 5);
  if (!mine.length && !hot.length) return '';
  const row = (p) => {
    const opts = faChances(p, p.userBid).filter(x => x.tid !== 'wait').sort((a, b) => b.pct - a.pct);
    const me = opts.find(o => o.tid === L.user), lead = opts[0];
    const chips = opts.slice(0, 4).map(o => `<span class="x6bid ${o.tid === L.user ? 'me' : ''}">${o.tid === L.user ? 'YOU' : esc(L.teams[o.tid].abbr)} ${Math.round(o.pct * 100)}%</span>`).join('');
    return `<tr><td class="link" data-act="player" data-id="${p.id}"><b>${p.pos} ${esc(p.fn)} ${esc(p.ln)}</b> <span class="${ovrCls(p.ovr)}">${p.ovr}</span></td><td>${chips}</td>
      <td>${me ? (lead.tid === L.user ? '<b class="pos">YOU LEAD</b>' : `<b class="neg">${esc(L.teams[lead.tid].abbr)} LEADS</b>`) : `<small class="muted">${(p.bids || []).length} teams in</small>`}</td>
      <td>${me ? `<button class="btn xs" data-act="x6Raise" data-id="${p.id}">RAISE +5%</button> <small class="muted">${money(p.userBid.aav)}</small>` : `<button class="btn xs" data-act="negotiate" data-id="${p.id}" data-kind="fa">JUMP IN</button>`}</td></tr>`;
  };
  return `<div class="panel x6war"><h3>🔥 BIDDING WARS <small class="muted">odds update as you raise · players decide when the day/week ends</small></h3><table class="tbl">${mine.map(row).join('')}${hot.map(row).join('')}</table></div>`;
}
function x6Raise(id) {
  const L = x6L(), p = L.fa.find(x => x.id === id); if (!p || !p.userBid) return;
  const committed = pendingUserBids().reduce((s, x) => s + x.userBid.aav, 0), na = round2(p.userBid.aav * 1.05);
  if (committed - p.userBid.aav + na > capSpace(userTeam())) { toast('Not enough cap space for a bigger offer.'); return; }
  p.userBid.aav = na; x6Save(); Hub.render();
  const me = faChances(p, p.userBid).find(o => o.tid === L.user);
  toast(`Raised to ${money(na)}/yr. Your chance: ${Math.round(me.pct * 100)}%.`);
}

// ---------------------------------------------------------------------
// 9. REBRAND / RELOCATE
// ---------------------------------------------------------------------
const X6_REBRAND = 8, X6_MOVE = 45;
function x6BrandPanel() {
  const L = x6L(), u = userTeam(), off = L.phase === 'resign' || L.phase === 'draft' || L.phase === 'fa';
  return `<div class="panel x6brand"><h3>REBRAND & RELOCATE</h3>
    <p class="small">${teamChip(u, true)} ${esc(u.city)} ${esc(u.name)}</p>
    <div class="goal"><span>REBRAND <small class="muted">new name, colors and helmet stripe</small></span><button class="btn xs" data-act="x6Brand" data-m="brand" ${u.biz.cash < X6_REBRAND ? 'disabled' : ''}>${money(X6_REBRAND)}</button></div>
    <div class="goal"><span>RELOCATE <small class="muted">move to a new city (offseason only)</small></span><button class="btn xs" data-act="x6Brand" data-m="move" ${u.biz.cash < X6_MOVE || !off ? 'disabled' : ''}>${money(X6_MOVE)}</button></div>
    <p class="small muted">Paid from team funds. A rebrand sells new merchandise (+${money(3)} back over the season) but some fans grumble. A move gives you a fresh, excited fan base, but your old fans won't forgive you.</p></div>`;
}
function x6BrandModal(mode) {
  const u = userTeam(), move = mode === 'move';
  modal(`<h2>${move ? 'RELOCATE THE FRANCHISE' : 'REBRAND'}</h2>
    <div class="two"><div>
      ${move ? `<label>New city</label><input id="x6City" maxlength="16" value="">` : ''}
      <label>Team name</label><input id="x6Name" maxlength="14" value="${esc(u.name)}">
      <label>Abbreviation (2-3 letters)</label><input id="x6Abbr" maxlength="3" value="${esc(u.abbr)}">
      <div class="two"><div><label>Main color</label><input type="color" id="x6C1" value="${u.c1}"></div><div><label>Second color</label><input type="color" id="x6C2" value="${u.c2}"></div></div>
      <label>Helmet stripe</label><select id="x6Stripe">${X5_STRIPES.map(([k, n]) => `<option value="${k}" ${(u.xStripe || 'c2') === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
    </div><div class="x5cprev"><canvas id="x6pH" width="24" height="30"></canvas><canvas id="x6pA" width="24" height="30"></canvas><div id="x6Chip"></div></div></div>
    <p class="small muted">Costs ${money(move ? X6_MOVE : X6_REBRAND)} of team funds (you have ${money(u.biz.cash)}).</p>
    <div class="center"><button class="btn" data-act="closeModal">CANCEL</button><button class="btn big" data-act="x6BrandGo" data-m="${mode}">${move ? 'MOVE THE TEAM' : 'UNVEIL THE NEW LOOK'}</button></div>`, true);
  const upd = () => {
    const D = x6BrandRead(move), fake = { c1: D.c1, c2: D.c2, xStripe: D.stripe, abbr: D.abbr };
    for (const [id, home] of [['x6pH', true], ['x6pA', false]]) { const cv = $('#' + id); if (!cv) continue; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 24, 30); try { _x3DrawPlayerRaw(g, 12, 28, { pose: 'stand', phase: 0, face: 1, col: uniform(fake, home), skin: SKINS[2], stride: 0.6, pos: 'WR' }, 0); } catch (e) { } }
    const ch = $('#x6Chip'); if (ch) ch.innerHTML = `<span class="x5chip" style="background:${D.c1};color:${D.c2};border-color:${D.c2}">${esc(D.abbr)}</span><b>${esc(D.city)} ${esc(D.name)}</b>`;
  };
  for (const id of ['x6City', 'x6Name', 'x6Abbr', 'x6C1', 'x6C2', 'x6Stripe']) { const el = $('#' + id); if (el) { el.addEventListener('input', upd); el.addEventListener('change', upd); } }
  upd();
}
function x6BrandRead(move) {
  const u = userTeam(), v = id => (($('#' + id) || {}).value || '').trim();
  return { city: move ? (v('x6City').slice(0, 16) || u.city) : u.city, name: v('x6Name').slice(0, 14) || u.name, abbr: (v('x6Abbr').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3)) || u.abbr, c1: v('x6C1') || u.c1, c2: v('x6C2') || u.c2, stripe: v('x6Stripe') || 'c2' };
}
function x6BrandGo(mode) {
  const L = x6L(), u = userTeam(), move = mode === 'move', cost = move ? X6_MOVE : X6_REBRAND, D = x6BrandRead(move);
  if (u.biz.cash < cost) return toast('Not enough team funds.');
  if (move && D.city === u.city) return toast('Pick a new city to move to.');
  const old = { city: u.city, name: u.name };
  u.biz.cash = round2(u.biz.cash - cost);
  Object.assign(u, { city: D.city, name: D.name, abbr: D.abbr, c1: D.c1, c2: D.c2, xStripe: D.stripe });
  if (move) {
    u.fans = 68; L.xMoved = (L.xMoved || []).concat({ season: L.season, from: old.city, to: D.city });
    L.news.unshift(`RELOCATION: the ${old.city} ${old.name} are now the ${D.city} ${D.name}! The new city is buzzing.`);
    x6Post('move', x6Fill(pick(X6_POSTS.move), { city: D.city, name: D.name, old: old.city }));
    x6Post('move', `${old.city} will never forget this. Shame on this front office.`, -1);
  } else {
    u.fans = clamp(u.fans - 3, 0, 100); u.xMerch = (u.xMerch || 0) + 3;
    L.news.unshift(`REBRAND: the ${old.city} ${old.name} unveiled a new look as the ${D.city} ${D.name} (${D.abbr}).`);
    x6Post('rebrand', x6Fill(pick(X6_POSTS.rebrand), { name: D.name }));
  }
  x6Save(); closeModal(); Hub.render(); toast(move ? `Welcome to ${D.city}!` : 'New look unveiled!');
}

// ---------------------------------------------------------------------
// hooks into the league
// ---------------------------------------------------------------------
const _x6ApplyResult = applyResult;
applyResult = function (g, hs, as) {
  _x6ApplyResult(g, hs, as);
  try { const L = x6L(); if (L && (g.h === L.user || g.a === L.user)) { const home = g.h === L.user; x6GamePosts(g, home ? hs : as, home ? as : hs, L.teams[home ? g.a : g.h]); } } catch (e) { }
};
const _x6Adv = advanceWeek;
advanceWeek = function () {
  const L = x6L(), wasReg = L && L.phase === 'regular', wk = L && L.week;
  if (wasReg) { try { x6RunPractice(); } catch (e) { console.warn(e); } }
  const r = _x6Adv.apply(this, arguments);
  try {
    if (wasReg && wk === 9) {
      const note = x6PaceNote(), met = L.owner.goals.filter(goalMet).length;
      L.news.unshift(`OWNER CHECK-IN (midseason): "${note || 'Halfway there.'} ${met} of ${L.owner.goals.length} goals already done."`);
      toast('The owner checked in. See League News.');
    }
    if (L.xMerch && L.phase === 'regular') { const u = userTeam(); u.biz.cash = round2(u.biz.cash + 0.25); }
  } catch (e) { }
  return r;
};
const _x6NewSeason = startNewSeason;
startNewSeason = function () {
  const L = x6L();
  try { x6InitChem(); x6PoachCheck(); } catch (e) { }
  const r = _x6NewSeason.apply(this, arguments);
  try {
    const u = userTeam();
    for (const p of u.roster.concat(psOf(u))) { if (p.xTid === L.user) p.xTy = (p.xTy || 0) + 1; else { p.xTid = L.user; p.xTy = 0; } }
    if (L.xCap) for (const k of ['off', 'def']) if (L.xCap[k] != null && !u.roster.some(p => p.id === L.xCap[k])) L.xCap[k] = null;
    u.xMerch = 0;
  } catch (e) { }
  return r;
};
const _x6Buy = buyUpgrade;
buyUpgrade = function (k) {
  const err = _x6Buy(k);
  if (!err) try { x6Post('stadium', x6Fill(pick(X6_POSTS.stadium), { up: STADIUM_UP[k].n.toLowerCase() })); } catch (e) { }
  return err;
};
const _x6ResolveFA = resolveFA;
resolveFA = function (rate) {
  const res = _x6ResolveFA.apply(this, arguments);
  try { for (const r of res || []) if (r.out === 'won' && r.p.ovr >= 74) x6Post('sign', x6Fill(pick(X6_POSTS.sign), { name: `${r.p.fn} ${r.p.ln}`, abbr: userTeam().abbr })); } catch (e) { }
  return res;
};
// in games you play: captains & chemistry edge, practice focus
const _x6StartMatch = startMatch;
startMatch = function (opts) {
  _x6StartMatch(opts);
  try {
    if (!opts.franchise || !window.LEAGUE || !M || M.x5two) return;
    const us = M.T.home.team.id === LEAGUE.user ? 'home' : M.T.away.team.id === LEAGUE.user ? 'away' : null; if (!us) return;
    const C = M.T[us], edge = x6CapEdge(), P = x6Prac(), F = X6_FOCUS[P.focus], I = X6_INT[P.int];
    C.adj += edge + I.edge;
    for (const k in F.mods) C.mods[k] = (C.mods[k] || 0) + F.mods[k];
    const bits = [];
    if (edge) bits.push(`captains & chemistry +${edge}`);
    if (P.focus !== 'bal') bits.push(`${F.n.toLowerCase()} practice`);
    if (I.edge) bits.push(`${I.n.toLowerCase()} week ${I.edge > 0 ? '+' : ''}${I.edge}`);
    if (bits.length) M.alerts.push({ txt: 'Prepared: ' + bits.join(' · '), good: true });
  } catch (e) { }
};
// trades you make show up in the fan feed
function x6WatchTrades() {
  const L = x6L(), log = L.tradeLog || [];
  const seen = L.xFeedTr || 0, mine = log.filter(x => x.user);
  if (mine.length > seen) {
    const x = mine[0], getN = x.a === L.user ? x.pb : x.pa;
    if (seen || L.xFeed) x6Post('trade', x6Fill(pick(X6_POSTS.trade), { name: getN && getN.n ? getN.n : 'that guy' }));
  }
  L.xFeedTr = mine.length;
}

// ---------------------------------------------------------------------
// hub screens
// ---------------------------------------------------------------------
const _x6Home = Hub.r_home;
Hub.r_home = function () {
  x6EnsureOwner();
  let h = _x6Home.apply(this, arguments);
  try {
    const top = `<div class="x6top">${x6TodoPanel()}${x6Calendar(true)}</div>`;
    h = top + h;
    h = h.replace('<div class="panel"><h3>TEAM RATINGS</h3>', `<div id="x6caps">${x6CapPanel()}</div>${X6_INREG() ? x6PracPanel() : ''}<div class="panel"><h3>TEAM RATINGS</h3>`);
    h = h.replace('<div class="panel news">', `<div class="x6right">${x6FeedHtml(5)}<div class="panel news">`);
    if (h.includes('<div class="x6right">')) h = h.replace(/(<div class="panel news">[\s\S]*?<\/div>)(\s*<\/div>\s*)$/, '$1</div>$2');
  } catch (e) { console.warn(e); }
  return h;
};
const _x6Owner = Hub.r_owner;
Hub.r_owner = function () {
  x6EnsureOwner();
  let h = _x6Owner.apply(this, arguments);
  try {
    const L = x6L();
    // show what each goal pays
    for (const g of L.owner.goals) h = h.replace(`<span>${esc(g.txt)}</span>`, `<span>${esc(g.txt)} <small class="${g.stretch ? 'o-elite' : 'pos'}">+${money(g.bonus || 0)}</small></span>`);
    h = h.replace('Goals are graded after the Championship Bowl.', 'Goals are graded after the Championship Bowl, and each one you hit pays its bonus into team funds. Missing the STRETCH goal doesn\'t hurt you.');
    h = h.replace('<div class="panel"><h3>STADIUM UPGRADES</h3>', x6BrandPanel() + '<div class="panel"><h3>STADIUM UPGRADES</h3>');
    h = h.replace('<div class="panel"><h3>FANS</h3>', x6FeedHtml(8) + '<div class="panel"><h3>FANS</h3>');
  } catch (e) { }
  return h;
};
const _x6Sched = Hub.r_schedule;
Hub.r_schedule = function () { return x6Calendar(false) + _x6Sched.apply(this, arguments); };
const _x6FA = Hub.r_fa;
Hub.r_fa = function () {
  const h = _x6FA.apply(this, arguments);
  try { const w = x6BidWars(); if (w) return h.replace('<div class="filters">', w + '<div class="filters">'); } catch (e) { }
  return h;
};
const _x6Front = Hub.r_front;
Hub.r_front = function () {
  const h = _x6Front.apply(this, arguments);
  return h.replace('<h3 class="sect">COACHING MARKET</h3>', '<p class="small muted">Coordinators rated 76+ get noticed: other teams may try to hire them as head coaches each offseason, and you can pay to keep them.</p><h3 class="sect">COACHING MARKET</h3>');
};
const _x6Hist = Hub.r_history;
Hub.r_history = function () {
  const sub = this.histTab || 'leaders';
  if (sub === 'ours') {
    const nav = _x6Hist.call(Object.assign(Object.create(this), { histTab: 'leaders' })).match(/^<div class="filters">[\s\S]*?<\/div>/);
    return (nav ? nav[0].replace(/pchip on/g, 'pchip') : '').replace('</div>', '<button class="pchip on" data-act="histTab" data-t="ours">OUR HISTORY</button></div>') + x6HistoryHtml();
  }
  const h = _x6Hist.apply(this, arguments);
  return h.replace(/^(<div class="filters">[\s\S]*?)(<\/div>)/, '$1<button class="pchip" data-act="histTab" data-t="ours">OUR HISTORY</button>$2');
};
const _x6Render = Hub.render;
Hub.render = function () {
  _x6Render.apply(this, arguments);
  try {
    const L = x6L(); x6WatchTrades();
    if (L._x6Poach && L._x6Poach.length && !x5On('#modal')) setTimeout(() => { if (!x5On('#modal')) x6PoachModal(); }, 300);
  } catch (e) { }
};

// ---------------------------------------------------------------------
// input
// ---------------------------------------------------------------------
document.addEventListener('change', (ev) => {
  const s = ev.target.closest('select[data-x6cap]'); if (!s || !window.LEAGUE) return;
  const L = LEAGUE; L.xCap = L.xCap || {};
  const side = s.dataset.x6cap, id = s.value ? +s.value : null, other = side === 'off' ? 'def' : 'off';
  L.xCap[side] = id; if (id != null && L.xCap[other] === id) L.xCap[other] = null;
  if (id != null) { const p = userTeam().roster.find(x => x.id === id); if (p) { ensureMor(p); p.mor = clamp(p.mor + 5, 0, 100); L.news.unshift(`${p.pos} ${p.fn} ${p.ln} named ${side === 'off' ? 'offensive' : 'defensive'} captain.`); toast(`${pname(p)} is your ${side === 'off' ? 'offensive' : 'defensive'} captain.`); } }
  x6Save(); Hub.render();
});
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b || !window.LEAGUE) return;
  const d = b.dataset, acts = {
    x6Focus: () => { x6Prac().focus = d.k; x6Save(); Hub.render(); },
    x6Int: () => { x6Prac().int = d.k; x6Save(); Hub.render(); },
    x6Keep: () => x6PoachAnswer(true),
    x6Let: () => x6PoachAnswer(false),
    x6Raise: () => x6Raise(+d.id),
    x6Brand: () => x6BrandModal(d.m),
    x6BrandGo: () => x6BrandGo(d.m),
    x6GoCaps: () => { Hub.tab = 'home'; Hub.render(); setTimeout(() => { const el = $('#x6caps'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('x6flash'); } }, 50); },
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); acts[d.act](); }
}, true);

TIPS.push(
  'TIP: Check the TO DO list on the franchise home screen. Every item jumps straight to the right tab.',
  'TIP: Name captains and keep your starters together. Chemistry is worth real ratings in games you play.',
  'TIP: Set a practice focus each week. HARD practice builds players faster, but can hurt one.',
  'TIP: Owner goals now pay bonuses into team funds. The stretch goal pays the most.',
);
const _x6Help = showHelp;
showHelp = function () {
  _x6Help();
  const h = $('#modal .help'); if (!h) return;
  h.insertAdjacentHTML('afterbegin', `<h3>FRANCHISE UPGRADES</h3>
  <p><b>To do & calendar:</b> the franchise home screen lists what needs your attention, plus what's coming up. The full calendar is on the Schedule tab.</p>
  <p><b>Owner bonuses:</b> each goal you hit pays cash into team funds. Every season also has a STRETCH goal that pays the most and never costs you job security. The owner checks in at midseason.</p>
  <p><b>Captains & chemistry:</b> name an offensive and a defensive captain. Starters who've played together longer build chemistry. Both add ratings in games you play.</p>
  <p><b>Practice:</b> pick a weekly focus (extra ratings in that area in your games, plus bonus XP) and an intensity. Hard weeks build faster but can cause injuries.</p>
  <p><b>Coach poaching:</b> other teams try to hire away your best coordinators in the offseason. Pay them to stay or let them go.</p>
  <p><b>Bidding wars:</b> in Free Agency, see who leads for each star and raise your offer 5% at a time.</p>
  <p><b>Our history:</b> League History has a season-by-season timeline of your franchise.</p>
  <p><b>Rebrand & relocate:</b> from Owner & Fans, change your name and colors, or move the team in the offseason.</p>
  <p><b>Fan feed:</b> your fans post about every game, trade, signing and stadium project.</p>`);
};
(function x6Css() {
  const s = document.createElement('style');
  s.textContent = `
  .x6top{display:grid;grid-template-columns:1.4fr 1fr;gap:12px;margin-bottom:12px}
  .x6todo h3 small,.x6feed h3 small{font-size:8px;margin-left:6px}
  .x6task{display:grid;grid-template-columns:14px 1fr auto;gap:8px;align-items:center;padding:5px 0;border-bottom:1px dashed var(--line)}
  .x6task:last-child{border-bottom:0}.x6task p{margin:0;font-size:9px;line-height:1.5}.x6task span{color:var(--mut);font-weight:bold;text-align:center}
  .x6task.warn span{color:#ffd000}.x6task.neg span,.x6task.neg p{color:#ff8a8a}
  .x6cal .x6up{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0 8px}
  .x6up span{display:flex;flex-direction:column;padding:6px 8px;border:2px solid var(--line);font-size:9px}.x6up span.now{border-color:var(--acc);color:var(--acc)}
  .x6up small{font-size:7px;color:var(--mut);margin-top:2px}.x6up em{font-style:normal;color:var(--mut)}
  .x6wk{display:grid;grid-template-columns:repeat(18,1fr);gap:2px;margin:6px 0 2px}
  .x6wk i{height:10px;background:#2a2450;border:1px solid #000}.x6wk i.done{background:#4e7a5a}.x6wk i.now{background:var(--acc);box-shadow:0 0 6px var(--acc)}.x6wk i.dl{outline:2px solid #ff5a6a;outline-offset:-2px}
  .x6line{display:grid;grid-template-columns:repeat(8,1fr);gap:6px;margin-top:10px}
  .x6m{position:relative;text-align:center;padding-top:16px;opacity:.75}.x6m i{position:absolute;top:2px;left:50%;width:10px;height:10px;margin-left:-5px;background:#2a2450;border:2px solid var(--line)}
  .x6m::before{content:'';position:absolute;top:7px;left:-50%;width:100%;height:2px;background:var(--line);z-index:-1}.x6m:first-child::before{display:none}
  .x6m b{display:block;font-size:8px}.x6m small{display:block;font-size:7px;color:var(--mut);line-height:1.5}
  .x6m.done{opacity:.45}.x6m.done i{background:#4e7a5a}.x6m.now{opacity:1}.x6m.now i{background:var(--acc);border-color:#fff;box-shadow:0 0 8px var(--acc)}.x6m.now b{color:var(--acc)}
  .x6caps select{width:100%;margin:4px 0 8px}.x6caps small{font-size:8px;color:var(--mut)}
  .x6chem{display:grid;grid-template-columns:70px 1fr 28px;gap:8px;align-items:center;margin:4px 0}.x6chem .gauge{margin:0}
  .x6prac small{display:block;font-size:8px;color:var(--mut);margin-top:6px}.x6prac .filters{margin:4px 0}
  .x6right{display:flex;flex-direction:column;gap:12px}
  .x6post{padding:6px 0;border-bottom:1px dashed var(--line)}.x6post:last-child{border-bottom:0}.x6post b{color:var(--acc2)}.x6post p{margin:3px 0;font-size:9px;line-height:1.5}
  .x6post.neg b{color:#ff8a8a}.x6post small{font-size:7px}
  .x6war .tbl td{vertical-align:middle}.x6bid{display:inline-block;padding:2px 5px;margin:1px;border:1px solid var(--line);font-size:8px}.x6bid.me{border-color:var(--acc);color:var(--acc)}
  .x6tl{position:relative;margin:10px 0 14px;padding-left:4px}
  .x6season{display:grid;grid-template-columns:48px 18px 1fr;gap:10px;align-items:start;padding:6px 0}
  .x6yr{font-size:11px;color:var(--acc);padding-top:2px}.x6dot{width:14px;height:14px;border:3px solid;margin-top:2px;box-shadow:0 0 0 2px #000}
  .x6season.champ .x6sbody{background:linear-gradient(90deg,#ffd00022,transparent);padding:4px 6px;border-left:3px solid var(--acc)}
  .x6sbody p{margin:3px 0}.x6brand .goal small{display:block}
  .x6flash{animation:x6f 1.2s 2}@keyframes x6f{50%{box-shadow:0 0 0 3px var(--acc)}}
  @media (max-width:800px){.x6top{grid-template-columns:1fr}.x6line{grid-template-columns:repeat(4,1fr)}}
  `;
  document.head.appendChild(s);
})();
