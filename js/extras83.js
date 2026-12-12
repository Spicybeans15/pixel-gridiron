// v1.40 PIXEL HUB: a bold 8-bit franchise hub. css/franchise.css carries the styling; this file switches it on
// while the hub is on screen, keeps the title screen's live stadium crowd running behind it, and adds pixel art:
// helmets in team colors (plain shells with a stripe, no logos), a clipboard on TO DO, trophies in the trophy
// case, and a sideline snapshot of your head coach next to your best player.
'use strict';

function x83On() { try { return localStorage.getItem('pg_flook') !== 'off'; } catch (e) { return true; } }
function x83Rgb(h) { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); const n = m ? parseInt(m[1], 16) : 0x808080; return [n >> 16, (n >> 8) & 255, n & 255]; }

// turn a small drawing into crisp pixels with a dark 1px outline
function x83Crisp(cv, shadeOf) {
  const W = cv.width, H = cv.height, g = cv.getContext('2d'), id = g.getImageData(0, 0, W, H), d = id.data, solid = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) { if (d[i * 4 + 3] >= 110) { solid[i] = 1; d[i * 4 + 3] = 255; if (shadeOf) shadeOf(d, i, i % W, (i / W) | 0); } else d[i * 4 + 3] = 0; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (solid[i]) continue;
    if ((x > 0 && solid[i - 1]) || (x < W - 1 && solid[i + 1]) || (y > 0 && solid[i - W]) || (y < H - 1 && solid[i + W])) { d[i * 4] = 8; d[i * 4 + 1] = 16; d[i * 4 + 2] = 30; d[i * 4 + 3] = 255; }
  }
  g.putImageData(id, 0, 0);
  return cv.toDataURL();
}

// a pixel helmet seen from the side, facing right (f = -1 faces left)
const _x83Helm = new Map();
function x83HelmUrl(c1, c2, f) {
  const key = c1 + c2 + f; if (_x83Helm.has(key)) return _x83Helm.get(key);
  const W = 30, H = 24, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.save(); if (f < 0) { g.translate(W, 0); g.scale(-1, 1); }
  g.translate(1, 1); g.scale((W - 2) / 140, (H - 2) / 112);
  g.fillStyle = c1; g.fill(new Path2D('M14 70 C8 34 38 8 74 8 C106 8 126 30 124 60 L122 70 L100 72 L96 84 L74 92 L48 94 C30 92 18 84 14 70 Z'));
  g.fillStyle = c2; g.fill(new Path2D('M22 34 C38 14 64 8 88 10 L87 22 C64 20 42 26 28 42 Z'));
  g.fillStyle = '#0b1422'; g.beginPath(); g.arc(56, 62, 9, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#cfd5dd'; g.lineWidth = 8; g.lineCap = 'square';
  g.beginPath(); g.moveTo(98, 50); g.lineTo(134, 52); g.lineTo(134, 88); g.lineTo(102, 92); g.moveTo(100, 70); g.lineTo(134, 71); g.moveTo(118, 52); g.lineTo(118, 90); g.stroke();
  g.restore();
  const s = x83Rgb(c1), hi = x83Rgb(shade(c1, 0.4)), lo = x83Rgb(shade(c1, -0.35));
  const url = x83Crisp(cv, (d, i, x, y) => {
    const xx = f < 0 ? W - 1 - x : x;
    if (Math.abs(d[i * 4] - s[0]) + Math.abs(d[i * 4 + 1] - s[1]) + Math.abs(d[i * 4 + 2] - s[2]) > 60) return;
    const c = (xx < 13 && y < 9 && xx + y < 16) ? hi : y > 17 ? lo : s;
    d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2];
  });
  _x83Helm.set(key, url);
  return url;
}
function x83Helm(t, f, cls) { return `<img class="${cls}" src="${x83HelmUrl(t.c1, t.c2, f)}" alt="" draggable="false">`; }

