// ===================== League model: players, contracts, cap, sims, franchise =====================
'use strict';

let rnd = Math.random;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rint = (a, b) => Math.floor(a + rnd() * (b - a + 1));
const pick = arr => arr[Math.floor(rnd() * arr.length)];
const round2 = v => Math.round(v * 100) / 100;
function gauss() { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const money = v => (v >= 1 ? '$' + v.toFixed(v >= 10 ? 1 : 2) + 'M' : '$' + Math.round(v * 1000) + 'K');

// attribute offsets: how far above/below the target a position's physical traits sit
const ATTR_OFF = {
  QB: { spd: -12, thp: 2 }, RB: { spd: 8, agi: 6 }, WR: { spd: 10, agi: 4 }, TE: { spd: -2 }, OL: {},
  DL: { spd: -10 }, LB: { spd: 2 }, CB: { spd: 10, agi: 4 }, S: { spd: 6 }, K: {}, P: {},
};
const NUM_RANGE = { QB: [1, 19], RB: [20, 49], WR: [10, 19, 80, 89], TE: [80, 89], OL: [60, 79], DL: [90, 99, 50, 59], LB: [40, 59], CB: [20, 39], S: [20, 49], K: [1, 19], P: [1, 19] };
const SKINS = ['#f1c8a0', '#d9a066', '#b07a4a', '#8a5a34', '#6b4226', '#4a2e1a'];

let _pid = 1;
function calcOvr(pos, a) {
  const w = OVR_W[pos], off = ATTR_OFF[pos];
  let s = 0;
  for (const k in w) s += w[k] * (a[k] - (off[k] || 0));
  return clamp(Math.round(s), 25, 99);
}
function makePlayer(pos, target, age) {
  const a = {}, w = OVR_W[pos], off = ATTR_OFF[pos], base = BASE_ATTR[pos];
  for (const k of ATTRS) {
    if (w[k]) a[k] = clamp(Math.round(target + (off[k] || 0) + gauss() * 4), 25, 99);
    else if (base[k]) a[k] = rint(base[k][0], base[k][1]);
    else a[k] = rint(45, 70);
  }
  if (pos === 'OL' || pos === 'DL') a.str = clamp(Math.round(target + 4 + gauss() * 4), 40, 99);
  const nr = NUM_RANGE[pos];
  const num = nr.length > 2 && rnd() < 0.5 ? rint(nr[2], nr[3]) : rint(nr[0], nr[1]);
  const p = {
    id: _pid++, fn: pick(FIRST_NAMES), ln: pick(LAST_NAMES), pos, age: age || rint(22, 32), a,
    ovr: 0, num, exp: 0, greed: rnd() * 0.12, refusals: 0, noNeg: false, skin: pick(SKINS),
    contract: null, ext: null, stats: {}, pot: 0,
  };
  p.ovr = calcOvr(pos, a);
  p.exp = Math.max(0, p.age - 22);
  p.pot = clamp(p.ovr + Math.max(0, 27 - p.age) * rint(1, 4), p.ovr, 99);
  p.mor = rint(58, 80); p.pers = pickPers();
  return p;
}

// ---------- morale ----------
// personalities change how much each factor matters
const PERS = { 'Team First': 'Puts the team ahead of himself', 'Competitor': 'Hates losing more than anything', 'Money Motivated': 'Cares most about getting paid', 'Diva': 'Wants the spotlight and the ball', 'Steady': 'Even-keeled professional' };
function pickPers() { const r = rnd(); return r < 0.22 ? 'Team First' : r < 0.44 ? 'Competitor' : r < 0.62 ? 'Money Motivated' : r < 0.74 ? 'Diva' : 'Steady'; }
function ensureMor(p) { if (p.mor == null) p.mor = rint(58, 78); if (!p.pers) p.pers = pickPers(); }
function moodLabel(m) { return m >= 80 ? ['THRILLED', 'o-elite'] : m >= 60 ? ['CONTENT', 'o-good'] : m >= 40 ? ['UNEASY', 'o-avg'] : m >= 25 ? ['UNHAPPY', 'o-low'] : ['FURIOUS', 'neg']; }
// each factor: d = morale effect, txt = short label, req = what his agent would say if it drives a trade request
function moraleFactors(p, t) {
  ensureMor(p);
  const L = LEAGUE, f = [], P = p.pers;
  const add = (d, txt, req, kind) => { if (d) f.push({ d: Math.round(d), txt, req, kind }); };
  const gp = t.w + t.l + t.t, pct = gp ? (t.w + t.t / 2) / gp : 0.5;
  const d = depth(t, p.pos), rank = d.indexOf(p), nStart = STARTERS[p.pos];
  if (rank >= 0 && rank < nStart) add(P === 'Diva' ? 10 : 7, 'In the starting lineup');
  else if (p.ovr >= 68 && p.age >= 24) {
    const ahead = d[nStart - 1];
    add(P === 'Diva' ? -22 : P === 'Competitor' ? -16 : P === 'Team First' ? -7 : -12, `Backup role (#${rank + 1} on the ${p.pos} depth chart)`,
      `${p.fn} believes he's a starting-caliber ${p.pos}${ahead ? ` and is tired of sitting behind ${ahead.fn} ${ahead.ln}` : ''}. His agent says he wants a team that will give him a real role.`, 'role');
  } else if (p.age <= 24) add(-1, 'Developing as a backup');
  else add(-4, 'Limited snaps');
  if (gp >= 2) {
    const w = (pct - 0.5) * (P === 'Competitor' ? 38 : P === 'Team First' ? 20 : 26);
    if (w >= 2.5) add(w, `Team is winning (${record(t)})`);
    else if (gp >= 3 && w <= -2.5) add(w, `Team is losing (${record(t)})`, `After a ${record(t)} start, ${p.fn} has lost faith in the direction of the franchise and wants a fresh start somewhere that can win now.`, 'losing');
  }
  if (p.contract) {
    const mv = marketValue(p, L.cap), ratio = mv / Math.max(p.contract.sal, 0.5);
    if (p.ovr >= 70 && ratio >= 1.6 && !p.ext) {
      add(-Math.min(18, (ratio - 1) * 6) * (P === 'Money Motivated' ? 1.6 : P === 'Team First' ? 0.5 : 1), `Underpaid (${money(p.contract.sal)} vs ~${money(mv)} value)`,
        `${p.fn}'s camp says he's badly underpaid — he earns ${money(p.contract.sal)} a year while comparable ${p.pos}s get around ${money(mv)}. If the team won't pay him, he wants to be traded to one that will.`, 'money');
    } else if (p.ext || ratio < 1) add(P === 'Money Motivated' ? 7 : 4, 'Happy with his contract');
    if (p.contract.yrs === 1 && !p.ext && p.ovr >= 72 && (L.phase === 'regular' || L.phase === 'playoffs'))
      add(P === 'Money Motivated' ? -10 : -5, 'Contract year, no extension offered', `${p.fn} is headed for free agency and hasn't been offered an extension. He reads that as the team not valuing him and would rather be moved now.`, 'money');
  }
  if (p.noNeg) add(-15, 'Extension talks broke down', `Extension talks broke down after repeated lowball offers. ${p.fn} says he no longer trusts the front office.`, 'money');
  else if (p.refusals > 0) add(-3 * p.refusals, 'Felt lowballed in negotiations');
  if (p.age >= 30 && gp >= 4 && pct < 0.42)
    add(P === 'Team First' ? -5 : -12, 'Veteran wants to contend', `At ${p.age}, ${p.fn} doesn't want to spend the last years of his career on a rebuilding team. He's asked to be dealt to a contender.`, 'contend');
  const hc = t.coaches && t.coaches.HC;
  if (!hc) add(-6, 'No head coach in place', `With no head coach in the building, ${p.fn} is uncertain about the future and wants out.`, 'coach');
  else if (hc.ovr >= 80) add(5, `Respects HC ${hc.ln}`);
  else if (hc.ovr <= 60) add(-7, `Doesn't buy into HC ${hc.ln}'s system`, `${p.fn} has reportedly clashed with head coach ${hc.fn} ${hc.ln} and doesn't believe in the scheme.`, 'coach');
  if (p.promise) {
    if (p.promise.broken) add(-18, 'Team broke a promise', `The team promised ${p.fn} ${p.promise.what} and didn't deliver. He feels lied to and wants out.`, 'promise');
    else add(5, `Promised ${p.promise.what}`);
  }
  if (p.tradeReq && p.tradeReq.denied) add(-10, 'Trade request was denied');
  if (P === 'Team First') add(5, 'Team-first personality');
  else if (P === 'Diva') add(-3, 'High-maintenance personality');
  const s = p.stats || {};
  if ((s.ptd || 0) + (s.rtd || 0) + (s.rutd || 0) >= 6 || (s.sack || 0) >= 6 || (s.dint || 0) >= 4) add(5, 'Having a big season');
  return f;
}
function moraleTarget(p, t) { return clamp(60 + moraleFactors(p, t).reduce((s, x) => s + x.d, 0), 0, 100); }
// close the inbox message that announced a trade request, so a withdrawn request
// doesn't keep sitting in the inbox as an open item
function closeTradeReqMail(p) {
  if (typeof x7Inbox !== 'function') return;
  try {
    for (const m of x7Inbox()) {
      if (m.done || !/requested a trade/i.test(m.subj || '')) continue;
      if ((m.acts || []).some(a => a.act === 'player' && +a.id === p.id)) { m.done = 'WITHDRAWN'; m.read = true; }
    }
  } catch (e) { }
}
// a team that is winning settles its own locker room: outstanding trade requests
// come off the books right away. used weekly and when a save is opened, so an
// old save doesn't keep showing a "wants out" story after the team turned it around
function settleTradeRequests(t) {
  const news = [];
  if (!t || !t.roster) return news;
  const gp = t.w + t.l + t.t, pct = gp ? (t.w + t.t / 2) / gp : 0.5;
  if (gp < 1 || pct < 0.6) return news;
  for (const p of t.roster) {
    if (!p.tradeReq) continue;
    news.push(`${p.pos} ${p.fn} ${p.ln} has withdrawn his trade request after the team started winning.`);
    closeTradeReqMail(p);
    delete p.tradeReq;
  }
  return news;
}
// weekly morale update for the user's team. returns new trade requests
function updateMorale(t) {
  const L = LEAGUE, news = [];
  const gp = t.w + t.l + t.t, pct = gp ? (t.w + t.t / 2) / gp : 0.5;
  // a team off to a winning start keeps its locker room settled: nobody asks
  // out while they're winning, and lingering requests cool off faster
  const rolling = gp >= 1 && pct >= 0.6;
  for (const p of t.roster) {
    ensureMor(p);
    if (p.promise && !p.promise.broken && L.week >= p.promise.until) {
      const d = depth(t, p.pos), ok = p.promise.kind === 'role' ? d.indexOf(p) < STARTERS[p.pos] : !!p.ext;
      if (ok) { p.mor = Math.min(100, p.mor + 10); news.push(`${p.pos} ${p.fn} ${p.ln} is pleased the team kept its promise.`); delete p.promise; }
      else { p.promise.broken = true; news.push(`${p.pos} ${p.fn} ${p.ln} feels the team broke its promise of ${p.promise.what}.`); }
    }
    const target = moraleTarget(p, t);
    p.mor = clamp(Math.round(p.mor + (target - p.mor) * 0.35 + gauss() * 2), 0, 100);
    if (p.tradeReq && (rolling || (!p.tradeReq.denied && p.mor >= 55))) { closeTradeReqMail(p); news.push(`${p.pos} ${p.fn} ${p.ln} has withdrawn his trade request${rolling ? ' after the team started winning' : ''}.`); delete p.tradeReq; continue; }
    if (!rolling && !p.tradeReq && p.mor < 32 && p.ovr >= 58 && rnd() < 0.45) {
      const worst = moraleFactors(p, t).filter(x => x.req).sort((a, b) => a.d - b.d)[0];
      const reason = worst ? worst.req : `${p.fn} is unhappy with his situation and has asked for a change of scenery.`;
      p.tradeReq = { reason, kind: worst ? worst.kind : 'general', season: L.season, week: L.week };
      news.push(`REPORT: ${p.pos} ${p.fn} ${p.ln} has requested a trade. ${reason}`);
    }
  }
  return news;
}
// what AI teams would give for a player (one player back, value-matched, cap-legal for both sides)
function playerValue(p) { return p.ovr + (p.age <= 25 ? 4 : p.age <= 28 ? 2 : p.age >= 32 ? -6 : p.age >= 30 ? -3 : 0) + (p.pos === 'QB' ? 4 : p.pos === 'K' || p.pos === 'P' ? -10 : 0) - (p.tradeReq ? 2 : 0); }
function tradeOffers(p) {
  const L = LEAGUE, me = userTeam(), v = playerValue(p), out = [];
  const myNeed = pos => { const d = depth(me, pos); const s = d[STARTERS[pos] - 1]; return s ? s.ovr : 40; };
  for (const t of shuffle(L.teams.filter(x => x.id !== L.user))) {
    const keep = aiUntouchables(t);
    const cands = t.roster.filter(q => {
      if (keep.has(q.id) || tradeIneligible(q)) return false;
      const qv = playerValue(q);
      if (qv > v - 1 || qv < v - 10) return false;
      if (q.pos === p.pos && depth(t, p.pos).length <= ROSTER_MIN[p.pos]) return false;
      return capSpace(t) + q.contract.sal >= p.contract.sal && capSpace(me) + p.contract.sal >= q.contract.sal;
    }).sort((a, b) => (b.ovr - myNeed(b.pos)) - (a.ovr - myNeed(a.pos)));
    if (cands[0]) out.push({ tid: t.id, qid: cands[0].id });
    if (out.length >= 3) break;
  }
  return out;
}
function executeTrade(p, tid, qid) {
  const L = LEAGUE, me = userTeam(), t = L.teams[tid], q = t.roster.find(x => x.id === qid);
  if (!q || !me.roster.includes(p)) return false;
  if (tradeIneligible(p) || tradeIneligible(q) || p.tradeStatus === 'untouchable' || !tradeWindowOpen()) return false;
  if (capSpace(me) + p.contract.sal < q.contract.sal || capSpace(t) + q.contract.sal < p.contract.sal) return false;
  swapPlayers(me, p, t, q);
  return true;
}

// ---------- trade hub ----------
// Trade block, untouchables, recently extended players, CPU trade blocks and a league trade wire.
const TRADE_DEADLINE = 10; // no trades after week 10 until the season ends
function tradeWindowOpen() { const L = LEAGUE; return L.phase === 'resign' || L.phase === 'draft' || L.phase === 'fa' || (L.phase === 'regular' && L.week <= TRADE_DEADLINE); }
function tradeWindowTxt() {
  const L = LEAGUE;
  if (L.phase === 'regular') return L.week <= TRADE_DEADLINE ? `Trade deadline: after Week ${TRADE_DEADLINE}${L.week === TRADE_DEADLINE ? ' (this is the last week!)' : ` (${TRADE_DEADLINE - L.week + 1} weeks left)`}` : 'The trade deadline has passed. Trading reopens in the offseason.';
  if (L.phase === 'playoffs') return 'No trades during the playoffs. Trading reopens in the offseason.';
  return 'Offseason: trading is open.';
}
// a player who just signed an extension can't be traded until Week 7 of the season it starts
function tradeIneligible(p) {
  const L = LEAGUE;
  if (p.ext) return 'Just signed an extension';
  if (p.extStart === L.season && !(L.phase === 'regular' && L.week >= 7) && L.phase !== 'playoffs') return `Just signed an extension · tradable Week 7`;
  return null;
}
function aiUntouchables(t) {
  return new Set(t.roster.slice().sort((a, b) => playerValue(b) - playerValue(a)).slice(0, 2).map(p => p.id));
}
function swapPlayers(ta, p, tb, q, silent) {
  const L = LEAGUE;
  ta.roster = ta.roster.filter(x => x !== p); tb.roster = tb.roster.filter(x => x !== q);
  ta.roster.push(q); tb.roster.push(p);
  for (const x of [p, q]) { ensureMor(x); delete x.tradeReq; delete x.promise; delete x.tradeStatus; x.ext = null; x.onPS = false; }
  p.mor = clamp(p.mor + 8, 55, 82); q.mor = clamp(q.mor + 8, 55, 82);
  for (const t of [ta, tb]) if (t.block) t.block = t.block.filter(id => id !== p.id && id !== q.id);
  const txt = `${ta.abbr} trade ${p.pos} ${p.fn} ${p.ln} (${p.ovr}) to ${tb.abbr} for ${q.pos} ${q.fn} ${q.ln} (${q.ovr})`;
  L.tradeLog = L.tradeLog || [];
  L.tradeLog.unshift({ season: L.season, when: L.phase === 'regular' ? `WK ${L.week}` : L.phase.toUpperCase(), a: ta.id, b: tb.id, pa: { n: `${p.pos} ${p.fn} ${p.ln}`, ovr: p.ovr }, pb: { n: `${q.pos} ${q.fn} ${q.ln}`, ovr: q.ovr }, user: ta.id === L.user || tb.id === L.user });
  L.tradeLog = L.tradeLog.slice(0, 60);
  if (!silent) L.news.unshift('TRADE: ' + txt + '.');
}
// would team t give up q for p? (they want fair value, need roster minimums, both caps must fit)
function tradeFits(ta, p, tb, q) {
  if (p.pos !== q.pos && (depth(ta, p.pos).length <= ROSTER_MIN[p.pos] || depth(tb, q.pos).length <= ROSTER_MIN[q.pos])) return false;
  return capSpace(ta) + p.contract.sal >= q.contract.sal && capSpace(tb) + q.contract.sal >= p.contract.sal;
}
function aiTradeRead(t, theirs, mine) {
  const need = depth(t, mine.pos)[STARTERS[mine.pos] - 1];
  const bonus = !need || mine.ovr > need.ovr ? 2 : -1; // they like it more if he'd start for them
  const shopping = (t.block || []).includes(theirs.id) ? 2 : 0;
  return playerValue(mine) + bonus + shopping - playerValue(theirs);
}
function userProposeTrade(mine, tid, qid) {
  const L = LEAGUE, me = userTeam(), t = L.teams[tid], q = t.roster.find(x => x.id === qid);
  if (!q || !me.roster.includes(mine)) return { err: 'That player is no longer available.' };
  if (!tradeWindowOpen()) return { err: tradeWindowTxt() };
  if (mine.tradeStatus === 'untouchable') return { err: `${mine.fn} ${mine.ln} is marked untouchable.` };
  const ie = tradeIneligible(mine) || tradeIneligible(q); if (ie) return { err: ie + '.' };
  if (aiUntouchables(t).has(q.id)) return { err: `${t.abbr} consider ${q.fn} ${q.ln} untouchable.` };
  if (!tradeFits(me, mine, t, q)) return { err: 'The deal doesn\'t fit under both salary caps or would leave a team short at a position.' };
  const d = aiTradeRead(t, q, mine);
  if (d < 0) return { no: true, d };
  swapPlayers(me, mine, t, q);
  return { ok: true };
}
// once per week (or offseason step): CPU teams refresh their trade blocks, make offers
// for your players, and trade with each other
function tradeKey() { const L = LEAGUE; return L.season + L.phase + (L.phase === 'regular' ? L.week : L.phase === 'fa' ? L.faDay : ''); }
function ensureTradeMarket() {
  const L = LEAGUE, me = userTeam();
  if (!L.tradeV) { // older saves: flag extensions signed this offseason (from the news log) as ineligible
    L.tradeV = 1;
    for (const n of L.news) {
      const m = /^(\w+) extended (\w+) (.+?): /.exec(n); if (!m) continue;
      const t = L.teams.find(x => x.abbr === m[1]); if (!t) continue;
      const p = t.roster.find(x => x.pos === m[2] && `${x.fn} ${x.ln}` === m[3]);
      if (p && !p.ext && p.contract && Math.abs(p.contract.gtd - round2(p.contract.sal * p.contract.yrs * p.contract.gpct)) < 0.05) p.extStart = L.season;
    }
  }
  const key = tradeKey(); if (L.tradeKey === key) return;
  L.tradeKey = key;
  L.incoming = [];
  if (!tradeWindowOpen()) return;
  // CPU trade blocks
  for (const t of L.teams) {
    if (t.id === L.user) continue;
    const keep = aiUntouchables(t), g = t.w + t.l, losing = g >= 4 && t.w / g < 0.4;
    const cand = t.roster.filter(p => !keep.has(p.id) && !tradeIneligible(p) && p.ovr >= 62).map(p => {
      const d = depth(t, p.pos), i = d.indexOf(p);
      let s = rnd() * 3;
      if (i >= STARTERS[p.pos]) s += 3; // surplus depth
      if (p.age >= 30) s += losing ? 4 : 1.5; // rebuilding teams sell veterans
      if (p.contract.sal > 15 && capSpace(t) < 10) s += 3; // cap trouble
      return { p, s };
    }).sort((a, b) => b.s - a.s);
    t.block = cand.slice(0, rint(1, 3)).map(x => x.p.id);
    t.blockWhy = {};
    for (const x of cand.slice(0, 3)) { const p = x.p, i = depth(t, p.pos).indexOf(p); t.blockWhy[p.id] = p.contract.sal > 15 && capSpace(t) < 10 ? 'Clearing cap space' : p.age >= 30 && losing ? 'Rebuilding: selling veterans' : i >= STARTERS[p.pos] ? 'Surplus at the position' : 'Open to offers'; }
  }
  // offers for your trade block, plus the odd call about someone else
  for (const p of me.roster.filter(x => x.tradeStatus === 'block' && !tradeIneligible(x))) {
    for (const o of tradeOffers(p).slice(0, 2)) L.incoming.push({ pid: p.id, tid: o.tid, qid: o.qid, block: true });
    // a team that would rather pay in draft picks
    const buyer = shuffle(L.teams.filter(t => t.id !== L.user && !L.incoming.some(o => o.pid === p.id && o.tid === t.id))).find(t => { const st = depth(t, p.pos)[STARTERS[p.pos] - 1]; return (!st || p.ovr > st.ovr) && capSpace(t) >= p.contract.sal && t.roster.length < ROSTER_MAX; });
    const ks = buyer && picksWorth(buyer, tradeVal(p) * (0.88 + rnd() * 0.1));
    if (ks) L.incoming.push({ pid: p.id, tid: buyer.id, kids: ks.map(k => k.id), block: true });
  }
  if (rnd() < 0.5) {
    const pool = me.roster.filter(x => x.tradeStatus !== 'untouchable' && x.tradeStatus !== 'block' && !tradeIneligible(x) && x.ovr >= 70);
    const p = pool.length ? pick(pool) : null;
    if (p) { const o = tradeOffers(p)[0]; if (o) L.incoming.push({ pid: p.id, tid: o.tid, qid: o.qid, block: false }); }
  }
}
function aiTradeActivity() {
  const L = LEAGUE;
  if (!tradeWindowOpen()) return;
  ensureTradeMarket();
  const n = L.phase === 'regular' ? rint(0, 3) : rint(1, 3);
  let made = 0;
  for (const ta of shuffle(L.teams.filter(t => t.id !== L.user && (t.block || []).length))) {
    if (made >= n) break;
    const p = ta.roster.find(x => x.id === pick(ta.block)); if (!p) continue;
    for (const tb of shuffle(L.teams.filter(t => t.id !== L.user && t !== ta))) {
      const st = depth(tb, p.pos)[STARTERS[p.pos] - 1];
      if (st && st.ovr >= p.ovr) continue; // tb only buys if he'd start
      const keep = aiUntouchables(tb), v = playerValue(p);
      const g = ta.w + ta.l, rebuilding = (g >= 4 && ta.w / g < 0.4) || p.age >= 30;
      if (rebuilding && rnd() < 0.6 && capSpace(tb) >= p.contract.sal && tb.roster.length < ROSTER_MAX) { // sell for picks
        const ks = picksWorth(tb, tradeVal(p) * 0.95);
        if (ks) { doPackage(ta, [p], [], tb, [], ks, true); made++; break; }
      }
      const q = tb.roster.filter(x => !keep.has(x.id) && !tradeIneligible(x) && Math.abs(playerValue(x) - v) <= 4 && x.pos !== p.pos).sort(() => rnd() - 0.5)[0];
      if (q && tradeFits(tb, q, ta, p)) { swapPlayers(ta, p, tb, q, true); made++; break; }
    }
  }
  if (made) L.news.unshift(`Trade wire: ${made} trade${made === 1 ? '' : 's'} around the league. See the Trade Hub.`);
  L.tradeKey = null; // refresh blocks and offers for the next week
}
const pname = p => p.fn[0] + '. ' + p.ln;

// ---------- contracts ----------
function capFor(season) { return round2(CAP_START * Math.pow(1 + CAP_GROWTH, season - START_SEASON)); }
// Pay scale by position group and tier, in $M per year at the starting cap.
// Superstar = 87+ OVR (market resetters), Star = 78-86, Roleplayer = 65-77, below 65 = near minimum.
const PAY_TIERS = {
  QB:   { sup: [55, 64],   star: [30, 50], role: [2, 15] },
  EDGE: { sup: [41, 50],   star: [18, 30], role: [3, 12] },
  WR:   { sup: [34, 42],   star: [18, 30], role: [2, 12] },
  DT:   { sup: [31, 38],   star: [14, 25], role: [2, 10] },
  OL:   { sup: [28, 31],   star: [13, 20], role: [2, 10] },
  CB:   { sup: [30, 34],   star: [12, 20], role: [2, 8] },
  LB:   { sup: [21, 26.5], star: [9, 15],  role: [2, 7] },
  S:    { sup: [21, 26.5], star: [9, 15],  role: [2, 7] },
  RB:   { sup: [19, 22.5], star: [8, 14],  role: [1.5, 6] },
  TE:   { sup: [18, 19.5], star: [8, 14],  role: [1.5, 6] },
  K:    { sup: [4, 7.5],   star: [2.5, 4], role: [1, 2] },
  P:    { sup: [4, 7.5],   star: [2.5, 4], role: [1, 2] },
};
const TIER_OVR = { sup: [87, 95], star: [78, 86], role: [65, 77] };
function isEdge(p) { return p.pos === 'DL' && ((p.tr || []).includes('rsh') || (p.a && p.a.prs >= p.a.str)); }
function payGroup(p) { return p.pos === 'DL' ? (isEdge(p) ? 'EDGE' : 'DT') : p.pos; }
function payTier(p) { return p.ovr >= TIER_OVR.sup[0] ? 'SUPERSTAR' : p.ovr >= TIER_OVR.star[0] ? 'STAR' : p.ovr >= TIER_OVR.role[0] ? 'ROLEPLAYER' : 'DEPTH'; }
function basePay(p) {
  const g = PAY_TIERS[payGroup(p)] || PAY_TIERS.LB;
  const band = (k) => { const [o0, o1] = TIER_OVR[k], [lo, hi] = g[k]; return lo + (hi - lo) * clamp((p.ovr - o0) / (o1 - o0), 0, 1); };
  if (p.ovr >= TIER_OVR.sup[0]) return band('sup');
  if (p.ovr >= TIER_OVR.star[0]) return band('star');
  if (p.ovr >= TIER_OVR.role[0]) return band('role');
  return MIN_SALARY + (g.role[0] - MIN_SALARY) * clamp((p.ovr - 50) / 15, 0, 1);
}
function marketValue(p, cap) {
  const scale = (cap || CAP_START) / CAP_START;
  let v = basePay(p);
  if (p.age >= 30) v *= Math.max(0.35, 1 - (p.age - 29) * 0.11);
  const min = MIN_SALARY + Math.min(p.exp, 7) * 0.07;
  return round2(Math.max(min, v * scale));
}
function wantYears(p) { return p.age <= 25 ? 5 : p.age <= 28 ? 4 : p.age <= 30 ? 3 : p.age <= 32 ? 2 : 1; }
function wantGtd(p) { return round2(clamp((p.ovr - 58) / 41 * 0.75, 0.05, 0.7)); }
function makeContract(aav, yrs, gtdPct) { return { yrs, sal: round2(aav), gtd: round2(aav * yrs * gtdPct), gpct: gtdPct }; }

function getMods(team) {
  const m = {};
  if (!team || !team.coaches) return m;
  for (const r in team.coaches) {
    const c = team.coaches[r];
    if (!c) continue;
    for (const ab of c.abil) {
      const d = ABILITIES[ab]; if (!d) continue;
      for (const k in d.mod) m[k] = (m[k] || 0) + d.mod[k];
    }
  }
  return m;
}
function askFor(p, team, kind) {
  const L = window.LEAGUE;
  const cap = L ? L.cap : CAP_START;
  const mods = getMods(team);
  let aav = marketValue(p, cap) * (1 + p.greed);
  if (kind === 'ext') aav *= 1 - (mods.extDisc || 0);
  if (kind === 'fa') {
    aav *= 1 - (mods.faAppeal || 0);
    if (team && typeof faAppealBonus === 'function') aav *= 1 - faAppealBonus(team);
    if (team) { const g = team.w + team.l + team.t; if (g) aav *= 1 - ((team.w + team.t / 2) / g - 0.5) * 0.08; }
  }
  aav *= 1 - (mods.signDisc || 0);
  aav *= 1 + 0.04 * p.refusals;
  return { aav: round2(Math.max(MIN_SALARY + Math.min(p.exp, 7) * 0.07, aav)), yrs: wantYears(p), gpct: wantGtd(p) };
}
function evalOffer(p, offer, ask) {
  return offer.aav / ask.aav + (offer.gpct - ask.gpct) * 0.35 - Math.abs(offer.yrs - ask.yrs) * 0.025;
}

// ---------- coaches ----------
let _cid = 1;
const COACH_FIRST = ['Bill', 'Andy', 'Sean', 'Mike', 'John', 'Dan', 'Kyle', 'Matt', 'Pete', 'Ron', 'Vic', 'Wade', 'Gus', 'Hal', 'Jim', 'Lou', 'Mo', 'Frank', 'Dick', 'Tom', 'Rex', 'Todd', 'Brian', 'Kevin', 'Joe', 'Dennis', 'Leslie', 'Terry', 'Bruce', 'Raheem'];
function makeCoach(role, q) {
  q = q || clamp(Math.round(68 + gauss() * 10), 45, 97);
  const pool = Object.keys(ABILITIES).filter(k => ABILITIES[k].roles.includes(role));
  const n = q >= 86 ? 3 : q >= 72 ? 2 : q >= 58 ? 1 : 0;
  const abil = shuffle(pool.slice()).slice(0, n);
  const base = role === 'HC' ? 3.5 + (q - 50) * 0.32 : role === 'ST' ? 0.7 + (q - 50) * 0.04 : 1 + (q - 50) * 0.1;
  return { id: _cid++, fn: pick(COACH_FIRST), ln: pick(LAST_NAMES), role, ovr: q, age: rint(36, 68), abil, sal: round2(Math.max(0.6, base)), yrs: rint(1, 5) };
}
function coachSpend(team) { let s = team.coachDead || 0; for (const r in team.coaches) if (team.coaches[r]) s += team.coaches[r].sal; return round2(s); }

// ---------- teams ----------
const STARTERS = { QB: 1, RB: 1, WR: 3, TE: 1, OL: 5, DL: 4, LB: 3, CB: 3, S: 2, K: 1, P: 1 };
function makeTeam(i) {
  const d = TEAM_DATA[i];
  const t = { id: i, city: d[0], name: d[1], abbr: d[2], c1: d[3], c2: d[4], conf: d[5], div: d[6], roster: [], coaches: {}, offPB: pick(Object.keys(OFF_PLAYBOOKS)), defPB: pick(Object.keys(DEF_PLAYBOOKS)), w: 0, l: 0, t: 0, pf: 0, pa: 0, deadCap: 0, coachDead: 0, streak: '' };
  const tier = 67 + rnd() * 11;
  for (const pos in ROSTER_START) {
    for (let k = 0; k < ROSTER_START[pos]; k++) {
      const starter = k < STARTERS[pos];
      const target = starter ? tier + gauss() * 6 + (k === 0 ? 3 : 0) : tier - 9 - k * 2 + gauss() * 5;
      const age = starter ? rint(23, 33) : rint(21, 30);
      const p = makePlayer(pos, clamp(target, 42, 97), age);
      const mv = marketValue(p);
      const yrs = rint(1, 5);
      p.contract = makeContract(mv * (0.72 + rnd() * 0.4), yrs, wantGtd(p) * rnd());
      t.roster.push(p);
    }
  }
  fitCap(t, CAP_START * (0.84 + rnd() * 0.12));
  for (const r of ['HC', 'OC', 'DC', 'ST']) t.coaches[r] = makeCoach(r);
  return t;
}
// scale veteran contracts so team payroll lands at a realistic share of the cap (most NFL teams spend 85-98%)
function fitCap(t, target) {
  const minish = p => p.contract.sal <= MIN_SALARY * 1.6;
  const fixed = t.roster.filter(minish).reduce((s, p) => s + p.contract.sal, 0);
  const flex = t.roster.filter(p => !minish(p)).reduce((s, p) => s + p.contract.sal, 0);
  if (flex <= 0) return;
  const f = clamp((target - fixed) / flex, 0.5, 2.4);
  for (const p of t.roster) {
    if (minish(p)) continue;
    const g = p.contract.gtd / Math.max(0.01, p.contract.sal * p.contract.yrs);
    p.contract.sal = round2(Math.max(MIN_SALARY, Math.min(TOP_AAV[p.pos] * 1.05, p.contract.sal * f)));
    p.contract.gtd = round2(p.contract.sal * p.contract.yrs * g);
  }
}
function psOf(t) { return t.ps || (t.ps = []); }
function capUsed(t) { return round2(t.roster.concat(psOf(t), t.ir || []).reduce((s, p) => s + p.contract.sal, 0) + (t.deadCap || 0)); }
function capSpace(t) { return round2((window.LEAGUE ? LEAGUE.cap : CAP_START) - capUsed(t)); }
function nextYearCommit(t, extra) {
  let s = 0;
  for (const p of t.roster.concat(psOf(t), t.ir || [])) {
    if (p.ext) s += p.ext.sal; else if (p.contract.yrs > 1) s += p.contract.sal;
  }
  return round2(s + (extra || 0));
}
// injured players drop to the bottom (they only play if nobody healthy is left)
function depth(team, pos) {
  const all = team.roster.filter(p => p.pos === pos).sort((a, b) => b.ovr - a.ovr);
  const ok = all.filter(p => !p.inj);
  if (ok.length === all.length) return all;
  return ok.length >= (STARTERS[pos] || 1) ? ok : ok.concat(all.filter(p => p.inj));
}
function lineup(team) { const o = {}; for (const pos of POS_LIST) o[pos] = depth(team, pos); return o; }
function avgTop(arr, n, key) { const s = arr.slice(0, n); if (!s.length) return 40; return s.reduce((a, p) => a + (key ? p.a[key] : p.ovr), 0) / s.length; }
function teamRatings(team) {
  const L = lineup(team), m = getMods(team);
  const hc = team.coaches.HC ? (team.coaches.HC.ovr - 70) * 0.08 : -1.5;
  const oc = team.coaches.OC ? (team.coaches.OC.ovr - 70) * 0.06 : -1;
  const dc = team.coaches.DC ? (team.coaches.DC.ovr - 70) * 0.06 : -1;
  const qb = avgTop(L.QB, 1), wr = avgTop(L.WR, 3), ol = avgTop(L.OL, 5), te = avgTop(L.TE, 1), rb = avgTop(L.RB, 1);
  const dl = avgTop(L.DL, 4), lb = avgTop(L.LB, 3), cb = avgTop(L.CB, 3), s = avgTop(L.S, 2);
  const r = {
    pass: qb * 0.45 + wr * 0.3 + ol * 0.15 + te * 0.1 + hc + oc + (m.sim || 0) + (m.simOff || 0) + (m.acc || 0) * 0.3,
    run: rb * 0.4 + ol * 0.45 + te * 0.15 + hc + oc + (m.sim || 0) + (m.simOff || 0) + (m.rblk || 0) * 0.3,
    pdef: cb * 0.4 + s * 0.25 + dl * 0.25 + lb * 0.1 + hc + dc + (m.sim || 0) + (m.simDef || 0) + (m.cov || 0) * 0.3,
    rdef: dl * 0.45 + lb * 0.4 + s * 0.15 + hc + dc + (m.sim || 0) + (m.simDef || 0) + (m.tck || 0) * 0.3,
    kick: avgTop(L.K, 1, 'kac') + (m.kick || 0), kpw: avgTop(L.K, 1, 'kpw'), punt: avgTop(L.P, 1, 'kpw') + (m.punt || 0) * 2,
  };
  r.off = Math.round((r.pass * 0.6 + r.run * 0.4));
  r.def = Math.round((r.pdef * 0.55 + r.rdef * 0.45));
  r.ovr = Math.round((r.off + r.def) / 2);
  return r;
}

// ---------- quick simulation engine ----------
function fgProb(dist, acc, pw) {
  const range = 38 + (pw || 75) * 0.25;            // max realistic range
  if (dist > range + 3) return 0;
  let p = 0.99 - Math.max(0, dist - 22) * (0.0105 - (acc - 70) * 0.00012);
  if (dist > range - 6) p -= (dist - (range - 6)) * 0.06;
  return clamp(p, 0.02, 0.99);
}
function simDrive(o, d, los, tLeft, opts) {
  opts = opts || {};
  let down = 1, togo = Math.min(10, 100 - los), t = 0, plays = 0, yards = 0;
  const start = los;
  const res = (type, pts, extra) => Object.assign({ type, pts, time: Math.min(t, tLeft), plays, yards: los - start, spot: los }, extra || {});
  while (true) {
    if (t >= tLeft) return res('END', 0);
    if (down === 4) {
      const fgDist = 100 - los + 17;
      const go = (togo <= 1 && los >= 45 && los <= 68) || (opts.desperate && tLeft - t < 240);
      if (!go && fgDist <= 38 + o.kpw * 0.25 - 2 && fgDist <= 58) {
        t += 5; plays++;
        return rnd() < fgProb(fgDist, o.kick, o.kpw) ? res('FG', 3) : res('MISS', 0, { spot: Math.max(los - 7, 20) });
      }
      if (!go) {
        t += 8; plays++;
        let dist = Math.round(38 + (o.punt - 70) * 0.12 + gauss() * 6);
        let land = los + dist;
        if (land >= 100) land = 80; // touchback -> opp 20
        return res('PUNT', 0, { spot: land });
      }
    }
    plays++;
    const passRate = togo >= 7 ? 0.68 : togo <= 2 ? 0.38 : 0.56;
    let yds = 0, stop = false;
    if (rnd() < passRate) {
      const diff = (o.pass - d.pdef) * 0.6 + gauss() * 3;
      if (rnd() < 0.065 - diff * 0.0012) { yds = -rint(4, 9); }
      else if (rnd() < 0.022 - diff * 0.0006) { t += 6; return res('INT', 0, { spot: clamp(los + rint(6, 22), 1, 99) }); }
      else if (rnd() < 0.635 + diff * 0.0065) { yds = Math.max(-2, Math.round(gauss() * 6 + 9.5 + diff * 0.1)); if (rnd() < 0.07) yds += rint(12, 45); }
      else { stop = true; }
    } else {
      const diff = (o.run - d.rdef) * 0.6 + gauss() * 3;
      yds = Math.round(gauss() * 3.4 + 3.9 + diff * 0.07);
      if (rnd() < 0.06) yds += rint(7, 40);
      if (rnd() < 0.008) { t += 30; return res('FUM', 0, { spot: clamp(los + yds, 1, 99) }); }
    }
    t += stop ? 6 : rint(27, 40);
    los += yds;
    if (los >= 100) { los = 100; return res('TD', rnd() < clamp(0.9 + (o.kick - 70) * 0.002, 0.85, 0.99) ? 7 : 6); }
    if (los <= 0) return res('SAFETY', 0);
    if (yds >= togo) { down = 1; togo = Math.min(10, 100 - los); }
    else { down++; togo -= yds; if (down > 4) { return res('DOWNS', 0); } }
  }
}
// Simulate a full game. returns {hs, as, ot}
function simGame(home, away, playoff, noStats) {
  const R = [teamRatings(home), teamRatings(away)];
  const edge = 1.2 + (typeof homeEdge === 'function' ? homeEdge(home) : 0);
  R[0].pass += edge; R[0].run += edge; // home field: crowd, turf, locker rooms
  const sc = [0, 0];
  let poss = rnd() < 0.5 ? 0 : 1, firstRecv = poss, los = 35;
  for (let half = 0; half < 2; half++) {
    let t = 1800;
    if (half === 1) { poss = 1 - firstRecv; los = 35; }
    while (t > 0) {
      const r = simDrive(R[poss], R[1 - poss], los, t, { desperate: half === 1 && sc[poss] < sc[1 - poss] });
      t -= r.time + 10;
      sc[poss] += r.pts;
      if (r.type === 'SAFETY') { sc[1 - poss] += 2; los = 35; poss = 1 - poss; continue; }
      if (r.type === 'TD' || r.type === 'FG') { los = 35; }
      else if (r.type === 'END') break;
      else los = 100 - r.spot;
      poss = 1 - poss;
    }
  }
  let ot = false;
  if (sc[0] === sc[1]) {
    ot = true;
    let periods = 0;
    do {
      let t = 600; poss = rnd() < 0.5 ? 0 : 1; los = 35;
      while (t > 0 && sc[0] === sc[1]) {
        const r = simDrive(R[poss], R[1 - poss], los, t, {});
        t -= r.time + 10; sc[poss] += r.pts > 0 ? (r.pts === 7 || r.pts === 6 ? 6 : 3) : 0;
        if (r.type === 'SAFETY') sc[1 - poss] += 2;
        los = r.type === 'TD' || r.type === 'FG' || r.type === 'SAFETY' ? 35 : 100 - r.spot;
        poss = 1 - poss;
      }
      periods++;
    } while (playoff && sc[0] === sc[1] && periods < 6);
    if (playoff && sc[0] === sc[1]) sc[rnd() < 0.5 ? 0 : 1] += 3;
  }
  if (!noStats && !playoff && window.LEAGUE && LEAGUE.teams.includes(home)) simGameStats(home, away, R, sc[0], sc[1]);
  return { hs: sc[0], as: sc[1], ot };
}

// ---------- schedule: 18 weeks, 17 games, 1 bye ----------
function makeSchedule(nTeams) {
  const ids = shuffle([...Array(nTeams).keys()]);
  const rounds = [];
  const arr = ids.slice();
  for (let r = 0; r < 18; r++) {
    const games = [];
    for (let i = 0; i < nTeams / 2; i++) {
      const a = arr[i], b = arr[nTeams - 1 - i];
      games.push((r + i) % 2 ? { h: a, a: b } : { h: b, a: a });
    }
    rounds.push(games);
    arr.splice(1, 0, arr.pop()); // rotate keeping first fixed
  }
  // byes: every team plays 18 rounds; remove one game per team (weeks 5-14, max 3 per week)
  // so each team ends with 17 games and exactly one bye. Randomised greedy with retries.
  let plan = null;
  for (let attempt = 0; attempt < 2000 && !plan; attempt++) {
    const bye = new Set(), rem = [];
    for (let w = 4; w < 14 && bye.size < nTeams; w++) {
      const cand = shuffle(rounds[w].map((g, i) => i).filter(i => !bye.has(rounds[w][i].h) && !bye.has(rounds[w][i].a)));
      const want = w === 13 ? 4 : rint(1, 3);
      for (const i of cand.slice(0, want)) { bye.add(rounds[w][i].h); bye.add(rounds[w][i].a); rem.push([w, i]); }
    }
    if (bye.size === nTeams) plan = rem;
  }
  if (plan) {
    plan.sort((a, b) => b[1] - a[1]);
    for (const [w, i] of plan) rounds[w].splice(i, 1);
  }
  // balance home and away: each game goes to whichever team has hosted less so far
  const homeN = new Array(nTeams).fill(0), awayN = new Array(nTeams).fill(0);
  return rounds.map(gs => gs.map(g => {
    let h = g.h, a = g.a;
    const dh = homeN[h] - awayN[h], da = homeN[a] - awayN[a];
    if (da < dh || (da === dh && rnd() < 0.5)) [h, a] = [a, h];
    homeN[h]++; awayN[a]++;
    return { h, a, hs: null, as: null, played: false };
  }));
}

// ---------- draft ----------
function rookieSalary(pick) { return round2(Math.max(MIN_SALARY, 10.4 * Math.exp(-pick / 27) + 0.85)); }
const COLLEGES = ['Lakeshore St.', 'Pine Valley', 'Red River', 'Coastal Tech', 'Northern Plains', 'Granite U.', 'Bayou St.', 'Summit College', 'Desert A&M', 'Harbor City', 'Prairie St.', 'Mesa Tech', 'Cedar Ridge', 'Ironwood', 'Twin Rivers', 'Gulf Coast', 'Highland St.', 'Capital U.', 'Timberline', 'Southern Pines', 'Great Lakes', 'Blue Mountain', 'Canyon St.', 'Riverbend', 'Atlantic U.', 'Golden Valley', 'Frontier Tech', 'Old Dominion St.', 'Magnolia', 'Western Plains'];
const BODY = { QB: [75, 222], RB: [70, 212], WR: [73, 198], TE: [77, 252], OL: [77, 314], DL: [76, 292], LB: [74, 240], CB: [71, 192], S: [72, 206], K: [72, 196], P: [74, 212] };
const DRAFT_ROUNDS = 7, SCOUT_BUDGET = 150, SCOUT_COST = [5, 10, 20];
function draftValue(p) { return p.ovr + (p.pot - p.ovr) * 0.55 + (p.pos === 'QB' ? 3 : p.pos === 'K' || p.pos === 'P' ? -12 : 0); }
function makeDraftClass(n) {
  const cls = [];
  const posPool = ['QB', 'RB', 'WR', 'WR', 'TE', 'OL', 'OL', 'DL', 'DL', 'LB', 'CB', 'CB', 'S', 'WR', 'OL', 'DL', 'LB', 'S'];
  for (let i = 0; i < n; i++) {
    const pos = i % 60 === 59 ? (rnd() < 0.5 ? 'K' : 'P') : pick(posPool);
    const target = clamp(74 - i * 0.12 + gauss() * 5, 42, 82);
    const p = makePlayer(pos, target, rint(21, 23));
    p.exp = 0; p.pot = clamp(p.ovr + rint(3, 22) + (rnd() < 0.06 ? 8 : 0), p.ovr, 99); p.rookie = true;
    const b = BODY[pos];
    p.sc = {
      lv: 0, n: gauss(), np: gauss(), star: false, college: pick(COLLEGES),
      ht: b[0] + rint(-2, 2), wt: b[1] + rint(-14, 14),
      forty: round2(clamp(4.24 + (99 - p.a.spd) * 0.019 + gauss() * 0.03, 4.22, 5.5)),
    };
    cls.push(p);
  }
  // media consensus board: true value seen through noise
  cls.forEach(p => p.sc.cv = draftValue(p) + gauss() * 4);
  cls.sort((a, b) => b.sc.cv - a.sc.cv);
  cls.forEach((p, i) => { p.sc.rank = i + 1; p.sc.proj = Math.min(DRAFT_ROUNDS, Math.ceil((i + 1) / 32)); });
  return cls;
}
// what your scouts currently believe about a prospect
function scoutView(p) {
  const lv = p.sc.lv, fuzz = [11, 7, 3, 0][lv];
  const mid = Math.round(p.ovr + p.sc.n * fuzz * 0.6);
  const potEst = p.pot + Math.round(p.sc.np * [9, 6, 3, 0][lv]);
  const grade = v => v >= 90 ? 'A+' : v >= 85 ? 'A' : v >= 80 ? 'B+' : v >= 75 ? 'B' : v >= 70 ? 'C+' : v >= 65 ? 'C' : 'D';
  return { lv, lo: clamp(mid - fuzz, 35, 99), hi: clamp(mid + fuzz, 35, 99), mid, pot: lv === 0 ? '?' : grade(potEst), potEst, keys: lv >= 2 };
}
function ensureDraftClass() {
  const L = LEAGUE;
  if (!L.draftClass) L.draftClass = makeDraftClass(32 * DRAFT_ROUNDS);
  if (L.scoutPts == null) L.scoutPts = SCOUT_BUDGET;
}
function scoutProspect(id) {
  const L = LEAGUE, p = L.draftClass.find(x => x.id === id);
  if (!p || p.sc.lv >= 3) return 'Fully scouted';
  const cost = SCOUT_COST[p.sc.lv];
  if (L.scoutPts < cost) return 'Not enough scouting points';
  L.scoutPts -= cost; p.sc.lv++;
  saveLeague();
  return null;
}
function scoutReport(p) {
  const v = scoutView(p), keys = KEY_ATTRS[p.pos];
  if (v.lv === 0) return 'No report yet. Send a scout to see film on this prospect.';
  const sorted = keys.slice().sort((a, b) => p.a[b] - p.a[a]);
  const best = ATTR_NAMES[sorted[0]] || sorted[0], worst = ATTR_NAMES[sorted[sorted.length - 1]] || sorted[sorted.length - 1];
  const lines = [`${p.sc.college} ${p.pos}. Ran a ${p.sc.forty.toFixed(2)} forty.`];
  lines.push(`Strength: ${best.toLowerCase()}.`);
  if (v.lv >= 2) lines.push(`Needs work: ${worst.toLowerCase()}.`);
  if (v.lv >= 2) lines.push(v.potEst >= 85 ? 'Day-one starter upside — could become a star.' : v.potEst >= 75 ? 'Projects as a quality starter in time.' : v.potEst >= 65 ? 'Rotational player / depth.' : 'Long shot to make an impact.');
  if (v.lv >= 3) lines.push(p.pot - p.ovr >= 14 ? 'Raw, but a high ceiling.' : p.pot - p.ovr <= 6 ? 'Polished and pro-ready, limited ceiling.' : 'Steady development expected.');
  return lines.join(' ');
}

// ---------- the draft (interactive, 7 rounds) ----------
function startDraft(orderTeams) {
  const L = LEAGUE;
  ensureDraftClass();
  ensurePicks();
  const order = [], via = [];
  for (let r = 0; r < DRAFT_ROUNDS; r++) for (const t of orderTeams) {
    const pk = L.picks.find(x => x.yr === L.season && x.rd === r + 1 && x.orig === t.id);
    const own = pk ? pk.own : t.id;
    order.push(own); via.push(own !== t.id ? t.id : null);
  }
  L.picks = L.picks.filter(x => x.yr !== L.season); // this year's picks become draft slots
  L.draft = { order, via, pick: 0, log: [] };
  L.phase = 'draft';
}
// ---------- draft picks as trade assets ----------
// Every team owns its 7 picks in each of the next two drafts. Trading a pick moves
// ownership; at draft time the slot goes to whoever holds it.
// the draft is held right after the season rolls over, so the next draft is always season + 1
// (during the draft itself this year's picks have already become draft slots)
function nextDraftYear() { return LEAGUE.season + 1; }
function ensurePicks() {
  const L = LEAGUE; L.picks = L.picks || [];
  const y0 = nextDraftYear();
  L.picks = L.picks.filter(x => x.yr >= L.season); // startDraft consumes the current year's picks
  for (const yr of [y0, y0 + 1]) for (const t of L.teams) for (let rd = 1; rd <= DRAFT_ROUNDS; rd++)
    if (!L.picks.some(x => x.yr === yr && x.rd === rd && x.orig === t.id)) L.picks.push({ yr, rd, orig: t.id, own: t.id, id: `${yr}-${rd}-${t.id}` });
}
function picksOf(t) { ensurePicks(); return LEAGUE.picks.filter(x => x.own === t.id).sort((a, b) => a.yr - b.yr || a.rd - b.rd); }
function pickLabel(pk) { const L = LEAGUE; return `${pk.yr} R${pk.rd}${pk.orig !== pk.own ? ' (' + L.teams[pk.orig].abbr + ')' : ''}`; }
// where the original team is projected to pick (0 = last pick, 1 = first pick)
function pickProj(pk) {
  const L = LEAGUE, t = L.teams[pk.orig], g = t.w + t.l + t.t;
  const strength = g >= 3 ? (t.w + t.t / 2) / g : (teamRatings(t).ovr - 60) / 35;
  return clamp(1 - strength, 0, 1);
}
function pickValue(pk) {
  const pr = pickProj(pk), far = pk.yr > nextDraftYear();
  const base = [0, 95 + 105 * pr, 42 + 28 * pr, 28, 19, 13, 8, 5][pk.rd];
  return base * (far ? 0.85 : 1);
}
// trade value: stars are worth far more than several average players
function tradeVal(p) {
  let v = Math.pow(Math.max(4, playerValue(p) - 50), 1.55);
  if (p.contract && p.contract.sal > marketValue(p, LEAGUE.cap) * 1.35) v *= 0.85;
  return v;
}
function pkgVal(players, picks) { return players.reduce((s, p) => s + tradeVal(p), 0) + picks.reduce((s, k) => s + pickValue(k), 0); }
function pkgSal(players) { return players.reduce((s, p) => s + p.contract.sal, 0); }
// can team a send (ap, ak) to b for (bp, bk)? returns an error message or null
function pkgProblem(a, ap, ak, b, bp, bk) {
  const L = LEAGUE;
  if (!tradeWindowOpen()) return tradeWindowTxt();
  if (!ap.length && !ak.length || !bp.length && !bk.length) return 'Both sides have to send something.';
  for (const p of ap.concat(bp)) { const ie = tradeIneligible(p); if (ie) return `${p.fn} ${p.ln}: ${ie}.`; }
  if (ap.some(p => p.tradeStatus === 'untouchable') && a.id === L.user) return 'You marked one of those players untouchable.';
  if (b.id !== L.user && bp.some(p => aiUntouchables(b).has(p.id))) return `${b.abbr} won't move one of those players.`;
  if (a.roster.length - ap.length + bp.length > ROSTER_MAX) return `${a.abbr} would have more than ${ROSTER_MAX} players.`;
  if (b.roster.length - bp.length + ap.length > ROSTER_MAX) return `${b.abbr} would have more than ${ROSTER_MAX} players.`;
  if (capSpace(a) + pkgSal(ap) - pkgSal(bp) < 0) return `${a.abbr} can't fit the incoming salary under the cap.`;
  if (capSpace(b) + pkgSal(bp) - pkgSal(ap) < 0) return `${b.abbr} can't fit the incoming salary under the cap.`;
  for (const [t, out, inn] of [[a, ap, bp], [b, bp, ap]]) for (const pos of POS_LIST) {
    const n = depth(t, pos).length - out.filter(p => p.pos === pos).length + inn.filter(p => p.pos === pos).length;
    if (n < Math.min(ROSTER_MIN[pos], depth(t, pos).length)) return `${t.abbr} would be short at ${pos}.`;
  }
  return null;
}
// how the CPU team b feels: value it gets minus value it gives (positive = good for them)
function aiPkgRead(b, getP, getK, giveP, giveK) {
  let get = pkgVal(getP, getK), give = pkgVal(giveP, giveK);
  for (const p of getP) { const st = depth(b, p.pos)[STARTERS[p.pos] - 1]; if (!st || p.ovr > st.ovr) get += tradeVal(p) * 0.08; } // fills a need
  const g = b.w + b.l, rebuilding = g >= 6 && b.w / g < 0.35;
  if (rebuilding) { get += getK.reduce((s, k) => s + pickValue(k) * 0.15, 0); give -= giveP.filter(p => p.age >= 29).reduce((s, p) => s + tradeVal(p) * 0.15, 0); }
  for (const p of giveP) if ((b.block || []).includes(p.id)) give -= tradeVal(p) * 0.1; // shopping him anyway
  return { get: Math.round(get), give: Math.round(give), margin: get - give * 1.04 };
}
function doPackage(a, ap, ak, b, bp, bk, silent) {
  const L = LEAGUE;
  a.roster = a.roster.filter(x => !ap.includes(x)).concat(bp); b.roster = b.roster.filter(x => !bp.includes(x)).concat(ap);
  for (const x of ap.concat(bp)) { ensureMor(x); delete x.tradeReq; delete x.promise; delete x.tradeStatus; x.ext = null; x.onPS = false; x.mor = clamp(x.mor + 8, 55, 82); }
  for (const k of ak) k.own = b.id; for (const k of bk) k.own = a.id;
  for (const t of [a, b]) if (t.block) t.block = t.block.filter(id => !ap.concat(bp).some(p => p.id === id));
  const desc = (ps, ks) => ps.map(p => `${p.pos} ${p.fn} ${p.ln} (${p.ovr})`).concat(ks.map(pickLabel)).join(' + ');
  L.tradeLog = L.tradeLog || [];
  L.tradeLog.unshift({ season: L.season, when: L.phase === 'regular' ? `WK ${L.week}` : L.phase.toUpperCase(), a: a.id, b: b.id, pa: { n: desc(ap, ak) }, pb: { n: desc(bp, bk) }, user: a.id === L.user || b.id === L.user });
  L.tradeLog = L.tradeLog.slice(0, 80);
  if (!silent) L.news.unshift(`TRADE: ${a.abbr} send ${desc(ap, ak)} to ${b.abbr} for ${desc(bp, bk)}.`);
}
// a bundle of team t's picks worth about `value` (null if they can't get close)
function picksWorth(t, value) {
  const ks = picksOf(t).map(k => ({ k, v: pickValue(k) })).sort((a, b) => b.v - a.v), out = [];
  let sum = 0;
  for (const x of ks) { if (sum >= value * 0.92) break; if (sum + x.v <= value * 1.12) { out.push(x.k); sum += x.v; } }
  return sum >= value * 0.85 && out.length <= 3 ? out : null;
}
function userProposePackage(tid, myP, myK, theirP, theirK) {
  const L = LEAGUE, me = userTeam(), t = L.teams[tid];
  const err = pkgProblem(me, myP, myK, t, theirP, theirK); if (err) return { err };
  const r = aiPkgRead(t, myP, myK, theirP, theirK);
  if (r.margin < 0) return { no: true, r };
  doPackage(me, myP, myK, t, theirP, theirK);
  return { ok: true };
}
function draftOnClock() { const D = LEAGUE.draft; return D && D.pick < D.order.length ? D.order[D.pick] : null; }
function draftSelect(tid, p) {
  const L = LEAGUE, D = L.draft, t = L.teams[tid];
  const pickNo = D.pick + 1, round = Math.ceil(pickNo / 32);
  L.draftClass = L.draftClass.filter(x => x !== p);
  p.contract = makeContract(rookieSalary(pickNo), 4, round === 1 ? 1 : round === 2 ? 0.5 : 0.1);
  p.draft = { season: L.season, pick: pickNo, round };
  p.ext = null; p.refusals = 0; p.noNeg = false;
  t.roster.push(p);
  const via = D.via && D.via[D.pick] != null ? ` [via ${L.teams[D.via[D.pick]].abbr}]` : '';
  D.log.unshift({ pick: pickNo, round, tid, pid: p.id, txt: `R${round} #${pickNo} ${t.abbr}: ${p.pos} ${p.fn} ${p.ln} (${p.sc.college})${via}` });
  D.pick++;
}
function aiDraftChoice(t, byUserBoard) {
  const cls = LEAGUE.draftClass;
  const needs = POS_LIST.filter(pos => depth(t, pos).length < ROSTER_MIN[pos]);
  let best = null, bv = -1e9;
  for (const p of cls.slice(0, 40)) {
    let v = byUserBoard ? (() => { const s = scoutView(p); return s.mid + (s.potEst - s.mid) * 0.5 + (p.sc.star ? 4 : 0); })() : draftValue(p) + gauss() * 3;
    if (needs.includes(p.pos)) v += 4;
    if ((p.pos === 'K' || p.pos === 'P') && depth(t, p.pos).length >= 1) v -= 20;
    if (v > bv) { bv = v; best = p; }
  }
  return best || cls[0];
}
// run AI picks until the user is on the clock (or the draft ends). auto = also make the user's picks.
function simDraft(auto) {
  const L = LEAGUE, D = L.draft;
  while (D.pick < D.order.length) {
    const tid = D.order[D.pick];
    if (tid === L.user && !auto) break;
    if (!L.draftClass.length) break;
    draftSelect(tid, aiDraftChoice(L.teams[tid], tid === L.user));
  }
  if (D.pick >= D.order.length || !L.draftClass.length) finishDraft();
  saveLeague();
}
function userDraftPick(pid) {
  const L = LEAGUE, p = L.draftClass.find(x => x.id === pid);
  if (!p || draftOnClock() !== L.user) return false;
  draftSelect(L.user, p);
  simDraft(false);
  return true;
}
function finishDraft() {
  const L = LEAGUE, D = L.draft;
  const mine = D.log.filter(x => x.tid === L.user).reverse().map(x => x.txt.replace(/^R(\d) #(\d+) \w+: /, 'R$1 #$2 '));
  L.news.unshift(`${L.season} Draft complete — your class: ${mine.join('; ') || 'no picks'}`);
  // best undrafted rookies become free agents
  const udfa = L.draftClass.sort((a, b) => draftValue(b) - draftValue(a)).slice(0, 40);
  for (const p of udfa) { delete p.sc; p.contract = null; L.fa.push(p); }
  L.lastDraft = D.log.slice(0, 32 * DRAFT_ROUNDS);
  L.draft = null;
  L.draftClass = makeDraftClass(32 * DRAFT_ROUNDS);   // next year's class is now scoutable
  L.scoutPts = SCOUT_BUDGET;
  L.phase = 'fa'; L.faDay = 0;
}

// ---------- League ----------
function standingsSort(teams) {
  return teams.slice().sort((a, b) => {
    const pa = (a.w + a.t / 2) / Math.max(1, a.w + a.l + a.t), pb = (b.w + b.t / 2) / Math.max(1, b.w + b.l + b.t);
    if (pb !== pa) return pb - pa;
    return (b.pf - b.pa) - (a.pf - a.pa);
  });
}
function record(t) { return t.w + '-' + t.l + (t.t ? '-' + t.t : ''); }

function newLeague(userId, offPB, defPB) {
  _pid = 1; _cid = 1;
  const L = {
    v: 1, season: START_SEASON, phase: 'regular', week: 1, cap: capFor(START_SEASON),
    teams: [], user: userId, schedule: null, fa: [], coachPool: [], playoffs: null, news: [], faDay: 0, champions: [],
  };
  window.LEAGUE = L;
  for (let i = 0; i < 32; i++) L.teams.push(makeTeam(i));
  const ut = L.teams[userId]; ut.offPB = offPB; ut.defPB = defPB;
  // free agent pool: mostly depth players plus a few aging vets
  for (let i = 0; i < 95; i++) {
    const pos = pick(['QB', 'RB', 'WR', 'WR', 'TE', 'OL', 'OL', 'DL', 'DL', 'LB', 'CB', 'CB', 'S', 'K', 'P']);
    const vet = rnd() < 0.18;
    const p = makePlayer(pos, vet ? 70 + rnd() * 10 : 48 + rnd() * 18, vet ? rint(30, 35) : rint(22, 29));
    L.fa.push(p);
  }
  for (let i = 0; i < 26; i++) L.coachPool.push(makeCoach(pick(['HC', 'OC', 'DC', 'ST', 'OC', 'DC'])));
  L.schedule = makeSchedule(32);
  L.draftClass = makeDraftClass(32 * DRAFT_ROUNDS); L.scoutPts = SCOUT_BUDGET;
  L.news.unshift(`Welcome to the ${START_SEASON} season! Salary cap set at ${money(L.cap)}.`);
  ensureBiz();
  return L;
}

function userTeam() { return LEAGUE.teams[LEAGUE.user]; }
function gameForTeam(week, tid) {
  const g = LEAGUE.schedule[week - 1];
  return g ? g.find(x => x.h === tid || x.a === tid) : null;
}
function applyResult(g, hs, as) {
  const L = LEAGUE, h = L.teams[g.h], a = L.teams[g.a];
  g.hs = hs; g.as = as; g.played = true;
  h.pf += hs; h.pa += as; a.pf += as; a.pa += hs;
  if (hs > as) { h.w++; a.l++; } else if (as > hs) { a.w++; h.l++; } else { h.t++; a.t++; }
}
function simRestOfWeek() {
  const L = LEAGUE;
  for (const g of L.schedule[L.week - 1]) {
    if (g.played) continue;
    const r = simGame(L.teams[g.h], L.teams[g.a]);
    applyResult(g, r.hs, r.as);
  }
}
function advanceWeek() {
  const L = LEAGUE;
  backupSlot();
  simRestOfWeek();
  const ug = gameForTeam(L.week, L.user);
  if (ug) {
    const u = userTeam(), opp = L.teams[ug.h === L.user ? ug.a : ug.h];
    const us = ug.h === L.user ? ug.hs : ug.as, os = ug.h === L.user ? ug.as : ug.hs;
    L.news.unshift(`Week ${L.week}: ${u.abbr} ${us >= os ? (us > os ? 'beat' : 'tied') : 'lost to'} ${opp.abbr} ${us}-${os}.`);
  } else L.news.unshift(`Week ${L.week}: bye week.`);
  for (const n of updateMorale(userTeam())) L.news.unshift(n);
  const playedIds = new Set();
  for (const g of L.schedule[L.week - 1]) { playedIds.add(g.h); playedIds.add(g.a); }
  weeklyInjuries(playedIds, !!L._gamers);
  weeklyBusiness(L.schedule[L.week - 1]);
  leagueDevelopment(playedIds, L._gamers ? new Set(L._gamers) : null);
  resolveFA(0.8);
  aiInSeasonMoves();
  aiTradeActivity();
  L.week++;
  if (L.week > 18) { seasonAwards(); startPlayoffs(); }
  saveLeague();
}
function aiInSeasonMoves() {
  // occasionally an AI team signs a free agent
  const L = LEAGUE;
  for (const t of L.teams) {
    if (t.id === L.user || t.roster.length >= ROSTER_MAX || rnd() > 0.08 || !L.fa.length) continue;
    const best = L.fa.filter(p => !p.userBid).sort((a, b) => b.ovr - a.ovr)[0];
    if (!best) continue;
    const ask = askFor(best, t, 'fa');
    if (ask.aav <= capSpace(t)) signPlayer(t, best, makeContract(ask.aav, Math.min(ask.yrs, 2), ask.gpct * 0.5), true);
  }
}
function signPlayer(t, p, contract, silent) {
  const L = LEAGUE;
  L.fa = L.fa.filter(x => x !== p);
  p.contract = contract; p.ext = null; p.refusals = 0; p.noNeg = false;
  t.roster.push(p);
  if (!silent || p.ovr >= 75) L.news.unshift(`${t.abbr} signed ${p.pos} ${p.fn} ${p.ln} (${p.ovr}) — ${contract.yrs} yrs, ${money(contract.sal)}/yr.`);
}
function releasePlayer(t, p) {
  const L = LEAGUE;
  const dead = round2(p.contract.gtd + (p.ext ? p.ext.gtd : 0));
  t.deadCap = round2((t.deadCap || 0) + dead);
  t.roster = t.roster.filter(x => x !== p); t.ps = psOf(t).filter(x => x !== p); t.ir = (t.ir || []).filter(x => x !== p);
  p.contract = null; p.ext = null; p.refusals = 0; p.noNeg = false; p.onPS = false; p.onIR = false;
  L.fa.push(p);
  L.news.unshift(`${t.abbr} released ${p.pos} ${p.fn} ${p.ln}. Dead money: ${money(dead)}.`);
  return dead;
}

// ---------- practice squad ----------
// 16 extra players who practise with the team but can't play in games.
// Eligible: 2 or fewer years of experience, or a fringe veteran (OVR under 68).
const PS_MAX = 16, PS_SAL = 0.25;
function psEligible(p) { return p.exp <= 2 || p.ovr < 68; }
function psWhyNot(t, p) {
  if (!psEligible(p)) return 'Only players with 2 or fewer years in the league, or veterans under 68 OVR, can go on the practice squad.';
  if (psOf(t).length >= PS_MAX) return `Practice squad is full (${PS_MAX}).`;
  if (p.tradeReq) return 'A player demanding a trade won\'t accept a demotion.';
  return null;
}
function sendToPS(t, p) {
  const err = psWhyNot(t, p); if (err) return err;
  t.roster = t.roster.filter(x => x !== p); psOf(t).push(p); p.onPS = true;
  ensureMor(p); if (p.exp > 2) p.mor = clamp(p.mor - 8, 0, 100);
  LEAGUE.news.unshift(`${t.abbr} moved ${p.pos} ${p.fn} ${p.ln} to the practice squad.`);
  return null;
}
function promoteFromPS(t, p) {
  if (t.roster.length >= ROSTER_MAX) return `Active roster is full (${ROSTER_MAX}). Send someone down or release a player first.`;
  t.ps = psOf(t).filter(x => x !== p); t.roster.push(p); p.onPS = false;
  ensureMor(p); p.mor = clamp(p.mor + 10, 0, 100);
  LEAGUE.news.unshift(`${t.abbr} promoted ${p.pos} ${p.fn} ${p.ln} to the active roster.`);
  return null;
}
function signToPS(t, p) {
  if (!psEligible(p)) return psWhyNot(t, p);
  ensureBids();
  if (p.bids && p.bids.length) return 'Other teams have real contract offers out to him. Make him an offer instead.';
  if (psOf(t).length >= PS_MAX) return `Practice squad is full (${PS_MAX}).`;
  if (PS_SAL > capSpace(t)) return 'Not enough cap space.';
  LEAGUE.fa = LEAGUE.fa.filter(x => x !== p);
  p.contract = makeContract(PS_SAL, 1, 0); p.ext = null; p.refusals = 0; p.noNeg = false; p.onPS = true;
  psOf(t).push(p);
  LEAGUE.news.unshift(`${t.abbr} signed ${p.pos} ${p.fn} ${p.ln} to the practice squad.`);
  return null;
}

// ---------- skill points ----------
// Players earn XP every week: starters the most, backups less, the practice squad
// least (they practise but don't play). Every SP_XP earns a skill point you spend
// on an attribute (+1). A player whose OVR has reached his potential is maxed out.
const SP_XP = 60;
function isMaxed(p) { return p.ovr >= p.pot || ATTRS.every(k => !OVR_W[p.pos][k] || p.a[k] >= 99); }
function spCanRaise(p, k) {
  if (p.a[k] >= 99) return false;
  if (!OVR_W[p.pos][k]) return true; // secondary traits don't move OVR
  const a = Object.assign({}, p.a); a[k]++;
  return calcOvr(p.pos, a) <= p.pot;
}
function spendSP(p, k) {
  if (!(p.sp > 0) || !spCanRaise(p, k)) return false;
  p.a[k]++; p.sp--; p.ovr = calcOvr(p.pos, p.a);
  return true;
}
// secondary traits that still help each position on the field (no kick power for linemen)
const USEFUL_2ND = { QB: ['awr', 'agi', 'str'], RB: ['cth', 'blk', 'awr'], WR: ['str', 'blk', 'awr'], TE: ['str', 'agi', 'awr'], OL: ['agi', 'spd'], DL: ['spd', 'agi', 'awr'], LB: ['str', 'prs', 'awr', 'agi'], CB: ['tck', 'awr', 'cth'], S: ['agi', 'awr', 'cth'], K: ['str'], P: ['str'] };
// spends every point at random, favouring the attributes that matter most for his
// position; once those are capped by his potential, the rest go to random useful traits
function autoSpendSP(p) {
  const w = OVR_W[p.pos], got = {};
  while (p.sp > 0) {
    let ks = Object.keys(w).filter(k => spCanRaise(p, k)), wt = k => w[k];
    if (!ks.length) { ks = (USEFUL_2ND[p.pos] || []).filter(k => !w[k] && spCanRaise(p, k)); wt = () => 1; }
    if (!ks.length) break;
    let r = rnd() * ks.reduce((s, k) => s + wt(k), 0), k = ks[0];
    for (const x of ks) { r -= wt(x); if (r <= 0) { k = x; break; } }
    if (spendSP(p, k)) got[k] = (got[k] || 0) + 1; else break;
  }
  return got;
}
function autoDevelopTeam(t, onlyFlagged) {
  let pts = 0, players = 0;
  for (const p of t.roster.concat(psOf(t))) {
    if (!(p.sp > 0) || (onlyFlagged && !t.autoDev && !p.autoDev)) continue;
    const before = p.sp, got = autoSpendSP(p);
    const used = before - p.sp;
    if (used) { pts += used; players++; p.lastAuto = got; }
  }
  return { pts, players };
}
function weeklyDevelopment(t, played, gamers) {
  const starters = new Set();
  if (played) for (const pos of POS_LIST) for (const p of depth(t, pos).slice(0, STARTERS[pos])) starters.add(p);
  let earned = 0;
  const all = t.roster.concat(psOf(t));
  for (const p of all) {
    if (isMaxed(p)) { p.xp = 0; continue; }
    let x = p.onPS ? 14 : starters.has(p) ? 40 : played ? 16 : 14;
    if (gamers && gamers.has(p.id)) x += p.onPS ? 0 : 14; // got real snaps in the game you played
    if (p.inj) x *= 0.5; // rehab, not practice
    x *= p.age <= 24 ? 1.3 : p.age <= 27 ? 1 : p.age <= 30 ? 0.75 : 0.5;
    x *= trainingBoost(t);
    p.xp = (p.xp || 0) + Math.round(x);
    while (p.xp >= SP_XP) { p.xp -= SP_XP; p.sp = (p.sp || 0) + 1; earned++; }
    if (t.id !== LEAGUE.user) autoSpendSP(p);
  }
  return earned;
}
function leagueDevelopment(playedIds, gamers) {
  const L = LEAGUE;
  let mine = 0;
  for (const t of L.teams) { const n = weeklyDevelopment(t, playedIds.has(t.id), t.id === L.user ? gamers : null); if (t.id === L.user) mine = n; }
  const auto = autoDevelopTeam(userTeam(), true);
  if (mine) L.news.unshift(`Player development: your players earned ${mine} skill point${mine === 1 ? '' : 's'} this week.${auto.pts ? ` Auto-develop spent ${auto.pts} on ${auto.players} player${auto.players === 1 ? '' : 's'}.` : ' Spend them in the Development tab.'}`);
  L._gamers = null;
}

// ---------- playoffs ----------
const PO_ROUNDS = ['Wild Card', 'Divisional', 'Conference Championship', 'Championship Bowl'];
function confSeeds(conf) {
  const L = LEAGUE;
  const teams = L.teams.filter(t => t.conf === conf);
  const winners = [];
  for (let d = 0; d < 4; d++) winners.push(standingsSort(teams.filter(t => t.div === d))[0]);
  const ws = standingsSort(winners);
  const rest = standingsSort(teams.filter(t => !winners.includes(t))).slice(0, 3);
  return ws.concat(rest).map(t => t.id);
}
function startPlayoffs() {
  const L = LEAGUE;
  L.phase = 'playoffs';
  const seeds = [confSeeds(0), confSeeds(1)];
  L.playoffs = { round: 0, seeds, alive: [seeds[0].slice(), seeds[1].slice()], games: [] };
  buildPlayoffRound();
  const inIt = seeds[0].includes(L.user) || seeds[1].includes(L.user);
  L.news.unshift(inIt ? `PLAYOFFS! ${userTeam().abbr} clinched a playoff berth.` : `${userTeam().abbr} missed the playoffs. The postseason begins.`);
}
function buildPlayoffRound() {
  const P = LEAGUE.playoffs, games = [];
  if (P.round < 3) {
    for (let c = 0; c < 2; c++) {
      const alive = P.alive[c].slice().sort((a, b) => P.seeds[c].indexOf(a) - P.seeds[c].indexOf(b));
      if (P.round === 0) { games.push(mk(alive[1], alive[6])); games.push(mk(alive[2], alive[5])); games.push(mk(alive[3], alive[4])); }
      else { while (alive.length > 1) games.push(mk(alive.shift(), alive.pop())); }
    }
  } else {
    games.push(mk(P.alive[0][0], P.alive[1][0]));
  }
  function mk(h, a) { return { h, a, hs: null, as: null, played: false, conf: LEAGUE.teams[h].conf }; }
  P.games = games;
}
function userPlayoffGame() { const P = LEAGUE.playoffs; return P ? P.games.find(g => !g.played && (g.h === LEAGUE.user || g.a === LEAGUE.user)) : null; }
function advancePlayoffRound() {
  const L = LEAGUE, P = L.playoffs;
  for (const g of P.games) if (!g.played) { const r = simGame(L.teams[g.h], L.teams[g.a], true); g.hs = r.hs; g.as = r.as; g.played = true; }
  const playedIds = new Set();
  for (const g of P.games) { playedIds.add(g.h); playedIds.add(g.a); }
  weeklyInjuries(playedIds, !!L._gamers);
  weeklyBusiness(P.games);
  leagueDevelopment(playedIds, L._gamers ? new Set(L._gamers) : null);
  resolveFA(0.8);
  const lines = [];
  L.poWins = L.poWins || {};
  for (const g of P.games) {
    const win = g.hs > g.as ? g.h : g.a, lose = win === g.h ? g.a : g.h;
    L.poWins[win] = (L.poWins[win] || 0) + 1;
    for (let c = 0; c < 2; c++) P.alive[c] = P.alive[c].filter(id => id !== lose);
    lines.push(`${L.teams[g.h].abbr} ${g.hs}-${g.as} ${L.teams[g.a].abbr}`);
  }
  L.news.unshift(`${PO_ROUNDS[P.round]}: ${lines.join(', ')}`);
  P.round++;
  if (P.round > 3) {
    const fg = P.games[0];
    const champ = fg.hs > fg.as ? fg.h : fg.a;
    L.champions.unshift({ season: L.season, team: champ });
    recordChampion(champ, champ === fg.h ? fg.a : fg.h);
    L.news.unshift(`🏆 ${L.teams[champ].city} ${L.teams[champ].name} win the ${L.season} Championship Bowl!`);
    ownerReview();
    L.phase = 'resign';
    L.news.unshift('Offseason: Re-sign phase. Extend your expiring players before they hit free agency.');
  } else buildPlayoffRound();
  saveLeague();
}

// ---------- offseason ----------
// every player has his own age when the decline kicks in: 33 for many, later for some, and
// a few "ageless" players who only fade slowly even after it starts
function declineAge(p) {
  if (p.dAge == null) {
    const r = rnd();
    p.dAge = r < 0.42 ? 33 : r < 0.66 ? 34 : r < 0.82 ? 35 : r < 0.93 ? 36 : 37;
    p.ageless = rnd() < 0.12;
  }
  return p.dAge;
}
function progressPlayer(p, mods) {
  let d;
  const da = declineAge(p);
  if (p.age <= 23) d = rint(1, 7); else if (p.age <= 26) d = rint(-1, 4); else if (p.age <= 29) d = rint(-1, 2);
  else if (p.age < da) d = rint(-2, 1); // the prime: small ups and downs, no real decline yet
  else if (p.ageless) d = rint(-3, 0);
  else d = rint(-6, -1) - Math.min(3, p.age - da); // the decline gets steeper each year past it
  if (p.ovr < p.pot && p.age <= 26) d += 1;
  if (mods) {
    if (p.age <= 25) d += mods.youth || 0;
    if (p.age >= 30) d += Math.min(-d, mods.vet || 0) > 0 ? Math.min(-d, mods.vet) : 0;
    if (p.pos === 'QB') d += mods.qbprog || 0;
  }
  if (p.onPS && d > 0) d = Math.ceil(d * 0.6); // practice-only players grow slower
  const w = OVR_W[p.pos], before = Object.assign({}, p.a), oldOvr = p.ovr;
  for (const k of ATTRS) {
    const isPhys = k === 'spd' || k === 'agi';
    let dd = w[k] ? d + rint(-1, 1) : rint(-1, 1);
    if (isPhys && p.age >= da) dd = Math.min(dd, rint(-3, 0));
    else if (isPhys && p.age >= 31) dd = Math.min(dd, rint(-1, 0));
    p.a[k] = clamp(p.a[k] + dd, 20, 99);
  }
  p.ovr = calcOvr(p.pos, p.a);
  capToPotential(p, before, oldOvr);
}
// growth never takes a player's OVR past his potential: take back this year's gains on the
// attributes that count toward his OVR until he sits at (or under) his ceiling
function capToPotential(p, before, oldOvr) {
  const lim = Math.max(p.pot, oldOvr == null ? 0 : oldOvr);
  const w = OVR_W[p.pos];
  let guard = 400;
  while (p.ovr > lim && guard-- > 0) {
    const ks = Object.keys(w).filter(k => w[k] && p.a[k] > (before ? before[k] : 20));
    if (!ks.length) break;
    const gain = k => (p.a[k] - (before ? before[k] : 20)) * w[k];
    ks.sort((a, b) => gain(b) - gain(a)); // trim the biggest weighted gain first, so the cut is spread out
    p.a[ks[0]]--;
    p.ovr = calcOvr(p.pos, p.a);
  }
}
function aiResign(t) {
  const L = LEAGUE;
  for (const p of t.roster) {
    if (p.contract.yrs !== 1 || p.ext) continue;
    if (p.ovr >= 68 && p.age <= 31 && rnd() < 0.75) {
      const ask = askFor(p, t, 'ext');
      if (nextYearCommit(t, ask.aav) <= capFor(L.season + 1) * 0.97) p.ext = makeContract(ask.aav, ask.yrs, ask.gpct);
    }
  }
}
function rolloverSeason() {
  const L = LEAGUE;
  backupSlot();
  ensureBiz();
  clearInjuriesForOffseason();
  endOfSeasonBooks();
  for (const t of L.teams) if (t.id !== L.user) aiResign(t);
  const order = standingsSort(L.teams).reverse(); // worst first
  if (L.playoffs) { // champion picks last
    const champ = L.champions[0] && L.champions[0].team;
    const i = order.findIndex(t => t.id === champ); if (i >= 0) order.push(order.splice(i, 1)[0]);
  }
  L.season++;
  L.cap = capFor(L.season);
  const expired = [], retired = [];
  for (const t of L.teams) {
    const mods = getMods(t);
    t.deadCap = 0; t.coachDead = 0;
    const keep = [], keepPS = [];
    for (const p of t.roster.concat(psOf(t))) {
      p.age++; p.exp++;
      p.stats = {};
      progressPlayer(p, mods);
      const k = p.onPS ? keepPS : keep;
      if ((p.age >= 39) || (p.age >= 36 && rnd() < 0.4) || (p.age >= 34 && p.ovr < 72 && rnd() < 0.45) || (p.age >= 31 && p.ovr < 55 && rnd() < 0.6)) { p._lastTid = t.id; retired.push(p); continue; }
      if (p.ext) { p.contract = p.ext; p.ext = null; p.extStart = L.season; k.push(p); continue; }
      p.contract.gtd = round2(Math.max(0, p.contract.gtd - p.contract.sal));
      p.contract.yrs--;
      if (p.contract.yrs <= 0) { p.contract = null; p.refusals = 0; p.noNeg = false; p.onPS = false; expired.push(p); continue; }
      k.push(p);
    }
    t.roster = keep; t.ps = keepPS;
    for (const r in t.coaches) { const c = t.coaches[r]; if (c) { c.age++; c.yrs--; if (c.yrs <= 0) { if (t.id !== L.user && rnd() < 0.6) c.yrs = rint(2, 4); else if (t.id === L.user) c.yrs = 0; } } }
    t.w = 0; t.l = 0; t.t = 0; t.pf = 0; t.pa = 0;
  }
  for (const p of L.fa) { p.age++; progressPlayer(p); }
  L.fa = L.fa.filter(p => p.age < 35 && p.ovr >= 45).concat(expired);
  L.news.unshift(`New league year ${L.season}: the cap stays at ${money(L.cap)}. ${expired.length} players hit free agency, ${retired.length} retired.`);
  processRetirements(retired);
  // coach pool refresh
  L.coachPool = L.coachPool.slice(0, 10);
  for (let i = 0; i < 16; i++) L.coachPool.push(makeCoach(pick(['HC', 'OC', 'DC', 'ST'])));
  L.playoffs = null;
  // the draft: 7 rounds, worst record picks first, champion last
  startDraft(order);
  const up = L.draft.order.indexOf(L.user) + 1;
  L.news.unshift(`The ${L.season} Draft is underway — 7 rounds, ${L.draft.order.length} picks. Your first pick: #${up}.`);
  saveLeague();
}
// ---------- free agency bidding ----------
// Free agents don't sign on the spot. Every team that wants a player puts an offer
// on the table; when the day (offseason) or week (in season) ends, each player
// weighs his offers and picks one, or waits for a better market. More money,
// more guaranteed money and a contract length he likes all raise a team's odds.
function bidKey() { const L = LEAGUE; return L.phase === 'fa' ? 'fa' + L.season + '-' + L.faDay : L.phase + L.season + '-' + (L.phase === 'regular' ? L.week : L.playoffs ? L.playoffs.round : 0); }
function teamWantsFA(t, p) {
  const d = depth(t, p.pos);
  const need = d.length < ROSTER_MIN[p.pos];
  const upgrade = d.length < STARTERS[p.pos] || (d[STARTERS[p.pos] - 1] && p.ovr > d[STARTERS[p.pos] - 1].ovr + 2);
  return need || upgrade;
}
function ensureBids() {
  const L = LEAGUE, key = bidKey();
  if (L.bidKey === key) return;
  L.bidKey = key;
  if (L.phase === 'resign') { for (const p of L.fa) p.bids = []; return; }
  const offseason = L.phase === 'fa' || L.phase === 'draft';
  const pool = L.fa.slice().sort((a, b) => b.ovr - a.ovr);
  for (const p of pool) p.bids = [];
  for (const t of shuffle(L.teams.slice())) {
    if (t.id === L.user || t.roster.length >= ROSTER_MAX) continue;
    let room = capSpace(t) - 2, made = 0;
    const maxBids = offseason ? 3 : 1;
    for (const p of pool) {
      if (made >= maxBids) break;
      if (p.bids.length >= (p.ovr >= 80 ? 4 : 3)) continue; // the market spreads out instead of 30 teams chasing one star
      if (!teamWantsFA(t, p) || rnd() > (offseason ? 0.5 : 0.12)) continue;
      const ask = askFor(p, t, 'fa');
      const aav = round2(Math.max(MIN_SALARY, ask.aav * (0.88 + rnd() * 0.24)));
      if (aav > room) continue;
      const yrs = clamp(ask.yrs + rint(-1, 1), 1, 5), gpct = round2(clamp(ask.gpct * (0.75 + rnd() * 0.4), 0, 0.9));
      p.bids.push({ tid: t.id, aav, yrs, gpct });
      room -= aav; made++;
    }
  }
}
// how much a player likes an offer from team t (1.0 = exactly his asking price)
function offerScore(p, t, offer) { return evalOffer(p, offer, askFor(p, t, 'fa')); }
function faChances(p, userOffer) {
  const L = LEAGUE;
  ensureMor(p);
  const K = p.pers === 'Money Motivated' ? 16 : p.pers === 'Team First' ? 9 : 12;
  const opts = [];
  const add = (tid, offer) => {
    const t = tid === 'wait' ? null : L.teams[tid];
    const sc = t ? offerScore(p, t, offer) : 1;
    let w = sc < 0.85 ? 0 : Math.exp((sc - 1) * K);
    if (t && p.pers === 'Competitor') { const g = t.w + t.l + t.t; w *= 0.7 + (t.w + t.t / 2 + 3) / (g + 6) * 0.6; } // smoothed so one game doesn't swing it
    if (tid === 'wait') w *= L.phase === 'fa' && L.faDay >= 2 ? 0.25 : 0.5; // later in free agency he's less patient
    opts.push({ tid, offer, sc, w });
  };
  for (const b of p.bids || []) add(b.tid, b);
  if (userOffer) add(L.user, userOffer);
  add('wait', null);
  const tot = opts.reduce((s, o) => s + o.w, 0) || 1;
  for (const o of opts) o.pct = o.w / tot;
  return opts;
}
function placeUserBid(p, offer) {
  const t = userTeam();
  const sc = offerScore(p, t, offer);
  if (sc < 0.85) return { err: 'insult' };
  p.userBid = { aav: round2(offer.aav), yrs: offer.yrs, gpct: offer.gpct };
  return { ok: true };
}
function pendingUserBids() { return LEAGUE.fa.filter(p => p.userBid); }
function resolveFA(decideRate) {
  const L = LEAGUE, user = userTeam(), res = [];
  ensureBids();
  for (const p of shuffle(L.fa.slice())) {
    const hasUser = !!p.userBid;
    if (!hasUser && !(p.bids && p.bids.length)) continue;
    if (!hasUser && rnd() > decideRate) continue;
    // drop offers the bidder can no longer afford or fit
    p.bids = (p.bids || []).filter(b => { const t = L.teams[b.tid]; return t.roster.length < ROSTER_MAX && b.aav <= capSpace(t); });
    let ub = p.userBid;
    if (ub && (ub.aav > capSpace(user) || user.roster.length >= ROSTER_MAX)) {
      res.push({ p, out: 'void', why: ub.aav > capSpace(user) ? 'not enough cap space left' : 'your roster is full' });
      p.userBid = null; ub = null;
    }
    const opts = faChances(p, ub);
    let r = rnd(), pickO = opts[opts.length - 1];
    for (const o of opts) { r -= o.pct; if (r <= 0) { pickO = o; break; } }
    if (pickO.tid === 'wait') {
      if (ub) { res.push({ p, out: 'wait', pct: opts.find(o => o.tid === L.user).pct }); p.refusals = (p.refusals || 0) + 1; }
    } else {
      const t = L.teams[pickO.tid], o = pickO.offer;
      if (ub && pickO.tid !== L.user) { res.push({ p, out: 'lost', to: t.id, offer: o, pct: opts.find(x => x.tid === L.user).pct }); }
      if (pickO.tid === L.user) res.push({ p, out: 'won', offer: o, pct: pickO.pct });
      p.userBid = null; p.bids = [];
      signPlayer(t, p, makeContract(o.aav, o.yrs, o.gpct), t.id !== L.user);
    }
    if (ub && p.userBid) p.userBid = null; // every offer gets an answer
  }
  L.bidKey = null; // fresh offers next day/week
  if (res.length) L._faRes = (L._faRes || []).concat(res);
  return res;
}
function aiFreeAgencyDay() {
  const L = LEAGUE;
  backupSlot();
  resolveFA(0.65);
  aiTradeActivity();
  L.faDay++;
  saveLeague();
}
function startNewSeason() {
  const L = LEAGUE;
  for (let i = L.faDay; i < 3; i++) aiFreeAgencyDay();
  for (const t of L.teams) {
    // ensure minimums
    for (const pos of POS_LIST) {
      while (depth(t, pos).length < ROSTER_MIN[pos]) {
        let p = L.fa.filter(x => x.pos === pos).sort((a, b) => b.ovr - a.ovr)[0];
        if (!p) { p = makePlayer(pos, 50 + rnd() * 10, rint(22, 27)); L.fa.push(p); }
        signPlayer(t, p, makeContract(MIN_SALARY + Math.min(p.exp, 7) * 0.07, 1, 0), true);
      }
    }
    if (t.id === L.user) continue;
    while (t.roster.length > ROSTER_MAX) { const worst = t.roster.slice().sort((a, b) => a.ovr - b.ovr)[0]; releasePlayer(t, worst); }
    while (capSpace(t) < 0) { const cand = t.roster.filter(p => p.ovr < 75).sort((a, b) => b.contract.sal - a.contract.sal)[0]; if (!cand) break; releasePlayer(t, cand); }
    for (const r in t.coaches) if (!t.coaches[r] || t.coaches[r].yrs <= 0) t.coaches[r] = makeCoach(r);
  }
  L.schedule = makeSchedule(32);
  L.week = 1; L.phase = 'regular';
  L.news.unshift(`The ${L.season} regular season kicks off!`);
  newOwnerSeason();
  saveLeague();
}

// ---------- save / load ----------
// Three save slots. Saves are gzip-compressed (about 1 MB of league becomes ~150 KB) so
// several franchises plus a backup of each fit in the browser's storage. Slot 1 uses the
// original key, so saves from before slots existed load as slot 1. Each slot keeps a
// rolling backup of the previous week, and any save can be exported to a file / code.
const SAVE_KEY = 'pixelGridiron.franchise.v1', SLOT_META = 'pixelGridiron.slots', SAVE_SLOTS = 10;
function slotNums() { const a = []; for (let n = 1; n <= SAVE_SLOTS; n++) a.push(n); return a; }
function slotKey(n) { return n === 1 ? SAVE_KEY : SAVE_KEY + '.s' + n; }
function bakKey(n) { return slotKey(n) + '.bak'; }
// Franchise, College Mode and Career Mode saves (and their backups) are big, so they live in IndexedDB,
// which holds hundreds of MB. localStorage only holds about 5 MB: enough for 2 or 3 franchises.
// Big saves are kept in memory too, so reads stay synchronous. Settings and other small things stay in localStorage.
const LS_BIG = k => /^pixelGridiron\.(franchise|college|career)\.v1/.test(k);
const LS_DB = { mem: new Map(), db: null };
function lsDbDo(mode, fn) {
  const db = LS_DB.db; if (!db) return;
  try { const tx = db.transaction('saves', mode); fn(tx.objectStore('saves')); tx.onerror = () => console.warn('save failed', tx.error); } catch (e) { console.warn('save failed', e); }
}
const LS = {
  get(k) {
    if (LS_DB.db && LS_BIG(k)) return LS_DB.mem.has(k) ? LS_DB.mem.get(k) : null;
    try { return localStorage.getItem(k); } catch (e) { return null; }
  },
  set(k, v) {
    if (LS_DB.db && LS_BIG(k)) { LS_DB.mem.set(k, v); lsDbDo('readwrite', st => st.put(v, k)); try { localStorage.removeItem(k); } catch (e) { } return true; }
    try { localStorage.setItem(k, v); return true; } catch (e) { console.warn('save failed', e); return false; }
  },
  del(k) {
    if (LS_BIG(k)) { LS_DB.mem.delete(k); lsDbDo('readwrite', st => st.delete(k)); }
    try { localStorage.removeItem(k); } catch (e) { }
  },
};
// opens the save database, loads every save into memory and moves old localStorage saves into it
LS.ready = new Promise(res => {
  let req; try { req = indexedDB.open('pixelGridiron', 1); } catch (e) { return res(false); }
  req.onupgradeneeded = () => req.result.createObjectStore('saves');
  req.onerror = req.onblocked = () => res(false);
  req.onsuccess = () => {
    const db = req.result, mem = LS_DB.mem;
    try {
      const tx = db.transaction('saves', 'readwrite'), st = tx.objectStore('saves');
      const cur = st.openCursor();
      cur.onsuccess = () => {
        const c = cur.result; if (c) { mem.set(c.key, c.value); c.continue(); return; }
        // anything still in localStorage is newer (old saves, or saves made while this was loading)
        const old = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (LS_BIG(k)) old.push(k); } } catch (e) { }
        for (const k of old) { const v = localStorage.getItem(k); mem.set(k, v); st.put(v, k); }
        tx.oncomplete = () => { for (const k of old) try { localStorage.removeItem(k); } catch (e) { } };
        LS_DB.db = db; res(true);
        try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
        try { const b = document.getElementById('btnContinue'); if (b) b.style.display = hasSave() ? '' : 'none'; } catch (e) { }
      };
      cur.onerror = () => res(false);
    } catch (e) { res(false); }
  };
});
async function gzEncode(str) {
  if (typeof CompressionStream === 'undefined') return str;
  const buf = await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  const b = new Uint8Array(buf); let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return 'gz:' + btoa(s);
}
async function gzDecode(s) {
  if (!s) return null;
  s = s.trim();
  if (!s.startsWith('gz:')) return s; // plain JSON (old saves)
  const bin = atob(s.slice(3)), b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
function slotsMeta() {
  let m = {}; try { m = JSON.parse(LS.get(SLOT_META) || '{}'); } catch (e) { }
  for (let n = 1; n <= SAVE_SLOTS; n++) if (!m[n] && LS.get(slotKey(n))) m[n] = { legacy: true };
  return m;
}
function metaFor(L) {
  const t = L.teams[L.user];
  return { abbr: t.abbr, city: t.city, name: t.name, c1: t.c1, c2: t.c2, season: L.season, phase: L.phase, week: L.week, rec: `${t.w}-${t.l}${t.t ? '-' + t.t : ''}`, titles: (L.champions || []).filter(c => c.team === L.user).length, saved: Date.now() };
}
let _saveSeq = 0;
function saveLeague() {
  const L = window.LEAGUE; if (!L) return;
  L.slot = L.slot || 1;
  L.news = L.news.slice(0, 60); L._pid = _pid; L._cid = _cid;
  const json = JSON.stringify(L), seq = ++_saveSeq, slot = L.slot, meta = metaFor(L);
  const write = s => {
    if (seq !== _saveSeq) return; // a newer save already started
    if (!LS.set(slotKey(slot), s)) { if (window.toast) toast('Save failed: browser storage is full. Export your save or delete a slot.', true); return; }
    const m = slotsMeta(); m[slot] = meta; LS.set(SLOT_META, JSON.stringify(m));
  };
  gzEncode(json).then(write).catch(() => write(json));
}
// copy the slot's current save to its backup (called once a week / offseason step, before saving)
function backupSlot() { const L = window.LEAGUE; if (!L) return; const n = L.slot || 1, cur = LS.get(slotKey(n)); if (cur) { LS.set(bakKey(n), cur); const m = slotsMeta(); if (m[n]) { m[n].bak = Date.now(); LS.set(SLOT_META, JSON.stringify(m)); } } }
async function parseSave(s) {
  const json = await gzDecode(s); if (!json) return null;
  const L = JSON.parse(json);
  if (!L || !Array.isArray(L.teams) || L.user == null || !L.teams[L.user]) throw new Error('not a Pixel Gridiron save');
  return L;
}
async function loadLeague(slot, fromBackup) {
  await LS.ready;
  slot = slot || 1;
  try {
    const L = await parseSave(LS.get(fromBackup ? bakKey(slot) : slotKey(slot))); if (!L) return null;
    L.slot = slot; _pid = L._pid || 99999; _cid = L._cid || 9999; window.LEAGUE = L; ensureBiz();
    // older saves: players who grew past their potential before the cap existed keep their ratings; their ceiling becomes where they are now
    for (const p of [].concat(...(L.teams || []).map(t => (t.roster || []).concat(t.ps || [])), L.fa || [])) if (p && p.ovr > p.pot) p.pot = p.ovr;
    // a winning team's locker room settles immediately on load: an old save should
    // not keep a "wants out" story around until the next time a week is advanced
    const settled = settleTradeRequests(L.teams[L.user]);
    if (settled.length) L.news = settled.concat(L.news || []).slice(0, 60);
    return L;
  } catch (e) { console.warn(e); return null; }
}
function hasSave() { for (let n = 1; n <= SAVE_SLOTS; n++) if (LS.get(slotKey(n))) return true; return false; }
function deleteSlot(n) { LS.del(slotKey(n)); LS.del(bakKey(n)); const m = slotsMeta(); delete m[n]; LS.set(SLOT_META, JSON.stringify(m)); }
function firstFreeSlot() { for (let n = 1; n <= SAVE_SLOTS; n++) if (!LS.get(slotKey(n))) return n; return 0; }
async function exportSave(slot) { const s = LS.get(slotKey(slot)); if (!s) return null; return s.startsWith('gz:') ? s : await gzEncode(s); }
async function importSave(code, slot) {
  const L = await parseSave(code);
  L.slot = slot; const s = await gzEncode(JSON.stringify(L));
  if (!LS.set(slotKey(slot), s)) { if (window.toast) toast('Save failed: browser storage is full. Export your save or delete a slot.', true); throw new Error('browser storage is full'); }
  const m = slotsMeta(); m[slot] = metaFor(L); LS.set(SLOT_META, JSON.stringify(m));
  return L;
}
