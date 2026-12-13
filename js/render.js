// ===================== Pixel renderer: font, field, player sprites, audio =====================
'use strict';

const VIEW_W = 480, VIEW_H = 270;
const YDX = 8, YDY = 6;
// stadium layout in world pixels:
// sky + skyline + light towers + upper deck | lower bowl | ad wall | home sideline | FIELD | away sideline | ad wall | front stands
const UPPER_H = 70, STAND_H = 44, WALL_H = 6, SIDE_TOP = 28;
const FIELD_TOP = UPPER_H + STAND_H + WALL_H + SIDE_TOP;
const FIELD_BOT = FIELD_TOP + Math.round(FIELD_W * YDY);
const SIDE_BOT = 30, LOW_STAND = 40;

// ---- 3x5 pixel font ----
const FONT3 = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
  '5': '111100111001111', '6': '111100111101111', '7': '111001001010010', '8': '111101111101111', '9': '111101111001111',
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', '-': '000000111000000', '.': '000000000000010', '!': '010010010000010', ':': '000010000010000',
  "'": '010010000000000', '/': '001001010100100', ' ': '000000000000000', '?': '111001010000010', '+': '000010111010000',
  '#': '101111101111101', '&': '010101010101011', '%': '101001010100101', '<': '001010100010001', '>': '100010001010100',
  '·': '000000010000000', '—': '000000111000000', '(': '010100100100010', ')': '010001001001010', ',': '000000000010100',
};
function textWidth(str, s) { return str.length * 4 * s - s; }
// text turned 90°: dir 1 reads top→bottom (clockwise), dir -1 reads bottom→top. (cx, cy) is the centre.
function drawTextRot(ctx, str, cx, cy, s, color, dir) {
  str = String(str).toUpperCase();
  const L = textWidth(str, s);
  ctx.fillStyle = color;
  for (let i = 0; i < str.length; i++) {
    const g = FONT3[str[i]] || FONT3['?'];
    const along = -L / 2 + i * 4 * s; // distance along the reading direction
    for (let b = 0; b < 15; b++) {
      if (g[b] !== '1') continue;
      const gx = b % 3, gy = Math.floor(b / 3);
      const X = dir > 0 ? cx + (2 - gy) * s : cx + (gy - 3) * s;
      const Y = dir > 0 ? cy + along + gx * s : cy - along - gx * s - s;
      ctx.fillRect(Math.round(X), Math.round(Y), s, s);
    }
  }
}
function drawText(ctx, str, x, y, s, color, align, shadow) {
  str = String(str).toUpperCase();
  s = s || 1;
  if (align === 'center') x -= Math.floor(textWidth(str, s) / 2);
  else if (align === 'right') x -= textWidth(str, s);
  x = Math.round(x); y = Math.round(y);
  if (shadow) drawText(ctx, str, x + s, y + s, s, shadow);
  ctx.fillStyle = color;
  for (let i = 0; i < str.length; i++) {
    const g = FONT3[str[i]] || FONT3['?'];
    for (let b = 0; b < 15; b++) if (g[b] === '1') ctx.fillRect(x + i * 4 * s + (b % 3) * s, y + Math.floor(b / 3) * s, s, s);
  }
}

