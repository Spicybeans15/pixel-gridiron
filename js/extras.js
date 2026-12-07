// ===================== Extras: title menu modes, trick plays, challenges, momentum, highlights, rivalries,
// halftime show, press conferences, uniforms, hot streaks, holdouts, practice, daily challenge, trophies, controller =====================
'use strict';

// ---------------- small helpers ----------------
const XK = { ach: 'pixelGridiron.ach', car: 'pixelGridiron.career', daily: 'pixelGridiron.daily' };
function xLoad(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function xSave(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
const xClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const xOn = s => { const el = $(s); return el && el.classList.contains('on'); };
if (GSET.kit == null) GSET.kit = 'auto';
if (GSET.press == null) GSET.press = true;
if (GSET.mom == null) GSET.mom = true;
SETTING_ROWS.push(
  ['kit', 'YOUR UNIFORMS', [['auto', 'AUTO'], ['home', 'STANDARD'], ['alt', 'COLOR RUSH'], ['throwback', 'THROWBACK']], 'Auto wears throwbacks for rivalry games and color rush for the Championship Bowl. Away teams wear white unless you pick a special kit.'],
  ['press', 'PRESS CONFERENCES', [[true, 'ON'], [false, 'OFF']], 'After franchise games, answer the media. Your answers move team morale, the fans and the owner.'],
  ['mom', 'MOMENTUM', [[true, 'ON'], [false, 'OFF']], 'Big plays swing momentum. The team riding it plays a little better until it fades.'],
);

// switching the crowd sound mid-game swaps it right away
const _xSaveGset = saveGset;
saveGset = function () {
  _xSaveGset();
  if (SFX.amb && !!SFX.amb.retro !== (GSET.crowd !== 'stadium')) { SFX.crowdStop(); SFX.crowdStart(); }
};

// ---------------- styles for the new screens ----------------
document.head.insertAdjacentHTML('beforeend', `<style>
.menu2 { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.menu2 .btn { font-size:10px; padding:12px 8px; }
.menu3 { display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; }
.menu3 .btn { font-size:7px; padding:8px 4px; }
.xinfo { font-size:8px; color:var(--acc2); text-shadow:1px 1px 0 #000; min-height:12px; }
.xtip { max-width:620px; min-height:24px; }
.btn.done::after { content:' ✓'; }
.btn:focus-visible, .pcard:focus-visible, .fopt:focus-visible, .pchip:focus-visible { outline:3px solid var(--acc2); outline-offset:2px; }
.xtrick { display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin:8px 0; padding:6px; border:2px dashed #b3002d; background:rgba(179,0,45,0.12); }
.xtrick b { color:#ff7a90; font-size:8px; margin-right:4px; }
.xchal { margin:0 0 8px; padding:8px; border:2px solid #ff4f6d; background:rgba(255,79,109,0.14); text-align:center; }
.xchal small { display:block; margin-top:4px; }
.xadj { display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; margin:8px 0; }
.xadj .fopt.on { border-color:var(--good); box-shadow:0 0 0 2px var(--good); }
.xcer { text-align:center; margin-bottom:8px; }
.xcer canvas { width:80px; height:132px; image-rendering:pixelated; }
.xcer h2 { font-size:20px; color:var(--acc); text-shadow:3px 3px 0 #b3002d; }
.xpotg { border:2px solid var(--acc); padding:6px; margin:6px 0; background:rgba(255,208,0,0.08); }
.xnewach { color:var(--good); }
.achgrid { display:grid; grid-template-columns:repeat(auto-fill, minmax(170px, 1fr)); gap:6px; }
.ach { border:2px solid var(--line); padding:6px; background:var(--panel2); opacity:0.45; }
.ach.on { opacity:1; border-color:var(--acc); }
.ach b { display:block; font-size:8px; color:var(--acc); } .ach small { font-size:7px; }
.careergrid { display:grid; grid-template-columns:repeat(auto-fill, minmax(110px, 1fr)); gap:6px; margin-bottom:10px; }
.careergrid div { background:var(--panel2); border:2px solid var(--line); padding:6px; text-align:center; }
.careergrid b { display:block; font-size:12px; color:var(--acc); }
.badge.hot { background:#c2410c; } .badge.hold { background:#5b21b6; }
.xpress q { display:block; font-size:11px; color:var(--txt); margin:10px 0; }
.xpress .fopt { display:block; width:100%; margin:6px 0; text-align:left; }
.xsel { display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; }
.xsel label { margin-top:0; }
.toast.ach { background:#3a2a00; border:2px solid var(--acc); color:var(--acc); }
@media (max-width:700px) { .xadj, .xsel { grid-template-columns:1fr 1fr; } .menu3 { grid-template-columns:1fr 1fr; } }
</style>`);

// ---------------- achievements & career record ----------------
const ACHS = [
  ['firstWin', 'FIRST VICTORY', 'Win a game'],
  ['shutout', 'SHUTOUT', 'Win without allowing a point'],
  ['blowout', 'BLOWOUT', 'Win by 28 or more'],
  ['comeback', 'COMEBACK KIDS', 'Win after trailing by 14 or more'],
  ['walkoff', 'WALK-OFF', 'Win in overtime'],
  ['airRaid', 'AIR RAID', 'Throw for 350+ yards in a game'],
  ['ground', 'GROUND AND POUND', 'Rush for 200+ yards in a game'],
  ['sackParty', 'SACK PARTY', 'Get 5+ sacks in a game'],
  ['ballHawks', 'BALL HAWKS', 'Intercept 3+ passes in a game'],
  ['houseCall', 'HOUSE CALL', 'Score a touchdown from 60+ yards out'],
  ['pickSix', 'DEFENSIVE SCORE', 'Return a turnover for a touchdown'],
  ['gadget', 'GADGET GURU', 'Score a touchdown on a trick play'],
  ['eagleEye', 'EAGLE EYE', 'Win a coach\'s challenge'],
  ['snowGlobe', 'SNOW GLOBE', 'Win a game in the snow'],
  ['lights', 'UNDER THE LIGHTS', 'Win a night game'],
  ['rival', 'BRAGGING RIGHTS', 'Win a rivalry game'],
  ['allPro', 'ALL-PRO COACH', 'Win on All-Pro difficulty'],
  ['champ', 'CHAMPIONS', 'Win a Championship Bowl'],
  ['dynasty', 'DYNASTY', 'Win 3 Championship Bowls'],
  ['perfect', 'PERFECTION', 'Finish a franchise regular season unbeaten'],
  ['wins10', 'WINNING CULTURE', 'Win 10 games'],
  ['wins50', 'LIVING LEGEND', 'Win 50 games'],
  ['daily', 'DAILY GRINDER', 'Beat a daily challenge'],
  ['daily5', 'ON A ROLL', 'Beat 5 daily challenges'],
  ['gymRat', 'GYM RAT', 'Run 25 plays in practice'],
];
const ACH_N = Object.fromEntries(ACHS.map(a => [a[0], a]));
function xAchGot() { return xLoad(XK.ach, {}); }
function xUnlock(id) {
  const got = xAchGot(); if (got[id] || !ACH_N[id]) return false;
  got[id] = Date.now(); xSave(XK.ach, got);
  const t = document.createElement('div'); t.className = 'toast ach'; t.textContent = '🏆 ACHIEVEMENT: ' + ACH_N[id][1]; document.body.appendChild(t); setTimeout(() => t.remove(), 3400);
  try { SFX.init(); SFX.tone(784, 0.09, 'square', 0.04); setTimeout(() => SFX.tone(1047, 0.16, 'square', 0.04), 110); } catch (e) { }
  if (M && M.xNewAch) M.xNewAch.push(id);
  return true;
}
function xCareer() { return Object.assign({ g: 0, w: 0, l: 0, t: 0, pf: 0, pa: 0, pyds: 0, ryds: 0, td: 0, sacks: 0, ints: 0, long: 0, titles: 0, daily: 0, practice: 0, best: 0 }, xLoad(XK.car, {})); }

// ---------------- uniforms: standard, white, color rush, throwback ----------------
const KITS = [['home', 'HOME COLORS'], ['away', 'AWAY WHITES'], ['alt', 'COLOR RUSH'], ['throwback', 'THROWBACK']];
function kitStyle(team, home, kit, base) {
  if (kit === 'home') return _xUniform(team, true);
  if (kit === 'away') return _xUniform(team, false);
  if (kit === 'alt') {
    const c = lum(team.c2) > 0.8 ? '#1a1a1a' : team.c2, tr = c === '#1a1a1a' ? team.c1 : team.c1;
    return { helmet: c === '#1a1a1a' ? '#1a1a1a' : team.c1, stripe: c === '#1a1a1a' ? team.c1 : team.c2, jersey: c, trim: tr, pants: c, sock: c, glove: c === '#1a1a1a' ? team.c1 : '#ffffff' };
  }
  if (kit === 'throwback') return { helmet: team.c1, stripe: team.c1, jersey: '#ece3c8', trim: team.c1, pants: '#cdb98a', sock: team.c1, glove: null };
  return base;
}
const _xUniform = uniform;
uniform = function (team, home) {
  const u = _xUniform(team, home), k = window._xKits && window._xKits[home ? 'home' : 'away'];
  return k ? kitStyle(team, home, k, u) : u;
};
function autoKits(opts) {
  const us = opts.userSide || 'home', them = us === 'home' ? 'away' : 'home';
  let mine = GSET.kit || 'auto';
  if (mine === 'auto') mine = opts.title ? 'alt' : opts.rivalry ? 'throwback' : 'std';
  if (mine === 'home' || mine === 'std') mine = us === 'home' ? 'home' : 'away';
  return { [us]: mine, [them]: them === 'home' ? 'home' : 'away' };
}

// ---------------- trick plays ----------------
const TRICKS = [
  { n: 'FLEA FLICKER', f: 'singleback', t: 'pass', drop: 'pa', r: ['go', 'post', 'pp', 'go', 'pp'], fake: 1.45, trick: true, tip: 'Handoff, pitch back, bomb deep' },
  { n: 'END AROUND', f: 'gunDoubles', t: 'run', c: 1, delay: 0.1, path: [[-5.2, -0.8], [-4.6, 5], [-1, 13], [16, 17]], r: ['blk', 'blk', 'blk', 'blk'], surprise: 0.7, trick: true, tip: 'Slot receiver sweeps the other way' },
  { n: 'FAKE SPIKE', f: 'gunSpread', t: 'pass', drop: 'q', r: ['fade', 'seam', 'seam', 'fade', 'pp'], surprise: 1.0, trick: true, tip: 'Defense relaxes, receivers go deep' },
  { n: 'QB SNEAK DRAW', f: 'pistol', t: 'run', c: 'QB', delay: 0.6, path: [[-3.5, 0], [2, 0.6], [16, 1]], r: ['go', 'go', 'blk', 'go', 'blk'], surprise: 0.5, trick: true, tip: 'QB sells the pass, then runs' },
];
const FAKES = {
  punt: { n: 'FAKE PUNT', f: 'iForm', t: 'run', c: 3, path: [[-1.9, 0.5], [2, 2.5], [18, 3]], r: ['blk', 'blk', 'blk', 'blk'], surprise: 1.1, trick: true, fakeKick: true },
  fg: { n: 'FAKE FIELD GOAL', f: 'singleback', t: 'pass', drop: 'boot', r: ['corner', 'flat', 'flat', 'corner', 'pp'], surprise: 1.1, trick: true, fakeKick: true },
};
const _xSetupPlay = setupPlay;
setupPlay = function (op, dp) {
  if (M) M.xChal = null;
  _xSetupPlay(op, dp);
  const P = M.play; if (!P) return;
  if (op.fake) P.fakeT = op.fake;
  if (op.surprise) P.surprise = op.surprise;
  if (op.trick && offC().isUser) floatText(M.los - 2, M.ballY - 5, op.n, '#ff7a90');
  // the CPU fakes a punt now and then when it's short and desperate
};
const _xMaxSpd = maxSpd;
maxSpd = function (e) {
  let s = _xMaxSpd(e);
  const P = M && M.play;
  if (P && P.surprise && e.side === 'def' && P.t < P.surprise) s *= 0.5; // fooled for a moment
  return s;
};

// ---------------- hot streaks and momentum feed the ratings ----------------
const _xA = A;
A = function (e, k) {
  let v = _xA(e, k);
  if (e.p && e.p.hot >= 2 && M && M.opts && M.opts.franchise) v += 2;
  if (M && M.xMom && e.team && GSET.mom) { const m = e.team.side === 'home' ? M.xMom : -M.xMom; if (m > 0) v += m * 0.5; }
  return v;
};
const _xHype = hype;
hype = function (side, amt) {
  _xHype(side, amt);
  if (!M) return;
  M.xMom = xClamp((M.xMom || 0) + (side === 'home' ? 1 : -1) * amt * 0.9, -6, 6);
  M.xPlayHype = Math.max(M.xPlayHype || 0, amt);
};
const _xScoreBug = drawScoreBug;
drawScoreBug = function (ctx) {
  _xScoreBug(ctx);
  if (!M || !GSET.mom || M.phase === 'final' || M.replay || M.phase === 'halftime' || M.opts.practice) return;
  const m = M.xMom || 0, x = 6, y = VIEW_H - 27, w = 120, mid = x + w / 2;
  ctx.fillStyle = 'rgba(6,5,16,0.8)'; ctx.fillRect(x - 2, y - 1, w + 44, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, y + 1, w, 2); ctx.fillRect(mid, y, 1, 4);
  if (Math.abs(m) > 0.15) {
    const t = m > 0 ? M.T.home.team : M.T.away.team, len = Math.round(Math.abs(m) / 6 * (w / 2));
    ctx.fillStyle = lum(t.c1) < 0.18 ? t.c2 : t.c1; ctx.fillRect(m > 0 ? mid + 1 : mid - len, y, len, 4);
  }
  drawText(ctx, 'MOMENTUM', x + w + 4, y - 0, 1, Math.abs(m) >= 4 ? '#ffd000' : '#8f88c0', 'left');
};

// ---------------- one hook after every play: highlights, challenges, practice, achievements ----------------
const _xFinishCore = finishPlayCore;
finishPlayCore = function () {
  const P = M.play, r = P && P.result, two = M.twoPt;
  const pre = { los: M.los, togo: M.togo, down: M.down, poss: M.poss };
  const n0 = M.pbp ? M.pbp.length : 0;
  _xFinishCore();
  if (!P || !r || two) { M.xPlayHype = 0; return; }
  const us = userSide();
  M.xMom = (M.xMom || 0) * 0.82;
  // highlight reel: keep the biggest plays of the game
  const score = (r.kind === 'td' || r.kind === 'deftd' ? 3 : 0) + (P.turnover ? 2.4 : 0) + (M.xPlayHype || 0) + (r.spot != null && !P.kick ? Math.max(0, r.spot - pre.los) / 15 : 0) + (P.diveCatch || P.toeTap ? 1 : 0);
  if (score >= 1.6 && M.rec && M.rec.play === P && M.rec.frames.length > 20 && !M.opts.practice) {
    const H = M.xHL || (M.xHL = []);
    H.push({ frames: M.rec.frames, score, idx: n0, q: M.qtr });
    H.sort((a, b) => b.score - a.score); if (H.length > 5) H.length = 5;
  }
  M.xPlayHype = 0;
  // achievements from single plays
  if (!M.opts.practice) {
    if (r.kind === 'td' && pre.poss === us && 100 - pre.los >= 60) xUnlock('houseCall');
    if (r.kind === 'deftd' && pre.poss !== us) xUnlock('pickSix');
    if (r.kind === 'td' && pre.poss === us && P.op && P.op.trick) xUnlock('gadget');
    const def = M.score[other(us)] - M.score[us]; M.xMaxDef = Math.max(M.xMaxDef || 0, def);
    const long = r.spot != null && !P.kick && pre.poss === us ? Math.round((r.kind === 'td' ? 100 : r.spot) - pre.los) : 0;
    if (long > (M.xLong || 0)) M.xLong = long;
  } else {
    M.xPrPlays = (M.xPrPlays || 0) + 1;
    const c = xCareer(); c.practice++; xSave(XK.car, c); if (c.practice >= 25) xUnlock('gymRat');
  }
  // coach's challenge: a spot that was close to the line to gain
  if (!P.kick && !P.turnover && r.spot != null && (r.kind === 'tackle' || r.kind === 'oob')) {
    const need = pre.los + pre.togo, short = need - r.spot;
    if (need < 99.5) {
      if (pre.poss === us && short > 0 && short < 0.9 && M.poss === us) M.xChal = { side: 'off', need, pre, p: xClamp(0.62 - short * 0.55, 0.15, 0.6), short };
      else if (pre.poss !== us && short <= 0 && short > -0.7 && pre.down < 4 && M.poss === pre.poss) M.xChal = { side: 'def', need, pre, p: xClamp(0.55 + short * 0.6, 0.15, 0.55), short };
    }
  }
};
function xChallenge() {
  const C = M.xChal; if (!C) return;
  const us = userSide(), user = M.T[us];
  if ((M.xChalLeft == null ? 2 : M.xChalLeft) <= 0 || user.to <= 0) return toast('No challenges left', true);
  M.xChal = null; M.xChalLeft = (M.xChalLeft == null ? 2 : M.xChalLeft) - 1;
  GameUI.hidePlaycall(); M.phase = 'banner';
  queueBanner('CHALLENGE!', `${user.team.abbr} THROWS THE RED FLAG`, 1.5, '#ff4f6d');
  queueBanner('UNDER REVIEW', 'THE REFEREE CHECKS THE SPOT', 2.4, '#ffffff');
  SFX.whistle && SFX.whistle();
  const win = rnd() < C.p;
  queueBanner(null, null, 0, null, () => {
    if (win) {
      if (C.side === 'off') { M.los = C.need; M.down = 1; M.togo = Math.min(10, 100 - M.los); }
      else { M.los = C.need - 0.4; M.down = C.pre.down + 1; M.togo = C.need - M.los; }
      pbpLog(`${user.team.abbr} challenge: the call is OVERTURNED${C.side === 'off' ? ' — first down' : ' — short of the line to gain'}`, 'big', us);
      queueBanner('CALL OVERTURNED', C.side === 'off' ? 'FIRST DOWN!' : 'SHORT OF THE STICKS', 2, '#62ff8a');
      hype(us, 1.2); xUnlock('eagleEye');
    } else {
      user.to = Math.max(0, user.to - 1);
      pbpLog(`${user.team.abbr} challenge: the ruling on the field STANDS — timeout charged`, '', us);
      queueBanner('RULING STANDS', 'YOU LOSE A TIMEOUT', 2, '#ff5a6a');
    }
    queueBanner(null, null, 0, null, () => toPlaycall());
  });
}

// ---------------- play-call screen: trick plays, fakes, challenge flag ----------------
const _xShowPlaycall = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  _xShowPlaycall.call(GameUI);
  const pc = $('#pc'); if (!pc || !M) return;
  const us = userSide(), user = M.T[us], onOff = M.poss === us;
  const left = M.xChalLeft == null ? 2 : M.xChalLeft;
  if (M.xChal && left > 0 && user.to > 0) {
    const C = M.xChal, inch = Math.max(1, Math.round(Math.abs(C.short) * 36));
    pc.insertAdjacentHTML('afterbegin', `<div class="xchal"><button class="btn" data-act="xChallenge">🚩 CHALLENGE THE SPOT (${left} LEFT)</button>
      <small>${C.side === 'off' ? `Spotted about ${inch} inches short of a first down.` : `They got the first down by about ${inch} inches.`} Win it and the call is reversed; lose it and you lose a timeout. ~${Math.round(C.p * 100)}% to overturn.</small></div>`);
  }
  if (!onOff || M.twoPt) return;
  const fourth = pc.querySelector('.fourth .f-opts');
  if (fourth) {
    fourth.insertAdjacentHTML('beforeend', `<button class="fopt" data-act="xFake" data-k="punt"><b>FAKE PUNT</b><small>Upback runs it · the return team is caught napping</small></button>
      ${100 - M.los + 17 <= 55 ? `<button class="fopt" data-act="xFake" data-k="fg"><b>FAKE FIELD GOAL</b><small>Holder rolls out and throws</small></button>` : ''}`);
    return;
  }
  const grid = pc.querySelector('.pcgrid');
  if (grid) grid.insertAdjacentHTML('afterend', `<div class="xtrick"><b>TRICK PLAYS</b>${TRICKS.map((t, i) => `<button class="btn sm" data-act="xTrick" data-i="${i}" title="${esc(t.tip)}">${esc(t.n)}</button>`).join('')}<small>${esc(TRICKS.map(t => t.n + ': ' + t.tip).join(' · '))}</small></div>`);
};

// ---------------- highlight reel ----------------
function xPlayHL() {
  const it = M.xHLQ.shift(); if (!it) return;
  const e = M.pbp[it.idx], lbl = e ? e.txt.toUpperCase().replace(/[^A-Z0-9 .,:'&/()\-·!]/g, '') : '';
  const n = M.xHLn - M.xHLQ.length;
  M.replay = { frames: it.frames.slice(-170), i: 0, t: 0, rest: [], hl: true, title: `HIGHLIGHTS ${n}/${M.xHLn}${lbl ? ' · ' + (lbl.length > 70 ? lbl.slice(0, 68) + '..' : lbl) : ''}`, saved: { ents: [], ball: null, phase: 'final', camX: M.camX, camY: M.camY } };
  M.phase = 'replay'; KEYS[' '] = false; KEYS.Enter = false; PTR.clickQueue.length = 0;
}
function xStartHighlights() {
  if (!M || !M.xHL || !M.xHL.length) return;
  $('#final').classList.remove('on');
  M.xHLQ = M.xHL.slice().sort((a, b) => a.idx - b.idx); M.xHLn = M.xHLQ.length;
  xPlayHL();
}
const _xReplayTick = replayTick;
replayTick = function (dt) {
  const R = M.replay;
  _xReplayTick(dt);
  if (R && R.hl && !M.replay) { if (M.xHLQ && M.xHLQ.length) xPlayHL(); else { M.phase = 'final'; $('#final').classList.add('on'); } }
};

// ---------------- stakes: rivalries, playoffs, the Championship Bowl ----------------
const _xStartMatch = startMatch;
startMatch = function (opts) {
  const L = window.LEAGUE;
  if (opts.franchise && L) {
    if (opts.home.conf === opts.away.conf && opts.home.div === opts.away.div) opts.rivalry = true;
    if (opts.playoff && L.playoffs) { opts.round = L.playoffs.round; if (L.playoffs.round === PO_ROUNDS.length - 1) opts.title = true; }
    if (!opts._xWrapped && opts.onEnd) {
      const oe = opts.onEnd; opts._xWrapped = true;
      opts.onEnd = res => { const info = xGameInfo(); oe(res); if (GSET.press) setTimeout(() => xPress(info), 80); };
    }
  }
  if (opts.exhibition && !opts.quick && !opts.daily && !opts.practice && $('#xLight') && xOn('#exhibition')) xApplyExhibitionExtras(opts);
  opts.stakeLvl = opts.practice ? 0.25 : opts.title ? 1.7 : opts.playoff ? 1.45 : opts.rivalry ? 1.25 : 1;
  window._xKits = opts.kits || autoKits(opts);
  try { _xStartMatch(opts); } finally { window._xKits = null; }
  M.xNewAch = []; M.xChalLeft = 2; M.xMom = 0; M.xHL = [];
  // a louder building for bigger games (or an empty one for practice)
  if (SFX._ambBase == null) SFX._ambBase = SFX.AMB;
  SFX.AMB = SFX._ambBase * (opts.practice ? 0.35 : opts.stakeLvl);
  if (SFX.setLoud) SFX.setLoud(SFX.loud || 0);
  const us = opts.userSide || 'home', ut = M.T[us].team;
  if (opts.franchise && ut._fire) { M.T[us].adj += 1.5; ut._fire = 0; M.alerts.push({ txt: 'Your team is fired up after the press conference (+ratings this game)', good: true }); }
  let b = null;
  if (opts.practice) b = null; // the drill banner comes from the kickoff hook
  else if (opts.daily) b = ['DAILY CHALLENGE', opts.daily.goal.toUpperCase(), '#ffd000'];
  else if (opts.title) b = ['CHAMPIONSHIP BOWL', 'THE TROPHY IS ON THE LINE', '#ffd000'];
  else if (opts.playoff) b = [(opts.round != null ? PO_ROUNDS[opts.round] : 'PLAYOFFS').toUpperCase(), 'WIN OR GO HOME', '#ffd000'];
  else if (opts.rivalry) b = ['RIVALRY GAME', `${opts.away.abbr} AT ${opts.home.abbr} · BRAGGING RIGHTS ON THE LINE`, '#ff4f6d'];
  if (b) { const cur = M.banner; M.banner = { text: b[0], sub: b[1], dur: 2.4, color: b[2], t: 0 }; if (cur) M.bannerQ.unshift(cur); SFX.swell(Math.min(1.6, opts.stakeLvl), 3); }
};
const _xStopMatch = stopMatch;
stopMatch = function () { _xStopMatch(); if (SFX._ambBase != null) SFX.AMB = SFX._ambBase; };
function xApplyExhibitionExtras(opts) {
  const v = s => ($(s) || {}).value;
  const light = v('#xLight'); if (light && light !== 'random') opts.light = light;
  const wx = v('#xWx');
  if (wx && wx !== 'random') opts.weather = { k: wx, wind: wx === 'wind' ? rint(16, 26) : wx === 'clear' ? rint(0, 6) : rint(4, 12), dir: rnd() < 0.5 ? 1 : -1 };
  const st = v('#xStakes');
  if (st === 'rivalry') opts.rivalry = true;
  if (st === 'playoff' || st === 'title') opts.playoff = true;
  if (st === 'title') opts.title = true;
  const us = opts.userSide, them = us === 'home' ? 'away' : 'home';
  const ku = v('#xKitU'), ko = v('#xKitO');
  opts.kits = { [us]: ku === 'auto' ? (us === 'home' ? 'home' : 'away') : ku, [them]: ko === 'auto' ? (them === 'home' ? 'home' : 'away') : ko };
}
function xGameInfo() {
  const us = userSide(), them = other(us);
  return { us: M.score[us], them: M.score[them], opp: M.T[them].team, rivalry: !!M.opts.rivalry, playoff: !!M.opts.playoff, title: !!M.opts.title };
}

// ---------------- exhibition setup: time of day, weather, stakes, uniforms ----------------
const _xShowExhibition = showExhibition;
showExhibition = function () {
  _xShowExhibition();
  const go = $('#exBody .center'); if (!go) return;
  const sel = (id, opts) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
  go.insertAdjacentHTML('beforebegin', `<div class="panel"><h3>GAME DAY</h3><div class="xsel">
    <div><label>Time of day</label>${sel('xLight', [['random', 'Random'], ['day', 'Day game'], ['dusk', 'Dusk'], ['night', 'Night game']])}</div>
    <div><label>Weather</label>${sel('xWx', [['random', 'Random'], ['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow'], ['wind', 'Windy']])}</div>
    <div><label>Stakes</label>${sel('xStakes', [['none', 'Friendly'], ['rivalry', 'Rivalry game'], ['playoff', 'Playoff game'], ['title', 'Championship Bowl']])}</div>
    <div></div>
    <div><label>Your uniforms</label>${sel('xKitU', [['auto', 'Standard']].concat(KITS))}</div>
    <div><label>Opponent uniforms</label>${sel('xKitO', [['auto', 'Standard']].concat(KITS))}</div>
  </div><p class="small muted">Rivalry and playoff games have a louder crowd. Playoff games can't end in a tie. Win a Championship Bowl for a trophy presentation.</p></div>`);
};

// ---------------- final whistle: player of the game, highlights, trophy ceremony, records ----------------
const _xEndGame = endGame;
endGame = function () {
  _xEndGame();
  if (!M || M.opts.practice || M._xEnded) return;
  M._xEnded = true;
  xRecordGame();
};
function xRecordGame() {
  const us = userSide(), them = other(us), su = M.score[us], st = M.score[them];
  const won = su > st, tie = su === st;
  const S = Object.values(M.stats).filter(s => s.p && M.pside[s.p.id] === us);
  const sum = k => S.reduce((a, s) => a + (s[k] || 0), 0);
  const c = xCareer();
  c.g++; if (won) c.w++; else if (tie) c.t++; else c.l++;
  c.pf += su; c.pa += st; c.pyds += sum('pyds'); c.ryds += sum('rush'); c.td += sum('ptd') + sum('rutd'); c.sacks += sum('sack'); c.ints += sum('dint');
  c.long = Math.max(c.long, M.xLong || 0); if (won) c.best = Math.max(c.best, su - st);
  if (won && M.opts.title) c.titles++;
  if (won && M.opts.daily) { const d = xLoad(XK.daily, {}); if (d.done !== M.opts.daily.key && xDailyMet(M.opts.daily, su, st, sum)) { d.done = M.opts.daily.key; d.wins = (d.wins || 0) + 1; xSave(XK.daily, d); c.daily = d.wins; M.xDailyWon = true; } }
  else if (M.opts.daily) M.xDailyFail = true;
  xSave(XK.car, c);
  if (won) {
    xUnlock('firstWin');
    if (st === 0) xUnlock('shutout');
    if (su - st >= 28) xUnlock('blowout');
    if ((M.xMaxDef || 0) >= 14) xUnlock('comeback');
    if (M.qtr >= 5) xUnlock('walkoff');
    if (M.wx && M.wx.k === 'snow') xUnlock('snowGlobe');
    if (M.light === 'night') xUnlock('lights');
    if (M.opts.rivalry) xUnlock('rival');
    if (GSET.diff === 'allpro' || GSET.diff === 'hof') xUnlock('allPro');
    if (M.opts.title) { xUnlock('champ'); if (c.titles >= 3) xUnlock('dynasty'); }
  }
  if (sum('pyds') >= 350) xUnlock('airRaid');
  if (sum('rush') >= 200) xUnlock('ground');
  if (sum('sack') >= 5) xUnlock('sackParty');
  if (sum('dint') >= 3) xUnlock('ballHawks');
  if (c.w >= 10) xUnlock('wins10');
  if (c.w >= 50) xUnlock('wins50');
  if (M.xDailyWon) { xUnlock('daily'); if (c.daily >= 5) xUnlock('daily5'); }
  xRefreshFinal();
}
function xGameLine(s) {
  const p = [];
  if (s.att) p.push(`${s.cmp || 0}/${s.att} passing, ${s.pyds || 0} yds, ${s.ptd || 0} TD${s.int ? ', ' + s.int + ' INT' : ''}`);
  if (s.car) p.push(`${s.car} carries, ${s.rush || 0} yds${s.rutd ? ', ' + s.rutd + ' TD' : ''}`);
  if (s.rec) p.push(`${s.rec} catches, ${s.ryds || 0} yds${s.rtd ? ', ' + s.rtd + ' TD' : ''}`);
  if (s.tkl || s.sack || s.dint) p.push([s.tkl ? s.tkl + ' tackles' : '', s.sack ? s.sack + ' sacks' : '', s.dint ? s.dint + ' INT' : ''].filter(Boolean).join(', '));
  if (s.fgm) p.push(`${s.fgm} field goals`);
  return p.join(' · ');
}
function xPotg() {
  let best = null, bs = 0;
  for (const s of Object.values(M.stats)) { if (!s.p || s.p._filler || !M.pside[s.p.id]) continue; const v = offScore(s) + defScore(s) * 1.4 + (s.fgm || 0) * 2.5; if (v > bs) { bs = v; best = s; } }
  return best;
}
const _xShowFinal = GameUI.showFinal;
GameUI.showFinal = function () { _xShowFinal.call(GameUI); xRefreshFinal(); };
function xRefreshFinal() {
  const box = $('#final .mbox'); if (!box || !M) return;
  box.querySelectorAll('.xextra').forEach(e => e.remove());
  const us = userSide(), won = M.score[us] > M.score[other(us)];
  const pg = xPotg();
  const lead = box.querySelector('.leaders');
  if (pg && lead) lead.insertAdjacentHTML('beforebegin', `<div class="xpotg xextra">⭐ PLAYER OF THE GAME: <b>${esc(M.T[M.pside[pg.p.id]].team.abbr)} ${pg.p.pos} ${esc(pname(pg.p))}</b><br><small>${esc(xGameLine(pg))}</small></div>`);
  if (M.opts.daily) lead && lead.insertAdjacentHTML('afterend', `<p class="xextra ${M.xDailyWon ? 'pos' : 'neg'}">DAILY CHALLENGE: ${esc(M.opts.daily.goal)} — ${M.xDailyWon ? 'COMPLETE! ✓' : 'NOT THIS TIME. TRY AGAIN.'}</p>`);
  if (M.xNewAch && M.xNewAch.length) lead && lead.insertAdjacentHTML('afterend', `<p class="xextra xnewach">🏆 UNLOCKED: ${M.xNewAch.map(id => ACH_N[id][1]).join(' · ')}</p>`);
  const btns = box.querySelector('.center');
  if (btns && M.xHL && M.xHL.length) btns.insertAdjacentHTML('afterbegin', `<button class="btn xextra" data-act="xHighlights">▶ HIGHLIGHTS (${M.xHL.length})</button>`);
  if (btns && !M.opts.franchise && (M.opts.quick || M.opts.daily)) { const nb = btns.querySelector('[data-act="finishGame"]'); if (nb) nb.textContent = M.opts.daily ? 'DONE' : 'PLAY AGAIN'; }
  if (M.opts.title && won && !box.querySelector('.xcer')) {
    const t = M.T[us].team;
    box.insertAdjacentHTML('afterbegin', `<div class="xcer xextra"><canvas id="xCerCv" width="80" height="132"></canvas><h2>CHAMPIONS!</h2><p>The ${esc(t.city)} ${esc(t.name)} win the Championship Bowl</p></div>`);
    xCeremony(t);
  }
}
function xCeremony(t) {
  const cv = $('#xCerCv'); if (!cv) return;
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  let n = 0;
  if (!M._xCerOn) { M._xCerOn = true; SFX.band && SFX.band(); SFX.swell(2, 6); }
  const loop = ts => {
    if (!cv.isConnected) return;
    c.clearRect(0, 0, 80, 132); drawTrophy(c, 40, 128, ts / 1000, 2);
    if (M && M.confetti && n++ % 90 === 0) spawnConfetti(M.confetti, [t.c1, t.c2, '#ffd000', '#ffffff']);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// ---------------- halftime show and adjustments ----------------
const _xShowHalftime = GameUI.showHalftime;
GameUI.showHalftime = function () {
  if (M.opts.practice || M.xBand) return xHalftimePanel();
  M.xBand = { t: 0, done: false, beat: 0 };
  GameUI.hidePlaycall();
};
function xHalftimePanel() {
  _xShowHalftime.call(GameUI);
  const ch = $('#pc .choice'); if (!ch) return;
  if (M.watch) return; // just watching: neither team is yours to adjust
  const A = [['run', 'POUND THE ROCK', 'Run blocking +4'], ['pass', 'AIR IT OUT', 'Accuracy +3, hands +2'], ['press', 'BRING THE HEAT', 'Pass rush +4, faster blitzes'], ['cover', 'LOCK IT DOWN', 'Coverage +4, tackling +2']];
  const h2 = ch.querySelector('h2');
  h2 && h2.insertAdjacentHTML('afterend', `<p class="small">SECOND-HALF ADJUSTMENT — pick one for the rest of the game:</p><div class="xadj">${A.map(([k, n, d]) => `<button class="fopt ${M.xAdj === k ? 'on' : ''}" data-act="xAdj" data-k="${k}" ${M.xAdj ? 'disabled' : ''}><b>${n}</b><small>${d}</small></button>`).join('')}</div>`);
}
function xAdjust(k) {
  if (M.xAdj) return;
  const u = M.T[userSide()], m = u.mods = Object.assign({}, u.mods);
  const add = (key, v) => { m[key] = (m[key] || 0) + v; };
  if (k === 'run') add('rblk', 4);
  else if (k === 'pass') { add('acc', 3); add('cth', 2); }
  else if (k === 'press') { add('prs', 4); add('blitz', 0.06); }
  else if (k === 'cover') { add('cov', 4); add('tck', 2); }
  M.xAdj = k; toast('Adjustment locked in for the second half');
  xHalftimePanel();
}
function xBandTick(dt) {
  const B = M.xBand; if (!B || B.done) return;
  B.t += dt; B.beat -= dt;
  if (B.beat <= 0) { B.beat = 2.2; SFX.band && SFX.band(); }
  const skip = B.t > 0.6 && (KEYS[' '] || KEYS.Enter || PTR.clickQueue.length);
  if (B.t > 8 || skip) { B.done = true; KEYS[' '] = false; KEYS.Enter = false; PTR.clickQueue.length = 0; xHalftimePanel(); }
}
function xBandDraw(ctx) {
  const B = M.xBand; if (!B || B.done) return;
  const t = B.t, col = M.T.home.uni, cols = 7, rows = 4;
  ctx.fillStyle = 'rgba(8,6,20,0.25)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // march in, play in place, march off
  const cx = t < 2.6 ? -120 + (t / 2.6) * (VIEW_W / 2 + 120) : t < 5.8 ? VIEW_W / 2 : VIEW_W / 2 + (t - 5.8) * 150;
  const marching = t < 2.6 || t >= 5.8;
  const list = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = cx + (c - (cols - 1) / 2) * 16 - r * 4, y = VIEW_H / 2 - 18 + r * 15;
    const bob = !marching ? Math.round(Math.sin(t * 9 + c + r) * 1.2) : 0;
    list.push({ x, y: y + bob, pl: { pose: marching ? 'run' : 'stand', phase: t * 1.6 + (c + r) * 0.25, face: 1, col, skin: SKINS[(c * 3 + r) % SKINS.length], stride: 0.6, headwear: 'cap' } });
  }
  list.push({ x: cx + ((cols + 1) / 2) * 16 + 8, y: VIEW_H / 2 - 4, pl: { pose: marching ? 'run' : 'celebrate', phase: t * 1.6, face: 1, col: Object.assign({}, col, { jersey: '#ffffff', helmet: col.trim }), skin: SKINS[1], stride: 0.7, headwear: 'cap' } });
  for (const o of list.sort((a, b) => a.y - b.y)) if (o.x > -20 && o.x < VIEW_W + 20) drawPlayer(ctx, Math.round(o.x), Math.round(o.y), o.pl, t);
  if (!marching) { ctx.fillStyle = '#ffd000'; for (let i = 0; i < 6; i++) { const k = (t * 0.8 + i / 6) % 1; ctx.fillRect(Math.round(cx - 50 + i * 20 + Math.sin(k * 6 + i) * 4), Math.round(VIEW_H / 2 - 30 - k * 40), 2, 2); } }
  drawText(ctx, 'HALFTIME SHOW', VIEW_W / 2, 22, 2, '#ffd000', 'center', '#000');
  drawText(ctx, `THE ${M.T.home.team.name} MARCHING BAND`, VIEW_W / 2, 38, 1, '#ffffff', 'center', '#000');
  if (Math.floor(t * 2) % 2) drawText(ctx, 'SPACE / TAP TO SKIP', VIEW_W / 2, VIEW_H - 14, 1, '#9a9ab0', 'center', '#000');
}

// ---------------- practice mode ----------------
const DRILLS = [
  { id: 'open', n: 'OPEN FIELD · OWN 25', side: 'off', los: 25 },
  { id: 'red', n: 'RED ZONE · OPP 20', side: 'off', los: 80 },
  { id: 'goal', n: 'GOAL LINE · OPP 3', side: 'off', los: 97, togo: 3 },
  { id: 'back', n: 'BACKED UP · OWN 3', side: 'off', los: 3 },
  { id: 'long', n: '3RD & 12 AT MIDFIELD', side: 'off', los: 50, down: 3, togo: 12 },
  { id: 'twomin', n: 'TWO-MINUTE DRILL · OWN 20', side: 'off', los: 20, clock: 120 },
  { id: 'dstop', n: 'DEFENSE · STOP THE DRIVE', side: 'def', los: 25 },
  { id: 'dgoal', n: 'DEFENSE · GOAL-LINE STAND', side: 'def', los: 95, togo: 5 },
];
function xDrillReset() {
  const D = M.opts.practice, us = userSide();
  M.poss = D.side === 'off' ? us : other(us);
  M.los = D.los; M.down = D.down || 1; M.togo = Math.min(D.togo || 10, 100 - D.los); M.ballY = MID_Y;
  M.clock = D.clock || M.qlen; M.qtr = D.clock ? 2 : 1; M.twoPt = null; M.hurry = false; M.lastRunoff = 0;
  M.T.home.to = 3; M.T.away.to = 3; restAll(100); M.xDrillClockSet = true;
}
const _xKickoffTo = kickoffTo;
kickoffTo = function (side, sub, from) {
  if (M && M.opts && M.opts.practice) {
    queueBanner('PRACTICE', M.opts.practice.n + (M.xPrStarted ? ' · RESET' : ''), M.xPrStarted ? 1.2 : 2, '#7dd8ff'); M.xPrStarted = true;
    queueBanner(null, null, 0, null, () => { xDrillReset(); toPlaycall(); });
    return;
  }
  _xKickoffTo(side, sub, from);
};
const _xCheckQuarter = checkQuarter;
checkQuarter = function () {
  if (M && M.opts && M.opts.practice) {
    if (M.clock > 0) return false;
    queueBanner('TIME!', 'DRILL OVER', 1.5, '#ffd000');
    queueBanner(null, null, 0, null, () => { xDrillReset(); toPlaycall(); });
    return true;
  }
  return _xCheckQuarter();
};
const _xToPlaycall = toPlaycall;
toPlaycall = function () {
  if (M && M.opts && M.opts.practice && M.phase !== 'final') {
    const D = M.opts.practice, us = userSide();
    const wrong = D.side === 'off' ? M.poss !== us : M.poss === us;
    if (wrong || (D.clock && M.clock <= 0)) { pbpLog('Drill reset', 'q', us); xDrillReset(); }
    else if (!D.clock) M.clock = M.qlen;
  }
  _xToPlaycall();
};
function xPracticeModal() {
  const teams = xExTeams();
  modal(`<h2>PRACTICE</h2><p class="small muted">Run a drill as many times as you like. Nothing counts toward your record. The ball resets when the drill ends. Quit from the pause menu (ESC).</p>
    <label>Your team</label><select id="xPrT">${teams.map(t => `<option value="${t.id}">${esc(t.city + ' ' + t.name)}</option>`).join('')}</select>
    <label>Drill</label><div class="xadj">${DRILLS.map((d, i) => `<button class="fopt" data-act="xPrGo" data-i="${i}"><b>${esc(d.n)}</b><small>${d.side === 'off' ? 'You run the offense' : 'You play defense'}</small></button>`).join('')}</div>`, true);
}
function xExTeams() { if (!EX_TEAMS) { EX_TEAMS = TEAM_DATA.map((_, i) => makeTeam(i)); } return EX_TEAMS; }
function xStartPractice(i) {
  const teams = xExTeams(), u = teams[+$('#xPrT').value] || teams[0];
  let o = pick(teams.filter(t => t !== u));
  const D = Object.assign({}, DRILLS[i]);
  closeModal(); window.LEAGUE = null; SFX.init();
  startMatch({ home: u, away: o, userSide: 'home', qlen: 900, difficulty: 0, exhibition: true, practice: D, light: 'day', weather: { k: 'clear', wind: 2, dir: 1 }, onEnd: () => showTitle() });
}

// ---------------- quick play and the daily challenge ----------------
function xQuickPlay() {
  const teams = xExTeams(), u = pick(teams); let o = pick(teams); while (o === u) o = pick(teams);
  window.LEAGUE = null; SFX.init();
  const home = rnd() < 0.5;
  const cfg = { home: home ? u : o, away: home ? o : u, userSide: home ? 'home' : 'away', qlen: 180, difficulty: 0, exhibition: true, quick: true,
    homeOff: (home ? u : o).offPB, homeDef: (home ? u : o).defPB, awayOff: (home ? o : u).offPB, awayDef: (home ? o : u).defPB };
  cfg.onEnd = () => xQuickPlay();
  toast(`QUICK PLAY: you are the ${u.city} ${u.name}`);
  startMatch(cfg);
}
function xSeedRng(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
function xToday() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const DAILY_GOALS = [
  { k: 'win', goal: 'Win the game as the underdog' },
  { k: 'margin', goal: 'Win by 10 or more' },
  { k: 'd10', goal: 'Win and allow 10 points or fewer' },
  { k: 'ground', goal: 'Win with 120+ rushing yards' },
  { k: 'air', goal: 'Win with 250+ passing yards' },
  { k: 'comeback', goal: 'Win after trailing by 7 or more' },
];
function xDailySpec() {
  const key = xToday(), R = xSeedRng('pg-daily-' + key);
  const g = DAILY_GOALS[Math.floor(R() * DAILY_GOALS.length)];
  const ids = TEAM_DATA.map((_, i) => i), a = ids.splice(Math.floor(R() * ids.length), 1)[0], b = ids[Math.floor(R() * ids.length)];
  const wx = ['clear', 'clear', 'rain', 'snow', 'wind'][Math.floor(R() * 5)], light = ['day', 'dusk', 'night'][Math.floor(R() * 3)];
  return { key, goal: g.goal, k: g.k, u: a, o: b, wx, light, home: R() < 0.4 };
}
function xDailyMet(D, su, st, sum) {
  if (su <= st) return false;
  if (D.k === 'margin') return su - st >= 10;
  if (D.k === 'd10') return st <= 10;
  if (D.k === 'ground') return sum('rush') >= 120;
  if (D.k === 'air') return sum('pyds') >= 250;
  if (D.k === 'comeback') return (M.xMaxDef || 0) >= 7;
  return true;
}
function xDailyModal() {
  const D = xDailySpec(), teams = xExTeams(), done = xLoad(XK.daily, {}).done === D.key;
  let u = teams[D.u], o = teams[D.o];
  if (teamRatings(u).ovr > teamRatings(o).ovr) [u, o] = [o, u]; // you are always the underdog
  window._xDaily = { D, u, o };
  modal(`<h2>DAILY CHALLENGE · ${D.key}</h2>
    <div class="exgrid"><div class="panel">${teamPreview(u)}</div><div class="vs">VS</div><div class="panel">${teamPreview(o)}</div></div>
    <p>GOAL: <b class="warn">${esc(D.goal)}</b></p>
    <p class="small muted">${D.home ? 'At home' : 'On the road'} · ${D.light === 'day' ? 'Day game' : D.light === 'dusk' ? 'Dusk' : 'Night game'} · ${esc(WX[D.wx].n)} · 2-minute quarters · Pro difficulty. A new challenge every day. Completed: ${xLoad(XK.daily, {}).wins || 0}</p>
    ${done ? '<p class="pos">✓ You beat today\'s challenge. Play it again for fun, or come back tomorrow.</p>' : ''}
    <div class="center"><button class="btn big" data-act="xDailyGo">PLAY ▶</button></div>`, true);
}
function xDailyGo() {
  const { D, u, o } = window._xDaily; closeModal(); window.LEAGUE = null; SFX.init();
  const home = D.home;
  startMatch({ home: home ? u : o, away: home ? o : u, userSide: home ? 'home' : 'away', qlen: 120, difficulty: 0, exhibition: true, daily: D,
    light: D.light, weather: { k: D.wx, wind: D.wx === 'wind' ? 20 : 5, dir: 1 },
    homeOff: (home ? u : o).offPB, homeDef: (home ? u : o).defPB, awayOff: (home ? o : u).offPB, awayDef: (home ? o : u).defPB, onEnd: () => showTitle() });
}

// ---------------- trophy room ----------------
function xTrophyRoom() {
  const c = xCareer(), got = xAchGot(), n = Object.keys(got).filter(k => ACH_N[k]).length;
  const pct = c.g ? Math.round(c.w / c.g * 100) : 0;
  const box = (k, v) => `<div><small>${k}</small><b>${v}</b></div>`;
  modal(`<h2>TROPHY ROOM</h2><p class="small muted">Your record across every game on this device: franchise, exhibition, quick play and daily challenges.</p>
    <div class="careergrid">${box('RECORD', `${c.w}-${c.l}${c.t ? '-' + c.t : ''}`)}${box('WIN %', pct + '%')}${box('TITLES', c.titles)}${box('POINTS', `${c.pf}-${c.pa}`)}
    ${box('PASS YDS', c.pyds)}${box('RUSH YDS', c.ryds)}${box('TOUCHDOWNS', c.td)}${box('SACKS', c.sacks)}${box('INTS', c.ints)}${box('LONGEST PLAY', c.long + ' yd')}${box('BIGGEST WIN', '+' + c.best)}${box('DAILY WINS', c.daily)}</div>
    <h3>ACHIEVEMENTS ${n}/${ACHS.length}</h3>
    <div class="achgrid">${ACHS.map(([id, nm, d]) => `<div class="ach ${got[id] ? 'on' : ''}"><b>${got[id] ? '🏆' : '🔒'} ${nm}</b><small>${esc(d)}${got[id] ? ' · ' + new Date(got[id]).toLocaleDateString() : ''}</small></div>`).join('')}</div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}

// ---------------- title screen: info line, rotating tips ----------------
const TIPS = [
  'TIP: Hold a receiver number for a soft lob over the defense, tap it for a bullet.',
  'TIP: Trick plays sit under your playbook on the play-call screen. Fakes appear on 4th down.',
  'TIP: Spotted just short of a first down? Throw the red challenge flag.',
  'TIP: Big plays swing MOMENTUM. Ride it while it lasts.',
  'TIP: Pick a second-half adjustment at halftime to fix what isn\'t working.',
  'TIP: Division rivals bring a louder crowd and throwback uniforms.',
  'TIP: Hot players get +2 to every rating until they cool off.',
  'TIP: Underpaid stars may hold out. Extend them to get them back.',
  'TIP: Team First veterans give you a hometown discount on extensions.',
  'TIP: Press C in a game to change the camera angle.',
  'TIP: A new Daily Challenge unlocks every day.',
  'TIP: Plug in a controller: D-pad / stick to move, A to snap and juke, face buttons to throw.',
  'TIP: Practice any situation from the main menu: red zone, two-minute drill, goal-line stand.',
];
let _xTipI = Math.floor(Math.random() * TIPS.length);
setInterval(() => { const el = $('#xTip'); if (el && xOn('#title')) { _xTipI = (_xTipI + 1) % TIPS.length; el.textContent = TIPS[_xTipI]; } }, 6000);
function xTitleInfo() {
  const el = $('#xTitleInfo'); if (!el) return;
  const c = xCareer(), n = Object.keys(xAchGot()).filter(k => ACH_N[k]).length;
  const pad = navigator.getGamepads && Array.from(navigator.getGamepads()).some(Boolean);
  el.textContent = `CAREER ${c.w}-${c.l}${c.t ? '-' + c.t : ''} · ${c.titles} TITLE${c.titles === 1 ? '' : 'S'} · ${n}/${ACHS.length} ACHIEVEMENTS${pad ? ' · 🎮 CONTROLLER READY' : ''}`;
  const db = $('#btnDaily'); if (db) db.classList.toggle('done', xLoad(XK.daily, {}).done === xToday());
  const tip = $('#xTip'); if (tip) tip.textContent = TIPS[_xTipI];
}
const _xShowTitle = showTitle;
showTitle = function () { _xShowTitle(); xTitleInfo(); };

// ---------------- franchise: hot streaks, holdouts, hometown discounts ----------------
const STREAK_THR = { QB: 22, RB: 14, WR: 12, TE: 10, DL: 7, LB: 8, CB: 6, S: 6 };
function xStreaks() {
  const L = window.LEAGUE; if (!L) return;
  const t = userTeam();
  for (const p of t.roster) {
    const thr = STREAK_THR[p.pos]; if (!thr) continue;
    const s = p.stats || {}, sc = offScore(s) + defScore(s);
    if (p._sb == null || sc < p._sb) { p._sb = sc; continue; }
    const g = sc - p._sb; p._sb = sc;
    if (g >= thr) { p.hot = (p.hot || 0) + 1; if (p.hot === 2) L.news.unshift(`🔥 ${t.abbr} ${p.pos} ${p.fn} ${p.ln} is on a hot streak: +2 to every rating while it lasts.`); }
    else if (g < thr * 0.5) { if (p.hot >= 2) L.news.unshift(`${t.abbr} ${p.pos} ${p.fn} ${p.ln} has cooled off.`); p.hot = 0; }
  }
}
const _xAdvanceWeek = advanceWeek;
advanceWeek = function () { try { xStreaks(); } catch (e) { } return _xAdvanceWeek.apply(this, arguments); };
const _xStartNewSeason = startNewSeason;
startNewSeason = function () {
  const r = _xStartNewSeason.apply(this, arguments);
  try { xHoldouts(); } catch (e) { }
  return r;
};
function xHoldouts() {
  const L = LEAGUE, t = userTeam();
  for (const p of t.roster) { p.holdout = false; p.hot = 0; p._sb = null; }
  const cand = t.roster.filter(p => p.ovr >= 82 && (p.pers === 'Money Motivated' || p.pers === 'Diva') && !p.ext && p.contract.yrs <= 2 && p.contract.sal < marketValue(p, L.cap) * 0.7);
  if (!cand.length || rnd() > 0.6) return;
  const p = cand.sort((a, b) => b.ovr - a.ovr)[0];
  p.holdout = true; p.mor = Math.max(0, (p.mor || 60) - 10);
  L.news.unshift(`HOLDOUT: ${t.abbr} ${p.pos} ${p.fn} ${p.ln} won't play until he gets a new contract.`);
  saveLeague();
}
function xHoldoutCheck(t) {
  for (const p of t.roster) if (p.holdout && (p.ext || p.contract.sal >= marketValue(p, LEAGUE.cap) * 0.85)) { p.holdout = false; p.mor = Math.min(100, (p.mor || 50) + 12); LEAGUE.news.unshift(`${t.abbr} ${p.pos} ${p.fn} ${p.ln} ends his holdout and reports to the team.`); }
}
const _xLineup = lineup;
lineup = function (team) {
  const o = _xLineup(team);
  const L = window.LEAGUE;
  if (L && team && team.id === L.user && team.roster.some(p => p.holdout)) {
    xHoldoutCheck(team);
    for (const pos in o) { const a = o[pos]; o[pos] = a.filter(p => !p.holdout).concat(a.filter(p => p.holdout)); }
  }
  return o;
};
const _xAskFor = askFor;
askFor = function (p, team, kind) {
  const r = _xAskFor(p, team, kind);
  const L = window.LEAGUE;
  if (kind === 'ext' && p.pers === 'Team First' && p.exp >= 4) { r.aav = round2(r.aav * 0.9); r.disc = true; }
  if (p.holdout) r.aav = round2(r.aav * 1.1);
  return r;
};
const _xNegotiate = negotiate;
negotiate = function (id, kind) {
  _xNegotiate(id, kind);
  const f = findPlayer(id); if (!f) return;
  const h2 = $('#modal h2'); if (!h2) return;
  const a = askFor(f.p, userTeam(), kind);
  if (a.disc) h2.insertAdjacentHTML('afterend', '<p class="small pos">HOMETOWN DISCOUNT: he likes it here and will take about 10% less.</p>');
  if (f.p.holdout) h2.insertAdjacentHTML('afterend', '<p class="small neg">HOLDING OUT: he wants about 10% more, and won\'t play until he signs.</p>');
};
const _xPlayerModal = playerModal;
playerModal = function (id) {
  _xPlayerModal(id);
  const f = findPlayer(id), h2 = $('#modal h2'); if (!f || !h2) return;
  if (f.p.hot >= 2) h2.insertAdjacentHTML('beforeend', ' <span class="badge hot">🔥 HOT STREAK +2</span>');
  if (f.p.holdout) h2.insertAdjacentHTML('beforeend', ' <span class="badge hold">HOLDOUT</span>');
};
const _xRHome = Hub.r_home;
Hub.r_home = function () {
  let html = _xRHome.call(Hub);
  try {
    const L = LEAGUE, t = userTeam(); xHoldoutCheck(t);
    const parts = [];
    if (L.phase === 'regular') {
      const g = gameForTeam(L.week, L.user);
      if (g) { const o = L.teams[g.h === L.user ? g.a : g.h]; if (o.conf === t.conf && o.div === t.div) parts.push(`<p><span class="badge r">RIVALRY WEEK</span> Division rival ${esc(o.city)} ${esc(o.name)}: louder crowd, throwback uniforms, bragging rights.</p>`); }
    } else if (L.phase === 'playoffs' && userPlayoffGame()) parts.push(`<p><span class="badge y">${esc(PO_ROUNDS[L.playoffs.round].toUpperCase())}</span> Win or go home. The building will be rocking.</p>`);
    const hot = t.roster.filter(p => p.hot >= 2);
    if (hot.length) parts.push(`<p class="small">🔥 HOT: ${hot.map(p => `<span class="link" data-act="player" data-id="${p.id}">${p.pos} ${esc(pname(p))}</span>`).join(' · ')} <span class="muted">(+2 to every rating)</span></p>`);
    const ho = t.roster.filter(p => p.holdout);
    if (ho.length) parts.push(`<p class="small neg">HOLDOUT: ${ho.map(p => `<span class="link" data-act="player" data-id="${p.id}">${p.pos} ${esc(pname(p))}</span>`).join(' · ')} won't play until he gets a new deal. <button class="btn xs" data-act="tab" data-tab="contracts">CONTRACTS</button></p>`);
    if (parts.length) {
      const i = html.indexOf('<h3>LOCKER ROOM</h3>'), j = i > 0 ? html.lastIndexOf('<div class="panel', i) : -1;
      const panel = `<div class="panel"><h3>THIS WEEK</h3>${parts.join('')}</div>`;
      html = j > 0 ? html.slice(0, j) + panel + html.slice(j) : html + panel;
    }
  } catch (e) { }
  return html;
};
// an unbeaten regular season
const _xStartPlayoffs = startPlayoffs;
startPlayoffs = function () {
  try { const t = userTeam(); if (t.l === 0 && t.t === 0 && t.w >= 17) xUnlock('perfect'); } catch (e) { }
  return _xStartPlayoffs.apply(this, arguments);
};

// ---------------- press conference ----------------
const PRESS = {
  win: ['Big win today. What made the difference?', [['Our guys executed. All the credit goes to the players.', { mor: 4 }], ['The staff had a great plan and we stuck to it.', { sec: 3, mor: -1 }], ['We were the better team, plain and simple.', { fans: 4, mor: 1 }]]],
  loss: ['Tough loss. What went wrong out there?', [['That one is on me. I have to coach better.', { mor: 3, sec: -2 }], ['We didn\'t execute. The players have to be better.', { mor: -4, fire: 1 }], ['Credit to them. We\'ll learn from it and move on.', { mor: 1, fans: 1 }]]],
  blowout: ['That got ugly. Was the effort there today?', [['No. There will be changes this week.', { mor: -5, fire: 1, sec: 1 }], ['The effort was fine. The execution wasn\'t.', { mor: 2 }], ['No comment.', { fans: -3 }]]],
  rival: ['You beat your rival. What does that mean to this city?', [['It\'s one game on the schedule. We move on.', { mor: 1, sec: 1 }], ['This city owns that rivalry now!', { fans: 6, mor: 2 }], ['Our fans deserved this one.', { fans: 4 }]]],
  rivalL: ['You lost to your rival. How do the fans get over that?', [['We\'ll see them again, and we\'ll be ready.', { fire: 1, fans: 1 }], ['They were the better team today.', { mor: 1, fans: -3 }], ['I don\'t care about rivalries. I care about wins.', { sec: 1, fans: -2 }]]],
  playoff: ['Playoff football. How do you handle the pressure?', [['Pressure is a privilege. We\'ve earned this.', { mor: 3 }], ['Same as any week. Prepare and execute.', { sec: 2 }], ['We\'re going all the way.', { fans: 5, fire: 1 }]]],
  champ: ['CHAMPIONS! What do you want to say to the fans?', [['This one is for you. Enjoy it!', { fans: 8, mor: 3 }], ['I\'m so proud of this group of players.', { mor: 6 }], ['We\'re not done. We want another one.', { sec: 4, fire: 1 }]]],
  next: ['What\'s the focus going into next week?', [['Back to work. Fundamentals.', { fire: 1 }], ['Rest up and get healthy.', { mor: 2 }], ['We\'re going to put on a show.', { fans: 3, mor: -1 }]]],
};
function xPress(info) {
  if (!window.LEAGUE) return;
  const won = info.us > info.them, d = info.us - info.them;
  let q1 = info.title && won ? 'champ' : info.rivalry ? (won ? 'rival' : d < 0 ? 'rivalL' : 'win') : info.playoff && won ? 'playoff' : won ? 'win' : d <= -21 ? 'blowout' : 'loss';
  const qs = [q1]; if (!(info.title && won) && !(info.playoff && !won)) qs.push('next');
  window._xPress = { qs, i: 0, sum: { mor: 0, fans: 0, sec: 0, fire: 0 }, info };
  xPressShow();
}
function xPressShow() {
  const P = window._xPress, k = P.qs[P.i], [q, ans] = PRESS[k];
  modal(`<div class="xpress"><h2>PRESS CONFERENCE</h2><p class="small muted">${P.info.us}-${P.info.them} ${P.info.us > P.info.them ? 'win' : P.info.us < P.info.them ? 'loss' : 'tie'} vs ${esc(P.info.opp.city)} · question ${P.i + 1} of ${P.qs.length}</p>
    <q>${esc(q)}</q>${ans.map(([a], i) => `<button class="fopt" data-act="xPressA" data-i="${i}"><b>“${esc(a)}”</b></button>`).join('')}
    <div class="center"><button class="btn sm" data-act="xPressSkip">SKIP THE PRESSER</button></div></div>`);
}
function xPressAnswer(i) {
  const P = window._xPress, [, ans] = PRESS[P.qs[P.i]], fx = ans[i][1];
  for (const k in fx) P.sum[k] += fx[k];
  P.i++;
  if (P.i < P.qs.length) return xPressShow();
  const L = LEAGUE, t = userTeam(), S = P.sum;
  if (S.mor) for (const p of t.roster) { ensureMor(p); p.mor = xClamp(p.mor + S.mor, 0, 100); }
  if (S.fans && t.fans != null) t.fans = xClamp(t.fans + S.fans, 0, 100);
  if (S.sec && L.owner) L.owner.sec = xClamp(L.owner.sec + S.sec, 0, 100);
  if (S.fire) t._fire = 1;
  saveLeague(); Hub.render();
  const fx2 = [S.mor ? `Team morale ${S.mor > 0 ? '+' : ''}${S.mor}` : '', S.fans ? `Fans ${S.fans > 0 ? '+' : ''}${S.fans}` : '', S.sec ? `Owner ${S.sec > 0 ? '+' : ''}${S.sec}` : '', S.fire ? 'Team fired up for next game' : ''].filter(Boolean);
  modal(`<div class="xpress"><h2>THAT'S A WRAP</h2><p>${fx2.length ? fx2.join(' · ') : 'Nothing you said made waves.'}</p><div class="center"><button class="btn" data-act="closeModal">BACK TO THE OFFICE</button></div></div>`);
}

// simulated franchise games get a press conference too
const _xSimFranchiseGame = simFranchiseGame;
simFranchiseGame = function () {
  const L = window.LEAGUE; let g = null, flags = {};
  try {
    if (L && L.phase === 'playoffs') { g = userPlayoffGame(); if (g) flags = { playoff: true, title: L.playoffs.round === PO_ROUNDS.length - 1 }; }
    else if (L && L.phase === 'regular') g = gameForTeam(L.week, L.user);
  } catch (e) { g = null; }
  const r = _xSimFranchiseGame.apply(this, arguments);
  try {
    if (g && g.played && g.hs != null && GSET.press) {
      const home = g.h === L.user, opp = L.teams[home ? g.a : g.h], me = L.teams[L.user];
      const info = { us: home ? g.hs : g.as, them: home ? g.as : g.hs, opp, rivalry: opp.conf === me.conf && opp.div === me.div, playoff: !!flags.playoff, title: !!flags.title };
      setTimeout(() => {
        // a season-end popup (e.g. the owner review) waits until the presser is done
        const m = $('#modal'); if (m && m.classList.contains('on') && m.innerHTML) window._xAfterPress = m.innerHTML;
        xPress(info);
      }, 80);
    }
  } catch (e) { }
  return r;
};
const _xCloseModal = closeModal;
closeModal = function () {
  _xCloseModal.apply(this, arguments);
  const h = window._xAfterPress;
  if (h) { window._xAfterPress = null; const m = $('#modal'); m.innerHTML = h; m.classList.add('on'); }
};

// ---------------- help ----------------
const _xShowHelp = showHelp;
showHelp = function () {
  _xShowHelp();
  const h = $('#modal .help'); if (!h) return;
  h.insertAdjacentHTML('afterbegin', `<h3>NEW IN THIS VERSION</h3>
  <p><b>Main menu:</b> QUICK PLAY drops you into a random matchup. DAILY CHALLENGE gives everyone the same underdog game and goal each day. PRACTICE runs any situation over and over (red zone, goal line, two-minute drill, goal-line stand). TROPHY ROOM shows your career record and achievements.</p>
  <p><b>Trick plays:</b> Flea Flicker, End Around, Fake Spike and QB Draw sit under your playbook. On 4th down you can fake the punt or the field goal. The defense is fooled for a moment.</p>
  <p><b>Coach's challenge:</b> when the ball is spotted inches from the line to gain, a red flag button appears before the next play. Two per game; losing one costs a timeout.</p>
  <p><b>Momentum:</b> big plays fill the bar over the score bug. The team with momentum plays a little better until it fades.</p>
  <p><b>Halftime:</b> the home band puts on a show (SPACE skips), then pick a second-half adjustment.</p>
  <p><b>Big games:</b> division rivals, playoffs and the Championship Bowl have intro banners, louder crowds and special uniforms. Win the title for a trophy presentation. Every game ends with a PLAYER OF THE GAME and a HIGHLIGHTS reel of the biggest plays.</p>
  <p><b>Franchise:</b> players who string good games together get HOT (+2 to every rating). Underpaid stars may HOLD OUT until you extend them. Team First veterans take a hometown discount. After each game, answer the media at a PRESS CONFERENCE.</p>
  <p><b>Exhibition:</b> pick the time of day, weather, stakes and both teams' uniforms (home, away whites, color rush, throwback).</p>
  <p><b>Controller:</b> stick / D-pad move, A snap / juke / switch, B spin, X stiff arm, Y hurdle, RB dive, LB / RT sprint, START pause. When your QB has the ball, A B X Y RB throw to receivers 1-5 (hold for a lob). In menus the D-pad moves and A selects; B goes back.</p>`);
};

// ---------------- the crowd reacts during the play, not just after it ----------------
// [who the moment favors, how big, how long]
const CROWD_REACT = {
  'BIG HIT!': ['def', 1.1, 1.6], 'UPENDED!': ['def', 1.4, 2], 'SACK!': ['def', 1.2, 1.8], 'BROKEN UP': ['def', 0.7, 1.2],
  'PICKED!': ['def', 1.5, 2.4], 'TIPPED!': ['def', 0.6, 1],
  'BROKEN TACKLE': ['off', 0.8, 1.4], 'JUKED!': ['off', 0.8, 1.3], 'SPIN MOVE!': ['off', 0.8, 1.3], 'STIFF ARM!': ['off', 0.9, 1.4], 'HURDLE!': ['off', 1.1, 1.6],
  'TOE TAP!': ['off', 1, 1.6], 'DIVING CATCH!': ['off', 1.1, 1.7],
};
function xCrowdReact(side, lvl, dur) {
  if (!M || M.replay || (M.opts && M.opts.practice)) return;
  // the home crowd is the loud one; road fans still make some noise
  const q4 = M.qtr >= 4 ? 1.2 : 1;
  if (side === 'home') SFX.swell(Math.min(1.6, lvl * q4), dur); else SFX.swell(Math.min(0.9, lvl * 0.55 * q4), dur * 0.8);
  M.hype = Math.max(M.hype || 0, lvl * 1.2); M.hypeTeam = M.T[side].team; // fans on their feet
  M.surgeCD = Math.max(M.surgeCD || 0, 3);
}
const _xFloatText = floatText;
floatText = function (x, y, txt, col) {
  _xFloatText(x, y, txt, col);
  const r = CROWD_REACT[txt];
  if (r && M && M.T && M.phase !== 'replay') xCrowdReact(r[0] === 'off' ? M.poss : other(M.poss), r[1], r[2]);
};
// a deep ball in the air and a runner breaking into the open build the noise as it happens
function xLiveCrowd() {
  const P = M.play, B = M.ball; if (!P || P.kick || P.over || !B) return;
  if (B.state === 'air' && !P.xDeep && B.tx != null && B.tx - M.los >= 22) { P.xDeep = true; xCrowdReact(M.poss, 0.7, 1.8); }
  const c = B.holder;
  if (B.state === 'held' && c && c.team && c.team.side === M.poss && !P.xOpen && c.x - M.los >= 12) {
    let near = 99; for (const e of M.ents) if (e.side === 'def' && !e.fall) near = Math.min(near, Math.hypot(e.x - c.x, e.y - c.y));
    if (near > 5) { P.xOpen = true; xCrowdReact(M.poss, 1, 2.5); }
  }
}

// ---------------- update / render hooks ----------------
const _xUpdate = update;
update = function (dt) {
  _xUpdate(dt);
  if (M && M.phase === 'live' && !M.replay) xLiveCrowd();
  if (M && M.phase === 'halftime' && M.xBand && !M.xBand.done) xBandTick(dt);
};
const _xRender = renderMatch;
renderMatch = function (ctx) {
  _xRender(ctx);
  if (M && M.phase === 'halftime' && M.xBand && !M.xBand.done) xBandDraw(ctx);
};

// ---------------- clicks for the new buttons ----------------
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]'); if (!el) return;
  const d = el.dataset;
  switch (d.act) {
    case 'xQuick': xQuickPlay(); break;
    case 'xDaily': xDailyModal(); break;
    case 'xDailyGo': xDailyGo(); break;
    case 'xPractice': xPracticeModal(); break;
    case 'xPrGo': xStartPractice(+d.i); break;
    case 'xTrophy': xTrophyRoom(); break;
    case 'xTrick': { const t = TRICKS[+d.i]; if (t && M) callPlay(Object.assign({}, t)); break; }
    case 'xFake': { const t = FAKES[d.k]; if (t && M) { M.fourthGo = true; callPlay(Object.assign({}, t)); } break; }
    case 'xChallenge': xChallenge(); break;
    case 'xHighlights': xStartHighlights(); break;
    case 'xAdj': xAdjust(d.k); break;
    case 'xPressA': xPressAnswer(+d.i); break;
    case 'xPressSkip': closeModal(); break;
  }
});

// ---------------- controller support ----------------
const PAD = { prev: [], held: {}, nav: 0, ax: {}, tPress: {} };
window.addEventListener('gamepadconnected', () => { toast('🎮 Controller connected'); xTitleInfo(); });
window.addEventListener('gamepaddisconnected', () => { toast('Controller disconnected', true); xTitleInfo(); });
function xTopLayer() {
  if (xOn('#modal')) return $('#modal');
  if (xOn('#pauseOv')) return $('#pauseOv');
  if (xOn('#final')) return $('#final');
  if (xOn('#pc')) return $('#pc');
  if (xOn('#game')) return null; // on the field: buttons drive the players
  return document.querySelector('.screen.on');
}
function xFocusables(root) {
  return Array.from(root.querySelectorAll('button:not([disabled]), select, [data-act]')).filter(e => e.offsetParent !== null && !e.closest('.x'));
}
function xNav(root, dx, dy) {
  const list = xFocusables(root); if (!list.length) return;
  const cur = document.activeElement && list.includes(document.activeElement) ? document.activeElement : null;
  if (!cur) { const f = list.find(e => !e.classList.contains('musicBtn') && !e.classList.contains('x')) || list[0]; f.focus(); f.scrollIntoView && f.scrollIntoView({ block: 'nearest' }); return; }
  const r0 = cur.getBoundingClientRect(), c0 = { x: r0.left + r0.width / 2, y: r0.top + r0.height / 2 };
  let best = null;
  for (const pass of [0, 1]) { // first: buttons lined up in that direction; then anything roughly that way
    let bs = 1e9;
    for (const e of list) {
      if (e === cur) continue;
      const r = e.getBoundingClientRect(), c = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      const vx = c.x - c0.x, vy = c.y - c0.y;
      const along = dx ? vx * dx : vy * dy, across = dx ? Math.abs(vy) : Math.abs(vx);
      if (along <= 2) continue;
      const overlap = dx ? r.top < r0.bottom && r.bottom > r0.top : r.left < r0.right && r.right > r0.left;
      if (pass === 0 && !overlap) continue;
      if (pass === 1 && across > along * 2.5) continue;
      const s = along + across * (pass ? 0.6 : 0.1);
      if (s < bs) { bs = s; best = e; }
    }
    if (best) break;
  }
  if (best) { best.focus(); best.scrollIntoView && best.scrollIntoView({ block: 'nearest' }); }
}
function xPadPoll() {
  requestAnimationFrame(xPadPoll);
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = Array.from(pads || []).find(Boolean); if (!gp) return;
  const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
  const down = i => b(i) && !PAD.prev[i], up = i => !b(i) && PAD.prev[i];
  const ax = gp.axes || [0, 0];
  const L = b(14) || ax[0] < -0.45, R = b(15) || ax[0] > 0.45, U = b(12) || ax[1] < -0.45, D = b(13) || ax[1] > 0.45;
  const now = performance.now();
  const layer = xTopLayer();
  if (layer) {
    // menus: move focus, A selects, B backs out
    const dir = L ? [-1, 0] : R ? [1, 0] : U ? [0, -1] : D ? [0, 1] : null;
    if (dir && now > PAD.nav) { xNav(layer, dir[0], dir[1]); PAD.nav = now + (PAD.navHeld ? 140 : 300); PAD.navHeld = true; }
    if (!dir) { PAD.navHeld = false; PAD.nav = 0; }
    if (down(0)) { const a = document.activeElement; if (a && layer.contains(a) && a !== layer) a.click(); else xNav(layer, 0, 1); }
    if (down(1)) { if (xOn('#modal')) closeModal(); else if (xOn('#pauseOv') && M) { M.paused = false; GameUI.pause(false); } }
    if (down(9) && M && M._loop && M.phase !== 'final' && !xOn('#modal')) { M.paused = !M.paused; GameUI.pause(M.paused); }
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) if (PAD.held[k]) { KEYS[k] = false; PAD.held[k] = false; }
  } else if (M && M._loop) {
    const set = (k, on) => { if (on) { KEYS[k] = true; PAD.held[k] = true; } else if (PAD.held[k]) { KEYS[k] = false; PAD.held[k] = false; } };
    set('ArrowLeft', L); set('ArrowRight', R); set('ArrowUp', U); set('ArrowDown', D);
    const P = M.play, us = M.T && userSide();
    const qbHas = M.phase === 'live' && P && offC().isUser && M.ball && M.ball.holder === P.qb && P.qb.role === 'qb';
    const THROW = { 0: 1, 1: 2, 2: 3, 3: 4, 5: 5 };
    if (qbHas) {
      for (const i in THROW) { if (down(+i)) PAD.tPress[i] = now; if (up(+i) && PAD.tPress[i]) { (M.throwQ || (M.throwQ = [])).push({ n: THROW[i], lob: now - PAD.tPress[i] > 200 }); PAD.tPress[i] = 0; } }
      if (down(8)) KEYS.x = true;
    } else {
      PAD.tPress = {};
      if (down(0)) { if (M.phase === 'presnap' && offC().isUser) snapBall(); else { KEYS[' '] = true; setTimeout(() => KEYS[' '] = false, 40); } }
      if (down(1)) KEYS.Shift = true;
      if (M.phase === 'presnap') { if (down(2)) presnapKey('f'); if (down(3)) presnapKey(offC().isUser ? 'e' : 'r'); if (down(4)) presnapKey('q'); }
      else { set('f', b(2)); set('h', b(3)); set('v', b(5)); }
    }
    set('z', b(4) && M.phase !== 'presnap' || b(7));
    if (down(9) && M.phase !== 'final') { M.paused = !M.paused; GameUI.pause(M.paused); }
  }
  PAD.prev = gp.buttons.map(x => x.pressed);
}
requestAnimationFrame(xPadPoll);
