// =====================================================================
// extras49: recruiting that makes sense (phase 7)
// - CPU class planning: schools recruit to their needs, fill a class and stop, and back off crowded rooms
// - nobody falls through the cracks: Signing Day and the portal place every player where he's needed,
//   with a WHERE THEY LANDED list and a count that adds up
// - every recruit keeps a log of why his interest moved, and lost recruits say why
// - the retention board: who might leave and why, and retention deals from the booster wallet
// - league recruiting rules: flips, verbal strength, CPU aggression, class quality, injuries
// - recruit profiles (hometown, senior stats, a scouting report) and name / number editing
// - Career Mode: a draft stock graph, and transfer offers side by side
// =====================================================================
'use strict';

const X49_DEF = { flip: 1, verb: 'normal', cpu: 'normal', cls: 'normal', inj: 'normal' };
function x49R(W) { W.x49r = Object.assign({}, X49_DEF, W.x49r || {}); return W.x49r; }
function x49Coach(W) { return X30UI.mode === 'coach' && W && W.coach && W === X30UI.W; }
function x49Why(r, d, txt) {
  if (!r || !r.rec || !d) return;
  const L = r.rec.why || (r.rec.why = []);
  L.unshift(Math.abs(d) < 0.5 ? txt : `${d > 0 ? '+' : ''}${Math.round(d)} ${txt}`); r.rec.why = L.slice(0, 6);
}

// ---------------------------------------------------------------------
// class planning
// ---------------------------------------------------------------------
function x49Cap(t) { return 2 + Math.round(t.prest); }
function x49Book(W) {
  // commits per school: total, by position, 4-star-plus by position, 5-stars
  const B = {};
  for (const t of W.schools) {
    const keep = {}; for (const p of t.roster) if ((p.cls || 0) < 3 && !p.x31me) keep[p.pos] = (keep[p.pos] || 0) + 1;
    B[t.id] = { n: 0, pos: {}, hi: {}, five: 0, keep };
  }
  for (const r of W.recs || []) {
    const c = r.rec.commit; if (c == null || !B[c]) continue;
    const b = B[c]; b.n++; b.pos[r.pos] = (b.pos[r.pos] || 0) + 1;
    if (r.rec.stars >= 4) b.hi[r.pos] = (b.hi[r.pos] || 0) + 1;
    if (r.rec.stars >= 5) b.five++;
  }
  return B;
}
function x49Need(W, B, id, pos) { const b = B[id]; return (ROSTER_START[pos] || 1) + 1 - ((b.keep[pos] || 0) + (b.pos[pos] || 0)); }
function x49Full(W, B, id) { return B[id].n >= x49Cap(W.schools[id]); }
function x49Crowd(B, id, r) { const b = B[id]; return (r.rec.stars >= 4 && (b.hi[r.pos] || 0) >= 2) || (r.rec.stars >= 5 && b.five >= 2); }
const X49_AGG = { low: 0.85, normal: 1, high: 1.15 }, X49_VERB = { low: 0.8, normal: 0.6, high: 0.4 };
const _x49Tick = x30RecruitTick;
x30RecruitTick = function (W) {
  if (!x49Coach(W) || !W.recs) return _x49Tick.apply(this, arguments);
  const S = x49R(W), B = x49Book(W), before = new Map(), n0 = W.news.length;
  for (const r of W.recs) {
    const R = r.rec; before.set(r, R.commit);
    if (!R.bid) continue;
    for (const b of R.bid) {
      b._w = b.w;
      let f = X49_AGG[S.cpu] || 1;
      if (b.t !== W.user && B[b.t]) {
        if (x49Full(W, B, b.t) && R.commit !== b.t) f *= 0.05;
        else if (x49Crowd(B, b.t, r) && R.commit !== b.t) f *= 0.35;
        const nd = x49Need(W, B, b.t, r.pos); f *= nd > 0 ? 1.15 : nd <= -1 ? 0.75 : 1;
      }
      if (R.commit != null && R.commit !== b.t) f *= (X49_VERB[S.verb] || 0.6) / 0.6;
      b.w = b.w * f;
    }
  }
  try { _x49Tick.apply(this, arguments); }
  finally { for (const r of W.recs) for (const b of r.rec.bid || []) if (b._w != null) { b.w = b._w; delete b._w; } }
  try {
    const fresh = W.news.length - n0, drop = [];
    for (const r of W.recs) {
      const R = r.rec, was = before.get(r);
      if (R.commit === was) continue;
      // a CPU school can't take a commit it has no room for
      if (R.commit != null && R.commit !== W.user && B[R.commit] && (x49Full(W, B, R.commit) || x49Crowd(B, R.commit, r))) {
        const b = (R.bid || []).find(x => x.t === R.commit); if (b) b.i = Math.min(b.i, 92);
        R.commit = was; drop.push(`${r.fn} ${r.ln}`);
        continue;
      }
      // flips can be switched off for the league
      if (!S.flip && was != null) { R.commit = was; drop.push(`${r.fn} ${r.ln}`); continue; }
      if (R.commit != null) { B[R.commit].n++; B[R.commit].pos[r.pos] = (B[R.commit].pos[r.pos] || 0) + 1; if (R.stars >= 4) B[R.commit].hi[r.pos] = (B[R.commit].hi[r.pos] || 0) + 1; if (R.stars >= 5) B[R.commit].five++; }
    }
    if (drop.length && fresh > 0) {
      const head = W.news.slice(0, fresh).filter(s => !drop.some(k => s.includes(k) && /commits to|FLIP/.test(s)));
      W.news.splice(0, fresh, ...head);
    }
  } catch (e) { console.warn(e); }
};
// with flips off, nobody (you included) can pry loose a verbal
const _x49Act = x30RecruitAct;
x30RecruitAct = function (k, id) {
  const W = X30UI.W, r = W && W.recs && W.recs.find(x => x.id === +id);
  if (x49Coach(W) && r && !x49R(W).flip && r.rec.commit != null && r.rec.commit !== W.user && k !== 'tgt') return toast('Flips are off in this league: he is committed.', true);
  const i0 = r ? r.rec.int : 0, c0 = r ? r.rec.commit : null;
  const res = _x49Act.apply(this, arguments);
  try {
    if (r && x49Coach(W)) {
      const d = r.rec.int - i0, lbl = { call: 'phone call', visit: 'home visit', offer: 'scholarship offer' }[k];
      if (lbl && Math.abs(d) >= 0.5) x49Why(r, d, `${lbl}${typeof x42Blocked === 'function' && x42Blocked(W, r) ? ' (his dealbreaker blunts it)' : ''}`);
      if (c0 !== r.rec.commit && r.rec.commit === W.user) x49Why(r, 0.001, 'COMMITTED TO YOU');
    }
  } catch (e) { }
  return res;
};