// ---- colour helpers ----
// shade() runs several times per athlete per limb on every drawn frame, but it
// only ever sees a handful of (colour, amount) pairs — team colours, skins and
// gear. Memoise it so the per-frame cost is a map lookup instead of a parseInt
// plus string rebuild (it was ~8% of a match frame on its own).
const _shadeCache = new Map();
function shade(hex, amt) {
  const key = hex + '|' + amt;
  const hit = _shadeCache.get(key);
  if (hit !== undefined) return hit;
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map(ch => ch + ch).join('');
  const n = parseInt(c, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (amt < 0) { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; } else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  const out = '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  if (_shadeCache.size < 4096) _shadeCache.set(key, out); // bounded: never grow with playtime
  return out;
}
// Per-player shaded-colour palettes (keyed by the render object, so nothing is
// attached to player data that could be serialised into a save).
const _palCache = new WeakMap();
function lum(hex) { const n = parseInt(hex.replace('#', ''), 16); return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; }

// ---- field textures ----
let grassPattern = null, crowdCanvas = null;
function buildTextures() {
  const g = document.createElement('canvas'); g.width = 32; g.height = 32;
  const gc = g.getContext('2d');
  for (let i = 0; i < 90; i++) { gc.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.06)'; gc.fillRect(rint(0, 31), rint(0, 31), 1, rnd() < 0.3 ? 2 : 1); }
  grassPattern = g;
}

let CAMY = 0;   // vertical camera offset in screen pixels
const sx = (x, camX) => Math.round((x - camX) * YDX);
const sy = y => Math.round(FIELD_TOP + y * YDY - CAMY);
const CAMY_MAX = FIELD_BOT + SIDE_BOT + WALL_H + LOW_STAND - VIEW_H;

// ---- stadium: crowd, walls, sidelines ----
const FAN_COLS = ['#e63946', '#f1faee', '#a8dadc', '#ffbe0b', '#3a86ff', '#8338ec', '#fb5607', '#2ec4b6', '#ffd6a5', '#222831'];
const hsh = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
// integer hash for the crowd: same 0..1 distribution as hsh, but no Math.sin in the per-fan loop
const fh = (a, b) => {
  let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x165667b1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
// draws rows of fans between screen rows y0..y1. par = parallax factor, hype 0..3
function drawCrowd(ctx, y0, y1, camX, par, t, hype, rowH, seed, home, away, fx) {
  if (y1 < 0 || y0 > VIEW_H) return;
  fx = fx || {};
  const dayL = fx.light === 'day', duskL = fx.light === 'dusk';
  const towels = fx.towels || 0, standing = fx.stand || 0;
  const towelC = home ? (lum(home.c2) > 0.3 ? home.c2 : '#f2f2f2') : '#f2f2f2';
  ctx.fillStyle = dayL ? '#3d4a66' : duskL ? '#2a1f40' : '#1b1530'; ctx.fillRect(0, Math.round(y0), VIEW_W, Math.round(y1 - y0));
  const rows = Math.floor((y1 - y0) / rowH);
  const sp = rowH >= 5 ? 4 : rowH >= 3 ? 3 : 2, big = rowH >= 5;
  const off = -camX * YDX * par;
  const aisle = fx.aisle || 0; // a stair aisle every N seats
  const isAisle = i => aisle && ((i % aisle) + aisle) % aisle === 0;
  for (let r = 0; r < rows; r++) {
    const yy = Math.round(y0 + r * rowH);
    if (yy + rowH < 0 || yy > VIEW_H) continue;
    ctx.fillStyle = dayL ? (r % 2 ? '#4a5878' : '#55648a') : (r % 2 ? '#241c3d' : '#2b2247'); ctx.fillRect(0, yy + rowH - 1, VIEW_W, 1); // seat steps
    const so = (r % 2) * (sp / 2);
    const i0 = Math.floor((-off - so) / sp) - 1, i1 = i0 + Math.ceil(VIEW_W / sp) + 2;
    for (let i = i0; i < i1; i++) {
      if (isAisle(i)) { // concrete stairs with a lit step edge
        const AX = Math.round(i * sp + off);
        ctx.fillStyle = '#3b3656'; ctx.fillRect(AX, yy, sp + 1, rowH);
        ctx.fillStyle = '#5a5478'; ctx.fillRect(AX, yy + rowH - 1, sp + 1, 1);
        continue;
      }
      const h = fh(i, r + seed);
      if (h < 0.1) continue; // empty seat
      const X = Math.round(i * sp + off + so);
      let shirt;
      const h2 = fh(i + 7, r * 3 + seed);
      if (home && h2 < 0.5) shirt = h2 < 0.36 ? home.c1 : home.c2;
      else if (away && h2 < 0.6) shirt = away.c1;
      else shirt = FAN_COLS[Math.floor(h2 * 97) % FAN_COLS.length];
      const excited = hype > 0 && (h > 0.35 || hype > 1.2);
      const up = standing && h > 0.3; // on their feet for 3rd down / the red zone
      const bob = excited ? (Math.sin(t * 11 + h * 40) > 0 ? -1 - (hype > 1.5 ? 1 : 0) : 0) : up ? -1 + (Math.sin(t * 6 + h * 30) > 0.6 ? -1 : 0) : (Math.sin(t * 0.9 + h * 60) > 0.985 ? -1 : 0);
      const yb = yy + bob;
      ctx.fillStyle = shirt;
      if (big) {
        ctx.fillRect(X, yb + 2, 3, rowH - 2);
        ctx.fillStyle = SKINS[Math.floor(h * 6)]; ctx.fillRect(X + 1 - (h > 0.7 ? 1 : 0), yb, 2, 2);
        if (towels && h > 0.42 && !excited) { // twirling rally towels
          const sw = Math.sin(t * 12 + h * 30);
          ctx.fillStyle = shirt; ctx.fillRect(X + 3, yb - 2, 1, 3);
          ctx.fillStyle = towelC; ctx.fillRect(X + 2 + Math.round(sw * 2), yb - 4, 3, 2);
        } else if (excited) { ctx.fillStyle = shirt; ctx.fillRect(X - 1, yb - 1, 1, 3); ctx.fillRect(X + 3, yb - 1, 1, 3); }
        else if (h > 0.93) { ctx.fillStyle = h > 0.965 && home ? home.c2 : '#ffffff'; ctx.fillRect(X - 1, yb - 2, 5, 2); } // signs / towels
      } else {
        ctx.fillRect(X, yb + 1, 2, rowH - 1);
        ctx.fillStyle = SKINS[Math.floor(h * 6)]; ctx.fillRect(X, yb, 2, 1);
        if (excited) { ctx.fillStyle = shirt; ctx.fillRect(X, yb - 1, 1, 1); }
        else if (towels && h > 0.5 && Math.sin(t * 12 + h * 30) > 0) { ctx.fillStyle = towelC; ctx.fillRect(X, yb - 2, 2, 1); }
      }
      if (hype > 0.5 && fh(i + Math.floor(t * 20), r) > 0.9985) { ctx.fillStyle = '#ffffff'; ctx.fillRect(X - 1, yb - 1, 3, 3); } // camera flash
    }
  }
  // vendors working the aisles: each aisle may have one, climbing slowly up and down the steps
  if (fx.vendors && aisle) {
    const i0 = Math.floor(-off / sp / aisle) - 1, i1 = i0 + Math.ceil(VIEW_W / sp / aisle) + 2;
    for (let a = i0; a <= i1; a++) {
      const h = fh(a * 3.7, seed + 11);
      if (h < 0.45) continue;
      const X = Math.round(a * aisle * sp + off) + 1;
      const span = y1 - y0 - 9;
      const Y = Math.round(y0 + 2 + (Math.sin(t * (0.08 + h * 0.06) + h * 30) * 0.5 + 0.5) * span);
      const step = Math.floor(t * 3 + h * 9) % 2;
      const shirt = h > 0.8 ? '#ffd000' : '#e8452c';
      ctx.fillStyle = '#120e1e'; ctx.fillRect(X - 1, Y - 1, 5, 9);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(X - 1, Y, 5, 1); // cap / tray strap
      ctx.fillStyle = SKINS[Math.floor(h * 60) % SKINS.length]; ctx.fillRect(X, Y + 1, 3, 2);
      ctx.fillStyle = shirt; ctx.fillRect(X, Y + 3, 3, 3);
      ctx.fillStyle = '#e8e0c8'; ctx.fillRect(X - 1, Y + 4, 5, 1); // tray of drinks
      ctx.fillStyle = '#2b2b38'; ctx.fillRect(X + step, Y + 6, 1, 2); ctx.fillRect(X + 2 - step, Y + 6, 1, 2);
    }
  }
}

// ---- layered backdrop: sky → skyline → light towers → upper deck ----
// Each layer scrolls sideways at its own rate (hp) and tilts with the camera at its own rate (vp).
// Every building, tower and board is an individual sprite placed by a seeded hash: nothing is a looping strip.
function drawBackdrop(ctx, camX, t, opts, standTop) {
  if (standTop <= 0) return;
  opts = opts || {};
  const H = Math.min(VIEW_H, Math.ceil(standTop));
  const cx = camX * YDX;
  const base = standTop - UPPER_H;                 // top of the backdrop when it moves 1:1 with the camera
  const Ly = (y, vp) => Math.round(y + base * vp); // a layer's y at its vertical parallax
  const home = opts.home, away = opts.away;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VIEW_W, H); ctx.clip();
  // 0 — sky (day / dusk / night)
  const light = opts.light || 'night', day = light === 'day', dusk = light === 'dusk';
  const g = ctx.createLinearGradient(0, Ly(0, 0.2), 0, Ly(UPPER_H, 0.2));
  if (day) { g.addColorStop(0, '#3f86d8'); g.addColorStop(0.6, '#7fbbef'); g.addColorStop(1, '#c4e2f6'); }
  else if (dusk) { g.addColorStop(0, '#1d1d58'); g.addColorStop(0.45, '#7a3f78'); g.addColorStop(0.8, '#e0725a'); g.addColorStop(1, '#f6b061'); }
  else { g.addColorStop(0, '#070620'); g.addColorStop(0.65, '#1c1543'); g.addColorStop(1, '#2a1d55'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, H);
  const so = cx * 0.03;
  if (!day) for (let i = Math.floor(so / 9) - 1; i < Math.floor(so / 9) + VIEW_W / 9 + 2; i++) { // stars
    const h = hsh(i, 3.1); if (h < (dusk ? 0.85 : 0.45)) continue;
    const X = Math.round(i * 9 - so + hsh(i, 7) * 8), Y = Ly(1 + hsh(i, 9) * (dusk ? 14 : 40), 0.2);
    ctx.fillStyle = Math.sin(t * (1 + h * 3) + h * 50) > 0.75 ? '#ffffff' : (h > 0.8 ? '#b8b2e0' : '#6f68a0');
    ctx.fillRect(X, Y, 1, 1);
  }
  if (day) { // sun with a soft glow, and drifting clouds
    const SX = Math.round(380 - so), SY = Ly(10, 0.2);
    for (const [r, a] of [[16, 0.08], [11, 0.14], [7, 0.25]]) { ctx.fillStyle = `rgba(255,250,215,${a})`; ctx.fillRect(SX - r, SY - r, r * 2 + 1, r * 2 + 1); }
    ctx.fillStyle = '#fff8d8'; ctx.fillRect(SX - 3, SY - 4, 7, 9); ctx.fillRect(SX - 4, SY - 3, 9, 7);
    const co = cx * 0.06 + t * 2;
    for (let i = Math.floor(co / 110) - 1; i < Math.floor(co / 110) + VIEW_W / 110 + 2; i++) {
      const h = hsh(i, 41.2); if (h < 0.35) continue;
      const X = Math.round(i * 110 - co + h * 50), Y = Ly(6 + h * 22, 0.2), w = 18 + Math.round(h * 26);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(X, Y, w, 3); ctx.fillRect(X + 4, Y - 2, w - 10, 2); ctx.fillRect(X + 8, Y - 4, Math.max(4, w - 20), 2);
      ctx.fillStyle = 'rgba(190,210,235,0.9)'; ctx.fillRect(X + 2, Y + 3, w - 4, 1);
    }
  } else if (dusk) { // a fat orange sun sinking behind the skyline
    const SX = Math.round(120 - so), SY = Ly(44, 0.35);
    for (const [r, a] of [[22, 0.07], [15, 0.12], [10, 0.2]]) { ctx.fillStyle = `rgba(255,170,90,${a})`; ctx.fillRect(SX - r, SY - r, r * 2 + 1, r * 2 + 1); }
    ctx.fillStyle = '#ffb35c'; ctx.fillRect(SX - 6, SY - 7, 13, 15); ctx.fillRect(SX - 7, SY - 6, 15, 13);
    ctx.fillStyle = '#ffd38a'; ctx.fillRect(SX - 4, SY - 5, 5, 3);
  } else { // moon
    const MX = Math.round(340 - so), MY = Ly(12, 0.2);
    ctx.fillStyle = 'rgba(255,250,220,0.08)'; ctx.fillRect(MX - 7, MY - 7, 15, 15);
    ctx.fillStyle = '#f4efd2'; ctx.fillRect(MX - 3, MY - 4, 7, 9); ctx.fillRect(MX - 4, MY - 3, 9, 7);
    ctx.fillStyle = '#d6cfaa'; ctx.fillRect(MX - 1, MY - 2, 2, 2); ctx.fillRect(MX + 2, MY + 1, 1, 1); ctx.fillRect(MX - 2, MY + 2, 1, 1);
  }
  // 1 — city skyline: buildings of varied width/height with lit windows and the odd blinking antenna
  {
    const hp = 0.12, o = cx * hp, ground = Ly(50, 0.45);
    let i = Math.floor((o - 40) / 14);
    let X = i * 14 - o;
    while (X < VIEW_W + 20) {
      const h = hsh(i, 21.7), w = 8 + Math.floor(hsh(i, 5.3) * 14), bh = 7 + Math.floor(h * h * 24);
      const BX = Math.round(X), BY = ground - bh;
      // aerial perspective: hazy blue by day, purple silhouettes at dusk, dark with lit windows at night
      ctx.fillStyle = day ? (h > 0.5 ? '#8aa3c4' : '#97afce') : dusk ? (h > 0.5 ? '#3a2a55' : '#45305e') : (h > 0.5 ? '#151230' : '#1a1638'); ctx.fillRect(BX, BY, w, bh);
      ctx.fillStyle = day ? '#b4c8e0' : dusk ? '#6a4a72' : '#211c45'; ctx.fillRect(day || dusk ? BX + w - 1 : BX, BY, 1, bh);
      const lit = day ? 0.93 : dusk ? 0.8 : 0.62;
      for (let wy = BY + 2; wy < ground - 1; wy += 3) for (let wx = BX + 2; wx < BX + w - 1; wx += 3)
        if (hsh(wx + i * 31, wy) > lit) { ctx.fillStyle = day ? '#d8e8fa' : hsh(wx, wy + i) > 0.85 ? '#9fd8ff' : '#ffd77a'; ctx.fillRect(wx, wy, 1, 1); }
      if (bh > 22) { ctx.fillStyle = day ? '#7088a8' : '#2b2547'; ctx.fillRect(BX + (w >> 1), BY - 4, 1, 4); if (!day && Math.sin(t * 3 + i) > 0.3) { ctx.fillStyle = '#ff3040'; ctx.fillRect(BX + (w >> 1), BY - 5, 1, 1); } }
      X += w + 1 + Math.floor(hsh(i, 8.8) * 4); i++;
    }
    ctx.fillStyle = day ? '#6e86a8' : dusk ? '#2a1d40' : '#100d26'; ctx.fillRect(0, ground, VIEW_W, H - ground);
  }
  // 2 — light towers with banks of lamps and soft light cones
  {
    const hp = 0.3, o = cx * hp, sp = 230;
    for (let i = Math.floor((o - 60) / sp); i <= Math.floor((o + VIEW_W + 60) / sp); i++) {
      const LX = Math.round(i * sp + 60 + hsh(i, 2) * 30 - o), top = Ly(3, 0.75), foot = Ly(44, 0.75);
      if (!day) {
        ctx.fillStyle = dusk ? 'rgba(255,246,200,0.04)' : 'rgba(255,246,200,0.06)';
        ctx.beginPath(); ctx.moveTo(LX - 15, top + 10); ctx.lineTo(LX + 15, top + 10); ctx.lineTo(LX + 70, H); ctx.lineTo(LX - 70, H); ctx.fill();
      }
      ctx.fillStyle = day ? '#5a6a86' : '#2b2547'; ctx.fillRect(LX - 2, top + 10, 4, foot - top - 10);
      ctx.fillStyle = day ? '#8a9ab6' : '#3b3656'; ctx.fillRect(LX - 1, top + 10, 1, foot - top - 10);
      for (let y = top + 14; y < foot; y += 5) { ctx.fillStyle = day ? '#46546e' : '#211c3d'; ctx.fillRect(LX - 2, y, 4, 1); } // lattice
      ctx.fillStyle = day ? '#6a7a96' : '#4a4466'; ctx.fillRect(LX - 15, top, 30, 11);
      ctx.fillStyle = '#120e1e'; ctx.fillRect(LX - 15, top + 10, 30, 1);
      for (let a = 0; a < 7; a++) for (let b = 0; b < 2; b++) {
        ctx.fillStyle = day ? '#c8d0dc' : (a + b * 3 + Math.floor(t * 2 + i)) % 11 ? '#fff6c8' : '#ffffff';
        ctx.fillRect(LX - 13 + a * 4, top + 1 + b * 5, 3, 4);
      }
      if (!day) {
        ctx.fillStyle = 'rgba(255,246,200,0.10)'; ctx.fillRect(LX - 18, top - 3, 36, 17);
        // lens flare: a long horizontal streak and a short vertical one through the lamp bank
        const fl = 0.16 + Math.sin(t * 0.7 + i) * 0.04;
        ctx.fillStyle = `rgba(255,250,225,${fl})`; ctx.fillRect(LX - 60, top + 5, 120, 1); ctx.fillRect(LX - 30, top + 4, 60, 3);
        ctx.fillStyle = `rgba(255,250,225,${fl * 0.8})`; ctx.fillRect(LX, top - 12, 1, 36);
        ctx.fillStyle = 'rgba(160,200,255,0.10)'; ctx.fillRect(LX + 24, top + 9, 5, 5); ctx.fillRect(LX + 44, top + 13, 3, 3); // ghost glints
      }
    }
  }
  // 3 — upper deck: roof truss, small fans, LED ribbon facade (moves 1:1 vertically so it meets the lower bowl)
  const roofY = Ly(34, 1), crowdY = roofY + 5, ribbonY = Ly(UPPER_H - 8, 1);
  {
    const o = cx * 0.45;
    ctx.fillStyle = '#1b1733'; ctx.fillRect(0, roofY, VIEW_W, 5);
    ctx.fillStyle = '#2b2547';
    for (let x = -Math.round(o % 8); x < VIEW_W; x += 8) { ctx.fillRect(x, roofY + 1, 1, 3); ctx.fillRect(x + 1, roofY + 1, 3, 1); } // truss
    ctx.fillStyle = home ? shade(home.c1, -0.35) : '#2b2547'; ctx.fillRect(0, roofY + 4, VIEW_W, 1);
    drawCrowd(ctx, crowdY, ribbonY, camX, 0.45, t, opts.hype || 0, 3, 90, home, away, { light: opts.light, towels: opts.towels, stand: opts.stand });
    // facade: LED ribbon board
    ctx.fillStyle = '#0a0a12'; ctx.fillRect(0, ribbonY, VIEW_W, 8);
    ctx.fillStyle = home ? home.c1 : '#2b2547'; ctx.fillRect(0, ribbonY, VIEW_W, 1); ctx.fillRect(0, ribbonY + 7, VIEW_W, 1);
    const msg = opts.ribbon || ((home ? home.abbr + ' FOOTBALL' : 'PIXEL GRIDIRON') + '    +    PIXEL GRIDIRON STADIUM    +    ');
    const mw = textWidth(msg, 1) + 12, ro = (o + t * 18) % mw;
    const lit = (opts.hype || 0) > 1 && Math.floor(t * 6) % 2;
    for (let x = -ro; x < VIEW_W; x += mw) drawText(ctx, msg, x, ribbonY + 2, 1, lit ? '#ffffff' : '#ffd000', 'left');
  }
  // stadium upgrades you built (extra upper tier, fire cannons): extras5.js
  if (typeof x5StadiumLayer === 'function') x5StadiumLayer(ctx, cx, t, opts, roofY, ribbonY, H);
  // a jumbotron you built replaces the roof boards
  if (typeof x5Jumbotron === 'function' && x5Jumbotron(ctx, cx, t, opts, Ly, roofY)) { /* drawn */ }
  // video boards perched on the roof, showing the live score
  else {
    const hp = 0.45, o = cx * hp, sp = 300;
    for (let i = Math.floor((o - 60) / sp); i <= Math.floor((o + VIEW_W + 60) / sp); i++) {
      const BX = Math.round(i * sp + 150 - o), BY = Ly(8, 1), W = 52, Hh = 25;
      if (BX + W / 2 < 0 || BX - W / 2 > VIEW_W) continue;
      ctx.fillStyle = '#2b2547'; ctx.fillRect(BX - 16, BY + Hh, 2, roofY - BY - Hh); ctx.fillRect(BX + 14, BY + Hh, 2, roofY - BY - Hh);
      ctx.fillStyle = 'rgba(120,180,255,0.07)'; ctx.fillRect(BX - W / 2 - 4, BY - 4, W + 8, Hh + 8);
      ctx.fillStyle = '#120e1e'; ctx.fillRect(BX - W / 2 - 1, BY - 1, W + 2, Hh + 2);
      ctx.fillStyle = '#3b3656'; ctx.fillRect(BX - W / 2, BY, W, Hh);
      ctx.fillStyle = '#06080f'; ctx.fillRect(BX - W / 2 + 2, BY + 2, W - 4, Hh - 4);
      const S = opts.board;
      if (S && (opts.hype || 0) > 2.2 && Math.floor(t * 3) % 2) {
        drawText(ctx, 'WHAT A', BX, BY + 5, 1, '#ffd000', 'center'); drawText(ctx, 'PLAY!', BX, BY + 13, 1, '#ffffff', 'center');
      } else if (S) {
        const row = (y, ab, sc, col) => { ctx.fillStyle = col; ctx.fillRect(BX - W / 2 + 4, y, 2, 5); drawText(ctx, ab, BX - W / 2 + 8, y, 1, '#ffffff', 'left'); drawText(ctx, String(sc), BX + W / 2 - 5, y, 1, '#ffd000', 'right'); };
        row(BY + 4, S.away.abbr, S.as, S.away.c1); row(BY + 11, S.home.abbr, S.hs, S.home.c1);
        drawText(ctx, S.info, BX, BY + 18, 1, '#7dd8ff', 'center');
      } else {
        drawText(ctx, 'PIXEL', BX, BY + 6, 1, '#ffd000', 'center'); drawText(ctx, 'GRIDIRON', BX, BY + 13, 1, '#ffffff', 'center');
      }
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(BX - W / 2 + 2, BY + 2, W - 4, 5); // screen glare
    }
  }
  ctx.fillStyle = 'rgba(10,6,30,0.35)'; ctx.fillRect(0, ribbonY + 8, VIEW_W, H - ribbonY - 8); // shadow under the upper deck
  ctx.restore();
}
// nearest layer: silhouettes of the fans right in front of the camera
function drawForegroundFans(ctx, camX, t, hype, bottom) {
  if (bottom > VIEW_H + 24) return; // only in shot when the camera tilts down to the near stands
  const o = camX * YDX * 1.35, sp = 15;
  for (let i = Math.floor(o / sp) - 1; i < Math.floor(o / sp) + VIEW_W / sp + 2; i++) {
    const h = hsh(i, 61.3); if (h < 0.3) continue;
    const X = Math.round(i * sp - o + h * 6), Y = bottom - 8 - Math.round(h * 5);
    const up = hype > 0.6 && h > 0.45 && Math.sin(t * 9 + h * 30) > -0.3;
    ctx.fillStyle = '#07050f';
    ctx.fillRect(X - 3, Y, 7, 6); ctx.fillRect(X - 6, Y + 4, 13, 8); // head + shoulders
    if (up) { ctx.fillRect(X - 7, Y - 8, 2, 12); ctx.fillRect(X + 6, Y - 8, 2, 12); ctx.fillRect(X - 8, Y - 10, 3, 3); ctx.fillRect(X + 6, Y - 10, 3, 3); }
    else if (h > 0.9) { ctx.fillStyle = '#0d0a1c'; ctx.fillRect(X + 4, Y - 12, 1, 14); ctx.fillRect(X + 5, Y - 12, 8, 5); } // a flag
  }
}
function drawAdWall(ctx, y, camX, home, away) {
  if (y > VIEW_H || y + WALL_H < 0) return;
  const segW = 15; // yards per ad panel
  const s0 = Math.floor((camX - 20) / segW);
  for (let s = s0; s < s0 + 7; s++) {
    const X = sx(s * segW, camX), W = segW * YDX;
    const k = ((s % 3) + 3) % 3;
    const bg = k === 0 ? (home ? home.c1 : '#1c4fd6') : k === 1 ? '#111' : (away ? shade(away.c1, -0.1) : '#b3002d');
    ctx.fillStyle = bg; ctx.fillRect(X, y, W, WALL_H);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(X, y, W, 1);
    const txt = k === 0 ? (home ? home.abbr + ' FOOTBALL' : 'PIXEL GRIDIRON') : k === 1 ? 'PIXEL GRIDIRON' : 'GO ' + (away ? away.abbr : 'TEAM');
    const tc = lum(bg) > 0.55 ? '#111' : '#ffffff';
    drawText(ctx, txt, X + W / 2, y + 1, 1, tc, 'center');
    ctx.fillStyle = '#000'; ctx.fillRect(X, y, 1, WALL_H);
  }
}
// sideline ground: team benches, coaching box, chains
function drawSidelineGround(ctx, camX, topY, botY, home, away) {
  // top sideline
  ctx.fillStyle = '#2f6e33'; ctx.fillRect(0, topY - SIDE_TOP, VIEW_W, SIDE_TOP);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, topY - 5, VIEW_W, 1); // restraining line
  ctx.fillStyle = '#ffd000';
  for (let x = Math.floor(camX); x < camX + 62; x += 2) ctx.fillRect(sx(x, camX), topY - 12, 4, 1); // coaching box border
  // bottom sideline
  ctx.fillStyle = '#2f6e33'; ctx.fillRect(0, botY, VIEW_W, SIDE_BOT);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, botY + 4, VIEW_W, 1);
  // team areas between the 30s
  for (const [y, team] of [[topY - SIDE_TOP + 2, home], [botY + 13, away]]) {
    const X0 = sx(30, camX), X1 = sx(70, camX);
    if (X1 < 0 || X0 > VIEW_W) continue;
    ctx.fillStyle = team ? shade(team.c1, -0.45) : '#244a28';
    ctx.globalAlpha = 0.55; ctx.fillRect(X0, y, X1 - X0, 13); ctx.globalAlpha = 1;
    // benches
    ctx.fillStyle = '#9aa3ad';
    for (let x = 33; x < 68; x += 9) { ctx.fillRect(sx(x, camX), y + 3, 6 * YDX, 2); ctx.fillStyle = '#5d646c'; ctx.fillRect(sx(x, camX), y + 5, 6 * YDX, 1); ctx.fillStyle = '#9aa3ad'; }
    // coolers + tables
    for (const x of [31.5, 68]) {
      const X = sx(x, camX);
      ctx.fillStyle = '#ff7a00'; ctx.fillRect(X, y + 1, 5, 6); ctx.fillStyle = '#ffffff'; ctx.fillRect(X, y + 1, 5, 1);
      ctx.fillStyle = '#e8e8e8'; ctx.fillRect(X + 7, y + 4, 10, 2);
    }
  }
}

