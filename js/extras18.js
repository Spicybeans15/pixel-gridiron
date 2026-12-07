// =====================================================================
// extras18: franchise front office (v64)
//  1. FRANCHISE TAG: keep one expiring star for a year at a set price
//  2. CONTRACT RESTRUCTURES: turn salary into a bonus to free cap room now
//  3. ROOKIE DEALS + 5TH-YEAR OPTION on first-round picks
//  4. COMPENSATORY PICKS for teams that lose more free agents than they sign
//  5. WAIVER WIRE: young players cut in season can be claimed (worst record first)
//  6. MENTORS: pair a veteran with a young player at his position
//  7. POSITION CHANGES
//  8. MOCK DRAFTS + MEDIA BIG BOARD with risers and fallers
//  9. CONTRACT-YEAR MOTIVATION and OFF-FIELD EVENTS
// =====================================================================
function x18L() { return window.LEAGUE || null; }
function x18S() { const L = x18L(); if (!L) return {}; return L.x18 || (L.x18 = { tag: {}, comp: [], ment: [], lost: {}, mock: null }); }
function x18Mail(key, from, subj, body, acts) { try { if (typeof x7Mail === 'function') x7Mail(key, from, subj, body, acts || []); } catch (e) { } }
function x18Pid(id) { return isNaN(+id) ? id : +id; }

// ---------------------------------------------------------------------
// 1. FRANCHISE TAG
// ---------------------------------------------------------------------
// price: the average of the top 5 salaries at his position group, never less than 120% of his market value.
// tagging the same player a second straight year costs 120% of last year's tag
function x18TagPrice(p) {
  const L = x18L(), g = payGroup(p), sals = [];
  for (const t of L.teams) for (const q of t.roster) if (q.contract && payGroup(q) === g) sals.push(q.contract.sal);
  sals.sort((a, b) => b - a);
  const top = sals.slice(0, 5), avg = top.length ? top.reduce((s, v) => s + v, 0) / top.length : marketValue(p, L.cap);
  let v = Math.max(avg, marketValue(p, capFor(L.season + 1)) * 1.2);
  if (p.x18tag && p.x18tag.season === L.season - 1) v = Math.max(v, p.x18tag.sal * 1.2);
  return round2(v);
}
function x18CanTag(t) { const S = x18S(); return S.tag[t.id] !== x18L().season; }
function x18TagCands(t) { return t.roster.filter(p => p.contract && p.contract.yrs === 1 && !p.ext && !p.onPS); }
function x18Tag(t, p, silent) {
  const L = x18L(), S = x18S();
  const sal = x18TagPrice(p);
  p.ext = makeContract(sal, 1, 1); p.ext.x18tag = 1;
  p.x18tag = { season: L.season, sal, n: (p.x18tag && p.x18tag.season === L.season - 1 ? p.x18tag.n : 0) + 1 };
  S.tag[t.id] = L.season;
  ensureMor(p);
  if (p.pers !== 'Team First') p.mor = Math.max(0, p.mor - (p.pers === 'Money Motivated' || p.pers === 'Diva' ? 14 : 8));
  L.news.unshift(`${t.abbr} placed the franchise tag on ${p.pos} ${p.fn} ${p.ln}: 1 year, ${money(sal)} fully guaranteed.`);
  if (!silent) x18Mail('tag' + p.id + '-' + L.season, 'CAP MANAGER', `${p.fn} ${p.ln} has been tagged`, `${p.fn} ${p.ln} is under the franchise tag for ${L.season + 1}: ${money(sal)}, one year, fully guaranteed. ${p.pers === 'Team First' ? 'He took it in stride.' : 'He wanted a long-term deal and is not thrilled.'} You can still sign him to a long-term extension next season.`);
}
function x18Untag(t, p) {
  const L = x18L(), S = x18S();
  if (!p.ext || !p.ext.x18tag) return;
  p.ext = null; p.x18tag = p.x18tag && p.x18tag.n > 1 ? { season: L.season - 1, sal: p.x18tag.sal / 1.2, n: p.x18tag.n - 1 } : null;
  delete S.tag[t.id];
  L.news.unshift(`${t.abbr} removed the franchise tag from ${p.pos} ${p.fn} ${p.ln}.`);
}

// ---------------------------------------------------------------------
// 2. RESTRUCTURES: part of this year's salary becomes a bonus spread over every year left.
// this year's cap hit drops; every later year goes up by the same slice. One per contract.
// ---------------------------------------------------------------------
function x18CanRestructure(p) {
  const L = x18L(), c = p.contract;
  if (!c || p.onPS || p.ext || c.x18rs || c.yrs < 2 || c.sal < 2) return false;
  return L.phase === 'regular' || L.phase === 'fa' || L.phase === 'draft';
}
function x18RsPlan(p, frac) {
  const c = p.contract, n = Math.min(5, c.yrs), conv = round2((c.sal - MIN_SALARY) * frac), per = round2(conv / n);
  return { n, conv, per, now: round2(c.sal - conv + per), later: round2(c.sal + per) };
}
function x18Restructure(t, p, frac, silent) {
  const L = x18L(), c = p.contract, R = x18RsPlan(p, frac);
  c.x18rs = { base: c.sal, per: R.per, left: R.n - 1, season: L.season };
  c.sal = R.now;
  c.gtd = round2(c.gtd + R.conv - R.per);
  if (!silent || p.ovr >= 80) L.news.unshift(`${t.abbr} restructured ${p.pos} ${p.fn} ${p.ln}'s deal, clearing ${money(R.conv - R.per)} of cap space.`);
  return R;
}
// on release the bonus money still to come speeds up onto this year's cap
const _x18Release = releasePlayer;
releasePlayer = function (t, p) {
  const L = x18L(), c = p && p.contract ? Object.assign({}, p.contract) : null;
  const accel = c && c.x18rs ? round2(c.x18rs.per * Math.max(0, c.x18rs.left)) : 0;
  const phase = L && L.phase, week = L && L.week, exp = p && p.exp;
  const dead = _x18Release.apply(this, arguments);
  try {
    if (accel) { t.deadCap = round2((t.deadCap || 0) + accel); L.news[0] += ` Restructure bonus speeds up: +${money(accel)} dead.`; }
    // 5. waivers: cut in season with under 4 years in the league
    if (c && phase === 'regular' && exp < 4) {
      delete c.x18rs;
      p.x18w = { from: t.id, wk: week, c, dead: round2(dead + accel) };
      L.news[0] = L.news[0].replace(' released ', ' waived ');
    }
  } catch (e) { console.warn(e); }
  return dead + accel;
};

