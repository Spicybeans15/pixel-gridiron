// Pixel Gridiron — extras, part 2.
// Bigger press conferences, team viewer + pro scouting (potential hidden until scouted), deeper playbooks,
// CPU sprinting, graphics polish (light shadows, sprint streaks, hit sparks, fireworks, light grade, CRT filter),
// play-call filters + coach's pick, SCENARIOS and TEAM BROWSER on the title screen.
'use strict';

// ---------------- settings ----------------
if (GSET.fx == null) GSET.fx = true;
if (GSET.crt == null) GSET.crt = false;
SETTING_ROWS.push(
  ['fx', 'EXTRA EFFECTS', [[true, 'ON'], [false, 'OFF']], 'Light-tower shadows, sprint streaks, hit sparks, touchdown fireworks and stadium glow.'],
  ['crt', 'CRT FILTER', [[false, 'OFF'], [true, 'ON']], 'Retro TV scanlines over the game screen.'],
);
function x2Crt() { document.body.classList.toggle('xcrt', !!GSET.crt); }
const _x2SaveGset = saveGset;
saveGset = function () { _x2SaveGset.apply(this, arguments); x2Crt(); };

// ---------------- styles ----------------
(function () {
  const s = document.createElement('style');
  s.textContent = `
body.xcrt .cvwrap::after { content:''; position:absolute; inset:0; pointer-events:none; z-index:4;
  background:repeating-linear-gradient(180deg, rgba(0,0,0,0) 0, rgba(0,0,0,0) 2px, rgba(0,0,0,.22) 3px), radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(0,0,0,.35) 100%); mix-blend-mode:multiply; }
.xpcf { display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin:2px 0 6px; font-size:8px; }
.xpcf .pchip { font-size:8px; }
.pcard.xpick { border-color:#ffd000; box-shadow:0 0 0 1px #ffd000, 3px 3px 0 #000; }
.pcard .xpickb { color:#ffd000; font-size:7px; }
.xtv-head { display:flex; gap:12px; align-items:center; flex-wrap:wrap; }
.xtv-head h2 { margin:0; }
.xtv-rate { display:grid; grid-template-columns:repeat(8, 1fr); gap:6px; margin:10px 0; }
.xtv-rate div { background:var(--panel); border:2px solid var(--line); padding:6px 4px; text-align:center; }
.xtv-rate small { display:block; font-size:7px; color:var(--muted, #9a9ab0); }
.xtv-rate b { font-size:14px; }
.xtv-tbl td, .xtv-tbl th { font-size:8px; padding:3px 5px; }
.xtv-tbl tr.xst td:first-child { color:#ffd000; }
.xpot { cursor:pointer; color:#7dd8ff; }
.xpot:hover { text-decoration:underline; }
.xscout { font-size:8px; color:#7dd8ff; }
.xbrowse { display:grid; grid-template-columns:repeat(auto-fill, minmax(190px, 1fr)); gap:8px; }
.xbrowse button { text-align:left; display:flex; gap:8px; align-items:center; font-size:8px; }
.xscen { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
.xscen .fopt small { display:block; margin-top:3px; }
.xstars { color:#ffd000; letter-spacing:2px; }
.xstars i { color:#4a4566; font-style:normal; }
[data-xteam] { cursor:pointer; }
@media (max-width:700px) { .xtv-rate { grid-template-columns:repeat(4, 1fr); } .xscen { grid-template-columns:1fr; } }
`;
  document.head.appendChild(s);
})();

// ================= DEEPER PLAYBOOKS =================
Object.assign(ROUTES, {
  whip:   { p: [[5, -1], [6, 2], [6.5, 12]] },
  pivot:  { p: [[5, -1.5], [5.5, 1], [6, 10]] },
  skinny: { p: [[10, 0], [34, -5]] },
  zigOut: { p: [[4, -2], [7, 2], [7.5, 14]] },
  sluggo: { p: [[5, -2], [6, -2.5], [45, 1.5]] },
  out7:   { p: [[7, 0], [7.5, 14]] },
});
Object.assign(COVERAGES, {
  c6:  { name: 'Cover 6', deep: [['q1', 'CB'], ['q2', 'S'], ['h2R', 'S']], under: ['hookM', 'flatR', 'hookL', 'curlR', 'flatL'] },
  c2i: { name: 'Cover 2 Invert', deep: [['h2L', 'CB'], ['h2R', 'CB']], under: ['flatL', 'flatR', 'hookL', 'hookR', 'hookM', 'curlL', 'curlR'] },
});
const X2_RUN4 = ['blk', 'blk', 'blk', 'blk'], X2_QB5 = ['blk', 'blk', 'blk', 'blk', 'blk'];
const X2_OFF = {
  'West Coast': [
    { n: 'Curl Flat', f: 'singleback', t: 'pass', drop: 'q', r: ['curl', 'flat', 'seam', 'curl', 'checkdown'] },
    { n: 'Shallow Drive', f: 'gunDoubles', t: 'pass', drop: '5', r: ['dig', 'shallow', 'seam', 'go', 'swing'] },
    { n: 'WR Screen', f: 'gunTrips', t: 'pass', drop: 'q', r: ['go', 'bubble', 'blk', 'blk', 'pp'] },
    { n: 'Whip Pivot', f: 'gunBunch', t: 'pass', drop: 'q', r: ['go', 'whip', 'pivot', 'flat', 'pp'] },
    { n: 'Counter Lt', f: 'iForm', t: 'run', c: 4, path: [[-6.5, 1.5], [-5, -1], [2, -3], [16, -3]], r: X2_RUN4 },
    { n: 'HB Toss Lt', f: 'iForm', t: 'run', c: 4, path: [[-6.5, -3], [-2, -9], [4, -11], [16, -11]], r: X2_RUN4 },
  ],
  'Air Raid': [
    { n: 'Y-Cross', f: 'gunTrips', t: 'pass', drop: '5', r: ['post', 'drag', 'cross', 'go', 'checkdown'] },
    { n: 'Double Corner', f: 'gunSpread', t: 'pass', drop: '5', r: ['go', 'corner', 'corner', 'go', 'swing'] },
    { n: 'Fade Wheel', f: 'gunBunch', t: 'pass', drop: '5', r: ['fade', 'seam', 'out', 'whip', 'wheel'] },
    { n: 'Smoke Hitch', f: 'gunSpread', t: 'pass', drop: 'q', r: ['hitch', 'hitch', 'hitch', 'hitch', 'pp'] },
    { n: 'QB Draw', f: 'gunSpread', t: 'run', c: 'QB', delay: 0.8, path: [[-5, 0], [-4.6, 0.3], [2, 0.3], [16, 0]], r: ['go', 'go', 'go', 'go', 'blk'] },
  ],
  'Shanahan Wide Zone': [
    { n: 'Yankee Shot', f: 'iForm', t: 'pass', drop: 'pa', r: ['post', 'pp', 'deepOver', 'pp', 'pp'] },
    { n: 'Boot Sail', f: 'singleback', t: 'pass', drop: 'boot', r: ['corner', 'flat', 'drag', 'sail', 'pp'] },
    { n: 'HB Wheel', f: 'singleback', t: 'pass', drop: '5', r: ['go', 'seam', 'curl', 'post', 'wheel'] },
    { n: 'Split Zone', f: 'singleback', t: 'run', c: 4, path: [[-5.5, -1], [1, -2], [14, -2]], r: X2_RUN4 },
    { n: 'Crack Toss Lt', f: 'iForm', t: 'run', c: 4, path: [[-6.5, -3], [-3, -9], [3, -12], [16, -12]], r: X2_RUN4 },
  ],
  'Erhardt-Perkins': [
    { n: 'Spacing', f: 'gunTrips', t: 'pass', drop: 'q', r: ['stick', 'hitch', 'curl', 'hitch', 'flat'] },
    { n: 'Levels', f: 'gunDoubles', t: 'pass', drop: '5', r: ['dig', 'shallow', 'curl', 'dig', 'checkdown'] },
    { n: 'Sluggo Seam', f: 'singleback', t: 'pass', drop: '7', r: ['sluggo', 'seam', 'pp', 'post', 'pp'] },
    { n: 'Duo Lt', f: 'iForm', t: 'run', c: 4, path: [[-5, 0], [1, 1], [14, 1]], r: X2_RUN4 },
    { n: 'Trap', f: 'singleback', t: 'run', c: 4, delay: 0.25, path: [[-6, 0], [1, 0.8], [14, 0.8]], r: X2_RUN4 },
  ],
  'Air Coryell': [
    { n: 'Mills', f: 'singleback', t: 'pass', drop: '7', r: ['post', 'dig', 'pp', 'dig', 'pp'] },
    { n: 'Comeback Go', f: 'gunSpread', t: 'pass', drop: '5', r: ['comeback', 'go', 'go', 'comeback', 'checkdown'] },
    { n: 'PA Bomb', f: 'iForm', t: 'pass', drop: 'pa', r: ['go', 'pp', 'skinny', 'pp', 'pp'] },
    { n: 'Sail Flood', f: 'gunTrips', t: 'pass', drop: '5', r: ['go', 'flat', 'sail', 'go', 'pp'] },
    { n: 'HB Counter', f: 'singleback', t: 'run', c: 4, path: [[-6.5, -1.5], [-5, 1], [2, 3], [16, 3]], r: X2_RUN4 },
  ],
  'Spread RPO': [
    { n: 'Read Option Give', f: 'pistol', t: 'run', c: 4, path: [[-5, 0.5], [1, 2], [14, 2]], r: X2_RUN4 },
    { n: 'Speed Option', f: 'gunDoubles', t: 'run', c: 'QB', path: [[-5, 0], [-3, 4], [2, 10], [16, 11]], r: X2_QB5 },
    { n: 'QB Sweep Lt', f: 'gunSpread', t: 'run', c: 'QB', path: [[-5, 0], [-3, -4], [2, -9], [16, -10]], r: X2_QB5 },
    { n: 'Slant RPO', f: 'gunDoubles', t: 'pass', drop: 'q', r: ['slant', 'slant', 'pp', 'slant', 'pp'] },
    { n: 'Mesh RPO', f: 'gunSpread', t: 'pass', drop: 'q', r: ['corner', 'shallow', 'shallow', 'go', 'pp'] },
  ],
};
const X2_DEF = {
  '4-3 Over': [
    { n: 'Cover 6', fr: '43', cov: 'c6', rush: [] },
    { n: 'Quarters', fr: '43', cov: 'c4', rush: [] },
    { n: 'Will Fire', fr: '43', cov: 'c3', rush: ['LB1'], drop: ['DL1'] },
    { n: 'Safety Blitz', fr: '43', cov: 'c1', rush: ['S1'] },
    { n: 'Cover 2 Invert', fr: '43', cov: 'c2i', rush: [] },
  ],
  '3-4 Odd': [
    { n: 'Cover 6', fr: '34', cov: 'c6', rush: ['LB1', 'LB4'] },
    { n: 'Safety Fire', fr: '34', cov: 'c3', rush: ['S2', 'LB4'] },
    { n: 'Tampa 3-4', fr: '34', cov: 't2', rush: ['LB1', 'LB4'] },
    { n: 'Inside Blitz', fr: '34', cov: 'c1', rush: ['LB2', 'LB3'] },
  ],
  'Tampa 2': [
    { n: 'Cover 2 Invert', fr: '43', cov: 'c2i', rush: [] },
    { n: 'Mike Fire', fr: '43', cov: 'c3', rush: ['LB2'] },
    { n: 'Cover 6', fr: '43', cov: 'c6', rush: [] },
    { n: 'Nickel Cover 6', fr: 'nickel', cov: 'c6', rush: [] },
  ],
  'Nickel 4-2-5': [
    { n: 'Cover 6', fr: 'nickel', cov: 'c6', rush: [] },
    { n: 'Cat Blitz', fr: 'nickel', cov: 'c1', rush: ['CB3', 'LB2'] },
    { n: 'Nickel Zero', fr: 'nickel', cov: 'c0', rush: ['LB1'] },
    { n: 'Invert Sky', fr: 'nickel', cov: 'c2i', rush: [] },
    { n: 'Safety Rotate', fr: 'nickel', cov: 'c3', rush: ['S1'] },
  ],
  '46 Bear': [
    { n: 'Bear Quarters', fr: '46', cov: 'c4', rush: [] },
    { n: 'Bear Tampa', fr: '46', cov: 't2', rush: [] },
    { n: 'Bear Safety Blitz', fr: '46', cov: 'c1', rush: ['S2', 'LB1'] },
    { n: 'Bear Cover 6', fr: '46', cov: 'c6', rush: [] },
  ],
  'Dime 4-1-6': [
    { n: 'Dime Cover 6', fr: 'dime', cov: 'c6', rush: [] },
    { n: 'Dime Fire', fr: 'dime', cov: 'c3', rush: ['CB4'], drop: ['DL4'] },
    { n: 'Dime Cover 1', fr: 'dime', cov: 'c1', rush: [] },
    { n: 'Dime Zero', fr: 'dime', cov: 'c0', rush: ['LB1'] },
  ],
};
for (const k in X2_OFF) if (OFF_PLAYBOOKS[k]) OFF_PLAYBOOKS[k].plays.push(...X2_OFF[k]);
for (const k in X2_DEF) if (DEF_PLAYBOOKS[k]) DEF_PLAYBOOKS[k].plays.push(...X2_DEF[k]);

