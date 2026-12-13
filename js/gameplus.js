// ===================== Gameplay+ : settings, pre-snap tools, ball physics, moves, two-minute drill, broadcast =====================
'use strict';

// ---------------- game settings (difficulty and realism) ----------------
const GSET_KEY = 'pixelGridiron.settings';
const GSET_DEF = { crowd: 'retro', diff: 'pro', speed: 1, lead: 'normal', fum: 1, pen: 1, cam: 'broadcast', angle: 'top', shake: true, slowmo: true };
const GSET = (() => { try { return Object.assign({}, GSET_DEF, JSON.parse(localStorage.getItem(GSET_KEY) || '{}')); } catch (e) { return Object.assign({}, GSET_DEF); } })();
function saveGset() { try { localStorage.setItem(GSET_KEY, JSON.stringify(GSET)); } catch (e) { } }
const GDIFFS = {
  rookie: { n: 'ROOKIE', userTck: 0.08, cpuTck: -0.06, reach: 0.25, cpuErr: 1.3, userErr: 0.85, hold: 0.5, react: 1.25 },
  pro: { n: 'PRO', userTck: 0, cpuTck: 0, reach: 0, cpuErr: 1, userErr: 1, hold: 0, react: 1 },
  allpro: { n: 'ALL-PRO', userTck: -0.05, cpuTck: 0.05, reach: -0.1, cpuErr: 0.85, userErr: 1.1, hold: -0.3, react: 0.85 },
  hof: { n: 'HALL OF FAME', userTck: -0.09, cpuTck: 0.09, reach: -0.18, cpuErr: 0.7, userErr: 1.2, hold: -0.55, react: 0.72 },
};
const dk = () => GDIFFS[GSET.diff] || GDIFFS.pro;
const LEADS = { high: 0.72, normal: 1, off: 1.3 };
const SETTING_ROWS = [
  ['diff', 'DIFFICULTY', [['rookie', 'ROOKIE'], ['pro', 'PRO'], ['allpro', 'ALL-PRO'], ['hof', 'HALL OF FAME']], 'Rookie: easier tackles and catches for you, sloppier CPU passing. All-Pro: the reverse. Hall of Fame: All-Pro and then some, with tougher, smarter CPU players.'],
  ['speed', 'GAME SPEED', [[0.8, 'SLOW'], [1, 'NORMAL'], [1.2, 'FAST']], 'How fast the action runs on the field.'],
  ['lead', 'PASS LEAD ASSIST', [['high', 'HIGH'], ['normal', 'NORMAL'], ['off', 'OFF']], 'How well your throws lead the receiver.'],
  ['fum', 'FUMBLES', [[0.5, 'FEWER'], [1, 'NORMAL'], [1.6, 'MORE']], ''],
  ['pen', 'PENALTIES', [[0, 'OFF'], [0.5, 'FEWER'], [1, 'NORMAL'], [1.6, 'MORE']], ''],
  ['cam', 'CAMERA ZOOM', [['classic', 'WIDE'], ['broadcast', 'NORMAL'], ['close', 'CLOSE'], ['tight', 'TIGHT']], 'Wide never zooms. Normal, Close and Tight zoom in at the line, follow runners and pull back for passes, each a step closer.'],
  ['angle', 'CAMERA ANGLE', [['top', 'OVERHEAD'], ['high', 'HIGH SIDELINE'], ['low', 'LOW SIDELINE']], 'Sideline angles tilt the field so the near side looks closer. Press C in a game to switch angles.'],
  ['crowd', 'CROWD SOUND', [['retro', 'RETRO'], ['stadium', 'STADIUM']], 'Retro: crunchy 8-bit crowd cheers. Stadium: the recorded crowd from before.'],
  ['shake', 'SCREEN SHAKE', [[true, 'ON'], [false, 'OFF']], ''],
  ['slowmo', 'SLOW-MO ON BIG PLAYS', [[true, 'ON'], [false, 'OFF']], ''],
];