// small pixel icons from character maps
const X83_ICONS = {
  clip: { pal: { b: '#8a5a2b', w: '#f4f1e6', k: '#5a6b80', g: '#b9c0ca', r: '#c0392b' }, rows: [
    '....gggg....', '.bbbgkkgbbb.', '.bwwwwwwwwb.', '.bwkkkkkkwb.', '.bwwwwwwwwb.', '.bwkkkkkwwb.', '.bwwwwwwwwb.',
    '.bwkkkkkkwb.', '.bwwwwwwrwb.', '.bwkkkkwrwb.', '.bwwwwwrwwb.', '.bwwwwwwwwb.', '.bbbbbbbbbb.'] },
  trophy: { pal: { y: '#c48a12', Y: '#f6c21a', w: '#fff3b0', d: '#6b3f1d' }, rows: [
    '..yyyyyy..', 'yyYwYYYYyy', 'y.YwYYYY.y', 'y.YwYYYY.y', '.yYYYYYYy.', '..YYYYYY..', '...YYYY...', '....YY....', '....YY....', '...yyyy...', '..dddddd..', '..dddddd..'] },
};
const _x83Icon = {};
function x83Icon(k, cls) {
  if (!_x83Icon[k]) {
    const I = X83_ICONS[k], W = I.rows[0].length + 2, H = I.rows.length + 2, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    I.rows.forEach((r, y) => [...r].forEach((ch, x) => { if (I.pal[ch]) { g.fillStyle = I.pal[ch]; g.fillRect(x + 1, y + 1, 1, 1); } }));
    _x83Icon[k] = x83Crisp(cv);
  }
  return `<img class="${cls}" src="${_x83Icon[k]}" alt="" draggable="false">`;
}

// sideline snapshot: crowd, field, your head coach and your best player
function x83Scene(t) {
  const W = 64, H = 90, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  let s = 7; for (const ch of t.abbr) s = (Math.imul(s, 31) + ch.charCodeAt(0)) | 0;
  const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  g.fillStyle = "#0f1d30"; g.fillRect(0, 0, W, 38);
  const cols = [t.c1, t.c2, '#f2f2f2', '#22262e', '#c9a27e', '#7a5236', '#e0c0a0', shade(t.c1, -0.3)];
  for (let y = 2; y < 35; y += 4) for (let x = 0; x < W; x += 3) {
    g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(x, y + (rnd() < 0.3 ? 1 : 0), 2, 2);
    g.fillStyle = ['#e0c0a0', '#c9a27e', '#7a5236'][Math.floor(rnd() * 3)]; g.fillRect(x, y - 1, 2, 1);
  }
  g.fillStyle = "#2d4f7a"; g.fillRect(0, 35, W, 5); g.fillStyle = t.c1; g.fillRect(0, 37, W, 1);
  g.fillStyle = "#2f7a35"; g.fillRect(0, 40, W, H - 40);
  g.fillStyle = "#3a8a40"; for (let y = 40; y < H; y += 10) g.fillRect(0, y, W, 6);
  g.fillStyle = "#e8e8e8"; g.fillRect(0, 46, W, 1); for (let x = 4; x < W; x += 28) g.fillRect(x, 46, 1, H - 46);
  const ro = (t.roster || []).filter(p => !p.inj).slice().sort((a, b) => (b.ovr || 0) - (a.ovr || 0));
  const star = ro.find(p => p.pos === 'QB' && (p.ovr || 0) >= (ro[0] || {}).ovr - 4) || ro[0];
  try {
    drawPlayer(g, 20, 82, { pose: 'stand', phase: 0, face: 1, col: coachUniform(t), skin: SKINS[2], headwear: 'cap', headset: true, clip: true, seed: 1, stride: 0.6 }, 0);
    if (star) drawPlayer(g, 44, 82, { pose: 'stand', phase: 0, face: -1, col: uniform(t, true), skin: star.skin || SKINS[3], pos: star.pos, p: star, num: star.num, seed: 2, stride: 0.6 }, 0);
  } catch (e) { }
  return cv;
}

// the title screen's stadium keeps playing behind the hub
function x83Backdrop(on) {
  let bg = document.getElementById('x83bg');
  if (!bg) {
    bg = document.createElement('canvas'); bg.id = 'x83bg'; bg.width = 480; bg.height = 270;
    const dim = document.createElement('div'); dim.id = 'x83dim';
    document.body.prepend(dim); document.body.prepend(bg);
  }
  if (!on) return;
  try { TitleAnim.start(); } catch (e) { }
  if (x83Backdrop.loop) return;
  const g = bg.getContext('2d'), src = document.getElementById('titleCv');
  const tick = () => {
    if (!document.body.classList.contains('flook') || document.body.classList.contains('fl-title')) { x83Backdrop.loop = 0; return; }
    try { if (src) g.drawImage(src, 0, 0, 480, 270); } catch (e) { }
    x83Backdrop.loop = requestAnimationFrame(tick);
  };
  x83Backdrop.loop = requestAnimationFrame(tick);
}

