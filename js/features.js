// ===================== League systems: injuries, sim stats, awards & history, owner & fans =====================
'use strict';

const DPOS = ['DL', 'LB', 'CB', 'S'];
const ORD = n => ['1ST', '2ND', '3RD', '4TH'][n - 1] || n + 'TH';

// ---------- injuries & injured reserve ----------
// Every game carries risk (more for tired legs in games you play). Injured players
// drop out of the lineup until healthy. Players out 4+ weeks can go on injured
// reserve, which frees their spot on the 53-man roster (their salary still counts).
const IR_MIN = 4;
const INJ_LIST = {
  1: ['Ankle sprain', 'Bruised ribs', 'Hamstring tightness', 'Hip pointer', 'Stinger'],
  2: ['Hamstring strain', 'Concussion', 'Groin strain', 'Sprained wrist'],
  3: ['High ankle sprain', 'Knee sprain', 'Turf toe'],
  5: ['Sprained MCL', 'Broken hand', 'Shoulder separation', 'Broken ribs'],
  9: ['Broken leg', 'Torn meniscus', 'Broken collarbone'],
  30: ['Torn ACL', 'Torn Achilles', 'Torn pectoral'],
};
function rollInjury(sev) {
  const r = rnd() * (sev || 1);
  let tier, wk;
  if (r < 0.40) { tier = 1; wk = 1; }
  else if (r < 0.66) { tier = 2; wk = rint(2, 3); }
  else if (r < 0.80) { tier = 3; wk = rint(2, 4); }
  else if (r < 0.91) { tier = 5; wk = rint(4, 8); }
  else if (r < 0.97) { tier = 9; wk = rint(8, 14); }
  else { tier = 30; wk = 30; }
  return { wk, type: pick(INJ_LIST[tier]), season: tier === 30 };
}
function irOf(t) { return t.ir || (t.ir = []); }
function injOut(p) { return p.inj && (p.inj.season || p.inj.wk > 20); }
function injLabel(p) { return !p.inj ? '' : injOut(p) ? 'OUT FOR SEASON' : `OUT ${p.inj.wk} WK${p.inj.wk === 1 ? '' : 'S'}`; }
function injBadge(p) {
  if (p.inj) return ` <span class="badge r" title="${p.inj.type}">${p.onIR ? 'IR' : 'INJ'} ${injOut(p) ? 'SEASON' : p.inj.wk + 'W'}</span>`;
  return p.onIR ? ' <span class="badge g">IR · HEALTHY</span>' : '';
}
function injurePlayer(t, p, inj, fresh) {
  const L = LEAGUE;
  if (p.inj && p.inj.wk >= inj.wk) return;
  p.inj = { wk: inj.wk, type: inj.type, season: !!inj.season, fresh: !!fresh };
  if (t && t.id === L.user) L.news.unshift(`INJURY: ${p.pos} ${p.fn} ${p.ln} — ${inj.type}, ${injLabel(p).toLowerCase()}.${inj.wk >= IR_MIN ? ' He can go on injured reserve.' : ''}`);
  else if (t && p.ovr >= 82 && inj.wk >= 4) L.news.unshift(`${t.abbr} ${p.pos} ${p.fn} ${p.ln} (${p.ovr}) — ${inj.type}, ${injLabel(p).toLowerCase()}.`);
}
// starters in a simulated game risk injury; older players and running backs a bit more
function simInjuries(t) {
  for (const pos of POS_LIST) {
    if (pos === 'K' || pos === 'P') continue;
    for (const p of depth(t, pos).slice(0, STARTERS[pos])) {
      if (p.inj) continue;
      const ch = 0.015 * (p.age >= 31 ? 1.25 : 1) * (pos === 'RB' ? 1.3 : pos === 'QB' ? 0.8 : 1);
      if (rnd() < ch) injurePlayer(t, p, rollInjury());
    }
  }
}
function weeklyInjuries(playedIds, userPlayedLive) {
  const L = LEAGUE;
  for (const t of L.teams) for (const p of t.roster.concat(irOf(t), psOf(t))) {
    if (!p.inj) continue;
    if (p.inj.fresh) { p.inj.fresh = false; continue; }
    p.inj.wk--;
    if (p.inj.wk <= 0) {
      delete p.inj;
      if (t.id === L.user) L.news.unshift(`${p.pos} ${p.fn} ${p.ln} is healthy${p.onIR ? ' — activate him from injured reserve on the Roster tab' : ' and back in the lineup'}.`);
    }
  }
  for (const p of L.fa) if (p.inj && --p.inj.wk <= 0) delete p.inj;
  for (const t of L.teams) {
    if (!playedIds.has(t.id)) continue;
    if (userPlayedLive && (L._liveIds || [L.user]).includes(t.id)) continue; // the game you played decided its injuries
    simInjuries(t);
  }
  L._liveIds = null;
  for (const t of L.teams) if (t.id !== L.user) aiManageIR(t);
}
function placeOnIR(t, p, silent) {
  if (!p.inj || p.inj.wk < IR_MIN) return `Only players out ${IR_MIN}+ weeks can go on injured reserve.`;
  if (!t.roster.includes(p)) return 'He is not on the active roster.';
  t.roster = t.roster.filter(x => x !== p); irOf(t).push(p); p.onIR = true;
  if (!silent) LEAGUE.news.unshift(`${t.abbr} placed ${p.pos} ${p.fn} ${p.ln} on injured reserve.`);
  return null;
}
function activateIR(t, p, silent) {
  if (p.inj) return `He's still injured (${injLabel(p).toLowerCase()}).`;
  if (t.roster.length >= ROSTER_MAX) return `Active roster is full (${ROSTER_MAX}). Make room first.`;
  t.ir = irOf(t).filter(x => x !== p); t.roster.push(p); p.onIR = false;
  if (!silent) LEAGUE.news.unshift(`${t.abbr} activated ${p.pos} ${p.fn} ${p.ln} from injured reserve.`);
  return null;
}
function aiManageIR(t) {
  const L = LEAGUE;
  for (const p of t.roster.slice()) if (p.inj && p.inj.wk >= IR_MIN) placeOnIR(t, p, true);
  for (const p of irOf(t).slice()) if (!p.inj && t.roster.length < ROSTER_MAX) activateIR(t, p, true);
  // fill holes the injuries left
  for (const pos of POS_LIST) {
    const healthy = t.roster.filter(p => p.pos === pos && !p.inj).length;
    if (healthy >= STARTERS[pos] || t.roster.length >= ROSTER_MAX) continue;
    const ps = psOf(t).filter(p => p.pos === pos && !p.inj).sort((a, b) => b.ovr - a.ovr)[0];
    if (ps) { t.ps = psOf(t).filter(x => x !== ps); t.roster.push(ps); ps.onPS = false; continue; }
    const fa = L.fa.filter(p => p.pos === pos && !p.inj && !p.userBid).sort((a, b) => b.ovr - a.ovr)[0];
    const sal = fa ? MIN_SALARY + Math.min(fa.exp, 7) * 0.07 : 0;
    if (fa && sal <= capSpace(t)) signPlayer(t, fa, makeContract(sal, 1, 0), true);
  }
}
function clearInjuriesForOffseason() {
  for (const t of LEAGUE.teams) {
    for (const p of irOf(t)) { p.onIR = false; t.roster.push(p); }
    t.ir = [];
    for (const p of t.roster.concat(psOf(t))) delete p.inj;
  }
  for (const p of LEAGUE.fa) { delete p.inj; p.onIR = false; }
}
function injuryReport(t) { return t.roster.concat(irOf(t)).filter(p => p.inj || p.onIR).sort((a, b) => (b.inj ? b.inj.wk : 0) - (a.inj ? a.inj.wk : 0)); }