// ---------------- stadium band ----------------
// an original brass-band riff and drum cadence, played on home first downs, home scores and timeouts
SFX.band = function () {
  if (!this.on || !this.ctx) return;
  const riff = [[440, 0.11], [523, 0.11], [587, 0.22], [587, 0.11], [698, 0.11], [659, 0.11], [587, 0.32]];
  let t = 0;
  for (const [f, d] of riff) {
    setTimeout(() => { this.tone(f, d * 0.95, 'sawtooth', 0.022); this.tone(f / 2, d * 0.9, 'square', 0.012); }, t * 1000);
    t += d;
  }
  for (let i = 0; i < 6; i++) setTimeout(() => this.noise(0.06, i % 2 ? 0.05 : 0.09, i % 2 ? 1500 : 0), i * 160);
};
// layered hit: low thud + pad crack, scaled by impact
SFX.bigHit = function (power) {
  if (!this.on || !this.ctx) return;
  const p = clamp(power, 0.3, 1.5);
  this.noise(0.16, 0.32 * p, 0); this.noise(0.05, 0.18 * p, 2600);
  this.tone(80, 0.18, 'square', 0.06 * p, 38);
};
// ---------------- stadium crowd: a real stadium recording, looped, swelling on big plays ----------------
// audio/crowd.mp3 is 72s cut from the user's stadium crowd track. The recording repeats every
// 57.86s, so the loop is one cycle with a short crossfade at a point where the repeat matches.
const CROWD_URL = 'audio/crowd.mp3', CROWD_LOOP = { a: 12.5, len: 57.863515, x: 1.5 };
let _crowdBytes = null, _crowdBuf = null, _crowdDec = null;
window.addEventListener('load', () => { if (GSET.crowd !== 'stadium') return; fetch(CROWD_URL).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => { _crowdBytes = b; }).catch(() => { }); });
function crowdBuffer(c) {
  if (_crowdBuf) return Promise.resolve(_crowdBuf);
  if (_crowdDec) return _crowdDec;
  _crowdDec = (async () => {
    const bytes = _crowdBytes || await (await fetch(CROWD_URL)).arrayBuffer();
    const raw = await c.decodeAudioData(bytes.slice(0));
    const sr = raw.sampleRate, A = Math.round(CROWD_LOOP.a * sr), L = Math.round(CROWD_LOOP.len * sr), X = Math.round(CROWD_LOOP.x * sr);
    const out = c.createBuffer(raw.numberOfChannels, L, sr);
    for (let ch = 0; ch < raw.numberOfChannels; ch++) {
      const s = raw.getChannelData(ch), d = out.getChannelData(ch);
      for (let k = 0; k < L; k++) d[k] = s[A + k];
      for (let k = 0; k < X; k++) { const p = k / X; d[k] = s[A + k] * p + s[A + L + k] * (1 - p); } // the two sides match, so a linear blend is seamless
    }
    return (_crowdBuf = out);
  })();
  _crowdDec.catch(() => { _crowdDec = null; });
  return _crowdDec;
}
SFX.AMB = 0.1; SFX.loud = 0;
SFX.base = function () { return this.AMB * (1 + this.loud * 0.5); };
// ---- retro crowd, built on the user's pasted cheer recipe ----
// Crunchy quantized noise through a 1100 Hz band-pass (Q 1.2), with a fast swell, a hold for half
// the time and a fade. To sound less like static and more like a roar, the noise is smoothed a
// little before it is quantized and a low-pass takes the fizz off the top. The cheer runs as one
// continuous layer that rises and falls, so back-to-back reactions blend instead of stacking.
function retroNoise(c, secs) {
  const n = Math.floor(c.sampleRate * secs), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  let p = 0;
  for (let i = 0; i < n; i++) { p = p * 0.5 + (Math.random() * 2 - 1) * 0.5; d[i] = Math.round(p * 10) / 10 * 1.7; }
  return buf;
}
function retroChain(c, freq, q, top) {
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = top || 2600;
  bp.connect(lp); return { bp, lp };
}
function retroLoop(c, secs) { const s = c.createBufferSource(); s.buffer = retroNoise(c, secs); s.loop = true; return s; }
SFX.crowdStart = function () {
  this.init();
  if (!this.ctx || this.amb) return;
  if (GSET.crowd !== 'stadium') {
    const c = this.ctx, out = c.destination;
    // one crowd: a single noise loop through one higher band. The murmur and the cheers are the
    // same sound at two volumes, so a swell is the whole crowd getting louder together.
    const src = retroLoop(c, 4.1), ch = retroChain(c, 1450, 1.1, 4200);
    const g = c.createGain(), cheer = c.createGain(), bright = c.createBiquadFilter();
    bright.type = 'highshelf'; bright.frequency.value = 2200; bright.gain.value = 3; // cheers open up a touch brighter
    const trim = c.createGain(); trim.gain.value = 0.72; // the higher band passes more energy: keep the old volume
    src.connect(ch.bp); ch.lp.connect(trim);
    trim.connect(g); g.connect(out); g.gain.value = 0;
    trim.connect(bright); bright.connect(cheer); cheer.connect(out); cheer.gain.value = 0;
    src.start(0, Math.random() * 2);
    this.amb = { src, srcs: [src], g, cheer, retro: true };
    g.gain.setTargetAtTime(this.on ? this.base() : 0, c.currentTime, 0.8);
    return;
  }
  const c = this.ctx, g = c.createGain(), shelf = c.createBiquadFilter();
  shelf.type = 'highshelf'; shelf.frequency.value = 2500; shelf.gain.value = 0;
  g.gain.value = 0; shelf.connect(g); g.connect(c.destination);
  const amb = this.amb = { src: null, g, shelf };
  crowdBuffer(c).then(buf => {
    if (this.amb !== amb) return; // the game ended while it loaded
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(shelf);
    src.start(0, Math.random() * buf.duration); amb.src = src;
    g.gain.setTargetAtTime(this.on ? this.base() : 0, c.currentTime, 0.8);
  }).catch(() => { });
};
SFX.crowdStop = function () {
  if (!this.amb) return;
  const c = this.ctx, a = this.amb; this.amb = null;
  a.g.gain.cancelScheduledValues(c.currentTime); a.g.gain.setTargetAtTime(0, c.currentTime, 0.3);
  if (a.cheer) { a.cheer.gain.cancelScheduledValues(c.currentTime); a.cheer.gain.setTargetAtTime(0, c.currentTime, 0.3); }
  for (const s of a.srcs || [a.src]) if (s) try { s.stop(c.currentTime + 1.5); } catch (e) { }
};
// big play: the crowd surges louder and brighter, holds, then settles back
SFX.swell = function (level, dur) {
  if (!this.amb || !this.on) return;
  if (this.amb.retro) { // retro: the cheer layer rises fast, holds, then fades; a new swell lifts it from where it is
    const l = Math.min(2, level), k = Math.sqrt(this.AMB / 0.1);
    const peak = Math.min(0.85, (0.2 + 0.2 * l) * k), d = Math.min(5, Math.max(0.8, dur));
    const c = this.ctx, now = c.currentTime, g = this.amb.cheer.gain, cur = g.value;
    if (c.state === 'suspended') c.resume();
    const top = Math.max(peak, cur * 0.9 + peak * 0.25); // stacking reactions build, but never runs away
    g.cancelScheduledValues(now); g.setValueAtTime(cur, now);
    g.linearRampToValueAtTime(Math.min(0.95, top), now + 0.15);
    g.setValueAtTime(Math.min(0.95, top), now + 0.15 + d * 0.5);
    g.setTargetAtTime(0, now + 0.15 + d * 0.5, 0.12 + d * 0.16);
    return;
  }
  const c = this.ctx, now = c.currentTime, g = this.amb.g.gain, sh = this.amb.shelf.gain, l = Math.min(2, level);
  g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
  g.setTargetAtTime(this.base() * (1 + 2.6 * l), now, 0.15); g.setTargetAtTime(this.base(), now + dur, 1);
  sh.cancelScheduledValues(now); sh.setValueAtTime(sh.value, now);
  sh.setTargetAtTime(6 * Math.min(1, l), now, 0.2); sh.setTargetAtTime(0, now + dur, 1);
};
SFX.boo = function () { };
SFX.setOn = function (v) {
  this.on = v;
  if (this.amb) this.amb.g.gain.setTargetAtTime(v ? this.base() : 0, this.ctx.currentTime, 0.2);
  if (this.amb && this.amb.cheer && !v) { this.amb.cheer.gain.cancelScheduledValues(this.ctx.currentTime); this.amb.cheer.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1); }
};
// 3rd downs and the red zone lift the crowd a little
SFX.setLoud = function (l) {
  this.loud = l;
  if (this.amb && this.ctx) this.amb.g.gain.setTargetAtTime(this.on ? this.base() : 0, this.ctx.currentTime, 0.6);
};function crowdLevel() {
  if (!M || M.phase === 'final' || M.phase === 'halftime' || !M.T) return 0;
  const homeD = M.poss === 'away';
  let l = homeD ? (M.down >= 3 ? 1 : 0.25) : 0;
  if (!homeD && M.los >= 80) l = Math.max(l, 0.55);
  if (M.qtr >= 4 && Math.abs(M.score.home - M.score.away) <= 8) l += 0.2;
  return clamp(l, 0, 1.2);
}

// ---------------- match lighting ----------------
function pickLight(opts) {
  if (opts.light) return opts.light;
  const r = rnd();
  if (opts.playoff) return r < 0.5 ? 'night' : r < 0.8 ? 'dusk' : 'day';
  return r < 0.52 ? 'day' : r < 0.78 ? 'dusk' : 'night';
}
function gameProgress() { if (!M) return 0; const q = Math.min(4, M.qtr); return clamp(((q - 1) * M.qlen + (M.qlen - M.clock)) / (4 * M.qlen), 0, 1); }