// ---------------------------------------------------------------------
// the weekly interest log, lost recruits, and the injury setting
// ---------------------------------------------------------------------
const _x49GameDay = x33GameDay;
x33GameDay = function (W, g, won) {
  const snap = (W.recs || []).map(r => [r, r.rec.int]);
  const out = _x49GameDay.apply(this, arguments);
  for (const [r, i] of snap) if (r.rec.int !== i) r.rec._gdd = r.rec.int - i;
  return out;
};
function x49LostWhy(W, r) {
  const R = r.rec;
  if (typeof x42Blocked === 'function' && x42Blocked(W, r) && R.db) return `his dealbreaker: ${X30_PRI[R.db[0]]} below ${X42_G[R.db[1]]} (you: ${x30Pitch(W, R.db[0], r)})`;
  if (!R.off) return 'you never offered him';
  const b = (R.bid || []).find(x => x.t === R.commit);
  return `${W.schools[R.commit].city} led ${Math.round(b ? b.i : R.topInt)} to your ${Math.round(R.int)}`;
}
const _x49Advance = x30Advance;
x30Advance = function (W, userRes) {
  const coach = x49Coach(W) && W.recs, snap = [];
  const hurt0 = coach ? new Set(x30User(W).roster.filter(p => p.inj).map(p => p.id)) : null;
  if (coach) for (const r of W.recs) { delete r.rec._gdd; if (r.rec.tgt || r.rec.off || r.rec.commit === W.user) snap.push([r, r.rec.int, r.rec.commit]); }
  const res = _x49Advance.apply(this, arguments);
  if (!coach) return res;
  try {
    const L = W.last, opp = L && W.schools[L.opp], tag = L ? `${L.won ? 'win' : 'loss'} vs ${opp ? opp.city : 'opponent'}` : 'the week';
    for (const [r, i0, c0] of snap) {
      const R = r.rec, d = R.int - i0 - (R._gdd || 0);
      if (Math.abs(d) >= 0.5) x49Why(r, d, tag);
      delete R._gdd;
      if (R.commit != null && R.commit !== W.user && R.commit !== c0) {
        R.lost = x49LostWhy(W, r);
        W.news.unshift(`WHY YOU LOST ${r.ln.toUpperCase()}: ${R.lost}.`);
        x49Why(r, 0.001, `went to ${W.schools[R.commit].city}`);
      }
    }
    // injuries setting
    const S = x49R(W), u = x30User(W);
    if (S.inj === 'low') for (const p of u.roster) if (p.inj && !hurt0.has(p.id) && !p.inj.season && !/ineligible|suspend/i.test(p.inj.type) && rnd() < 0.5) { p.inj = null; W.news.unshift(`${p.pos} ${p.fn} ${p.ln} shook off a knock and is fine.`); }
    if (S.inj === 'high' && L) for (const pos in STARTERS) for (const p of depth(u, pos).slice(0, STARTERS[pos])) if (!p.inj && !p.x31me && rnd() < 0.006) { const I = X36_INJ[Math.floor(rnd() * 5)]; p.inj = { type: I[0], wk: rint(I[1], I[2]) }; W.news.unshift(`INJURY: ${p.pos} ${p.fn} ${p.ln}, ${x36InjLabel(p).toLowerCase()}.`); }
  } catch (e) { console.warn(e); }
  return res;
};