// ---------- box-score stats for simulated games ----------
function addPS(p, k, v) { if (!p || !v) return; const s = p.stats || (p.stats = {}); s[k] = (s[k] || 0) + v; }
function splitInt(total, weights) {
  const out = weights.map(() => 0), sum = weights.reduce((a, b) => a + b, 0) || 1;
  for (let i = 0; i < total; i++) { let r = rnd() * sum; for (let j = 0; j < weights.length; j++) { r -= weights[j]; if (r <= 0) { out[j]++; break; } } }
  return out;
}
function simOffBox(t, R, oR, pts) {
  const QB = depth(t, 'QB')[0], RB = depth(t, 'RB'), WR = depth(t, 'WR'), TE = depth(t, 'TE'), K = depth(t, 'K')[0];
  // field goals first (about 1.8 a game, like a real kicker), touchdowns from what's left
  const fgm = clamp(Math.round(pts * 0.075 + gauss() * 0.7), 0, Math.floor(pts / 3));
  let td = Math.max(0, Math.round((pts - fgm * 3) / 7));
  while (td > 0 && td * 6 > pts - fgm * 3) td--;
  const passTD = splitInt(td, [0.6, 0.4])[0], rushTD = td - passTD;
  const q = clamp(((R.pass || 70) - (oR.pdef || 70)) * 0.004, -0.08, 0.08);
  const att = rint(26, 40), cmp = Math.round(att * clamp(0.63 + q + gauss() * 0.05, 0.4, 0.82));
  const pyds = Math.max(cmp * 4, Math.round(cmp * (10.8 + q * 20 + gauss() * 1.3)));
  let ints = rnd() < 0.42 - q * 2 ? 0 : rnd() < 0.72 ? 1 : rnd() < 0.85 ? 2 : 3;
  if (QB) { addPS(QB, 'att', att); addPS(QB, 'cmp', cmp); addPS(QB, 'pyds', pyds); addPS(QB, 'ptd', passTD); addPS(QB, 'int', ints); }
  const car = rint(20, 30), ypc = 4.2 + ((R.run || 70) - (oR.rdef || 70)) * 0.05;
  const carries = splitInt(car, [0.7, 0.17, 0.13]), runners = [RB[0], RB[1], QB];
  const rtds = splitInt(rushTD, [0.72, 0.13, 0.15]);
  runners.forEach((p, i) => { if (!p || !carries[i]) return; addPS(p, 'car', carries[i]); addPS(p, 'rush', Math.round(carries[i] * (i === 2 ? ypc * 1.1 : ypc) + gauss() * 6)); addPS(p, 'rutd', rtds[i]); });
  const rcv = [[WR[0], 0.27, 1.2], [WR[1], 0.2, 1.15], [WR[2], 0.12, 1.1], [TE[0], 0.17, 0.95], [RB[0], 0.11, 0.65], [TE[1], 0.05, 0.9], [WR[3], 0.05, 1.1], [RB[1], 0.03, 0.6]].filter(x => x[0]);
  const recs = splitInt(cmp, rcv.map(x => x[1]));
  const wy = rcv.map((x, i) => recs[i] * x[2] * (0.7 + rnd() * 0.6)), wsum = wy.reduce((a, b) => a + b, 0) || 1;
  const rtd = splitInt(passTD, rcv.map(x => x[1] * x[2]));
  rcv.forEach((x, i) => { if (!recs[i]) return; addPS(x[0], 'rec', recs[i]); addPS(x[0], 'ryds', Math.round(pyds * wy[i] / wsum)); addPS(x[0], 'rtd', rtd[i]); });
  if (K) {
    addPS(K, 'fgm', fgm); addPS(K, 'xp', td);
    const miss = clamp(0.2 - ((K.a.kac || 70) - 60) * 0.004, 0.05, 0.25);
    let fgx = 0; for (let i = 0; i < fgm + 1; i++) if (rnd() < miss) fgx++;
    if (fgx) addPS(K, 'fgx', fgx);
  }
  return ints;
}
function simDefBox(t, oppInts) {
  const DL = depth(t, 'DL').slice(0, 4), LB = depth(t, 'LB').slice(0, 3), CB = depth(t, 'CB').slice(0, 3), S = depth(t, 'S').slice(0, 2);
  const all = [...DL.map(p => [p, 0.05, 0.2, 0.02]), ...LB.map(p => [p, 0.13, 0.06, 0.06]), ...CB.map(p => [p, 0.07, 0.01, 0.22]), ...S.map(p => [p, 0.1, 0.02, 0.2])];
  if (!all.length) return;
  const tk = splitInt(rint(50, 66), all.map(x => x[1])), sk = splitInt(rnd() < 0.15 ? 0 : rint(1, 4), all.map(x => x[2])), it = splitInt(oppInts, all.map(x => x[3]));
  all.forEach((x, i) => { addPS(x[0], 'tkl', tk[i]); addPS(x[0], 'sack', sk[i]); addPS(x[0], 'dint', it[i]); });
}
function simGameStats(home, away, R, hs, as) {
  const iH = simOffBox(home, R[0], R[1], hs), iA = simOffBox(away, R[1], R[0], as);
  simDefBox(home, iA); simDefBox(away, iH);
  for (const t of [home, away]) for (const pos of POS_LIST) for (const p of depth(t, pos).slice(0, STARTERS[pos])) addPS(p, 'gp', 1);
}