function drawField(ctx, camX, offT, defT, t, opts) {
  const FIELD_TOP = sy(0), FIELD_BOT = sy(FIELD_W); // shadow the constants with camera-adjusted values
  opts = opts || {};
  const home = opts.home || null, away = opts.away || null;
  ctx.save();
  // upper stands + ad wall + sidelines
  ctx.fillStyle = '#120e22'; ctx.fillRect(0, 0, VIEW_W, Math.max(0, FIELD_TOP));
  const standTop = FIELD_TOP - SIDE_TOP - WALL_H - STAND_H;
  drawBackdrop(ctx, camX, t, opts, standTop);
  drawCrowd(ctx, standTop, standTop + STAND_H, camX, 0.7, t, opts.hype || 0, 5, 0, home, away, { aisle: 24, vendors: true, light: opts.light, towels: opts.towels, stand: opts.stand });
  ctx.fillStyle = '#4a4466'; ctx.fillRect(0, standTop + STAND_H - 2, VIEW_W, 1); // front railing of the lower bowl
  ctx.fillStyle = '#120e1e'; ctx.fillRect(0, standTop + STAND_H - 1, VIEW_W, 1);
  drawAdWall(ctx, standTop + STAND_H, camX, home, away);
  drawSidelineGround(ctx, camX, FIELD_TOP, FIELD_BOT, home, away);
  if (opts.snow) { // snow piled up on the sidelines the plows pushed it to
    ctx.fillStyle = `rgba(240,244,255,${Math.min(0.85, opts.snow)})`;
    ctx.fillRect(0, FIELD_TOP - SIDE_TOP, VIEW_W, SIDE_TOP - 3); ctx.fillRect(0, FIELD_BOT + 3, VIEW_W, SIDE_BOT - 3);
  }
  ctx.fillStyle = '#2d6a2d'; ctx.fillRect(0, FIELD_TOP - 2, VIEW_W, 2);
  // turf stripes (brighter under daylight)
  const dayT = opts.light === 'day';
  const x0 = Math.floor(camX / 5) * 5;
  for (let x = x0; x < camX + VIEW_W / YDX + 5; x += 5) {
    let col;
    if (x < 0) col = shade((home || offT).c1, -0.25); else if (x >= 100) col = shade((home || defT).c1, -0.25);
    else col = (Math.floor(x / 5) % 2) ? (dayT ? '#46a945' : '#3f9b3f') : (dayT ? '#50b64e' : '#47a847');
    ctx.fillStyle = col;
    ctx.fillRect(sx(x, camX), FIELD_TOP, 5 * YDX, FIELD_BOT - FIELD_TOP);
  }
  // grass noise, pinned to the field in both directions so it never slides as the camera pans
  const pat = ctx.createPattern(grassPattern, 'repeat');
  const gox = (((-Math.round(camX * YDX)) % 32) + 32) % 32 - 32, goy = ((Math.round(FIELD_TOP) % 32) + 32) % 32 - 32;
  ctx.translate(gox, goy);
  ctx.fillStyle = pat; ctx.fillRect(0, FIELD_TOP - goy, VIEW_W + 64, FIELD_BOT - FIELD_TOP);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // outside end lines
  const leftEnd = sx(-10, camX), rightEnd = sx(110, camX);
  ctx.fillStyle = '#245c24';
  if (leftEnd > 0) ctx.fillRect(0, FIELD_TOP, leftEnd, FIELD_BOT - FIELD_TOP);
  if (rightEnd < VIEW_W) ctx.fillRect(rightEnd, FIELD_TOP, VIEW_W - rightEnd, FIELD_BOT - FIELD_TOP);
  // end zones: the home team's name painted in both, reading along the end zone
  for (const [ez, dir] of [[-5, -1], [105, 1]]) {
    const team = home || (ez < 0 ? offT : defT);
    const X = sx(ez, camX);
    if (X < -60 || X > VIEW_W + 60) continue;
    const txt = (team.name || team.abbr).toUpperCase();
    const s = clamp(Math.floor(290 / (txt.length * 4)), 2, 4);
    const fill = lum(team.c1) > 0.55 ? shade(team.c2, -0.15) : '#ffffff';
    const edge = lum(team.c2 || '#000') > 0.35 && team.c2 !== team.c1 ? team.c2 : shade(team.c1, -0.55);
    const cy = sy(MID_Y);
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) drawTextRot(ctx, txt, X + ox, cy + oy, s, edge, dir); // outline
    drawTextRot(ctx, txt, X, cy, s, fill, dir);
  }
  // yard lines
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let x = Math.max(-10, x0); x <= Math.min(110, camX + VIEW_W / YDX + 5); x += 5) {
    if (x < 0 && x !== -10) continue;
    if (x > 100 && x !== 110) continue;
    const X = sx(x, camX);
    ctx.fillRect(X, FIELD_TOP, (x === 0 || x === 100 || x === -10 || x === 110) ? 2 : 1, FIELD_BOT - FIELD_TOP);
  }
  // sidelines
  ctx.fillRect(sx(-10, camX), FIELD_TOP - 1, 120 * YDX, 2);
  ctx.fillRect(sx(-10, camX), FIELD_BOT - 1, 120 * YDX, 2);
  // hashes
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let x = Math.max(1, Math.floor(camX)); x < Math.min(100, camX + VIEW_W / YDX + 1); x++) {
    if (x % 5 === 0) continue;
    const X = sx(x, camX);
    ctx.fillRect(X, sy(HASH_L) - 1, 1, 2); ctx.fillRect(X, sy(HASH_R) - 1, 1, 2);
    ctx.fillRect(X, FIELD_TOP + 2, 1, 2); ctx.fillRect(X, FIELD_BOT - 4, 1, 2);
  }
  // end zone diagonal hatching
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (const [a, b] of [[-10, 0], [100, 110]]) {
    const X0 = sx(a, camX), X1 = sx(b, camX);
    if (X1 < 0 || X0 > VIEW_W) continue;
    for (let yy = FIELD_TOP; yy < FIELD_BOT; yy += 2) { const o = ((yy - FIELD_TOP + CAMY) % 16); for (let xx = X0 + o; xx < X1; xx += 16) ctx.fillRect(xx, yy, 4, 1); }
  }
  // cross-mow bands
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let b = 0; b < FIELD_W; b += 12) ctx.fillRect(sx(-10, camX), sy(b), 120 * YDX, Math.round(6 * YDY));
  // midfield logo (home team)
  if (home) {
    const X = sx(50, camX), Y = sy(MID_Y), rx = 40, ry = 30;
    if (X > -60 && X < VIEW_W + 60) {
      for (let dy = -ry; dy <= ry; dy++) {
        const w = home.x12logo && typeof x12LogoW === 'function' ? x12LogoW(home.x12logo, dy, ry, rx) : Math.round(rx * Math.sqrt(1 - (dy / ry) * (dy / ry)));
        ctx.fillStyle = shade(home.c2, -0.1); ctx.fillRect(X - w - 2, Y + dy, 2 * w + 4, 1);
        ctx.fillStyle = home.c1; ctx.fillRect(X - w + 2, Y + dy, Math.max(0, 2 * w - 4), 1);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; for (let dy = -ry + 4; dy < -ry / 3; dy++) { const w = Math.round((rx - 6) * Math.sqrt(1 - (dy / ry) * (dy / ry))); ctx.fillRect(X - w, Y + dy, 2 * w, 1); }
      const tc = lum(home.c1) > 0.55 ? '#111' : '#ffffff';
      drawText(ctx, home.abbr, X, Y - 7, 3, tc, 'center', shade(home.c1, -0.55));
    }
  }
  // numbers
  for (let x = 10; x <= 90; x += 10) {
    const X = sx(x, camX);
    if (X < -30 || X > VIEW_W + 30) continue;
    const n = String(x <= 50 ? x : 100 - x);
    drawText(ctx, n, X, sy(7) - 5, 2, 'rgba(255,255,255,0.88)', 'center', 'rgba(0,0,0,0.25)');
    drawText(ctx, n, X, sy(46.3) - 5, 2, 'rgba(255,255,255,0.88)', 'center', 'rgba(0,0,0,0.25)');
    if (x !== 50) { // direction arrows
      const ax = x < 50 ? X - 12 : X + 11;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(ax, sy(7) - 1, 1, 1); ctx.fillRect(ax, sy(46.3) - 1, 1, 1);
    }
  }
  // stadium lighting
  const L = opts.light || 'night';
  if (L === 'day' || L === 'dusk') {
    // the sun is behind the far stands: their shadow falls across the near part of the field, with a hard, jagged edge
    const depth = L === 'dusk' ? 78 : 40, a = L === 'dusk' ? 0.26 : 0.2;
    ctx.fillStyle = `rgba(10,15,45,${a})`;
    const off = Math.round(camX * YDX * 0.7);
    for (let x = 0; x < VIEW_W; x += 4) {
      const k = (x + off) / 4, edge = depth + Math.round(Math.sin(k * 0.21) * 3 + (hsh(Math.floor(k / 6), 2.2) > 0.7 ? 5 : 0)); // the roofline's light-tower notches
      ctx.fillRect(x, FIELD_TOP, 4, edge);
    }
    if (L === 'dusk') { const sg = ctx.createLinearGradient(0, FIELD_TOP + depth, 0, FIELD_BOT); sg.addColorStop(0, 'rgba(255,150,70,0.10)'); sg.addColorStop(1, 'rgba(255,150,70,0)'); ctx.fillStyle = sg; ctx.fillRect(0, FIELD_TOP + depth, VIEW_W, FIELD_BOT - FIELD_TOP - depth); }
  } else {
    // night: shadow from the stands + a soft pool of light
    const sh = ctx.createLinearGradient(0, FIELD_TOP, 0, FIELD_TOP + 34);
    sh.addColorStop(0, 'rgba(0,0,20,0.32)'); sh.addColorStop(1, 'rgba(0,0,20,0)');
    ctx.fillStyle = sh; ctx.fillRect(0, FIELD_TOP, VIEW_W, 34);
    const lg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H * 0.45, 40, VIEW_W / 2, VIEW_H * 0.45, VIEW_W * 0.75);
    lg.addColorStop(0, 'rgba(255,250,220,0.06)'); lg.addColorStop(1, 'rgba(0,0,30,0.18)');
    ctx.fillStyle = lg; ctx.fillRect(0, Math.max(0, FIELD_TOP), VIEW_W, Math.min(VIEW_H, FIELD_BOT) - Math.max(0, FIELD_TOP));
  }
  ctx.restore();
}
// screen-space confetti for touchdowns
function spawnConfetti(list, cols) {
  for (let i = 0; i < 90; i++) list.push({ x: rnd() * VIEW_W, y: -rnd() * 80, vy: 25 + rnd() * 30, ph: rnd() * 6, c: pick(cols), w: rnd() < 0.5 ? 2 : 1 });
  if (list.length > 400) list.splice(0, list.length - 400); // ceiling: a burst of touchdowns can't grow it forever
}
function drawConfetti(ctx, list, dt) {
  for (const c of list) {
    c.y += c.vy * dt; c.ph += dt * 6;
    ctx.fillStyle = c.c;
    ctx.fillRect(Math.round(c.x + Math.sin(c.ph) * 4), Math.round(c.y), Math.sin(c.ph * 1.7) > 0 ? c.w + 1 : 1, 2);
  }
  for (let i = list.length - 1; i >= 0; i--) if (list[i].y > VIEW_H) list.splice(i, 1);
}
// lower stands are nearer the viewer: drawn after everything on the field
function drawFrontStands(ctx, camX, t, opts) {
  opts = opts || {};
  const y = sy(FIELD_W) + SIDE_BOT;
  if (y > VIEW_H) return;
  drawAdWall(ctx, y, camX * 1, opts.away, opts.home);
  drawCrowd(ctx, y + WALL_H, y + WALL_H + LOW_STAND, camX, 1.15, t, opts.hype || 0, 6, 50, opts.home, opts.away, { aisle: 30, light: opts.light, towels: opts.towels, stand: opts.stand });
  drawForegroundFans(ctx, camX, t, opts.hype || 0, y + WALL_H + LOW_STAND);
}
// ---- sky-cam: a cable camera flying over the field, trailing the ball ----
function drawSkycam(ctx, cam, camX, t) {
  const X = sx(cam.x, camX), Y = sy(cam.y) - 46 + Math.round(Math.sin(t * 1.3) * 2);
  const top = sy(0) - SIDE_TOP - WALL_H - STAND_H, bot = sy(FIELD_W) + SIDE_BOT + WALL_H + LOW_STAND;
  ctx.strokeStyle = 'rgba(20,16,40,0.16)'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (const [ax, ay] of [[sx(-12, camX), top], [sx(112, camX), top], [sx(-12, camX), bot], [sx(112, camX), bot]]) { ctx.moveTo(X + 0.5, Y + 0.5); ctx.lineTo(ax + 0.5, ay + 0.5); }
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(X - 3, sy(cam.y) - 1, 7, 2); // its shadow on the turf
  ctx.fillStyle = '#120e1e'; ctx.fillRect(X - 5, Y - 3, 11, 8);
  ctx.fillStyle = '#3b3656'; ctx.fillRect(X - 4, Y - 2, 9, 4);
  ctx.fillStyle = '#5a5478'; ctx.fillRect(X - 4, Y - 2, 9, 1);
  ctx.fillStyle = '#0a0a12'; ctx.fillRect(X - 2, Y + 2, 5, 2);
  ctx.fillStyle = '#6fd3ff'; ctx.fillRect(X - 1, Y + 3, 1, 1);
  if (Math.floor(t * 2) % 2) { ctx.fillStyle = '#ff3040'; ctx.fillRect(X + 4, Y - 3, 1, 1); } // tally light
}

