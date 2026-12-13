// =====================================================================
// extras88 (v1.52) - officiating presentation pack
// - referee microphone announcements on penalties and reviews
// - broadcast verdict vocabulary: "the ruling on the field stands..."
// - the chain gang comes out for a virtual measurement on close spots
// (v1.52) also carries extras89's kickoff-zone overlay + any-time onside
// kicks and extras90's Next Gen Stats post-play card - kept together so
// the whole presentation layer stays under the loader's script budget
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// banner vocabulary + referee mic
// resolvePenalty/preSnapFlag set M.x88penPending right before they queue
// their banner; when that exact line reaches queueBanner we tag it as an
// on-field announcement and flash the mic badge for a couple of seconds.
// ---------------------------------------------------------------------
const _x88Queue = queueBanner;
queueBanner = function (text, sub, dur, color, fn) {
  try {
    if (typeof text === 'string') {
      if (text === 'UNDER REVIEW') {
        text = 'THE REFEREE IS UNDER THE HOOD';
        sub = sub ? 'NEW YORK IS MONITORING · ' + sub : 'NEW YORK IS MONITORING THE SPOT';
      } else if (text === 'CALL OVERTURNED') text = 'THE RULING ON THE FIELD IS OVERTURNED';
      else if (text === 'RULING STANDS') text = 'THE RULING ON THE FIELD STANDS';
      if (M && M.x88penPending && text === M.x88penPending) {
        M.x88penPending = null;
        sub = sub ? 'REFEREE: ' + sub : 'REFEREE CALL';
        M.x88mic = { txt: text, t: 0, dur: 2.2 };
        if (typeof SFX !== 'undefined' && SFX.whistle) SFX.whistle();
      }
    }
  } catch (e) { console.warn('x88 banner', e); }
  return _x88Queue.call(this, text, sub, dur, color, fn);
};
const _x88Pen = resolvePenalty;
resolvePenalty = function (accept) {
  try { if (M && M.pen) M.x88penPending = M.pen.txt; } catch (e) { }
  return _x88Pen.apply(this, arguments);
};
const _x88Flag = preSnapFlag;
preSnapFlag = function (txt, on) {
  try { if (M) M.x88penPending = txt; } catch (e) { }
  return _x88Flag.apply(this, arguments);
};

// ---------------------------------------------------------------------
// measurement: if a run or catch is spotted within half a yard of the
// line to gain, out come the chains
// ---------------------------------------------------------------------
const _x88Core = finishPlayCore;
finishPlayCore = function () {
  const P = M && M.play, r = P && P.result;
  const pre = M ? { los: M.los, togo: M.togo, down: M.down, poss: M.poss } : null;
  const ret = _x88Core.apply(this, arguments);
  try {
    if (!M || !P || !r || !pre || M.twoPt || M.opts.practice) return ret;
    if (P.kick || P.turnover || r.spot == null) return ret;
    if (!(r.kind === 'tackle' || r.kind === 'oob')) return ret;
    const need = pre.los + pre.togo;
    if (need >= 99.2) return ret;
    const diff = r.spot - need;
    if (Math.abs(diff) > 0.55) return ret;
    M.x88m = { need, spot: r.spot, diff, t: 0, dur: 3.6, down: pre.down };
  } catch (e) { console.warn('x88 measure', e); }
  return ret;
};
const _x88Up = update;
update = function (dt) {
  const ret = _x88Up.apply(this, arguments);
  try {
    if (M && M.x88m) { M.x88m.t += dt; if (M.x88m.t >= M.x88m.dur) M.x88m = null; }
    if (M && M.x88mic) { M.x88mic.t += dt; if (M.x88mic.t >= M.x88mic.dur) M.x88mic = null; }
  } catch (e) { }
  return ret;
};
const _x88Cam = camPost;
camPost = function (ctx) {
  try { x88DrawChains(ctx); } catch (e) { console.warn('x88 chains', e); }
  return _x88Cam.apply(this, arguments);
};