// ---------------- play-call screen: filters and the coach's pick ----------------
const _x2ShowPlaycall = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  _x2ShowPlaycall.call(GameUI);
  try { x2PlaycallExtras(); } catch (e) { }
};
function x2PlaycallExtras() {
  const pc = $('#pc'), grid = pc && pc.querySelector('.pcgrid'); if (!grid || !M) return;
  const us = userSide(), user = M.T[us], onOff = M.poss === us;
  const pb = onOff ? OFF_PLAYBOOKS[user.offPB].plays : DEF_PLAYBOOKS[user.defPB].plays;
  // coach's pick: worked out once per snap so it doesn't change when the screen redraws
  const key = [M.poss, M.down, Math.round(M.los), Math.round(M.togo), M.qtr, Math.round(M.clock), M.score.home, M.score.away].join('|');
  if (M.xPickKey !== key) {
    M.xPickKey = key; M.xPickI = -1;
    try { const p = onOff ? cpuOffPlay() : cpuDefPlay(); M.xPickI = pb.indexOf(p); } catch (e) { }
  }
  const F = M.xPcF || (M.xPcF = { o: 'all', d: 'all' }), fk = onOff ? 'o' : 'd', cur = F[fk];
  const tabs = onOff ? [['all', 'ALL'], ['run', 'RUN'], ['pass', 'PASS'], ['short', 'QUICK'], ['deep', 'DEEP']] : [['all', 'ALL'], ['zone', 'ZONE'], ['man', 'MAN'], ['blitz', 'BLITZ']];
  grid.insertAdjacentHTML('beforebegin', `<div class="xpcf"><b>SHOW</b>${tabs.map(([k, n]) => `<button class="pchip ${cur === k ? 'on' : ''}" data-act="xPcF" data-k="${k}">${n}</button>`).join('')}
    <span class="muted">${pb.length} plays</span>${M.xPickI >= 0 ? `<span class="xpickb">★ COACH'S PICK: ${esc(pb[M.xPickI].n)}</span>` : ''}</div>`);
  const deep = p => p.t === 'pass' && (p.drop === '7' || p.drop === 'pa' || p.r.some(r => ['go', 'post', 'skinny', 'sluggo', 'corner', 'fade', 'deepOver', 'wheel'].includes(r)));
  const ok = p => {
    if (cur === 'all') return true;
    if (onOff) return cur === 'run' ? p.t === 'run' : cur === 'pass' ? p.t === 'pass' : cur === 'short' ? p.t === 'pass' && p.drop === 'q' : deep(p);
    const c = COVERAGES[p.cov] || {};
    const blitz = (p.rush || []).length > 0 || p.cov === 'c0';
    return cur === 'zone' ? !c.man : cur === 'man' ? !!c.man : blitz;
  };
  grid.querySelectorAll('.pcard[data-i]').forEach(c => {
    const i = +c.dataset.i, p = pb[i]; if (!p) return;
    c.style.display = ok(p) ? '' : 'none';
    if (i === M.xPickI) { c.classList.add('xpick'); c.querySelector('b').insertAdjacentHTML('beforebegin', '<span class="xpickb">★ COACH\'S PICK</span>'); }
  });
}

// ================= CPU SPRINTING =================
// Every player the computer is moving (both teams, except the one you control) turns on the jets
// when it matters: chasing the ball carrier, racing to a pass in the air, or diving on a loose ball.
const _x2SprintTick = sprintTick;
sprintTick = function (e, dt) {
  try { if (M && M.play && M.phase === 'live' && e.side && e !== M.ctrlEnt) x2AiSprint(e); } catch (err) { }
  return _x2SprintTick(e, dt);
};
function x2AiSprint(e) {
  const P = M.play, B = M.ball;
  if (!B || P.over || e.fall || e.eng || e.stun > 0) { e.sprinting = false; return; }
  if (e === B.holder) return; // ball carriers already decide for themselves
  if (e.sprintE != null && e.sprintE < 0.15) { e.sprinting = false; return; }
  let want = false;
  if (B.state === 'held' && B.holder && B.holder.team !== e.team) {
    const h = B.holder, pocket = h === P.qb && h.role === 'qb' && !P.qbRan;
    const d = Math.hypot(h.x - e.x, h.y - e.y);
    want = !pocket && d < 20 && d > 0.8;
  } else if (B.state === 'air') {
    const tx = B.tx != null ? B.tx : B.x, ty = B.ty != null ? B.ty : B.y;
    want = e.pos !== 'OL' && e.pos !== 'DL' && Math.hypot(tx - e.x, ty - e.y) < 12;
  } else if (B.state === 'loose') want = Math.hypot(B.x - e.x, B.y - e.y) < 15;
  e.sprinting = want;
}

// ================= GRAPHICS =================
const x2Fx = () => GSET.fx !== false && M;
// long light shadows (sun by day, four light towers at night) and speed streaks for sprinting players
const _x2DrawPlayer = drawPlayer;
drawPlayer = function (ctx, X, Y, pl, t) {
  if (x2Fx() && M._loop && M.phase !== 'halftime' && pl && pl.col) {
    try {
      const x = Math.round(X), y = Math.round(Y), L = M.light || 'night';
      if (L === 'day') { ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(x + 3, y - 1, 8, 2); ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(x + 10, y - 1, 4, 1); }
      else if (L === 'dusk') { ctx.fillStyle = 'rgba(30,0,40,0.14)'; ctx.fillRect(x - 14, y - 1, 11, 2); ctx.fillStyle = 'rgba(30,0,40,0.08)'; ctx.fillRect(x - 19, y - 1, 5, 1); }
      else { ctx.fillStyle = 'rgba(0,0,10,0.11)'; ctx.fillRect(x - 11, y - 2, 7, 1); ctx.fillRect(x + 5, y - 2, 7, 1); ctx.fillRect(x - 9, y + 1, 6, 1); ctx.fillRect(x + 4, y + 1, 6, 1); }
      const sp = Math.hypot(pl.vx || 0, pl.vy || 0);
      if (pl.sprinting && sp > 4.5 && !pl.fall) {
        const dx = -(pl.vx || 0) / sp, dy = -(pl.vy || 0) / sp;
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        for (let k = 0; k < 3; k++) {
          const ox = x + Math.round(dx * (7 + k * 2)), oy = y - 12 + k * 4 + Math.round(dy * 6);
          ctx.fillRect(ox - (dx < 0 ? 4 : 0), oy, 4 - k, 1);
        }
      }
    } catch (e) { }
  }
  return _x2DrawPlayer(ctx, X, Y, pl, t);
};
// hit sparks and touchdown fireworks: drawn just before the weather so the broadcast camera zooms them too
const X2_SPARK = { 'BIG HIT!': '#ffffff', 'UPENDED!': '#ffd000', 'SACK!': '#ff7040', 'PICKED!': '#7dd8ff', 'STIFF ARM!': '#7dff7d', 'TRUCKED!': '#ffd000' };
const _x2FloatText = floatText;
floatText = function (x, y, txt, col) {
  _x2FloatText(x, y, txt, col);
  try { if (x2Fx() && X2_SPARK[txt] && M.phase !== 'replay') (M.xSparks || (M.xSparks = [])).push({ x, y, t: 0, col: X2_SPARK[txt], seed: Math.random() * 6 }); } catch (e) { }
};
const _x2Hype = hype;
hype = function (side, amt) {
  _x2Hype(side, amt);
  try {
    if (x2Fx() && amt >= 3 && !M.replay) {
      const t = M.T[side].team;
      M.xFw = { t: 0, next: 0, left: side === 'home' ? 9 : 4, cols: [t.c1, t.c2, '#ffd000', '#ffffff'], shells: [], parts: [] };
    }
  } catch (e) { }
};
function x2DrawFx(ctx) {
  const dt = Math.min(0.05, M._rdt || 1 / 60);
  // sparks
  if (M.xSparks && M.xSparks.length) {
    for (const s of M.xSparks) {
      s.t += dt;
      const X = sx(s.x, M.camX), Y = sy(s.y) - 10, k = s.t / 0.45;
      if (s.t < 0.07) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(X - 3, Y - 3, 7, 7); }
      ctx.fillStyle = s.col; ctx.globalAlpha = Math.max(0, 1 - k);
      for (let i = 0; i < 10; i++) {
        const a = s.seed + i / 10 * Math.PI * 2, r = 3 + k * 16;
        ctx.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r * 0.7), i % 3 ? 1 : 2, 1);
      }
      ctx.globalAlpha = 1;
    }
    M.xSparks = M.xSparks.filter(s => s.t < 0.45);
  }
}
// fireworks over the stadium after a touchdown (drawn after the light grade so they glow)
function x2DrawFireworks(ctx) {
  const dt = Math.min(0.05, M._rdt || 1 / 60);
  const F = M.xFw;
  if (F) {
    F.t += dt;
    if (F.left > 0 && F.t >= F.next) {
      F.left--; F.next = F.t + 0.28 + Math.random() * 0.3;
      F.shells.push({ x: 30 + Math.random() * (VIEW_W - 60), y: 110, ty: 12 + Math.random() * 50, t: 0, col: F.cols[Math.floor(Math.random() * F.cols.length)] });
      if (SFX.noise && SFX.on) try { SFX.noise(0.05, 0.04); } catch (e) { }
    }
    for (const s of F.shells) {
      s.t += dt;
      const k = Math.min(1, s.t / 0.45), y = s.y + (s.ty - s.y) * (1 - (1 - k) * (1 - k));
      if (k < 1) { ctx.fillStyle = '#ffe9a0'; ctx.fillRect(Math.round(s.x), Math.round(y), 1, 2); }
      else if (!s.boom) {
        s.boom = true;
        for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, v = 26 + Math.random() * 26; F.parts.push({ x: s.x, y: s.ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 1 + Math.random() * 0.5, col: i % 4 ? s.col : '#ffffff' }); }
      }
    }
    F.shells = F.shells.filter(s => !s.boom);
    for (const p of F.parts) {
      p.t += dt; p.vy += 34 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.col;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.t < 0.25 ? 2 : 1, 1);
    }
    ctx.globalAlpha = 1;
    F.parts = F.parts.filter(p => p.t < p.life);
    if (F.left <= 0 && !F.shells.length && !F.parts.length) M.xFw = null;
  }
}
const _x2DrawWeather = drawWeather;
drawWeather = function (ctx) {
  try { if (x2Fx()) x2DrawFx(ctx); } catch (e) { }
  return _x2DrawWeather(ctx);
};
// stadium glow: light-tower bloom at night, sun glare by day, a low orange sun at dusk
const _x2DrawGrade = drawGrade;
drawGrade = function (ctx) {
  _x2DrawGrade(ctx);
  if (!x2Fx()) return;
  try {
    const L = M.light || 'night';
    const glow = (x, y, r, c) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H); };
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (L === 'night') { glow(VIEW_W * 0.16, -30, 210, 'rgba(255,246,215,0.075)'); glow(VIEW_W * 0.84, -30, 210, 'rgba(255,246,215,0.075)'); glow(VIEW_W / 2, VIEW_H * 0.62, 190, 'rgba(255,250,235,0.03)'); }
    else if (L === 'day') {
      glow(VIEW_W + 20, -40, 280, 'rgba(255,236,185,0.10)');
      ctx.fillStyle = 'rgba(255,240,200,0.022)';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(VIEW_W - 40 - i * 70, 0); ctx.lineTo(VIEW_W - 10 - i * 70, 0); ctx.lineTo(VIEW_W - 150 - i * 110, VIEW_H); ctx.lineTo(VIEW_W - 220 - i * 110, VIEW_H); ctx.closePath(); ctx.fill(); }
    } else glow(-30, -10, 300, 'rgba(255,140,70,0.10)');
    ctx.restore();
  } catch (e) { ctx.restore(); }
  try { x2DrawFireworks(ctx); } catch (e) { ctx.globalAlpha = 1; }
};