// ---- sideline people (bench players, coaches, chain crew) ----
function coachUniform(team) { return { helmet: shade(team.c1, -0.1), stripe: team.c2, jersey: team.c1, trim: team.c2, pants: '#c9b68c', sock: '#c9b68c', glove: null }; }
function makeSideline(home, away, homeUni, awayUni) {
  const list = [];
  const add = (o) => { o.phase = rnd(); o.face = o.face || 1; o.stride = 0.6; list.push(o); };
  for (const [team, uni, top] of [[home, homeUni, true], [away, awayUni, false]]) {
    const n = 20;
    for (let i = 0; i < n; i++) {
      const x = 31 + (i / (n - 1)) * 38 + (rnd() - 0.5) * 1.2;
      add({ kind: 'bench', top, team, x, bx: x, y: top ? -3.55 + rnd() * 0.35 : FIELD_W + 3.9 + rnd() * 0.4, pose: 'stand', col: uni, skin: pick(SKINS), face: rnd() < 0.5 ? 1 : -1, headwear: rnd() < 0.35 ? 'bare' : null, hair: pick(['#1a120b', '#3b2414', '#6b4a2a', '#111']), seed: rnd() * 10 });
    }
    const cu = coachUniform(team);
    add({ kind: 'hc', top, team, x: 50, bx: 50, y: top ? -1.8 : FIELD_W + 1.9, pose: 'stand', col: cu, skin: pick(SKINS), headwear: 'cap', headset: true, clip: true, seed: rnd() * 10 });
    add({ kind: 'coach', top, team, x: 43, bx: 43, y: top ? -2.2 : FIELD_W + 2.4, pose: 'stand', col: cu, skin: pick(SKINS), headwear: 'cap', headset: true, seed: rnd() * 10 });
    add({ kind: 'coach', top, team, x: 57.5, bx: 57.5, y: top ? -2.3 : FIELD_W + 2.3, pose: 'stand', col: cu, skin: pick(SKINS), headwear: rnd() < 0.5 ? 'cap' : 'bare', headset: true, clip: true, face: -1, seed: rnd() * 10 });
  }
  // home cheer squad on the home sideline, outside the team box
  if (home) {
    const cc = { helmet: home.c2, stripe: home.c2, jersey: home.c1, trim: home.c2, pants: home.c2, sock: '#f2f2f2', glove: null };
    for (const [a, b] of [[7, 25], [75, 93]]) for (let x = a; x <= b; x += 3.6) {
      add({ kind: 'cheer', top: true, team: home, x, bx: x, y: -2.4 - rnd() * 0.6, pose: 'cheer', col: cc, skin: pick(SKINS), headwear: 'bare', longHair: true,
        hair: pick(['#1a120b', '#3b2414', '#6b4a2a', '#e0b050', '#111']), poms: lum(home.c2) > 0.3 ? home.c2 : '#f2f2f2', face: x < 50 ? 1 : -1, seed: rnd() * 10 });
    }
  }
  // photographers kneeling along the end lines on the far sideline
  const pc = { helmet: '#111', stripe: '#111', jersey: '#2b2b38', trim: '#3b3b4a', pants: '#2b2b38', sock: '#2b2b38', glove: null };
  for (const x of [-7, -3.5, 103.5, 107]) add({ kind: 'photo', top: false, x, bx: x, y: FIELD_W + 2.3 + rnd() * 0.5, pose: 'kneel', col: pc, skin: pick(SKINS), headwear: rnd() < 0.6 ? 'cap' : 'bare', hair: '#2a1a0e', camera: true, face: x < 50 ? 1 : -1, seed: rnd() * 10 });
  // chain crew (bottom sideline)
  const vest = { helmet: '#111', stripe: '#111', jersey: '#ff7a00', trim: '#ffffff', pants: '#2b2b2b', sock: '#2b2b2b', glove: null };
  for (const k of ['chainA', 'chainB', 'box']) add({ kind: k, top: false, x: 30, bx: 30, y: FIELD_W + 1.05, pose: 'stand', col: vest, skin: pick(SKINS), headwear: 'cap', pole: k === 'box' ? 'box' : 'chain', seed: rnd() * 10 });
  return list;
}
// per-frame sideline animation. st = { los, fd, down, hype, hypeTeam, t, dt }
function updateSideline(list, st) {
  for (const p of list) {
    let tx = p.bx;
    if (p.kind === 'chainA') tx = st.los; else if (p.kind === 'chainB') tx = Math.min(st.fd, 100); else if (p.kind === 'box') tx = st.los - 0.2;
    else if (p.kind === 'hc') tx = p.bx + Math.sin(st.t * 0.35 + p.seed) * 6;
    else if (p.kind === 'coach') tx = p.bx + Math.sin(st.t * 0.25 + p.seed) * 2.5;
    const dx = tx - p.x, sp = p.kind.startsWith('chain') || p.kind === 'box' ? 9 : 2.2;
    const mv = clamp(dx, -sp * st.dt, sp * st.dt);
    p.x += mv;
    const moving = Math.abs(dx) > 0.15;
    if (moving) { p.face = dx > 0 ? 1 : -1; p.phase += Math.abs(mv) * 0.55; }
    if (p.kind === 'cheer') { p.pose = st.hype > 0 && st.hypeTeam === p.team ? 'celebrate' : 'cheer'; continue; }
    if (p.kind === 'photo') { p.pose = 'kneel'; p.flash = st.hype > 0.4 && hsh(p.seed, Math.floor(st.t * 7)) > 0.7; continue; }
    const mine = st.hype > 0 && st.hypeTeam && p.team === st.hypeTeam;
    const theirs = st.hype > 0 && st.hypeTeam && p.team && p.team !== st.hypeTeam;
    // the bench crowds up to the sideline for big moments, then drifts back
    if (p.kind === 'bench') {
      if (p.y0 == null) p.y0 = p.y;
      const crowd = (mine && st.hype > 0.8) || (st.live && hsh(p.seed, 3) > 0.55 && st.down >= 3);
      const ty = p.y0 + (crowd ? (p.top ? 1.3 : -1.3) * (0.6 + hsh(p.seed, 5) * 0.6) : 0);
      p.y += clamp(ty - p.y, -2 * st.dt, 2 * st.dt);
    }
    if (mine && p.kind === 'bench') { p.pose = hsh(p.seed, 1) > 0.5 ? 'celebrate' : 'clap'; }
    else if (mine) p.pose = 'td';
    else if (theirs && p.kind !== 'bench') p.pose = 'hands';
    else if (moving) { p.pose = 'run'; p.stride = p.kind.startsWith('chain') || p.kind === 'box' ? 0.8 : 0.45; }
    else if (p.kind === 'bench' && st.live && hsh(p.seed, Math.floor(st.t)) > 0.8) p.pose = 'clap';
    else p.pose = p.kind === 'hc' || p.clip ? 'clip' : 'stand';
    p.down = st.down;
  }
}
function drawPole(ctx, X, Y, p, t) {
  if (!p.pole) return;
  ctx.fillStyle = '#ff7a00'; ctx.fillRect(X + 3, Y - 22, 1, 20);
  if (p.pole === 'box') {
    ctx.fillStyle = '#111'; ctx.fillRect(X + 1, Y - 28, 6, 7);
    drawText(ctx, String(clamp(p.down || 1, 1, 4)), X + 4, Y - 27, 1, '#ffd000', 'center');
  } else { ctx.fillStyle = '#ff7a00'; ctx.fillRect(X + 1, Y - 24, 5, 3); }
}

// ---- the championship trophy (silver football trophy on a two-tier base) ----
function drawTrophy(ctx, cx, base, t, s) {
  s = s || 1;
  const P = (x, y, c, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(cx + x * s), Math.round(base + y * s), Math.ceil((w || 1) * s), Math.ceil((h || 1) * s)); };
  // base
  P(-13, -6, '#1d1b24', 26, 6); P(-13, -6, '#3a3744', 26, 1); P(-12, -4, '#b9c2cf', 24, 1);
  P(-10, -13, '#26232f', 20, 7); P(-10, -13, '#45414f', 20, 1); P(-9, -10, '#d8dee8', 18, 1);
  // tapered silver body
  for (let y = 0; y < 30; y++) {
    const yy = -14 - y, k = y / 29;
    const w = Math.max(2, Math.round(7 - k * 5 + (k > 0.85 ? (k - 0.85) * 14 : 0)));
    for (let x = -w; x <= w; x++) {
      const u = (x + w) / (2 * w + 0.001);
      const c = u < 0.18 ? '#ffffff' : u < 0.45 ? '#dfe5ee' : u < 0.75 ? '#b4bdca' : '#7d8796';
      P(x, yy, c);
    }
  }
  // football (tilted, as if on a kicking tee)
  const fx = 1, fy = -51, ang = -0.55, rx = 11, ry = 6.2;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let y = -12; y <= 12; y++) for (let x = -13; x <= 13; x++) {
    const u = (x * ca + y * sa) / rx, v = (-x * sa + y * ca) / ry;
    const d = u * u + v * v;
    if (d > 1) continue;
    let c = '#c3cbd7';
    const light = -u * 0.5 - v * 0.8;
    if (light > 0.45) c = '#ffffff'; else if (light > 0.05) c = '#e3e8ef'; else if (light < -0.55) c = '#7b8594'; else if (light < -0.2) c = '#9ea8b6';
    if (Math.abs(v) < 0.14 && Math.abs(u) < 0.42) c = '#6b7482';                           // lace seam
    if (Math.abs(v) < 0.42 && Math.abs(u) < 0.4 && Math.abs((u * 10) % 2) < 0.45) c = '#6b7482'; // laces
    P(fx + x, fy + y, c);
  }
  // sparkles
  for (let i = 0; i < 4; i++) {
    const ph = (t * 0.9 + i * 0.27) % 1;
    if (ph > 0.35) continue;
    const a = Math.sin(ph / 0.35 * Math.PI);
    const px = [[-4, -55], [6, -46], [-2, -30], [3, -20]][i];
    const L = Math.round(1 + a * 3);
    P(px[0], px[1] - L, '#ffffff', 1, 2 * L + 1); P(px[0] - L, px[1], '#ffffff', 2 * L + 1, 1);
  }
}