// ---------------- pre-snap: audibles, flip, motion, hot routes, defensive shifts ----------------
function psActive() { return M && M.phase === 'presnap' && M.play && !M.play.kick; }
function rebuildPlay(op) {
  const P = M.play; if (!psActive()) return;
  const keep = { pclk: M.pclk, clkRun: M.clkRun, t: M.presnapT };
  M.rebuild = true; setupPlay(op, P.dp); M.rebuild = false;
  M.pclk = keep.pclk; M.clkRun = keep.clkRun; M.presnapT = Math.max(0.31, keep.t);
  if (typeof GameUI !== 'undefined') { GameUI.psMode = ''; GameUI.presnap(); }
}
function audibleList() {
  const P = M.play, pb = OFF_PLAYBOOKS[offC().offPB].plays;
  const cur = P.op;
  const others = pb.filter(p => p.n !== cur.n);
  const sameF = others.filter(p => p.f === cur.f);
  const pickT = t => (sameF.find(p => p.t === t && !out.includes(p)) || others.find(p => p.t === t && !out.includes(p)));
  const out = [];
  for (const t of ['run', 'pass', 'pass', 'run']) { const p = pickT(t); if (p) out.push(p); }
  for (const p of others) { if (out.length >= 4) break; if (!out.includes(p)) out.push(p); }
  return out.slice(0, 4);
}
function psAudible(i) {
  const l = audibleList()[i]; if (!l) return;
  rebuildPlay(Object.assign({}, l, { flip: M.play.op.flip }));
  floatText(M.los - 3, M.ballY - 3, 'AUDIBLE!', '#7dd8ff'); SFX.click();
  pbpLog(`${offC().team.abbr} audibles to ${l.n}`, '', M.poss);
}
function psFlip() { rebuildPlay(Object.assign({}, M.play.op, { flip: !M.play.op.flip })); floatText(M.los - 3, M.ballY - 3, 'FLIPPED', '#7dd8ff'); SFX.click(); }
function psMotion() {
  const P = M.play, by = M.ballY;
  if (P.skills.some(s => s.motion && !s.motion.done)) return;
  const c = P.skills.filter(s => (s.role === 'route' || s.role === 'blk') && s.pos !== 'RB' && !s.fb && !s.motionUsed).sort((a, b) => Math.abs(b.y - by) - Math.abs(a.y - by));
  const s = c[0]; if (!s) { toastIf('Everyone has already motioned'); return; }
  s.motionUsed = true;
  s.motion = { ty: clampY(by + Math.sign(by - s.y || 1) * 4), done: false };
  s.tag = 'MOTION'; SFX.click();
}
function toastIf(m) { if (typeof toast === 'function') toast(m); }
const HOT_ROUTES = [['go', 'GO'], ['slant', 'SLANT'], ['quickOut', 'OUT'], ['curl', 'CURL'], ['drag', 'DRAG'], ['blk', 'BLOCK']];
function psHot(n, r) {
  const P = M.play, s = P.labels.find(x => x.num === n); if (!s) return;
  if (r === 'blk') { s.role = 'pp'; s.label = null; s.pts = null; P.labels = P.labels.filter(x => x !== s); }
  else assignRoute(s, r, M.ballY);
  s.tag = 'HOT'; floatText(s.x, s.y, 'HOT ROUTE', '#ffd000'); SFX.click();
  if (typeof GameUI !== 'undefined') { GameUI.psMode = ''; GameUI.presnap(); }
}
// defense (user)
function psShift(dir) {
  const P = M.play;
  P.shiftN = (P.shiftN || 0) + dir;
  if (Math.abs(P.shiftN) > 2) { P.shiftN -= dir; return; }
  for (const e of M.ents) {
    if (e.side !== 'def') continue;
    const k = e.pos === 'DL' ? 1.1 : e.pos === 'LB' ? 0.6 : 0;
    if (!k) continue;
    e.y = clampY(e.y + dir * k); e.homeY = e.y;
  }
  SFX.click();
}
function psPress() {
  const P = M.play; P.press = !P.press;
  for (const e of M.ents) {
    if (e.side !== 'def' || e.pos !== 'CB' || !e.assign || e.assign.type !== 'man') continue;
    e.x = M.los + (P.press ? 1.1 : 6 + rnd()); e.homeX = e.x; e.tag = P.press ? 'PRESS' : null;
  }
  SFX.click();
}
function psSpy() {
  const P = M.play;
  if (P.spy) { const e = P.spy; e.assign = e.prevAssign; e.tag = null; P.spy = null; SFX.click(); return; }
  const lbs = P.cov.filter(e => e.pos === 'LB').sort((a, b) => Math.abs(a.y - M.ballY) - Math.abs(b.y - M.ballY));
  const e = lbs[0] || P.cov.find(e => e.pos === 'S'); if (!e) return;
  e.prevAssign = e.assign; e.assign = { type: 'spy' }; e.tag = 'SPY'; P.spy = e;
  e.x = M.los + 5; e.y = clampY(M.ballY); e.homeX = e.x; e.homeY = e.y;
  SFX.click();
}
function psBox() {
  const P = M.play; P.box = !P.box;
  for (const e of M.ents) {
    if (e.side !== 'def' || !(e.pos === 'S' || (e.pos === 'LB' && e.role === 'cov'))) continue;
    if (e.boxX0 == null) e.boxX0 = e.x;
    e.x = P.box ? Math.min(e.boxX0, M.los + (e.pos === 'S' ? 6 : 3.2)) : e.boxX0; e.homeX = e.x;
    if (e.pos === 'S') e.tag = P.box ? 'IN BOX' : null;
  }
  SFX.click();
}
// keyboard shortcuts before the snap; returns true when the key was used
function presnapKey(k) {
  if (!psActive()) return false;
  const P = M.play, onOff = offC().isUser, ui = typeof GameUI !== 'undefined' ? GameUI : null;
  if (!onOff && !defC().isUser) return false;
  const kl = k.length === 1 ? k.toLowerCase() : k;
  const mode = ui ? ui.psMode || '' : '';
  if (onOff) {
    if (/^[1-6]$/.test(kl) && mode) {
      const n = +kl;
      if (mode === 'aud') psAudible(n - 1);
      else if (mode === 'hot') { if (P.labels.some(s => s.num === n)) { ui.psMode = 'hot:' + n; ui.presnap(); } }
      else if (mode.startsWith('hot:')) { const r = HOT_ROUTES[n - 1]; if (r) psHot(+mode.slice(4), r[0]); }
      return true;
    }
    if (kl === 'q') { ui.psMode = mode === 'aud' ? '' : 'aud'; ui.presnap(); return true; }
    if (kl === 'f') { psFlip(); return true; }
    if (kl === 'e') { psMotion(); return true; }
    if (kl === 'r' && !P.isRun) { ui.psMode = mode ? '' : 'hot'; ui.presnap(); return true; }
    if (kl === 'Escape' && mode) { ui.psMode = ''; ui.presnap(); return true; }
    return false;
  }
  if (kl === 'q') { psShift(-1); return true; }
  if (kl === 'e') { psShift(1); return true; }
  if (kl === 'r') { psPress(); ui && ui.presnap(); return true; }
  if (kl === 'f') { psSpy(); ui && ui.presnap(); return true; }
  if (kl === 'g') { psBox(); ui && ui.presnap(); return true; }
  return false;
}
// runs every frame before the snap: motion, the play clock, a running game clock
function presnapTick(dt) {
  const P = M.play; if (!P || P.kick) return;
  const by = M.ballY;
  for (const s of P.skills) {
    const mo = s.motion; if (!mo || mo.done) continue;
    const dy = mo.ty - s.y, step = clamp(dy, -5.2 * dt, 5.2 * dt);
    s.y += step; s.homeY = s.y; s.vy = step / dt;
    s.pose = 'run'; s.phase += Math.abs(step) * 0.3; s.stride = 0.8; s.face = 1;
    if (s.role === 'route' && s.rname) assignRoute(s, s.rname, by);
    // a defender who travels with him gives away man coverage
    for (const d of M.ents) {
      if (d.side !== 'def' || !d.assign || d.assign.type !== 'man' || d.assign.target !== s) continue;
      d.y = clampY(d.y + step); d.homeY = d.y; d.pose = 'run'; d.phase += Math.abs(step) * 0.3;
      if (!P.manTold && offC().isUser) { P.manTold = true; floatText(d.x, d.y, 'HE FOLLOWS: MAN', '#ff9de0'); }
    }
    if (Math.abs(dy) < 0.1) { mo.done = true; s.vy = 0; s.pose = 'stance2'; for (const d of M.ents) if (d.side === 'def' && d.pose === 'run') d.pose = 'stance2'; }
  }
  if (M.clkRun) {
    M.clock = Math.max(0, M.clock - dt);
    if (M.clock <= 0) { // time ran out before the snap
      M.phase = 'post'; M.ents = []; M.ball = null; M.play = null;
      if (typeof GameUI !== 'undefined') GameUI.presnap();
      contPlay(); return;
    }
  }
  if (M.pclk != null && offC().isUser && !M.twoPt) {
    M.pclk -= dt;
    if (M.pclk <= 5.5 && M.pclk + dt > 5.5) SFX.tone(1200, 0.05, 'square', 0.02);
    if (M.pclk <= 0) { M.pclk = null; M.lastRunoff = 0; if (typeof GameUI !== 'undefined') GameUI.hidePresnap(); preSnapFlag('DELAY OF GAME', M.poss); }
  }
}
// applied at the snap: motion head start, press jams, contain, spies
function snapExtras() {
  const P = M.play; if (!P || P.kick) return;
  M.throwQ = [];
  for (const s of P.skills) {
    if (s.motion && !s.motion.done) { s.vy = Math.sign(s.motion.ty - s.y) * 4.5; s.vx = 1.6; s.react = 0; }
    s.tag = null;
  }
  for (const e of M.ents) {
    if (e.side !== 'def') continue;
    if (!e.team.isUser) e.react *= dk().react;
    if (P.box && (e.pos === 'S' || e.pos === 'LB')) e.react *= 0.6;
    // press corners jam the receiver at the line; lose the jam and he's gone
    if (e.pos === 'CB' && e.assign && e.assign.type === 'man' && e.x < M.los + 2.2) {
      const t = e.assign.target;
      if (t && dist(e, t) < 2.6) {
        const edge = (A(e, 'str') + A(e, 'cov')) / 2 - (A(t, 'str') + A(t, 'agi')) / 2 + gauss() * 12;
        if (edge > 0) { t.slowT = clamp(0.3 + edge * 0.01, 0.25, 0.65); floatText(t.x, t.y, 'JAMMED', '#ff9de0'); }
        else { e.stumble = 0.45; e.slowT = 0.5; floatText(e.x, e.y, 'BEAT THE PRESS', '#7dff7d'); }
      }
    }
    if (e.tag !== 'SPY') e.tag = null;
  }
  // the outside rusher on each side keeps contain
  const by = M.ballY;
  for (const sgn of [-1, 1]) {
    const edge = P.rushers.filter(e => Math.sign(e.homeY - by) === sgn).sort((a, b) => Math.abs(b.homeY - by) - Math.abs(a.homeY - by))[0];
    if (edge) edge.contain = sgn;
  }
}