// ---------- awards, history, records, Hall of Fame ----------
function offScore(s) { return (s.pyds || 0) * 0.04 + (s.ptd || 0) * 4 - (s.int || 0) * 2.5 + (s.rush || 0) * 0.1 + (s.rutd || 0) * 6 + (s.ryds || 0) * 0.1 + (s.rtd || 0) * 6; }
function defScore(s) { return (s.tkl || 0) * 0.8 + (s.sack || 0) * 5 + (s.dint || 0) * 6; }
function statTxt(s) {
  s = s || {}; const parts = [];
  if (s.att) parts.push(`${s.pyds || 0} pass yds, ${s.ptd || 0} TD, ${s.int || 0} INT`);
  if ((s.car || 0) >= 20) parts.push(`${s.rush || 0} rush yds, ${s.rutd || 0} TD`);
  if ((s.rec || 0) >= 10) parts.push(`${s.rec} rec, ${s.ryds || 0} yds, ${s.rtd || 0} TD`);
  if (s.tkl || s.sack || s.dint) parts.push(`${s.tkl || 0} tkl, ${s.sack || 0} sacks, ${s.dint || 0} INT`);
  if (s.fgm) parts.push(`${s.fgm} FG`);
  return parts.join(' · ') || 'No stats';
}
function ensureHistory() {
  const L = LEAGUE;
  L.history = L.history || []; L.hof = L.hof || [];
  L.records = L.records || { season: {}, career: {} };
}
function leaguePlayers() {
  const out = [];
  for (const t of LEAGUE.teams) for (const p of t.roster.concat(irOf(t), psOf(t))) out.push({ p, t });
  return out;
}
function awardRec(x, why) { return x ? { id: x.p.id, n: `${x.p.fn} ${x.p.ln}`, pos: x.p.pos, num: x.p.num, tm: x.t.abbr, tid: x.t.id, line: why || statTxt(x.p.stats) } : null; }
function seasonAwards() {
  const L = LEAGUE; ensureHistory();
  if (L.history.some(h => h.season === L.season && h.mvp)) return;
  const all = leaguePlayers().filter(x => !x.p.onPS);
  const wp = t => (t.w + t.t / 2) / Math.max(1, t.w + t.l + t.t);
  const best = (f, filt) => all.filter(x => !filt || filt(x)).map(x => ({ x, sc: f(x.p.stats || {}, x) })).sort((a, b) => b.sc - a.sc)[0];
  const mvp = best((s, x) => offScore(s) * (x.p.pos === 'QB' ? 1.15 : 1) + defScore(s) * 0.7 + wp(x.t) * 60 + x.p.ovr * 0.3);
  const opoy = best((s, x) => offScore(s) + x.p.ovr * 0.2, x => !DPOS.includes(x.p.pos) && x.p !== (mvp && mvp.x.p));
  const dpoy = best((s, x) => defScore(s) + x.p.ovr * 0.2, x => DPOS.includes(x.p.pos));
  const roy = best((s, x) => Math.max(offScore(s), defScore(s) * 1.5) + x.p.ovr * 0.2, x => x.p.exp === 0);
  const ap = [];
  for (const pos of POS_LIST) {
    const sc = x => { const s = x.p.stats || {}; return x.p.ovr + Math.min(14, (offScore(s) + defScore(s) * 1.4) / 22) + (s.fgm || 0) * 0.2; };
    ap.push(...all.filter(x => x.p.pos === pos).sort((a, b) => sc(b) - sc(a)).slice(0, STARTERS[pos]));
  }
  const give = (b, label) => { if (b) { b.x.p.aw = (b.x.p.aw || []).concat(`${L.season} ${label}`); } };
  give(mvp, 'MVP'); give(opoy, 'OPOY'); give(dpoy, 'DPOY'); give(roy, 'ROY');
  for (const x of ap) x.p.ap = (x.p.ap || 0) + 1;
  const h = { season: L.season, mvp: awardRec(mvp && mvp.x), opoy: awardRec(opoy && opoy.x), dpoy: awardRec(dpoy && dpoy.x), roy: awardRec(roy && roy.x), allPro: ap.map(x => awardRec(x, `${x.p.ovr} OVR`)) };
  const old = L.history.find(x => x.season === L.season);
  if (old) Object.assign(old, h); else L.history.unshift(h);
  const nm = r => r ? `${r.pos} ${r.n} (${r.tm})` : '—';
  L.news.unshift(`${L.season} AWARDS — MVP: ${nm(h.mvp)} · OPOY: ${nm(h.opoy)} · DPOY: ${nm(h.dpoy)} · ROY: ${nm(h.roy)}`);
  const mine = ap.filter(x => x.t.id === L.user).length;
  if (mine) L.news.unshift(`${mine} of your players made the ${L.season} All-Pro team.`);
  L._awards = L.season;
}
function recordChampion(champ, runner) {
  const L = LEAGUE; ensureHistory();
  let h = L.history.find(x => x.season === L.season);
  if (!h) { h = { season: L.season }; L.history.unshift(h); }
  h.champ = champ; h.runner = runner;
  for (const p of L.teams[champ].roster.concat(irOf(L.teams[champ]))) p.rings = (p.rings || 0) + 1;
}
const REC_KEYS = [['pyds', 'PASSING YARDS'], ['ptd', 'PASSING TDS'], ['rush', 'RUSHING YARDS'], ['rutd', 'RUSHING TDS'], ['rec', 'RECEPTIONS'], ['ryds', 'RECEIVING YARDS'], ['rtd', 'RECEIVING TDS'], ['tkl', 'TACKLES'], ['sack', 'SACKS'], ['dint', 'INTERCEPTIONS']];
function pushTop(list, e, n) {
  const i = list.findIndex(x => x.id === e.id && x.yr === e.yr);
  if (i >= 0) list.splice(i, 1);
  list.push(e); list.sort((a, b) => b.v - a.v); list.length = Math.min(list.length, n || 5);
}
// close the books on a season before stats reset: careers, records, team tenure
function endOfSeasonBooks() {
  const L = LEAGUE; ensureHistory();
  const R = L.records;
  const rows = leaguePlayers().concat(L.fa.map(p => ({ p, t: null })));
  for (const { p, t } of rows) {
    const s = p.stats || {};
    p.peak = Math.max(p.peak || 0, p.ovr);
    if (t) { if (p.tenTid === t.id) p.ten = (p.ten || 0) + 1; else { p.tenTid = t.id; p.ten = 1; } }
    if (!Object.keys(s).length) continue;
    p.cs = p.cs || {}; p.yrs = (p.yrs || 0) + 1;
    for (const k in s) p.cs[k] = (p.cs[k] || 0) + s[k];
    for (const [k] of REC_KEYS) {
      if (s[k]) pushTop(R.season[k] || (R.season[k] = []), { id: p.id, v: s[k], n: `${p.fn} ${p.ln}`, pos: p.pos, tm: t ? t.abbr : 'FA', yr: L.season });
      if (p.cs[k]) pushTop(R.career[k] || (R.career[k] = []), { id: p.id, v: p.cs[k], n: `${p.fn} ${p.ln}`, pos: p.pos, tm: t ? t.abbr : 'FA', yr: 0 });
    }
  }
}
function hofScore(p) {
  const c = p.cs || {}, pk = p.peak || p.ovr;
  let s = pk >= 92 ? 34 : pk >= 88 ? 22 : pk >= 84 ? 10 : 0;
  s += (c.pyds || 0) / 1500 + (c.ptd || 0) * 0.9 + (c.rush || 0) / 400 + (c.rutd || 0) * 1.4 + (c.ryds || 0) / 450 + (c.rtd || 0) * 1.4 + (c.tkl || 0) / 40 + (c.sack || 0) * 1.1 + (c.dint || 0) * 2;
  for (const a of p.aw || []) s += /MVP/.test(a) ? 25 : 12;
  return s + (p.ap || 0) * 8 + (p.rings || 0) * 5;
}
// players who retire this offseason: Hall of Fame votes and your team's legends
function processRetirements(list) {
  const L = LEAGUE; ensureHistory();
  const u = userTeam();
  for (const p of list) {
    const sc = hofScore(p), tm = L.teams[p._lastTid];
    const legend = p._lastTid === L.user && (p.ten || 0) >= 3;
    if (sc >= 70) {
      L.hof.unshift({ id: p.id, n: `${p.fn} ${p.ln}`, pos: p.pos, num: p.num, tm: tm ? tm.abbr : '—', tid: p._lastTid, yr: L.season, yrs: p.yrs || p.exp, peak: p.peak || p.ovr, aw: (p.aw || []).slice(), ap: p.ap || 0, rings: p.rings || 0, line: statTxt(p.cs) });
      L.news.unshift(`HALL OF FAME: ${p.pos} ${p.fn} ${p.ln} (${tm ? tm.abbr : ''}) is inducted after retiring.`);
    }
    if (legend || (sc >= 70 && p._lastTid === L.user)) {
      u.legends = u.legends || [];
      u.legends.unshift({ id: p.id, n: `${p.fn} ${p.ln}`, pos: p.pos, num: p.num, yrs: p.ten || 1, yr: L.season, hof: sc >= 70, line: statTxt(p.cs) });
      L.news.unshift(`${p.pos} ${p.fn} ${p.ln} retired after ${p.ten || 1} seasons with your team. You can retire his #${p.num} in the History tab.`);
    }
  }
}
function retireNumber(id) {
  const t = userTeam(), lg = (t.legends || []).find(x => x.id === id);
  if (!lg) return 'Not found';
  t.retiredNums = t.retiredNums || [];
  if (t.retiredNums.some(x => x.num === lg.num)) return `#${lg.num} is already retired.`;
  t.retiredNums.push({ num: lg.num, n: lg.n, pos: lg.pos, yr: LEAGUE.season });
  lg.retired = true;
  LEAGUE.news.unshift(`${t.abbr} retired #${lg.num} in honor of ${lg.pos} ${lg.n}. Nobody on the team will wear it again.`);
  // anyone currently wearing it picks a new number
  for (const p of t.roster.concat(psOf(t), irOf(t))) if (p.num === lg.num) { const nr = NUM_RANGE[p.pos]; let n = p.num, k = 0; while ((n === lg.num || t.retiredNums.some(r => r.num === n)) && k++ < 40) n = rint(nr[0], nr[1]); p.num = n; }
  return null;
}
function seasonLeaders(k, n) {
  return leaguePlayers().filter(x => x.p.stats && x.p.stats[k]).sort((a, b) => b.p.stats[k] - a.p.stats[k]).slice(0, n || 10);
}