function drawGoalpost(ctx, x, camX, front) {
  const X = sx(x, camX);
  if (X < -20 || X > VIEW_W + 20) return;
  const yc = sy(MID_Y), hw = Math.round(3.08 * YDY);
  ctx.fillStyle = '#f5d300';
  if (!front) { // base post + crossbar (drawn before players)
    ctx.fillRect(X - 1, yc - 14, 2, 14);
    ctx.fillStyle = '#c9a800'; ctx.fillRect(X - 1, yc, 3, 1);
    return;
  }
  ctx.fillStyle = '#f5d300';
  ctx.fillRect(X - 1, yc - hw - 14, 2, hw * 2 + 1); // crossbar seen from above-ish
  ctx.fillRect(X - 1, yc - hw - 40, 2, 26);          // upright 1
  ctx.fillRect(X - 1, yc + hw - 40, 2, 26);          // upright 2 (top-down: drawn upward)
}

// ---- line markers ----
// broadcast-style lines "painted" on the turf: a soft glow edge, a bright core, players drawn over them
function drawMarkers(ctx, camX, los, firstDown) {
  const FIELD_TOP = sy(0), FIELD_BOT = sy(FIELD_W), H = FIELD_BOT - FIELD_TOP;
  const line = (x, core, glow) => {
    const X = sx(x, camX);
    if (X < -4 || X > VIEW_W + 4) return;
    ctx.fillStyle = glow; ctx.fillRect(X - 1, FIELD_TOP, 4, H);
    ctx.fillStyle = core; ctx.fillRect(X, FIELD_TOP, 2, H);
  };
  line(los, 'rgba(80,140,255,0.9)', 'rgba(80,140,255,0.22)');
  if (firstDown != null && firstDown <= 100) line(firstDown, 'rgba(255,224,0,0.92)', 'rgba(255,224,0,0.22)');
}

// ---- pixel primitives ----
function thickLine(ctx, x0, y0, x1, y1, w) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sxx = x0 < x1 ? 1 : -1, syy = y0 < y1 ? 1 : -1;
  let err = dx + dy, o = Math.floor((w - 1) / 2);
  for (let i = 0; i < 64; i++) {
    ctx.fillRect(x0 - o, y0 - o, w, w);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sxx; }
    if (e2 <= dx) { err += dx; y0 += syy; }
  }
}

// ---- body builds (torso / leg / arm thickness in pixels) ----
const BUILDS = {
  OL: { t: 7, l: 3, a: 3, gut: true }, DL: { t: 7, l: 3, a: 3, gut: true },
  TE: { t: 6, l: 3, a: 3 }, LB: { t: 6, l: 3, a: 3 }, RB: { t: 6, l: 3, a: 3 },
  QB: { t: 5, l: 3, a: 2 }, WR: { t: 5, l: 2, a: 2 }, CB: { t: 5, l: 2, a: 2 }, S: { t: 5, l: 3, a: 2 },
  K: { t: 5, l: 2, a: 2 }, P: { t: 5, l: 2, a: 2 }, _: { t: 5, l: 2, a: 2 },
};
// ---- skeleton poses (facing +x, feet at 0, y up negative) ----
function poseFor(pl, t) {
  const ph = pl.phase || 0;
  const s = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 2);
  switch (pl.pose) {
    case 'run': case 'carry': case 'backpedal': {
      const bob = -Math.round(Math.abs(c));
      const lean = pl.pose === 'backpedal' ? -1 : 1.2;
      const st = pl.stride || 1;
      const fa = [s * 3.4 * st, -Math.max(0, c) * 2.4 * st], fb = [-s * 3.4 * st, -Math.max(0, -c) * 2.4 * st];
      return {
        hip: [0, -6 + bob], feet: [fa, fb],
        knees: [[fa[0] * 0.45 + 1.2, -3.2 + bob - Math.max(0, c)], [fb[0] * 0.45 + 1.2, -3.2 + bob - Math.max(0, -c)]],
        sh: [lean, -11 + bob], head: [lean + 0.5, -14 + bob],
        hands: pl.pose === 'carry' ? [[2.5, -8.5 + bob], [-s * 2.5 + 0.5, -8 + bob]] : [[-s * 2.8 + 0.8, -7.5 + bob], [s * 2.8 + 0.8, -7.5 + bob]],
        ball: pl.pose === 'carry' ? [2.5, -9 + bob] : null,
      };
    }
    case 'stance3': return { hip: [-1.5, -5], feet: [[-2.5, 0], [1.5, 0]], knees: [[0, -3], [3, -3]], sh: [3, -7], head: [5, -9], hands: [[5.5, 0], [2, -4]] };
    case 'stance2': return { hip: [0, -6], feet: [[1.5, 0], [-2, 0]], knees: [[1.8, -3], [-0.5, -3]], sh: [1.8, -10.5], head: [2.4, -13.5], hands: [[2.5, -7], [0.5, -7]] };
    case 'qbuc': return { hip: [-0.5, -6], feet: [[1.5, 0], [-1.5, 0]], knees: [[1.5, -3], [-1, -3]], sh: [1, -10.5], head: [1.8, -13.5], hands: [[3.5, -6.5], [3, -7]] };
    case 'qbgun': return { hip: [0, -6], feet: [[1.5, 0], [-1.5, 0]], knees: [[1.2, -3], [-1.2, -3]], sh: [0.6, -11], head: [1.2, -14], hands: [[2.5, -8.5], [2, -9]] };
    case 'set': { // QB holding in pocket, ball up
      const sh = Math.sin(t * 9) * 0.6;
      return { hip: [0, -6], feet: [[1.8 + sh, 0], [-1.8, 0]], knees: [[1.5, -3], [-1.2, -3]], sh: [0.3, -11], head: [0.8, -14], hands: [[2.6, -9.5], [3.2, -9]], ball: [3, -10] };
    }
    case 'windup': { // ball cocked behind the ear, lead arm aims, front foot strides toward target
      const k = clamp(pl.poseT / 0.12, 0, 1), L = (a, b) => a + (b - a) * k;
      return { hip: [L(0, -0.6), -6], feet: [[L(1.8, 3.4), 0], [-2, 0]], knees: [[L(1.5, 2.8), -3.2], [-1.4, -3]],
        sh: [L(0.3, -0.9), -11], head: [L(0.8, 0.2), -14], hands: [[L(1.8, -3.2), L(-11, -14)], [L(2.4, 4.2), L(-10, -11.5)]], ball: [L(2.2, -3.4), L(-11.5, -14.6)] };
    }
    case 'throw': { // release over the top, then follow through across the body and drag the back foot
      const k = clamp(pl.poseT / 0.34, 0, 1);
      if (k < 0.25) { const j = k / 0.25; return { hip: [0, -6], feet: [[3.4, 0], [-2.2, 0]], knees: [[2.9, -3.2], [-1.6, -3]], sh: [j * 1.2 - 0.6, -11], head: [0.6 + j, -14], hands: [[-2 + j * 5.5, -15 + j * 2], [3.5 - j * 3, -10 + j * 2]] }; }
      const j = (k - 0.25) / 0.75;
      return { hip: [0.6 + j * 0.5, -6 + j * 0.3], feet: [[3.6, 0], [-2.4 + j * 2, -j * 1.6]], knees: [[3.1, -3.1], [-1.2 + j * 1.5, -3.2 - j * 0.8]], sh: [1.6 + j * 0.6, -10.6 + j * 0.4], head: [2.4 + j * 0.5, -13.6 + j * 0.4],
        hands: [[3.5 + j * 0.5 - j * j * 2, -10.5 + j * 4.5], [-0.5, -7.5]] };
    }
    case 'rush': { // pass rusher: alternating swim / rip moves into the blocker
      const w = Math.sin(t * 9 + (pl.seed || 0));
      return { hip: [-1.3, -5.3], feet: [[1.6, 0], [-3, 0]], knees: [[2.3, -2.9], [-1.8, -2.6]], sh: [2.4, -9.6], head: [3.4, -12],
        hands: w > 0 ? [[3.5 + w, -14], [5, -8]] : [[5, -8.5], [3 - w, -13.5]] };
    }
    case 'stiff': { // ball carrier: ball high and tight, free arm locked out
      const bob = -Math.round(Math.abs(Math.cos(ph * Math.PI * 2)));
      const st = pl.stride || 1, fa = [s * 3.4 * st, -Math.max(0, c) * 2.4 * st], fb = [-s * 3.4 * st, -Math.max(0, -c) * 2.4 * st];
      return { hip: [0, -6 + bob], feet: [fa, fb], knees: [[fa[0] * 0.45 + 1.2, -3.2 + bob - Math.max(0, c)], [fb[0] * 0.45 + 1.2, -3.2 + bob - Math.max(0, -c)]],
        sh: [1.6, -10.8 + bob], head: [2.2, -13.8 + bob], hands: [[-0.2, -9 + bob], [6.4, -10.5 + bob]], ball: [0.4, -9.4 + bob] };
    }
    case 'handoff': return { hip: [0, -6], feet: [[2, 0], [-1.5, 0]], knees: [[1.8, -3], [-1, -3]], sh: [1, -10.5], head: [1.5, -13.5], hands: [[4, -8], [3.5, -8.5]] };
    case 'block': {
      const ch = Math.sin(t * 14 + (pl.seed || 0)) * 0.8;
      return { hip: [-1, -5.5], feet: [[1.5 + ch, 0], [-2.5 - ch, 0]], knees: [[2, -3], [-1.5, -3]], sh: [2.2, -9.5], head: [3.2, -12], hands: [[5.2, -8.5], [5, -7.5]] };
    }
    case 'catch': return { hip: [0, -6.5], feet: [[1.5, 0], [-1.5, -0.5]], knees: [[1.6, -3.4], [-1, -3.4]], sh: [0.4, -11.5], head: [0.8, -14.5], hands: [[1.8, -17.5], [0.6, -17.5]] };
    case 'jump': return { hip: [0, -6], feet: [[1, 0], [-1, -1]], knees: [[1.5, -3.5], [-1, -3.5]], sh: [0.2, -11], head: [0.6, -14], hands: [[0.8, -17], [-0.6, -17]], lift: 3 };
    case 'juke': return { hip: [-0.5, -5], feet: [[3.5, 0], [-3.5, 0]], knees: [[2.5, -2.5], [-2.2, -2.5]], sh: [-0.8, -9.5], head: [-0.4, -12.5], hands: [[2.5, -8], [-3, -7]], ball: [2.5, -8.5] };
    case 'kick': {
      const k = clamp(pl.poseT / 0.4, 0, 1);
      return { hip: [0, -6], feet: [[-1, 0], [k * 5 - 2, -k * 6]], knees: [[-0.5, -3], [k * 3, -3 - k * 3]], sh: [-0.6 * k, -11], head: [-0.2, -14], hands: [[-3, -9], [3, -9]] };
    }
    case 'celebrate': {
      const j = Math.abs(Math.sin(t * 8)) * 3;
      return { hip: [0, -6], feet: [[1.5, 0], [-1.5, 0]], knees: [[1.5, -3], [-1.5, -3]], sh: [0, -11], head: [0.3, -14], hands: [[3, -17 + (Math.sin(t * 16) > 0 ? 1 : 0)], [-2.5, -17]], lift: j };
    }
    case 'stand': { const br = Math.sin(t * 2 + (pl.seed || 0)) > 0.6 ? 0.4 : 0; return { hip: [0, -6], feet: [[1.2, 0], [-1.2, 0]], knees: [[0.8, -3], [-0.8, -3]], sh: [0.2, -11 + br], head: [0.5, -14 + br], hands: [[1.6, -6.5], [-1.4, -6.5]] }; }
    case 'clip': return { hip: [0, -6], feet: [[1.2, 0], [-1.2, 0]], knees: [[0.8, -3], [-0.8, -3]], sh: [0.2, -11], head: [0.6, -14], hands: [[2.6, -8.5], [1.4, -12.5]] };
    case 'hands': return { hip: [0, -6], feet: [[1.2, 0], [-1.2, 0]], knees: [[0.8, -3], [-0.8, -3]], sh: [0.2, -11], head: [0.5, -13.5], hands: [[1.2, -14], [-0.5, -14]] };
    case 'clap': { const k = Math.sin(t * 16 + (pl.seed || 0)) > 0; return { hip: [0, -6], feet: [[1.2, 0], [-1.2, 0]], knees: [[0.8, -3], [-0.8, -3]], sh: [0.2, -11], head: [0.5, -14], hands: k ? [[2.4, -10], [1.6, -10]] : [[3.6, -10.5], [0.2, -10.5]] }; }
    case 'cheer': { // pom-pom routine: high V, hands on hips, punch out — on a loop
      const k = Math.floor(t * 2.6 + (pl.seed || 0)) % 4, kick = k === 3 && Math.sin(t * 5.2 + (pl.seed || 0)) > 0;
      const H = [[[3.5, -17], [-3, -17]], [[2, -7], [-1.5, -7]], [[5.5, -11], [-4.5, -11]], [[1.5, -18], [0, -9]]][k];
      return { hip: [0, -6], feet: kick ? [[1.2, 0], [4, -6]] : [[1.2, 0], [-1.2, 0]], knees: kick ? [[0.8, -3], [3, -6.5]] : [[0.8, -3], [-0.8, -3]], sh: [0.2, -11], head: [0.4, -14], hands: H };
    }
    case 'kneel': return { hip: [-0.5, -3.5], feet: [[2.5, 0], [-3, 0]], knees: [[2.8, -3.2], [-1, 0]], sh: [0.3, -8.5], head: [0.6, -11.5], hands: [[2.6, -9.5], [2, -8]] };
    case 'td': return { hip: [0, -6], feet: [[1.3, 0], [-1.3, 0]], knees: [[0.9, -3], [-0.9, -3]], sh: [0.2, -11], head: [0.4, -14], hands: [[1.6, -19], [-1.2, -19]] };
    case 'wave': { const w = Math.sin(t * 9) * 2.5; return { hip: [0, -6], feet: [[1.3, 0], [-1.3, 0]], knees: [[0.9, -3], [-0.9, -3]], sh: [0.2, -11], head: [0.4, -14], hands: [[4 + w * 0.3, -9.5 + w], [-3.5 - w * 0.3, -9.5 - w]] }; }
    case 'point': return { hip: [0, -6], feet: [[1.3, 0], [-1.3, 0]], knees: [[0.9, -3], [-0.9, -3]], sh: [0.2, -11], head: [0.6, -14], hands: [[5.5, -11], [-1.4, -6.5]] };
    case 'hurdle': { // leading leg shoots out flat, trailing leg tucks, ball high and tight
      const k = clamp((pl.poseT || 0) / 0.55, 0, 1);
      return { hip: [0, -6], feet: [[5, -4.5], [-3.8, -2.2]], knees: [[3, -5.6], [-1.6, -4.8]], sh: [1.6, -11], head: [2.2, -14], hands: [[2.5, -9], [-1.5, -11.5]], ball: [2.5, -9.5], lift: Math.round(Math.sin(k * Math.PI) * 6) };
    }
    case 'wrap': return { hip: [0, -6], feet: [[1.5, 0], [-2.8, -0.6]], knees: [[2, -3], [-1.6, -3]], sh: [2.6, -10], head: [3.6, -12.5], hands: [[6.2, -9], [5.6, -7.8]] };
    case 'spike': { // ball raised, then slammed into the turf
      const k = clamp((pl.poseT || 0) / 0.5, 0, 1);
      if (k < 0.45) return { hip: [0, -6], feet: [[1.5, 0], [-1.5, 0]], knees: [[1.4, -3], [-1.2, -3]], sh: [0, -11], head: [0.4, -14], hands: [[1, -18], [-2, -9]], ball: [1, -19] };
      return { hip: [0.3, -5.6], feet: [[2, 0], [-1.6, 0]], knees: [[2, -3], [-1.2, -3]], sh: [1.6, -10], head: [2.2, -13], hands: [[3.5, -3], [-2.5, -12]], ball: [4, -0.5] };
    }
    case 'dance': {
      const w = Math.sin(t * 10 + (pl.seed || 0));
      return { hip: [w * 0.8, -6], feet: [[1.5 + w, 0], [-1.5 + w, -Math.max(0, w) * 2]], knees: [[1.4 + w, -3], [-1.2 + w, -3 - Math.max(0, w)]], sh: [-w * 0.6, -11], head: [0.3 - w * 0.5, -14], hands: [[3, -9 + w * 3], [-3, -9 - w * 3]] };
    }
    case 'flex': return { hip: [0, -6], feet: [[2, 0], [-2, 0]], knees: [[1.8, -3], [-1.8, -3]], sh: [0, -11.5], head: [0.4, -14.5], hands: [[3.8, -13.8], [-3.8, -13.8]] };
    case 'bow': return { hip: [0, -6], feet: [[1.3, 0], [-1.3, 0]], knees: [[1, -3], [-1, -3]], sh: [3, -9.4], head: [4.4, -11], hands: [[2.2, -5.4], [-1, -6]] };
    case 'help': return { hip: [-0.5, -5.5], feet: [[2, 0], [-2, 0]], knees: [[2.2, -3], [-1, -3]], sh: [2, -9.5], head: [3, -12], hands: [[5, -4], [0, -7]] };
    case 'dejected': return { hip: [0, -6], feet: [[1.2, 0], [-1.2, 0]], knees: [[0.8, -3], [-0.8, -3]], sh: [0.4, -10.8], head: [1.2, -13.2], hands: [[2.2, -6.5], [-1.8, -6.5]] };
    default: return poseFor({ pose: 'stance2' }, t);
  }
}
function rotPose(P, ang, lift) {
  const r = ([x, y]) => [x * Math.cos(ang) - y * Math.sin(ang), x * Math.sin(ang) + y * Math.cos(ang) - (lift || 0)];
  const o = {};
  for (const k in P) {
    const v = P[k];
    if (!v || typeof v === 'number') { o[k] = v; continue; }
    o[k] = Array.isArray(v[0]) ? v.map(r) : r(v);
  }
  return o;
}