// ---------------- two-minute drill: hurry-up, spike, kneel, the play clock ----------------
function cpuHurry() {
  if (offC().isUser) return false;
  const diff = scoreDiff();
  return (M.qtr === 2 && M.clock < 120) || (M.qtr >= 4 && M.clock < 300 && diff < 0) || (M.qtr >= 4 && M.clock < 120 && diff <= 0);
}
function cpuMilk() { return !offC().isUser && M.qtr >= 4 && M.clock < 420 && scoreDiff() > 0; }
function runoffBase() {
  const off = offC();
  // only a few seconds come off between plays, so a quarter holds plenty of snaps
  if (off.isUser ? M.hurry : cpuHurry()) return 2;
  return 3;
}
function setHurry(on) {
  M.hurry = on;
  if (on && M.lastRunoff > 0 && (M.lastRunoffBase || 0) > 2) {
    const nb = 2, refund = Math.min(M.lastRunoff, M.lastRunoffBase - nb);
    M.clock += refund; M.lastRunoff -= refund; M.lastRunoffBase = nb;
  }
}
function canSpike() { return offC().isUser && !M.twoPt && M.lastRunoff > 0 && M.down <= 3; }
function doSpike() {
  if (!canSpike()) return;
  GameUI.hidePlaycall();
  const used = rint(2, 4);
  M.clock += Math.max(0, Math.min(M.lastRunoff, (M.lastRunoffBase || M.lastRunoff) - used));
  M.lastRunoff = 0; M.lastRunoffBase = 0;
  const qb = offC().L.QB[0]; if (qb) addStat(qb, 'att', 1);
  M.ts[M.poss].plays++;
  M.down++;
  pbpLog(`${qb ? pname(qb) : 'QB'} spikes the ball to stop the clock`, '', M.poss);
  M.phase = 'post'; M.ents = []; M.ball = null; M.play = null;
  SFX.whistle();
  queueBanner('SPIKED', 'CLOCK STOPPED · ' + downStr(), 1.2, '#7dd8ff');
  queueBanner(null, null, 0, null, () => toPlaycall());
}
function doKneel() {
  if (typeof GameUI !== 'undefined') GameUI.hidePlaycall();
  const qb = offC().L.QB[0];
  M.phase = 'post'; M.ents = []; M.ball = null; M.play = null;
  const before = M.los;
  M.ts[M.poss].plays++; M.ts[M.poss].yds -= 1; M.ts[M.poss].ryds -= 1;
  if (qb) { addStat(qb, 'car', 1); addStat(qb, 'rush', -1); }
  const res = advanceDowns(before > 1.5 ? -1 : 0);
  M.lastRunoffBase = rint(38, 42); M.lastRunoff = Math.min(M.clock, M.lastRunoffBase); M.clock -= M.lastRunoff;
  pbpLog(`${qb ? pname(qb) : 'QB'} kneels`, '', res === 'downs' ? other(M.poss) : M.poss);
  queueBanner(res === 'downs' ? 'TURNOVER ON DOWNS' : 'QB KNEEL', res === 'downs' ? '' : 'CLOCK RUNNING', 1.1, '#ffffff');
  queueBanner(null, null, 0, null, contPlay);
}
function cpuShouldKneel() {
  if (offC().isUser || M.twoPt) return false;
  const diff = scoreDiff(); if (diff <= 0) return false;
  if (M.qtr >= 4) return M.clock <= (5 - M.down) * 40 - defC().to * 38 && M.clock > 0;
  if (M.qtr === 2) return M.clock < 28 && M.los < 60;
  return false;
}