function x83Teams(abbrs) { const L = window.LEAGUE; return L ? abbrs.map(a => L.teams.find(t => t.abbr === a)).filter(Boolean) : []; }

// title screen: the logo, tagline and version sit on a framed scoreboard card (the trophy stays above it)
function x83TitleBoard(on) {
  const tin = document.querySelector('#title .title-in'); if (!tin) return;
  const board = tin.querySelector(':scope > .fl-board');
  if (on) {
    if (board) return;
    const logo = tin.querySelector(':scope > .logo'); if (!logo) return;
    const sub = logo.nextElementSibling && logo.nextElementSibling.classList.contains('subtitle') ? logo.nextElementSibling : null;
    const ver = tin.querySelector(':scope > .verline');
    const b = document.createElement('div'); b.className = 'fl-board';
    b.innerHTML = '<div class="fl-btitle" aria-hidden="true">★ WELCOME TO THE STADIUM</div>';
    logo.before(b);
    for (const el of [logo, sub, ver]) if (el) b.appendChild(el);
  } else if (board) {
    for (const el of [...board.children]) if (!el.classList.contains('fl-btitle')) board.before(el);
    board.remove();
  }
}
// every menu screen gets the look; only the game itself keeps the old style
function x83Cur() { const s = document.querySelector('.screen.on'); return s ? s.id : ''; }
function x83Decorate() {
  const cur = x83Cur(), on = x83On() && cur && cur !== 'game';
  document.body.classList.toggle('flook', !!on);
  document.body.classList.toggle('fl-title', !!on && cur === 'title');
  document.body.classList.toggle('fl-pop', x83On());
  x83TitleBoard(!!on && cur === 'title');
  if (!on) return;
  if (cur !== 'title') x83Backdrop(true);
  if (cur !== 'hub' || !window.LEAGUE) return;
  const t = userTeam();
  const ht = document.querySelector('#hubTop .ht-team');
  if (ht && !ht.querySelector('.fl-hhelm')) ht.insertAdjacentHTML('afterbegin', x83Helm(t, 1, 'fl-hhelm'));
  if (Hub.tab !== 'home') return;
  const body = document.getElementById('hubBody'); if (!body) return;
  const todoH = body.querySelector('.x6todo > h3');
  if (todoH && !body.querySelector('.fl-clip')) todoH.insertAdjacentHTML('afterend', x83Icon('clip', 'fl-clip'));
  const opp = [...body.querySelectorAll('.panel')].find(p => /^NEXT OPPONENT/.test((p.querySelector('h3') || {}).textContent || ''));
  if (opp && !opp.querySelector('.fl-mini')) {
    const chip = opp.querySelector('.chip'), o = chip && x83Teams([chip.textContent.trim()])[0];
    if (o) { opp.classList.add('fl-opp'); chip.insertAdjacentHTML('beforebegin', x83Helm(o, 1, 'fl-mini') + x83Helm(t, -1, 'fl-mini')); }
  }
  const ng = body.querySelector('.nextgame');
  if (ng && !ng.querySelector('.fl-ghelm')) {
    const chips = [...ng.querySelectorAll('.ng-teams .chip')], ts = x83Teams(chips.map(c => c.textContent.trim()));
    if (ts.length === 2) { chips[0].insertAdjacentHTML('afterend', x83Helm(ts[0], 1, 'fl-ghelm')); chips[1].insertAdjacentHTML('beforebegin', x83Helm(ts[1], -1, 'fl-ghelm')); }
  }
  body.querySelectorAll('.x12tro .goal').forEach(r => { if (!r.querySelector('.fl-trophy')) r.firstElementChild?.insertAdjacentHTML('afterbegin', x83Icon('trophy', 'fl-trophy')); });
  const right = body.querySelector('.x6right');
  if (right && !right.querySelector('.fl-scene')) {
    const p = document.createElement('div'); p.className = 'panel fl-scene'; p.appendChild(x83Scene(t));
    right.prepend(p);
  }
}

const _x83Render = Hub.render;
Hub.render = function () {
  const r = _x83Render.apply(this, arguments);
  try { x83Decorate(); } catch (e) { console.warn('pixel hub', e); }
  return r;
};
const _x83Screen = screen;
screen = function (id) {
  const r = _x83Screen.apply(this, arguments);
  try { x83Decorate(); } catch (e) { }
  return r;
};
// the title screen is already up before this file loads
try { x83Decorate(); } catch (e) { }