// ---------------------------------------------------------------------
// 3. ROOKIE DEALS + 5TH-YEAR OPTION
// ---------------------------------------------------------------------
function x18IsRookieDeal(p) {
  const c = p.contract, L = x18L(); if (!c || !p.draft) return false;
  if (c.x18rk) return true;
  return !p.extStart && p.draft.season + 4 - c.yrs === L.season && Math.abs(c.sal - rookieSalary(p.draft.pick)) < 0.02;
}
function x18OptPrice(p) { return round2(Math.max(marketValue(p, capFor(x18L().season + 2)) * 0.95, rookieSalary(p.draft.pick) * 1.6)); }
function x18OptOpen(p) {
  const L = x18L(), c = p.contract;
  return !!(c && p.draft && p.draft.round === 1 && x18IsRookieDeal(p) && c.yrs === 2 && !c.x18opt && !c.x18optNo && !p.ext && L.phase === 'resign');
}
function x18Option(t, p, yes, silent) {
  const L = x18L(), c = p.contract;
  if (!yes) { c.x18optNo = 1; if (!silent) L.news.unshift(`${t.abbr} declined the 5th-year option on ${p.pos} ${p.fn} ${p.ln}.`); return; }
  c.x18opt = x18OptPrice(p); c.yrs += 1;
  if (!silent || p.ovr >= 78) L.news.unshift(`${t.abbr} picked up the 5th-year option on ${p.pos} ${p.fn} ${p.ln} (${money(c.x18opt)} in ${L.season + 2}).`);
}
const _x18DraftSelect = draftSelect;
draftSelect = function (tid, p) {
  const D = LEAGUE.draft, i = D.pick;
  const r = _x18DraftSelect.apply(this, arguments);
  try {
    // a CPU trade-up can swap the player, so read the pick from the log
    const lg = D.log[0]; if (!lg || lg.pick !== i + 1) return r;
    const q = LEAGUE.teams[lg.tid].roster.find(x => x.id === lg.pid); if (!q || !q.contract) return r;
    q.contract.x18rk = 1;
    const rd = D.x18rd && D.x18rd[i], comp = D.x18c && D.x18c[i];
    if (rd && q.draft && (rd !== q.draft.round || comp)) { // comp picks shift the later rounds: fix the round on the card and in the log
      q.draft.round = rd; if (comp) q.draft.comp = 1;
      q.contract = makeContract(rookieSalary(i + 1), 4, rd === 1 ? 1 : rd === 2 ? 0.5 : 0.1); q.contract.x18rk = 1;
      lg.round = rd; lg.txt = lg.txt.replace(/^R\d+ #(\d+)/, `R${rd} #$1${comp ? ' (COMP)' : ''}`);
    }
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// 4. COMPENSATORY PICKS
// ---------------------------------------------------------------------
function x18CompRound(aav) { return aav >= 14 ? 3 : aav >= 8 ? 4 : aav >= 4 ? 5 : aav >= 2 ? 6 : 7; }
const _x18Sign = signPlayer;
signPlayer = function (t, p, contract, silent) {
  const L = x18L(), prev = p.x18prev;
  _x18Sign.apply(this, arguments);
  try {
    if (prev != null && prev !== t.id && L.phase === 'fa' && contract.sal >= 1.5) {
      const S = x18S(), lo = S.lost[prev] || (S.lost[prev] = { lost: [], won: [] }), wo = S.lost[t.id] || (S.lost[t.id] = { lost: [], won: [] });
      lo.lost.push({ aav: contract.sal, n: `${p.pos} ${p.fn} ${p.ln}`, to: t.abbr });
      wo.won.push({ aav: contract.sal });
    }
    delete p.x18prev; delete p.x18w; delete p.x18claim;
  } catch (e) { console.warn(e); }
};
function x18AwardComp() {
  const L = x18L(), S = x18S(), yr = L.season + 1, out = [];
  for (const tid in S.lost) {
    const r = S.lost[tid], lost = r.lost.slice().sort((a, b) => b.aav - a.aav), won = r.won.slice().sort((a, b) => b.aav - a.aav);
    // each big signing cancels out one loss of similar size
    for (const w of won) { const i = lost.findIndex(x => x.aav <= w.aav * 1.25); if (i >= 0) lost.splice(i, 1); else if (lost.length) lost.pop(); }
    for (const x of lost.slice(0, 4)) out.push({ yr, tid: +tid, rd: x18CompRound(x.aav), why: x.n + ' to ' + x.to, aav: x.aav });
  }
  out.sort((a, b) => b.aav - a.aav);
  S.comp = (S.comp || []).filter(c => c.yr >= L.season).concat(out.slice(0, 32));
  S.lost = {};
  const mine = out.filter(c => c.tid === L.user);
  if (out.length) L.news.unshift(`Compensatory picks awarded for the ${yr} draft: ${out.length} picks to ${new Set(out.map(c => c.tid)).size} teams.`);
  if (mine.length) x18Mail('comp' + L.season, 'LEAGUE OFFICE', `You earned ${mine.length} compensatory pick${mine.length > 1 ? 's' : ''}`, `You lost more free agents than you signed, so the league awarded you: ${mine.map(c => `round ${c.rd} (for ${c.why})`).join(', ')}. Compensatory picks come at the end of their round in the ${yr} draft and can't be traded.`, [{ l: 'DRAFT ROOM', act: 'tab', tab: 'scout' }]);
}
const _x18StartDraft = startDraft;
startDraft = function (orderTeams) {
  _x18StartDraft.apply(this, arguments);
  try {
    const L = x18L(), S = x18S(), D = L.draft, comps = (S.comp || []).filter(c => c.yr === L.season);
    if (!comps.length) return;
    const rounds = [];
    for (let r = 0; r < DRAFT_ROUNDS; r++) rounds.push({ o: D.order.slice(r * 32, r * 32 + 32), v: D.via.slice(r * 32, r * 32 + 32), rd: Array(32).fill(r + 1), c: Array(32).fill(0) });
    for (const c of comps.sort((a, b) => b.aav - a.aav)) { const R = rounds[c.rd - 1]; R.o.push(c.tid); R.v.push(null); R.rd.push(c.rd); R.c.push(1); }
    D.order = []; D.via = []; D.x18rd = []; D.x18c = [];
    for (const R of rounds) { D.order.push(...R.o); D.via.push(...R.v); D.x18rd.push(...R.rd); D.x18c.push(...R.c); }
    D.x18comp = comps.length;
    // a few more late prospects so the extra picks don't empty the board
    const extra = makeDraftClass(32 * DRAFT_ROUNDS + comps.length).slice(-comps.length), n0 = L.draftClass.length;
    extra.forEach((q, j) => { q.sc.rank = n0 + j + 1; q.sc.proj = DRAFT_ROUNDS; q.sc.cv = Math.min(q.sc.cv, ...L.draftClass.map(x => x.sc.cv)) - 1; L.draftClass.push(q); });
    S.comp = S.comp.filter(c => c.yr !== L.season);
  } catch (e) { console.warn(e); }
};

// ---------------------------------------------------------------------
// season rollover: restructure years, options, tags, mentors, free-agent origins
// ---------------------------------------------------------------------
const _x18AiResign = aiResign;
aiResign = function (t) {
  _x18AiResign.apply(this, arguments);
  try {
    const L = x18L();
    // CPU 5th-year options: keep the good ones
    for (const p of t.roster) if (p.draft && p.draft.round === 1 && x18IsRookieDeal(p) && p.contract.yrs === 2 && !p.contract.x18opt && !p.contract.x18optNo && !p.ext)
      x18Option(t, p, p.ovr >= 72 || p.pot >= 82, true);
    // CPU franchise tag: their best unsigned star
    if (x18CanTag(t)) {
      const star = x18TagCands(t).filter(p => p.ovr >= 80 && p.age <= 31).sort((a, b) => b.ovr - a.ovr)[0];
      if (star && nextYearCommit(t, x18TagPrice(star)) <= capFor(L.season + 1) * 0.99 && rnd() < 0.7) x18Tag(t, star, true);
    }
  } catch (e) { console.warn(e); }
};
const _x18Rollover = rolloverSeason;
rolloverSeason = function () {
  const L = x18L(), S = x18S(), snap = [];
  try {
    for (const t of L.teams) for (const p of t.roster.concat(psOf(t), t.ir || [])) {
      if (!p.contract) continue;
      snap.push({ p, c: p.contract, tid: t.id, exp: p.contract.yrs === 1 && !p.ext });
    }
    // the media's last mock before the draft, to grade later
    const m = x18Mock(true); if (m) S.mockFinal = { season: L.season + 1, picks: m.picks.map(x => ({ tid: x.tid, pid: x.p.id })) };
  } catch (e) { console.warn(e); }
  _x18Rollover.apply(this, arguments);
  try {
    for (const s of snap) {
      const p = s.p, c = p.contract;
      if (s.exp && !c) { p.x18prev = s.tid; continue; } // hit free agency: remember who he left
      if (!c) continue;
      const rs = s.c.x18rs;
      if (rs) {
        if (c === s.c) { if (rs.left > 0) { c.sal = round2(rs.base + rs.per); rs.left--; } else { c.sal = rs.base; delete c.x18rs; } }
        else if (rs.left > 0) { c.x18rs = { base: c.sal, per: rs.per, left: rs.left - 1, season: L.season }; c.sal = round2(c.sal + rs.per); }
      }
      if (c === s.c && c.x18opt && c.yrs === 1 && !c.x18optOn) { c.sal = c.x18opt; c.gtd = c.x18opt; c.x18optOn = 1; }
    }
    // the tag: a one-year deal that is now this season's contract
    for (const t of L.teams) for (const p of t.roster) if (p.contract && p.contract.x18tag) p.contract.x18tag = 1;
    x18MentorOffseason();
    for (const t of L.teams) for (const p of t.roster.concat(psOf(t))) delete p.x18pcS;
  } catch (e) { console.warn(e); }
};
// AI teams over the cap restructure before they cut anyone; then comp picks are handed out
const _x18NewSeason = startNewSeason;
startNewSeason = function () {
  const L = x18L();
  try {
    for (const t of L.teams) {
      if (t.id === L.user) continue;
      let guard = 6;
      while (capSpace(t) < 2 && guard-- > 0) {
        const p = t.roster.filter(q => x18CanRestructure(q) && q.ovr >= 72).sort((a, b) => b.contract.sal - a.contract.sal)[0];
        if (!p) break;
        x18Restructure(t, p, 0.6, true);
      }
    }
  } catch (e) { console.warn(e); }
  _x18NewSeason.apply(this, arguments);
  try { x18AwardComp(); for (const p of L.fa) delete p.x18prev; saveLeague(); } catch (e) { console.warn(e); }
};

// ---------------------------------------------------------------------
// 5. WAIVER WIRE
// ---------------------------------------------------------------------
function x18Waived() { const L = x18L(); return L ? L.fa.filter(p => p.x18w) : []; }
function x18ClaimOrder() { return standingsSort(x18L().teams.slice()).reverse(); }
function x18Priority() { const i = x18ClaimOrder().findIndex(t => t.id === x18L().user); return i + 1; }
function x18AiWants(t, p) {
  const c = p.x18w.c, need = depth(t, p.pos), last = need[(STARTERS[p.pos] || 1) - 1];
  if (t.roster.length >= ROSTER_MAX || capSpace(t) < c.sal + 0.5) return false;
  if (p.ovr < 60) return false;
  return (!last || p.ovr >= last.ovr - 3 || (p.age <= 24 && p.pot >= 75)) && rnd() < 0.55;
}
function x18RunWaivers() {
  const L = x18L(), res = [];
  for (const p of x18Waived()) {
    const W = p.x18w;
    let claimer = null;
    for (const t of x18ClaimOrder()) {
      if (t.id === W.from) continue;
      if (t.id === L.user) { if (p.x18claim && t.roster.length < ROSTER_MAX && capSpace(t) >= W.c.sal) { claimer = t; break; } continue; }
      if (x18AiWants(t, p)) { claimer = t; break; }
    }
    const from = L.teams[W.from];
    if (claimer) {
      from.deadCap = round2(Math.max(0, (from.deadCap || 0) - W.dead)); // the new team takes over his contract
      const c = Object.assign({}, W.c); delete c.x18rs;
      delete p.x18w;
      _x18Sign(claimer, p, c, true);
      L.news.unshift(`WAIVERS: ${claimer.abbr} claimed ${p.pos} ${p.fn} ${p.ln} from ${from.abbr} (${money(c.sal)} × ${c.yrs}).`);
      res.push({ p, to: claimer.id, from: W.from });
    } else {
      delete p.x18w;
      if (p.x18claim) res.push({ p, to: null, from: W.from });
      L.news.unshift(`WAIVERS: ${p.pos} ${p.fn} ${p.ln} cleared waivers and is a free agent.`);
    }
    delete p.x18claim; p.bids = []; p.userBid = null;
  }
  for (const r of res) {
    if (r.to === L.user) x18Mail('wv' + r.p.id + L.season + L.week, 'FRONT OFFICE', `Waiver claim won: ${r.p.fn} ${r.p.ln}`, `You were awarded ${r.p.pos} ${r.p.fn} ${r.p.ln} off waivers. He joins your roster on his current contract.`, [{ l: 'ROSTER', act: 'tab', tab: 'roster' }]);
    else if (r.from === L.user && r.to != null) x18Mail('wvl' + r.p.id + L.season + L.week, 'FRONT OFFICE', `${r.p.fn} ${r.p.ln} was claimed`, `${L.teams[r.to].abbr} claimed ${r.p.fn} ${r.p.ln} off waivers. They take over his contract, so his dead money comes off your cap.`);
    else if (r.to == null || r.to !== L.user) x18Mail('wvm' + r.p.id + L.season + L.week, 'FRONT OFFICE', `Waiver claim missed: ${r.p.fn} ${r.p.ln}`, r.to == null ? `Your claim on ${r.p.fn} ${r.p.ln} failed (no roster spot or cap room). He is now a free agent.` : `${L.teams[r.to].abbr} had a higher waiver priority and got ${r.p.fn} ${r.p.ln}.`);
  }
}

// ---------------------------------------------------------------------
// 6. MENTORS
// ---------------------------------------------------------------------
const X18_GRP = { QB: ['QB'], RB: ['RB'], WR: ['WR', 'TE'], TE: ['TE', 'WR'], OL: ['OL'], DL: ['DL', 'LB'], LB: ['LB', 'DL', 'S'], CB: ['CB', 'S'], S: ['S', 'CB', 'LB'], K: ['K', 'P'], P: ['P', 'K'] };
const X18_MENT_MAX = 3;
function x18VetOk(p) { return p && p.age >= 29 && p.ovr >= 74; }
function x18KidOk(p) { return p && p.age <= 25 && !isMaxed(p); }
function x18Pairs() {
  const L = x18L(), S = x18S(), t = userTeam(), all = t.roster.concat(psOf(t), t.ir || []);
  const byId = id => all.find(p => p.id === id);
  S.ment = (S.ment || []).filter(m => { const v = byId(m.v), y = byId(m.y); return v && y && x18VetOk(v) && x18KidOk(y) && X18_GRP[v.pos].includes(y.pos); });
  return S.ment.map(m => ({ v: byId(m.v), y: byId(m.y), since: m.since }));
}
function x18MentorWeek() {
  for (const { v, y } of x18Pairs()) {
    ensureMor(v);
    const x = 12 + (v.pers === 'Team First' ? 6 : v.pers === 'Diva' ? -6 : 0) + (v.ovr >= 85 ? 4 : 0);
    y.xp = (y.xp || 0) + x;
    while (y.xp >= SP_XP && !isMaxed(y)) { y.xp -= SP_XP; y.sp = (y.sp || 0) + 1; }
    if (v.pers === 'Team First' || v.pers === 'Steady') v.mor = Math.min(100, v.mor + 1);
  }
}
function x18MentorOffseason() {
  const L = x18L(); if (!L) return;
  for (const { v, y } of x18Pairs()) {
    const w = OVR_W[y.pos], ks = ATTRS.filter(k => w[k]).sort((a, b) => w[b] - w[a]).slice(0, 4);
    const before = Object.assign({}, y.a), old = y.ovr, n = v.pers === 'Team First' ? 3 : 2;
    for (let i = 0; i < n; i++) { const k = pick(ks); y.a[k] = Math.min(99, y.a[k] + 1); }
    y.a.awr = Math.min(99, y.a.awr + 1);
    y.ovr = calcOvr(y.pos, y.a);
    try { capToPotential(y, before, old); } catch (e) { }
    L.news.unshift(`MENTOR: ${v.fn} ${v.ln} helped ${y.pos} ${y.fn} ${y.ln} grow this offseason (${old} → ${y.ovr}).`);
  }
}

// ---------------------------------------------------------------------
// 7. POSITION CHANGES
// ---------------------------------------------------------------------
const X18_MOVES = { QB: ['WR', 'RB'], RB: ['WR', 'TE', 'S'], WR: ['RB', 'TE', 'CB'], TE: ['WR', 'OL', 'DL'], OL: ['DL', 'TE'], DL: ['OL', 'LB'], LB: ['DL', 'S'], CB: ['S', 'WR'], S: ['CB', 'LB'], K: ['P'], P: ['K'] };
function x18MovePreview(p, pos) { const a = Object.assign({}, p.a); a.awr = Math.max(20, a.awr - 5); return calcOvr(pos, a); }
function x18MovePos(p, pos) {
  const L = x18L(), old = p.ovr, from = p.pos;
  p.a.awr = Math.max(20, p.a.awr - 5);
  p.pos = pos; p.ovr = calcOvr(pos, p.a);
  p.pot = clamp(p.pot + (p.ovr - old), p.ovr, 99);
  p.x18pc = { from, season: L.season }; p.x18pcS = 1;
  L.news.unshift(`${userTeam().abbr} moved ${p.fn} ${p.ln} from ${from} to ${pos} (OVR ${old} → ${p.ovr}).`);
}

// ---------------------------------------------------------------------
// 8. MOCK DRAFTS + MEDIA BIG BOARD
// ---------------------------------------------------------------------
function x18Seeded(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function x18Hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function x18Needs(t) {
  const n = {};
  for (const pos of POS_LIST) {
    const d = depth(t, pos), k = STARTERS[pos] || 1, top = d.slice(0, k);
    const avg = top.length ? top.reduce((s, p) => s + p.ovr, 0) / top.length : 40;
    const old = top.filter(p => p.age >= 31).length / k;
    n[pos] = Math.max(0, 80 - avg) * 0.45 + old * 4 + (top.length < k ? 8 : 0);
    if (pos === 'K' || pos === 'P') n[pos] *= 0.3;
  }
  return n;
}
function x18MockOrder() {
  const L = x18L();
  if (L.draft) return null;
  if (L.phase === 'regular' || L.phase === 'playoffs' || L.phase === 'resign') {
    const order = standingsSort(L.teams.slice()).reverse();
    if (L.playoffs || L.phase === 'resign') { const ch = L.champions[0] && L.champions[0].season === L.season ? L.champions[0].team : null; const i = order.findIndex(t => t.id === ch); if (i >= 0) order.push(order.splice(i, 1)[0]); }
    // traded first-rounders go to whoever owns them
    const yr = L.season + 1;
    return order.map(t => { const pk = (L.picks || []).find(x => x.yr === yr && x.rd === 1 && x.orig === t.id); return pk ? L.teams[pk.own] : t; });
  }
  return null;
}
function x18Mock(force) {
  const L = x18L(), S = x18S(); if (!L || !L.draftClass || !L.draftClass.length) return null;
  const order = x18MockOrder(); if (!order) return null;
  const ver = L.phase === 'regular' ? Math.max(1, Math.floor((L.week - 1) / 3) + 1) : L.phase === 'playoffs' ? 7 : 8;
  const key = L.season + '-' + ver;
  if (!force && S.mock && S.mock.key === key) return { key, ver, picks: S.mock.picks.map(x => ({ tid: x.tid, p: L.draftClass.find(q => q.id === x.pid) })).filter(x => x.p) };
  const R = x18Seeded(x18Hash(key)), pool = L.draftClass.slice().sort((a, b) => b.sc.cv - a.sc.cv).slice(0, 60), picks = [];
  for (const t of order) {
    const need = x18Needs(t);
    let best = null, bv = -1e9;
    for (const p of pool) { const v = p.sc.cv + need[p.pos] * 0.5 + (R() - 0.5) * 5; if (v > bv) { bv = v; best = p; } }
    if (!best) break;
    pool.splice(pool.indexOf(best), 1);
    picks.push({ tid: t.id, p: best });
  }
  S.mock = { key, picks: picks.map(x => ({ tid: x.tid, pid: x.p.id })) };
  return { key, ver, picks };
}
// the media keeps re-ranking the class through the season
function x18BoardWeek() {
  const L = x18L(); if (!L.draftClass || !L.draftClass.length || L.draft) return;
  const cls = L.draftClass;
  for (const p of cls) {
    if (!p.sc) continue;
    p.sc.prk = p.sc.rank;
    let d = gauss() * 0.7;
    if (rnd() < 0.025) d += (draftValue(p) - p.sc.cv) * 0.5; // a big game shows who he really is
    p.sc.cv += d;
  }
  cls.sort((a, b) => b.sc.cv - a.sc.cv);
  cls.forEach((p, i) => { p.sc.rank = i + 1; p.sc.proj = Math.min(DRAFT_ROUNDS, Math.ceil((i + 1) / 32)); });
}
function x18GradeMock() {
  const L = x18L(), S = x18S(), M0 = S.mockFinal; if (!M0 || !L.lastDraft) return;
  const r1 = L.lastDraft.filter(x => x.pick <= 32);
  let exact = 0, team = 0, first = 0;
  const firstIds = new Set(r1.map(x => x.pid));
  M0.picks.forEach((m, i) => { const a = r1.find(x => x.pick === i + 1); if (a && a.pid === m.pid) exact++; if (r1.some(x => x.pid === m.pid && x.tid === m.tid)) team++; if (firstIds.has(m.pid)) first++; });
  L.news.unshift(`The media's final mock draft: ${exact} exact picks, ${team} right player-to-team, ${first} of 32 first-rounders named.`);
  S.mockGrade = { season: M0.season, exact, team, first }; S.mockFinal = null;
}
const _x18FinishDraft = finishDraft;
finishDraft = function () { _x18FinishDraft.apply(this, arguments); try { x18GradeMock(); } catch (e) { console.warn(e); } };

// ---------------------------------------------------------------------
// 9. CONTRACT YEAR + OFF-FIELD EVENTS
// ---------------------------------------------------------------------
function x18ContractYear(p) { return !!(p && p.contract && p.contract.yrs === 1 && !p.ext && !p.onPS && p.exp >= 2); }
function x18CyBoost(p) { ensureMor(p); return p.pers === 'Money Motivated' ? 3 : p.pers === 'Competitor' || p.pers === 'Diva' ? 2 : p.pers === 'Team First' ? 0 : 1; }
const X18_GOOD = [
  ['charity', 'spent his day off reading to kids at a local school', 8, 1],
  ['charity', 'ran a free youth football camp', 8, 2],
  ['viral', 'went viral with a one-handed catch in warmups', 5, 2],
  ['viral', 'surprised a season-ticket holder with a signed jersey', 6, 2],
  ['award', 'was named the community player of the month', 6, 1],
];
const X18_BAD = [
  ['distraction', 'got into a public spat on social media', -10, -1],
  ['distraction', 'skipped a team meeting', -8, -1],
  ['distraction', 'showed up late to practice twice this week', -6, 0],
  ['fine', 'was fined for a uniform violation', -3, 0],
];
function x18OffField() {
  const L = x18L(), u = userTeam();
  if (L.phase !== 'regular') return;
  // your team: about one event every five weeks
  if (rnd() < 0.2) {
    const pool = u.roster.filter(p => !p.onPS && !p.inj); if (!pool.length) return;
    const p = pick(pool); ensureMor(p);
    const good = rnd() < (p.pers === 'Team First' ? 0.8 : p.pers === 'Diva' ? 0.4 : 0.6);
    // suspensions: rare, never Team First, 1-3 games
    if (!good && rnd() < 0.18 && p.pers !== 'Team First') {
      const wk = rint(1, 3);
      p.inj = { type: 'Suspended', wk, x18s: 1 };
      p.mor = Math.max(0, p.mor - 8);
      L.news.unshift(`${u.abbr} ${p.pos} ${p.fn} ${p.ln} was suspended ${wk} game${wk > 1 ? 's' : ''} for violating team rules.`);
      x18Mail('sus' + p.id + L.season + L.week, 'HEAD COACH', `${p.fn} ${p.ln} suspended`, `${p.pos} ${p.fn} ${p.ln} has been suspended ${wk} game${wk > 1 ? 's' : ''} for violating team rules. He can't play until it is over. His salary still counts against the cap.`, [{ l: 'ROSTER', act: 'tab', tab: 'roster' }]);
      return;
    }
    const e = pick(good ? X18_GOOD : X18_BAD);
    p.mor = clamp(p.mor + e[2], 0, 100);
    if (e[3] && typeof u.fans === 'number') u.fans = clamp(u.fans + e[3], 0, 100);
    L.news.unshift(`${u.abbr} ${p.pos} ${p.fn} ${p.ln} ${e[1]}.`);
    x18Mail('off' + p.id + L.season + L.week, good ? 'MEDIA RELATIONS' : 'HEAD COACH', `${p.fn} ${p.ln} ${good ? 'in the news' : 'off-field issue'}`, `${p.pos} ${p.fn} ${p.ln} ${e[1]}. ${good ? 'His mood is up' : 'His mood took a hit'}${e[3] ? (e[3] > 0 ? ' and the fans loved it' : ' and the fans noticed') : ''}.`);
  }
  // contract-year holdout talk: money-motivated stars with an expiring deal
  for (const p of u.roster) {
    if (!x18ContractYear(p) || p.ovr < 78 || p.pers !== 'Money Motivated' || p.x18hold === L.season || rnd() > 0.06) continue;
    p.x18hold = L.season; p.mor = Math.max(0, p.mor - 8);
    x18Mail('hold' + p.id + L.season, 'AGENT', `${p.fn} ${p.ln} wants a new deal`, `${p.fn} ${p.ln} is in the last year of his contract and his agent is making noise. Extend him (or tag him in the offseason) to keep him happy. He is playing hard to earn his payday, though.`, [{ l: 'CONTRACTS', act: 'tab', tab: 'contracts' }]);
  }
  // around the league
  for (const t of L.teams) {
    if (t.id === L.user || rnd() > 0.03) continue;
    const p = pick(t.roster.filter(q => q.ovr >= 72 && !q.inj)); if (!p) continue;
    const wk = rint(1, 3); p.inj = { type: 'Suspended', wk, x18s: 1 };
    L.news.unshift(`${t.abbr} ${p.pos} ${p.fn} ${p.ln} was suspended ${wk} game${wk > 1 ? 's' : ''}.`);
  }
}
// in games you play, contract-year players give a little extra
const _x18A = A;
A = function (e, k) {
  const v = _x18A(e, k);
  try { if (M && M.opts && M.opts.franchise && e && e.p && x18ContractYear(e.p)) return v + x18CyBoost(e.p); } catch (err) { }
  return v;
};
// sims: contract-year players earn a little more XP; mentors pass on lessons
const _x18Advance = advanceWeek;
advanceWeek = function () {
  const L = x18L(); let hidden = [];
  try {
    if (L.phase === 'regular') { x18MentorWeek(); for (const p of userTeam().roster) if (x18ContractYear(p)) p.xp = (p.xp || 0) + 4 * x18CyBoost(p); }
    hidden = x18Waived(); L.fa = L.fa.filter(p => !p.x18w);
  } catch (e) { console.warn(e); }
  try { _x18Advance.apply(this, arguments); }
  finally {
    try {
      L.fa = L.fa.concat(hidden.filter(p => !L.fa.includes(p)));
      x18RunWaivers();
      if (L.phase === 'regular') { x18OffField(); x18BoardWeek(); }
      saveLeague();
    } catch (e) { console.warn(e); }
  }
};
// moods: the tag stings, a mentor role is an honor, a contract year is a grind for some
const _x18Mor = moraleFactors;
moraleFactors = function (p, t) {
  const f = _x18Mor.apply(this, arguments);
  try {
    const L = x18L(), add = (d, txt) => f.push({ d, txt });
    if (p.x18tag && (p.x18tag.season === L.season || (p.contract && p.contract.x18tag)) && p.pers !== 'Team First') add(p.pers === 'Money Motivated' ? -8 : -5, 'Unhappy with the franchise tag');
    if (t && t.id === L.user && (x18S().ment || []).some(m => m.v === p.id)) add(4, 'Proud to mentor a young player');
    if (t && t.id === L.user && (x18S().ment || []).some(m => m.y === p.id)) add(2, 'Learning from a veteran mentor');
    if (x18ContractYear(p) && p.pers === 'Money Motivated' && p.ovr >= 75) add(-4, 'Playing for his next contract');
  } catch (e) { }
  return f;
};

// ---------------------------------------------------------------------
// UI: contracts, free agency, development, scouting, player card
// ---------------------------------------------------------------------
function x18TagPanel() {
  const L = x18L(), t = userTeam();
  if (L.phase !== 'resign') return '';
  const tagged = t.roster.find(p => p.ext && p.ext.x18tag);
  const cands = x18TagCands(t).filter(p => p.ovr >= 65).sort((a, b) => b.ovr - a.ovr).slice(0, 8);
  const opts = t.roster.filter(x18OptOpen);
  return `<div class="panel x18p"><h3>FRANCHISE TAG <small class="muted">· one per year · 1 year, fully guaranteed</small></h3>
    ${tagged ? `<p class="small">TAGGED: <b class="link" data-act="player" data-id="${tagged.id}">${tagged.pos} ${esc(tagged.fn)} ${esc(tagged.ln)}</b> · ${money(tagged.ext.sal)} for ${L.season + 1} <button class="btn xs" data-act="x18Untag" data-id="${tagged.id}">REMOVE TAG</button></p>`
      : cands.length ? `<p class="small muted">Keep an expiring player off the market for one more season. The price is the average of the top 5 salaries at his position (more if he was tagged last year). Most players don't like it.</p>
      <table class="tbl">${cands.map(p => `<tr><td class="link" data-act="player" data-id="${p.id}">${p.pos} ${esc(p.fn)} ${esc(p.ln)}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td>AGE ${p.age}</td><td>TAG ${money(x18TagPrice(p))}</td><td><button class="btn xs" data-act="x18Tag" data-id="${p.id}">TAG</button></td></tr>`).join('')}</table>` : '<p class="small muted">No expiring players worth tagging.</p>'}
    ${opts.length ? `<h3>5TH-YEAR OPTIONS</h3><p class="small muted">First-round picks after their 3rd season. Pick up the option to keep him through ${L.season + 2} at a set price, fully guaranteed in that year. Decide before the draft.</p>
      <table class="tbl">${opts.map(p => `<tr><td class="link" data-act="player" data-id="${p.id}">${p.pos} ${esc(p.fn)} ${esc(p.ln)}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td>POT ${p.pot}</td><td>OPTION ${money(x18OptPrice(p))}</td><td><button class="btn xs" data-act="x18Opt" data-id="${p.id}" data-y="1">EXERCISE</button> <button class="btn xs" data-act="x18Opt" data-id="${p.id}" data-y="0">DECLINE</button></td></tr>`).join('')}</table>` : ''}</div>`;
}
const _x18Contracts = Hub.r_contracts;
Hub.r_contracts = function () {
  let h = _x18Contracts.apply(this, arguments);
  try {
    const L = x18L(), t = userTeam();
    h = x18TagPanel() + h;
    // badges and restructure buttons in the table
    for (const p of t.roster.concat(psOf(t))) {
      const c = p.contract; if (!c) continue;
      let tags = '';
      if (x18IsRookieDeal(p)) tags += ` <span class="badge">ROOKIE${p.draft.round === 1 ? ' R1' : ''}</span>`;
      if (c.x18opt) tags += ` <span class="badge g">OPT ${money(c.x18opt)}</span>`;
      if (c.x18rs) tags += ` <span class="badge y">RESTR</span>`;
      if (p.ext && p.ext.x18tag) tags += ' <span class="badge r">TAGGED</span>';
      if (x18ContractYear(p)) tags += ' <span class="badge sp">CONTRACT YR</span>';
      const btn = x18CanRestructure(p) ? ` <button class="btn xs" data-act="x18Rs" data-id="${p.id}">RESTRUCTURE</button>` : '';
      if (!tags && !btn) continue;
      const anchor = `data-act="player" data-id="${p.id}" class="link">${esc(p.fn)} ${esc(p.ln)}`;
      const at = h.indexOf(anchor); if (at < 0) continue;
      h = h.slice(0, at) + anchor + tags + h.slice(at + anchor.length);
      if (btn) { const end = h.indexOf('</td></tr>', at); if (end > 0) h = h.slice(0, end) + btn + h.slice(end); }
    }
    h = h.replace('Releasing a player costs', 'Restructure a deal to turn salary into a bonus: this year\'s cap hit drops and the later years go up. Releasing a player costs');
  } catch (e) { console.warn(e); }
  return h;
};
function x18RsModal(id) {
  const f = findPlayer(x18Pid(id)); if (!f) return;
  const p = f.p, c = p.contract, L = x18L(), a = x18RsPlan(p, 0.5), b = x18RsPlan(p, 1);
  const row = (R, frac, lbl) => `<button class="fopt" data-act="x18RsGo" data-id="${p.id}" data-f="${frac}"><b>${lbl}: CONVERT ${money(R.conv)}</b><small>${L.season} CAP HIT ${money(c.sal)} → ${money(R.now)} (SAVES ${money(c.sal - R.now)}) · THEN ${money(R.later)}/YR FOR ${R.n - 1} MORE YEAR${R.n - 1 === 1 ? '' : 'S'}</small></button>`;
  modal(`<h2>RESTRUCTURE</h2><p><b>${p.pos} ${esc(p.fn)} ${esc(p.ln)}</b> · ${money(c.sal)} × ${c.yrs} yrs</p>
    <p class="small muted">Part of his salary becomes a signing bonus spread over the years left on his deal. You get cap space now, but pay it back later. If you cut him, the bonus still to come counts as dead money right away. One restructure per contract.</p>
    <div class="f-opts">${row(a, 0.5, 'HALF')}${row(b, 1, 'MAXIMUM')}</div>
    <div class="center"><button class="btn" data-act="closeModal">CANCEL</button></div>`);
}
const _x18Fa = Hub.r_fa;
Hub.r_fa = function () {
  const L = x18L(), w = x18Waived();
  L.fa = L.fa.filter(p => !p.x18w);
  let h;
  try { h = _x18Fa.apply(this, arguments); } finally { L.fa = L.fa.concat(w); }
  try {
    if (w.length) {
      const pr = x18Priority();
      h = `<div class="panel x18p"><h3>WAIVER WIRE <small class="muted">· your claim priority: #${pr} of 32 (worst record claims first) · claims are settled when the week ends</small></h3>
      <table class="tbl rows">${w.map(p => `<tr class="${p.x18claim ? 'me' : ''}"><td class="link" data-act="player" data-id="${p.id}">${p.pos} ${esc(p.fn)} ${esc(p.ln)}</td><td>AGE ${p.age}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td>POT ${p.pot}</td><td>${money(p.x18w.c.sal)} × ${p.x18w.c.yrs}</td><td>FROM ${L.teams[p.x18w.from].abbr}</td>
      <td>${p.x18w.from === L.user ? '<span class="muted small">YOURS</span>' : `<button class="btn xs ${p.x18claim ? 'on' : ''}" data-act="x18Claim" data-id="${p.id}">${p.x18claim ? 'CLAIMED ✓' : 'PUT IN CLAIM'}</button>`}</td></tr>`).join('')}</table>
      <p class="small muted">Young players (under 4 years in the league) cut during the season go on waivers for a week. Claim one and you take over his contract as is.</p></div>` + h;
    }
  } catch (e) { console.warn(e); }
  return h;
};
const _x18Dev = Hub.r_dev;
Hub.r_dev = function () {
  let h = _x18Dev.apply(this, arguments);
  try {
    const t = userTeam(), pairs = x18Pairs(), all = t.roster.concat(psOf(t));
    const used = new Set(pairs.flatMap(x => [x.v.id, x.y.id]));
    const vets = all.filter(p => x18VetOk(p) && !used.has(p.id)).sort((a, b) => a.pos.localeCompare(b.pos) || b.ovr - a.ovr);
    const kids = all.filter(p => x18KidOk(p) && !used.has(p.id)).sort((a, b) => a.pos.localeCompare(b.pos) || b.pot - a.pot);
    const panel = `<div class="panel x18p"><h3>MENTORS <small class="muted">· ${pairs.length}/${X18_MENT_MAX} pairs</small></h3>
      <p class="small muted">Pair a veteran (29+, 74+ OVR) with a young player (25 or under) at a matching position. The young player earns extra XP every week and gains a little each offseason. Team First veterans teach the most. Both players get a mood boost.</p>
      ${pairs.map(x => `<div class="goal"><span><b class="link" data-act="player" data-id="${x.v.id}">${x.v.pos} ${esc(pname(x.v))}</b> (${x.v.ovr}, ${esc(x.v.pers || '')}) → <b class="link" data-act="player" data-id="${x.y.id}">${x.y.pos} ${esc(pname(x.y))}</b> (${x.y.ovr}/${x.y.pot})</span><button class="btn xs" data-act="x18Unpair" data-v="${x.v.id}">END</button></div>`).join('') || '<p class="small muted">No pairs yet.</p>'}
      ${pairs.length < X18_MENT_MAX && vets.length && kids.length ? `<div class="x18pair"><select id="x18V">${vets.map(p => `<option value="${p.id}">${p.pos} ${esc(pname(p))} (${p.ovr}, AGE ${p.age})</option>`).join('')}</select><span>→</span>
      <select id="x18Y">${kids.map(p => `<option value="${p.id}">${p.pos} ${esc(pname(p))} (${p.ovr}/${p.pot}, AGE ${p.age})</option>`).join('')}</select><button class="btn xs" data-act="x18Pair">PAIR</button></div>` : ''}</div>`;
    h = panel + h;
  } catch (e) { console.warn(e); }
  return h;
};
function x18BoardHtml() {
  const L = x18L(); if (L.draft || !L.draftClass || !L.draftClass.length) return '';
  const top = L.draftClass.slice().sort((a, b) => a.sc.rank - b.sc.rank);
  const mv = p => p.sc.prk ? p.sc.prk - p.sc.rank : 0;
  const risers = top.slice(0, 100).filter(p => mv(p) >= 3).sort((a, b) => mv(b) - mv(a)).slice(0, 4);
  const fallers = top.slice(0, 100).filter(p => mv(p) <= -3).sort((a, b) => mv(a) - mv(b)).slice(0, 4);
  const arrow = p => { const d = mv(p); return d > 0 ? `<b class="pos">▲${d}</b>` : d < 0 ? `<b class="neg">▼${-d}</b>` : '<span class="muted">-</span>'; };
  const m = x18Mock(), S = x18S(), open = Hub.x18mock;
  const mockRows = m ? m.picks.map((x, i) => { const t = L.teams[x.tid]; return `<tr class="${x.tid === L.user ? 'me' : ''}"><td>${i + 1}</td><td>${teamChip(t)} ${t.abbr}</td><td class="link" data-act="prospect" data-id="${x.p.id}">${x.p.pos} ${esc(x.p.fn)} ${esc(x.p.ln)}</td><td class="small">${esc(x.p.sc.college)}</td><td>#${x.p.sc.rank}</td></tr>`; }).join('') : '';
  const mine = m ? m.picks.findIndex(x => x.tid === L.user) : -1;
  return `<div class="panel x18p"><h3>MEDIA BIG BOARD <small class="muted">· the experts' consensus, updated every week of the season</small></h3>
    <div class="x18bb">${top.slice(0, 10).map(p => `<div class="link" data-act="prospect" data-id="${p.id}"><b>${p.sc.rank}.</b> ${p.pos} ${esc(p.fn)} ${esc(p.ln)} ${arrow(p)}</div>`).join('')}</div>
    ${risers.length || fallers.length ? `<p class="small">RISERS: ${risers.map(p => `${esc(p.ln)} (${p.pos}) ${arrow(p)}`).join(' · ') || '-'}<br>FALLERS: ${fallers.map(p => `${esc(p.ln)} (${p.pos}) ${arrow(p)}`).join(' · ') || '-'}</p>` : ''}
    ${m ? `<h3>MOCK DRAFT ${m.ver}.0 <small class="muted">· round 1 by the current standings${mine >= 0 ? ` · your pick: #${mine + 1} ${esc(m.picks[mine].p.pos)} ${esc(m.picks[mine].p.ln)}` : ''}</small></h3>
      ${open ? `<table class="tbl rows">${mockRows}</table>` : ''}<div class="center"><button class="btn xs" data-act="x18Mock">${open ? 'HIDE MOCK DRAFT' : 'SHOW ALL 32 PICKS'}</button></div>
      <p class="small muted">The media mocks from the big board and each team's needs. They don't know what your scouts know.</p>` : ''}
    ${S.mockGrade ? `<p class="small muted">Last year's final mock: ${S.mockGrade.exact} exact picks, ${S.mockGrade.first}/32 first-rounders named.</p>` : ''}</div>`;
}
const _x18Scout = Hub.r_scout;
Hub.r_scout = function () {
  let h = _x18Scout.apply(this, arguments);
  try { h = x18BoardHtml() + h; } catch (e) { console.warn(e); }
  return h;
};
const _x18PM = playerModal;
playerModal = function (id) {
  _x18PM.apply(this, arguments);
  try {
    const f = findPlayer(id); if (!f) return;
    const { p, t } = f, L = x18L(), mine = t && t.id === L.user, top = $('#modal .pm-top'), bar = $('#modal .center:last-of-type');
    const notes = [];
    if (x18ContractYear(p)) notes.push(`<span class="badge sp">CONTRACT YEAR</span> ${x18CyBoost(p) ? `Plays +${x18CyBoost(p)} harder in games while he earns his next deal.` : 'Business as usual.'}`);
    if (x18IsRookieDeal(p)) notes.push(`<span class="badge">ROOKIE DEAL</span> Round ${p.draft.round}${p.draft.comp ? ' (comp pick)' : ''}.${p.contract.x18opt ? ` 5th-year option exercised: ${money(p.contract.x18opt)}.` : p.draft.round === 1 ? ' 5th-year option decision after year 3.' : ''}`);
    if (p.ext && p.ext.x18tag) notes.push(`<span class="badge r">FRANCHISE TAG</span> ${money(p.ext.sal)} for ${L.season + 1}, fully guaranteed.`);
    else if (p.contract && p.contract.x18tag) notes.push(`<span class="badge r">FRANCHISE TAG</span> Playing this season on the tag.`);
    if (p.contract && p.contract.x18rs) notes.push(`<span class="badge y">RESTRUCTURED</span> +${money(p.contract.x18rs.per)}/yr for ${p.contract.x18rs.left} more year${p.contract.x18rs.left === 1 ? '' : 's'}.`);
    if (p.x18pc) notes.push(`Converted from ${p.x18pc.from} in ${p.x18pc.season}.`);
    if (p.inj && p.inj.x18s) notes.push('<span class="badge r">SUSPENDED</span> Can\'t play until it ends.');
    if (p.x18w) notes.push(`<span class="badge y">ON WAIVERS</span> Waived by ${L.teams[p.x18w.from].abbr}. ${money(p.x18w.c.sal)} × ${p.x18w.c.yrs} carries over to whoever claims him.`);
    if (top && notes.length) top.insertAdjacentHTML('afterend', `<div class="x18notes small">${notes.map(n => `<p>${n}</p>`).join('')}</div>`);
    // waived players can't get offers, only claims
    if (p.x18w) {
      document.querySelectorAll('#modal [data-act="negotiate"],#modal [data-act="signPS"],#modal [data-act="withdraw"]').forEach(b => b.remove());
      document.querySelectorAll('#modal .offers,#modal .faoffers').forEach(b => b.remove());
      if (bar && p.x18w.from !== L.user) bar.insertAdjacentHTML('beforeend', `<button class="btn ${p.x18claim ? 'on' : ''}" data-act="x18Claim" data-id="${p.id}">${p.x18claim ? 'CLAIM PLACED ✓' : 'PUT IN WAIVER CLAIM'}</button>`);
    }
    if (!mine || !bar) return;
    let b = '';
    if (L.phase === 'resign' && x18CanTag(t) && x18TagCands(t).includes(p)) b += `<button class="btn" data-act="x18Tag" data-id="${p.id}">FRANCHISE TAG (${money(x18TagPrice(p))})</button>`;
    if (p.ext && p.ext.x18tag) b += `<button class="btn" data-act="x18Untag" data-id="${p.id}">REMOVE TAG</button>`;
    if (x18OptOpen(p)) b += `<button class="btn" data-act="x18Opt" data-id="${p.id}" data-y="1">5TH-YEAR OPTION (${money(x18OptPrice(p))})</button>`;
    if (x18CanRestructure(p)) b += `<button class="btn" data-act="x18Rs" data-id="${p.id}">RESTRUCTURE</button>`;
    if (!p.x18pcS && X18_MOVES[p.pos]) b += `<button class="btn" data-act="x18Pos" data-id="${p.id}">CHANGE POSITION</button>`;
    if (b) bar.insertAdjacentHTML('beforeend', b);
  } catch (e) { console.warn(e); }
};
function x18PosModal(id) {
  const f = findPlayer(x18Pid(id)); if (!f) return;
  const p = f.p;
  modal(`<h2>CHANGE POSITION</h2><p><b>${p.pos} ${esc(p.fn)} ${esc(p.ln)}</b> · OVR ${p.ovr} · POT ${p.pot}</p>
    <p class="small muted">His ratings stay the same, but they count differently at a new spot. Learning the new job costs 5 awareness. One move per player each season.</p>
    <div class="f-opts">${X18_MOVES[p.pos].map(pos => { const o = x18MovePreview(p, pos), d = o - p.ovr; return `<button class="fopt ${d >= 0 ? 'go' : ''}" data-act="x18PosGo" data-id="${p.id}" data-pos="${pos}"><b>MOVE TO ${pos}</b><small>NEW OVR ${o} (${d >= 0 ? '+' : ''}${d}) · ${depth(userTeam(), pos).length} ${pos}s on the roster</small></button>`; }).join('')}</div>
    <div class="center"><button class="btn" data-act="player" data-id="${p.id}">BACK</button></div>`);
}

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset, L = x18L();
  const fp = () => findPlayer(x18Pid(d.id));
  const done = (msg) => { saveLeague(); if ($('#modal.on')) closeModal(); Hub.render(); if (msg) toast(msg); };
  const acts = {
    x18Tag: () => { const f = fp(); if (!f) return; const t = userTeam(); if (!x18CanTag(t)) return toast('You already used the franchise tag this year.', true); x18Tag(t, f.p); done(`${f.p.fn} ${f.p.ln} is tagged.`); },
    x18Untag: () => { const f = fp(); if (!f) return; x18Untag(userTeam(), f.p); done('Tag removed.'); },
    x18Opt: () => { const f = fp(); if (!f) return; x18Option(userTeam(), f.p, d.y === '1'); done(d.y === '1' ? `Option picked up: ${f.p.fn} ${f.p.ln} is signed through ${L.season + 2}.` : 'Option declined. He can still be extended later.'); },
    x18Rs: () => x18RsModal(d.id),
    x18RsGo: () => { const f = fp(); if (!f) return; const R = x18Restructure(userTeam(), f.p, +d.f); done(`Restructured: ${money(R.conv - R.per)} of cap space cleared this season.`); },
    x18Claim: () => { const f = fp(); if (!f || !f.p.x18w) return; f.p.x18claim = !f.p.x18claim; saveLeague(); if ($('#modal.on')) playerModal(f.p.id); Hub.render(); toast(f.p.x18claim ? `Claim placed. Priority #${x18Priority()}. Settled at the end of the week.` : 'Claim withdrawn.'); },
    x18Pair: () => {
      const v = x18Pid($('#x18V').value), y = x18Pid($('#x18Y').value), t = userTeam(), all = t.roster.concat(psOf(t));
      const V = all.find(p => p.id === v), Y = all.find(p => p.id === y);
      if (!V || !Y) return;
      if (!X18_GRP[V.pos].includes(Y.pos)) return toast(`A ${V.pos} can't mentor a ${Y.pos}. Pick a matching position.`, true);
      const S = x18S(); S.ment = S.ment || []; S.ment.push({ v, y, since: L.season });
      done(`${pname(V)} is now mentoring ${pname(Y)}.`);
    },
    x18Unpair: () => { const S = x18S(); S.ment = (S.ment || []).filter(m => String(m.v) !== String(d.v)); done('Mentor pair ended.'); },
    x18Pos: () => x18PosModal(d.id),
    x18PosGo: () => { const f = fp(); if (!f) return; x18MovePos(f.p, d.pos); saveLeague(); playerModal(f.p.id); Hub.render(); toast(`${pname(f.p)} is now a ${d.pos}.`); },
    x18Mock: () => { Hub.x18mock = !Hub.x18mock; Hub.render(); },
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { SFX.init(); SFX.click(); } catch (e) { } try { acts[d.act](); } catch (e) { console.warn(e); } }
}, true);

// ---------------------------------------------------------------------
// help, tips, style
// ---------------------------------------------------------------------
TIPS.push('TIP: Tag one expiring star a year with the FRANCHISE TAG in the re-sign phase. It costs a lot and most players hate it.',
  'TIP: Short on cap room? RESTRUCTURE a big contract to move salary into later years.',
  'TIP: Pair a veteran with a young player in DEVELOPMENT > MENTORS for extra growth.',
  'TIP: Check the MOCK DRAFT and the media BIG BOARD in SCOUTING all season long.',
  'TIP: Lose more free agents than you sign and the league hands you COMPENSATORY PICKS.');
const _x18Help = showHelp;
showHelp = function () {
  _x18Help.apply(this, arguments);
  try {
    const h = $('#modal .help'); if (!h) return;
    h.insertAdjacentHTML('beforeend', `<h3>FRONT OFFICE TOOLS</h3>
    <p><b>FRANCHISE TAG:</b> in the re-sign phase (CONTRACTS) you can tag one expiring player. He stays for one more year at the average of the top 5 salaries at his position, fully guaranteed. Tag him again next year and it costs 20% more. Most players don't like being tagged.</p>
    <p><b>RESTRUCTURE:</b> turn part of a player's salary into a bonus spread over the rest of his deal. This year's cap hit drops, the later years go up. Cut him and the bonus still owed hits your cap at once. One per contract.</p>
    <p><b>ROOKIE DEALS:</b> draft picks sign 4-year deals. After a first-rounder's 3rd season you can pick up his <b>5th-year option</b> to keep him one more year at a set price.</p>
    <p><b>COMPENSATORY PICKS:</b> lose more (and better) free agents than you sign and the league gives you extra picks in rounds 3 to 7 of the next draft.</p>
    <p><b>WAIVER WIRE:</b> young players (under 4 years) cut during the season go on waivers for a week. The worst teams get first claim. A claimed player brings his contract along, and the team that cut him gets the dead money back.</p>
    <p><b>MENTORS:</b> in DEVELOPMENT, pair a veteran (29+, 74+ OVR) with a young player at a matching position (up to 3 pairs) for extra weekly XP and offseason growth.</p>
    <p><b>POSITION CHANGES:</b> move a player to a nearby position from his player card. His ratings are rated for the new job. One move per season.</p>
    <p><b>MOCK DRAFTS & BIG BOARD:</b> SCOUTING shows the media's top prospects, who is rising and falling, and a full first-round mock that updates every few weeks. After the draft the final mock gets graded.</p>
    <p><b>CONTRACT YEAR:</b> players in the last year of a deal play harder in your games (most of all money-motivated players), but stars may get restless. <b>OFF-FIELD EVENTS</b> (charity work, viral moments, fines, distractions and the odd suspension) show up in your inbox and change moods and fan happiness.</p>`);
  } catch (e) { }
};
(function () {
  const st = document.createElement('style');
  st.textContent = `.x18p h3 small{font-size:8px}.x18notes{margin:4px 0}.x18notes p{margin:2px 0}
  .x18pair{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px}.x18pair select{flex:1;min-width:140px;background:var(--panel);color:var(--txt);border:2px solid var(--line);font-family:inherit;font-size:9px;padding:3px}
  .x18bb{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:2px 10px;font-size:9px;margin:4px 0}`;
  document.head.appendChild(st);
})();
// comp picks shift the order, so show the real round in the draft headers
const _x18Render = Hub.render;
Hub.render = function () {
  _x18Render.apply(this, arguments);
  try {
    const L = x18L(), D = L && L.draft; if (!D || !D.x18rd) return;
    const wrong = Math.ceil((D.pick + 1) / 32), right = D.x18rd[D.pick]; if (!right || wrong === right) return;
    const fix = el => { if (el && el.innerHTML.includes('ROUND ' + wrong)) el.innerHTML = el.innerHTML.split('ROUND ' + wrong).join('ROUND ' + right + (D.x18c[D.pick] ? ' (COMP)' : '')); };
    fix($('#hubTop .ht-sub')); document.querySelectorAll('#hubBody .nextgame h2, #hubBody .onclock h3').forEach(fix);
  } catch (e) { }
};