// ---------------- ball physics: throw types, tips, loose balls ----------------
function throwSpec(kind, v, D) {
  // v1.31: both are quicker, so a defender across the field can't run down a floated lob
  if (kind === 'lob') return { v: v * 0.93, peak: 1.4 + D * 0.13, err: 0.92 };
  if (kind === 'bullet') return { v: v * 1.45, peak: 0.35 + D * 0.035, err: 1.08 };
  return { v, peak: 0.6 + D * 0.07, err: 1 };
}
function cpuThrowKind(qb, r, pt, dmin) {
  const D = Math.hypot(pt.x - qb.x, pt.y - qb.y);
  if (D > 22 && rnd() < 0.7) return 'lob';
  if (D < 13 && dmin < 2.4) return 'bullet';
  return null;
}
// defenders in the throwing lane can get a hand on a low ball
function checkTip(dt) {
  const B = M.ball, P = M.play;
  if (B.tipped || !B.target || B.t < 0.07 || B.T - B.t < 0.16 || B.z > 2.35) return;
  for (const e of M.ents) {
    if (e.side !== 'def' || e.fall || e.eng || e.tipTried) continue;
    if (Math.hypot(e.x - B.x, e.y - B.y) > 0.8 || dist(e, B.target) < 1.3) continue;
    e.tipTried = true;
    const skill = e.pos === 'DL' ? A(e, 'prs') : A(e, 'cov');
    if (rnd() < 0.2 + skill * 0.0028) return tipBall(e);
  }
}
function tipBall(e) {
  const B = M.ball;
  const dirx = Math.sign(B.tx - B.sx) || 1, a = rnd() * Math.PI * 2, d = 2 + rnd() * 4.5;
  Object.assign(B, { sx: B.x, sy: B.y, z0: B.z, tx: clamp(B.x + Math.cos(a) * d * 0.6 + dirx * 1.6, -9, 109), ty: B.y + Math.sin(a) * d, t: 0, T: 0.55 + rnd() * 0.3, peak: 1.2 + rnd() * 0.8, target: null, tipped: true, kind: 'tip' });
  e.pose = 'jump'; e.poseHold = 0.3;
  floatText(e.x, e.y, 'TIPPED!', '#ffd000');
  SFX.tone(340, 0.06, 'square', 0.05); addStat(e.p, 'pd', 1);
}
// whoever gets to a tipped ball first
function resolveTip() {
  const B = M.ball, P = M.play, land = { x: B.tx, y: B.ty };
  let best = null, bd = 1.5;
  for (const e of M.ents) { if (e.fall || e.eng || e.role === 'thrown') continue; const d = dist(e, land); if (d < bd) { bd = d; best = e; } }
  const oob = land.y < 0 || land.y > FIELD_W || land.x > 110;
  if (oob || !best || (best.side === 'off' && !['WR', 'TE', 'RB'].includes(best.pos))) return false;
  const p = clamp(0.4 + A(best, best.side === 'def' ? 'cov' : 'cth') * 0.004 - bd * 0.22, 0.15, 0.85);
  if (rnd() > p) return false;
  if (best.side === 'def') { interception(best); floatText(best.x, best.y - 2, 'OFF THE TIP!', '#ffd000'); return true; }
  giveBall(best); best.pose = 'catch'; best.poseHold = 0.2;
  P.carrier = best; P.catchT = P.t; P.completion = true; best.role = 'runner';
  addStat(P.passer.p, 'cmp', 1); addStat(best.p, 'rec', 1);
  floatText(best.x, best.y, 'CAUGHT THE TIP!', '#7dff7d'); SFX.catchB();
  return true;
}
// the ball comes out: it bounces around live until somebody falls on it
function looseBall(c, d) {
  const P = M.play;
  floatText(c.x, c.y, 'FUMBLE!', '#ff4040'); SFX.bad();
  P.fumbler = c; P.fumT = P.t; c.hasBall = false; c.carrying = false; c.getUp = true;
  const a = rnd() * Math.PI * 2, sp = 2.5 + rnd() * 4;
  M.ball = { state: 'loose', x: c.x, y: c.y, z: 0.9, vx: Math.cos(a) * sp + c.vx * 0.3, vy: Math.sin(a) * sp * 0.8 + c.vy * 0.3, vz: 3.5 + rnd() * 3, t: 0, holder: null, bounces: 0 };
  if (d && d.p) addStat(d.p, 'ff', 1);
  pbpLog(`${pn(c)} FUMBLES${d ? ' — forced by ' + pn(d) : ''}`, 'big');
  const u = nearestTo(M.ball, e => e.team.isUser && !e.fall);
  if (u) M.ctrl = u;
  M.shake = Math.max(M.shake || 0, 0.5);
}
function updateLoose(dt) {
  const B = M.ball, P = M.play;
  B.t += dt;
  B.vz -= 22 * dt; B.z += B.vz * dt; B.x += B.vx * dt; B.y += B.vy * dt;
  if (B.z <= 0) {
    B.z = 0;
    if (B.vz < -1.5) { B.vz = -B.vz * 0.42; B.vx = B.vx * 0.6 + (rnd() - 0.5) * 5; B.vy = B.vy * 0.6 + (rnd() - 0.5) * 5; B.bounces++; SFX.tone(170 + rnd() * 60, 0.04, 'square', 0.03); }
    else { B.vz = 0; B.vx *= 0.9; B.vy *= 0.9; }
  }
  if (B.y < 0 || B.y > FIELD_W || B.x > 110 || B.x < -10) {
    if (B.x >= 100) { P.turnover = 'fumble'; P.carrier = null; return endPlay({ kind: 'rettackle', spot: 100 }); }
    if (B.x <= 0) return endPlay({ kind: 'safety', spot: 0 }, P.fumbler);
    B.state = 'dead';
    return endPlay({ kind: 'oob', spot: clamp(B.x, 0.5, 99.5) }, P.fumbler);
  }
  if (B.t < 0.2) return;
  let best = null, bd = B.t > 2.2 ? 1.3 : 0.75;
  for (const e of M.ents) { if (e.fall || e.eng || e.pickCD > 0) continue; const d = Math.hypot(e.x - B.x, e.y - B.y); if (d < bd) { bd = d; best = e; } }
  if (!best || B.z > 1) return;
  if (B.t > 2.2) return recoverFumble(best, true);
  const p = B.z < 0.2 && Math.hypot(B.vx, B.vy) < 2 ? 0.55 : 0.22 + A(best, 'agi') * 0.002;
  if (rnd() < p) return recoverFumble(best, rnd() < 0.5);
  best.pickCD = 0.25; best.stumble = 0.2;
}
function recoverFumble(e, smother) {
  const P = M.play, B = M.ball;
  giveBall(e); B.z = 0.6;
  const def = e.side === 'def';
  floatText(e.x, e.y - 1, def ? 'RECOVERED!' : 'OFFENSE RECOVERS', def ? '#ffd000' : '#ffffff');
  addStat(e.p, 'fr', 1);
  if (def) { P.turnover = 'fumble'; P.carrier = e; P.catchT = P.t; P.runRead = P.t; hype(other(M.poss), 1.8); refSignal('turnover'); if (GSET.slowmo) M.slowT = 0.6; }
  else { P.carrier = e; P.qbRan = true; e.role = 'runner'; P.runRead = P.t; }
  if (e.team.isUser) M.ctrl = e;
  if (!smother) return;
  e.fall = 1; e.fallT = 0; e.diving = true; e.carrying = true;
  if (def) {
    if (e.x <= 0) return endPlay({ kind: 'deftd', spot: 0 }, e);
    return endPlay({ kind: 'rettackle', spot: e.x }, e);
  }
  if (e.x <= 0) return endPlay({ kind: 'safety', spot: 0 }, e);
  if (e.x >= 100) return endPlay({ kind: 'td', spot: 100 }, e);
  return endPlay({ kind: 'tackle', spot: clamp(e.x, 0.5, 99.5) }, e);
}
// everyone scrambles for a loose ball
function looseChase(e) {
  const B = M.ball, d = Math.hypot(e.x - B.x, e.y - B.y);
  if (d > 16 && (e.pos === 'OL' || e.pos === 'DL')) { moveTo(e, B.x, B.y, 0.5); return; }
  moveTo(e, B.x + B.vx * 0.2, B.y + B.vy * 0.2, 1);
  e.face = Math.sign(B.x - e.x) || e.face;
}

// ---------------- ball-carrier moves: sprint, stiff arm, hurdle, dive ----------------
function doStiff(e) {
  if (e.jukeCD > 0) return;
  e.jukeCD = 0.9; e.stiffT = 0.5; e.pose = 'stiff'; e.poseHold = 0.5;
  SFX.tone(240, 0.06, 'square', 0.04);
}
function doHurdle(e) {
  if (e.jukeCD > 0) return;
  e.jukeCD = 1.2; e.hurdleT = 0.55; e.pose = 'hurdle'; e.poseT = 0; e.poseHold = 0.55;
  SFX.tone(400, 0.12, 'triangle', 0.04, 700);
}
function doDiveRun(e) {
  const P = M.play, g = e.side === 'off' && !P.turnover ? 1 : -1;
  if (P.over) return;
  e.fall = 1; e.fallT = 0; e.diving = true; e.carrying = true; e.face = g; e.vx = g * 7; e.vy *= 0.3;
  const spot = e.x + g * 1.6;
  floatText(e.x, e.y, 'DIVE!', '#ffffff');
  if (P.kick) return endPlay({ kind: 'rettackle', spot }, e);
  if (g > 0) { if (spot >= 100) return endPlay({ kind: 'td', spot: 100 }, e); return endPlay({ kind: 'tackle', spot: clamp(spot, 0.5, 99.5) }, e); }
  if (spot <= 0) return endPlay({ kind: 'deftd', spot: 0 }, e);
  return endPlay({ kind: 'rettackle', spot }, e);
}
// a defender lays out: longer reach for a moment, then he's on the ground if he missed
function doDiveTackle(e, c) {
  if (e.diveTackleT > 0 || e.fall) return;
  const t = c || M.ball.holder; if (!t) return;
  const dx = t.x + t.vx * 0.15 - e.x, dy = t.y + t.vy * 0.15 - e.y, n = Math.hypot(dx, dy) || 1;
  e.diveTackleT = 0.32; e.vx = dx / n * 8.5; e.vy = dy / n * 8.5; e.face = Math.sign(dx) || e.face;
  e.pose = 'wrap'; e.poseHold = 0.32;
}
function sprintTick(e, dt) {
  if (e.sprintE == null) e.sprintE = 1;
  if (e.sprinting && e.sprintE > 0.02) { e.sprintE = Math.max(0, e.sprintE - dt * 0.5); e.sprintUsed = (e.sprintUsed || 0) + dt; }
  else { e.sprinting = false; e.sprintE = Math.min(1, e.sprintE + dt * 0.12); }
}