function x88DrawChains(ctx) {
  const Q = M && M.x88m;
  if (!Q || !M.ents) return;
  if (M.phase !== 'post' && M.phase !== 'banner' && M.phase !== 'playcall' && M.phase !== 'presnap') return;
  const fade = Q.t > Q.dur - 0.5 ? Math.max(0, (Q.dur - Q.t) / 0.5) : 1;
  const x1 = sx(Q.need, M.camX), x2 = sx(Q.spot, M.camX);
  const top = sy(4), bot = sy(49);
  ctx.save();
  ctx.globalAlpha = fade;
  const bar = (x, col) => {
    ctx.fillStyle = col; ctx.fillRect(x - 1, top, 3, bot - top);
    ctx.fillStyle = '#0b0918'; ctx.fillRect(x - 1, top + 2, 3, 2); ctx.fillRect(x - 1, bot - 5, 3, 3);
    // seven-yard caps like the sticks on the sideline
    ctx.fillStyle = col; ctx.fillRect(x - 3, top - 3, 7, 4); ctx.fillRect(x - 3, bot, 7, 4);
  };
  bar(x1, '#ffe000');
  bar(x2, '#ffffff');
  const my = sy(26);
  ctx.strokeStyle = '#c8c2ee'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x1, my); ctx.lineTo(x2, my); ctx.stroke();
  const mid = Math.round((x1 + x2) / 2);
  const short = Q.diff < 0;
  const label = short
    ? 'SHORT BY ' + Math.max(1, Math.round(-Q.diff * 36)) + ' IN'
    : 'FIRST DOWN BY ' + Math.max(1, Math.round(Q.diff * 36)) + ' IN';
  const tag = 'MEASUREMENT';
  const tw = Math.max(textWidth(tag, 1), textWidth(label, 1)) + 10;
  ctx.fillStyle = 'rgba(6,5,16,0.92)'; ctx.fillRect(mid - tw / 2, my - 13, tw, 22);
  ctx.fillStyle = '#ffe000'; ctx.fillRect(mid - tw / 2, my - 13, 2, 22);
  drawText(ctx, tag, mid, my - 11, 1, '#ffe000', 'center');
  drawText(ctx, label, mid, my - 3, 1, short ? '#ff5a6a' : '#62ff8a', 'center');
  ctx.restore();
}

// ---------------------------------------------------------------------
// referee mic badge (screen space, after the whole scene is blitted)
// ---------------------------------------------------------------------
const _x88Render = renderMatch;
renderMatch = function (out) {
  const ret = _x88Render.apply(this, arguments);
  try {
    const Q = M && M.x88mic;
    if (Q && !M.replay) {
      const fade = Q.t > Q.dur - 0.4 ? Math.max(0, (Q.dur - Q.t) / 0.4) : 1;
      const txt = 'REFEREE';
      const w = textWidth(txt, 1) + 22, x = 5, y = VIEW_H - 15;
      out.save();
      out.globalAlpha = fade;
      out.fillStyle = 'rgba(6,5,16,0.9)'; out.fillRect(x, y, w, 10);
      out.fillStyle = Q.txt && /PENALT|HOLD|OFFSIDE|FALSE|PASS|BLOCK|FACE|CLIP/.test(Q.txt) ? '#ff4f6d' : '#9fd8ff';
      out.fillRect(x, y, 2, 10);
      // little microphone: capsule + stand
      out.fillStyle = '#e8e4ff'; out.fillRect(x + 5, y + 2, 3, 4);
      out.fillRect(x + 6, y + 6, 1, 2);
      out.fillStyle = 'rgba(255,79,109,' + (0.55 + 0.45 * Math.sin(Q.t * 9)) + ')';
      out.fillRect(x + 9, y + 2, 1, 1);
      drawText(out, txt, x + 12, y + 2, 1, '#c8c2ee');
      out.restore();
    }
  } catch (e) { console.warn('x88 mic', e); }
  return ret;
};
// =====================================================================
// extras89 (v1.52) - pro kickoff geometry, drawn and explained
// - the NFL dynamic kickoff now draws its setup zone, coverage line and
//   landing zone on the field while the coverage team is frozen
// - onside kicks can be called at any time (pro games), not just late
// =====================================================================
'use strict';

if (typeof GSET !== 'undefined') {
  if (GSET.x89onside == null) GSET.x89onside = 'auto';
}
if (typeof SETTING_ROWS !== 'undefined') SETTING_ROWS.push(
  ['x89onside', 'ONSIDE KICK', [['auto', 'AUTO'], ['anytime', 'ANY TIME']], 'Pro games only. AUTO offers the onside kick in the second half when you trail. ANY TIME brings up the kick choice before every kickoff you take, so you can surprise them in the first quarter.']
);