// ---------------------------------------------------------------------
// Signing Day and the portal: everyone lands somewhere that needs him
// ---------------------------------------------------------------------
function x49Home(W, B, pos, stars, not) {
  const ok = W.schools.filter(t => t.id !== W.user && !not.includes(t.id) && !x49Full(W, B, t.id));
  const pool = ok.length ? ok : W.schools.filter(t => t.id !== W.user && !not.includes(t.id));
  return pool.map(t => ({ t, s: x49Need(W, B, t.id, pos) * 2 - Math.abs(t.prest - stars) + rnd() })).sort((a, b) => b.s - a.s)[0].t;
}
function x49Place(W) {
  const recs = W.recs || [];
  try {
    const B = x49Book(W);
    for (const r of recs) {
      const R = r.rec; if (R.commit != null) continue;
      if (W.user != null && R.off && R.int > R.topInt) { R.commit = W.user; continue; } // he picks you, as he always did
      const bids = (R.bid || [{ t: R.top, i: R.topInt }]).filter(b => b.t !== W.user && W.schools[b.t]).sort((a, b) => b.i - a.i);
      let to = (bids.find(b => !x49Full(W, B, b.t) && !x49Crowd(B, b.t, r)) || {}).t;
      if (to == null) to = x49Home(W, B, r.pos, R.stars, []).id;
      R.commit = to; const b = B[to]; b.n++; b.pos[r.pos] = (b.pos[r.pos] || 0) + 1; if (R.stars >= 4) b.hi[r.pos] = (b.hi[r.pos] || 0) + 1; if (R.stars >= 5) b.five++;
    }
  } catch (e) { console.warn(e); }
}
const _x49Show = x33SigningShow;
x33SigningShow = function (W) { if (W.signShow !== W.year) x49Place(W); return _x49Show.apply(this, arguments); };
const _x49Sign = x30DoSigning;
x30DoSigning = function (W) {
  const recs = W.recs || [], land = [];
  x49Place(W);
  const res = _x49Sign.apply(this, arguments);
  try {
    if (W.user != null) {
      for (const r of recs) { const R = r.rec; if ((R.tgt || R.off || R.why) && R.commit !== W.user) land.push({ n: `${r.pos} ${r.fn} ${r.ln}`, s: R.stars, to: R.commit, why: R.lost || '' }); }
      const placed = recs.filter(r => r.rec.commit != null && W.schools[r.rec.commit]).length;
      W.x49land = { y: W.year, list: land.sort((a, b) => b.s - a.s).slice(0, 20), placed, total: recs.length };
    }
  } catch (e) { console.warn(e); }
  return res;
};
x33PortalClose = function (W) {
  const P = W.portal; if (!P || P.closed) return;
  const B = x49Book(W), mine = [];
  for (const o of P.list.concat(P.extra, P.out)) {
    const from = W.schools[o.from];
    const t = x49Home(W, B, o.p.pos, from ? from.prest : 3, [o.from]);
    delete o.p.xfer; t.roster.push(o.p); B[t.id].keep[o.p.pos] = (B[t.id].keep[o.p.pos] || 0) + 1;
    if (o.from === W.user || P.tried[o.p.id]) mine.push(`${o.p.pos} ${o.p.fn} ${o.p.ln} lands at ${t.city}`);
  }
  if (mine.length) W.news.unshift(`PORTAL: ${mine.slice(0, 5).join(' · ')}${mine.length > 5 ? ` and ${mine.length - 5} more` : ''}.`);
  P.closed = true; P.list = []; P.extra = []; P.out = [];
};