// ---------------- after the whistle: celebrations, helping a man up ----------------
function postBehave(e) {
  e.dvx = 0; e.dvy = 0; e.mul = 0.6;
  if (e.celeb && e.celeb !== e) {
    const c = e.celeb;
    const d = moveTo(e, c.x - (e.x < c.x ? 1.2 : -1.2), c.y + ((e.id % 3) - 1) * 0.9, 0.7);
    if (d < 0.6) { e.dvx = e.dvy = 0; if (!(e.poseHold > 0)) { e.pose = e.id % 2 ? 'td' : 'clap'; e.poseHold = 0.5; } e.face = Math.sign(c.x - e.x) || 1; }
    return;
  }
  if (e.helpT) {
    const c = e.helpT;
    if (!c.fall) { e.helpT = null; return; }
    const d = moveTo(e, c.x + (e.x < c.x ? -1 : 1), c.y, 0.5);
    if (d < 0.5) {
      e.dvx = e.dvy = 0; e.pose = 'help'; e.poseHold = 0.3; e.face = Math.sign(c.x - e.x) || 1;
      e.helpN = (e.helpN || 0) + DT;
      if (e.helpN > 0.35) { c.fall = 0; c.fallT = 0; c.diving = false; c.carrying = false; c.pose = 'stance2'; c.poseHold = 0.25; e.helpT = null; }
    }
    return;
  }
  if (e.sad && !(e.poseHold > 0)) { e.pose = 'dejected'; e.poseHold = 0.5; }
}
// set up the after-play scene when the whistle blows
function postScene(res, who) {
  if (!who) return;
  if (res.kind === 'td' || res.kind === 'deftd') {
    who.pose = pick(['celebrate', 'spike', 'dance', 'flex', 'bow']); who.poseT = 0; who.poseHold = 5;
    for (const e of M.ents) {
      if (e === who || e.fall) continue;
      if (e.team === who.team && dist(e, who) < 30) e.celeb = who; else if (e.team !== who.team) e.sad = true;
    }
    return;
  }
  if (who.fall) {
    const h = nearestTo(who, e => e !== who && e.team === who.team && !e.fall && !e.eng && dist(e, who) < 8);
    if (h) h.helpT = who;
  }
}
function postPhaseTick(dt) {
  for (const e of M.ents) {
    if (e.fall) {
      e.fallT += dt;
      if (!e.carrying && e.fallT > 1.0) { e.fall = 0; e.diving = false; e.pose = 'stance2'; }
      e.vx *= 0.86; e.vy *= 0.86; e.x += e.vx * dt; e.y += e.vy * dt; animate(e, dt); continue;
    }
    if (e.team) postBehave(e); else { e.dvx = 0; e.dvy = 0; e.mul = 0; }
    const ms = e.team && e.p ? maxSpd(e) * (e.mul || 0.6) : 0;
    const k = Math.min(1, dt * 4);
    e.vx += (e.dvx * ms - e.vx) * k; e.vy += (e.dvy * ms - e.vy) * k;
    e.x += e.vx * dt; e.y += e.vy * dt;
    animate(e, dt);
  }
}

// ---------------- broadcast camera: zoom, shake, slow-mo ----------------
function camTick(dt) {
  if (M.shake > 0) M.shake = Math.max(0, M.shake - dt * 2.4);
  let z = 1;
  if (GSET.cam !== 'classic') {
    const P = M.play, B = M.ball;
    if (M.replay) z = 1.3;
    else if (M.phase === 'presnap' && P && !P.kick) z = 1.28;
    else if (M.phase === 'live' && P && B && !P.kick) {
      const since = P.runRead != null ? P.t - P.runRead : P.catchT != null ? P.t - P.catchT : -1;
      if (P.over) z = 1.2;
      else if (B.state === 'air' || B.state === 'loose') z = 1;
      else if (B.holder && P.carrier && since > 0.25) z = 1.14;
      else if (P.t < 0.5) z = 1.28 - P.t * 0.56;
    } else if (M.phase === 'post' && M.ents.length) z = 1.2;
  }
  z *= CAM_ZOOM[GSET.cam] || 1;
  M.zoom = (M.zoom || 1) + (z - (M.zoom || 1)) * Math.min(1, dt * 2.6);
  const B = M.ball;
  const fx = B ? sx(B.x, M.camX) : VIEW_W / 2, fy = B ? sy(B.y) - 10 - B.z * 4 : VIEW_H / 2;
  if (!M.camF) M.camF = { x: fx, y: fy };
  M.camF.x += (fx - M.camF.x) * Math.min(1, dt * 5); M.camF.y += (fy - M.camF.y) * Math.min(1, dt * 5);
}
const CAM_ZOOM = { classic: 1, broadcast: 1, close: 1.15, tight: 1.32 };
const CAM_TILT = { top: 0, high: 0.34, low: 0.6 };
const CAM_ANGLES = [['top', 'OVERHEAD'], ['high', 'HIGH SIDELINE'], ['low', 'LOW SIDELINE']];
function cycleAngle() {
  const i = CAM_ANGLES.findIndex(a => a[0] === GSET.angle);
  const nx = CAM_ANGLES[(i + 1) % CAM_ANGLES.length];
  GSET.angle = nx[0]; saveGset(); toastIf('CAMERA: ' + nx[1]);
}
// how many screen pixels per game pixel the on-screen canvas uses: matches the real display size
function camScale(cv) {
  const r = (cv.clientWidth || VIEW_W) * (window.devicePixelRatio || 1) / VIEW_W;
  return clamp(Math.round(r), 2, 6);
}
// src: the finished 480x270 scene. out: the on-screen canvas, which gets the zoomed, tilted view at
// full screen resolution, then is left scaled so later graphics can keep using 480x270 coordinates.
function camPost(src, out) {
  if (!out || out === src) out = src;
  const cv = out.canvas, S = out === src ? 1 : camScale(cv);
  if (out !== src && (cv.width !== VIEW_W * S || cv.height !== VIEW_H * S)) { cv.width = VIEW_W * S; cv.height = VIEW_H * S; }
  const z = M.zoom || 1, sh = GSET.shake ? (M.shake || 0) : 0, tilt = CAM_TILT[GSET.angle] || 0;
  out.setTransform(1, 0, 0, 1, 0, 0); out.imageSmoothingEnabled = false;
  const OW = VIEW_W * S, OH = VIEW_H * S;
  const zz = Math.max(z, sh > 0.03 ? 1.03 : 1);
  const w = VIEW_W / zz, h = VIEW_H / zz;
  const F = M.camF || { x: VIEW_W / 2, y: VIEW_H / 2 };
  let x0 = clamp(F.x - w / 2, 0, VIEW_W - w), y0 = clamp(F.y - h * 0.55, 0, VIEW_H - h);
  if (sh > 0.03) { x0 = clamp(x0 + (rnd() - 0.5) * sh * 7, 0, VIEW_W - w); y0 = clamp(y0 + (rnd() - 0.5) * sh * 5, 0, VIEW_H - h); }
  // snap the view to whole screen pixels so the picture doesn't shimmer as the camera glides
  const px = 1 / (S * zz); x0 = Math.round(x0 / px) * px; y0 = Math.round(y0 / px) * px;
  const img = src.canvas;
  if (!tilt) {
    if (out !== src || zz > 1.005) out.drawImage(img, x0, y0, w, h, 0, 0, OW, OH);
    out.setTransform(S, 0, 0, S, 0, 0); return;
  }
  // sideline angle: redraw row by row. Rows near the camera (bottom) are stretched and widened,
  // far rows (top) are squeezed, so yard lines fan out toward you like a tilted broadcast shot.
  // Rows are drawn at screen resolution, so the stretch is smooth instead of doubling whole pixels.
  let buf = img;
  if (out === src) { if (!_camBuf) { _camBuf = document.createElement('canvas'); _camBuf.width = VIEW_W; _camBuf.height = VIEW_H; } const b = _camBuf.getContext('2d'); b.clearRect(0, 0, VIEW_W, VIEW_H); b.drawImage(img, 0, 0); buf = _camBuf; }
  const cx = x0 + w / 2; // every row narrows about the same centre, so yard lines stay straight
  const step = Math.max(1, Math.floor(S / 2));
  for (let y = 0; y < OH; y += step) {
    const v = (y + step / 2) / OH;
    const vs = (1 - tilt) * v + tilt * (1 - (1 - v) * (1 - v));
    const sc = 1 + tilt * 0.55 * v, sw = w / sc; // width grows linearly down the screen, so yard lines stay straight
    const sx0 = clamp(cx - sw / 2, x0, x0 + w - sw);
    out.drawImage(buf, sx0, Math.min(VIEW_H - 1, Math.floor(y0 + vs * h)), sw, 1, 0, y, OW, step);
  }
  out.setTransform(S, 0, 0, S, 0, 0);
}
let _camBuf = null;