function drawPlayer(ctx, X, Y, pl, t) {
  let P = poseFor(pl, t);
  { // athletic proportions: stretch the body (longer legs and torso) but keep the head the same size on the shoulders
    const SY = 1.2, S = {};
    for (const k in P) { const v = P[k]; S[k] = !v || typeof v === 'number' ? v : Array.isArray(v[0]) ? v.map(q => [q[0], q[1] * SY]) : [v[0], v[1] * SY]; }
    if (P.head && P.sh) S.head = [P.head[0], P.sh[1] * SY + (P.head[1] - P.sh[1])];
    P = S;
  }
  let f = pl.face || 1;
  if (pl.spinT > 0) f = Math.floor(pl.spinT / 0.06) % 2 ? -f : f;
  // falls and dives rotate the whole skeleton
  if (pl.fall) {
    const k = clamp(pl.fallT / 0.35, 0, 1);
    const ang = pl.fall * (Math.PI / 2) * (k < 1 ? k * k : 1) * 0.95;
    const lift = pl.diving ? Math.sin(k * Math.PI) * 4 : 0;
    P = rotPose(pl.carrying ? Object.assign(P, { ball: [2.5, -9] }) : P, ang, lift);
  } else if (pl.stumble > 0) {
    P = rotPose(P, -0.35 * Math.sin(pl.stumble * 10), 0);
  }
  const lift = P.lift || 0;
  const X0 = Math.round(X), Y0 = Math.round(Y - lift);
  const px = (p) => X0 + Math.round(p[0] * f);
  const py = (p) => Y0 + Math.round(p[1]);
  const C = pl.col;
  // shadow
  { // stepped pixel-oval shadow, darker where the feet meet the turf
    const sX = Math.round(X), sY = Math.round(Y), wide = (BUILDS[pl.pos] || BUILDS._).t >= 7 ? 1 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(sX - 3 - wide, sY - 2, 7 + wide * 2, 1); ctx.fillRect(sX - 5 - wide, sY - 1, 11 + wide * 2, 2); ctx.fillRect(sX - 3 - wide, sY + 1, 7 + wide * 2, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(sX - 3, sY - 1, 7, 2);
  }
  if (pl.ring) { ctx.fillStyle = pl.ring; ctx.fillRect(Math.round(X) - 5, Math.round(Y) + 1, 11, 1); ctx.fillRect(Math.round(X) - 6, Math.round(Y), 1, 1); ctx.fillRect(Math.round(X) + 6, Math.round(Y), 1, 1); }
  // body build by position: linemen are wide and thick-limbed, skill players lean
  const bd = BUILDS[pl.pos] || BUILDS._, tw = bd.t, lw = bd.l, aw = bd.a;
  const padded = !pl.headwear;
  // gear each real player always wears the same way (rolled from his id): arm sleeves, wrist tape, cleats, visor, towel
  const acc = pl.p && pl.p.id != null && typeof x4Hash === 'function' ? x4Hash('gear|' + pl.p.id) : 0;
  const gSleeve = acc && padded ? [null, null, null, '#141418', '#f0f0f0', C.jersey][acc % 6] : null;
  const gTape = acc && padded && (acc >>> 3) % 3 === 0;
  const gCleat = acc && (acc >>> 5) % 3 === 0 ? '#ececec' : '#0d0d12';
  const gVisor = acc && padded && (acc >>> 7) % 4 === 0 ? ((acc >>> 9) % 2 ? '#141420' : '#7fa6c8') : null;
  const gTowel = acc && padded && /^(QB|WR|RB|CB|S|TE)$/.test(pl.pos || '') && (acc >>> 11) % 3 === 0;
  // Shaded palette: shade() is memoised, but each call still builds a cache key and
  // looks it up. A player draws ~22 shaded colours every frame (both legs, both arms,
  // jersey, helmet), all of them fixed by his uniform, skin and gear. Compute them
  // once per player and reuse; pl objects live for a whole match, so this is a hit
  // on every later frame.
  const palKey = C.jersey + C.pants + C.sock + C.helmet + C.stripe + (C.trim || '') + (C.glove || '') + (C.mask || '') + (pl.skin || '') + (gSleeve || '') + gCleat + (pl.poms || '') + acc;
  let PAL = _palCache.get(pl);
  if (!PAL || PAL.k !== palKey) {
    const pantsD = shade(C.pants, -0.25);
    PAL = {
      k: palKey,
      pantsD, pantsDHi: shade(pantsD, 0.22), pantsDLo: shade(pantsD, -0.12), pantsDLt: shade(pantsD, 0.1),
      sockD: shade(C.sock, -0.25),
      trimD: C.trim ? shade(C.trim, -0.3) : null, trimD2: C.trim ? shade(C.trim, -0.35) : null,
      pantsHi: shade(C.pants, 0.22), pantsLo: shade(C.pants, -0.12), pantsLt: shade(C.pants, 0.1),
      cleatD: shade(gCleat, -0.3),
      skinD: shade(pl.skin, -0.25), skinDD: shade(pl.skin, -0.4), skinLo: shade(pl.skin, -0.16),
      skinBrim: shade(pl.skin, -0.2), skinNose: shade(pl.skin, -0.14),
      jerseyD: shade(C.jersey, -0.3), jerseyHi: shade(C.jersey, 0.22), jerseyLo: shade(C.jersey, -0.24),
      jerseyDk: shade(C.jersey, -0.35), jerseyLt: shade(C.jersey, 0.18),
      gloveD: C.glove ? shade(C.glove, -0.25) : null,
      helmD: shade(C.helmet, -0.28), helmLit: shade(C.helmet, 0.25), stripeD: shade(C.stripe, -0.3),
      sleeveD: gSleeve ? shade(gSleeve, -0.3) : null, pomsD: pl.poms ? shade(pl.poms, -0.3) : null,
    };
    _palCache.set(pl, PAL);
  }
  // torso: shoulder pads wide, tapering to a narrower waist (linemen stay thick through the gut)
  const torso = (sx, sy, hx, hy, grow) => {
    const n = Math.max(1, Math.round(Math.hypot(hx - sx, hy - sy)));
    for (let k = 0; k <= n; k++) {
      const u = k / n, w = Math.max(2, Math.round((padded ? (u < 0.3 ? tw + 1 : tw + 1 - (u - 0.3) / 0.7 * (bd.gut ? 1 : 2)) : tw) + grow)), o = Math.floor((w - 1) / 2);
      ctx.fillRect(Math.round(sx + (hx - sx) * u) - o, Math.round(sy + (hy - sy) * u) - o, w, w);
    }
  };
  // elbows bend down and back like a real arm (two-bone IK) instead of a straight line
  const elbow = (i) => {
    const sh = [P.sh[0], P.sh[1] + 1], h = P.hands[i];
    const dx = h[0] - sh[0], dy = h[1] - sh[1], L = Math.hypot(dx, dy) || 1, seg = 3.4;
    const off = L < seg * 2 ? Math.sqrt(seg * seg - (L / 2) * (L / 2)) : 0;
    let nx = -dy / L, ny = dx / L;
    if (ny < 0 || (Math.abs(ny) < 0.2 && nx > 0)) { nx = -nx; ny = -ny; }
    return [sh[0] + dx / 2 + nx * off * 0.85 - 0.3, sh[1] + dy / 2 + ny * off * 0.85];
  };
  const leg = (i, dark) => {
    const pants = dark ? PAL.pantsD : C.pants, sock = dark ? PAL.sockD : C.sock;
    ctx.fillStyle = pants;
    thickLine(ctx, px(P.hip), py(P.hip), px(P.knees[i]), py(P.knees[i]), lw);
    if (padded && C.trim) { // pant-leg stripe down the outside of the thigh
      ctx.fillStyle = dark ? PAL.trimD : C.trim;
      thickLine(ctx, px(P.hip) + (f > 0 ? -1 : 1), py(P.hip), px(P.knees[i]) + (f > 0 ? -1 : 1), py(P.knees[i]) - 1, 1);
    }
    ctx.fillStyle = sock;
    thickLine(ctx, px(P.knees[i]), py(P.knees[i]), px(P.feet[i]), py(P.feet[i]), Math.max(2, lw - 1));
    if (padded) {
      ctx.fillStyle = dark ? PAL.pantsDHi : PAL.pantsHi; ctx.fillRect(px(P.knees[i]) - (f > 0 ? 0 : 1), py(P.knees[i]) - 1, 2, 1); // knee pad
      ctx.fillStyle = dark ? PAL.pantsDLo : PAL.pantsLt; // light on the front of the thigh
      ctx.fillRect(Math.round((px(P.hip) + px(P.knees[i])) / 2) + (f > 0 ? 1 : -1), Math.round((py(P.hip) + py(P.knees[i])) / 2), 1, 2);
      if (C.trim) { ctx.fillStyle = dark ? PAL.trimD : C.trim; ctx.fillRect(px(P.knees[i]) - 1, py(P.knees[i]) + 1, Math.max(2, lw - 1), 1); } // sock stripe
    }
    // cleat: heel + toe pointing the way he faces, with a sole line
    const fx = px(P.feet[i]), fy = py(P.feet[i]);
    ctx.fillStyle = dark ? PAL.cleatD : gCleat;
    ctx.fillRect(fx - (f > 0 ? 1 : 2), fy - 1, 4, 2);
    ctx.fillStyle = gCleat === '#0d0d12' ? '#2a2a34' : '#8a8a96'; ctx.fillRect(fx - (f > 0 ? 1 : 2), fy, 4, 1);
    if (!dark && padded && gCleat === '#0d0d12') { ctx.fillStyle = '#e8e8e8'; ctx.fillRect(fx + (f > 0 ? 2 : -2), fy - 1, 1, 1); }
  };
  const arm = (i, dark) => {
    const sh = [P.sh[0], P.sh[1] + 1], el = elbow(i), h = P.hands[i];
    const sk = dark ? PAL.skinD : pl.skin, arm2 = gSleeve ? (dark ? PAL.sleeveD : gSleeve) : sk;
    if (padded) { // short sleeve over the pads, bare (or sleeved) bicep below it
      const mx = sh[0] + (el[0] - sh[0]) * 0.5, my = sh[1] + (el[1] - sh[1]) * 0.5;
      ctx.fillStyle = arm2; thickLine(ctx, px([mx, my]), py([mx, my]), px(el), py(el), aw);
      ctx.fillStyle = dark ? PAL.jerseyD : C.jersey; thickLine(ctx, px(sh), py(sh), px([mx, my]), py([mx, my]), aw);
      if (C.trim) { ctx.fillStyle = dark ? PAL.trimD : C.trim; ctx.fillRect(px([mx, my]) - (aw > 2 ? 1 : 0), py([mx, my]), aw > 2 ? 2 : 1, 1); } // sleeve hem stripe
    } else {
      ctx.fillStyle = dark ? PAL.jerseyD : C.jersey;
      thickLine(ctx, px(sh), py(sh), px(el), py(el), aw);
    }
    ctx.fillStyle = padded ? arm2 : sk;
    thickLine(ctx, px(el), py(el), px(h), py(h), Math.max(1, aw - 1));
    if (!gSleeve) { ctx.fillStyle = dark ? PAL.skinDD : PAL.skinLo; ctx.fillRect(px(el), py(el) + 1, 1, 1); } // shadow under the elbow
    if (gTape) { ctx.fillStyle = dark ? '#b8b8b8' : '#f4f4f4'; ctx.fillRect(Math.round((px(el) + px(h) * 2) / 3), Math.round((py(el) + py(h) * 2) / 3), 1, 1); } // wrist tape
    ctx.fillStyle = C.glove ? (dark ? PAL.gloveD : C.glove) : (dark ? PAL.skinD : pl.skin);
    ctx.fillRect(px(h) - (aw > 2 ? 1 : 0), py(h) - (aw > 2 ? 1 : 0), aw > 2 ? 2 : 2, aw > 2 ? 2 : 1);
  };
  // dark outline pass so sprites pop off the turf
  ctx.fillStyle = '#120e1e';
  for (const i of [0, 1]) {
    thickLine(ctx, px(P.hip), py(P.hip), px(P.knees[i]), py(P.knees[i]), lw + 2);
    thickLine(ctx, px(P.knees[i]), py(P.knees[i]), px(P.feet[i]), py(P.feet[i]), lw + 1);
    ctx.fillRect(px(P.feet[i]) - (f > 0 ? 2 : 3), py(P.feet[i]) - 2, 6, 3);
    const sh0 = [P.sh[0], P.sh[1] + 1], el = elbow(i);
    thickLine(ctx, px(sh0), py(sh0), px(el), py(el), aw + 2);
    thickLine(ctx, px(el), py(el), px(P.hands[i]), py(P.hands[i]), aw + 1);
  }
  torso(px(P.sh), py(P.sh) + 1, px(P.hip), py(P.hip) - 1, 2);
  ctx.fillRect(px(P.sh) - (tw >> 1) - 2, py(P.sh) - 1, tw + 4, 4);
  // looks (hair style / facial hair) for real players; helmet outline is the big chunky shell
  const LK = pl.headwear ? null : (pl.p && typeof x4Look === 'function' ? x4Look(pl.p) : pl.look || null);
  const hx = px(P.head), hy = py(P.head);
  const hr = (dx, dy, w, h) => ctx.fillRect(f > 0 ? hx + dx : hx - dx - w + 1, hy + dy, w, h);
  if (pl.headwear) ctx.fillRect(px(P.head) - 3, py(P.head) - 4, 8, 8);
  else {
    hr(-3, -6, 6, 1); hr(-4, -5, 8, 8); hr(4, -2, 1, 5); hr(-3, 3, 6, 1);
    if (LK) x4HangOutline(hr, LK.hair);
  }
  leg(1, true);
  arm(1, true);
  // torso: jersey with shading, shoulder pads, number and hem
  const sx = px(P.sh), sy = py(P.sh), hx0 = px(P.hip), hy0 = py(P.hip);
  ctx.fillStyle = C.jersey;
  torso(sx, sy + 1, hx0, hy0 - 1, 0);
  if (padded) { // shoulder pads sit wider than the chest
    ctx.fillStyle = C.jersey; ctx.fillRect(sx - (tw >> 1) - 1, sy, tw + 2, 2);
    ctx.fillStyle = PAL.jerseyHi; ctx.fillRect(sx - (tw >> 1) - 1, sy, tw + 2, 1);
  } else { ctx.fillStyle = PAL.jerseyLt; ctx.fillRect(sx - 1, sy, 3, 1); }
  ctx.fillStyle = PAL.jerseyLo; // back-side shading
  const bo = f > 0 ? -(tw >> 1) : (tw >> 1) - (tw % 2 ? 0 : 1);
  thickLine(ctx, sx + bo, sy + 2, hx0 + bo, hy0 - 1, 1);
  if (bd.gut && padded) { ctx.fillStyle = C.jersey; ctx.fillRect(hx0 + (f > 0 ? 1 : -2), hy0 - 3, 2, 2); }
  if (pl.stripes) { // referee stripes
    ctx.fillStyle = '#111';
    thickLine(ctx, sx - 1, sy + 1, hx0 - 1, hy0 - 1, 1);
    thickLine(ctx, sx + 1, sy + 1, hx0 + 1, hy0 - 1, 1);
  } else if (padded) {
    ctx.fillStyle = C.trim; // jersey number block with a shadow
    const nx0 = Math.round((sx + hx0) / 2) - 1, ny0 = sy + 2;
    ctx.fillRect(nx0, ny0, 2, 3);
    ctx.fillStyle = PAL.trimD2; ctx.fillRect(nx0 + 1, ny0 + 2, 1, 1);
    ctx.fillStyle = PAL.jerseyDk; ctx.fillRect(hx0 - (tw >> 1), hy0 - 2, tw, 1); // jersey hem / belt line
  }
  ctx.fillStyle = C.pants;
  ctx.fillRect(hx0 - (tw >> 1), hy0 - 1, tw, 2);
  if (gTowel) { ctx.fillStyle = '#f4f4f4'; ctx.fillRect(hx0 + (f > 0 ? 1 : -1), hy0 - 1, 1, 3); ctx.fillStyle = '#c8c8c8'; ctx.fillRect(hx0 + (f > 0 ? 1 : -1), hy0 + 2, 1, 1); } // towel tucked in the front
  leg(0, false);
  if (pl.headwear) { // coaches, refs, sideline players without helmets
    ctx.fillStyle = pl.skin; ctx.fillRect(hx - 2, hy - 2, 4, 4);
    if (pl.headwear === 'cap') {
      ctx.fillStyle = C.helmet; ctx.fillRect(hx - 2, hy - 3, 4, 2); ctx.fillRect(hx + (f > 0 ? 2 : -3), hy - 2, 2, 1);
    } else {
      ctx.fillStyle = pl.hair || '#2a1a0e'; ctx.fillRect(hx - 2, hy - 3, 4, 1); ctx.fillRect(hx + (f > 0 ? -2 : 1), hy - 2, 1, 2);
      if (pl.longHair) { ctx.fillRect(hx + (f > 0 ? -3 : 2), hy - 2, 1, 5); ctx.fillRect(hx + (f > 0 ? -2 : 1), hy, 1, 3); ctx.fillStyle = pl.col.trim || '#fff'; ctx.fillRect(hx + (f > 0 ? -3 : 2), hy - 2, 1, 1); } // ponytail + bow
    }
    ctx.fillStyle = '#111'; ctx.fillRect(hx + (f > 0 ? 1 : -2), hy - 1, 1, 1);
    if (pl.headset) { ctx.fillRect(hx + (f > 0 ? -2 : 1), hy - 1, 1, 2); ctx.fillRect(hx + (f > 0 ? 0 : -1), hy + 1, 1, 1); }
    arm(0, false);
    if (pl.poms) { // pom-poms on both hands
      for (const hnd of P.hands) {
        const X = px(hnd), Y = py(hnd);
        ctx.fillStyle = PAL.pomsD; ctx.fillRect(X - 2, Y - 1, 4, 3);
        ctx.fillStyle = pl.poms; ctx.fillRect(X - 1, Y - 2, 3, 3); ctx.fillRect(X - 2, Y - 1, 1, 1); ctx.fillRect(X + 1, Y, 1, 1);
      }
    }
    if (pl.camera) { // pro camera with a long lens, aimed at the field
      const X = px(P.hands[0]), Y = py(P.hands[0]);
      ctx.fillStyle = '#120e1e'; ctx.fillRect(X - (f > 0 ? 2 : 3), Y - 3, 6, 4);
      ctx.fillStyle = '#e8e8e8'; ctx.fillRect(X + (f > 0 ? 2 : -5), Y - 2, 4, 2); // white telephoto lens
      ctx.fillStyle = '#111'; ctx.fillRect(X + (f > 0 ? 5 : -5), Y - 2, 1, 2);
      if (pl.flash) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(X - 3, Y - 6, 7, 3); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(X - 6, Y - 9, 13, 9); }
    }
    if (pl.clip && (pl.pose === 'clip' || pl.pose === 'stand')) { ctx.fillStyle = '#e8e0c8'; ctx.fillRect(px(P.hands[0]) - 1, py(P.hands[0]) - 2, 2, 3); }
    if (pl.whistle) { ctx.fillStyle = '#c8c8c8'; ctx.fillRect(px(P.sh), py(P.sh) + 1, 1, 1); }
    return;
  }
  // chunky helmet: big rounded shell, top stripe, side decal, open face, cage facemask
  const skin = pl.skin;
  if (LK) x4HangHair(ctx, hr, LK, false); // long hair / dreads / braids hang out the back
  ctx.fillStyle = skin; hr(-1, 3, 3, 1); // neck
  ctx.fillStyle = C.helmet;
  hr(-2, -5, 5, 1); hr(-3, -4, 7, 3); hr(-3, -1, 4, 3); hr(-2, 2, 3, 1);
  ctx.fillStyle = PAL.helmD; hr(-3, -1, 1, 3); hr(-2, 2, 3, 1); hr(-3, -4, 1, 1); // shading at the back/bottom
  ctx.fillStyle = PAL.helmLit; hr(-1, -4, 4, 1); // lit crown
  ctx.fillStyle = C.stripe; hr(-2, -5, 5, 1); // stripe over the top
  ctx.fillStyle = C.stripe; hr(-1, -2, 2, 2); ctx.fillStyle = PAL.stripeD; hr(-1, -1, 1, 1); // side decal
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; hr(1, -4, 1, 1); // shine
  ctx.fillStyle = skin; hr(1, -1, 3, 3); hr(1, 2, 2, 1); // face + chin
  ctx.fillStyle = PAL.skinBrim; hr(1, -1, 3, 1); // brim shadow
  ctx.fillStyle = '#16101e'; hr(2, -1, 1, 1); // eye
  ctx.fillStyle = PAL.skinNose; hr(3, 0, 1, 1); // nose shadow
  if (gVisor) { ctx.fillStyle = gVisor; hr(1, -1, 3, 1); if (gVisor !== '#141420') { ctx.fillStyle = '#16101e'; hr(2, -1, 1, 1); } ctx.fillStyle = 'rgba(255,255,255,0.55)'; hr(3, -1, 1, 1); } // visor
  if (LK) x4FaceHair(ctx, hr, LK, skin);
  ctx.fillStyle = C.mask || '#8a8a96'; hr(4, -1, 1, 3); hr(3, 1, 1, 1); // facemask cage
  ctx.fillStyle = '#e8e8e8'; hr(0, 1, 1, 1); // chin strap snap
  arm(0, false);
  // ball
  if (pl.hasBall && P.ball) drawBall(ctx, px(P.ball), py(P.ball), 0);
  else if (pl.hasBall) drawBall(ctx, px(P.hands[0]), py(P.hands[0]) - 1, 0);
  // labels
  if (pl.label) {
    const lx = Math.round(X), ly = Math.round(Y) - 26 - lift;
    ctx.fillStyle = pl.labelBg || '#ffd000';
    ctx.fillRect(lx - 4, ly - 1, 9, 8);
    ctx.fillStyle = '#000'; ctx.fillRect(lx - 4, ly + 7, 9, 1);
    drawText(ctx, pl.label, lx + 1, ly + 1, 1, '#111', 'center');
  }
  if (pl.marker) {
    const lx = Math.round(X), ly = Math.round(Y) - 24 - lift + (Math.floor(t * 4) % 2);
    ctx.fillStyle = pl.marker;
    ctx.fillRect(lx - 2, ly, 5, 1); ctx.fillRect(lx - 1, ly + 1, 3, 1); ctx.fillRect(lx, ly + 2, 1, 1);
  }
}
function drawBall(ctx, x, y, spin) {
  ctx.fillStyle = '#7a3e12';
  if (spin % 2) { ctx.fillRect(x - 1, y - 1, 3, 2); } else { ctx.fillRect(x - 2, y - 1, 4, 2); ctx.fillStyle = '#5a2c0c'; ctx.fillRect(x - 2, y, 1, 1); }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y - 1, 1, 1);
}