// ---------------------------------------------------------------------
// recruit class quality
// ---------------------------------------------------------------------
const _x49Recruits = x30Recruits;
x30Recruits = function (W) {
  const out = _x49Recruits.apply(this, arguments);
  try {
    const q = W.x49r && W.x49r.cls;
    if (q === 'strong') for (const p of out) x30Grow(p, 2);
    if (q === 'weak') for (const p of out) { const ks = ATTRS.filter(k => OVR_W[p.pos][k]); const t = p.ovr - 2; let g = 0; while (p.ovr > t && g++ < 60) { const k = pick(ks); if (p.a[k] > 25) { p.a[k]--; p.ovr = calcOvr(p.pos, p.a); } } }
  } catch (e) { console.warn(e); }
  return out;
};

// ---------------------------------------------------------------------
// profiles and editing
// ---------------------------------------------------------------------
const X49_TOWNS = ['Cedar Falls', 'Mill Creek', 'Harlan', 'Bay Ridge', 'Stonewall', 'Pine Hollow', 'Fairview', 'Red Oak', 'Clearwater', 'Ashland', 'Granite City', 'Brookhaven', 'Elm Grove', 'Hunter\'s Point', 'Westfield', 'Coal Valley', 'Sandpoint', 'Lone Star', 'Marion', 'Riverbend'];
function x49Profile(r) {
  const R = r.rec;
  if (!R.hs) {
    const tot = {}; for (let i = 0; i < 11; i++) x30AddLine(tot, x30SimLine(r, 1, 2 + R.stars * 0.4));
    const top = ATTRS.filter(k => OVR_W[r.pos][k]).sort((a, b) => r.a[b] - r.a[a]).slice(0, 2).map(k => (ATTR_NAMES[k] || k).toLowerCase());
    const lead = R.stars >= 5 ? 'A rare talent' : R.stars >= 4 ? 'A difference maker' : R.stars >= 3 ? 'A solid prospect' : 'A late bloomer';
    const tail = pick(['Coaches love his motor.', 'Needs to add weight.', 'Plays faster than he times.', 'A film junkie.', 'Raw, but the tools are there.', 'Plays with an edge.']);
    R.hs = { town: X49_TOWNS[r.id % X49_TOWNS.length], line: x30LineTxt(tot) || 'NO STATS', blurb: `${lead} whose ${top[0]} and ${top[1] || top[0]} jump off the tape. ${tail}` };
  }
  return R.hs;
}
function x49ProfHtml(W, r) {
  const R = r.rec, H = x49Profile(r);
  const list = (R.bid || []).map(x => ({ n: W.schools[x.t].city, i: x.i })); if (R.off || R.tgt || R.int > 0) list.push({ n: 'YOU', i: R.int });
  const top = list.sort((a, b) => b.i - a.i).slice(0, 3).map(x => `${esc(x.n)} ${Math.round(x.i)}`).join(' · ');
  const db = R.db ? `${X30_PRI[R.db[0]]} must be ${X42_G[R.db[1]]} or better (you: ${x30Pitch(W, R.db[0], r)})` : 'none';
  return `<h2>${esc(r.fn)} ${esc(r.ln)}</h2><p>${x30Stars(R.stars)} ${r.pos} · ${esc(H.town)}, ${X30_REG[R.reg] || ''}${R.sc ? ` · OVR ${r.ovr}` : ''}${R.juco ? ' · JUCO' : ''}</p>
    <p class="small"><b>SENIOR SEASON:</b> ${esc(H.line)}</p><p class="small"><b>SCOUTING REPORT:</b> ${esc(H.blurb)}${R.sc && R.gb ? ` <b class="${R.gb === 'GEM' ? 'pos' : 'neg'}">${R.gb}</b>` : ''}</p>
    <p class="small"><b>WANTS:</b> ${R.deal.map(k => X30_PRI[k]).join(', ')} · <b>DEALBREAKER:</b> ${esc(db)}</p>
    <p class="small"><b>TOP 3:</b> ${top || '-'}</p>
    <h3>WHY HIS INTEREST MOVED</h3>${(R.why || []).map(s => `<div class="small">▶ ${esc(s.replace(/^\+0 /, ''))}</div>`).join('') || '<p class="small muted">Nothing yet.</p>'}
    ${R.lost ? `<p class="small neg">LOST: ${esc(R.lost)}</p>` : ''}
    <div class="center"><button class="btn xs" data-act="x49Ed" data-k="r" data-id="${r.id}">EDIT NAME</button><button class="btn" data-act="closeModal">CLOSE</button></div>`;
}
function x49Clean(s, n) { return String(s || '').replace(/[^A-Za-z .'-]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }
function x49EdModal(p, k) {
  modal(`<h2>EDIT ${esc(p.fn)} ${esc(p.ln)}</h2><p class="small muted">Letters, spaces, periods, hyphens and apostrophes only.</p>
    <p>FIRST <input id="x49fn" maxlength="14" value="${esc(p.fn)}"></p><p>LAST <input id="x49ln" maxlength="16" value="${esc(p.ln)}"></p>
    ${k === 'p' ? `<p>NUMBER <input id="x49num" type="number" min="0" max="99" value="${p.num || 0}"></p>` : ''}
    <div class="center"><button class="btn" data-act="closeModal">CANCEL</button><button class="btn" data-act="x49Save" data-k="${k}" data-id="${p.id}">SAVE</button></div>`);
}
const _x49Html = x30RecruitHtml;
x30RecruitHtml = function (W) {
  let h = _x49Html.apply(this, arguments);
  try { if (x49Coach(W)) h = h.replace(/(<button class="btn xs" data-act="x30R" data-k="call" data-id="(\d+)">CALL<\/button>)/g, '$1<button class="btn xs" data-act="x49Prof" data-id="$2">PROFILE</button>'); } catch (e) { }
  return h;
};
const _x49Roster = x33RosterHtml;
x33RosterHtml = function (W) {
  let h = _x49Roster.apply(this, arguments);
  try {
    if (!x49Coach(W)) return h;
    const u = x30User(W), opts = u.roster.filter(p => !p.x31me).slice().sort((a, b) => POS_LIST.indexOf(a.pos) - POS_LIST.indexOf(b.pos) || b.ovr - a.ovr).map(p => `<option value="${p.id}">${p.pos} ${esc(p.fn)} ${esc(p.ln)} #${p.num || 0}</option>`).join('');
    h += `<div class="panel"><h3>EDIT A PLAYER</h3><p class="small muted">Change a name or a jersey number.</p><select id="x49pick">${opts}</select> <button class="btn xs" data-act="x49EdP">EDIT</button></div>`;
  } catch (e) { console.warn(e); }
  return h;
};

// ---------------------------------------------------------------------
// the retention board, and Signing Day's WHERE THEY LANDED
// ---------------------------------------------------------------------
function x49RetCost(p) { return round2((0.15 + Math.max(0, p.ovr - 60) * 0.012) * (1 + 0.5 * (p.x49nil || 0))); }
function x49RetHtml(W) {
  const u = x30User(W), leaving = new Set((W.leaving || []).map(x => x.id));
  const ps = u.roster.filter(p => !leaving.has(p.id) && !p.x31me && (p.cls || 0) < 3).map(p => {
    const mor = x33Mor(p), why = (typeof x40MoodWhy === 'function' ? x40MoodWhy(W, u, p) : []).filter(x => x[0] < 0).map(x => x[1]);
    if (mor < 45) why.unshift(`mood ${mor}`);
    if (p.ovr >= 70 && (p.cls || 0) >= 1 && depth(u, p.pos).indexOf(p) >= (STARTERS[p.pos] || 1)) why.push('wants a bigger NIL role');
    const risk = mor < 35 ? 70 : mor < 45 ? 25 : why.length ? 10 : 0;
    return { p, mor, why, risk };
  }).filter(o => o.risk > 0).sort((a, b) => b.risk - a.risk || b.p.ovr - a.p.ovr).slice(0, 10);
  if (!ps.length) return '<div class="panel"><h3>RETENTION BOARD</h3><p class="small pos">Nobody is thinking about the transfer portal.</p></div>';
  return `<div class="panel"><h3>RETENTION BOARD</h3><p class="small muted">Players under mood 35 are likely (70%) to enter the transfer portal. A retention NIL deal from the booster wallet lifts his mood to 55. Each deal makes his next ask bigger.</p>
    ${ps.map(o => `<div class="goal"><span>${o.p.pos} ${esc(o.p.fn)} ${esc(o.p.ln)} <small class="muted">OVR ${o.p.ovr}</small><br><small class="${o.risk >= 70 ? 'neg' : 'muted'}">RISK ${o.risk}%: ${esc(o.why.join(', ') || 'restless')}</small></span>${o.p.x49ret === W.year ? '<b class="pos">DEAL DONE ✓</b>' : `<button class="btn xs" data-act="x49Ret" data-id="${o.p.id}">RETAIN ${money(x49RetCost(o.p))}</button>`}</div>`).join('')}
    <p class="small">BOOSTER WALLET ${money(W.prog.wallet)}</p></div>`;
}
const _x49Off = x30OffHtml;
x30OffHtml = function (W) {
  let h = _x49Off.apply(this, arguments);
  try {
    if (!x49Coach(W)) return h;
    const at = '<div class="center"><button class="btn big" data-act="x30Off"';
    if (W.offStep === 'leaving') h = h.replace(at, x49RetHtml(W) + at);
    if (W.offStep === 'signing' && W.x49land && W.x49land.y === W.year) {
      const L = W.x49land;
      const p = `<div class="panel"><h3>WHERE THEY LANDED</h3>${L.list.map(x => `<div class="small">${x30Stars(x.s)} ${esc(x.n)} → ${teamChip(W.schools[x.to])} ${esc(W.schools[x.to].city)}${x.why ? `<br><small class="muted">${esc(x.why)}</small>` : ''}</div>`).join('') || '<p class="small muted">Everyone you chased signed with you.</p>'}
        <p class="small ${L.placed === L.total ? 'pos' : 'neg'}">${L.placed} of ${L.total} recruits signed somewhere${L.placed === L.total ? ' ✓' : ''}. No school can sign more than its class allows.</p></div>`;
      h = h.replace(at, p + at);
    }
  } catch (e) { console.warn(e); }
  return h;
};

// ---------------------------------------------------------------------
// rules in SETTINGS (College)
// ---------------------------------------------------------------------
const _x49Set = x47SetHtml;
x47SetHtml = function () {
  let h = _x49Set.apply(this, arguments);
  try {
    if (X30UI.mode !== 'coach' || !X30UI.W) return h;
    const S = x49R(X30UI.W);
    const o = (k, label, vals) => `<div class="goal"><span><b>${label}</b></span><span>${vals.map(([v, n]) => `<button class="btn xs ${S[k] === v ? 'on' : ''}" data-act="x49O" data-k="${k}" data-v="${v}">${n}</button>`).join(' ')}</span></div>`;
    const rules = `<h3>LEAGUE RULES</h3>${o('flip', 'VERBAL FLIPS', [[1, 'ON'], [0, 'OFF']])}${o('verb', 'VERBAL COMMITS HOLD', [['low', 'LOOSELY'], ['normal', 'NORMAL'], ['high', 'FIRMLY']])}
      ${o('cpu', 'CPU RECRUITING', [['low', 'RELAXED'], ['normal', 'NORMAL'], ['high', 'AGGRESSIVE']])}${o('cls', 'RECRUIT CLASSES', [['weak', 'THIN'], ['normal', 'NORMAL'], ['strong', 'LOADED']])}
      ${o('inj', 'INJURIES', [['low', 'FEWER'], ['normal', 'NORMAL'], ['high', 'MORE']])}<p class="small muted">Recruit class quality applies from the next class.</p>`;
    h = h.replace('<div class="center"><button class="btn" data-act="closeModal">DONE', rules + '<div class="center"><button class="btn" data-act="closeModal">DONE');
  } catch (e) { console.warn(e); }
  return h;
};

// ---------------------------------------------------------------------
// Career Mode: the draft stock graph
// ---------------------------------------------------------------------
function x49Proj(C) {
  const me = x31Me(), S = C.season || {}, aw = (C.awards || []).filter(a => /ALL-|GOLDEN|PLAYER OF THE WEEK|AWARD|TROPHY/.test(a)).length;
  const avg = S.gp ? S.pts / S.gp : 2;
  const s = me.ovr + (C.draftBuzz || 0) * 1.5 + Math.min(6, aw) + (avg - 2.5) * 2 + (C.starter ? 1 : -2) + ((me.cls || 0) >= 1 ? 1 : 0);
  return Math.round(s * 10) / 10;
}
function x49Round(s) { return s >= 85 ? 1 : s >= 81 ? 2 : s >= 77 ? 3 : s >= 73 ? 4 : s >= 69 ? 5 : s >= 65 ? 6 : s >= 61 ? 7 : 8; }
const _x49After = x31AfterWeek;
x31AfterWeek = function () {
  const C = window.X31C;
  try {
    const R = C && C.lastRecap;
    if (R && C.stage === 'college') {
      const mk = [];
      if (R.starter && !C.x49st) { C.x49st = 1; mk.push('FIRST START'); }
      if ((R.notes || []).some(n => /PLAYER OF THE WEEK/.test(n))) mk.push('PLAYER OF THE WEEK');
      if (C._ctx && C._ctx.rival && R.won) mk.push('RIVAL WIN');
      if ((R.notes || []).some(n => /INJURED/.test(n))) mk.push('INJURY');
      if ((R.notes || []).some(n => /SUSPEND|INELIGIBLE/.test(n))) mk.push('SUSPENSION');
      const D = C.x49ds || (C.x49ds = []), s = x49Proj(C);
      D.push({ y: C.W.year, w: C.W.phase === 'regular' ? C.W.week : 13, s, m: mk.join(', ') });
      if (D.length > 70) D.splice(0, D.length - 70);
    }
  } catch (e) { console.warn(e); }
  return _x49After.apply(this, arguments);
};
function x49DsHtml(C) {
  const D = C.x49ds || [];
  if (!D.length) return `<div class="panel"><h3>DRAFT STOCK</h3><p class="small muted">Your projection is charted after every college game.</p></div>`;
  const last = D[D.length - 1], r = x49Round(last.s);
  const marks = D.filter(x => x.m).slice(-6).reverse().map(x => `<div class="small">${x.y} WK ${x.w > 12 ? 'POST' : x.w}: ${esc(x.m)}</div>`).join('');
  return `<div class="panel"><h3>DRAFT STOCK · ${r <= 7 ? `PROJECTED ROUND ${r}` : 'UNDRAFTED FOR NOW'}</h3><canvas id="x49ds" width="320" height="120" class="x49cv"></canvas>${marks || ''}</div>`;
}
function x49DsDraw(C) {
  const cv = $('#x49ds'); if (!cv) return;
  const D = C.x49ds || [], ctx = cv.getContext('2d'), w = cv.width, h = cv.height, lo = 55, hi = 92;
  const y = s => h - 12 - (clamp(s, lo, hi) - lo) / (hi - lo) * (h - 22);
  ctx.fillStyle = '#0c0820'; ctx.fillRect(0, 0, w, h);
  ctx.font = '8px monospace'; ctx.textBaseline = 'middle';
  [[85, 'R1'], [77, 'R3'], [69, 'R5'], [61, 'R7']].forEach(([s, t]) => { ctx.strokeStyle = '#2a2a4a'; ctx.beginPath(); ctx.moveTo(22, y(s)); ctx.lineTo(w, y(s)); ctx.stroke(); ctx.fillStyle = '#8888aa'; ctx.fillText(t, 2, y(s)); });
  const n = D.length, x = i => 24 + (n <= 1 ? 0 : i / (n - 1) * (w - 30));
  ctx.strokeStyle = '#ffd000'; ctx.lineWidth = 2; ctx.beginPath(); D.forEach((d, i) => i ? ctx.lineTo(x(i), y(d.s)) : ctx.moveTo(x(i), y(d.s))); ctx.stroke();
  D.forEach((d, i) => { if (!d.m) return; ctx.fillStyle = /INJURY|SUSPENSION/.test(d.m) ? '#c8202a' : '#58d854'; ctx.fillRect(x(i) - 2, y(d.s) - 2, 5, 5); });
}

// ---------------------------------------------------------------------
// Career Mode: transfer offers side by side
// ---------------------------------------------------------------------
const X49_PERK = [['NIL BONUS', '$5,000 when you sign'], ['STARTING JOB', 'You start from week 1'], ['FEATURED IN THE OFFENSE', '+10 coach trust'], ['NONE', 'No extras']];
function x49Perk(C, t) { return X49_PERK[(t.id * 7 + C.W.year) % X49_PERK.length]; }
x31PortalModal = function () {
  const C = X31C, me = x31Me();
  const opts = C.W.schools.filter(t => t.id !== C.school).map(t => ({ t, r: x31DepthRank(t, me) })).filter(o => o.r <= STARTERS[me.pos]).sort((a, b) => b.t.prest - a.t.prest).slice(0, 4);
  let maj = null; try { const X = x46C(C); maj = X && X.maj; } catch (e) { }
  const nil = t => Math.round(((C.stars || 2) * 2000 + C.fans * 1.5 + 4000) * (0.6 + t.prest * 0.2) / 100) * 100;
  const col = o => { const t = o.t, P = x49Perk(C, t), mOk = !maj || maj !== 'ENG' || t.acad >= 3;
    return `<div class="x49col"><div>${teamChip(t, true)}<br><b>${esc(t.city)}</b><br><small>${esc(t.name)}</small></div>
      <div class="small">${x30Stars(t.prest)}</div><div class="small">DEPTH <b>#${o.r}</b></div><div class="small">TEAM OVR <b>${x30Ovr(t)}</b></div>
      <div class="small">NIL ~<b>$${nil(t).toLocaleString()}</b></div><div class="small">ACADEMICS ${x30Grade(t.acad)}${maj ? ` · ${maj} ${mOk ? '✓' : '✕'}` : ''}</div>
      <div class="small">PERK: <b>${P[0]}</b><br><small class="muted">${P[1]}</small></div>
      <button class="btn xs" data-act="x31Transfer" data-id="${t.id}">TRANSFER</button></div>`; };
  modal(`<h2>TRANSFER PORTAL</h2><p class="small">Schools where you would start, side by side. Transferring resets the coach's trust and you'll need 4 games to learn the playbook (-3 awareness until then).</p>
    <div class="x49cols">${opts.map(col).join('') || '<p>Nobody is interested right now.</p>'}</div>
    <div class="center"><button class="btn" data-act="closeModal">STAY</button></div>`, true);
};
const _x49Transfer = x31Transfer;
x31Transfer = function (id) {
  const C = X31C, t = C.W.schools[id], P = t ? x49Perk(C, t) : null;
  const r = _x49Transfer.apply(this, arguments);
  try {
    if (P && P[0] === 'NIL BONUS') { C.cash += 5000; toast('Signing bonus: $5,000'); }
    if (P && P[0] === 'FEATURED IN THE OFFENSE') C.trust = clamp(C.trust + 10, 0, 100);
    if (P && P[0] === 'STARTING JOB') C.trust = Math.max(C.trust, 62);
    x31Save();
  } catch (e) { console.warn(e); }
  return r;
};

const _x49Render31 = x31Render;
x31Render = function () {
  const r = _x49Render31.apply(this, arguments);
  try {
    const C = window.X31C;
    if (C && X30UI.tab === 'player' && (C.stage === 'college' || C.stage === 'draft')) {
      const g = $('#x30Body .homegrid > div:last-child');
      if (g && !$('#x49ds')) { g.insertAdjacentHTML('beforeend', x49DsHtml(C)); x49DsDraw(C); }
    }
  } catch (e) { console.warn(e); }
  return r;
};

// ---------------------------------------------------------------------
// clicks
// ---------------------------------------------------------------------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x49"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  const d = b.dataset, W = X30UI.W; if (!W) return;
  if (d.act === 'x49O') { const S = x49R(W); S[d.k] = d.k === 'flip' ? +d.v : d.v; x30Save(); return modal(x47SetHtml()); }
  if (d.act === 'x49Prof') { const r = W.recs.find(x => x.id === +d.id); if (r) { modal(x49ProfHtml(W, r)); x30Save(); } return; }
  if (d.act === 'x49EdP') { const id = +($('#x49pick') || {}).value, p = x30User(W).roster.find(x => x.id === id); if (p) x49EdModal(p, 'p'); return; }
  if (d.act === 'x49Ed') { const r = W.recs.find(x => x.id === +d.id); if (r) x49EdModal(r, 'r'); return; }
  if (d.act === 'x49Save') {
    const p = d.k === 'r' ? W.recs.find(x => x.id === +d.id) : x30User(W).roster.find(x => x.id === +d.id); if (!p) return;
    const fn = x49Clean($('#x49fn').value, 14), ln = x49Clean($('#x49ln').value, 16);
    if (!fn || !ln) return toast('Names need at least one letter.', true);
    const old = `${p.fn} ${p.ln}`; p.fn = fn; p.ln = ln;
    if (d.k === 'p') p.num = clamp(Math.round(+$('#x49num').value || 0), 0, 99);
    const st = x33Ps(W)[p.id]; if (st) st.n = `${fn} ${ln}`;
    closeModal(); x30Save(); x30Render(); return toast(`${old} is now ${fn} ${ln}.`);
  }
  if (d.act === 'x49Ret') {
    const p = x30User(W).roster.find(x => x.id === +d.id); if (!p || p.x49ret === W.year) return;
    const c = x49RetCost(p); if (W.prog.wallet < c) return toast('Not enough booster money.', true);
    W.prog.wallet = round2(W.prog.wallet - c); p.mor = Math.max(x33Mor(p), 55); p.x49ret = W.year; p.x49nil = (p.x49nil || 0) + 1;
    W.news.unshift(`RETENTION: ${p.pos} ${p.fn} ${p.ln} signs a retention NIL deal.`);
    x30Save(); x30Render(); return toast(`${p.fn} ${p.ln} is staying.`);
  }
}, true);

(function () {
  const st = document.createElement('style');
  st.textContent = `.x49cols{display:flex;gap:6px;overflow-x:auto}.x49col{flex:1 1 0;min-width:120px;border:2px solid #3a3a5a;padding:6px;display:flex;flex-direction:column;gap:5px;text-align:center;font-size:9px}
  .x49cv{width:100%;max-width:420px;image-rendering:pixelated;border:2px solid #3a3a5a;display:block;margin:4px 0}`;
  document.head.appendChild(st);
})();