// ---------------- field dressing: torn turf, snow cover, rain sheen ----------------
function addDivot(x, y, n) {
  M.divots = M.divots || [];
  for (let i = 0; i < (n || 2); i++) M.divots.push({ x: x + (rnd() - 0.5) * 1.2, y: y + (rnd() - 0.5) * 0.9, s: rnd() < 0.5 ? 1 : 2, c: rnd() });
  if (M.divots.length > 220) M.divots.splice(0, M.divots.length - 220);
}
// Worn patches and weather cover are static in world space, so they are baked once into a
// world-space strip and blitted each frame instead of re-hashing thousands of pixels per frame.
const WEAR_X0 = -16, WEAR_Y0 = -3, WEAR_W = 134, WEAR_H = FIELD_W + 6;
let _wearCache = null, _rainList = null;
function wearLayer() {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(WEAR_W * YDX); cv.height = Math.ceil(WEAR_H * YDY);
  return cv;
}
function buildWearLayer(wx, prog) {
  const cv = wearLayer(), g = cv.getContext('2d');
  const X = x => Math.round((x - WEAR_X0) * YDX), Y = y => Math.round((y - WEAR_Y0) * YDY);
  // worn patches between the hashes grow as the game goes on
  if (prog > 0.05) {
    g.fillStyle = wx === 'snow' ? `rgba(120,110,90,${0.12 * prog})` : `rgba(110,85,45,${0.16 * prog})`;
    for (let x = 9; x < 92; x += 3) {
      for (let k = 0; k < 3; k++) {
        const h = hsh(x, k * 13.1); if (h > 0.55) continue;
        const y = HASH_L - 2 + hsh(x + 3, k) * (HASH_R - HASH_L + 4);
        const xx = X(x + hsh(x, k + 5) * 2), yy = Y(y), w = 6 + Math.round(h * 14), hh = 2 + Math.round(h * 4);
        g.fillRect(xx, yy, w, hh); g.fillRect(xx + 2, yy - 1, w - 4, hh + 2);
      }
    }
  }
  return cv;
}
function buildSnowLayer(prog) {
  const cv = wearLayer(), g = cv.getContext('2d');
  const X = x => Math.round((x - WEAR_X0) * YDX), Y = y => Math.round((y - WEAR_Y0) * YDY);
  const acc = 0.3 + prog * 0.5;
  // soft drifts: long, faint streaks that thicken as the game goes on
  g.fillStyle = `rgba(236,242,255,${0.10 + prog * 0.12})`;
  for (let x = WEAR_X0; x < WEAR_X0 + WEAR_W; x += 2) for (let y = -1; y < FIELD_W + 2; y += 2.6) {
    const h = hsh(x * 1.3, y * 2.9); if (h > acc * 0.8) continue;
    g.fillRect(X(x + h * 3), Y(y + h * 1.5), 8 + Math.round(h * 22), 2);
  }
  // fine dusting: single pixels, brighter where it has piled up
  for (let x = WEAR_X0; x < WEAR_X0 + WEAR_W; x += 0.5) for (let y = -2; y < FIELD_W + 2; y += 0.9) {
    const h = hsh(x * 1.7, y * 3.3);
    if (h > acc) continue;
    g.fillStyle = h < acc * 0.3 ? 'rgba(250,252,255,0.85)' : 'rgba(232,238,250,0.5)';
    g.fillRect(X(x + hsh(x, y) * 0.4), Y(y + hsh(y, x) * 0.6), h < acc * 0.15 ? 2 : 1, 1);
  }
  // the grounds crew keeps the yard lines swept
  g.fillStyle = 'rgba(255,255,255,0.55)';
  for (let x = 0; x <= 100; x += 5) g.fillRect(X(x), Y(0), 1, Y(FIELD_W) - Y(0));
  return cv;
}
function buildRainList() {
  const out = [];
  for (let x = Math.floor(WEAR_X0 / 4) * 4; x < WEAR_X0 + WEAR_W; x += 4) for (let y = 2; y < FIELD_W; y += 6) {
    const h = hsh(x * 2.1, y * 1.3); if (h > 0.22) continue;
    out.push({ x: x + h * 8, y: y + h * 9, w: 10 + Math.round(h * 30), h });
  }
  return out;
}
// copy only the part of a world-space strip that can land on screen
function blitWear(ctx, cv, OX, OY) {
  const x0 = Math.max(0, -OX), y0 = Math.max(0, -OY);
  const x1 = Math.min(cv.width, VIEW_W - OX), y1 = Math.min(cv.height, VIEW_H - OY);
  if (x1 <= x0 || y1 <= y0) return;
  ctx.drawImage(cv, x0, y0, x1 - x0, y1 - y0, OX + x0, OY + y0, x1 - x0, y1 - y0);
}
function drawFieldWear(ctx) {
  const camX = M.camX, prog = gameProgress(), wx = M.wx ? M.wx.k : 'clear';
  const bucket = Math.round(prog * 12), p = bucket / 12, key = wx + '|' + bucket;
  if (!_wearCache || _wearCache.key !== key) {
    _wearCache = { key, wear: prog > 0.05 ? buildWearLayer(wx, p) : null, snow: wx === 'snow' ? buildSnowLayer(p) : null };
  }
  const OX = Math.round((WEAR_X0 - camX) * YDX), OY = Math.round(FIELD_TOP - CAMY + WEAR_Y0 * YDY);
  if (_wearCache.wear) blitWear(ctx, _wearCache.wear, OX, OY);
  // divots from tackles and hard cuts
  for (const d of M.divots || []) {
    const X = sx(d.x, camX), Y = sy(d.y);
    if (X < -4 || X > VIEW_W + 4) continue;
    ctx.fillStyle = wx === 'snow' ? '#5f6a55' : d.c < 0.5 ? '#5a4524' : '#6b5530';
    ctx.fillRect(X, Y, 1 + d.s, 1);
    ctx.fillStyle = wx === 'snow' ? '#e8eef8' : '#2f7a2f'; ctx.fillRect(X + d.s, Y - 1, 1, 1); // the clump of turf it threw up
  }
  if (wx === 'snow') blitWear(ctx, _wearCache.snow, OX, OY);
  else if (wx === 'rain') {
    if (!_rainList) _rainList = buildRainList();
    for (const r of _rainList) {
      const X = sx(r.x, camX);
      if (X < -45 || X > VIEW_W + 5) continue;
      const Y = sy(r.y);
      ctx.fillStyle = 'rgba(150,185,235,0.16)'; ctx.fillRect(X, Y, r.w, 3);
      if (Math.sin(M.time * 3 + r.h * 40) > 0.6) { ctx.fillStyle = 'rgba(230,240,255,0.5)'; ctx.fillRect(X + 3, Y + 1, 1, 1); }
    }
  }
}
// grade the whole lit scene for the time of day
function drawGrade(ctx) {
  const L = M.light || 'night';
  if (L === 'day') {
    ctx.fillStyle = 'rgba(255,236,190,0.05)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  } else if (L === 'dusk') {
    const g = ctx.createLinearGradient(0, 0, VIEW_W, VIEW_H);
    g.addColorStop(0, 'rgba(255,140,60,0.13)'); g.addColorStop(1, 'rgba(90,40,120,0.12)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  const v = ctx.createRadialGradient(VIEW_W / 2, VIEW_H * 0.55, VIEW_W * 0.35, VIEW_W / 2, VIEW_H * 0.55, VIEW_W * 0.78);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, L === 'day' ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,20,0.30)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// ---------------- broadcast graphics: score bug, down marker, player cards ----------------
function drawScoreBug(ctx) {
  if (!M || M.phase === 'final' || M.replay || M.phase === 'halftime') return;
  const H = M.T.home.team, Aw = M.T.away.team;
  const wk = M.wx && M.wx.k !== 'clear' && typeof WX !== 'undefined' && WX[M.wx.k] ? String(WX[M.wx.k].n).toUpperCase() : '';
  const wind = M.wx && M.wx.wind >= 8 ? 'WIND ' + Math.round(M.wx.wind) : '';
  const wxW = (wk || wind) ? Math.max(textWidth(wk, 1), textWidth(wind, 1)) + 9 : 0;
  const W = 178 + wxW, x = 4, y = VIEW_H - 21;
  ctx.fillStyle = 'rgba(6,5,16,0.88)'; ctx.fillRect(x, y, W, 17);
  ctx.fillStyle = '#ffd000'; ctx.fillRect(x, y, W, 1);
  const team = (tx, t, sc, side) => {
    ctx.fillStyle = t.c1; ctx.fillRect(tx, y + 2, 32, 13);
    ctx.fillStyle = shade(t.c1, -0.35); ctx.fillRect(tx, y + 13, 32, 2);
    const tc = lum(t.c1) > 0.55 ? '#111' : '#ffffff';
    drawText(ctx, t.abbr, tx + 2, y + 4, 1, tc, 'left');
    drawText(ctx, String(sc), tx + 30, y + 4, 1, tc, 'right');
    const to = M.T[side].to;
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i < to ? '#ffd000' : 'rgba(255,255,255,0.2)'; ctx.fillRect(tx + 2 + i * 4, y + 11, 3, 1); }
    if (M.poss === side && M.phase !== 'final') { ctx.fillStyle = '#ffd000'; ctx.fillRect(tx + 33, y + 6, 1, 5); ctx.fillRect(tx + 34, y + 7, 1, 3); ctx.fillRect(tx + 35, y + 8, 1, 1); }
  };
  team(x + 2, Aw, M.score.away, 'away');
  team(x + 39, H, M.score.home, 'home');
  const clk = Math.max(0, Math.ceil(M.clock)), cs = Math.floor(clk / 60) + ':' + String(clk % 60).padStart(2, '0');
  const running = M.phase === 'live' ? (M.play && !M.play.over) : ((M.phase === 'presnap' || M.phase === 'playcall' || M.phase === 'banner') && M.lastRunoff > 0) || (M.phase === 'presnap' && M.clkRun);
  drawText(ctx, (M.qtr <= 4 ? 'Q' + M.qtr : 'OT') + ' ' + cs, x + 79, y + 4, 1, '#ffffff', 'left');
  ctx.fillStyle = running ? '#62ff8a' : '#ff5a6a'; ctx.fillRect(x + 79, y + 11, 3, 3);
  drawText(ctx, running ? 'RUN' : 'STOP', x + 84, y + 11, 1, running ? '#62ff8a' : '#ff9aa4', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x + 118, y + 3, 1, 11);
  const dd = M.play && M.play.kick ? (M.play.kick === 'punt' ? 'PUNT' : 'KICKOFF') : M.phase === 'kickaim' ? 'KICK' : downStr();
  drawText(ctx, dd, x + 122, y + 4, 1, '#ffd000', 'left');
  if ((M.phase === 'presnap' || M.phase === 'huddle') && M.pclk != null && !M.twoPt) {
    const p =Math.max(0, Math.ceil(M.pclk));
    const warn = p <= 5;
    drawText(ctx, ':' + String(p).padStart(2, '0'), x + 122, y + 11, 1, warn && Math.floor(M.time * 4) % 2 ? '#ff4050' : (warn ? '#ffffff' : '#9fd8ff'), 'left');
    drawText(ctx, 'PLAY CLK', x + 140, y + 11, 1, '#8f88c0', 'left');
  } else if (M.hurry && offC().isUser) drawText(ctx, 'HURRY-UP', x + 122, y + 11, 1, '#7dd8ff', 'left');
  else if (!M.twoPt && !(M.play && M.play.kick)) drawText(ctx, fieldPosStr(M.los), x + 122, y + 11, 1, '#c8c2ee', 'left');
  if (wxW) {
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x + 176, y + 3, 1, 11);
    if (wk) drawText(ctx, wk, x + 180, y + 4, 1, '#9fd8ff', 'left');
    if (wind) drawText(ctx, wind, x + 180, wk ? y + 11 : y + 4, 1, '#8f88c0', 'left');
  }
}
// "3RD & 4" flag on the line of scrimmage
function drawDownFlag(ctx) {
  if (!(M.phase === 'presnap' || M.phase === 'playcall') || M.twoPt || (M.play && M.play.kick)) return;
  const X = sx(M.los, M.camX), Y = sy(0) + 2;
  if (X < 0 || X > VIEW_W) return;
  const t = downStr(), w = textWidth(t, 1) + 6;
  ctx.fillStyle = 'rgba(10,10,30,0.82)'; ctx.fillRect(X - Math.round(w / 2), Y, w, 9);
  ctx.fillStyle = 'rgba(70,130,255,1)'; ctx.fillRect(X - Math.round(w / 2), Y + 8, w, 1);
  drawText(ctx, t, X + 1, Y + 2, 1, '#ffffff', 'center');
}
function cardStat(p) {
  const s = M.stats[p.id] || {};
  const z = k => s[k] || 0;
  if (p.pos === 'QB' && z('att')) return `${z('cmp')}/${z('att')} · ${z('pyds')} YDS · ${z('ptd')} TD · ${z('int')} INT`;
  if (z('car') && (p.pos === 'RB' || p.pos === 'QB' || !z('rec'))) return `${z('car')} CAR · ${z('rush')} YDS · ${z('rutd')} TD`;
  if (z('rec')) return `${z('rec')} REC · ${z('ryds')} YDS · ${z('rtd')} TD`;
  if (['DL', 'LB', 'CB', 'S'].includes(p.pos)) return `${z('tkl')} TKL · ${z('sack')} SACK · ${z('dint')} INT`;
  return `${p.age || ''} YRS · ${p.ovr || ''} OVR`;
}
function showCard(e, head) {
  if (!e || !e.p || e.p._filler) return;
  M.card = { p: e.p, team: e.team.team, head, t: 0 };
}
function drawCard(ctx, dt) {
  const C = M.card; if (!C || M.replay) return;
  C.t += dt;
  if (C.t > 3.4) { M.card = null; return; }
  const W = 186, Hh = 26;
  const k = C.t < 0.25 ? C.t / 0.25 : C.t > 3.1 ? 1 - (C.t - 3.1) / 0.3 : 1;
  const ease = 1 - (1 - k) * (1 - k);
  const X = Math.round(VIEW_W - (W + 4) * ease), y = VIEW_H - 21 - Hh - 3;
  const t = C.team;
  ctx.fillStyle = 'rgba(6,5,16,0.9)'; ctx.fillRect(X, y, W, Hh);
  ctx.fillStyle = t.c1; ctx.fillRect(X, y, 4, Hh); ctx.fillStyle = t.c2; ctx.fillRect(X + 4, y, 1, Hh);
  ctx.fillStyle = '#ffd000'; ctx.fillRect(X, y, W, 1);
  drawText(ctx, C.head, X + 9, y + 3, 1, '#ffd000', 'left');
  drawText(ctx, `#${C.p.num || ''} ${pname(C.p).toUpperCase()} · ${C.p.pos} · ${t.abbr}`, X + 9, y + 10, 1, '#ffffff', 'left');
  drawText(ctx, cardStat(C.p), X + 9, y + 18, 1, '#9fd8ff', 'left');
}
function cardForPlay(P, r, los) {
  if (!P || P.kick) return;
  const c = P.carrier, g = r.spot != null ? r.spot - los : 0;
  if (r.kind === 'td' && c) return showCard(c, 'TOUCHDOWN');
  if (r.kind === 'deftd' && c) return showCard(c, P.turnover === 'int' ? 'PICK SIX' : 'DEFENSIVE TOUCHDOWN');
  if (P.turnover === 'int' && c) return showCard(c, 'INTERCEPTION');
  if (P.turnover === 'fumble' && c) return showCard(c, 'FUMBLE RECOVERY');
  if (r.kind === 'sack' && P.tackler) return showCard(P.tackler, 'SACK');
  if (c && c.side === 'off' && g >= 15) return showCard(c, P.completion ? 'BIG CATCH' : 'BIG RUN');
  if (P.diveCatch && c) return showCard(c, 'DIVING CATCH');
  if (P.toeTap && c) return showCard(c, 'TOE-TAP CATCH');
}
