// =====================================================================
// extras70: Phase B6, arcade: small fields and big rules
// - BACKYARD 7s: 7 a side, no punts or field goals, every drive from the 25, first to 35
// - TUG OF WAR: one play each, alternating from the spot; every 5 sets both end zones grow 10 yards; first score wins
// - 3 TRIES FOR 20: 1st and 20 with 3 downs, each first down is worth 2, an interception ends the run
// - CODES on the arcade screen: 200 big heads, 111 tournament rules, 404 no punts (never in ranked games)
// - BADGES: 5 tiers per arcade card
// - ALBUM: one card for each first-time feat; repeats add nothing
// - board posts fall back to this device (x69Post)
// =====================================================================
'use strict';
const X70_CARDS = {
  backyard7: { n: 'BACKYARD 7s', d: '7 a side. No punts, no field goals. Every drive from the 25. First to 35.', tiers: [1, 3, 5, 8, 12], unit: 'WINS' },
  tugofwar: { n: 'TUG OF WAR', d: 'One play each, from where the ball stops. Every 5 sets the end zones grow 10 yards. First score wins.', tiers: [1, 3, 6, 10, 15], unit: 'WINS' },
  three20: { n: '3 TRIES FOR 20', d: '1st and 20, three downs. Every first down is worth 2. An interception ends the run.', tiers: [10, 20, 30, 45, 60], unit: 'PTS' },
};
const X70_TIER_N = ['NONE', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND'];
function x70Mode() { const o = M && M.opts; return (o && o.x70) || null; }
function x70Rec(card) { return x5Load('x70' + card, { best: 0, plays: 0, wins: 0 }); }
function x70Badge(card) {
  const C = X70_CARDS[card] || (card === 'rz' ? { tiers: [21, 35, 49, 63, 77] } : card === 'hail' ? { tiers: [1, 3, 5, 8, 12] } : null); if (!C) return 0;
  const R = card === 'rz' ? x5Load('x20rz', { best: 0 }) : card === 'hail' ? x5Load('x20hail', { best: 0 }) : x70Rec(card);
  const v = C.unit === 'WINS' ? (R.wins || 0) : (R.best || 0);
  let t = 0; for (const x of C.tiers) if (v >= x) t++;
  return t;
}
function x70NextTxt(card) {
  const C = X70_CARDS[card]; if (!C) return '';
  const t = x70Badge(card); if (t >= 5) return 'DIAMOND';
  return `NEXT: ${C.tiers[t]} ${C.unit} ▶ ${X70_TIER_N[t + 1]}`;
}

// ---------------------------------------------------------------------
// starting a card
// ---------------------------------------------------------------------
function x70Start(card, tid) {
  const teams = xExTeams(), u = tid >= 0 && teams[tid] ? teams[tid] : pick(teams);
  let o = pick(teams); while (o === u) o = pick(teams);
  const base = { home: u, away: o, userSide: 'home', qlen: 180, difficulty: 0, exhibition: true, x70: card, light: 'day',
    homeOff: u.offPB, homeDef: u.defPB, awayOff: o.offPB, awayDef: o.defPB, onEnd: () => { showTitle(); setTimeout(x5ArcadeModal, 150); } };
  if (card === 'backyard7') Object.assign(base, { x67rule: 'backyard', firstTo: 35, arcadeRanked: true, light: 'dusk' });
  if (card === 'tugofwar') Object.assign(base, { firstTo: 1, scenario: { id: 'x70tug', n: 'TUG OF WAR', d: 'One play each. First score wins.', side: 'off', us: 0, them: 0, qtr: 1, clock: 900, los: 50, togo: 10, to: 0 } });
  if (card === 'three20') Object.assign(base, { scenario: { id: 'x70three20', n: '3 TRIES FOR 20', d: 'Every first down is worth 2. Do not throw a pick.', side: 'off', us: 0, them: 0, qtr: 4, clock: 300, los: 25, togo: 20, to: 2 } });
  window._x70Last = { card, tid };
  try { closeModal(); } catch (e) { }
  window.LEAGUE = null; SFX.init();
  startMatch(base);
}

// ---------------------------------------------------------------------
// BACKYARD 7s: 7 players a side, no punts or field goals
// ---------------------------------------------------------------------
function x70Trim(P) {
  const off = M.ents.filter(e => e.side === 'off'), def = M.ents.filter(e => e.side === 'def'), gone = new Set();
  const keepOff = new Set([P.qb, P.runner, P.target].filter(Boolean));
  const ol = (P.ol || []).slice(); if (ol.length >= 5) { gone.add(ol[0]); gone.add(ol[4]); }
  for (const s of (P.skills || []).slice().reverse()) { if ([...gone].filter(x => x.side === 'off').length >= off.length - 7) break; if (!keepOff.has(s) && s.role !== 'runner') gone.add(s); }
  const dOrder = def.slice().sort((a, b) => (a.pos === 'DL' ? 0 : a.pos === 'LB' ? 1 : 2) - (b.pos === 'DL' ? 0 : b.pos === 'LB' ? 1 : 2));
  let dn = 0; for (const e of dOrder) { if (dn >= def.length - 7) break; if (e.pos === 'DL' && dOrder.filter(x => x.pos === 'DL' && !gone.has(x)).length <= 2) continue; gone.add(e); dn++; }
  for (const e of def) { if (def.length - [...gone].filter(x => x.side === 'def').length <= 7) break; if (!gone.has(e)) gone.add(e); }
  if (!gone.size) return;
  M.ents = M.ents.filter(e => !gone.has(e));
  const sub = side => M.ents.find(e => e.side === side);
  for (const k of Object.keys(P)) {
    const v = P[k];
    if (Array.isArray(v)) P[k] = v.filter(x => !gone.has(x) && !(x && typeof x === 'object' && !x.side && Object.values(x).some(y => gone.has(y))));
    else if (gone.has(v)) P[k] = sub(v.side);
  }
  for (const e of M.ents) for (const k of Object.keys(e)) { const v = e[k]; if (v && typeof v === 'object' && gone.has(v)) e[k] = sub(v.side) || null; }
  M.x70trimmed = gone.size;
}
const _x70Setup = setupPlay;
setupPlay = function (op, dp) {
  const r = _x70Setup.apply(this, arguments);
  try { if (x70Mode() === 'backyard7' && M.play && M.ents) x70Trim(M.play); } catch (e) { console.warn('x70 trim', e); }
  return r;
};
function x70NoKicks() { return x70Mode() === 'backyard7' || x70Code('nopunt'); }
const _x70Kick = startKick;
startKick = function (kind) {
  if ((kind === 'punt' || kind === 'fg') && x70NoKicks() && !(kind === 'fg' && x70Mode() !== 'backyard7')) {
    if (offC().isUser) { M.fourthGo = true; queueBanner(x70Mode() === 'backyard7' ? 'BACKYARD RULES' : 'CODE 404', 'NO ' + (kind === 'punt' ? 'PUNTS' : 'FIELD GOALS') + ': GO FOR IT', 1.2, '#ff9a3c'); queueBanner(null, null, 0, null, () => GameUI.showPlaycall()); return; }
    return callPlay(cpuOffPlay());
  }
  return _x70Kick.apply(this, arguments);
};
const _x70Fourth = cpuFourthDown;
cpuFourthDown = function () { if (x70NoKicks()) return 'go'; return _x70Fourth.apply(this, arguments); };

// ---------------------------------------------------------------------
// TUG OF WAR: alternate every play, end zones grow
// ---------------------------------------------------------------------
function x70Ez() { return M && M.x70sets ? Math.floor(M.x70sets / 5) * 10 : 0; }
const _x70Core = finishPlayCore;
finishPlayCore = function () {
  const m = x70Mode(); let o = null, s0 = null, down0 = 0;
  try {
    if (m) {
      o = M.poss; s0 = M.score[o]; down0 = M.down;
      const r = M.play && M.play.result;
      if (m === 'tugofwar' && r && r.spot != null && !M.play.turnover && r.kind !== 'td' && r.kind !== 'deftd' && r.kind !== 'safety' && r.spot >= 100 - x70Ez()) r.kind = 'td';
    }
  } catch (e) { }
  const ret = _x70Core.apply(this, arguments);
  try {
    if (m === 'tugofwar' && M.phase !== 'final' && M.score[o] === s0 && M.poss === o && !M.twoPt) {
      M.x70sets = (M.x70sets || 0) + 0.5;
      if (M.x70sets % 5 === 0) queueBanner('THE END ZONES GROW', `NOW ${x70Ez()} YARDS DEEP`, 1.2, '#ff9a3c');
      changePoss(clamp(100 - M.los, 1, 99));
    }
    if (m === 'three20' && M.phase !== 'final' && M.poss === userSide() && M.down === 1 && down0 >= 1 && M.score[o] === s0 && !(M.play && M.play.turnover)) {
      const us = userSide(); M.score[us] += 2; M.togo = Math.min(20, 100 - M.los);
      queueBanner('FIRST DOWN +2', `${M.score[us]} POINTS`, 1, '#7dff7d');
    }
  } catch (e) { console.warn('x70 core', e); }
  return ret;
};

// ---------------------------------------------------------------------
// 3 TRIES FOR 20
// ---------------------------------------------------------------------
function x70Reset20(title, col) {
  const us = userSide();
  M.poss = us; M.los = 25; M.down = 1; M.togo = 20; M.ballY = MID_Y; M.twoPt = null;
  M.phase = 'post'; M.ents = []; M.ball = null; M.play = null;
  if (title) queueBanner(title, `${M.score[us]} POINTS`, 1.2, col || '#ffd000');
  queueBanner(null, null, 0, null, () => { if (M.clock <= 0) endGame(); else toPlaycall(); });
}
const _x70ToPC = toPlaycall;
toPlaycall = function () {
  try {
    if (x70Mode() === 'three20' && M.phase !== 'final' && M.poss === userSide() && M.down >= 4) return x70Reset20('OUT OF TRIES', '#9a9ab0');
    if (x70Mode() === 'three20' && M.down === 1 && M.togo === 10 && M.poss === userSide()) M.togo = Math.min(20, 100 - M.los);
  } catch (e) { }
  return _x70ToPC.apply(this, arguments);
};
const _x70Poss = changePoss;
changePoss = function () {
  const m = x70Mode(), P = M && M.play;
  const r = _x70Poss.apply(this, arguments);
  try {
    if (m === 'three20' && M.phase !== 'final') {
      if (P && P.turnover === 'int') { M.x70ended = 'int'; M.bannerQ = []; queueBanner('INTERCEPTED', 'THE RUN IS OVER', 1.4, '#ff4f6d', () => endGame()); }
      else if (M.poss !== userSide()) { M.bannerQ = []; x70Reset20('NEW SET', '#9a9ab0'); }
    }
  } catch (e) { console.warn('x70 poss', e); }
  return r;
};
const _x70Pat = patThenKick;
patThenKick = function (scorer) {
  try { if (x70Mode() === 'three20') { if (scorer === userSide()) { M.score[scorer] += 1; return x70Reset20('TOUCHDOWN! +7', '#ffd000'); } M.x70ended = 'int'; return endGame(); } } catch (e) { }
  return _x70Pat.apply(this, arguments);
};
const _x70After = afterScore;
afterScore = function () {
  try { if (x70Mode() === 'three20' && M.phase !== 'final') return x70Reset20('FIELD GOAL +3'); } catch (e) { }
  return _x70After.apply(this, arguments);
};
const _x70CheckQ = checkQuarter;
checkQuarter = function () {
  if (x70Mode() === 'three20' && M.clock <= 0 && M.phase !== 'final') { endGame(); return true; }
  return _x70CheckQ.apply(this, arguments);
};

// ---------------------------------------------------------------------
// CODES: 200 big heads, 111 tournament rules, 404 no punts
// ---------------------------------------------------------------------
const X70_CODES = { '200': 'bighead', '111': 'tourney', '404': 'nopunt' };
const X70_CODE_N = { bighead: 'BIG HEADS', tourney: 'TOURNAMENT RULES', nopunt: 'NO PUNTS' };
window.X70_ON = window.X70_ON || {};
function x70EnterCode(code) {
  const k = X70_CODES[String(code).replace(/\D/g, '')]; if (!k) return null;
  X70_ON[k] = !X70_ON[k];
  try { const f = x5Load('x70codes', []); if (!f.includes(k)) { f.push(k); x5Save('x70codes', f); } } catch (e) { }
  return k;
}
function x70Code(k) { return !!(M && M.x70codes && M.x70codes[k]); }
const _x70Start = startMatch;
startMatch = function (opts) {
  try { if (opts && X70_ON.tourney && !(opts.daily || opts.arcadeRanked || opts.scenario || opts.cup || opts.tourney || opts.x16cup || opts.ranked)) opts.x68tourney = true; } catch (e) { }
  const r = _x70Start.apply(this, arguments);
  try {
    const ranked = x60IsRanked() || !!(M.opts && (M.opts.scenario || M.opts.x16cup));
    M.x70codes = {};
    if (!ranked) for (const k in X70_ON) if (X70_ON[k]) M.x70codes[k] = true;
    const on = Object.keys(M.x70codes);
    if (on.length) M.alerts.push({ txt: 'CODES ON: ' + on.map(k => X70_CODE_N[k]).join(', '), good: true });
  } catch (e) { console.warn('x70 codes', e); }
  return r;
};
const _x70Draw = drawPlayer;
drawPlayer = function (ctx, X, Y, pl, t) {
  if (M && M.x70codes && M.x70codes.bighead && pl && pl.side) pl.x70big = true;
  return _x70Draw.apply(this, arguments);
};

// ---------------------------------------------------------------------
// ALBUM: one card per first-time feat
// ---------------------------------------------------------------------
const X70_ALBUM = [
  ['long90', 'THE LONG HAUL', 'A 90+ yard touchdown'], ['pick6', 'HOUSE CALL', 'Return an interception for a touchdown'], ['fg55', 'BIG LEG', 'Make a 55+ yard field goal'],
  ['sack3', 'QB HUNTER', '3 sacks in one game'], ['shutout', 'BRICK WALL', 'Win without allowing a point'], ['fifty', 'HALF A HUNDRED', 'Score 50 points in a game'],
  ['tug', 'ANCHOR', 'Win TUG OF WAR'], ['yard7', 'BACKYARD LEGEND', 'Win BACKYARD 7s'], ['t20', 'MOVING THE CHAINS', 'Score 20 in 3 TRIES FOR 20'],
  ['comeback', 'NEVER OUT', 'Win after trailing by 14'], ['kr', 'SPECIAL DELIVERY', 'Return a kick for a touchdown'], ['code', 'INSIDER', 'Play a game with a code on'],
];
function x70Album() { try { const v = LS.get('pg_x70album'); return v ? (typeof v === 'string' ? JSON.parse(v) : v) : {}; } catch (e) { return {}; } }
function x70Feat(id) {
  if (!X70_ALBUM.some(c => c[0] === id)) return false;
  const A = x70Album(); if (A[id]) return false;
  A[id] = Date.now(); try { LS.set('pg_x70album', JSON.stringify(A)); } catch (e) { }
  const c = X70_ALBUM.find(x => x[0] === id);
  try { queueBanner('NEW ALBUM CARD', c[1], 1.6, '#ffd000'); } catch (e) { }
  return true;
}
function x70FeatsOk() { return !!(M && M.opts && !M.opts.practice && !M.x5two && !M.watch); }
const _x70Core2 = finishPlayCore;
finishPlayCore = function () {
  let info = null;
  try { if (x70FeatsOk() && M.play && M.play.result) info = { o: M.poss, los: M.los, r: M.play.result, P: M.play, s: { home: M.score.home, away: M.score.away } }; } catch (e) { }
  const ret = _x70Core2.apply(this, arguments);
  try {
    if (info) {
      const us = userSide(), them = other(us);
      if (info.r.kind === 'td' && info.o === us && M.score[us] - info.s[us] >= 6 && (info.r.spot != null ? info.r.spot : 100) - info.los >= 90) x70Feat('long90');
      if (info.r.kind === 'deftd' && info.o === them && M.score[us] - info.s[us] >= 6) x70Feat(info.P.turnover === 'int' ? 'pick6' : info.P.kick ? 'kr' : 'pick6');
    }
  } catch (e) { }
  return ret;
};
const _x70End = endGame;
endGame = function () {
  try {
    const m = x70Mode();
    if (M && !M._x70done) {
      M._x70done = true;
      const us = userSide(), them = other(us), su = M.score[us], st = M.score[them], won = su > st;
      if (x70FeatsOk()) {
        if (won && st === 0) x70Feat('shutout');
        if (su >= 50) x70Feat('fifty');
        if (Object.keys(M.x70codes || {}).length) x70Feat('code');
        const sk = Object.values(M.stats || {}).filter(s => s.p && M.pside && M.pside[s.p.id] === us).reduce((a, s) => a + (s.sack || 0), 0);
        if (sk >= 3) x70Feat('sack3');
      }
      if (m) {
        const R = x70Rec(m); R.plays++;
        const score = m === 'three20' ? su : won ? 1 : 0;
        if (won) R.wins = (R.wins || 0) + 1;
        M.x70new = score > (R.best || 0); if (M.x70new) R.best = score;
        x5Save('x70' + m, R);
        M.x70res = { card: m, score, won, best: R.best, wins: R.wins || 0 };
        if (m === 'tugofwar' && won) x70Feat('tug');
        if (m === 'backyard7' && won) x70Feat('yard7');
        if (m === 'three20' && su >= 20) x70Feat('t20');
        const post = m === 'three20' ? score : (R.wins || 0); // win modes rank by total wins
        if (post > 0) x70Post(m, post);
      }
    }
  } catch (e) { console.warn('x70 end', e); }
  return _x70End.apply(this, arguments);
};
function x70Post(card, score) { return x69Post('arcade', { mode: card, score: Math.round(score), day: (typeof xToday === 'function' ? xToday() : '') }); }

// ---------------------------------------------------------------------
// screens: the arcade hub gets the new cards, the album and the code box
// ---------------------------------------------------------------------
const _x70Hub = x5ArcadeModal;
x5ArcadeModal = function () {
  const r = _x70Hub.apply(this, arguments);
  try {
    const grid = document.querySelector('#modal .x20grid');
    if (grid && !document.querySelector('.x70sec')) {
      const tierOf = c => { const t = x70Badge(c); return t ? `<em class="x70t${t}">${X70_TIER_N[t]}</em>` : ''; };
      const cards = Object.entries(X70_CARDS).map(([k, c]) => `<button class="x5arc x20arc" data-act="x70Card" data-k="${k}"><span class="x20ic">${k === 'backyard7' ? '7' : k === 'tugofwar' ? '◀▶' : '20'}</span><b>${c.n} <i class="x20new">NEW</i></b><small>${esc(c.d)}</small>${tierOf(k)}<em>${esc(x70NextTxt(k))}</em></button>`).join('');
      const got = Object.keys(x70Album()).length;
      grid.insertAdjacentHTML('beforebegin', `<h3 class="x20sec x70sec">SMALL FIELDS, BIG RULES</h3><div class="x5arcs x20grid x20g4">${cards}
        <button class="x5arc x20arc" data-act="x70AlbumOpen"><span class="x20ic">★</span><b>ALBUM</b><small>A card for every first-time feat.</small><em>${got}/${X70_ALBUM.length}</em></button></div>
        <div class="center x70codebox"><label class="small">CODE <input id="x70code" maxlength="3" size="4" inputmode="numeric"></label> <button class="btn xs" data-act="x70Code">ENTER</button>
        <span class="small muted">${Object.keys(X70_ON).filter(k => X70_ON[k]).map(k => X70_CODE_N[k]).join(', ') || 'no codes on'} · codes never work in ranked games</span></div>`);
    }
  } catch (e) { console.warn('x70 hub', e); }
  return r;
};
function x70AlbumModal() {
  const A = x70Album();
  modal(`<h2>ALBUM</h2><p class="small muted">${Object.keys(A).length}/${X70_ALBUM.length} cards. Each one is earned once, the first time you pull it off.</p>
    <div class="achgrid">${X70_ALBUM.map(([id, n, d]) => `<div class="ach ${A[id] ? 'on' : ''}"><b>${A[id] ? '★' : '?'} ${n}</b><small>${esc(d)}${A[id] ? ' · ' + new Date(A[id]).toLocaleDateString() : ''}</small></div>`).join('')}</div>
    <div class="center"><button class="btn" data-act="x5Arcade">◀ ARCADE</button></div>`, true);
}
function x70CardModal(k) {
  const C = X70_CARDS[k], R = x70Rec(k), teams = xExTeams(), t = x70Badge(k);
  modal(`<h2>${C.n}</h2><p class="small muted">${esc(C.d)}</p>
    <div class="awcard"><div><b>BEST</b>${R.best || '-'}</div><div><b>WINS</b>${R.wins || 0}</div><div><b>PLAYED</b>${R.plays || 0}</div><div><b>BADGE</b>${X70_TIER_N[t]}</div></div>
    <p class="small center">${esc(x70NextTxt(k))}</p>
    <label>Your team</label><select id="x70T"><option value="-1">Random team</option>${teams.map(x => `<option value="${x.id}">${esc(x.city + ' ' + x.name)}</option>`).join('')}</select>
    <div class="center"><button class="btn" data-act="x5Arcade">◀ ARCADE</button><button class="btn big" data-act="x70Go" data-k="${k}">START ▶</button></div>`, true);
}
const _x70Final = xRefreshFinal;
xRefreshFinal = function () {
  _x70Final.apply(this, arguments);
  try {
    const R = M && M.x70res, box = document.querySelector('#final .mbox'); if (!R || !box || box.querySelector('.x70res')) return;
    const C = X70_CARDS[R.card];
    const txt = R.card === 'three20' ? `${C.n}: ${R.score} POINTS${M.x70new ? ' · NEW BEST!' : ' · BEST ' + R.best}` : `${C.n}: ${R.won ? 'WIN' : 'LOSS'} · ${R.wins} WINS`;
    box.querySelector('h2').insertAdjacentHTML('afterend', `<p class="center x70res ${R.won || R.score ? 'pos' : 'neg'}">${esc(txt)}<br><small>${esc(x70NextTxt(R.card))}</small></p>`);
    const c = box.querySelector('.center'); if (c && !c.querySelector('[data-act="x70Again"]')) c.insertAdjacentHTML('afterbegin', '<button class="btn" data-act="x70Again">↻ TRY AGAIN</button>');
  } catch (e) { }
};
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('[data-act^="x70"]'); if (!b) return;
  e.stopPropagation();
  const a = b.dataset.act;
  if (a === 'x70Card') x70CardModal(b.dataset.k);
  else if (a === 'x70Go') x70Start(b.dataset.k, +((document.querySelector('#x70T') || {}).value || -1));
  else if (a === 'x70AlbumOpen') x70AlbumModal();
  else if (a === 'x70Again' && window._x70Last) { try { document.querySelector('#final').classList.remove('on'); } catch (er) { } x70Start(window._x70Last.card, window._x70Last.tid); }
  else if (a === 'x70Code') { const k = x70EnterCode((document.querySelector('#x70code') || {}).value || ''); toast(k ? `${X70_CODE_N[k]} ${X70_ON[k] ? 'ON' : 'OFF'}` : 'Nothing happens.'); x5ArcadeModal(); }
}, true);
(function () {
  const st = document.createElement('style');
  st.textContent = '.x70t1{color:#cd7f32}.x70t2{color:#c0c0c0}.x70t3{color:#ffd000}.x70t4{color:#7fe3ff}.x70t5{color:#b9f2ff}.x70codebox{margin:6px 0}';
  document.head.appendChild(st);
})();
