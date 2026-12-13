// =====================================================================
// extras5.js — instant replay controls, TD celebration picker, weekly
// newspaper, single-game/team records + Hall of Fame face cards, rivalry
// meter, draft combine, create-a-team, jumbotron/pyro/upper deck,
// two-minute drill, kicking challenge, and local two-player games.
// =====================================================================

// ---------------- settings you can always change ----------------
try { for (const k of ['fx', 'crt']) if (!X3_FREE.includes(k)) X3_FREE.push(k); } catch (e) { }

const x5Hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const x5On = (sel) => { const el = $(sel); return !!(el && el.classList.contains('on')); };
const x5Load = (k, d) => { try { const v = localStorage.getItem('pixelGridiron.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const x5Save = (k, v) => { try { localStorage.setItem('pixelGridiron.' + k, JSON.stringify(v)); } catch (e) { } };
function x5UserTeamOk() { return !!(window.LEAGUE && LEAGUE.teams && LEAGUE.teams[LEAGUE.user]); }

// =====================================================================
// 1. INSTANT REPLAY: press R between plays, rewind / fast-forward / slow-mo
// =====================================================================
function x5CanReplay() { return M && M._loop && !M.replay && M.phase === 'playcall' && M.rec && M.rec.frames && M.rec.frames.length > 12; }
function x5ManualReplay() {
  if (!x5CanReplay()) return;
  try { GameUI.hidePlaycall(); } catch (e) { }
  startReplay();
  if (M.replay) { M.replay.x5man = true; M.replay.title = 'REPLAY · LAST PLAY'; }
}
const _x5ReplayTick = replayTick;
replayTick = function (dt) {
  const R = M.replay;
  if (R && R.frames) {
    const down = !!KEYS.ArrowDown;
    if (down && !R._dn) R.slow = !R.slow;
    R._dn = down;
    if (KEYS.ArrowLeft) R.i = Math.max(0, R.i - 0.9);
    else if (KEYS.ArrowRight) R.i += 0.6;
    else if (R.slow) R.i -= 0.15;
  }
  _x5ReplayTick(dt);
  if (R && R.x5man && !M.replay && M.phase === 'playcall') { try { GameUI.showPlaycall(); } catch (e) { } }
};
const _x5RenderMatch = renderMatch;
renderMatch = function (ctx) {
  _x5RenderMatch(ctx);
  try {
    const R = M && M.replay;
    if (R && R.frames && R.frames.length) {
      drawText(ctx, '< REWIND   > FAST   DOWN: ' + (R.slow ? 'NORMAL SPEED' : 'SLOW-MO'), 6, VIEW_H - 10, 1, '#cfcfe0', 'left');
      if (R.slow) drawText(ctx, '0.5X', VIEW_W - 6, 4, 1, '#ffd000', 'right');
      const k = Math.min(1, R.i / Math.max(1, R.frames.length - 1));
      ctx.fillStyle = '#2b2547'; ctx.fillRect(0, VIEW_H - 2, VIEW_W, 2);
      ctx.fillStyle = '#ff2a2a'; ctx.fillRect(0, VIEW_H - 2, Math.round(VIEW_W * k), 2);
    }
    if (M && M.x5two && M.phase !== 'final') {
      drawText(ctx, 'P1 ' + M.T.home.team.abbr, 6, VIEW_H - 22, 1, '#ffe000', 'left', '#000');
      drawText(ctx, M.T.away.team.abbr + ' P2', VIEW_W - 6, VIEW_H - 22, 1, '#3ad8ff', 'right', '#000');
    }
  } catch (e) { }
};

// =====================================================================
// 2. TOUCHDOWN CELEBRATIONS (picked on the player face card)
// =====================================================================
const X5_CELEB = [
  ['auto', 'SURPRISE ME', 0], ['spike', 'BALL SPIKE', 0], ['dance', 'END ZONE DANCE', 0], ['flex', 'FLEX', 0],
  ['bow', 'TAKE A BOW', 0], ['celebrate', 'JUMP FOR JOY', 0], ['td', 'ARMS UP', 0], ['point', 'POINT TO THE CROWD', 0],
  ['wave', 'WAVE TO THE FANS', 0], ['kneel', 'TAKE A KNEE', 0], ['robot', 'THE ROBOT', 80], ['backflip', 'BACKFLIP', 85],
];
function x5CelebOk(p, k) { const c = X5_CELEB.find(x => x[0] === k); return !!c && (!c[2] || (p.ovr || 0) >= c[2] || (p.ap || 0) > 0); }
const _x5PoseFor = poseFor;
poseFor = function (pl, t) {
  if (pl.pose === 'robot') {
    const k = Math.floor(t * 4 + (pl.seed || 0)) % 4;
    const H = [[[4, -11], [-1, -6]], [[1, -6], [4, -11]], [[4, -8], [-3, -13]], [[-1, -13], [4, -8]]][k];
    return { hip: [0, -6], feet: [[1.3, 0], [-1.3, 0]], knees: [[0.9, -3], [-0.9, -3]], sh: [0.2, -11], head: [k % 2 ? 0.9 : 0.1, -14], hands: H };
  }
  if (pl.pose === 'backflip') {
    const T = (pl.poseT || 0) % 1.6;
    if (T < 0.25) return { hip: [-0.5, -4.5], feet: [[1.5, 0], [-1.5, 0]], knees: [[2, -2.6], [-0.5, -2.6]], sh: [1, -9], head: [1.6, -12], hands: [[-2, -5], [-3, -6]] };
    if (T < 0.85) {
      const k = (T - 0.25) / 0.6, ang = -k * Math.PI * 2;
      const tuck = { hip: [0, -6], feet: [[1, -2], [-1, -2]], knees: [[2.5, -4.5], [1, -4.5]], sh: [0.2, -10.5], head: [0.8, -13.5], hands: [[2.5, -5], [1.5, -5]] };
      const r = ([x, y]) => { const yy = y + 6; return [x * Math.cos(ang) - yy * Math.sin(ang), x * Math.sin(ang) + yy * Math.cos(ang) - 6]; };
      const o = {}; for (const key in tuck) { const v = tuck[key]; o[key] = Array.isArray(v[0]) ? v.map(r) : r(v); }
      o.lift = Math.round(Math.sin(k * Math.PI) * 9); return o;
    }
    return { hip: [0, -6], feet: [[1.3, 0], [-1.3, 0]], knees: [[0.9, -3], [-0.9, -3]], sh: [0.2, -11], head: [0.4, -14], hands: [[1.6, -19], [-1.2, -19]] };
  }
  return _x5PoseFor(pl, t);
};
const _x5PostScene = postScene;
postScene = function (res, who) {
  _x5PostScene(res, who);
  try {
    if (who && (res.kind === 'td' || res.kind === 'deftd')) {
      M.x5Scorer = who.p ? { p: who.p, team: who.team && who.team.team } : null;
      const c = who.p && who.p.celeb;
      if (c && c !== 'auto' && x5CelebOk(who.p, c)) { who.pose = c; who.poseT = 0; who.poseHold = 5; }
      else if (rnd() < 0.2) { who.pose = pick(['point', 'wave', 'td', 'kneel']); who.poseT = 0; who.poseHold = 5; }
    }
  } catch (e) { }
};
// face card: celebration row + an animated preview of the celebration on the IN GAME sprite
const _x5MountCard = x4MountCard;
x4MountCard = function (p, t) {
  _x5MountCard(p, t);
  try {
    const m = $('#modal'), card = m && m.querySelector('.x4card'); if (!card) return;
    const mine = !!(t && window.LEAGUE && t.id === LEAGUE.user);
    const cur = X5_CELEB.find(c => c[0] === (p.celeb || 'auto')) || X5_CELEB[0];
    const locked = X5_CELEB.filter(c => c[2] && !x5CelebOk(p, c[0])).map(c => `${c[1]} at ${c[2]} OVR`);
    const row = `<div class="x4row x5celeb"><small>TD CELEBRATION</small>${mine ? `<button class="btn xs" data-act="x5Celeb" data-d="-1" data-id="${p.id}">◀</button>` : ''}<b>${cur[1]}</b>${mine ? `<button class="btn xs" data-act="x5Celeb" data-d="1" data-id="${p.id}">▶</button>` : ''}</div>${mine && locked.length ? `<p class="small muted">🔒 ${esc(locked.join(' · '))} (or after an All-Pro season)</p>` : ''}`;
    const ctl = card.querySelector('.x4ctl'), btns = ctl && ctl.querySelector('.x4btns');
    if (btns) btns.insertAdjacentHTML('beforebegin', row); else if (ctl) ctl.insertAdjacentHTML('beforeend', row);
    const cv = card.querySelector('.x4spr canvas');
    if (cv) x5AnimPreview(cv, p, x4ColFor(t));
  } catch (e) { console.warn(e); }
};
function x5AnimPreview(cv, p, col) {
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const t0 = performance.now(), id = (cv._x5 = (cv._x5 || 0) + 1);
  const pose = p.celeb && p.celeb !== 'auto' ? p.celeb : 'celebrate';
  const step = () => {
    if (!cv.isConnected || cv._x5 !== id) return;
    const t = (performance.now() - t0) / 1000;
    c.clearRect(0, 0, cv.width, cv.height);
    try { _x3DrawPlayerRaw(c, 12, 28, { pose, poseT: t % 2.4, phase: t, face: 1, col, skin: p.skin || '#b07a4a', stride: 0.6, pos: p.pos, p, hasBall: pose === 'spike' }, t); } catch (e) { }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// =====================================================================
// 3. WEEKLY NEWSPAPER  +  4. SINGLE-GAME & TEAM RECORDS  +  HOF FACES
// =====================================================================
const X5_SK = ['pyds', 'ptd', 'int', 'rush', 'rutd', 'car', 'rec', 'ryds', 'rtd', 'tkl', 'sack', 'dint', 'fgm', 'att'];
function x5TakeSnap(force) {
  const L = window.LEAGUE; if (!L || L.phase !== 'regular') return;
  const key = L.season + '-' + L.week;
  if (!force && window._x5Snap && window._x5Snap.key === key) return;
  const m = new Map();
  for (const { p } of leaguePlayers()) { const s = p.stats || {}; m.set(p.id, X5_SK.map(k => s[k] || 0)); }
  window._x5Snap = { key, m };
}
function x5Deltas(snap) {
  const out = [];
  for (const x of leaguePlayers()) {
    const s = x.p.stats || {}, prev = snap.m.get(x.p.id) || X5_SK.map(() => 0), d = {};
    let any = false;
    X5_SK.forEach((k, i) => { const v = (s[k] || 0) - prev[i]; if (v > 0) { d[k] = v; any = true; } });
    if (any) out.push({ p: x.p, t: x.t, d });
  }
  return out;
}
function x5PushRec(list, e, n) { const i = list.findIndex(x => x.key === e.key); if (i >= 0) list.splice(i, 1); list.push(e); list.sort((a, b) => b.v - a.v); list.length = Math.min(list.length, n || 5); }
function x5Records() { const L = LEAGUE; L.xRec = L.xRec || { g: {}, team: { pts: [], margin: [], mine: [] } }; return L.xRec; }
function x5PaperHeadline(L, wk, games) {
  const u = L.teams[L.user], g = games.find(x => x.h === L.user || x.a === L.user);
  if (g && g.played) {
    const home = g.h === L.user, us = home ? g.hs : g.as, them = home ? g.as : g.hs, opp = L.teams[home ? g.a : g.h], d = us - them;
    const sc = `${Math.max(us, them)}-${Math.min(us, them)}`;
    let head;
    if (d >= 21) head = `${u.name.toUpperCase()} ROUT ${opp.name.toUpperCase()} ${sc}`;
    else if (d > 0 && d <= 3) head = `${u.city.toUpperCase()} SURVIVES ${opp.abbr} THRILLER`;
    else if (d > 0) head = `${u.name.toUpperCase()} TOP ${opp.name.toUpperCase()} ${sc}`;
    else if (d === 0) head = `STALEMATE: ${u.abbr} AND ${opp.abbr} TIE ${us}-${them}`;
    else if (d >= -3) head = `HEARTBREAK: ${u.name.toUpperCase()} FALL ${sc} TO ${opp.abbr}`;
    else if (d <= -21) head = `${opp.name.toUpperCase()} EMBARRASS ${u.name.toUpperCase()} ${sc}`;
    else head = `${opp.name.toUpperCase()} HAND ${u.abbr} A ${sc} LOSS`;
    const sub = `${u.city} ${u.name} move to ${record(u)}. ${d > 0 ? 'The locker room was loud after this one.' : d < 0 ? 'Questions will be asked this week.' : 'Nobody is happy with a tie.'}`;
    return { head, sub, us, them, opp: opp.id };
  }
  const big = games.filter(x => x.played).sort((a, b) => Math.abs(b.hs - b.as) - Math.abs(a.hs - a.as))[0];
  if (big) { const w = big.hs > big.as ? L.teams[big.h] : L.teams[big.a], l = big.hs > big.as ? L.teams[big.a] : L.teams[big.h]; return { head: `BYE WEEK FOR ${u.abbr} · ${w.name.toUpperCase()} CRUSH ${l.name.toUpperCase()}`, sub: `${w.city} won ${Math.max(big.hs, big.as)}-${Math.min(big.hs, big.as)}. ${u.city} rested up at ${record(u)}.` }; }
  return { head: `WEEK ${wk} IN THE BOOKS`, sub: '' };
}
function x5MakePaper(L, wk, games, deltas) {
  const H = x5PaperHeadline(L, wk, games);
  const score = (d) => offScore(d) + defScore(d) * 1.2 + (d.fgm || 0) * 1.5;
  let pow = null;
  if (deltas && deltas.length) {
    const b = deltas.slice().sort((a, b) => score(b.d) - score(a.d))[0];
    if (b) pow = { id: b.p.id, n: `${b.p.fn} ${b.p.ln}`, pos: b.p.pos, num: b.p.num, tm: b.t.abbr, tid: b.t.id, line: x5Line(b.d), skin: b.p.skin, look: x4Look(b.p), fn: b.p.fn, ln: b.p.ln };
    const mine = deltas.filter(x => x.t.id === L.user).sort((a, b) => score(b.d) - score(a.d))[0];
    if (mine && H.sub) H.sub += ` ${mine.p.pos} ${pname(mine.p)} led the way: ${x5Line(mine.d)}.`;
  }
  const scores = games.filter(g => g.played).map(g => [L.teams[g.h].abbr, g.hs, L.teams[g.a].abbr, g.as, g.h === L.user || g.a === L.user]);
  // trade rumors: block lists, unhappy stars, contenders shopping
  const rum = [];
  const sorted = standingsSort(L.teams.slice());
  for (const t of sorted.slice(-6).reverse()) {
    const st = t.roster.filter(p => p.age >= 28 && p.ovr >= 78 && p.pos !== 'K' && p.pos !== 'P').sort((a, b) => b.ovr - a.ovr)[0];
    if (st && t.id !== L.user) rum.push(`Sources say the ${t.record || record(t)} ${t.name} would listen to offers for ${st.pos} ${st.fn} ${st.ln} (${st.ovr} OVR).`);
    if (rum.length >= 2) break;
  }
  const top = sorted.find(t => t.id !== L.user);
  if (top) { const need = ['WR', 'CB', 'DL', 'OL', 'LB'][Math.floor(x5Hash(top.id + '-' + wk) * 5)]; rum.push(`The ${record(top)} ${top.name} are said to be hunting for a veteran ${need} before the deadline.`); }
  const unhappy = userTeam().roster.find(p => p.tradeReq);
  if (unhappy) rum.unshift(`${unhappy.pos} ${unhappy.fn} ${unhappy.ln} still wants out of ${userTeam().city}. His agent is making calls.`);
  const leaders = [0, 1].map(c => { const t = standingsSort(L.teams.filter(x => x.conf === c))[0]; return t ? `${CONFS[c]}: ${t.city} ${t.name} (${record(t)})` : ''; }).filter(Boolean);
  return { season: L.season, week: wk, head: H.head, sub: H.sub, pow, scores, rum: rum.slice(0, 3), leaders };
}
function x5Line(d) {
  const parts = [];
  if (d.att || d.pyds) parts.push(`${d.pyds || 0} pass yds, ${d.ptd || 0} TD`);
  if (d.rush) parts.push(`${d.rush} rush yds${d.rutd ? ', ' + d.rutd + ' TD' : ''}`);
  if (d.rec || d.ryds) parts.push(`${d.rec || 0} rec, ${d.ryds || 0} yds${d.rtd ? ', ' + d.rtd + ' TD' : ''}`);
  if (d.tkl || d.sack || d.dint) parts.push(`${d.tkl || 0} tkl${d.sack ? ', ' + d.sack + ' sacks' : ''}${d.dint ? ', ' + d.dint + ' INT' : ''}`);
  if (d.fgm) parts.push(`${d.fgm} FG`);
  return parts.join(' · ') || 'a quiet day';
}
function x5BookWeek(L, wk, games, deltas) {
  const R = x5Records();
  if (deltas) for (const x of deltas) for (const [k] of REC_KEYS) {
    if (!x.d[k]) continue;
    const list = R.g[k] || (R.g[k] = []);
    if (list.length >= 5 && list[list.length - 1].v >= x.d[k]) continue;
    x5PushRec(list, { key: `${x.p.id}-${L.season}-${wk}`, id: x.p.id, v: x.d[k], n: `${x.p.fn} ${x.p.ln}`, pos: x.p.pos, tm: x.t.abbr, yr: L.season, wk });
  }
  for (const g of games) {
    if (!g.played) continue;
    const H = L.teams[g.h], A = L.teams[g.a], txt = `${A.abbr} ${g.as} @ ${H.abbr} ${g.hs}`;
    const hi = Math.max(g.hs, g.as), w = g.hs >= g.as ? H : A;
    x5PushRec(R.team.pts, { key: `p${L.season}-${wk}-${g.h}`, v: hi, n: `${w.city} ${w.name}`, txt, yr: L.season, wk });
    x5PushRec(R.team.margin, { key: `m${L.season}-${wk}-${g.h}`, v: Math.abs(g.hs - g.as), n: `${w.city} ${w.name}`, txt, yr: L.season, wk });
    if (g.h === L.user || g.a === L.user) { const us = g.h === L.user ? g.hs : g.as; x5PushRec(R.team.mine, { key: `u${L.season}-${wk}`, v: us, n: L.teams[L.user].name, txt, yr: L.season, wk }); }
  }
}
// rivalry heat
function x5Heat(tid) { const L = window.LEAGUE; return L && L.xRiv ? L.xRiv[tid] || 0 : 0; }
function x5AddHeat(tid, amt) {
  const L = window.LEAGUE; if (!L || tid == null || tid === L.user) return;
  L.xRiv = L.xRiv || {};
  const before = L.xRiv[tid] || 0, after = Math.round(clamp(before + amt, 0, 100));
  L.xRiv[tid] = after;
  const t = L.teams[tid];
  if (t && before < 60 && after >= 60) L.news.unshift(`RIVALRY: things are getting heated between ${userTeam().abbr} and ${t.abbr}. Expect a loud crowd next time.`);
}
function x5HeatLabel(h) { return h >= 80 ? ['BAD BLOOD', '#ff3a4a'] : h >= 60 ? ['HEATED', '#ff7a2a'] : h >= 35 ? ['WARMING UP', '#ffd000'] : h > 0 ? ['MILD', '#8fd0ff'] : ['NONE', '#8a8aa0']; }
function x5HeatBar(tid) {
  const h = x5Heat(tid), [lbl, col] = x5HeatLabel(h);
  return `<div class="x5heat"><small>RIVALRY METER</small><div class="gauge"><b style="width:${h}%;background:${col}"></b></div><b style="color:${col}">${lbl} · ${h}/100</b></div>`;
}
const _x5ApplyResult = applyResult;
applyResult = function (g, hs, as) {
  _x5ApplyResult(g, hs, as);
  try {
    const L = LEAGUE; if (!L || (g.h !== L.user && g.a !== L.user)) return;
    const home = g.h === L.user, us = home ? hs : as, them = home ? as : hs, opp = home ? g.a : g.h, m = Math.abs(us - them);
    const before = x5Heat(opp);
    x5AddHeat(opp, m <= 3 ? 14 : m <= 8 ? 8 : 2);
    if (us - them <= -21) x5AddHeat(opp, 10);
    if (before >= 40) { // a rivalry result swings the locker room harder
      const sw = Math.round(before / 12) * (us > them ? 1 : us < them ? -1 : 0);
      if (sw) for (const p of userTeam().roster) { ensureMor(p); p.mor = clamp(p.mor + sw, 0, 100); }
      if (sw) L.news.unshift(`${us > them ? 'Bragging rights!' : 'That one stings.'} Beating ${L.teams[opp].abbr} matters to this locker room (morale ${sw > 0 ? '+' : ''}${sw}).`);
    }
  } catch (e) { }
};
const _x5AdvPO = advancePlayoffRound;
advancePlayoffRound = function () {
  const L = LEAGUE, gs = L && L.playoffs ? L.playoffs.games.slice() : [];
  const r = _x5AdvPO.apply(this, arguments);
  try {
    const g = gs.find(x => x.played && (x.h === L.user || x.a === L.user) && !x._x5);
    if (g) {
      g._x5 = true;
      const home = g.h === L.user, us = home ? g.hs : g.as, them = home ? g.as : g.hs, opp = home ? g.a : g.h;
      x5AddHeat(opp, us < them ? 30 : Math.abs(us - them) <= 7 ? 12 : 6);
    }
  } catch (e) { }
  return r;
};
const _x5PressAnswer = xPressAnswer;
xPressAnswer = function (i) {
  try {
    const P = window._xPress, fx = P && P.qs[P.i] && P.qs[P.i].ans ? P.qs[P.i].ans[i][1] : null, opp = P && P.C && P.C.info && P.C.info.opp;
    if (fx && fx.fire && opp && opp.id != null) x5AddHeat(opp.id, 7); // trash talk carries
  } catch (e) { }
  return _x5PressAnswer(i);
};
const _x5NewSeason = startNewSeason;
startNewSeason = function () {
  const r = _x5NewSeason.apply(this, arguments);
  try { const L = LEAGUE; if (L.xRiv) for (const k in L.xRiv) L.xRiv[k] = Math.round(L.xRiv[k] * 0.65); } catch (e) { }
  return r;
};
// week rollover: paper + records
const _x5AdvanceWeek = advanceWeek;
advanceWeek = function () {
  const L = LEAGUE, wk = L.week, season = L.season, regular = L.phase === 'regular';
  const snap = window._x5Snap && window._x5Snap.key === season + '-' + wk ? window._x5Snap : null;
  const games = regular && L.schedule ? L.schedule[wk - 1] : null;
  const r = _x5AdvanceWeek.apply(this, arguments);
  try {
    if (regular && games) {
      const deltas = snap ? x5Deltas(snap) : null;
      x5BookWeek(L, wk, games, deltas);
      const paper = x5MakePaper(L, wk, games, deltas);
      L.xPapers = [paper].concat(L.xPapers || []).slice(0, 8);
      window._x5PaperNew = true;
      window._x5Snap = null; x5TakeSnap(true);
      saveLeague();
    }
  } catch (e) { console.warn('paper', e); }
  return r;
};
function x5PaperHtml(P) {
  const L = LEAGUE;
  const sc = P.scores.map(s => `<p class="${s[4] ? 'x5mine' : ''}">${esc(s[2])} ${s[3]} <i>@</i> ${esc(s[0])} ${s[1]}</p>`).join('');
  return `<div class="x5paper">
    <div class="x5mast"><small>${P.season} SEASON · WEEK ${P.week} EDITION · 25¢</small><h1>THE PIXEL GRIDIRON GAZETTE</h1><small>"ALL THE FOOTBALL THAT'S FIT TO PIXEL"</small></div>
    <h2 class="x5head">${esc(P.head)}</h2>${P.sub ? `<p class="x5sub">${esc(P.sub)}</p>` : ''}
    <div class="x5cols">
      <div class="x5col">${P.pow ? `<h3>PLAYER OF THE WEEK</h3><div class="x5pow"><canvas width="120" height="132" class="x5powc"></canvas><div><b>${P.pow.pos} ${esc(P.pow.n)}</b><small>${esc(P.pow.tm)} · #${P.pow.num}</small><p>${esc(P.pow.line)}</p></div></div>` : '<h3>PLAYER OF THE WEEK</h3><p class="small">Our reporters missed the box scores this week.</p>'}
        <h3>TRADE RUMORS</h3>${P.rum.map(r => `<p class="x5rum">» ${esc(r)}</p>`).join('') || '<p class="small">Quiet week on the phones.</p>'}</div>
      <div class="x5col"><h3>AROUND THE LEAGUE</h3><div class="x5scores">${sc || '<p>No games.</p>'}</div>
        <h3>CONFERENCE LEADERS</h3>${P.leaders.map(s => `<p>${esc(s)}</p>`).join('')}</div>
    </div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE PAPER</button>${(L.xPapers || []).length > 1 ? `<button class="btn" data-act="x5Papers">BACK ISSUES</button>` : ''}</div></div>`;
}
function x5ShowPaper(i) {
  const L = window.LEAGUE; if (!L || !L.xPapers || !L.xPapers[i]) return;
  const P = L.xPapers[i];
  modal(x5PaperHtml(P), true);
  if (P.pow) {
    const cv = $('#modal .x5powc'), t = L.teams[P.pow.tid];
    if (cv) x4Portrait(cv, { id: P.pow.id, fn: P.pow.fn, ln: P.pow.ln, skin: P.pow.skin, look: P.pow.look }, x4ColFor(t));
  }
}
function x5PapersModal() {
  const L = LEAGUE;
  modal(`<h2>BACK ISSUES</h2><div class="x5issues">${(L.xPapers || []).map((p, i) => `<button class="fopt" data-act="x5Paper" data-i="${i}"><b>WEEK ${p.week}, ${p.season}</b><small>${esc(p.head)}</small></button>`).join('')}</div><div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
const _x5CloseModal = closeModal;
closeModal = function () {
  _x5CloseModal.apply(this, arguments);
  if (window._x5PaperNew && window.LEAGUE && x5On('#hub')) setTimeout(() => { if (window._x5PaperNew && !x5On('#modal')) { window._x5PaperNew = false; x5ShowPaper(0); } }, 60);
};
// home tab: the latest paper
const _x5Home = Hub.r_home;
Hub.r_home = function () {
  const h = _x5Home.apply(this, arguments);
  try {
    const P = (LEAGUE.xPapers || [])[0];
    if (P) return `<div class="panel x5gaz"><div><small>📰 THE PIXEL GRIDIRON GAZETTE · WEEK ${P.week}</small><b>${esc(P.head)}</b></div><button class="btn xs" data-act="x5Paper" data-i="0">READ</button></div>` + h;
  } catch (e) { }
  return h;
};
// history tab: single-game and team records; Hall of Fame face cards
const _x5History = Hub.r_history;
Hub.r_history = function () {
  let h = _x5History.apply(this, arguments);
  try {
    if ((this.histTab || 'leaders') === 'records') {
      const R = x5Records();
      const blk = list => (list || []).map((e, i) => `<p>${i + 1}. ${esc(e.n)} <small>${e.pos ? e.pos + ' · ' : ''}${esc(e.tm || e.txt || '')} · ${e.yr} WK ${e.wk}</small> — <b>${e.v}</b></p>`).join('') || '<p class="muted">—</p>';
      const extra = `<h3>SINGLE GAME</h3><p class="small muted">Best one-game performances since this update (every regular-season game, played or simmed).</p><div class="awcard">${REC_KEYS.map(([k, n]) => `<div><b>${n}</b>${blk(R.g[k])}</div>`).join('')}</div>
        <h3>TEAM RECORDS</h3><div class="awcard"><div><b>MOST POINTS IN A GAME</b>${blk(R.team.pts)}</div><div><b>BIGGEST WIN</b>${blk(R.team.margin)}</div><div><b>${esc(userTeam().abbr)} MOST POINTS</b>${blk(R.team.mine)}</div></div>`;
      h = h.replace('<h3>SINGLE SEASON</h3>', extra + '<h3>SINGLE SEASON</h3>');
    }
  } catch (e) { }
  return h;
};
const _x5ProcRet = processRetirements;
processRetirements = function (list) {
  const info = new Map(); for (const p of list || []) info.set(p.id, { skin: p.skin, look: Object.assign({}, x4Look(p)), fn: p.fn, ln: p.ln });
  const r = _x5ProcRet.apply(this, arguments);
  try { for (const h of LEAGUE.hof || []) if (!h.skin && info.has(h.id)) Object.assign(h, info.get(h.id)); } catch (e) { }
  return r;
};
const _x5HubRender = Hub.render;
Hub.render = function () {
  _x5HubRender.apply(this, arguments);
  try {
    x5TakeSnap();
    if (this.tab === 'history' && (this.histTab || 'leaders') === 'hof') {
      const L = LEAGUE, cards = document.querySelectorAll('#hubBody .awcard > div');
      cards.forEach((el, i) => {
        const h = L.hof[i]; if (!h || el.querySelector('canvas')) return;
        const parts = String(h.n).split(' ');
        const p = { id: h.id, fn: h.fn || parts[0], ln: h.ln || parts.slice(1).join(' '), skin: h.skin || SKINS[Math.floor(x5Hash(h.id) * SKINS.length)], look: h.look };
        el.classList.add('x5hof');
        el.insertAdjacentHTML('afterbegin', '<canvas width="120" height="132" class="x5hofc"></canvas>');
        x4Portrait(el.querySelector('canvas'), p, x4ColFor(L.teams[h.tid]));
      });
    }
    if (window._x5PaperNew && LEAGUE.xPapers && LEAGUE.xPapers.length) setTimeout(() => { if (window._x5PaperNew && !x5On('#modal') && x5On('#hub')) { window._x5PaperNew = false; x5ShowPaper(0); } }, 700);
  } catch (e) { }
};
// rivalry meter on Game Day and on team pages
function x5NextOpp() {
  const L = window.LEAGUE; if (!L) return null;
  if (L.phase === 'regular') { const g = gameForTeam(L.week, L.user); return g ? L.teams[g.h === L.user ? g.a : g.h] : null; }
  if (L.phase === 'playoffs' && typeof userPlayoffGame === 'function') { const g = userPlayoffGame(); return g ? L.teams[g.h === L.user ? g.a : g.h] : null; }
  return null;
}
if (typeof x3Pregame === 'function') {
  const _x5Pre = x3Pregame;
  x3Pregame = function () {
    const r = _x5Pre.apply(this, arguments);
    try {
      const o = x5NextOpp(), first = document.querySelector('#x3pre .panel');
      if (o && first && !document.querySelector('#x3pre .x5heatp')) first.insertAdjacentHTML('afterend', `<div class="panel x5heatp"><h3>RIVALRY · ${esc(o.abbr)}</h3>${x5HeatBar(o.id)}<p class="small muted">Close games, playoff losses and trash talk at press conferences heat up a rivalry. Hot rivalries mean a louder crowd and bigger morale swings.</p></div>`);
    } catch (e) { }
    return r;
  };
}
const _x5TeamView = x2TeamView;
x2TeamView = function (team, mode) {
  _x5TeamView(team, mode);
  try {
    if (mode === 'league' && window.LEAGUE && team.id !== LEAGUE.user) {
      const rate = $('#modal .xtv-rate'); if (rate) rate.insertAdjacentHTML('beforebegin', x5HeatBar(team.id));
    }
  } catch (e) { }
};
const _x5StartMatch = startMatch;
startMatch = function (opts) {
  let heat = 0;
  try {
    if (opts.franchise && window.LEAGUE) {
      const u = LEAGUE.user, opp = opts.home.id === u ? opts.away : opts.home;
      heat = x5Heat(opp.id);
      if (heat >= 55) opts.rivalry = true;
    }
  } catch (e) { }
  _x5StartMatch(opts);
  try {
    if (heat > 0 && M) { M.x5heat = heat; SFX.AMB *= 1 + heat / 250; if (SFX.setLoud) SFX.setLoud(SFX.loud || 0); }
    if (opts.two && M) {
      M.T.away.isUser = true; M.T.away.adj = M.T.home.adj; M.x5two = true; M._x5side = null;
      M.alerts.push({ txt: 'P1 (HOME): WASD move · SPACE action · Q sprint · E stiff arm/dive · G spin · 1-5 throw', good: true });
      M.alerts.push({ txt: 'P2 (AWAY): ARROWS move · ENTER action · / sprint · . stiff arm/dive · , spin · 6-0 throw', good: true });
    }
  } catch (e) { }
};

// =====================================================================
// 5. DRAFT COMBINE
// =====================================================================
function x5Combine(p) {
  const h1 = x5Hash(p.id + 'b'), h2 = x5Hash(p.id + 'v'), h3 = x5Hash(p.id + 'c');
  const a = p.a, big = p.pos === 'OL' || p.pos === 'DL';
  return {
    forty: p.sc ? p.sc.forty : 4.6,
    bench: Math.round(clamp(6 + ((a.str || 50) - 40) * 0.42 + (big ? 6 : 0) + (h1 - 0.5) * 6, 3, 45)),
    vert: Math.round(clamp(24 + ((a.agi || 50) - 40) * 0.2 + ((a.spd || 50) - 40) * 0.09 - (big ? 4 : 0) + (h2 - 0.5) * 4, 19, 44) * 2) / 2,
    cone: clamp(7.7 - ((a.agi || 50) - 40) * 0.016 + (big ? 0.35 : 0) + (h3 - 0.5) * 0.16, 6.4, 8.6).toFixed(2),
  };
}
function x5CombineModal(pos) {
  const L = LEAGUE; ensureDraftClass();
  window._x5CbPos = pos = pos || window._x5CbPos || 'ALL';
  const list = L.draftClass.filter(p => pos === 'ALL' || p.pos === pos).slice().sort((a, b) => a.sc.rank - b.sc.rank).slice(0, 40);
  const all = L.draftClass.map(p => ({ p, c: x5Combine(p) }));
  const best = (f, asc) => all.slice().sort((x, y) => asc ? f(x) - f(y) : f(y) - f(x))[0];
  const b40 = best(x => x.c.forty, true), bb = best(x => x.c.bench), bv = best(x => x.c.vert);
  const chips = ['ALL'].concat(POS_LIST).map(p => `<button class="pchip ${pos === p ? 'on' : ''}" data-act="x5CbPos" data-pos="${p}">${p}</button>`).join('');
  modal(`<h2>🏃 SCOUTING COMBINE</h2><p class="small muted">Every prospect works out in front of all 32 teams: 40-yard dash, bench press (225 lb reps), vertical jump and 3-cone drill. These numbers are public. Use scouting points on the draft board to learn real ratings and potential.</p>
    <div class="awcard"><div><b>FASTEST 40</b>${b40 ? `${b40.p.pos} ${esc(b40.p.fn)} ${esc(b40.p.ln)} — ${b40.c.forty.toFixed(2)}s` : '—'}</div><div><b>STRONGEST</b>${bb ? `${bb.p.pos} ${esc(bb.p.fn)} ${esc(bb.p.ln)} — ${bb.c.bench} reps` : '—'}</div><div><b>BEST HOPS</b>${bv ? `${bv.p.pos} ${esc(bv.p.fn)} ${esc(bv.p.ln)} — ${bv.c.vert}"` : '—'}</div></div>
    <div class="filters">${chips}</div>
    <table class="tbl rows"><tr><th>RK</th><th>NAME</th><th>POS</th><th>40</th><th>BENCH</th><th>VERT</th><th>3-CONE</th><th></th></tr>
    ${list.map(p => { const c = x5Combine(p); return `<tr><td>${p.sc.rank}</td><td class="link" data-act="prospect" data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}</td><td>${p.pos}</td><td>${c.forty.toFixed(2)}</td><td>${c.bench}</td><td>${c.vert}"</td><td>${c.cone}</td><td><button class="btn xs" data-act="x5CbWatch" data-id="${p.id}">▶ WATCH</button></td></tr>`; }).join('')}</table>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
function x5CombineWatch(id) {
  const L = LEAGUE, p = L.draftClass.find(x => x.id === id); if (!p) return;
  const c = x5Combine(p);
  modal(`<h2>${p.pos} ${esc(p.fn)} ${esc(p.ln)} <small>${esc(p.sc.college)}</small></h2><canvas id="x5cbc" width="240" height="110"></canvas>
    <p class="small center x5cbtxt">40-YARD DASH…</p><div class="center"><button class="btn" data-act="x5CbBack">◀ BACK TO COMBINE</button></div>`, true);
  const cv = $('#x5cbc'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  const col = { helmet: '#3a3a48', stripe: '#c8c8d0', jersey: '#5a5a6a', trim: '#ffd000', pants: '#2a2a34', sock: '#5a5a6a', glove: '#ffffff' };
  const pl = { pose: 'run', phase: 0, face: 1, col, skin: p.skin, stride: 1, pos: p.pos, p, seed: 1 };
  const t0 = performance.now(), T1 = c.forty, T2 = T1 + 1 + Math.min(4.5, c.bench * 0.12), T3 = T2 + 2.2;
  const txt = $('#modal .x5cbtxt');
  const step = () => {
    if (!cv.isConnected) return;
    const t = (performance.now() - t0) / 1000;
    g.fillStyle = '#1c5a26'; g.fillRect(0, 0, 240, 110); g.fillStyle = '#226b2e'; for (let x = 0; x < 240; x += 20) g.fillRect(x, 60, 10, 50);
    g.fillStyle = '#0e0b1c'; g.fillRect(0, 0, 240, 34);
    for (let i = 0; i < 60; i++) { g.fillStyle = ['#5a4a7a', '#8a6a5a', '#3a5a8a', '#7a7a8a'][i % 4]; g.fillRect((i * 4 + (Math.floor(t * 3 + i) % 2)) % 240, 20 + (i % 3) * 4, 3, 3); }
    if (t < T1 + 0.6) { // the dash
      const k = clamp(t / T1, 0, 1), x = 14 + k * 206;
      g.fillStyle = '#ffffff'; g.fillRect(14, 62, 1, 40); g.fillRect(220, 62, 1, 40);
      drawText(g, 'START', 14, 52, 1, '#ffffff', 'center'); drawText(g, '40', 220, 52, 1, '#ffd000', 'center');
      pl.pose = k < 1 ? 'run' : 'stand'; pl.phase = t * 2.2; pl.face = 1;
      _x3DrawPlayerRaw(g, x, 92, pl, t);
      drawText(g, (Math.min(t, T1)).toFixed(2) + 's', 120, 40, 2, k >= 1 ? '#62ff8a' : '#ffffff', 'center', '#000');
      if (txt) txt.textContent = k >= 1 ? `40-YARD DASH: ${c.forty.toFixed(2)} SECONDS` : '40-YARD DASH…';
    } else if (t < T2) { // bench press
      const k = (t - T1 - 0.6) / Math.max(0.1, T2 - T1 - 0.6), reps = Math.min(c.bench, Math.floor(k * c.bench + 0.001));
      const up = Math.sin(k * c.bench * Math.PI * 2) > 0;
      g.fillStyle = '#6a6a7a'; g.fillRect(96, 84, 48, 4); g.fillRect(100, 88, 2, 12); g.fillRect(138, 88, 2, 12);
      pl.pose = up ? 'td' : 'hands'; pl.face = 1;
      _x3DrawPlayerRaw(g, 120, 100, pl, t);
      const by = up ? 76 : 84;
      g.fillStyle = '#c8c8d0'; g.fillRect(104, by, 32, 1); g.fillStyle = '#16161c'; g.fillRect(100, by - 3, 4, 7); g.fillRect(136, by - 3, 4, 7);
      drawText(g, `${reps} REPS`, 120, 40, 2, '#ffffff', 'center', '#000');
      if (txt) txt.textContent = `BENCH PRESS (225 LB): ${c.bench} REPS`;
    } else if (t < T3) { // vertical
      const k = clamp((t - T2) / 1.2, 0, 1), lift = Math.round(Math.sin(k * Math.PI) * (c.vert - 16));
      g.fillStyle = '#ffd000'; for (let i = 0; i < 6; i++) g.fillRect(150 + i * 2, 50 - Math.round((c.vert - 16)) + i * 0, 1, 3);
      pl.pose = k > 0 && k < 1 ? 'jump' : 'stand'; pl.face = 1;
      _x3DrawPlayerRaw(g, 140, 100 - lift, pl, t);
      drawText(g, `${c.vert} IN VERTICAL`, 120, 40, 2, k >= 1 ? '#62ff8a' : '#ffffff', 'center', '#000');
      if (txt) txt.textContent = `VERTICAL JUMP: ${c.vert} INCHES · 3-CONE: ${c.cone}s`;
    } else {
      drawText(g, `40: ${c.forty.toFixed(2)}  BENCH: ${c.bench}`, 120, 50, 1, '#ffffff', 'center', '#000');
      drawText(g, `VERT: ${c.vert} IN  3-CONE: ${c.cone}`, 120, 62, 1, '#ffffff', 'center', '#000');
      pl.pose = 'flex'; _x3DrawPlayerRaw(g, 120, 100, pl, t);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const _x5Scout = Hub.r_scout;
Hub.r_scout = function () {
  const h = _x5Scout.apply(this, arguments);
  return `<div class="x5cbbar"><button class="btn" data-act="x5Combine">🏃 SCOUTING COMBINE</button><span class="small muted">Watch prospects run the 40, bench, jump and cut.</span></div>` + h;
};

// =====================================================================
// 6. CREATE A TEAM
// =====================================================================
const X5_STRIPES = [['c2', 'TEAM COLOR 2'], ['white', 'WHITE'], ['black', 'BLACK'], ['none', 'NO STRIPE']];
const _x5Uniform = uniform;
uniform = function (team, home) {
  const u = _x5Uniform(team, home);
  if (team && team.xStripe && team.xStripe !== 'c2') u.stripe = team.xStripe === 'white' ? '#ffffff' : team.xStripe === 'black' ? '#16161c' : u.helmet;
  return u;
};
const _x5TeamPick = showTeamPick;
showTeamPick = function (confirmed) {
  window._x5Custom = null;
  _x5TeamPick(confirmed);
  try { const b = $('#pickBody'); if (b) b.insertAdjacentHTML('afterbegin', `<div class="x5create"><button class="btn big" data-act="x5Create">＋ CREATE A TEAM</button><small class="muted">Your own city, name, abbreviation, colors and helmet stripe. Your expansion team takes over one team's spot, division and roster.</small></div>`); } catch (e) { }
};
function x5CreateModal() {
  const P = window._pickTeams || [];
  const prev = window._x5Draft || { city: 'Pixel City', name: 'Thunder', abbr: 'PXC', c1: '#7a2ad8', c2: '#ffd000', stripe: 'c2', id: 0 };
  modal(`<h2>CREATE A TEAM</h2>
    <div class="two"><div>
      <label>City</label><input id="x5City" maxlength="16" value="${esc(prev.city)}">
      <label>Team name</label><input id="x5Name" maxlength="14" value="${esc(prev.name)}">
      <label>Abbreviation (2-3 letters)</label><input id="x5Abbr" maxlength="3" value="${esc(prev.abbr)}">
      <div class="two"><div><label>Main color</label><input type="color" id="x5C1" value="${prev.c1}"></div><div><label>Second color</label><input type="color" id="x5C2" value="${prev.c2}"></div></div>
      <label>Helmet stripe</label><select id="x5Stripe">${X5_STRIPES.map(([k, n]) => `<option value="${k}" ${prev.stripe === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <label>Replaces (spot, division and roster)</label><select id="x5Slot">${P.map(t => `<option value="${t.id}" ${prev.id === t.id ? 'selected' : ''}>${esc(t.city + ' ' + t.name)} · ${CONFS[t.conf]} ${DIVS[t.div]} · ${teamRatings(t).ovr} OVR</option>`).join('')}</select>
    </div><div class="x5cprev"><canvas id="x5cpH" width="24" height="30"></canvas><canvas id="x5cpA" width="24" height="30"></canvas><div id="x5cpChip"></div><small class="muted">HOME · AWAY</small></div></div>
    <div class="center"><button class="btn" data-act="closeModal">CANCEL</button><button class="btn big" data-act="x5CreateGo">CONTINUE ▶</button></div>`, true);
  const upd = () => x5CreatePreview();
  for (const id of ['x5City', 'x5Name', 'x5Abbr', 'x5C1', 'x5C2', 'x5Stripe', 'x5Slot']) { const el = $('#' + id); if (el) { el.addEventListener('input', upd); el.addEventListener('change', upd); } }
  upd();
}
function x5CreateRead() {
  const v = id => ($('#' + id) || {}).value || '';
  const abbr = (v('x5Abbr') || 'NEW').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) || 'NEW';
  return { city: v('x5City').trim().slice(0, 16) || 'Pixel City', name: v('x5Name').trim().slice(0, 14) || 'Thunder', abbr, c1: v('x5C1') || '#7a2ad8', c2: v('x5C2') || '#ffd000', stripe: v('x5Stripe') || 'c2', id: +v('x5Slot') || 0 };
}
function x5CreatePreview() {
  const D = x5CreateRead(); window._x5Draft = D;
  const fake = { c1: D.c1, c2: D.c2, xStripe: D.stripe, abbr: D.abbr, city: D.city, name: D.name };
  for (const [id, home] of [['x5cpH', true], ['x5cpA', false]]) {
    const cv = $('#' + id); if (!cv) continue;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 24, 30);
    try { _x3DrawPlayerRaw(g, 12, 28, { pose: 'stand', phase: 0, face: 1, col: uniform(fake, home), skin: SKINS[2], stride: 0.6, pos: 'WR' }, 0); } catch (e) { }
  }
  const chip = $('#x5cpChip'); if (chip) chip.innerHTML = `<span class="x5chip" style="background:${D.c1};color:${D.c2};border-color:${D.c2}">${esc(D.abbr)}</span><b>${esc(D.city)} ${esc(D.name)}</b>`;
}
function x5CreateGo() {
  const D = x5CreateRead(), P = window._pickTeams; if (!P || !P[D.id]) return;
  const t = P[D.id];
  Object.assign(t, { city: D.city, name: D.name, abbr: D.abbr, c1: D.c1, c2: D.c2, xStripe: D.stripe });
  window._x5Custom = D;
  closeModal(); pickTeam(D.id);
}
const _x5NewLeague = newLeague;
newLeague = function (userId, offPB, defPB) {
  const L = _x5NewLeague.apply(this, arguments);
  try {
    const D = window._x5Custom;
    if (D && D.id === userId && L.teams[userId]) {
      const t = L.teams[userId], old = `${t.city} ${t.name}`;
      Object.assign(t, { city: D.city, name: D.name, abbr: D.abbr, c1: D.c1, c2: D.c2, xStripe: D.stripe, xCustom: true });
      L.news.unshift(`EXPANSION: the ${D.city} ${D.name} (${D.abbr}) take over the old ${old} spot. Welcome to the league!`);
    }
  } catch (e) { }
  window._x5Custom = null;
  return L;
};

// =====================================================================
// 7. STADIUM BUILDER: jumbotron, fireworks & flame cannons, bigger stands
// =====================================================================
STADIUM_UP.jumbo = { n: 'JUMBOTRON', d: 'A giant video board over the stands. Level 2 shows instant replays, level 3 puts your scorer\'s face on it', cost: [20, 35, 55] };
STADIUM_UP.pyro = { n: 'PYROTECHNICS', d: 'Flame cannons when your team scores at home. Level 2+ adds fireworks over the stadium', cost: [15, 30, 50] };
if (STADIUM_UP.seats) STADIUM_UP.seats.d = '+6,000 seats per level: more ticket revenue, and a bigger upper deck you can see in home games';
function x5HomeLvl(opts, k) {
  try { if (!window.LEAGUE || !M || !M.opts || !M.opts.franchise || !opts || !opts.home) return 0; const u = LEAGUE.teams[LEAGUE.user]; return opts.home === u ? stadLvl(u, k) : 0; } catch (e) { return 0; }
}
function x5StadiumLayer(ctx, cx, t, opts, roofY, ribbonY, H) {
  const seats = x5HomeLvl(opts, 'seats'), pyro = x5HomeLvl(opts, 'pyro');
  if (seats) { // an extra tier stacked on top of the upper deck
    const dh = 5 * seats, y0 = roofY - dh - 2;
    ctx.fillStyle = '#1b1733'; ctx.fillRect(0, y0 - 3, VIEW_W, 3);
    ctx.fillStyle = shade(opts.home.c1, -0.3); ctx.fillRect(0, y0 - 1, VIEW_W, 1);
    try { drawCrowd(ctx, y0, roofY - 1, cx / YDX, 0.45, t, opts.hype || 0, 3, 133, opts.home, opts.away, { light: opts.light }); } catch (e) { }
  }
  const scoring = M && M.hype > 0.6 && M.hypeTeam === opts.home;
  const intro = M && M.time < 5;
  if (pyro && (scoring || intro)) { // flame cannons along the facade
    const o = cx * 0.45;
    for (let i = Math.floor((o - 40) / 64); i <= Math.floor((o + VIEW_W + 40) / 64); i++) {
      const X = Math.round(i * 64 + 20 - o), fl = (10 + pyro * 5) * (0.55 + 0.45 * Math.abs(Math.sin(t * 13 + i * 1.7)));
      ctx.fillStyle = '#2b2547'; ctx.fillRect(X - 2, ribbonY - 2, 5, 2);
      ctx.fillStyle = 'rgba(255,60,20,0.85)'; ctx.fillRect(X - 2, ribbonY - 2 - fl, 5, fl);
      ctx.fillStyle = 'rgba(255,150,30,0.9)'; ctx.fillRect(X - 1, ribbonY - 2 - fl * 0.85, 3, fl * 0.8);
      ctx.fillStyle = '#fff2a0'; ctx.fillRect(X, ribbonY - 2 - fl * 0.55, 1, fl * 0.5);
    }
  }
  if (pyro >= 2 && (scoring || intro)) { // fireworks over the stadium
    const n = pyro >= 3 ? 7 : 4, cols = [opts.home.c1, opts.home.c2, '#ffd000', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const ph = (t * 0.7 + i * 0.37) % 1, bx = Math.round((x5Hash(i + Math.floor(t * 0.7 + i * 0.37)) * (VIEW_W - 40)) + 20), by = 6 + Math.round(x5Hash(i * 7 + Math.floor(t * 0.7 + i * 0.37)) * Math.max(8, roofY - 24));
      const r = ph * (12 + pyro * 3); ctx.globalAlpha = Math.max(0, 1 - ph);
      ctx.fillStyle = cols[i % cols.length];
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; ctx.fillRect(Math.round(bx + Math.cos(a) * r), Math.round(by + Math.sin(a) * r * 0.8), 1, 1); }
      ctx.globalAlpha = 1;
    }
  }
}
const _x5Faces = new Map();
function x5FaceCanvas(p, team) {
  if (!p) return null;
  let c = _x5Faces.get(p.id);
  if (!c) { c = document.createElement('canvas'); c.width = 120; c.height = 132; x4Portrait(c, p, x4ColFor(team)); _x5Faces.set(p.id, c); }
  return c;
}
function x5Jumbotron(ctx, cx, t, opts, Ly, roofY) {
  const lv = x5HomeLvl(opts, 'jumbo'); if (!lv) return false;
  const o = cx * 0.45, sp = 520, W = 112 + lv * 18, Hh = 30;
  const home = opts.home, S = opts.board;
  for (let i = Math.floor((o - 120) / sp); i <= Math.floor((o + VIEW_W + 120) / sp); i++) {
    const BX = Math.round(i * sp + 240 - o), BY = Ly(2, 1);
    if (BX + W / 2 < 0 || BX - W / 2 > VIEW_W) continue;
    ctx.fillStyle = '#2b2547'; ctx.fillRect(BX - W / 3, BY + Hh, 3, roofY - BY - Hh); ctx.fillRect(BX + W / 3 - 3, BY + Hh, 3, roofY - BY - Hh);
    ctx.fillStyle = 'rgba(120,180,255,0.09)'; ctx.fillRect(BX - W / 2 - 6, BY - 5, W + 12, Hh + 10);
    ctx.fillStyle = '#120e1e'; ctx.fillRect(BX - W / 2 - 2, BY - 2, W + 4, Hh + 4);
    ctx.fillStyle = home.c1; ctx.fillRect(BX - W / 2 - 1, BY - 1, W + 2, Hh + 2);
    if (lv >= 2) for (let k = 0; k < W; k += 4) { if ((k / 4 + Math.floor(t * 8)) % 3 === 0) { ctx.fillStyle = home.c2; ctx.fillRect(BX - W / 2 + k, BY - 1, 2, 1); ctx.fillRect(BX + W / 2 - k - 2, BY + Hh, 2, 1); } }
    ctx.fillStyle = '#05070d'; ctx.fillRect(BX - W / 2 + 1, BY + 1, W - 2, Hh - 2);
    const X0 = BX - W / 2 + 3;
    const scorer = M && M.x5Scorer;
    if (M && M.hype > 2.2 && M.hypeTeam === home) {
      const fc = lv >= 3 && scorer ? x5FaceCanvas(scorer.p, scorer.team) : null;
      if (fc) {
        const sm = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(fc, 12, 4, 96, 96, X0, BY + 2, Hh - 4, Hh - 4);
        ctx.imageSmoothingEnabled = sm;
      }
      const tx = fc ? X0 + Hh + (W - Hh - 6) / 2 : BX;
      drawText(ctx, 'TOUCHDOWN!', tx, BY + 6, 1, Math.floor(t * 6) % 2 ? home.c2 : '#ffffff', 'center');
      drawText(ctx, home.abbr, tx, BY + 15, 2, Math.floor(t * 6) % 2 ? '#ffffff' : home.c2, 'center');
    } else if (M && M.replay && lv >= 2) {
      if (Math.floor(t * 2) % 2) { ctx.fillStyle = '#ff2a2a'; ctx.fillRect(X0 + 2, BY + 5, 5, 5); }
      drawText(ctx, 'INSTANT REPLAY', BX + 4, BY + 6, 1, '#ffffff', 'center');
      drawText(ctx, '<<   >   >>', BX, BY + 17, 1, '#7dd8ff', 'center');
    } else if (S) {
      const row = (y, tm, sc) => { ctx.fillStyle = tm.c1; ctx.fillRect(X0, y, 4, 7); ctx.fillStyle = tm.c2; ctx.fillRect(X0 + 1, y + 1, 2, 5); drawText(ctx, tm.abbr, X0 + 7, y + 1, 1, '#ffffff', 'left'); drawText(ctx, String(sc), BX + W / 2 - 6, y, 2, '#ffd000', 'right'); };
      row(BY + 3, S.away, S.as); row(BY + 14, S.home, S.hs);
      if (lv >= 2 || W > 120) drawText(ctx, S.info, BX + 6, BY + 4, 1, '#7dd8ff', 'center');
    } else {
      drawText(ctx, home.city.toUpperCase().slice(0, 14), BX, BY + 6, 1, home.c2, 'center');
      drawText(ctx, home.name.toUpperCase().slice(0, 12), BX, BY + 15, 2, '#ffffff', 'center');
    }
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(BX - W / 2 + 1, BY + 1, W - 2, 6);
  }
  return true;
}

// =====================================================================
// 8. TWO-MINUTE DRILL (arcade)
// =====================================================================
function x5DrillModal() {
  const teams = xExTeams(), best = x5Load('x5drill', { best: 0, wins: 0, plays: 0 });
  modal(`<h2>⏱ TWO-MINUTE DRILL</h2><p class="small muted">You're down 4 to 6 with the ball at your own 25 and 2:00 on the clock. Win it before time runs out. The faster you win, the bigger your score. A turnover or a punt ends the drill.</p>
    <div class="awcard"><div><b>BEST SCORE</b>${best.best || '—'}</div><div><b>DRILLS WON</b>${best.wins} / ${best.plays}</div></div>
    <label>Your team</label><select id="x5DrT"><option value="-1">Random team</option>${teams.map(t => `<option value="${t.id}">${esc(t.city + ' ' + t.name)}</option>`).join('')}</select>
    <p class="small muted">SCORE = 1,000 for the win + 15 per second left + 25 per point you win by + difficulty bonus (Pro +250, All-Pro +500, Hall of Fame +750).</p>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button><button class="btn big" data-act="x5DrillGo">START ▶</button></div>`, true);
}
function x5StartDrill(tid) {
  const teams = xExTeams(), u = tid >= 0 && teams[tid] ? teams[tid] : pick(teams);
  let o = pick(teams); while (o === u) o = pick(teams);
  const down = rint(4, 6), them = rint(17, 27);
  const S = { id: 'x5drill', drill: true, n: 'TWO-MINUTE DRILL', d: `Down ${down}. 2:00 left. 75 yards to go.`, side: 'off', us: them - down, them, clock: 120, los: 25, to: 3 };
  window._x5DrLast = tid;
  closeModal(); window.LEAGUE = null; SFX.init();
  startMatch({ home: u, away: o, userSide: 'home', qlen: 180, difficulty: 0, exhibition: true, scenario: S, light: 'night', weather: { k: 'clear', wind: 3, dir: 1 },
    homeOff: u.offPB, homeDef: u.defPB, awayOff: o.offPB, awayDef: o.defPB, onEnd: () => showTitle() });
}
const x5Drill = () => M && M.opts && M.opts.scenario && M.opts.scenario.drill;
const _x5AfterScore = afterScore;
afterScore = function (recv, sub, from) {
  if (x5Drill() && M.phase !== 'final') { const us = userSide(); if (M.score[us] > M.score[other(us)]) { endGame(); return; } }
  return _x5AfterScore(recv, sub, from);
};
const _x5ChangePoss = changePoss;
changePoss = function (newLos) {
  const r = _x5ChangePoss(newLos);
  if (x5Drill() && M.phase !== 'final' && M.poss !== userSide()) { M.x5DrillLost = true; queueBanner('DRILL OVER', 'YOU GAVE IT BACK', 1.6, '#ff4f6d', () => endGame()); }
  return r;
};
const _x5CheckQ = checkQuarter;
checkQuarter = function () {
  if (x5Drill() && M.clock <= 0 && M.phase !== 'final') { endGame(); return true; }
  return _x5CheckQ();
};
const _x5EndGame = endGame;
endGame = function () {
  try {
    if (x5Drill() && !M._xEnded) {
      M._xEnded = true;
      const us = userSide(), d = M.score[us] - M.score[other(us)], won = d > 0;
      const bonus = { rookie: 0, pro: 250, allpro: 500, hof: 750 }[GSET.diff] || 0;
      const sc = won ? 1000 + Math.round(Math.max(0, M.clock)) * 15 + d * 25 + bonus : 0;
      const B = x5Load('x5drill', { best: 0, wins: 0, plays: 0 });
      B.plays++; if (won) B.wins++; M.x5DrNew = sc > B.best; if (M.x5DrNew) B.best = sc;
      x5Save('x5drill', B); M.x5DrScore = sc; M.x5DrBest = B.best;
    }
    if (M && M.x5two && !M._xEnded) M._xEnded = true; // two-player games don't touch your career record
  } catch (e) { }
  return _x5EndGame.apply(this, arguments);
};
const _x5RefreshFinal = xRefreshFinal;
xRefreshFinal = function () {
  _x5RefreshFinal();
  try {
    const box = $('#final .mbox'); if (!box || !M) return;
    if (x5Drill()) {
      const el = box.querySelector('.xscres'), txt = M.x5DrScore ? `TWO-MINUTE DRILL: ${M.x5DrScore.toLocaleString()} POINTS${M.x5DrNew ? ' · NEW BEST!' : ` · BEST ${M.x5DrBest.toLocaleString()}`}` : 'TWO-MINUTE DRILL: NOT THIS TIME.';
      if (el) { el.textContent = txt; el.className = `xextra xscres ${M.x5DrScore ? 'pos' : 'neg'}`; }
      const rb = box.querySelector('[data-act="xScRetry"]'); if (rb) rb.dataset.act = 'x5DrillRetry';
    }
    if (M.x5two && !box.querySelector('.x5twores')) {
      const h = M.score.home, a = M.score.away, w = h > a ? `PLAYER 1 (${M.T.home.team.abbr}) WINS!` : a > h ? `PLAYER 2 (${M.T.away.team.abbr}) WINS!` : 'IT\'S A TIE!';
      const lead = box.querySelector('h2'); if (lead) lead.insertAdjacentHTML('afterend', `<p class="xextra x5twores pos">${w}</p>`);
    }
  } catch (e) { }
};

// =====================================================================
// 9. KICKING CHALLENGE (mini-game)
// =====================================================================
function x5KickModal() {
  const B = x5Load('x5kick', { long: 0, makes: 0 });
  modal(`<h2>🏈 KICKING CHALLENGE</h2><p class="small muted">Field goals from 20 yards, then 5 yards farther after every make. Press SPACE (or tap) to start the aim, again to lock it, and once more to lock the power. Watch the wind. Three misses and you're done.</p>
    <canvas id="x5kc" width="240" height="150"></canvas>
    <div class="x5kstat"><span>BEST: <b>${B.long || '—'}${B.long ? ' YDS' : ''}</b> · MOST MAKES: <b>${B.makes}</b></span><span id="x5kinfo"></span></div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
  x5KickRun();
}
function x5KickRun() {
  const cv = $('#x5kc'); if (!cv) return;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  const G = { dist: 20, makes: 0, miss: 0, long: 0, ph: 'ready', aim: 0, pow: 0, t0: 0, wind: 0, res: null, fly: 0, kick: null };
  const newKick = () => { G.wind = Math.round((Math.random() * 2 - 1) * Math.min(18, 4 + G.dist * 0.2)); G.ph = 'ready'; G.aim = 0; G.pow = 0; G.res = null; };
  newKick();
  const press = () => {
    if (G.ph === 'ready') { G.ph = 'aim'; G.t0 = performance.now(); }
    else if (G.ph === 'aim') { G.ph = 'power'; G.t0 = performance.now(); }
    else if (G.ph === 'power') {
      const half = Math.max(0.1, 0.34 - G.dist * 0.0035), drift = G.wind * G.dist * 0.00045, lat = G.aim + drift;
      const range = 28 + G.pow * 42, good = range >= G.dist && Math.abs(lat) <= half;
      G.kick = { lat, short: range < G.dist, good, range }; G.ph = 'fly'; G.t0 = performance.now();
      try { SFX.kick && SFX.kick(); } catch (e) { }
    } else if (G.ph === 'done') { Object.assign(G, { dist: 20, makes: 0, miss: 0, long: 0 }); newKick(); }
  };
  cv._x5press = press;
  cv.addEventListener('pointerdown', press);
  const key = (e) => { if (!cv.isConnected) { window.removeEventListener('keydown', key, true); return; } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(); } };
  window.addEventListener('keydown', key, true);
  const kcol = { helmet: '#c8102e', stripe: '#ffffff', jersey: '#c8102e', trim: '#ffffff', pants: '#eeeeee', sock: '#c8102e', glove: '#ffffff' };
  const step = () => {
    if (!cv.isConnected) { window.removeEventListener('keydown', key, true); return; }
    const now = performance.now(), dt = (now - G.t0) / 1000, t = now / 1000;
    // scene: sky, stands, field in perspective
    const sky = g.createLinearGradient(0, 0, 0, 50); sky.addColorStop(0, '#070620'); sky.addColorStop(1, '#2a1d55'); g.fillStyle = sky; g.fillRect(0, 0, 240, 50);
    for (let i = 0; i < 120; i++) { g.fillStyle = ['#5a4a7a', '#8a6a5a', '#3a5a8a', '#7a3a4a'][i % 4]; g.fillRect((i * 2) % 240, 30 + (i % 4) * 4 + ((Math.floor(t * 2 + i) % 7) ? 0 : -1), 2, 2); }
    g.fillStyle = '#0e0b1c'; g.fillRect(0, 46, 240, 4);
    for (let y = 50; y < 150; y++) { const k = (y - 50) / 100; g.fillStyle = Math.floor((1 - k) * 12 + t * 0) % 2 ? '#2c7a3a' : '#2f8240'; g.fillRect(0, y, 240, 1); }
    // goalpost scaled by distance
    const s = clamp(30 / G.dist, 0.35, 1.4), px = 120, base = 52 + 30 * s * 0.4, half = Math.max(0.1, 0.34 - G.dist * 0.0035);
    const pw = Math.round(half * 160 * s);
    g.fillStyle = '#ffd000'; g.fillRect(px - 1, base, 2, Math.round(14 * s)); g.fillRect(px - pw, base, pw * 2, 2); g.fillRect(px - pw, base - Math.round(40 * s), 2, Math.round(40 * s)); g.fillRect(px + pw - 2, base - Math.round(40 * s), 2, Math.round(40 * s));
    // wind flag
    drawText(g, `WIND ${Math.abs(G.wind)} MPH ${G.wind > 0 ? '>>' : G.wind < 0 ? '<<' : ''}`, 6, 4, 1, '#7dd8ff', 'left');
    drawText(g, `${G.dist} YARDS`, 234, 4, 1, '#ffd000', 'right');
    drawText(g, `MAKES ${G.makes}  ${'X'.repeat(G.miss)}${'·'.repeat(3 - G.miss)}`, 6, 14, 1, '#ffffff', 'left');
    // kicker + holder
    const kp = { pose: G.ph === 'fly' ? 'kick' : 'stand', poseT: G.ph === 'fly' ? dt : 0, phase: 0, face: 1, col: kcol, skin: SKINS[1], stride: 0.6, pos: 'K' };
    try { _x3DrawPlayerRaw(g, 112, 146, kp, t); _x3DrawPlayerRaw(g, 128, 146, { pose: 'kneel', face: -1, col: kcol, skin: SKINS[4], pos: 'P' }, t); } catch (e) { }
    // aim bar + power meter
    if (G.ph === 'aim') G.aim = Math.sin(dt * (2.2 + G.dist * 0.04)) * 0.9;
    if (G.ph === 'power') G.pow = Math.abs(Math.sin(dt * (1.8 + G.dist * 0.02)));
    g.fillStyle = '#000'; g.fillRect(60, 118, 120, 6); g.fillStyle = '#3a3656'; g.fillRect(61, 119, 118, 4);
    g.fillStyle = '#62ff8a'; g.fillRect(120 - Math.round(half * 66), 119, Math.round(half * 132), 4);
    g.fillStyle = '#ffffff'; g.fillRect(120 + Math.round(G.aim * 66) - 1, 116, 2, 10);
    g.fillStyle = '#000'; g.fillRect(222, 80, 8, 64); g.fillStyle = '#3a3656'; g.fillRect(223, 81, 6, 62);
    const need = clamp((G.dist - 28) / 42, 0, 1);
    g.fillStyle = 'rgba(98,255,138,0.35)'; g.fillRect(223, 81, 6, Math.round(62 * (1 - need)));
    g.fillStyle = G.pow >= need ? '#62ff8a' : '#ff5a6a'; g.fillRect(223, 81 + Math.round(62 * (1 - G.pow)), 6, Math.round(62 * G.pow));
    // ball flight
    if (G.ph === 'fly' || G.ph === 'result') {
      const K = G.kick, k = clamp(dt / 1.1, 0, 1), endY = K.short ? base + 18 : base - 18 * s;
      const bx = 120 + K.lat * 160 * s * k, by = 128 + (endY - 128) * k - Math.sin(k * Math.PI) * 30, sz = Math.max(1, Math.round(3 - k * 2));
      g.fillStyle = '#7a3e12'; g.fillRect(Math.round(bx) - sz, Math.round(by) - 1, sz * 2, 2);
      if (k >= 1 && G.ph === 'fly') {
        G.ph = 'result'; G.t0 = now; G.res = K.good;
        if (K.good) { G.makes++; G.long = Math.max(G.long, G.dist); } else G.miss++;
        try { if (K.good) SFX.td(); else SFX.bad(); } catch (e) { }
      }
    }
    if (G.ph === 'result') {
      drawText(g, G.res ? "IT'S GOOD!" : G.kick.short ? 'SHORT!' : G.kick.lat < 0 ? 'WIDE LEFT!' : 'WIDE RIGHT!', 120, 70, 2, G.res ? '#62ff8a' : '#ff5a6a', 'center', '#000');
      if (dt > 1.3) {
        if (G.miss >= 3) {
          G.ph = 'done';
          const B = x5Load('x5kick', { long: 0, makes: 0 }); let nb = false;
          if (G.long > B.long) { B.long = G.long; nb = true; } if (G.makes > B.makes) { B.makes = G.makes; nb = true; }
          x5Save('x5kick', B); G.newBest = nb;
        } else { if (G.res) G.dist = Math.min(70, G.dist + 5); newKick(); }
      }
    }
    if (G.ph === 'ready') drawText(g, 'PRESS SPACE OR TAP TO AIM', 120, 96, 1, Math.floor(t * 2) % 2 ? '#ffffff' : '#ffd000', 'center', '#000');
    if (G.ph === 'aim') drawText(g, 'LOCK YOUR AIM', 120, 96, 1, '#ffffff', 'center', '#000');
    if (G.ph === 'power') drawText(g, 'LOCK YOUR POWER', 120, 96, 1, '#ffffff', 'center', '#000');
    if (G.ph === 'done') {
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(30, 50, 180, 50);
      drawText(g, 'CHALLENGE OVER', 120, 56, 2, '#ffd000', 'center');
      drawText(g, `${G.makes} MAKES · LONG ${G.long || 0} YDS${G.newBest ? ' · NEW BEST!' : ''}`, 120, 76, 1, '#ffffff', 'center');
      drawText(g, 'SPACE / TAP TO GO AGAIN', 120, 88, 1, '#7dd8ff', 'center');
    }
    const info = $('#x5kinfo'); if (info) info.textContent = `THIS RUN: ${G.makes} MAKES · LONG ${G.long || 0}`;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// =====================================================================
// 10. LOCAL TWO-PLAYER GAMES
// =====================================================================
function x5TwoModal() {
  const teams = xExTeams();
  const sel = (id, def) => `<select id="${id}">${teams.map(t => `<option value="${t.id}" ${t.id === def ? 'selected' : ''}>${esc(t.city + ' ' + t.name)} (${teamRatings(t).ovr})</option>`).join('')}</select>`;
  modal(`<h2>🎮 2-PLAYER GAME</h2><p class="small muted">Two players, one keyboard. The team with the ball controls the ball carrier; the other player controls a defender (marked with their color). Both players pick plays: the offense picks first, then the defense (no peeking!).</p>
    <div class="two"><div><label style="color:#ffe000">PLAYER 1 · HOME</label>${sel('x5P1', 0)}
      <p class="small"><b>WASD</b> move · <b>SPACE</b> snap / juke / kick · <b>Q</b> sprint · <b>E</b> stiff arm (dive on D) · <b>G</b> spin · <b>1-5</b> throw · SPACE on D switches player</p></div>
    <div><label style="color:#3ad8ff">PLAYER 2 · AWAY</label>${sel('x5P2', 1)}
      <p class="small"><b>ARROWS</b> move · <b>ENTER</b> snap / juke / kick · <b>/</b> sprint · <b>.</b> stiff arm (dive on D) · <b>,</b> spin · <b>6-0</b> throw (6 = receiver 1) · ENTER on D switches player</p></div></div>
    <label>Quarter length</label><select id="x5Q"><option value="120">2 minutes</option><option value="180" selected>3 minutes</option><option value="300">5 minutes</option></select>
    <p class="small muted">2-player games don't count toward your career record or achievements.</p>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button><button class="btn big" data-act="x5TwoGo">KICK OFF ▶</button></div>`, true);
}
function x5StartTwo() {
  const teams = xExTeams(), a = teams[+$('#x5P1').value] || teams[0];
  let b = teams[+$('#x5P2').value] || teams[1]; if (b === a) b = teams.find(t => t !== a);
  const q = +$('#x5Q').value || 180;
  closeModal(); window.LEAGUE = null; SFX.init();
  startMatch({ home: a, away: b, userSide: 'home', qlen: q, difficulty: 0, exhibition: true, two: true, light: 'night',
    homeOff: a.offPB, homeDef: a.defPB, awayOff: b.offPB, awayDef: b.defPB, onEnd: () => showTitle() });
}
const X5_K1 = { w: 'up', s: 'down', a: 'left', d: 'right', ' ': 'act', q: 'sprint', e: 'move', g: 'spin', '1': 't1', '2': 't2', '3': 't3', '4': 't4', '5': 't5' };
const X5_K2 = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'act', '/': 'sprint', '.': 'move', ',': 'spin', '6': 't1', '7': 't2', '8': 't3', '9': 't4', '0': 't5' };
const X5_ENG = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', act: ' ', sprint: 'z', move: 'f', spin: 'Shift', t1: '1', t2: '2', t3: '3', t4: '4', t5: '5' };
const X5D = { up: false, down: false, left: false, right: false, sprint: false };
function x5BallSide() {
  const B = M.ball;
  if (B && B.state === 'held' && B.holder && B.holder.team && M.phase === 'live') return B.holder.team === M.T.home ? 'home' : 'away';
  return M.poss;
}
function x5ClearEngineKeys() { for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'z', ' ', 'f', 'Shift']) KEYS[k] = false; }
function x5KeyEvent(e) {
  if (e._x5syn || (M && M.x87) || !M || !M._loop || !M.x5two || M.paused) return;
  if (x5On('#modal')) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const L1 = X5_K1[k], L2 = X5_K2[e.key];
  const lg = L1 || L2; if (!lg) return;
  const side = L1 ? 'home' : 'away';
  e.stopImmediatePropagation(); e.preventDefault();
  const down = e.type === 'keydown';
  // between plays: either player's action key works for the play-call screen flow (replays, banners)
  const bs = x5BallSide();
  if (side !== M._x5side && M._x5side != null && bs !== M._x5side) { /* possession changed */ }
  if (side === bs || M.phase !== 'live') {
    if (side !== bs && M.phase !== 'live' && lg !== 'act') return; // only the action key passes for the other player between plays
    const ev = new KeyboardEvent(e.type, { key: X5_ENG[lg], repeat: e.repeat, bubbles: true });
    ev._x5syn = true; window.dispatchEvent(ev);
  } else {
    if (['up', 'down', 'left', 'right', 'sprint'].includes(lg)) X5D[lg] = down;
    if (down && !e.repeat && lg === 'act') x5PickDefender(true);
    if (down && !e.repeat && lg === 'move' && M.x5d && M.ball && M.ball.holder && M.ball.holder.team !== M.x5d.team) { try { doDiveTackle(M.x5d, M.ball.holder); } catch (er) { } }
  }
}
window.addEventListener('keydown', x5KeyEvent, true);
window.addEventListener('keyup', x5KeyEvent, true);
window.addEventListener('blur', () => { for (const k in X5D) X5D[k] = false; });
function x5PickDefender(force) {
  if (!M || !M.x5two || !M.play || !M.ball) return;
  const ds = other(x5BallSide()), team = M.T[ds];
  const cur = M.x5d;
  if (!force && cur && cur.team === team && !cur.fall && !cur.eng && M.ents.includes(cur)) return;
  const tgt = M.ball.holder || M.ball;
  let best = null, bd = 1e9;
  for (const e of M.ents) { if (e.team !== team || e.side !== 'def' || e.fall || (force && e === cur)) continue; const d = Math.hypot(e.x - tgt.x, e.y - tgt.y) + (e.eng ? 12 : 0); if (d < bd) { bd = d; best = e; } }
  M.x5d = best || cur;
}
const _x5UpdatePlay = updatePlay;
updatePlay = function (dt) {
  if (M && M.x5two) {
    const bs = x5BallSide();
    if (M._x5side !== bs) { M._x5side = bs; x5ClearEngineKeys(); }
    x5PickDefender(false);
  }
  return _x5UpdatePlay(dt);
};
const _x5DefB = defBehaviour;
defBehaviour = function (e, P) {
  if (M && M.x5two && e === M.x5d && !P.over) {
    let ix = (X5D.right ? 1 : 0) - (X5D.left ? 1 : 0), iy = (X5D.down ? 1 : 0) - (X5D.up ? 1 : 0);
    const d = Math.hypot(ix, iy);
    e.sprinting = X5D.sprint;
    if (d) { e.dvx = ix / d; e.dvy = iy / d; e.mul = 1; if (Math.abs(ix) > 0.3) e.face = Math.sign(ix); return; }
  }
  return _x5DefB(e, P);
};
const _x5DrawPlayer = drawPlayer;
drawPlayer = function (ctx, X, Y, pl, t) {
  if (M && M.x5two && pl && pl.side && pl.team && (pl === M.ctrlEnt || pl === M.x5d) && M.phase === 'live') pl.ring = pl.team === M.T.home ? '#ffe000' : '#3ad8ff';
  return _x5DrawPlayer(ctx, X, Y, pl, t);
};
// play calling: whose turn it is decides userSide()
const _x5UserSide = userSide;
userSide = function () { if (M && M.x5two) return M.x5us || M.poss; return _x5UserSide(); };
const _x5ToPlaycall = toPlaycall;
toPlaycall = function () { if (M && M.x5two) { M.x5stage = null; M.x5us = M.poss; M.x5d = null; } return _x5ToPlaycall(); };
const _x5CallPlay = callPlay;
callPlay = function (choice) {
  if (M && M.x5two && typeof choice === 'object' && choice) {
    if (!M.x5stage) { // offense picked; now the defense picks
      M.x5op = choice; M.lastOp = choice; M.x5stage = 'def'; M.x5us = other(M.poss);
      try { GameUI.hidePlaycall(); } catch (e) { }
      M.x5pass = true; GameUI.showPlaycall(); return;
    }
    M.x5stage = null; M.x5us = M.poss;
    try { GameUI.hidePlaycall(); } catch (e) { }
    return setupPlay(M.x5op, choice);
  }
  if (M && M.x5two) { M.x5stage = null; M.x5us = M.poss; }
  return _x5CallPlay(choice);
};
const _x5ShowPC = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  _x5ShowPC.apply(this, arguments);
  try {
    const pc = $('#pc'); if (!pc || !M) return;
    if (M.x5two) {
      const us = userSide(), n = us === 'home' ? 1 : 2, off = M.poss === us;
      pc.insertAdjacentHTML('afterbegin', `<div class="x5who p${n}">PLAYER ${n} · ${esc(M.T[us].team.abbr)} — PICK YOUR ${off ? 'OFFENSIVE' : 'DEFENSIVE'} PLAY${off ? '' : ' (PLAYER ' + (3 - n) + ', LOOK AWAY!)'}</div>`);
    }
    if (M.rec && M.rec.frames && M.rec.frames.length > 12 && !M.x5two) {
      const bt = pc.querySelector('.pc-btns');
      if (bt && !bt.querySelector('[data-act="x5Replay"]')) bt.insertAdjacentHTML('afterbegin', '<button class="btn" data-act="x5Replay" title="Rewatch the last play (R)">▶ REPLAY (R)</button>');
    }
  } catch (e) { }
};
window.addEventListener('keydown', (e) => {
  if (e._x5syn || !(e.key === 'r' || e.key === 'R') || e.repeat) return;
  if (x5CanReplay() && !x5On('#modal')) { e.stopImmediatePropagation(); e.preventDefault(); x5ManualReplay(); }
}, true);

// =====================================================================
// buttons, title menu, help, styles
// =====================================================================
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, d = b.dataset;
  const acts = {
    x5Replay: () => x5ManualReplay(),
    x5Celeb: () => {
      const f = findPlayer(+d.id); if (!f || !f.t || f.t.id !== LEAGUE.user) return;
      const ok = X5_CELEB.filter(c => x5CelebOk(f.p, c[0])).map(c => c[0]);
      const i = ok.indexOf(f.p.celeb || 'auto');
      f.p.celeb = ok[((i < 0 ? 0 : i) + +d.d + ok.length) % ok.length];
      try { saveLeague(); } catch (e) { }
      x4MountCard(f.p, f.t);
    },
    x5Paper: () => x5ShowPaper(+d.i || 0),
    x5Papers: () => x5PapersModal(),
    x5Combine: () => x5CombineModal('ALL'),
    x5CbPos: () => x5CombineModal(d.pos),
    x5CbWatch: () => x5CombineWatch(+d.id),
    x5CbBack: () => x5CombineModal(),
    x5Create: () => x5CreateModal(),
    x5CreateGo: () => x5CreateGo(),
    x5Drill: () => x5DrillModal(),
    x5DrillGo: () => x5StartDrill(+(($('#x5DrT') || {}).value || -1)),
    x5DrillRetry: () => { try { stopMatch(); } catch (e) { } $('#final') && $('#final').classList.remove('on'); x5StartDrill(window._x5DrLast != null ? window._x5DrLast : -1); },
    x5Kick: () => x5KickModal(),
    x5Two: () => x5TwoModal(),
    x5Arcade: () => x5ArcadeModal(),
    x5TwoGo: () => x5StartTwo(),
  };
  if (acts[a]) { ev.stopPropagation(); ev.preventDefault(); acts[a](); }
}, true);
// title menu, regrouped: franchise on top, then play modes, then the arcade, then small utility buttons
function x5ArcadeModal() {
  const dr = x5Load('x5drill', { best: 0 }), kk = x5Load('x5kick', { long: 0 });
  const card = (act, icon, name, desc, best) => `<button class="x5arc" data-act="${act}"><span class="x5ai">${icon}</span><b>${name}</b><small>${desc}</small>${best ? `<em>${best}</em>` : ''}</button>`;
  modal(`<h2>ARCADE</h2><p class="small muted">Quick-hit modes. Nothing here touches your franchise.</p>
    <div class="x5arcs">
      ${card('xScen', '🎬', 'SCENARIOS', 'Drop into the last minutes of a big game. Earn up to 3 stars.')}
      ${card('x5Drill', '⏱', 'TWO-MINUTE DRILL', 'Down 4-6, 2:00 left. Win fast for a high score.', dr.best ? 'BEST ' + dr.best.toLocaleString() : '')}
      ${card('x5Kick', '🏈', 'KICKING CHALLENGE', 'Longer and longer field goals in the wind. 3 misses and out.', kk.long ? 'LONG ' + kk.long + ' YDS' : '')}
    </div><div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
(function () {
  const menu = document.querySelector('#title .menu'); if (!menu) return;
  const grab = (act) => menu.querySelector(`[data-act="${act}"]`);
  const cont = $('#btnContinue'), fr = grab('franchise'), quick = grab('xQuick'), ex = grab('exhibition'), daily = $('#btnDaily'), prac = grab('xPractice');
  const util = [['saves', 'SAVES'], ['xTrophy', 'TROPHIES'], ['xBrowse', 'TEAMS'], ['help', 'HOW TO PLAY'], ['settings', 'SETTINGS']].map(([a, n]) => `<button class="btn sm" data-act="${a}">${n}</button>`).join('');
  menu.innerHTML = '';
  menu.classList.add('x5menu');
  const row = (cls, ...els) => { const d = document.createElement('div'); d.className = cls; els.forEach(e => e && d.appendChild(e)); menu.appendChild(d); return d; };
  const mk = (act, txt) => { const b = document.createElement('button'); b.className = 'btn'; b.dataset.act = act; b.textContent = txt; return b; };
  row('x5big', cont, fr);
  if (quick) quick.textContent = 'QUICK PLAY';
  row('x5row3', quick, ex, mk('x5Two', '2-PLAYER'));
  if (daily) daily.textContent = 'DAILY CHALLENGE';
  row('x5row3', daily, mk('x5Arcade', 'ARCADE MODES'), prac);
  const u = row('x5util'); u.innerHTML = util;
})();
(function () {
  TIPS.push(
    'TIP: Press R on the play-call screen to rewatch the last play. ◀ ▶ scrub, ▼ slow-mo.',
    'TIP: Pick a touchdown celebration for each of your players on their face card. Stars unlock the Robot and the Backflip.',
    'TIP: The Gazette comes out every week in franchise mode. Check the trade rumors.',
    'TIP: Build a jumbotron, fireworks and a bigger upper deck in the OWNER & FANS tab.',
    'TIP: Close games, playoff losses and trash talk heat up rivalries. Hot rivalries are loud.',
  );
})();
const _x5Help = showHelp;
showHelp = function () {
  _x5Help();
  const h = $('#modal .help'); if (!h) return;
  h.insertAdjacentHTML('afterbegin', `<h3>NEWEST UPDATE</h3>
  <p><b>Instant replay:</b> on the play-call screen press <b>R</b> (or the REPLAY button) to rewatch the last play. During any replay hold ◀ to rewind, ▶ to fast-forward, tap ▼ for slow motion, SPACE to skip.</p>
  <p><b>TD celebrations:</b> open one of your players and pick his celebration on his face card. The Robot unlocks at 80 OVR, the Backflip at 85 (or after an All-Pro season).</p>
  <p><b>The Gazette:</b> a newspaper after every franchise week: headline, player of the week, scores and trade rumors. Back issues from the HOME tab.</p>
  <p><b>Record book & Hall of Fame:</b> single-game and team records join the season and career books. Hall of Famers get face cards.</p>
  <p><b>Rivalry meter:</b> close games, playoff losses and trash talk heat up a rivalry (see Game Day and team pages). Hot rivalries bring a louder crowd and bigger morale swings.</p>
  <p><b>Scouting combine:</b> from the draft board, watch prospects run the 40, bench, jump and do the 3-cone.</p>
  <p><b>Create a team:</b> on the new-franchise team screen, build your own expansion team.</p>
  <p><b>Stadium:</b> new JUMBOTRON and PYROTECHNICS upgrades, and expanded seating now adds a visible upper deck in home games.</p>
  <p><b>Arcade:</b> TWO-MINUTE DRILL (score points by winning fast), KICKING CHALLENGE and 2-PLAYER GAMES on one keyboard, from the title screen.</p>
  <p><b>Settings:</b> CRT filter and Extra Effects can now be changed any time, even mid-season.</p>`);
};
(function x5Css() {
  const s = document.createElement('style');
  s.textContent = `
  .x5paper{background:#efe6cf;color:#1c1712;padding:14px 16px;border:3px solid #1c1712;box-shadow:6px 6px 0 #0008;font-family:inherit}
  .x5paper h3{color:#1c1712;border-bottom:2px solid #1c1712;margin:10px 0 6px;font-size:10px}
  .x5paper p{color:#2a241c}
  .x5mast{text-align:center;border-bottom:4px double #1c1712;padding-bottom:6px}
  .x5mast h1{margin:4px 0;font-size:20px;letter-spacing:1px;color:#1c1712}
  .x5mast small{font-size:8px;color:#5a4e3c}
  .x5head{font-size:16px;line-height:1.25;margin:10px 0 4px;color:#1c1712;text-align:center}
  .x5sub{text-align:center;font-size:9px}
  .x5cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .x5pow{display:flex;gap:10px;align-items:center}
  .x5pow canvas{width:80px;height:88px;image-rendering:auto;border:2px solid #1c1712}
  .x5pow b{display:block;font-size:10px}.x5pow small{font-size:8px;color:#5a4e3c}
  .x5rum{font-size:9px;line-height:1.5}
  .x5scores p{margin:2px 0;font-size:9px}.x5scores i{color:#8a7a5a;font-style:normal}.x5mine{font-weight:bold;background:#ffd00055}
  .x5paper .btn{margin-top:10px}
  .x5gaz{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#efe6cf;color:#1c1712;border-color:#1c1712}
  .x5gaz small{display:block;color:#5a4e3c;font-size:8px}.x5gaz b{color:#1c1712}
  .x5issues{display:grid;gap:6px}
  .x5heat{margin:6px 0}.x5heat small{display:block;opacity:.75}.x5heat .gauge{margin:3px 0}
  .x5hof{display:flex;flex-direction:column;align-items:flex-start}
  .x5hofc{width:64px;height:70px;image-rendering:auto;border:2px solid #000;margin-bottom:4px}
  .x5cbbar{display:flex;align-items:center;gap:10px;margin:0 0 8px}
  #x5cbc{width:100%;max-width:600px;aspect-ratio:240/110;image-rendering:pixelated;display:block;margin:8px auto;border:2px solid #000}
  .x5create{display:flex;align-items:center;gap:12px;margin:6px 0 14px}
  .x5cprev{display:flex;flex-direction:column;align-items:center;gap:8px}
  .x5cprev canvas{width:72px;height:90px;image-rendering:pixelated;background:#2f7a2f;border:2px solid #000}
  .x5cprev{flex-direction:row;flex-wrap:wrap;justify-content:center}
  .x5chip{display:inline-block;padding:4px 6px;border:2px solid;margin-right:6px;font-weight:bold}
  #x5kc{width:100%;max-width:600px;aspect-ratio:240/150;image-rendering:pixelated;display:block;margin:8px auto;border:2px solid #000;cursor:pointer;touch-action:none}
  .x5kstat{display:flex;justify-content:space-between;font-size:9px;max-width:600px;margin:0 auto}
  .x5who{padding:8px;margin-bottom:8px;text-align:center;font-weight:bold;border:2px solid}
  .x5who.p1{color:#ffe000;border-color:#ffe000}.x5who.p2{color:#3ad8ff;border-color:#3ad8ff}
  .x5menu{gap:10px;width:min(440px,92vw);min-width:0}
  .x5menu .x5big{display:flex;flex-direction:column;gap:10px}
  .x5menu .x5big .btn{font-size:13px;padding:14px}
  .x5menu .x5row3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .x5menu .x5row3 .btn{font-size:8px;padding:12px 2px;line-height:1.3;white-space:nowrap}
  .x5menu .x5util{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:4px}
  .x5menu .x5util .btn{font-size:7px;padding:7px 2px;background:#1b1733;color:#ffd000;border-color:#ffd000;box-shadow:0 3px 0 #000}
  .x5arcs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:10px 0}
  .x5arc{display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 8px;background:var(--panel,#1b1733);border:2px solid var(--line,#3a3656);color:inherit;font-family:inherit;cursor:pointer;text-align:center}
  .x5arc:hover{border-color:#ffd000}
  .x5ai{font-size:26px}.x5arc b{font-size:10px;color:#ffd000}.x5arc small{font-size:8px;opacity:.8;line-height:1.5}.x5arc em{font-style:normal;font-size:8px;color:#62ff8a}
  @media (max-width:640px){.x5cols{grid-template-columns:1fr}.x5arcs{grid-template-columns:1fr}.x5menu .x5util{grid-template-columns:repeat(3,1fr)}}
  `;
  document.head.appendChild(s);
})();
