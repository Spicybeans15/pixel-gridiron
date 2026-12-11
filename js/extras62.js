// =====================================================================
// extras62: Phase A3, the broadcast package (no voice)
// - drive summary card after every score or change of possession
// - situational down tags (3RD & LONG, & INCHES, 4TH & GOAL, GOAL TO GO) and a red-zone bug edge
// - down and distance stay white; a penalty slides a yellow FLAG slab out of the bug
// - two-minute warning card (once per half, stops the clock) and END OF 1ST / 3RD line-score cards
// - coin toss: the visitors call it, the winner picks RECEIVE or DEFER (3 seconds, or the CPU decides)
// - pregame cold open: tale of the tape and a weather card, skippable with any key
// - storyline banners (at most one per quarter), team stat inserts in the huddle
// - telestrator path during replays, first-half review at halftime, THREE STARS at the final
// - night / big-game bug skins, playoff header, optional win-probability strip
// BROADCAST EXTRAS setting: FULL, SHORT (no cold open, instant toss) or OFF.
// =====================================================================
'use strict';
SETTING_ROWS.push(
  ['x62skip', 'BROADCAST EXTRAS', [['full', 'FULL'], ['short', 'SHORT'], ['off', 'OFF']], 'FULL: cold open, coin toss and every broadcast card. SHORT: no cold open and an instant coin toss. OFF: straight to kickoff. Any key skips a card.'],
  ['x62wp', 'WIN PROBABILITY', [[false, 'OFF'], [true, 'ON']], 'Shows a win-probability strip above the score bug in place of the momentum bar.'],
);
if (GSET.x62skip == null) GSET.x62skip = 'full';
function x62Show(kind) {
  const s = GSET.x62skip || 'full';
  if (s === 'off') return !['coldopen', 'toss', 'preview', 'freeze', 'drive', 'stat', 'story'].includes(kind);
  if (s === 'short') return kind !== 'coldopen' && kind !== 'preview';
  return true;
}
function x62Clock(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
function x62Elapsed() { return M.qtr >= 5 ? 4 * M.qlen + (M.qlen - M.clock) : (M.qtr - 1) * M.qlen + (M.qlen - M.clock); }
const X62_ORD = ['', '1ST', '2ND', '3RD', '4TH'];

// ---------------------------------------------------------------------
// lower-third cards (canvas; never block play; any key dismisses)
// ---------------------------------------------------------------------
function x62Card(kind, lines, ms, extra) {
  if (!M || !x62Show(kind)) return false;
  const Q = M.x62cards || (M.x62cards = []);
  Q.push(Object.assign({ kind, lines: lines.map(String), dur: (ms || 2400) / 1000, t: 0 }, extra || {}));
  (M.x62log || (M.x62log = [])).push({ kind, text: lines.join(' | ') });
  return true;
}
function x62DrawCards(ctx) {
  const Q = M.x62cards; if (!Q || !Q.length || M.replay || M.phase === 'final' || M.phase === 'halftime') return;
  const C = Q[0];
  const w = Math.max(...C.lines.map(l => textWidth(l, 1))) + 12, h = 6 + C.lines.length * 8 + (C.marks ? 6 : 0);
  const k = clamp(C.t / 0.15, 0, 1) * clamp((C.dur - C.t) / 0.2, 0, 1);
  const x = Math.round(VIEW_W / 2 - w / 2), y = VIEW_H - 32 - h - (GSET.mom === false ? 0 : 8);
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(6,5,16,0.9)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = C.color || '#9fd8ff'; ctx.fillRect(x, y, 2, h);
  C.lines.forEach((l, i) => drawText(ctx, l, x + 7, y + 4 + i * 8, 1, i === 0 ? '#ffffff' : '#c8c2ee', 'left'));
  if (C.marks) C.marks.slice(-24).forEach((m, i) => { ctx.fillStyle = m === 'f' ? '#ffe000' : m === 'g' ? '#62ff8a' : '#ff5a6a'; ctx.fillRect(x + 7 + i * 4, y + h - 5, 3, 3); });
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------
// storyline banners: one per quarter
// ---------------------------------------------------------------------
function x62Banner(text, sub) {
  if (!M) return false;
  const q = M.qtr, B = M.x62bq || (M.x62bq = {});
  if (B[q]) return false;
  B[q] = true;
  if (x62Show('story')) x62Card('story', sub ? [text, sub] : [text], 2800, { color: '#ffd000' });
  return true;
}
function x62Storylines() {
  if (!M || M.twoPt || (M.x62bq && M.x62bq[M.qtr])) return;
  const H = M.score.home, Aw = M.score.away, ab = s => M.T[s].team.abbr;
  for (const s of ['home', 'away']) for (const pos in M.T[s].Lfull) for (const p of M.T[s].Lfull[pos]) {
    const st = M.stats[p.id]; if (!st || !p || p._filler) continue;
    if (st.rush >= 85 && st.rush < 100) return x62Banner('100-YARD WATCH', `${ab(s)} ${pname(p)} NEEDS ${100 - st.rush} RUSH YDS`);
    if (st.ryds >= 85 && st.ryds < 100) return x62Banner('100-YARD WATCH', `${ab(s)} ${pname(p)} NEEDS ${100 - st.ryds} REC YDS`);
    if (st.pyds >= 270 && st.pyds < 300) return x62Banner('300-YARD WATCH', `${ab(s)} ${pname(p)} NEEDS ${300 - st.pyds} PASS YDS`);
  }
  if (M.qtr >= 4 && M.clock < M.qlen * 0.6 && (H === 0) !== (Aw === 0) && Math.max(H, Aw) >= 7) { const s = H === 0 ? 'away' : 'home'; return x62Banner('SHUTOUT WATCH', `${ab(s)} HAVE NOT ALLOWED A POINT`); }
  if (M.qtr >= 3 && Math.abs(H - Aw) >= 14) { const s = H < Aw ? 'home' : 'away'; return x62Banner('COMEBACK WATCH', `${ab(s)} DOWN ${Math.abs(H - Aw)}`); }
}

// ---------------------------------------------------------------------
// drives: plays, yards, time, a strip of green / red / flag marks
// ---------------------------------------------------------------------
function x62NewDrive() { M.x62drive = { side: M.poss, plays: 0, yards: 0, t0: x62Elapsed(), marks: [], rz: false }; }
function x62EndDrive(why) {
  const D = M.x62drive; if (!D || D.side == null) return;
  M.x62drive = null;
  if (D.plays < 1) return;
  const ab = M.T[D.side].team.abbr;
  x62Card('drive', [`DRIVE: ${D.plays} PLAYS · ${D.yards} YDS · ${x62Clock(x62Elapsed() - D.t0)}`, `${ab} · ${why}`], 2600, { marks: D.marks.slice(), color: why === 'TOUCHDOWN' || why === 'FIELD GOAL' ? '#62ff8a' : '#ff9a3c' });
}
function x62Stats(side) { const S = M.x62ts || (M.x62ts = {}); return S[side] || (S[side] = { d3: 0, c3: 0, rz: 0, rzs: 0 }); }
const _x62Finish = finishPlay;
finishPlay = function () {
  const P = M.play, r = P && P.result;
  const pre = { poss: M.poss, los: M.los, down: M.down, sc: M.score.home + M.score.away, two: M.twoPt, clock: M.clock, qtr: M.qtr };
  const pending = P && !P.penDone && !P.kick && !M.twoPt;
  const ret = _x62Finish.apply(this, arguments);
  try {
    if (!P || !r || pre.two || P.kick || M.pen) return ret; // a flag waits for the decision; kicks are handled at the kick
    if (pending && M.phase === 'decide') return ret;
    if (!M.x62drive || M.x62drive.side !== pre.poss) { x62NewDrive(); M.x62drive.side = pre.poss; }
    const D = M.x62drive;
    const g = r.kind === 'td' && !P.turnover ? Math.round(100 - pre.los) : P.turnover || r.kind === 'inc' || r.spot == null ? 0 : Math.round(r.spot - pre.los);
    D.plays++; D.yards += g; D.marks.push(g > 0 ? 'g' : 'r');
    if (pre.los >= 80 && !D.rz) { D.rz = true; x62Stats(pre.poss).rz++; }
    if (pre.down === 3) { const T = x62Stats(pre.poss); T.d3++; if ((M.poss === pre.poss && M.down === 1) || r.kind === 'td') T.c3++; }
    const L = M.x62long;
    if (g > 0 && (!L || g > L.y) && M.pbp && M.pbp.length && M.qtr <= 2) M.x62long = { y: g, txt: M.pbp[M.pbp.length - 1].txt };
    if (M.score.home + M.score.away !== pre.sc) {
      if (r.kind === 'td' && !P.turnover) { if (D.rz || pre.los >= 80) x62Stats(pre.poss).rzs++; x62EndDrive('TOUCHDOWN'); }
      else x62EndDrive(r.kind === 'safety' ? 'SAFETY' : 'TURNOVER');
    } else if (M.poss !== pre.poss) x62EndDrive(P.turnover === 'int' ? 'INTERCEPTION' : P.turnover ? 'FUMBLE' : 'DOWNS');
    x62TwoMin(pre);
  } catch (e) { console.warn('x62 fin', e); }
  return ret;
};
// a flag: the mark goes on the drive strip and the FLAG slab slides out
const _x62Resolve = resolvePenalty;
resolvePenalty = function (accept) {
  const pen = M.pen;
  try { if (pen && accept) { if (!M.x62drive || M.x62drive.side !== M.poss) x62NewDrive(); M.x62drive.marks.push('f'); } } catch (e) { }
  return _x62Resolve.apply(this, arguments);
};
const _x62Flag = flagThrown;
flagThrown = function (pen) { M.x62flag = { t: 0, txt: pen && pen.txt }; return _x62Flag.apply(this, arguments); };
const _x62Pre = preSnapFlag;
preSnapFlag = function (txt) { M.x62flag = { t: 0, txt }; return _x62Pre.apply(this, arguments); };
const _x62Kick = startKick;
startKick = function (kind) {
  try {
    if (kind === 'fg' || kind === 'punt') {
      const D = M.x62drive;
      if (D && D.side === M.poss) {
        if (kind === 'fg' && (D.rz || M.los >= 80)) M.x62fgrz = D.side;
        x62EndDrive(kind === 'fg' ? 'FIELD GOAL TRY' : 'PUNT');
      }
    }
  } catch (e) { console.warn(e); }
  return _x62Kick.apply(this, arguments);
};
const _x62KO = kickoffTo;
kickoffTo = function (side) { try { M.x62drive = null; } catch (e) { } return _x62KO.apply(this, arguments); };

// ---------------------------------------------------------------------
// down tags, the score bug, the flag slab, the win-probability strip
// ---------------------------------------------------------------------
function x62DownTag() {
  if (!M || M.twoPt || (M.play && M.play.kick)) return null;
  if (M.los + M.togo >= 100) return M.down === 4 ? '4TH & GOAL' : 'GOAL TO GO';
  if (M.togo < 0.75) return '& INCHES';
  if (M.togo >= 10 && M.down >= 3) return X62_ORD[M.down] + ' & LONG';
  return null;
}
let _x62InBug = false;
const _x62DT = drawText;
drawText = function (ctx, txt, x, y, s, col) {
  if (_x62InBug && col === '#ffd000' && typeof txt === 'string' && /^(1ST|2ND|3RD|4TH|2-PT|PUNT|KICKOFF|KICK)/.test(txt)) { arguments[5] = '#ffffff'; }
  return _x62DT.apply(this, arguments);
};
function x62WP() {
  // home win probability from margin, time left and field position
  const secs = Math.max(1, M.qtr >= 5 ? M.clock : (4 - M.qtr) * M.qlen + M.clock), full = 4 * M.qlen;
  const m = M.score.home - M.score.away, fp = ((M.poss === 'home' ? 1 : -1) * (M.los - 50)) / 50;
  const z = (m + fp * 2.2 + (M.poss === 'home' ? 0.5 : -0.5)) / (Math.sqrt(secs / full) * 9 + 0.6);
  return 1 / (1 + Math.exp(-z * 1.6));
}
const _x62Bug = drawScoreBug;
drawScoreBug = function (ctx) {
  _x62InBug = true;
  try { _x62Bug.apply(this, arguments); } finally { _x62InBug = false; }
  try {
    if (!M || M.phase === 'final' || M.replay || M.phase === 'halftime') return;
    const x = 4, y = VIEW_H - 21, o = M.opts || {};
    // skins: night games get a cool edge, big games a gold one; playoff header
    if (M.light === 'night') { ctx.fillStyle = '#7d8cff'; ctx.fillRect(x, y, 178, 1); }
    if ((o.stakeLvl || 0) >= 1.6 || o.title) { ctx.fillStyle = '#ffd000'; ctx.fillRect(x, y - 1, 178, 2); }
    if (o.playoff) { const t = String(o.roundName || o.round || 'PLAYOFFS').toUpperCase().slice(0, 24); const w = textWidth(t, 1) + 8; ctx.fillStyle = 'rgba(6,5,16,0.88)'; ctx.fillRect(x + 178 - w, y - 9, w, 8); drawText(ctx, t, x + 178 - 4, y - 8, 1, '#ffd000', 'right'); }
    // red zone: the bug edge flashes red
    if (!M.twoPt && !(M.play && M.play.kick) && M.los >= 80 && ['playcall', 'presnap', 'huddle'].includes(M.phase) && Math.floor(M.time * 3) % 2) { ctx.fillStyle = '#ff4050'; ctx.fillRect(x, y + 16, 178, 1); ctx.fillRect(x, y, 1, 17); }
    // the down tag rides above the bug
    const tag = x62DownTag();
    if (tag && ['playcall', 'presnap', 'huddle'].includes(M.phase)) { const w = textWidth(tag, 1) + 6; ctx.fillStyle = 'rgba(6,5,16,0.88)'; ctx.fillRect(x + 118, y - 9, w, 8); drawText(ctx, tag, x + 121, y - 8, 1, '#ff9a3c', 'left'); }
    // FLAG slab
    const F = M.x62flag;
    if (F) {
      { const k = clamp(F.t / 0.25, 0, 1), w = 30; ctx.fillStyle = '#ffe000'; ctx.fillRect(x + 178 - w + Math.round(w * k), y - 10, w, 9); drawText(ctx, 'FLAG', x + 178 + Math.round(w * k) - w / 2, y - 8, 1, '#111111', 'center'); }
    }
    if (GSET.x62wp) {
      const p = x62WP(), yy = VIEW_H - 29, bw = 178;
      ctx.fillStyle = 'rgba(6,5,16,0.95)'; ctx.fillRect(x, yy, bw, 7);
      drawText(ctx, 'WIN %', x + 3, yy + 1, 1, '#8f88c0', 'left');
      const bx = x + 30, w = bw - 34, hw = Math.round(w * p);
      const cA = M.T.away.team, cH = M.T.home.team, col = t => lum(t.c1) < 0.12 ? (t.c2 || '#888') : t.c1;
      ctx.fillStyle = col(cA); ctx.fillRect(bx, yy + 2, w - hw, 3);
      ctx.fillStyle = col(cH); ctx.fillRect(bx + w - hw, yy + 2, hw, 3);
      drawText(ctx, Math.round(p * 100) + '', x + bw - 2, yy + 1, 1, '#ffffff', 'right');
    }
  } catch (e) { console.warn('x62 bug', e); }
};
const _x62RM = renderMatch;
renderMatch = function (ctx) {
  const r = _x62RM.apply(this, arguments);
  try {
    if (!M) return r;
    x62DrawCards(ctx);
    x62DrawToss(ctx);
    x62Tele(ctx);
  } catch (e) { console.warn('x62 draw', e); }
  return r;
};
// cards count down with game time; the flag slab too
const _x62Up = update;
update = function (dt) {
  const r = _x62Up.apply(this, arguments);
  try {
    const Q = M && M.x62cards;
    if (Q && Q.length && !M.replay) { Q[0].t += dt; if (Q[0].t >= Q[0].dur) Q.shift(); }
    if (M && M.x62flag) { M.x62flag.t += dt; if (M.x62flag.t > 3.2) M.x62flag = null; }
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// two-minute warning (once per half) and quarter cards
// ---------------------------------------------------------------------
function x62TwoMin(pre) {
  if (!M || M.opts.x30 || M.phase === 'final') return false; // college has no two-minute warning
  const q = M.qtr; if (q !== 2 && q !== 4) return false;
  const W = M.x62tmw || (M.x62tmw = {});
  if (W[q] || M.clock > 120 || M.clock <= 0) return false;
  W[q] = true;
  if (pre && pre.qtr === q && pre.clock > 120 && M.lastRunoff > 0) { M.clock = Math.min(pre.clock, Math.max(M.clock, 120)); M.lastRunoff = 0; }
  const ab = s => M.T[s].team.abbr, d = M.score.home - M.score.away;
  const need = d === 0 ? 'TIED' : `${ab(d < 0 ? 'home' : 'away')} NEED: ${Math.abs(d) > 8 ? 'TWO SCORES' : Math.abs(d) > 3 ? 'TD' : 'FG'}`;
  x62Card('tmw', ['TWO-MINUTE WARNING', `${ab('away')} TO ${M.T.away.to} · ${ab('home')} TO ${M.T.home.to} · ${need}`], 2600, { color: '#ffd000' });
  return true;
}
const _x62CQ = checkQuarter;
checkQuarter = function () {
  const q = M.qtr;
  const r = _x62CQ.apply(this, arguments);
  try {
    if ((q === 1 || q === 3) && M.qtr === q + 1) {
      const ab = s => M.T[s].team.abbr, line = s => (M.qs && M.qs[s] ? M.qs[s].slice(0, q).join(' ') : '') + ' = ' + M.score[s];
      x62Card('qtr', ['END OF ' + X62_ORD[q], `${ab('away')} ${line('away')}  ${ab('home')} ${line('home')}`], 2400, { color: '#ffffff' });
    }
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// huddle: storylines and team stat inserts
// ---------------------------------------------------------------------
const _x62TPC = toPlaycall;
toPlaycall = function () {
  const r = _x62TPC.apply(this, arguments);
  try {
    if (M && M.phase === 'playcall' && !M.twoPt && (!M.x62drive || M.x62drive.side !== M.poss)) x62NewDrive();
    if (M && M.phase === 'playcall' && (M.T.home.isUser || M.T.away.isUser) && !M.twoPt) {
      M.x62n = (M.x62n || 0) + 1;
      if (M.x62n % 4 === 0) x62Storylines();
      if (M.x62n % 7 === 0 && M.qtr >= 2 && x62Show('stat')) {
        const s = M.poss, T = x62Stats(s), ts = M.ts[s];
        x62Card('stat', [`${M.T[s].team.abbr} TODAY`, `3RD DOWN ${T.c3}/${T.d3} · RED ZONE ${T.rzs}/${T.rz} · TOP ${x62Clock(ts.top || 0)} · TO ${ts.to || 0}`], 2600);
      }
    }
  } catch (e) { console.warn('x62 tpc', e); }
  return r;
};
// a field goal from the red zone counts as a red-zone score
const _x62AS = afterScore;
afterScore = function () {
  try { if (M.x62fgrz != null) { const s = M.x62fgrz; M.x62fgrz = null; if (M.play && M.play.kick === 'fg' && M.play.result && M.play.result.kind === 'good') x62Stats(s).rzs++; } } catch (e) { }
  return _x62AS.apply(this, arguments);
};

// ---------------------------------------------------------------------
// coin toss and the cold open
// ---------------------------------------------------------------------
const _x62Start = startMatch;
startMatch = function (opts) {
  const r = _x62Start.apply(this, arguments);
  try {
    const o = M.opts || {};
    const fresh = M.qtr === 1 && M.clock === M.qlen && M.banner && M.banner.text === 'KICKOFF' && M.bannerQ.length && !M.bannerQ[0].text && !o.scenario && !o.practice && !o.drill && !o.kickChal && !o.lockPid;
    if (fresh && x62Show('toss')) {
      // swap the opening kickoff (banner + its kickoff step) for the cold open and the toss; keep any other banners
      const rest = M.bannerQ.slice(1);
      M.banner = null; M.bannerQ = [];
      if (x62Show('coldopen')) x62ColdOpen();
      M.bannerQ.push(...rest);
      x62Toss();
    }
  } catch (e) { console.warn('x62 start', e); }
  return r;
};
function x62OVR(s) { const L = M.T[s].Lfull, a = []; for (const pos in L) for (const p of (L[pos] || []).slice(0, 2)) if (p && !p._filler) a.push(p.ovr || 60); return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 60; }
function x62ColdOpen() {
  const ab = s => M.T[s].team.abbr, H = M.T.home.team;
  const wx = typeof wxLabel === 'function' && M.wx && (M.wx.k !== 'clear' || M.wx.wind >= 8) ? wxLabel() : 'CLEAR';
  M.bannerQ.push({ text: `${ab('away')} AT ${ab('home')}`, sub: `${String(H.city || '').toUpperCase()} · ${wx}`.slice(0, 40), dur: 2, color: '#9fd8ff', t: 0, x62co: true });
  M.bannerQ.push({ text: 'TALE OF THE TAPE', sub: `${ab('away')} ${x62OVR('away')} OVR · ${ab('home')} ${x62OVR('home')} OVR`, dur: 2, color: '#ffffff', t: 0, x62co: true });
}
function x62Toss() {
  const caller = 'away', call = rnd() < 0.5 ? 'HEADS' : 'TAILS', land = rnd() < 0.5 ? 'HEADS' : 'TAILS';
  const win = call === land ? caller : 'home';
  M.x62toss = { call, land, win, t0: null, pick: null };
  const short = GSET.x62skip === 'short';
  const ab = s => M.T[s].team.abbr;
  M.bannerQ.push({ text: 'COIN TOSS', sub: `${ab(caller)} CALLS ${call}`, dur: short ? 0.6 : 1.6, color: '#ffd000', t: 0, x62coin: true });
  const userWon = M.T[win].isUser;
  if (userWon && !short) M.bannerQ.push({ text: `${ab(win)} WINS THE TOSS`, sub: 'R RECEIVE · D DEFER', dur: 3, color: '#ffd000', t: 0, x62pick: true, fn: () => x62TossGo() });
  else M.bannerQ.push({ text: null, fn: () => x62TossGo(), t: 0, dur: 0 });
  if (!M.banner) nextBanner();
}
function x62TossGo() {
  const T = M.x62toss; if (!T || T.done) return;
  T.done = true;
  const win = T.win;
  // modern coaches defer most of the time
  const pick = T.pick || (M.T[win].isUser ? 'defer' : (rnd() < 0.7 ? 'defer' : 'receive'));
  const recv = pick === 'receive' ? win : other(win);
  M.recvFirst = recv;
  const wx = M.wx && (M.wx.k !== 'clear' || M.wx.wind >= 14) && typeof wxLabel === 'function' ? ' · ' + wxLabel() : '';
  kickoffTo(recv, `${M.T[win].team.abbr} ${pick === 'receive' ? 'WINS TOSS & RECEIVES' : 'WINS TOSS & DEFERS'}${wx}`);
}
function x62DrawToss(ctx) {
  const B = M.banner; if (!B || !B.x62coin) return;
  const t = B.t, cx = Math.round(VIEW_W / 2), cy = 70;
  const up = Math.sin(clamp(t / B.dur, 0, 1) * Math.PI) * 18, w = Math.max(1, Math.round(Math.abs(Math.cos(t * 14)) * 7));
  ctx.fillStyle = '#b8860b'; ctx.fillRect(cx - w, cy - up - 7, w * 2, 14);
  ctx.fillStyle = '#ffd000'; ctx.fillRect(cx - w + 1, cy - up - 6, Math.max(1, w * 2 - 2), 12);
  if (t > B.dur * 0.8 && M.x62toss) drawText(ctx, M.x62toss.land, cx, cy + 12, 1, '#ffffff', 'center');
}
document.addEventListener('keydown', e => {
  try {
    if (!M || !M.banner) return;
    const B = M.banner, k = (e.key || '').toLowerCase();
    if (B.x62pick && (k === 'r' || k === 'd')) { M.x62toss.pick = k === 'r' ? 'receive' : 'defer'; B.t = B.dur; e.preventDefault(); return; }
    if (B.x62co) { M.bannerQ = M.bannerQ.filter(b => !b.x62co); B.t = B.dur; }
  } catch (er) { }
}, true);
// any key dismisses the current card
document.addEventListener('keydown', () => { try { const Q = M && M.x62cards; if (Q && Q.length && Q[0].t > 0.3) Q.shift(); } catch (e) { } });

// ---------------------------------------------------------------------
// replay telestrator: the ball's path and a circle on the key player
// ---------------------------------------------------------------------
function x62Tele(ctx) {
  const R = M.replay; if (!R || !R.frames || !R.frames.length) return;
  const n = Math.min(R.frames.length - 1, Math.floor(R.i));
  ctx.fillStyle = '#ffe000';
  for (let i = 0; i <= n; i += 3) { const b = R.frames[i].ball; if (!b) continue; const X = sx(b.x, M.camX), Y = sy(b.y) - (b.z ? Math.round(b.z * 2) : 0); if (X > -2 && X < VIEW_W + 2) ctx.fillRect(Math.round(X), Math.round(Y), 1, 1); }
  const P = M.rec && M.rec.play, key = P && (P.carrier || P.passer);
  if (key && key.p) {
    const e = (R.frames[n].ents || []).find(z => z.p && z.p.id === key.p.id);
    if (e) { const X = Math.round(sx(e.x, M.camX)), Y = Math.round(sy(e.y)); ctx.strokeStyle = '#ffe000'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(X, Y - 4, 8, 0, Math.PI * 2); ctx.stroke(); }
  }
}

// ---------------------------------------------------------------------
// halftime review and postgame THREE STARS
// ---------------------------------------------------------------------
const _x62Half = GameUI.showHalftime;
GameUI.showHalftime = function () {
  const r = _x62Half.apply(this, arguments);
  try {
    if (!x62Show('freeze') || !M.pbp) return r;
    const firstHalf = M.pbp.filter(p => p.q <= 2);
    const score = firstHalf.find(p => p.kind === 'score'), to = firstHalf.find(p => /intercept|fumble|pick/i.test(p.txt)), L = M.x62long;
    const rows = [score && ['THE SCORE', score], to && ['THE TURNOVER', to], L && ['THE LONGEST GAIN', { txt: L.txt, q: '', clk: '' }]].filter(Boolean);
    const btn = document.querySelector('[data-act="half2"]'), host = btn && btn.closest('.pc-btns');
    if (rows.length && host) host.insertAdjacentHTML('beforebegin', `<div class="x62half"><b>FIRST HALF IN REVIEW</b>${rows.map(([h, p]) => `<div><small>${h}${p.q ? ' · Q' + p.q + ' ' + esc(p.clk || '') : ''}</small><br>${esc(p.txt)}</div>`).join('')}</div>`);
  } catch (e) { console.warn('x62 half', e); }
  return r;
};
function x62Stars() {
  const all = Object.values(M.stats).filter(s => s.p && !s.p._filler && M.pside[s.p.id]);
  const used = new Set(), take = f => { const s = all.filter(x => !used.has(x.p.id)).sort((a, b) => f(b) - f(a))[0]; if (s && f(s) > 0) { used.add(s.p.id); return s; } return null; };
  const o = take(s => offScore(s)), d = take(s => defScore(s)), w = take(s => (s.fgm || 0) * 2.5 + (s.kr || 0) / 25 + offScore(s) * 0.6 + defScore(s) * 0.8);
  return [o, d, w].filter(Boolean);
}
function x62KeyStat() {
  const a = M.ts.away, h = M.ts.home, rows = [['RUSH YDS', 'ryds'], ['PASS YDS', 'pyds'], ['FIRST DOWNS', 'fd'], ['SACKS', 'sacks'], ['TURNOVERS', 'to']];
  let best = null, bd = 0;
  for (const [n, k] of rows) { const x = a[k] || 0, y = h[k] || 0, d = Math.abs(x - y) / Math.max(4, x + y); if (d > bd) { bd = d; best = `${n} ${M.T.away.team.abbr} ${x} - ${y} ${M.T.home.team.abbr}`; } }
  return best;
}
const _x62Final = GameUI.showFinal;
GameUI.showFinal = function () {
  const r = _x62Final.apply(this, arguments);
  try {
    const box = document.querySelector('#final .mbox'); if (!box) return r;
    box.querySelectorAll('.x62stars').forEach(e => e.remove());
    const stars = x62Stars(), ks = x62KeyStat(), lead = box.querySelector('.leaders');
    const lbl = ['OFFENSE', 'DEFENSE', 'WILDCARD'];
    if (lead && stars.length) lead.insertAdjacentHTML('beforebegin', `<div class="x62stars xextra"><b>THREE STARS</b>${stars.map((s, i) => `<div>${'★'.repeat(3 - i)} ${lbl[i]}: <b>${esc(M.T[M.pside[s.p.id]].team.abbr)} ${s.p.pos} ${esc(pname(s.p))}</b> <small>${esc(xGameLine(s))}</small></div>`).join('')}${ks ? `<div class="muted small">KEY STAT: ${esc(ks)}</div>` : ''}</div>`);
  } catch (e) { console.warn('x62 final', e); }
  return r;
};
(function () {
  const st = document.createElement('style');
  st.textContent = '.x62half{margin:6px 0;padding:6px 8px;border-left:2px solid #9fd8ff;background:rgba(10,10,30,.5);font-size:12px;text-align:left}.x62half div{margin-top:4px}.x62stars{margin:6px 0;padding:6px 8px;border-left:2px solid #ffd000;background:rgba(10,10,30,.5);text-align:left;font-size:12px}.x62stars div{margin-top:3px}';
  document.head.appendChild(st);
})();