// ---- simple synth audio ----
const SFX = {
  ctx: null, on: true,
  init() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.on = false; } } },
  tone(freq, dur, type, vol, slide) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.linearRampToValueAtTime(slide, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.06, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur);
  },
  noise(dur, vol, hp) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || 900;
    s.buffer = b; g.gain.value = vol || 0.1; s.connect(f); f.connect(g); g.connect(c.destination); s.start();
  },
  whistle() { this.tone(2400, 0.25, 'sine', 0.05, 2300); setTimeout(() => this.tone(2450, 0.18, 'sine', 0.05), 90); },
  hike() { this.noise(0.08, 0.15); this.tone(180, 0.1, 'square', 0.05); },
  throwB() { this.tone(500, 0.12, 'triangle', 0.06, 900); },
  catchB() { this.tone(300, 0.07, 'square', 0.05); this.noise(0.05, 0.08); },
  hit() { this.noise(0.18, 0.25); this.noise(0.04, 0.1, 2200); this.tone(90, 0.15, 'square', 0.07, 50); },
  // ---- crowd: a looping murmur that swells on big moments ----
  amb: null, AMB: 0.03,
  crowdStart() {
    this.init();
    if (!this.ctx || this.amb) return;
    try {
      const c = this.ctx, n = c.sampleRate * 3, b = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = b.getChannelData(ch); let l = 0;
        for (let i = 0; i < n; i++) { l = l * 0.82 + (Math.random() * 2 - 1) * 0.18; d[i] = l * 3.2 * (0.75 + 0.25 * Math.sin(i / n * Math.PI * 2 * 7 + ch)); }
      }
      const src = c.createBufferSource(); src.buffer = b; src.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 850; bp.Q.value = 0.5;
      const g = c.createGain(); g.gain.value = 0;
      src.connect(bp); bp.connect(g); g.connect(c.destination); src.start();
      this.amb = { src, g, bp };
      g.gain.setTargetAtTime(this.on ? this.AMB : 0, c.currentTime, 0.6);
    } catch (e) { this.amb = null; }
  },
  crowdStop() {
    if (!this.amb) return;
    const c = this.ctx, a = this.amb; this.amb = null;
    a.g.gain.cancelScheduledValues(c.currentTime); a.g.gain.setTargetAtTime(0, c.currentTime, 0.25);
    try { a.src.stop(c.currentTime + 1.2); } catch (e) { }
  },
  swell(level, dur) {
    if (!this.amb) { this.noise(1.2, 0.08 * level, 600); return; }
    const c = this.ctx, g = this.amb.g.gain, now = c.currentTime;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
    const base = this.base ? this.base() : this.AMB;
    g.setTargetAtTime(this.on ? base + 0.16 * level : 0, now, 0.12);
    g.setTargetAtTime(this.on ? base : 0, now + dur, 0.9);
    this.amb.bp.frequency.setTargetAtTime(1100, now, 0.2); this.amb.bp.frequency.setTargetAtTime(850, now + dur, 1);
    if (!this.on) return;
    const whoos = Math.round(level * 7);
    for (let i = 0; i < whoos; i++) setTimeout(() => { const f = 520 + Math.random() * 380; this.tone(f, 0.5 + Math.random() * 0.5, 'sine', 0.012, f * (1.3 + Math.random() * 0.4)); }, Math.random() * dur * 600);
  },
  boo() { if (!this.on || !this.ctx) return; for (let i = 0; i < 4; i++) setTimeout(() => this.tone(120 + Math.random() * 50, 0.9, 'sawtooth', 0.008, 95), i * 90); },
  clap() { this.noise(0.05, 0.07, 1800); },
  setOn(v) { this.on = v; if (this.amb) this.amb.g.gain.setTargetAtTime(v ? (this.base ? this.base() : this.AMB) : 0, this.ctx.currentTime, 0.2); },
  cheer() { this.swell(1, 2.6); },
  td() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'square', 0.05), i * 120)); this.cheer(); },
  bad() { this.tone(220, 0.25, 'square', 0.05, 110); },
  click() { this.tone(880, 0.04, 'square', 0.03); },
};