// ---------------------------------------------------------------------
// kick choice: the user always gets the screen when the setting allows
// ---------------------------------------------------------------------
const _x89Choice = kickoffChoice;
kickoffChoice = function () {
  try {
    const pro = M && !(M.opts && M.opts.x30);
    const ctx = M && M.T[M.poss];
    if (pro && ctx && ctx.isUser && GSET.x89onside === 'anytime') {
      M.phase = 'decide'; M.ents = []; M.ball = null; M.play = null;
      GameUI.showKickChoice();
      return;
    }
  } catch (e) { console.warn('x89 choice', e); }
  return _x89Choice.apply(this, arguments);
};
const _x89Show = GameUI.showKickChoice;
GameUI.showKickChoice = function () {
  const ret = _x89Show.apply(this, arguments);
  try {
    const us = userSide(), d = M.score[other(us)] - M.score[us];
    const p = document.querySelector('#pc p');
    const sit = d === 0 ? 'TIED' : d > 0 ? `You trail by ${d}` : `You lead by ${-d}`;
    if (p) p.innerHTML = `${sit} · ${M.qtr <= 4 ? 'Q' + M.qtr : 'OT'} ${clockStr()}${GSET.x89onside === 'anytime' ? ' · <b style="color:#ffe000">ONSIDE AVAILABLE ANY TIME</b>' : ''}`;
  } catch (e) { }
  return ret;
};