// ---------- owner, fans, tickets & stadium ----------
const BASE_TICKET = 110;
const STADIUM_UP = {
  seats: { n: 'EXPANDED SEATING', d: '+6,000 seats per level — more ticket revenue', cost: [40, 70, 110] },
  fanzone: { n: 'FAN ZONE & CONCESSIONS', d: 'Fans stay happier, accept higher prices and spend more per game', cost: [25, 45, 80] },
  turf: { n: 'LOCKER ROOMS & TURF', d: 'Bigger home-field edge, and free agents like your facilities', cost: [35, 60, 100] },
  training: { n: 'TRAINING CENTER', d: 'Players earn skill-point XP 10% faster per level', cost: [30, 55, 90] },
};
function ensureBiz() {
  const L = LEAGUE; if (!L) return;
  ensureHistory();
  for (const t of L.teams) if (t.fans == null) t.fans = clamp(Math.round(50 + (t.w - t.l) * 1.5 + gauss() * 8), 30, 85);
  const u = userTeam();
  if (!u.biz) u.biz = { price: BASE_TICKET, cash: 60, rev: 0, att: [], stad: { seats: 0, fanzone: 0, turf: 0, training: 0 } };
  if (!L.owner) L.owner = { sec: 65, season: L.season, goals: makeOwnerGoals(), hist: [] };
}
function stadLvl(t, k) { return t.biz && t.biz.stad ? t.biz.stad[k] || 0 : 0; }
function homeEdge(t) { return stadLvl(t, 'turf') * 0.6 + ((t.fans == null ? 50 : t.fans) - 50) * 0.02; }
function faAppealBonus(t) { return stadLvl(t, 'turf') * 0.012 + ((t.fans == null ? 50 : t.fans) - 50) * 0.0005; }
function trainingBoost(t) { return 1 + stadLvl(t, 'training') * 0.1; }
function capacity(t) { return 64000 + stadLvl(t, 'seats') * 6000; }
function fairPrice(t) { return Math.round(BASE_TICKET * (0.7 + t.fans / 100 * 0.8) * (1 + stadLvl(t, 'fanzone') * 0.06)); }
function ticketDemand(t, price) { const f = fairPrice(t); return clamp(0.55 + t.fans * 0.005 - ((price || t.biz.price) - f) / f * 0.9, 0.25, 1); }
function gateFor(t, price) {
  price = price || t.biz.price;
  const att = Math.round(capacity(t) * ticketDemand(t, price));
  return { att, rev: round2(att * price / 1e6 * (1 + stadLvl(t, 'fanzone') * 0.12)) };
}
// fans react to winning, star power, prices and the stadium
function updateFans(t, res) {
  const g = t.w + t.l + t.t, wp = g ? (t.w + t.t / 2) / g : 0.5;
  const stars = t.roster.filter(p => p.ovr >= 88).length;
  let target = 50 + (wp - 0.5) * 70 + Math.min(4, stars) * 2 + stadLvl(t, 'fanzone') * 4;
  if (t.biz) target -= clamp((t.biz.price - fairPrice(t)) / fairPrice(t) * 40, -6, 25);
  t.fans = clamp(Math.round(t.fans + (target - t.fans) * 0.15 + (res === 'W' ? 2 : res === 'L' ? -2 : 0)), 0, 100);
}
function weeklyBusiness(games) {
  const L = LEAGUE; ensureBiz();
  const u = userTeam();
  for (const g of games) {
    if (!g.played) continue;
    for (const [tid, us, them] of [[g.h, g.hs, g.as], [g.a, g.as, g.hs]]) updateFans(L.teams[tid], us > them ? 'W' : us < them ? 'L' : 'T');
    if (g.h === L.user) {
      const r = gateFor(u);
      u.biz.cash = round2(u.biz.cash + r.rev); u.biz.rev = round2((u.biz.rev || 0) + r.rev);
      u.biz.att = (u.biz.att || []).concat(r.att).slice(-10);
      L.news.unshift(`Home gate: ${r.att.toLocaleString()} fans (${Math.round(r.att / capacity(u) * 100)}% full) · ${money(r.rev)} in ticket revenue.`);
    }
  }
  // TV & merchandise money every week; bigger with happier fans
  u.biz.cash = round2(u.biz.cash + 1.5 + u.fans * 0.01);
}
function buyUpgrade(k) {
  const u = userTeam(), lv = stadLvl(u, k), up = STADIUM_UP[k];
  if (!up || lv >= up.cost.length) return 'Already maxed.';
  const c = up.cost[lv];
  if (u.biz.cash < c) return `Not enough team funds (${money(u.biz.cash)} of ${money(c)}).`;
  u.biz.cash = round2(u.biz.cash - c); u.biz.stad[k] = lv + 1;
  LEAGUE.news.unshift(`${u.abbr} completed a stadium upgrade: ${up.n.toLowerCase()} (level ${lv + 1}).`);
  updateFans(u); return null;
}
function setTicketPrice(v) { const u = userTeam(); u.biz.price = clamp(Math.round(v / 5) * 5, 40, 400); }
// what the owner expects this season, scaled to how good the team is
function makeOwnerGoals() {
  const L = LEAGUE, u = userTeam();
  const rank = L.teams.map(t => [t.id, teamRatings(t).ovr]).sort((a, b) => b[1] - a[1]).findIndex(x => x[0] === u.id) + 1;
  if (rank <= 5) return [{ k: 'poWin', txt: 'Win a playoff game' }, { k: 'div', txt: 'Win the division' }];
  if (rank <= 12) return [{ k: 'playoffs', txt: 'Make the playoffs' }, { k: 'wins', n: 10, txt: 'Win 10+ games' }];
  if (rank <= 22) return [{ k: 'wins', n: 8, txt: 'Win 8+ games' }, { k: 'fans', n: 55, txt: 'Keep fan happiness at 55+' }];
  return [{ k: 'wins', n: 5, txt: 'Win 5+ games (rebuild year)' }, { k: 'fans', n: 45, txt: 'Keep fan happiness at 45+' }];
}
function goalMet(gl) {
  const L = LEAGUE, u = userTeam(), P = L.playoffs;
  const inPO = !!(P && P.seeds && P.seeds.flat().includes(u.id));
  switch (gl.k) {
    case 'wins': return u.w >= gl.n;
    case 'fans': return u.fans >= gl.n;
    case 'playoffs': return inPO;
    case 'div': return !!(P && P.seeds && P.seeds[u.conf].slice(0, 4).includes(u.id));
    case 'poWin': return !!(L.poWins && L.poWins[u.id]);
    case 'champ': return !!(L.champions[0] && L.champions[0].season === L.season && L.champions[0].team === u.id);
  }
  return false;
}
function goalStatus(gl) {
  const u = userTeam();
  if (gl.k === 'wins') return `${u.w}/${gl.n} wins`;
  if (gl.k === 'fans') return `fans ${u.fans}/${gl.n}`;
  return goalMet(gl) ? 'done' : 'not yet';
}
// end of season: the owner grades you
function ownerReview() {
  const L = LEAGUE; ensureBiz();
  const O = L.owner, u = userTeam();
  if (O.reviewed === L.season) return;
  O.reviewed = L.season;
  const res = O.goals.map(g => ({ txt: g.txt, met: goalMet(g) }));
  let d = 0;
  for (const r of res) d += r.met ? 12 : -16;
  const champ = L.champions[0] && L.champions[0].season === L.season && L.champions[0].team === u.id;
  if (champ) d += 30;
  if (u.fans < 35) d -= 8; else if (u.fans >= 75) d += 5;
  O.sec = clamp(O.sec + d, 0, 100);
  O.hist.unshift({ season: L.season, res, d, sec: O.sec, rec: record(u) });
  const msg = O.sec <= 0 ? 'fired' : O.sec < 25 ? 'hot' : d >= 0 ? 'good' : 'warn';
  L._owner = { season: L.season, res, d, sec: O.sec, msg, champ };
  L.news.unshift(`OWNER REVIEW: ${res.filter(r => r.met).length}/${res.length} goals met. Job security ${O.sec}/100${O.sec <= 0 ? ' — you have been FIRED.' : ''}.`);
  if (O.sec <= 0) O.fired = true;
}
function newOwnerSeason() {
  const L = LEAGUE; ensureBiz();
  L.owner.season = L.season; L.owner.goals = makeOwnerGoals();
  userTeam().biz.rev = 0; L.poWins = {};
  L.news.unshift(`OWNER'S GOALS FOR ${L.season}: ${L.owner.goals.map(g => g.txt).join(' · ')}.`);
}
// after being fired, take over another team (keeps your save going)
function jobOffers() { return standingsSort(LEAGUE.teams.filter(t => t.id !== LEAGUE.user)).reverse().slice(0, 3); }
function takeJob(tid) {
  const L = LEAGUE, old = userTeam();
  L.user = tid;
  const u = userTeam();
  for (const p of u.roster) { p.tradeStatus = null; }
  u.block = []; u.ps = psOf(u);
  L.owner = { sec: 55, season: L.season, goals: makeOwnerGoals(), hist: [] };
  ensureBiz();
  L.news.unshift(`You were hired as GM of the ${u.city} ${u.name} after leaving ${old.abbr}.`);
}