// ================= PRESS CONFERENCES: many more questions =================
// a question is [text, answers]; text may use {opp} {star} {qb} {rook} {inj} {next} {n} {us} {them}
// answer effects: mor (whole team morale), pmor (the player the question is about), fans, sec (owner), fire (+ratings next game)
const PRESS_POOL = {
  win: [
    PRESS.win,
    ['You controlled that game against {opp}. Your best performance of the year?', [['We\'re still building. The best is ahead of us.', { mor: 2, sec: 1 }], ['It\'s up there. The guys were locked in.', { mor: 3 }], ['Not even close. We left points out there.', { fire: 1, mor: -1 }]]],
    ['What was the message at halftime today?', [['Keep doing what we\'re doing.', { mor: 2 }], ['Finish. We don\'t let teams hang around.', { fire: 1 }], ['That stays in the locker room.', { sec: 1, fans: -1 }]]],
    ['How do you keep this team from getting complacent after a win like that?', [['We celebrate tonight, then we get back to work.', { mor: 2, sec: 1 }], ['I\'ll be the first one to tell them what we did wrong.', { fire: 1, mor: -1 }], ['This group is too hungry for that.', { mor: 3 }]]],
  ],
  nail: [
    ['That one came down to the wire. How are your nerves?', [['Ha! I aged ten years out there.', { fans: 3 }], ['We practice those moments every week.', { sec: 2, mor: 1 }], ['We shouldn\'t have let it get that close.', { fire: 1, mor: -2 }]]],
    ['Was there a moment you thought this one was slipping away?', [['Never. This group doesn\'t quit.', { mor: 4 }], ['Sure, but the guys made plays when it counted.', { mor: 2, fans: 1 }], ['Honestly? Yes. We have to clean things up.', { fire: 1 }]]],
  ],
  rout: [
    ['You put up {us} points. Any thought of taking your foot off the gas?', [['We play sixty minutes. Every time.', { fire: 1, fans: 2 }], ['We pulled the starters when we could.', { mor: 2, sec: 1 }], ['If they don\'t like it, stop us.', { fans: 5, mor: 1, sec: -2 }]]],
    ['Dominant performance. Is this team a contender?', [['One week at a time.', { sec: 2 }], ['Absolutely. Put us on the list.', { fans: 5, fire: 1 }], ['Ask me in January.', { mor: 1, fans: 1 }]]],
  ],
  loss: [
    PRESS.loss,
    ['The offense struggled today. Is {qb} still your guy?', [['100%. He\'s our quarterback.', { pmor: 8, mor: 1, who: 'qb' }], ['Everybody is being evaluated.', { pmor: -8, sec: 2, fire: 1, who: 'qb' }], ['It\'s not about one player.', { mor: 2 }]]],
    ['Was this a coaching problem or a talent problem?', [['Coaching. I\'ll fix it.', { mor: 3, sec: -2 }], ['We need more talent in this building.', { mor: -4, sec: 1 }], ['Neither. We just got beat.', { fans: -1, mor: 1 }]]],
    ['{opp} seemed to know what was coming. Were you out-schemed?', [['They had a good plan. We\'ll adjust.', { sec: 1 }], ['No. We beat ourselves.', { fire: 1, mor: -1 }], ['I\'m not going to answer that.', { fans: -2 }]]],
  ],
  heart: [
    ['So close. Does a loss like that sting more?', [['It hurts. But we\'ll use it.', { fire: 1, mor: 1 }], ['A loss is a loss.', { sec: 1 }], ['The officials had a say in that one.', { fans: 3, sec: -3 }]]],
    ['One play away. What do you tell the locker room?', [['Hold your heads high.', { mor: 4 }], ['Nobody remembers close losses.', { fire: 1, mor: -2 }], ['Back to work. Monday morning.', { sec: 2 }]]],
  ],
  blowout: [
    PRESS.blowout,
    ['Some fans left at halftime. What do you say to them?', [['I don\'t blame them. We owe them better.', { fans: 4, mor: -1 }], ['Real fans stay.', { fans: -5 }], ['Come back next week. You\'ll see a different team.', { fire: 1, fans: 1 }]]],
  ],
  tie: [
    ['A tie. How does that feel?', [['Like kissing your sister.', { fans: 2 }], ['Better than a loss.', { mor: 1 }], ['We had chances to win it. That bugs me.', { fire: 1 }]]],
  ],
  rival: [PRESS.rival, ['Bragging rights stay in {city}. Anything to say to {opp}\'s fans?', [['Better luck next time!', { fans: 6, sec: -1 }], ['Great rivalry. Lots of respect.', { sec: 2 }], ['Enjoy the drive home.', { fans: 4, mor: 1 }]]]],
  rivalL: [PRESS.rivalL],
  playoff: [PRESS.playoff, ['You\'re moving on. Who do you want next?', [['Doesn\'t matter. Bring anybody.', { fans: 4, fire: 1 }], ['Whoever it is, we\'ll be ready.', { sec: 2 }], ['I\'m enjoying this one first.', { mor: 3 }]]]],
  playoffL: [
    ['Your season is over. What went wrong?', [['We\'ll be back stronger.', { fans: 3, sec: 1 }], ['I\'m proud of this group.', { mor: 4 }], ['We need upgrades this offseason.', { sec: 2, mor: -3 }]]],
    ['Is this roster good enough to win it all?', [['Yes. We\'re close.', { mor: 3, fans: 1 }], ['Not yet. There\'s work to do.', { sec: 3, mor: -2 }], ['Ask me after the draft.', { sec: 1 }]]],
  ],
  champ: [PRESS.champ, ['How will you celebrate tonight?', [['With my family and this team.', { mor: 4 }], ['Parade. Downtown. Everybody\'s invited!', { fans: 8 }], ['I\'ll be watching film by Tuesday.', { sec: 4 }]]]],
  // situational second questions
  streakW: [['That\'s {n} straight wins. What\'s driving the streak?', [['Chemistry. These guys love each other.', { mor: 4 }], ['Preparation. We out-work everyone.', { sec: 2, fire: 1 }], ['Don\'t jinx it!', { fans: 3 }]]]],
  streakL: [['That\'s {n} losses in a row. Is your job safe?', [['That\'s up to the owner. I\'m focused on football.', { sec: 1 }], ['We\'ll turn it around. I promise you that.', { fans: 2, fire: 1 }], ['If we keep losing, I shouldn\'t be here.', { sec: 3, mor: -2 }]]]],
  hotseat: [['Reports say ownership is losing patience. Your response?', [['I have the owner\'s full support.', { sec: -2, fans: 1 }], ['Results will speak for themselves.', { sec: 3 }], ['I don\'t read the reports.', { mor: 1 }]]]],
  star: [['{star} was all over the field. How valuable is he to this team?', [['He\'s the heartbeat of this team.', { pmor: 8, mor: -1, who: 'star' }], ['He was great, but this is a team.', { mor: 3 }], ['That\'s what we pay him for.', { pmor: -4, sec: 2, who: 'star' }]]]],
  rookie: [['{rook} is getting a lot of attention. Is he ready for a bigger role?', [['He\'s earned it. More snaps are coming.', { pmor: 10, mor: -1, who: 'rook' }], ['He still has a lot to learn.', { pmor: -5, sec: 1, who: 'rook' }], ['We\'ll bring him along slowly.', { pmor: 2, who: 'rook' }]]]],
  injury: [['How big a loss is {inj} for this team?', [['Next man up. No excuses.', { mor: 2, fire: 1 }], ['Huge. You can\'t replace a guy like that.', { pmor: 6, mor: -2, who: 'inj' }], ['We\'ll be fine.', { sec: 1 }]]]],
  qb: [['How would you grade {qb}\'s season so far?', [['A-plus. He\'s playing great football.', { pmor: 6, who: 'qb' }], ['Solid, but there\'s another level.', { pmor: -2, sec: 1, who: 'qb' }], ['Incomplete. Ask me at the end of the year.', {}]]]],
  trade: [['Any truth to the trade rumors around your team?', [['We\'re always looking to get better.', { sec: 2, mor: -2 }], ['I love this roster. No changes.', { mor: 4 }], ['No comment.', { fans: -1 }]]]],
  fans: [['The {city} crowd was loud today. Message for the fans?', [['You\'re the best fans in the league!', { fans: 5 }], ['We feed off that energy every week.', { fans: 3, mor: 1 }], ['Be even louder next week!', { fans: 4, fire: 1 }]]]],
  next: [
    PRESS.next,
    ['Next up is {next}. What worries you about them?', [['Nothing. Let them worry about us.', { fans: 3, fire: 1 }], ['They\'re well coached. We have to be sharp.', { sec: 2 }], ['Their pass rush. We\'ll need to protect.', { mor: 1 }]]],
    ['Anything you want to say to {next} before next week?', [['See you on Sunday.', { fans: 4, fire: 1 }], ['Lots of respect for that team.', { sec: 1, mor: 1 }], ['Nope.', {}]]],
  ],
};
function x2PressCtx(info) {
  const L = LEAGUE, t = userTeam(), ro = t.roster.filter(p => !p.onPS);
  const by = (f) => ro.filter(f).sort((a, b) => b.ovr - a.ovr)[0] || null;
  const qb = by(p => p.pos === 'QB' && !p.inj), star = by(p => !p.inj && p.pos !== 'K' && p.pos !== 'P');
  const rook = ro.filter(p => (p.rookie || p.exp === 0) && !p.inj).sort((a, b) => b.ovr - a.ovr)[0] || null;
  const inj = ro.filter(p => p.inj && p.inj.wk >= 2).sort((a, b) => b.ovr - a.ovr)[0] || null;
  let next = null;
  try {
    if (L.phase === 'regular') { for (let w = L.week; w <= 18 && !next; w++) { const g = gameForTeam(w, L.user); if (g && !g.played) next = L.teams[g.h === L.user ? g.a : g.h]; } }
  } catch (e) { }
  // current streak from the schedule
  let n = 0, kind = '';
  try {
    for (let w = 18; w >= 1; w--) {
      const g = gameForTeam(w, L.user); if (!g || !g.played) continue;
      const us = g.h === L.user ? g.hs : g.as, th = g.h === L.user ? g.as : g.hs, r = us > th ? 'W' : us < th ? 'L' : 'T';
      if (!kind) kind = r; if (r !== kind) break; n++;
    }
  } catch (e) { }
  return { t, qb, star, rook: rook && rook.ovr >= 60 ? rook : null, inj: inj && inj.ovr >= 70 ? inj : null, next, streak: { n, kind }, sec: L.owner ? L.owner.sec : 60, info };
}
function x2Fill(s, C) {
  const nm = p => p ? `${p.pos} ${pname(p)}` : 'him';
  return s.replace(/\{(\w+)\}/g, (m, k) => ({ opp: C.info.opp ? C.info.opp.city : 'them', star: nm(C.star), qb: C.qb ? pname(C.qb) : 'your quarterback', rook: nm(C.rook), inj: nm(C.inj), next: C.next ? `${C.next.city} ${C.next.name}` : 'next week\'s opponent', n: C.streak.n, us: C.info.us, them: C.info.them, city: C.t.city }[k] ?? m));
}
xPress = function (info) {
  if (!window.LEAGUE) return;
  const C = x2PressCtx(info), won = info.us > info.them, d = info.us - info.them;
  const lost = d < 0, tie = d === 0;
  let k1 = info.title && won ? 'champ' : info.playoff && lost ? 'playoffL' : info.rivalry && won ? 'rival' : info.rivalry && lost ? 'rivalL'
    : info.playoff && won ? 'playoff' : tie ? 'tie' : won ? (d >= 21 ? 'rout' : d <= 3 ? 'nail' : 'win') : d <= -21 ? 'blowout' : d >= -3 ? 'heart' : 'loss';
  // a second, situational question
  const opts = [];
  if (C.streak.kind === 'W' && C.streak.n >= 3) opts.push('streakW', 'streakW');
  if (C.streak.kind === 'L' && C.streak.n >= 3) opts.push('streakL', 'streakL');
  if (C.sec < 35 && lost) opts.push('hotseat', 'hotseat');
  if (C.star && won) opts.push('star');
  if (C.rook) opts.push('rookie');
  if (C.inj) opts.push('injury');
  if (C.qb) opts.push('qb');
  opts.push('trade', 'fans');
  const k2 = pick(opts);
  const keys = [k1, k2];
  if (!(info.title && won) && !(info.playoff && lost) && C.next) keys.push('next');
  const qs = keys.map(k => { const q = pick(PRESS_POOL[k] || [PRESS.next]); return { q: x2Fill(q[0], C), ans: q[1].map(([a, fx]) => [x2Fill(a, C), fx]) }; });
  window._xPress = { qs, i: 0, sum: { mor: 0, fans: 0, sec: 0, fire: 0 }, pm: [], info, C };
  xPressShow();
};
xPressShow = function () {
  const P = window._xPress, Q = P.qs[P.i];
  modal(`<div class="xpress"><h2>PRESS CONFERENCE</h2><p class="small muted">${P.info.us}-${P.info.them} ${P.info.us > P.info.them ? 'win' : P.info.us < P.info.them ? 'loss' : 'tie'} vs ${esc(P.info.opp.city)}${P.info.sim ? ' (simulated)' : ''} · question ${P.i + 1} of ${P.qs.length}</p>
    <q>${esc(Q.q)}</q>${Q.ans.map(([a], i) => `<button class="fopt" data-act="xPressA" data-i="${i}"><b>“${esc(a)}”</b></button>`).join('')}
    <div class="center"><button class="btn sm" data-act="xPressSkip">SKIP THE PRESSER</button></div></div>`);
};
xPressAnswer = function (i) {
  const P = window._xPress, fx = P.qs[P.i].ans[i][1];
  for (const k of ['mor', 'fans', 'sec', 'fire']) if (fx[k]) P.sum[k] += fx[k];
  if (fx.pmor && fx.who && P.C[fx.who]) P.pm.push([P.C[fx.who], fx.pmor]);
  P.i++;
  if (P.i < P.qs.length) return xPressShow();
  const L = LEAGUE, t = userTeam(), S = P.sum;
  if (S.mor) for (const p of t.roster) { ensureMor(p); p.mor = xClamp(p.mor + S.mor, 0, 100); }
  for (const [p, v] of P.pm) { ensureMor(p); p.mor = xClamp(p.mor + v, 0, 100); }
  if (S.fans && t.fans != null) t.fans = xClamp(t.fans + S.fans, 0, 100);
  if (S.sec && L.owner) L.owner.sec = xClamp(L.owner.sec + S.sec, 0, 100);
  if (S.fire) t._fire = 1;
  saveLeague(); Hub.render();
  const fx2 = [S.mor ? `Team morale ${S.mor > 0 ? '+' : ''}${S.mor}` : '', ...P.pm.map(([p, v]) => `${p.pos} ${pname(p)} morale ${v > 0 ? '+' : ''}${v}`), S.fans ? `Fans ${S.fans > 0 ? '+' : ''}${S.fans}` : '', S.sec ? `Owner ${S.sec > 0 ? '+' : ''}${S.sec}` : '', S.fire ? 'Team fired up for next game' : ''].filter(Boolean);
  modal(`<div class="xpress"><h2>THAT'S A WRAP</h2><p>${fx2.length ? fx2.map(esc).join(' · ') : 'Nothing you said made waves.'}</p><div class="center"><button class="btn" data-act="closeModal">BACK TO THE OFFICE</button></div></div>`);
};