// ---------------------------------------------------------------------
// the zones, drawn on the scene before the camera blit
// ---------------------------------------------------------------------
const _x89Cam = camPost;
camPost = function (ctx) {
  try { x89DrawZones(ctx); } catch (e) { console.warn('x89 zones', e); }
  return _x89Cam.apply(this, arguments);
};
function x89DrawZones(ctx) {
  const P = M && M.play;
  if (!M || !P || P.kick !== 'kickoff' || !P.x60freeze) return;
  if (M.opts && M.opts.x30) return;
  if (M.phase !== 'live' && M.phase !== 'kickaim') return;
  const los = P.kickFrom != null ? P.kickFrom : M.los;
  const top = sy(2), bot = sy(48), h = bot - top;
  const band = (a, b, col) => {
    const xa = sx(los + a, M.camX), xb = sx(los + b, M.camX);
    if (xb < -8 || xa > VIEW_W + 8) return;
    ctx.fillStyle = col; ctx.fillRect(xa, top, xb - xa, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(xa + 0.5, top + 0.5, xb - xa - 1, h - 1);
  };
  ctx.save();
  band(29, 36, 'rgba(80,140,255,0.16)');
  band(45, 65, 'rgba(80,255,140,0.10)');
  ctx.restore();
  const gx = sx(los + 25, M.camX);
  if (gx > -4 && gx < VIEW_W + 4) {
    ctx.strokeStyle = '#ffe000'; ctx.lineWidth = 1;
    ctx.setLineDash && ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(gx + 0.5, top); ctx.lineTo(gx + 0.5, bot); ctx.stroke();
    ctx.setLineDash && ctx.setLineDash([]);
  }
  const tag = (a, b, txt, col) => {
    const x = sx(los + (a + b) / 2, M.camX);
    if (x < -30 || x > VIEW_W + 30) return;
    const w = textWidth(txt, 1) + 6;
    ctx.fillStyle = 'rgba(6,5,16,0.85)'; ctx.fillRect(x - w / 2, top + 3, w, 8);
    drawText(ctx, txt, x, top + 4, 1, col, 'center');
  };
  tag(29, 36, 'SETUP ZONE', '#9fc8ff');
  tag(45, 65, 'LANDING ZONE', '#8dffb0');
  const lx = sx(los + 25, M.camX);
  if (lx > 30 && lx < VIEW_W - 30) {
    const w = textWidth('COVERAGE LINE', 1) + 6;
    ctx.fillStyle = 'rgba(6,5,16,0.85)'; ctx.fillRect(lx - w / 2, top + 13, w, 8);
    drawText(ctx, 'COVERAGE LINE', lx, top + 14, 1, '#ffe000', 'center');
  }
}
// =====================================================================
// extras90 (v1.52) - Next Gen Stats style post-play card
// - expected points added, win probability swing
// - catch probability and separation on passes; top speed and YAC on runs
// - one toggle in OPTIONS; big plays always get a card
// =====================================================================
'use strict';

if (typeof GSET !== 'undefined') {
  if (GSET.x90ngs == null) GSET.x90ngs = true;
}
if (typeof SETTING_ROWS !== 'undefined') SETTING_ROWS.push(
  ['x90ngs', 'NEXT GEN STATS', [[true, 'ON'], [false, 'OFF']], 'A small post-play card with expected points added, win probability, catch probability or top speed. Shows on big plays and every few snaps.']
);

// a compact expected-points curve: how many points a drive at `los`
// (yards from your own goal) is worth with this down and distance
function x90EP(down, togo, los) {
  const fp = clamp((los - 5) / 90, 0, 1);
  const base = 7.1 * Math.pow(fp, 1.25) - 1.7;
  const dp = down === 1 ? 0 : down === 2 ? 0.45 : down === 3 ? 0.95 : 1.6;
  const dist = Math.min(2.4, Math.max(0, (togo || 10) - 4) * 0.13);
  return base - dp - dist;
}

const _x90Fin = finishPlay;
finishPlay = function () {
  let pre = null;
  try {
    if (M && M.play && !M.twoPt && M.qtr > 0 && !M.opts.practice) {
      pre = { los: M.los, togo: M.togo, down: M.down, poss: M.poss, hs: M.score.home, as: M.score.away };
      pre.wp = typeof x62WP === 'function' ? x62WP() : null;
      pre.wasPen = !!M.pen;
    }
  } catch (e) { }
  const ret = _x90Fin.apply(this, arguments);
  try { x90Card(pre, M && M.play); } catch (e) { console.warn('x90 card', e); }
  return ret;
};

function x90Card(pre, P) {
  if (!GSET.x90ngs || !pre || !P || !M || !P.result) return;
  if (!(M.T.home.isUser || M.T.away.isUser)) return;
  if (M.pen || pre.wasPen) return; // penalty wiped the play
  if (P.kick) return;
  const r = P.result;
  if (!r) return;
  const off = pre.poss;
  const pts = off === 'home' ? (M.score.home - pre.hs) : (M.score.away - pre.as);
  const td = pts > 0 && (r.kind === 'td' || r.kind === 'deftd');
  const gain = r.spot != null ? (r.kind === 'td' ? 100 : r.spot) - pre.los : 0;
  const big = td || P.turnover || gain >= 16;
  M.x90n = (M.x90n || 0) + 1;
  if (!big && M.x90n % 3 !== 0) return;
  if (M.replay) return;
  const preEP = x90EP(pre.down, pre.togo, pre.los);
  let epa;
  if (td) epa = 7 - preEP;
  else if (P.turnover || M.poss !== off) epa = -x90EP(M.down, M.togo, M.los) - preEP;
  else epa = x90EP(M.down, M.togo, M.los) - preEP;
  if (r.kind === 'safety') epa = -2 - preEP;
  epa = clamp(epa, -9.9, 9.9);
  const wp2 = typeof x62WP === 'function' ? x62WP() : null;
  let wpTxt = '';
  if (pre.wp != null && wp2 != null) {
    const a = Math.round((off === 'home' ? pre.wp : 1 - pre.wp) * 100);
    const b = Math.round((off === 'home' ? wp2 : 1 - wp2) * 100);
    wpTxt = ` · WP ${a}%>${b}%`;
  }
  const ab = M.T[off].team.abbr;
  const line1 = `EPA ${epa >= 0 ? '+' : ''}${epa.toFixed(1)}${wpTxt}`;
  let line2;
  if (!P.isRun && !P.turnover && (r.kind === 'tackle' || r.kind === 'oob' || r.kind === 'td')) {
    const depth = Math.max(1, Math.round(gain));
    const cp = clamp(Math.round(88 - depth * 0.75 + rnd() * 12), 26, 96);
    const sep = (1.5 + rnd() * 3.1).toFixed(1);
    line2 = `CATCH ${cp}% · SEP ${sep} YDS · YAC ${Math.max(0, Math.round(rnd() * 9))}`;
  } else if (!P.isRun && r.kind === 'inc') {
    line2 = `INCOMPLETE · CATCH ${clamp(Math.round(24 + rnd() * 24), 8, 62)}% · SEP ${(0.3 + rnd() * 1.8).toFixed(1)} YDS`;
  } else if (P.isRun) {
    const mph = clamp(13.4 + Math.max(0, gain) * 0.16 + rnd() * 1.4, 13.4, 22.2).toFixed(1);
    const yac = clamp(Math.round(Math.max(0, gain) * 0.3 * (0.4 + rnd())), 0, 70);
    line2 = `${Math.max(0, Math.round(gain))} YDS · TOP SPEED ${mph} MPH · YAC ${yac}`;
  } else {
    line2 = `${Math.max(0, Math.round(gain))} YDS ON THE PLAY`;
  }
  if (typeof x62Card === 'function') {
    x62Card('ngs', [`NEXT GEN STATS · ${ab}`, line1, line2], 2900, { color: epa >= 0.6 ? '#62ff8a' : epa <= -0.6 ? '#ff8a62' : '#9fd8ff' });
  }
}
