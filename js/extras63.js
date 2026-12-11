// =====================================================================
// extras63: Phase A4, weather, stadiums, crowds and celebrations
// - wind is the big weather lever: above 20 mph long kicks and passes get much harder, runs don't
// - a stadium signature for every team: dome or open, grass or turf, deck shape, crowd colours.
//   Domes never get weather.
// - fog and heat games; teams used to their climate handle it a little better
// - a pro crowd meter for home games (a smaller edge than college), with a little shake when it's loud
// - group TD celebrations, THE LEAP, snow angels, sack flexes and pick-six poses
// - the COOLER DUMP after a title or clinching win
// - pregame rituals, a fight song for every team, the score horn, 3rd-down claps and DE-FENSE stomps,
//   groans and hushes, all through a sound guard so nothing repeats too often
// - night-game camera flashes, playoff WIN OR GO HOME card and winner-colour confetti
// =====================================================================
'use strict';
function x63Hash(s) { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function x63Key(team) { return team ? (team.abbr || '') + ':' + (team.id != null ? team.id : team.name || '') : '?'; }

// ---------------------------------------------------------------------
// stadiums and climate
// ---------------------------------------------------------------------
const X63_WARM = ['MIA', 'ORL', 'TPA', 'JAX', 'HOU', 'SA', 'SAT', 'AUS', 'DAL', 'PHX', 'LV', 'LA', 'SD', 'HON', 'NO', 'ATL', 'MEM', 'ELP', 'OKC'];
function x63Stadium(team) {
  if (!team) return { dome: false, turf: false, endArt: 'block', deck: 'bowl', crowd: ['#888', '#444'], climate: 'mild' };
  if (team.x63st) return team.x63st;
  const h = x63Hash(x63Key(team));
  const cold = typeof COLD_CITIES !== 'undefined' && COLD_CITIES.includes(team.abbr);
  const dome = team.dome != null ? !!team.dome : (h % 100) < 22;
  const st = {
    dome,
    turf: dome || ((h >>> 7) % 100) < 40,
    endArt: ['block', 'script', 'diamond'][(h >>> 11) % 3],
    deck: ['bowl', 'horseshoe', 'open'][(h >>> 13) % 3],
    crowd: [team.c1 || '#888', team.c2 || '#444'],
    climate: dome ? 'dome' : cold ? 'cold' : X63_WARM.includes(team.abbr) ? 'warm' : 'mild',
  };
  try { Object.defineProperty(team, 'x63st', { value: st, enumerable: false, configurable: true, writable: true }); } catch (e) { }
  return st;
}
function x63Wind() { return M && M.wx ? (M.wx.wind || 0) : 0; }
// wind above 20 mph bites hard on long kicks and throws
const _x63Kick = wxKick, _x63Pass = wxPass;
wxKick = function () { return _x63Kick.apply(this, arguments) + Math.max(0, x63Wind() - 20) * 4.5; };
wxPass = function () { return _x63Pass.apply(this, arguments) + Math.max(0, x63Wind() - 20) * 1.1; };

function x63CrowdEdge(fans, college) { return clamp(fans, 0, 100) / 100 * (college ? 4 : 2); }

const _x63Start = startMatch;
startMatch = function (opts) {
  try {
    if (opts && opts.home && !opts.daily && !opts.scenario && x63Stadium(opts.home).dome) opts.weather = { k: 'clear', wind: 0, dir: 1, dome: true };
  } catch (e) { console.warn(e); }
  const r = _x63Start.apply(this, arguments);
  try { x63GameInit(); } catch (e) { console.warn('x63 init', e); }
  return r;
};
function x63GameInit() {
  const o = M.opts || {}, H = M.T.home.team, st = x63Stadium(H);
  M.x63 = { st, flash: 0, cam: 0, heat: false, fog: false, cooler: null, sfx: {} };
  // heat: early-season games in warm, open-air cities
  const early = window.LEAGUE && o.franchise ? LEAGUE.week <= 4 && LEAGUE.phase !== 'playoffs' : (o.x30 ? false : rnd() < 0.25);
  if (!st.dome && st.climate === 'warm' && M.wx && M.wx.k === 'clear' && early && rnd() < 0.5) M.x63.heat = true;
  // fog: now and then in wet cities
  const wet = typeof WET_CITIES !== 'undefined' && WET_CITIES.includes(H.abbr);
  if (!st.dome && !M.x63.heat && M.wx && M.wx.k !== 'snow' && M.wx.wind < 12 && rnd() < (wet ? 0.1 : 0.03)) M.x63.fog = true;
  // notices go before the toss / the kickoff step, never after the kick
  const pre = b => { let at = M.bannerQ.findIndex(q => q.x62coin || q.fn === kickoffChoice); if (at < 0) at = M.bannerQ.length; M.bannerQ.splice(at, 0, Object.assign({ t: 0 }, b)); };
  if (M.x63.heat) pre({ text: 'HEAT GAME', sub: 'PLAYERS TIRE FASTER TODAY', dur: 1.4, color: '#ff9a3c' });
  if (M.x63.fog) pre({ text: 'FOG ROLLS IN', sub: 'YOU CAN\'T SEE THE FAR END', dur: 1.4, color: '#c8c2ee' });
  // pro crowd meter (college already has its own)
  if (!o.x30) {
    const fans = H.fans != null ? H.fans : 55;
    M.x63.crowd = clamp(30 + fans * 0.5 + ((o.stakeLvl || 1) - 1) * 20 + (o.playoff ? 10 : 0), 0, 100);
    M.x63.edge = x63CrowdEdge(fans, false);
  }
  if (o.playoff && typeof x62Card === 'function') x62Card('story', ['WIN OR GO HOME', `${String(o.roundName || 'PLAYOFFS').toUpperCase()}`], 2600, { color: '#ffd000' });
  // pregame ritual (part of the cold open, so it skips with it)
  if (typeof x62Show === 'function' && x62Show('coldopen') && (M.bannerQ.some(b => b.x62co) || (M.banner && M.banner.x62co))) {
    const R = X63_RITUALS[x63Hash(x63Key(H)) % X63_RITUALS.length];
    let at = 0; M.bannerQ.forEach((b, i) => { if (b.x62co) at = i + 1; });
    M.bannerQ.splice(at, 0, { text: R[0], sub: R[1], dur: 1.8, color: '#ffd000', t: 0, x62co: true, x63rit: R[2] });
  }
}
const X63_RITUALS = [
  ['DRUM HONOREE', 'THREE BEATS TO START IT', 'drum'],
  ['FLAG RAISE', 'THE HOME BANNER GOES UP', 'flag'],
  ['ANTHEM SHOUT', 'THE LAST NOTE IS A ROAR', 'roar'],
  ['TUNNEL SMOKE', 'HERE THEY COME', 'smoke'],
];
// climate: players used to the conditions handle them a little better; the crowd rattles the road offense
const _x63A = A;
A = function (e, k) {
  let v = _x63A.apply(this, arguments);
  try {
    if (!M || !M.x63 || !e || !e.team) return v;
    const st = x63Stadium(e.team.team), wx = M.wx && M.wx.k;
    if ((k === 'cth' || k === 'tha' || k === 'car') && ((wx === 'snow' && st.climate === 'cold') || (wx === 'rain' && st.climate !== 'dome'))) v += 1;
    const X = M.x63;
    if (X.edge && e.side === 'off' && M.poss === 'away' && (k === 'awr' || k === 'tha') && (M.down >= 3 || M.los >= 80)) v -= X.edge * (X.crowd / 100);
  } catch (er) { }
  return v;
};
// heat: tired legs come faster for teams not used to it
const _x63Fat = applyFatigue;
applyFatigue = function () {
  const X = M && M.x63;
  if (!X || !X.heat || !M.energy) return _x63Fat.apply(this, arguments);
  const before = Object.assign({}, M.energy);
  const r = _x63Fat.apply(this, arguments);
  try {
    for (const id in M.energy) {
      const b = before[id]; if (b == null || M.energy[id] >= b) continue;
      const s = M.pside[id], warm = s && x63Stadium(M.T[s].team).climate === 'warm';
      M.energy[id] = clamp(M.energy[id] - (b - M.energy[id]) * (warm ? 0.05 : 0.18), 0, 100);
    }
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// sound: fight songs, horn, chants, all through a repetition guard
// ---------------------------------------------------------------------
const X63_CD = { horn: 4, fight: 20, clap: 9, stomp: 9, groan: 6, drum: 3, roar: 3, flash: 2 };
function x63Sfx(id, force) {
  const X = M && M.x63; const S = X ? X.sfx : (x63Sfx._s || (x63Sfx._s = {}));
  const now = M ? M.time : performance.now() / 1000;
  if (!force && S[id] != null && now - S[id] < (X63_CD[id] || 3)) return false;
  S[id] = now;
  try { x63Play(id); } catch (e) { }
  return true;
}
function x63FightSong(team) {
  const h = x63Hash('song:' + x63Key(team));
  const key = 196 * Math.pow(2, ((h % 7)) / 12), bpm = 110 + (h >>> 4) % 21;
  const motif = []; for (let i = 0; i < 8; i++) motif.push([0, 2, 4, 5, 7, 9, 11, 12][(h >>> (i * 3)) % 8]);
  return { key: Math.round(key * 100) / 100, bpm, motif };
}
function x63Play(id) {
  if (typeof SFX === 'undefined' || !SFX.on) return;
  SFX.init(); if (!SFX.ctx) return;
  const v = (M && M.x63 && M.x63.var) || 0, at = (ms, f) => setTimeout(f, ms);
  switch (id) {
    case 'horn': { const b = [220, 233, 247][v % 3]; SFX.tone(b, 0.5, 'square', 0.05); at(160, () => SFX.tone(b * 1.25, 0.6, 'square', 0.05)); break; }
    case 'fight': {
      const F = x63FightSong(M.T.home.team), step = 60000 / F.bpm / 2;
      for (let bar = 0; bar < 4; bar++) F.motif.forEach((n, i) => at((bar * 8 + i) * step, () => SFX.tone(F.key * Math.pow(2, (n + (bar === 3 && i > 5 ? 12 : 0)) / 12), step / 1000 * 0.9, 'square', 0.03)));
      break;
    }
    case 'clap': for (let i = 0; i < 3; i++) at(i * 260 + (v % 2) * 60, () => SFX.noise(0.05, 0.12, 1800)); break;
    case 'stomp': at(0, () => SFX.tone(70, 0.18, 'square', 0.07)); at(420, () => SFX.tone(60, 0.22, 'square', 0.07)); break;
    case 'groan': SFX.tone(240, 0.9, 'sawtooth', 0.02, 150); break;
    case 'drum': for (let i = 0; i < 3; i++) at(i * 450, () => { SFX.tone(55, 0.3, 'square', 0.08); if (M && M.x63) M.x63.pulse = 0.25; }); break;
    case 'roar': if (SFX.swell) SFX.swell(1.4, 2.4); break;
    case 'flash': SFX.noise(0.03, 0.05, 3000); break;
  }
  if (M && M.x63) M.x63.var = v + 1;
}
// ritual sounds play when their banner comes up
const _x63NB = nextBanner;
nextBanner = function () {
  const r = _x63NB.apply(this, arguments);
  try { const B = M && M.banner; if (B && B.x63rit) { const k = B.x63rit; if (k === 'drum') x63Sfx('drum'); else if (k === 'roar' || k === 'flag') x63Sfx('roar'); else if (k === 'smoke') { M.x63.smoke = 1.6; x63Sfx('fight'); } } } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// big moments: celebrations, horn, groans, flashes
// ---------------------------------------------------------------------
const X63_GROUP = [['BOWLING', 'bow'], ['TEAM PHOTO', 'point'], ['BOBSLED', 'celebrate'], ['JUMP SHOT', 'jump']];
function x63Celebrate(P, side) {
  const c = P.carrier; if (!c) return;
  const mates = M.ents.filter(e => e !== c && e.team === c.team && e.p && Math.hypot(e.x - c.x, e.y - c.y) < 14).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, 4);
  const back = c.x >= 106 && side === 'home';
  if (back && rnd() < 0.6) { c.pose = 'jump'; c.poseT = 0; c.poseHold = 1.6; floatText(c.x, c.y - 2, 'THE LEAP!', '#ffd000'); SFX.swell && SFX.swell(1.6, 3); return; }
  if (M.wx && M.wx.k === 'snow' && rnd() < 0.4) { c.pose = 'bow'; c.poseHold = 1.4; floatText(c.x, c.y - 2, 'SNOW ANGEL', '#e8eef8'); for (let i = 0; i < 6; i++) M.divots.push({ x: c.x + (i % 3 - 1) * 0.5, y: c.y + (i < 3 ? -0.4 : 0.4), s: 2, c: 0.99, x63snow: true }); return; }
  if (mates.length < 3 || rnd() < 0.35) return;
  const G = X63_GROUP[Math.floor(rnd() * X63_GROUP.length)];
  for (const e of mates.concat([c])) { e.pose = G[1]; e.poseT = 0; e.poseHold = 1.8; }
  if (G[0] === 'TEAM PHOTO') M.x63.flash = 0.14;
  floatText(c.x, c.y - 3, G[0] + '!', '#ffd000');
}
const _x63Fin = finishPlay;
finishPlay = function () {
  const P = M.play, r = P && P.result, poss = M.poss, los = M.los;
  const ret = _x63Fin.apply(this, arguments);
  try {
    if (!P || !r || !M.x63 || M.pen) return ret;
    if (r.kind === 'td' && !P.turnover) {
      if (poss === 'home') { x63Sfx('horn'); setTimeout(() => x63Sfx('fight'), 900); }
      x63Celebrate(P, poss);
      if (poss === 'away' && 100 - los >= 40) { try { if (SFX.amb) SFX.amb.g.gain.value = 0; } catch (e) { } } // a road team's long TD: the stadium goes quiet
    }
    if (r.kind === 'deftd' && P.turnover === 'int') { const d = P.carrier; if (d) { for (const e of M.ents.filter(z => z.team === d.team && Math.hypot(z.x - d.x, z.y - d.y) < 10).slice(0, 4)) { e.pose = 'celebrate'; e.poseHold = 1.6; } floatText(d.x, d.y - 3, 'PICK SIX!', '#ffd000'); } }
    if (P.turnover === 'fumble' && P.carrier) { const d = P.carrier; for (const e of M.ents.filter(z => Math.hypot(z.x - d.x, z.y - d.y) < 3).slice(0, 4)) { e.pose = 'bow'; e.poseHold = 1.2; } }
    const big = isBigPlay(P, r);
    if (big && M.light === 'night') M.x63.cam = 1.5;
  } catch (e) { console.warn('x63 fin', e); }
  return ret;
};
const _x63Tackle = tackle;
tackle = function (d, c, sack) {
  const r = _x63Tackle.apply(this, arguments);
  try { if (sack && d && M.x63) { d.pose = 'flex'; d.poseT = 0; d.poseHold = 1.3; } } catch (e) { }
  return r;
};
// a home kick that misses late: the groan
const _x63Kick2 = startKick;
startKick = function (kind) { M.x63kick = { kind, side: M.poss, score: M.score[M.poss] }; return _x63Kick2.apply(this, arguments); };
const _x63AS = afterScore;
afterScore = function () {
  try { const K = M.x63kick; if (K && K.kind === 'fg' && K.side === 'home' && M.score.home === K.score && M.qtr >= 4) x63Sfx('groan'); M.x63kick = null; } catch (e) { }
  return _x63AS.apply(this, arguments);
};
const _x63CP = changePoss;
changePoss = function () {
  try { const K = M.x63kick; if (K && K.kind === 'fg' && K.side === 'home' && M.qtr >= 4) x63Sfx('groan'); M.x63kick = null; } catch (e) { }
  return _x63CP.apply(this, arguments);
};
// crowd rhythm before the snap: claps on 3rd down, a DE-FENSE stomp in the red zone
const _x63TPC = toPlaycall;
toPlaycall = function () {
  const r = _x63TPC.apply(this, arguments);
  try {
    const X = M && M.x63; if (!X || M.phase !== 'playcall') return r;
    if (M.poss === 'away' && (X.crowd || 50) >= 45) {
      if (M.los >= 80) x63Sfx('stomp'); else if (M.down === 3) x63Sfx('clap');
      if ((X.crowd || 0) >= 85 && GSET.shake !== false && M.down >= 3) M.shake = Math.max(M.shake || 0, 1);
    }
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// the cooler dump
// ---------------------------------------------------------------------
const X63_LIQ = [['ORANGE', '#ff9a3c'], ['LEMON-LIME', '#c8ff5a'], ['BLUE', '#5ab4ff'], ['RED', '#ff5a6a'], ['WATER', '#cfeaff']];
function x63Clinch() {
  const o = M.opts || {};
  return !!(o.title || o.champ || o.x63clinch || o.bowl || (o.playoff && /FINAL|CHAMP|BOWL|TITLE/i.test(String(o.roundName || ''))));
}
function x63CoolerDue() {
  if (!M || M.watch || x60IsParty()) return false;
  const us = M.T.home.isUser ? 'home' : M.T.away.isUser ? 'away' : null;
  return !!us && !(M.T.home.isUser && M.T.away.isUser) && M.score[us] > M.score[other(us)] && x63Clinch();
}
const _x63End = endGame;
endGame = function () {
  try {
    if (M && M.phase !== 'final' && !M.x63cooled && x63CoolerDue()) {
      M.x63cooled = true;
      const L = X63_LIQ[Math.floor(rnd() * X63_LIQ.length)];
      M.x63.cooler = { t: 0, liq: L };
      try { if (window.LEAGUE && M.opts.franchise) { (LEAGUE.x63cooler || (LEAGUE.x63cooler = [])).push({ season: LEAGUE.season, liq: L[0] }); if (LEAGUE.news) LEAGUE.news.unshift(`THE COOLER: the coach got a ${L[0].toLowerCase()} shower after the win.`); } } catch (e) { }
      M.bannerQ = []; M.banner = null; M.phase = 'banner';
      queueBanner('SOAKED!', `COOLER DUMP · ${L[0]}`, 2.4, L[1], () => _x63End.call(this));
      return;
    }
  } catch (e) { console.warn('x63 end', e); }
  return _x63End.apply(this, arguments);
};

// ---------------------------------------------------------------------
// drawing: fog, heat shimmer, camera flashes, team photo flash, smoke, drum pulse, cooler, crowd meter
// ---------------------------------------------------------------------
const _x63RM = renderMatch;
renderMatch = function (ctx) {
  const r = _x63RM.apply(this, arguments);
  try {
    const X = M && M.x63; if (!X || M.phase === 'final') return r;
    const dt = 1 / 60;
    if (X.fog && !M.replay) { const g = ctx.createLinearGradient(VIEW_W * 0.55, 0, VIEW_W, 0); g.addColorStop(0, 'rgba(190,195,205,0)'); g.addColorStop(1, 'rgba(190,195,205,0.62)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H - 32); }
    if (X.heat) { ctx.fillStyle = 'rgba(255,200,120,0.05)'; const o = Math.floor(M.time * 20) % 4; for (let y = o; y < VIEW_H - 32; y += 4) ctx.fillRect(0, y, VIEW_W, 1); }
    if (X.cam > 0) { X.cam -= dt; ctx.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) if (rnd() < 0.4) ctx.fillRect(Math.floor(rnd() * VIEW_W), Math.floor(rnd() * 22), 1, 1); if (rnd() < 0.05) x63Sfx('flash'); }
    if (X.flash > 0) { X.flash -= dt; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
    if (X.pulse > 0) { X.pulse -= dt; ctx.fillStyle = `rgba(255,255,255,${(X.pulse * 0.6).toFixed(2)})`; ctx.fillRect(0, 0, VIEW_W, 2); ctx.fillRect(0, VIEW_H - 2, VIEW_W, 2); }
    if (X.smoke > 0) { X.smoke -= dt; ctx.fillStyle = 'rgba(220,220,230,0.25)'; for (let i = 0; i < 14; i++) ctx.fillRect(Math.floor(rnd() * 60), Math.floor(VIEW_H * 0.3 + rnd() * 50), 6, 4); }
    const C = X.cooler;
    if (C) {
      C.t += dt; const cx = Math.round(VIEW_W / 2), cy = Math.round(VIEW_H / 2) + 10;
      ctx.fillStyle = '#2a2a3a'; ctx.fillRect(cx - 3, cy - 12, 6, 12); ctx.fillStyle = '#f0d0a0'; ctx.fillRect(cx - 2, cy - 16, 4, 4); // the coach
      ctx.fillStyle = '#ff9a3c'; ctx.fillRect(cx - 14, cy - 22 + Math.min(4, Math.round(C.t * 6)), 8, 6); // the cooler tipping
      if (C.t > 0.5) { ctx.fillStyle = C.liq[1]; for (let i = 0; i < 24; i++) ctx.fillRect(cx - 8 + Math.floor(rnd() * 16), cy - 18 + Math.floor(rnd() * 20), 1, 2); }
    }
    if (X.crowd != null && !M.replay && M.phase !== 'halftime') {
      const x = VIEW_W - 44, y = 4, w = 40, lv = X.crowd / 100;
      ctx.fillStyle = 'rgba(6,5,16,0.8)'; ctx.fillRect(x, y, w, 7);
      drawText(ctx, 'CROWD', x + 2, y + 1, 1, '#8f88c0', 'left');
      ctx.fillStyle = lv >= 0.85 ? '#ff4050' : lv >= 0.6 ? '#ffd000' : '#62ff8a'; ctx.fillRect(x + 24, y + 2, Math.max(1, Math.round(14 * lv)), 3);
    }
  } catch (e) { console.warn('x63 draw', e); }
  return r;
};
// playoff and title wins: confetti in the winner's colours
const _x63Final = GameUI.showFinal;
GameUI.showFinal = function () {
  const r = _x63Final.apply(this, arguments);
  try {
    const o = M.opts || {};
    if ((o.playoff || o.title) && M.confetti && typeof spawnConfetti === 'function' && M.score.home !== M.score.away) { const w = M.T[M.score.home > M.score.away ? 'home' : 'away'].team; spawnConfetti(M.confetti, [w.c1, w.c2, '#ffffff']); }
  } catch (e) { }
  return r;
};