// ---- 8-bit music: original chiptune for the title screen and menus ----
// Four voices like an old console sound chip: pulse lead (with a short echo),
// thin pulse arpeggio, triangle bass and noise drums. Notes are scheduled a
// fraction of a second ahead on the Web Audio clock so the tempo stays steady.
const MUSIC = {
  on: (() => { try { return localStorage.getItem('pixelGridiron.music') !== 'off'; } catch (e) { return true; } })(),
  want: null, track: null, timer: null, step: 0, nextT: 0, bus: null, leadBus: null, waves: {}, noiseBuf: null,
  CHORDS: { C: ['C', 'E', 'G'], Am: ['A', 'C', 'E'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'], Em: ['E', 'G', 'B'], Dm: ['D', 'F', 'A'], Fmaj7: ['F', 'A', 'C', 'E'], Em7: ['E', 'G', 'B', 'D'], Am7: ['A', 'C', 'E', 'G'], G6: ['G', 'B', 'D', 'E'], Bb: ['Bb', 'D', 'F'] },
  // lead and bass are written in 8th notes, 8 per bar: a note, '-' holds it, '.' is a rest
  TRACKS: {
    title: { // "Kickoff Anthem": a bright march for the title screen
      bpm: 132,
      chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'],
      lead: `G4 - C5 - E5 - G5 - | A5 - - - E5 - C5 - | F5 - E5 F5 A5 - F5 - | G5 - - - - - . . |
             E5 - G5 - C6 - B5 A5 | G5 - E5 - C5 - E5 - | F5 - A5 - G5 - F5 D5 | E5 - - - D5 - . . |
             A4 C5 F5 A5 G5 - F5 - | G5 D5 B4 D5 G5 - - - | E5 G5 B5 G5 E5 - D5 - | C5 - E5 - A5 - - - |
             F5 - F5 G5 A5 - C6 - | B5 - A5 - G5 - D5 - | C6 - G5 - E5 - G5 - | C6 - - - - - . .`,
      bass: 'r r o r r r o r', arp: 1,
      kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx',
    },
    menu: { // "Front Office": a laid-back groove for the franchise menus
      bpm: 100,
      chords: ['Fmaj7', 'G6', 'Em7', 'Am7', 'Fmaj7', 'G6', 'Em7', 'Am7', 'Dm', 'G', 'C', 'Am', 'Dm', 'Bb', 'G', 'G'],
      lead: `. . A5 - G5 - E5 - | D5 - - - . . B4 D5 | E5 - - - G5 - E5 - | A4 - - - - - . . |
             C5 - F5 - E5 - C5 - | D5 - G5 - F5 - D5 - | E5 - B4 - E5 - G5 - | A5 - - - E5 - C5 - |
             D5 - F5 - A5 - - F5 | G5 - - - B5 - A5 G5 | E5 - - - G5 - C6 - | A5 - - - - - . . |
             F5 - E5 - D5 - F5 - | D5 - - - Bb4 - D5 - | B4 - - - D5 - G5 - | F5 - - - D5 - . .`,
      bass: 'r . . r . f . r', arp: 2,
      kick: 'x.........x.....', snare: '........x.......', hat: 'x.xxx.x.x.xxx.x.',
    },
  },
  midi(n) { const m = /^([A-G])(b|#)?(\d)$/.exec(n); const s = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0); return 12 * (+m[3] + 1) + s; },
  hz(m) { return 440 * Math.pow(2, (m - 69) / 12); },
  pulseWave(duty) {
    const c = SFX.ctx; if (this.waves[duty]) return this.waves[duty];
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return (this.waves[duty] = c.createPeriodicWave(re, im));
  },
  setup() {
    SFX.init(); const c = SFX.ctx; if (!c) return false;
    if (!this.bus) {
      this.bus = c.createGain(); this.bus.gain.value = 0; this.bus.connect(c.destination);
      this.leadBus = c.createGain(); this.leadBus.connect(this.bus);
      const d = c.createDelay(1), fb = c.createGain(), wet = c.createGain();
      fb.gain.value = 0.28; wet.gain.value = 0.32;
      this.leadBus.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(this.bus);
      this.delay = d;
      const n = c.sampleRate * 0.5, b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
      this.noiseBuf = b;
    }
    return true;
  },
  note(t, freq, dur, vol, wave, out, slideTo) {
    const c = SFX.ctx, o = c.createOscillator(), g = c.createGain();
    if (typeof wave === 'number') o.setPeriodicWave(this.pulseWave(wave)); else o.type = wave;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    if (dur > 0.3 && !slideTo) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(freq * 0.012, t + 0.25); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.setTargetAtTime(vol * 0.7, t + 0.02, 0.08);
    g.gain.setTargetAtTime(0, t + dur * 0.92, 0.02);
    o.connect(g); g.connect(out || this.bus); o.start(t); o.stop(t + dur + 0.15);
  },
  hit(t, kind) {
    const c = SFX.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf;
    if (kind === 'kick') { this.note(t, 150, 0.12, 0.55, 'sine', null, 45); f.type = 'lowpass'; f.frequency.value = 300; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06); }
    else if (kind === 'snare') { f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.7; g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14); this.note(t, 220, 0.06, 0.12, 'triangle', null, 140); }
    else { f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.035); }
    s.connect(f); f.connect(g); g.connect(this.bus); s.start(t, Math.random() * 0.3); s.stop(t + 0.2);
  },
  parse(tr) {
    if (tr._lead) return;
    tr._lead = tr.lead.replace(/\|/g, ' ').trim().split(/\s+/);
    tr._bass = tr.bass.split(' ');
  },
  tick() {
    const c = SFX.ctx, tr = this.TRACKS[this.track]; if (!tr || !c) return;
    const s16 = 60 / tr.bpm / 4, bars = tr.chords.length;
    while (this.nextT < c.currentTime + 0.15) {
      const t = this.nextT, s = this.step % (bars * 16), bar = Math.floor(s / 16), pos = s % 16;
      const ch = this.CHORDS[tr.chords[bar]];
      // lead (8th-note grid)
      if (pos % 2 === 0) {
        const i = bar * 8 + pos / 2, tok = tr._lead[i];
        if (tok && tok !== '-' && tok !== '.') {
          let len = 1; while (tr._lead[(i + len) % tr._lead.length] === '-') len++;
          this.note(t, this.hz(this.midi(tok)), len * 2 * s16 * 0.95, 0.16, 0.25, this.leadBus);
        }
        // bass: r = root, o = octave up, f = fifth
        const b = tr._bass[pos / 2];
        if (b && b !== '.') {
          const root = this.midi(ch[0] + '2') + (this.midi(ch[0] + '2') < 40 ? 12 : 0);
          const m = b === 'o' ? root + 12 : b === 'f' ? root + 7 : root;
          this.note(t, this.hz(m), s16 * 1.7, 0.42, 'triangle');
        }
      }
      // arpeggio: chord tones rippling up in 16ths (or 8ths for the slower menu track)
      if (pos % tr.arp === 0) {
        const k = (pos / tr.arp) % (ch.length + 1), nn = k < ch.length ? ch[k] + '4' : ch[0] + '5';
        let m = this.midi(nn); if (m < 60) m += 12;
        this.note(t, this.hz(m), s16 * tr.arp * 0.6, 0.05, 0.125);
      }
      if (tr.kick[pos] === 'x') this.hit(t, 'kick');
      if (tr.snare[pos] === 'x') this.hit(t, 'snare');
      if (tr.hat[pos] === 'x') this.hit(t, 'hat');
      this.nextT += s16; this.step++;
    }
  },
  play(name) {
    this.want = name;
    if (!this.on) return;
    if (!this.setup()) return;
    const c = SFX.ctx;
    if (c.state === 'suspended') { c.resume().catch(() => { }); }
    if (c.state !== 'running') return; // browsers start audio only after a click or key press; unlock() retries then
    if (this.track === name && this.timer) return;
    this.halt();
    const tr = this.TRACKS[name]; this.parse(tr);
    this.track = name; this.step = 0; this.nextT = c.currentTime + 0.08;
    this.delay.delayTime.value = (60 / tr.bpm / 4) * 3;
    this.bus.gain.cancelScheduledValues(c.currentTime); this.bus.gain.setValueAtTime(0, c.currentTime);
    this.bus.gain.linearRampToValueAtTime(0.11, c.currentTime + 0.6);
    this.tick(); this.timer = setInterval(() => this.tick(), 30);
  },
  halt() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null; this.track = null;
    if (this.bus) { const c = SFX.ctx; this.bus.gain.cancelScheduledValues(c.currentTime); this.bus.gain.setTargetAtTime(0, c.currentTime, 0.08); }
  },
  stop() { this.want = null; this.halt(); },
  setOn(v) {
    this.on = v;
    try { localStorage.setItem('pixelGridiron.music', v ? 'on' : 'off'); } catch (e) { }
    if (v && this.want) this.play(this.want); else this.halt();
    this.labels();
  },
  labels() { document.querySelectorAll('.musicBtn').forEach(b => { b.textContent = this.on ? 'MUSIC ON' : 'MUSIC OFF'; b.classList.toggle('off', !this.on); }); },
  unlock(e) {
    if (e && e.target && e.target.closest && e.target.closest('.musicBtn')) return; // the toggle handles itself
    if (this.want && !this.timer && this.on) { SFX.init(); if (SFX.ctx) SFX.ctx.resume().then(() => this.play(this.want)).catch(() => { }); }
  },
};
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, e => MUSIC.unlock(e), true));