// ================= TEAM VIEWER + PRO SCOUTING =================
const PRO_MAX = 20, PRO_COST = 2;
const X2_START = { QB: 1, RB: 1, WR: 3, TE: 1, OL: 5, DL: 4, LB: 3, CB: 3, S: 2, K: 1, P: 1 };
function x2Pro() { const L = LEAGUE; if (!L.xPro) L.xPro = { pts: PRO_MAX, seen: {} }; return L.xPro; }
function x2OtherIds() {
  const L = LEAGUE, s = new Set();
  for (const t of L.teams) {
    if (t.id === L.user) continue;
    for (const p of t.roster) s.add(String(p.id));
    try { for (const p of psOf(t)) s.add(String(p.id)); for (const p of irOf(t)) s.add(String(p.id)); } catch (e) { }
  }
  for (const p of L.fa || []) s.add(String(p.id));
  return s;
}
function x2Hidden(id, others) {
  if (!window.LEAGUE) return false;
  if (x2Pro().seen[id]) return false;
  return (others || x2OtherIds()).has(String(id));
}
function x2PotCell(p) {
  return `<span class="xpot" data-act="xScoutPro" data-id="${p.id}" title="Scout him to see his potential (${PRO_COST} pro scouting points)">? SCOUT</span>`;
}
// hide potential in any table with a POT column, for players who aren't yours and haven't been scouted
function x2MaskPots(root) {
  if (!root || !window.LEAGUE) return;
  const others = x2OtherIds();
  root.querySelectorAll('table').forEach(tb => {
    const head = tb.querySelector('tr'); if (!head) return;
    const idx = Array.from(head.children).findIndex(c => c.tagName === 'TH' && c.textContent.trim() === 'POT');
    if (idx < 0) return;
    tb.querySelectorAll('tr').forEach(tr => {
      if (tr === head || tr.children.length <= idx) return;
      const q = tr.querySelector('[data-qid]'), d = tr.querySelector('[data-id]');
      const id = q ? q.dataset.qid : d ? d.dataset.id : tr.dataset.id; if (id == null) return;
      if (!x2Hidden(id, others)) return;
      const c = tr.children[idx]; c.className = ''; c.innerHTML = `<span class="xpot" data-act="xScoutPro" data-id="${esc(id)}">?</span>`;
    });
  });
}
function x2ScoutPro(id) {
  const L = LEAGUE; if (!L) return;
  const X = x2Pro(), f = findPlayer(+id) || findPlayer(id), p = f ? f.p : (L.fa || []).find(x => String(x.id) === String(id));
  if (!p) return;
  if (X.seen[p.id]) return;
  if (X.pts < PRO_COST) { toast(`Out of pro scouting points (${X.pts} left). They refill every season.`, true); return; }
  X.pts -= PRO_COST; X.seen[p.id] = 1; saveLeague();
  toast(`SCOUTED: ${p.pos} ${pname(p)} · POTENTIAL ${p.pot} · ${X.pts} pts left`);
}
// remember what the modal shows so it can be refreshed after scouting
window._x2Kind = null;
const _x2Modal = modal;
modal = function (html, wide) {
  _x2Modal(html, wide);
  window._x2Kind = null;
  try { if (window.LEAGUE) x2MaskPots($('#modal')); } catch (e) { }
};
const _x2PlayerModal = playerModal;
playerModal = function (id) {
  const prev = window._x2Kind, tv = window._x2TV;
  _x2PlayerModal(id);
  window._x2Kind = { k: 'player', id, back: prev && (prev.k === 'team' || (prev.k === 'player' && prev.back)) ? tv : null };
  try {
    const m = $('#modal'), f = findPlayer(id);
    if (f && x2Hidden(id)) {
      const el = Array.from(m.querySelectorAll('p.small')).find(e => e.textContent.trim().startsWith('POTENTIAL'));
      const X = x2Pro();
      if (el) el.innerHTML = `POTENTIAL <b>?</b> <button class="btn xs" data-act="xScoutPro" data-id="${f.p.id}" ${X.pts < PRO_COST ? 'disabled' : ''}>SCOUT HIM (${PRO_COST} PTS · ${X.pts} LEFT)</button>`;
    } else if (f && f.t && f.t.id !== LEAGUE.user) {
      const el = Array.from(m.querySelectorAll('p.small')).find(e => e.textContent.trim().startsWith('POTENTIAL'));
      if (el) el.insertAdjacentHTML('beforeend', ' <span class="xscout">· SCOUTED</span>');
    }
    if (window._x2Kind.back) {
      const h = m.querySelector('h2'); if (h) h.insertAdjacentHTML('beforebegin', `<button class="btn xs" data-act="xTeamBack">◀ BACK TO ${esc(window._x2Kind.back.team.abbr)}</button>`);
    }
  } catch (e) { }
};
const _x2Propose = proposeModal;
proposeModal = function (tid, qid) {
  _x2Propose(tid, qid);
  try { if (x2Hidden(qid)) { const p = $('#modal p'); if (p) p.innerHTML = p.innerHTML.replace(/POT \d+/, 'POT ?'); } } catch (e) { }
};
const _x2HubRender = Hub.render;
Hub.render = function () {
  _x2HubRender.apply(this, arguments);
  try {
    const body = $('#hubBody'); x2MaskPots(body);
    if (this.tab === 'fa' || this.tab === 'trade') {
      body.querySelectorAll('[data-act="sort"][data-k="pot"]').forEach(b => b.remove());
      body.querySelectorAll('[data-f="pot"]').forEach(b => { const g = b.closest('.fgroup'); if (g) g.remove(); });
    }
  } catch (e) { }
};
// team chips everywhere become links to that team's page
const _x2TeamChip = teamChip;
teamChip = function (t, big) {
  const h = _x2TeamChip(t, big);
  return t && t.id != null ? h.replace('<span class="chip', `<span data-xteam="${t.id}" title="View team" class="chip`) : h;
};
function x2TeamView(team, mode) {
  const L = window.LEAGUE, lg = mode === 'league' && L;
  const V = window._x2TV = Object.assign({ f: 'ALL' }, window._x2TV && window._x2TV.team === team ? window._x2TV : {}, { team, mode });
  const r = teamRatings(team), you = lg && team.id !== L.user ? teamRatings(userTeam()) : null;
  const card = (k, v, yv) => `<div><small>${k}</small><b class="${ovrCls(v)}">${Math.round(v)}</b>${yv != null ? `<small>YOU ${Math.round(yv)}</small>` : ''}</div>`;
  const others = lg ? x2OtherIds() : null, X = lg ? x2Pro() : null;
  const groups = { ALL: POS_LIST, OFF: ['QB', 'RB', 'WR', 'TE', 'OL'], DEF: ['DL', 'LB', 'CB', 'S'], ST: ['K', 'P'] };
  let rows = '';
  for (const pos of groups[V.f] || POS_LIST) {
    const list = depth(team, pos);
    list.forEach((p, i) => {
      const st = i < (X2_START[pos] || 1);
      const hid = lg && x2Hidden(p.id, others);
      const pot = !lg ? '' : `<td>${hid ? x2PotCell(p) : `<span class="${ovrCls(p.pot)}">${p.pot}</span>`}</td>`;
      rows += `<tr class="${st ? 'xst' : ''}"><td>${pos}${st ? ' ★' : ''}</td><td ${lg ? `class="link" data-act="player" data-id="${p.id}"` : ''}>${esc(p.fn)} ${esc(p.ln)}${p.inj ? ' <span class="badge r">INJ</span>' : ''}</td><td>${p.age}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td>${pot}
        <td class="small">${KEY_ATTRS[p.pos].map(k => `${k.toUpperCase()} ${p.a[k]}`).join(' · ')}</td>${lg ? `<td class="small">${p.contract ? `${money(p.contract.sal)} × ${p.contract.yrs}` : ''}</td>` : ''}</tr>`;
    });
  }
  const co = ['HC', 'OC', 'DC'].map(k => team.coaches && team.coaches[k] ? `${k} ${esc(team.coaches[k].fn)} ${esc(team.coaches[k].ln)} (${team.coaches[k].ovr})` : '').filter(Boolean).join(' · ');
  const mine = lg && team.id === L.user;
  _x2Modal(`<div class="xtv-head">${teamChip(team, true)}<div><h2>${esc(team.city)} ${esc(team.name)}${mine ? ' <span class="badge g">YOUR TEAM</span>' : ''}</h2>
      <p class="small">${lg ? `${record(team)} · PF ${team.pf} · PA ${team.pa} · ${esc(CONFS[team.conf] || '')} ${esc(DIVS[team.div] || '')}${team.streak ? ' · STREAK ' + esc(team.streak) : ''}<br>` : ''}${co || ''}<br>OFFENSE: ${esc(team.offPB)} · DEFENSE: ${esc(team.defPB)}</p></div></div>
    <div class="xtv-rate">${card('OVR', r.ovr, you && you.ovr)}${card('OFFENSE', r.off, you && you.off)}${card('DEFENSE', r.def, you && you.def)}${card('PASSING', r.pass, you && you.pass)}${card('RUSHING', r.run, you && you.run)}${card('PASS D', r.pdef, you && you.pdef)}${card('RUN D', r.rdef, you && you.rdef)}${card('KICKING', r.kick, you && you.kick)}</div>
    ${lg && !mine ? `<p class="small xscout">PRO SCOUTING: <b>${X.pts}/${PRO_MAX}</b> points left this season · ${PRO_COST} per player · scouting reveals a player's potential for good. Your own players are always fully known.</p>` : ''}
    <div class="filters">${Object.keys(groups).map(k => `<button class="pchip ${V.f === k ? 'on' : ''}" data-act="xTvF" data-k="${k}">${k}</button>`).join('')}<span class="muted">★ = starter</span></div>
    <table class="tbl rows xtv-tbl"><tr><th>POS</th><th>NAME</th><th>AGE</th><th>OVR</th>${lg ? '<th>POT</th>' : ''}<th>KEY RATINGS</th>${lg ? '<th>CONTRACT</th>' : ''}</tr>${rows}</table>
    <div class="center">${mode === 'ex' ? '<button class="btn" data-act="xBrowse">◀ ALL TEAMS</button>' : ''}<button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
  window._x2Kind = { k: 'team' };
}
function x2RefreshAfterScout(fromModal) {
  const K = window._x2Kind;
  if (fromModal && K && K.k === 'team' && window._x2TV) x2TeamView(window._x2TV.team, window._x2TV.mode);
  else if (fromModal && K && K.k === 'player') { const back = K.back; playerModal(K.id); if (back) window._x2Kind.back = back; }
  else if (window.LEAGUE && xOn('#hub')) Hub.render();
}
// pro scouting points refill every season
const _x2StartNewSeason = startNewSeason;
startNewSeason = function () {
  const r = _x2StartNewSeason.apply(this, arguments);
  try { x2Pro().pts = PRO_MAX; } catch (e) { }
  return r;
};
// franchise home: who's next, one click to scout them
const _x2RHome = Hub.r_home;
Hub.r_home = function () {
  let html = _x2RHome.call(Hub);
  try {
    const L = LEAGUE; let o = null;
    if (L.phase === 'regular') { const g = gameForTeam(L.week, L.user); if (g && !g.played) o = L.teams[g.h === L.user ? g.a : g.h]; }
    else if (L.phase === 'playoffs') { const g = userPlayoffGame(); if (g) o = L.teams[g.h === L.user ? g.a : g.h]; }
    if (o) {
      const r = teamRatings(o), me = teamRatings(userTeam());
      html = `<div class="panel"><h3>NEXT OPPONENT</h3><p>${teamChip(o)} <b>${esc(o.city)} ${esc(o.name)}</b> (${record(o)}) · OVR <b class="${ovrCls(r.ovr)}">${r.ovr}</b> · OFF ${r.off} · DEF ${r.def} <span class="muted">vs your ${me.ovr} / ${me.off} / ${me.def}</span>
        <button class="btn xs" data-act="xTeam" data-id="${o.id}">SCOUT THEIR ROSTER</button></p><p class="small muted">Tip: click any team's logo anywhere in the league (standings, schedule, trades) to see its ratings and players.</p></div>` + html;
    }
  } catch (e) { }
  return html;
};
const _x2RStand = Hub.r_standings;
Hub.r_standings = function () { return `<p class="small muted">Click a team to see its ratings, coaches and full roster.</p>` + _x2RStand.call(Hub); };

// ================= TEAM BROWSER (title screen) =================
function x2Browse() {
  const teams = xExTeams().slice().map(t => ({ t, r: teamRatings(t) })).sort((a, b) => b.r.ovr - a.r.ovr);
  window._x2TV = null;
  _x2Modal(`<h2>TEAM BROWSER</h2><p class="small muted">All 32 teams ranked by overall rating, as they line up for exhibition, quick play and the daily challenge. Pick one to see its ratings and roster.</p>
    <div class="xbrowse">${teams.map(({ t, r }, i) => `<button class="btn" data-act="xTeamEx" data-id="${t.id}">${i + 1}. ${teamChip(t)} <span>${esc(t.city)} ${esc(t.name)}<br><small>OVR <b class="${ovrCls(r.ovr)}">${r.ovr}</b> · OFF ${r.off} · DEF ${r.def}</small></span></button>`).join('')}</div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
  window._x2Kind = { k: 'browse' };
}

// ================= SCENARIOS (title screen) =================
const XK_SCEN = 'pixelGridiron.scen';
const SCEN = [
  { id: 'drive', n: 'THE DRIVE', d: 'Down 4 with 2:00 left. 80 yards for the win.', side: 'off', us: 17, them: 21, clock: 120, los: 20, to: 2 },
  { id: 'gasp', n: 'LAST GASP', d: 'Down 6, 0:24 left at their 45. One timeout.', side: 'off', us: 21, them: 27, clock: 24, los: 55, to: 1 },
  { id: 'stand', n: 'GOAL-LINE STAND', d: 'Up 4, 1:30 left. They have 1st & goal at your 8.', side: 'def', us: 24, them: 20, clock: 90, los: 92, togo: 8, to: 3 },
  { id: 'two', n: 'TWO-SCORE GAME', d: 'Down 10 with 4:00 left at your 25. You need two scores.', side: 'off', us: 13, them: 23, clock: 240, los: 25, to: 3 },
  { id: 'clock', n: 'KILL THE CLOCK', d: 'Up 3 with 4:30 left. Burn the clock and don\'t give it back.', side: 'off', us: 20, them: 17, clock: 270, los: 30, to: 3, light: 'day' },
  { id: 'fourth', n: '4TH & GOAL', d: 'Down 5, 0:06 left. 4th & goal from the 4. One play.', side: 'off', us: 23, them: 28, clock: 6, los: 96, down: 4, togo: 4, to: 0 },
  { id: 'stop', n: 'GET IT BACK', d: 'Down 3, 3:00 left. They have it at their 30. Get a stop, then win it.', side: 'def', us: 17, them: 20, clock: 180, los: 30, to: 3, light: 'dusk' },
  { id: 'snow', n: 'SNOW GLOBE', d: 'Tied 10-10 in a blizzard. 5:00 left at your 35.', side: 'off', us: 10, them: 10, clock: 300, los: 35, to: 3, wx: 'snow' },
  { id: 'miracle', n: 'MIRACLE AT MIDNIGHT', d: 'Down 17 with 7:00 left. Nobody believes you can do it.', side: 'off', us: 7, them: 24, clock: 420, los: 25, to: 3 },
];
const X2_STARS = { rookie: 1, pro: 2, allpro: 3, hof: 3 };
function x2Stars(n) { return `<span class="xstars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`; }
function x2ScenModal() {
  const got = xLoad(XK_SCEN, {}), teams = xExTeams(), tot = SCEN.reduce((a, s) => a + (got[s.id] || 0), 0);
  const last = window._x2ScLast;
  _x2Modal(`<h2>SCENARIOS</h2><p class="small muted">Jump into the last minutes of a game with everything on the line. Win to earn stars: ★ on Rookie, ★★ on Pro, ★★★ on All-Pro or Hall of Fame (change difficulty in SETTINGS). Total: <b>${tot}/${SCEN.length * 3}</b> stars.</p>
    <label>Your team</label><select id="xScT"><option value="-1">Random team</option>${teams.map(t => `<option value="${t.id}" ${last && last.tid === t.id ? 'selected' : ''}>${esc(t.city + ' ' + t.name)}</option>`).join('')}</select>
    <div class="xscen">${SCEN.map((s, i) => `<button class="fopt" data-act="xScGo" data-i="${i}"><b>${esc(s.n)} ${x2Stars(got[s.id] || 0)}</b><small>${esc(s.d)}</small><small class="muted">${s.side === 'off' ? 'You have the ball' : 'You start on defense'}${s.wx ? ' · ' + esc(WX[s.wx].n) : ''}</small></button>`).join('')}</div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
function x2StartScenario(i, tid) {
  const teams = xExTeams(), S = SCEN[i]; if (!S) return;
  const u = tid >= 0 && teams[tid] ? teams[tid] : pick(teams);
  const ur = teamRatings(u).ovr;
  let pool = teams.filter(t => t !== u && teamRatings(t).ovr >= ur - 1); if (!pool.length) pool = teams.filter(t => t !== u);
  const o = pick(pool);
  window._x2ScLast = { i, tid: tid >= 0 ? u.id : -1 };
  closeModal(); window.LEAGUE = null; SFX.init();
  startMatch({ home: u, away: o, userSide: 'home', qlen: 180, difficulty: 0, exhibition: true, scenario: S, light: S.light || 'night',
    weather: { k: S.wx || 'clear', wind: S.wx === 'snow' ? 9 : 3, dir: 1 },
    homeOff: u.offPB, homeDef: u.defPB, awayOff: o.offPB, awayDef: o.defPB, onEnd: () => showTitle() });
}
function x2ScenSetup() {
  const S = M.opts.scenario, us = userSide(), them = other(us);
  M.score[us] = S.us; M.score[them] = S.them; M.lastSc = { home: M.score.home, away: M.score.away };
  M.qs.home[0] = M.score.home; M.qs.away[0] = M.score.away;
  M.qtr = S.qtr || 4; M.clock = S.clock; M.poss = S.side === 'off' ? us : them;
  M.los = S.los; M.down = S.down || 1; M.togo = Math.min(S.togo || 10, 100 - S.los); M.ballY = MID_Y;
  M.T[us].to = S.to != null ? S.to : 3; M.T[them].to = 3; M.twoPt = null; M.hurry = false; M.lastRunoff = 0;
  M.xMaxDef = Math.max(0, S.them - S.us);
}
const _x2KickoffTo = kickoffTo;
kickoffTo = function (side, sub, from) {
  if (M && M.opts && M.opts.scenario && !M.xScSet) {
    M.xScSet = true;
    const S = M.opts.scenario;
    queueBanner(S.n, S.d.toUpperCase(), 2.6, '#ffd000');
    queueBanner(null, null, 0, null, () => { x2ScenSetup(); toPlaycall(); });
    return;
  }
  return _x2KickoffTo(side, sub, from);
};
const _x2EndGame = endGame;
endGame = function () {
  if (M && M.opts && M.opts.scenario && !M._xEnded) {
    M._xEnded = true; // scenarios don't count toward the career record (they start with a made-up score)
    const us = userSide(), won = M.score[us] > M.score[other(us)];
    const S = M.opts.scenario, got = xLoad(XK_SCEN, {}), stars = won ? (X2_STARS[GSET.diff] || 2) : 0;
    M.xScStars = stars; M.xScBest = Math.max(stars, got[S.id] || 0); M.xScNew = stars > (got[S.id] || 0);
    if (M.xScNew) { got[S.id] = stars; xSave(XK_SCEN, got); }
    if (won) {
      xUnlock('scen1');
      if (stars >= 3) xUnlock('scen3');
      if (SCEN.every(s => (got[s.id] || 0) > 0)) xUnlock('scenAll');
    }
  }
  return _x2EndGame.apply(this, arguments);
};
ACHS.push(['scen1', 'CLUTCH', 'Win any scenario'], ['scen3', 'ICE IN THE VEINS', 'Win a scenario on All-Pro'], ['scenAll', 'SITUATIONAL MASTER', 'Win every scenario']);
for (const a of ACHS) ACH_N[a[0]] = a;
const _x2RefreshFinal = xRefreshFinal;
xRefreshFinal = function () {
  _x2RefreshFinal();
  try {
    if (!M || !M.opts.scenario) return;
    const box = $('#final .mbox'); if (!box) return;
    const lead = box.querySelector('.leaders') || box.querySelector('h2');
    const S = M.opts.scenario;
    if (lead && !box.querySelector('.xscres')) lead.insertAdjacentHTML('beforebegin', `<p class="xextra xscres ${M.xScStars ? 'pos' : 'neg'}">SCENARIO · ${esc(S.n)}: ${M.xScStars ? `COMPLETE! ${x2Stars(M.xScStars)}${M.xScNew ? ' NEW BEST' : ''}` : 'NOT THIS TIME.'}</p>`);
    const btns = box.querySelector('.center');
    if (btns && !btns.querySelector('[data-act="xScRetry"]')) {
      btns.insertAdjacentHTML('afterbegin', '<button class="btn xextra" data-act="xScRetry">↻ TRY AGAIN</button>');
      const nb = btns.querySelector('[data-act="finishGame"]'); if (nb) nb.textContent = 'DONE';
    }
  } catch (e) { }
};

// ---------------- title screen: new menu row, tips ----------------
(function () {
  const rows = document.querySelectorAll('#title .menu2');
  const last = rows[rows.length - 1];
  if (last) last.insertAdjacentHTML('afterend', '<div class="menu2"><button class="btn" data-act="xScen">SCENARIOS</button><button class="btn" data-act="xBrowse">TEAM BROWSER</button></div>');
  TIPS.push(
    'TIP: SCENARIOS drop you into the final minutes of a big game. Earn up to 3 stars each.',
    'TIP: Filter the play-call screen by RUN, PASS, QUICK or DEEP. The gold card is your coach\'s pick.',
    'TIP: In franchise mode, click any team logo to see its ratings and roster.',
    'TIP: Spend pro scouting points to learn another team\'s player potential before you trade for him.',
    'TIP: CPU players sprint too now. Hit the jets before the pursuit closes in.',
  );
  x2Crt();
})();

// ---------------- help ----------------
const _x2ShowHelp = showHelp;
showHelp = function () {
  _x2ShowHelp();
  const h = $('#modal .help'); if (!h) return;
  h.insertAdjacentHTML('afterbegin', `<h3>LATEST UPDATE</h3>
  <p><b>Scenarios:</b> nine late-game situations (The Drive, Goal-Line Stand, 4th & Goal, Miracle at Midnight and more). Win for stars: one on Rookie, two on Pro, three on All-Pro.</p>
  <p><b>Team Browser:</b> see every team's ratings and roster from the title screen. In franchise mode, click any team logo (standings, schedule, trades) to open its page. Other teams' player potential is hidden until you spend <b>pro scouting points</b> (20 per season, 2 per player).</p>
  <p><b>Playbooks:</b> every playbook has 4-6 new plays, plus Cover 6 and Cover 2 Invert. Filter the play-call screen by run/pass/quick/deep or zone/man/blitz. The gold card is the COACH'S PICK for the situation.</p>
  <p><b>CPU sprint:</b> computer players now sprint when chasing the ball carrier, racing to a pass or diving on a fumble, just like you can.</p>
  <p><b>Press conferences:</b> dozens of new questions about streaks, your QB, your star, rookies, injuries, rumors and next week's opponent. Some answers change one player's morale.</p>
  <p><b>Graphics:</b> light-tower shadows, sprint streaks, hit sparks, touchdown fireworks and stadium glow (SETTINGS · EXTRA EFFECTS), plus an optional CRT FILTER.</p>`);
};

// ---------------- clicks ----------------
document.addEventListener('click', ev => {
  // team logos open the team page (capture phase, so the row underneath doesn't also react)
  const chip = ev.target.closest('[data-xteam]');
  let tid = chip ? +chip.dataset.xteam : null;
  if (tid == null && window.LEAGUE && xOn('#hub') && !xOn('#modal') && (Hub.tab === 'standings' || Hub.tab === 'schedule')) {
    const tr = ev.target.closest('#hubBody tr'); const c = tr && tr.querySelector('[data-xteam]'); if (c && !ev.target.closest('[data-act]')) tid = +c.dataset.xteam;
  }
  if (tid != null && !isNaN(tid)) {
    const K = window._x2Kind, inEx = xOn('#modal') && K && (K.k === 'browse' || (K.k === 'team' && window._x2TV && window._x2TV.mode === 'ex'));
    if (inEx && xExTeams()[tid]) { ev.stopPropagation(); ev.preventDefault(); x2TeamView(xExTeams()[tid], 'ex'); return; }
    if (window.LEAGUE && LEAGUE.teams[tid] && xOn('#hub')) { ev.stopPropagation(); ev.preventDefault(); x2TeamView(LEAGUE.teams[tid], 'league'); return; }
  }
  const el = ev.target.closest('[data-act]'); if (!el) return;
  const d = el.dataset;
  switch (d.act) {
    case 'xPcF': if (M && M.xPcF) { M.xPcF[M.poss === userSide() ? 'o' : 'd'] = d.k; GameUI.showPlaycall(); } break;
    case 'xScoutPro': ev.stopPropagation(); x2ScoutPro(d.id); x2RefreshAfterScout(!!el.closest('#modal')); break;
    case 'xTeam': if (window.LEAGUE && LEAGUE.teams[+d.id]) x2TeamView(LEAGUE.teams[+d.id], 'league'); break;
    case 'xTeamEx': x2TeamView(xExTeams()[+d.id], 'ex'); break;
    case 'xTeamBack': if (window._x2TV) x2TeamView(window._x2TV.team, window._x2TV.mode); break;
    case 'xTvF': if (window._x2TV) { window._x2TV.f = d.k; x2TeamView(window._x2TV.team, window._x2TV.mode); } break;
    case 'xBrowse': x2Browse(); break;
    case 'xScen': x2ScenModal(); break;
    case 'xScGo': x2StartScenario(+d.i, +(($('#xScT') || {}).value || -1)); break;
    case 'xScRetry': { const L = window._x2ScLast; $('#final').classList.remove('on'); stopMatch(); if (L) x2StartScenario(L.i, L.tid); else showTitle(); break; }
  }
}, true);
