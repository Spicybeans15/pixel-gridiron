// ===================== extras35: real pixel-art story scenes =====================
// Career Mode, College Mode, signing days and retirement all draw their story pictures through
// x31Art(kind, C). This replaces the old colored boxes with painted pixel scenes: people with faces,
// hair, clothes and props, in a locker room, the stands, a Friday-night field, a signing-day gym
// and a stage. Scenes are painted once on a small canvas and scaled up with crisp pixels.
'use strict';

const X35W = 320, X35H = 85;
const X35_HAIR = ['#1a120b', '#3b2414', '#6b4a2a', '#111111', '#8a5a2a', '#c8a060'];
function x35Rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function x35Hash(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const x35Dk = (c, a) => shade(c, -(a == null ? 0.25 : a));
const x35Lt = (c, a) => shade(c, a == null ? 0.25 : a);

// ---------------------------------------------------------------------
// a person, front view, feet centred at (x, y); s = size of one sprite pixel
// o: skin, hair, hairStyle (short|long|sides|none), head (cap|helmet|bare), capCol, helmetCol, stripe,
//    outfit (shirt|polo|suit|jersey|hoodie), shirt, pants, shoes, sock, tie, num, kid, armsUp, armUp (right only),
//    prop (clipboard|mic|camera|helmet|whistle|sign|finger), signText, signCol
// ---------------------------------------------------------------------
function x35Person(g, x, y, s, o) {
  x = Math.round(x); y = Math.round(y);
  const P = (ux, uy, w, h, c) => { g.fillStyle = c; g.fillRect(x + ux * s, y + uy * s, w * s, h * s); };
  const skin = o.skin || '#d9a066', shirt = o.shirt || '#3a6ea5', pants = o.pants || '#2a3a5a', shoes = o.shoes || '#1c1c1c';
  const L = o.kid ? 4 : 6, T = o.kid ? 6 : 8;
  const ty = -2 - L - T, hy = ty - 9;
  const fit = o.outfit || 'shirt', uni = fit === 'jersey';
  // legs and shoes
  P(-4, -2, 3, 2, shoes); P(1, -2, 3, 2, shoes);
  P(-3, -2 - L, 3, L, pants); P(0, -2 - L, 3, L, pants); P(2, -2 - L, 1, L, x35Dk(pants, 0.18));
  P(-1, -2 - L + 2, 1, L - 2, x35Dk(pants, 0.35)); // the gap between the legs
  if (uni && o.sock) { P(-3, -4, 3, 2, o.sock); P(0, -4, 3, 2, o.sock); }
  // torso
  if (uni) { P(-5, ty, 10, 3, shirt); P(4, ty, 1, 3, x35Dk(shirt)); }
  P(-4, ty, 8, T, shirt); P(3, ty, 1, T, x35Dk(shirt));
  if (fit === 'suit') {
    P(-1, ty, 2, 1, '#f0f0f0'); P(-1, ty + 1, 2, 4, o.tie || '#c8202a'); P(-2, ty, 1, 4, x35Dk(shirt, 0.3)); P(1, ty, 1, 4, x35Dk(shirt, 0.3));
    P(-4, ty + T - 1, 8, 1, x35Dk(shirt, 0.15));
  } else if (fit === 'polo') {
    P(-2, ty, 4, 1, x35Lt(shirt, 0.3)); P(-1, ty + 1, 2, 1, x35Lt(shirt, 0.15));
    P(-4, ty + T - 1, 8, 1, x35Dk(pants, 0.3));
  } else if (fit === 'hoodie') {
    P(-3, ty, 6, 1, x35Dk(shirt, 0.2)); P(-1, ty + 1, 1, 3, '#e8e8e8'); P(0, ty + 1, 1, 3, '#e8e8e8');
    P(-3, ty + T - 3, 6, 2, x35Dk(shirt, 0.12));
  } else if (uni) {
    const n = String(o.num == null ? '' : o.num);
    if (n) { P(-2, ty + 3, n.length > 1 ? 4 : 2, 3, o.stripe || '#ffffff'); if (n.length > 1) P(-1, ty + 3, 1, 3, shirt); }
    P(-4, ty + T - 1, 8, 1, x35Dk(pants, 0.2));
  } else {
    P(-1, ty, 2, 1, x35Dk(skin, 0.1)); P(-4, ty + T - 1, 8, 1, x35Dk(pants, 0.3));
  }
  // arms
  const arm = (side, up) => {
    const ax = side < 0 ? -5 : 4, c = side < 0 ? shirt : x35Dk(shirt, 0.15);
    if (up) { P(ax, ty - 8, 1, 9, c); P(ax, ty - 10, 1, 2, skin); }
    else { P(ax, ty + 1, 1, T - 2, c); P(ax, ty + T - 1, 1, 2, skin); }
  };
  arm(-1, o.armsUp); arm(1, o.armsUp || o.armUp);
  if (uni) { P(-5, ty + 1, 1, 2, shirt); P(4, ty + 1, 1, 2, x35Dk(shirt, 0.15)); }
  // neck and head
  P(-1, ty - 1, 2, 1, x35Dk(skin, 0.15));
  P(-3, hy, 6, 8, skin); P(2, hy, 1, 8, x35Dk(skin, 0.1)); P(-3, hy + 7, 6, 1, x35Dk(skin, 0.08));
  P(-4, hy + 3, 1, 2, skin); P(3, hy + 3, 1, 2, x35Dk(skin, 0.15));
  P(-2, hy + 4, 1, 1, '#1a1a1a'); P(1, hy + 4, 1, 1, '#1a1a1a');
  P(-1, hy + 6, 2, 1, x35Dk(skin, 0.35));
  const hair = o.hair || '#2a1a0e', head = o.head || 'bare';
  if (head === 'helmet') {
    const hc = o.helmetCol || shirt;
    P(-4, hy - 1, 8, 4, hc); P(-4, hy + 3, 1, 4, hc); P(3, hy + 3, 1, 4, x35Dk(hc)); P(3, hy - 1, 1, 4, x35Dk(hc, 0.15));
    P(-1, hy - 1, 2, 3, o.stripe || '#ffffff');
    P(-3, hy + 5, 6, 1, '#b8b8b8'); P(-3, hy + 7, 6, 1, '#b8b8b8'); P(-1, hy + 5, 1, 3, '#b8b8b8');
  } else {
    const st = o.hairStyle || 'short';
    if (st === 'long') { P(-4, hy, 1, 9, hair); P(3, hy, 1, 9, hair); P(-3, hy + 8, 1, 2, hair); P(2, hy + 8, 1, 2, hair); }
    if (head === 'cap') {
      const cc = o.capCol || '#1d3557';
      P(-3, hy - 1, 6, 3, cc); P(-4, hy, 1, 2, cc); P(3, hy, 1, 2, x35Dk(cc)); P(-4, hy + 2, 8, 1, x35Dk(cc, 0.3)); P(-1, hy, 2, 1, x35Lt(cc, 0.35));
      if (st !== 'none') { P(-3, hy + 3, 1, 2, hair); P(2, hy + 3, 1, 2, hair); }
    } else if (st === 'short' || st === 'long') {
      P(-3, hy - 1, 6, 2, hair); P(-3, hy + 1, 1, 2, hair); P(2, hy + 1, 1, 1, hair); P(-2, hy + 1, 2, 1, hair);
    } else if (st === 'sides') { P(-3, hy + 1, 1, 3, hair); P(2, hy + 1, 1, 3, hair); P(-3, hy, 6, 1, x35Lt(skin, 0.06)); }
    if (head !== 'cap' && st !== 'none') { P(-2, hy + 3, 1, 1, x35Dk(hair, 0.1)); P(1, hy + 3, 1, 1, x35Dk(hair, 0.1)); }
  }
  // props
  const pr = o.prop;
  if (pr === 'clipboard') { P(4, ty + T - 5, 4, 6, '#8a5a2a'); P(5, ty + T - 4, 2, 4, '#f4f0e6'); P(5, ty + T - 5, 2, 1, '#c8c8c8'); }
  if (pr === 'whistle' || o.whistle) { P(-1, ty, 1, 3, '#c8c8c8'); P(0, ty + 2, 1, 1, '#e8e8e8'); }
  if (pr === 'mic') { P(4, ty + T - 4, 1, 3, '#222'); P(4, ty + T - 6, 2, 2, '#555'); }
  if (pr === 'camera') { P(-8, hy + 3, 5, 4, '#202020'); P(-9, hy + 4, 1, 2, '#606060'); P(-7, hy + 2, 2, 1, '#202020'); }
  if (pr === 'helmet') { const hc = o.helmetCol || shirt; P(4, ty + T - 5, 5, 4, hc); P(5, ty + T - 6, 3, 1, hc); P(8, ty + T - 3, 1, 2, '#b8b8b8'); P(5, ty + T - 6, 1, 2, o.stripe || '#fff'); }
  if (pr === 'sign') {
    const sx = x - 8 * s, sy = y + (ty - 18) * s, sw = 16 * s, sh = 8 * s;
    g.fillStyle = o.signCol || '#c8202a'; g.fillRect(sx - s, sy - s, sw + 2 * s, sh + 2 * s);
    g.fillStyle = '#f8f8f0'; g.fillRect(sx, sy, sw, sh);
    if (o.signText) drawText(g, o.signText, x, sy + Math.round(sh / 2) - 2, 1, o.signCol || '#c8202a', 'center');
  }
  if (pr === 'finger') { const fc = '#ffd000'; P(3, ty - 14, 3, 5, fc); P(4, ty - 18, 1, 4, fc); P(5, ty - 14, 1, 5, x35Dk(fc)); }
}

// small crowd people for the stands
function x35Fan(g, x, y, r, cols) {
  const c = cols[Math.floor(r() * cols.length)], sk = SKINS[Math.floor(r() * SKINS.length)];
  g.fillStyle = c; g.fillRect(x - 2, y - 4, 5, 4);
  g.fillStyle = sk; g.fillRect(x - 1, y - 7, 3, 3);
  g.fillStyle = X35_HAIR[Math.floor(r() * X35_HAIR.length)]; g.fillRect(x - 1, y - 8, 3, 1);
  if (r() < 0.18) { g.fillStyle = sk; g.fillRect(x + (r() < 0.5 ? -3 : 3), y - 10, 1, 4); } // a raised arm
}
function x35Glow(g, cx, cy, r, col) { for (let i = r; i > 0; i -= 3) { g.fillStyle = col.replace('A', (0.05 + 0.1 * (1 - i / r)).toFixed(2)); g.fillRect(cx - i, cy - Math.round(i * 0.6), i * 2, Math.round(i * 1.2)); } }
function x35Stars(g, r, top, bot, n) { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.3 ? '#ffffff' : '#8a8ab8'; g.fillRect(Math.floor(r() * X35W), top + Math.floor(r() * (bot - top)), 1, 1); } }
function x35LightBank(g, x, y, w) {
  g.fillStyle = '#3a3a44'; g.fillRect(x - 1, y - 1, w + 2, 9);
  for (let i = 0; i < w; i += 4) for (let j = 0; j < 2; j++) { g.fillStyle = '#fffbe0'; g.fillRect(x + i, y + j * 4, 3, 3); }
  x35Glow(g, x + w / 2, y + 4, 34, 'rgba(255,240,170,A)');
}

// who's who
function x35Ath(C) {
  let p = null; try { p = (C && C.p) || (typeof x31Me === 'function' && C === X31C ? x31Me() : null); } catch (e) { }
  const key = p ? (p.fn || '') + (p.ln || '') + (p.id || '') : 'athlete';
  const h = x35Hash(key);
  return { skin: (p && p.skin) || SKINS[h % SKINS.length], hair: X35_HAIR[h % 4], num: p && p.num != null ? p.num : 7 };
}
function x35Team(C) { const t = C && C.hs ? C.hs : {}; return { c1: t.c1 || '#1d3557', c2: t.c2 || '#f2b632' }; }

// ---------------------------------------------------------------------
// the scenes
// ---------------------------------------------------------------------
const X35_SCENES = {
  locker(g, C, r) {
    const T = x35Team(C), A = x35Ath(C);
    g.fillStyle = '#3a2c1f'; g.fillRect(0, 0, X35W, 60);
    g.fillStyle = '#2e2218'; g.fillRect(0, 0, X35W, 4);
    for (let i = 0; i < 14; i++) {
      const lx = 3 + i * 23, open = i % 5 === 2;
      g.fillStyle = '#1b140d'; g.fillRect(lx - 1, 5, 23, 52);
      g.fillStyle = open ? '#120d08' : x35Dk(T.c1, 0.35); g.fillRect(lx, 6, 21, 50);
      if (open) {
        g.fillStyle = T.c1; g.fillRect(lx + 5, 14, 11, 12); g.fillRect(lx + 3, 14, 15, 4);
        g.fillStyle = T.c2; g.fillRect(lx + 8, 18, 5, 4);
        g.fillStyle = '#8a8a8a'; g.fillRect(lx + 10, 11, 1, 3);
        g.fillStyle = T.c1; g.fillRect(lx + 6, 40, 9, 6); g.fillStyle = '#b8b8b8'; g.fillRect(lx + 6, 44, 9, 1);
      } else {
        g.fillStyle = x35Dk(T.c1, 0.5); for (let v = 0; v < 4; v++) g.fillRect(lx + 4, 10 + v * 3, 13, 1);
        g.fillStyle = '#c8c8c8'; g.fillRect(lx + 16, 28, 2, 6);
        g.fillStyle = x35Lt(T.c1, 0.1); g.fillRect(lx, 6, 1, 50);
      }
      g.fillStyle = '#d8d0b8'; g.fillRect(lx + 6, 48, 9, 3);
    }
    x35Glow(g, 160, 0, 60, 'rgba(255,230,160,A)');
    g.fillStyle = '#4a3626'; g.fillRect(0, 60, X35W, 25);
    g.fillStyle = '#3e2c1e'; for (let yy = 64; yy < X35H; yy += 5) g.fillRect(0, yy, X35W, 1);
    // bench
    g.fillStyle = '#5a3a1a'; g.fillRect(0, 63, X35W, 5); g.fillStyle = '#a8743a'; g.fillRect(0, 61, X35W, 3);
    // teammates getting ready
    for (const [tx, fac] of [[36, 0], [66, 1], [258, 2], [290, 3]]) {
      const sk = SKINS[(fac * 2 + 1) % SKINS.length];
      x35Person(g, tx, 61, 1, { skin: sk, hair: X35_HAIR[fac], outfit: 'jersey', shirt: T.c1, stripe: T.c2, num: 10 + fac * 11, pants: '#e8e8e8', sock: T.c1, head: fac === 2 ? 'helmet' : 'bare', helmetCol: T.c1 });
    }
    // the coach and you
    x35Person(g, 118, 84, 2, { skin: '#e3b48c', hair: '#a8a8a8', hairStyle: 'sides', head: 'cap', capCol: T.c1, outfit: 'polo', shirt: T.c1, pants: '#b8a27a', shoes: '#2a2a2a', prop: 'clipboard', whistle: true });
    x35Person(g, 196, 84, 2, { skin: A.skin, hair: A.hair, outfit: 'jersey', shirt: T.c1, stripe: T.c2, num: A.num, pants: '#e8e8e8', sock: T.c1, prop: 'helmet', helmetCol: T.c1 });
  },
  stands(g, C, r) {
    const T = x35Team(C), A = x35Ath(C);
    g.fillStyle = '#0b0b24'; g.fillRect(0, 0, X35W, 16); x35Stars(g, r, 0, 12, 30);
    x35LightBank(g, 8, 2, 28); x35LightBank(g, 284, 2, 28);
    const cols = [T.c1, T.c1, T.c2, T.c1, '#e8e8e8', '#3cbcfc', '#f87858', '#58d854', T.c2];
    for (let row = 0; row < 8; row++) {
      const yy = 16 + row * 9;
      g.fillStyle = row % 2 ? '#2a2c38' : '#30323f'; g.fillRect(0, yy, X35W, 9);
      g.fillStyle = '#8b8f99'; g.fillRect(0, yy + 7, X35W, 2);
      for (let xx = 4 + (row % 2) * 3; xx < X35W; xx += 7) {
        if (row >= 1 && row <= 2 && xx > 214 && xx < 302) continue; // the scouts sit here
        if (r() < 0.86) x35Fan(g, xx + Math.floor(r() * 2), yy + 7, r, cols);
      }
    }
    // the scouts, up top with clipboards
    for (const [sx, i] of [[226, 0], [248, 1], [270, 2], [292, 3]]) {
      x35Person(g, sx, 32 + 9 * (i % 2), 1, { skin: SKINS[(i * 2) % SKINS.length], hair: X35_HAIR[i + 1], head: i % 2 ? 'bare' : 'cap', capCol: ['#1d3557', '#7a1f1f', '#2a5a2a', '#4a2a6a'][i], outfit: 'polo', shirt: ['#1d3557', '#8a1f2a', '#2f6a2f', '#5a3a7a'][i], pants: '#3a3a3a', prop: 'clipboard' });
    }
    drawText(g, 'SCOUTS', 256, 3, 1, '#ffd000', 'center', '#000');
    // your mom and your kid sister, right up front
    x35Person(g, 128, 94, 2, { skin: A.skin, hair: A.hair === '#111111' ? '#1a120b' : A.hair, hairStyle: 'long', outfit: 'shirt', shirt: T.c1, pants: '#3a4a6a', armsUp: true, prop: 'sign', signText: 'GO #' + A.num, signCol: T.c1 });
    x35Person(g, 168, 92, 2, { skin: A.skin, hair: A.hair, hairStyle: 'long', kid: true, outfit: 'shirt', shirt: T.c2, pants: '#3a4a6a', armUp: true, prop: 'finger' });
  },
  field(g, C, r) {
    const T = x35Team(C);
    for (let yy = 0; yy < 34; yy++) { g.fillStyle = yy < 12 ? '#05051a' : yy < 24 ? '#0a0a2a' : '#10103a'; g.fillRect(0, yy, X35W, 1); }
    x35Stars(g, r, 0, 20, 40);
    for (const lx of [36, 266]) { g.fillStyle = '#5a5a66'; g.fillRect(lx + 8, 12, 3, 22); x35LightBank(g, lx, 4, 20); }
    g.fillStyle = '#22222e'; g.fillRect(0, 26, X35W, 10);
    for (let xx = 0; xx < X35W; xx += 3) { g.fillStyle = [T.c1, '#e8e8e8', T.c2, '#8a8aa8'][Math.floor(r() * 4)]; g.fillRect(xx, 28 + Math.floor(r() * 5), 2, 2); }
    g.fillStyle = T.c1; g.fillRect(0, 36, X35W, 3); g.fillStyle = T.c2; g.fillRect(0, 36, X35W, 1);
    for (let yy = 39; yy < X35H; yy++) { g.fillStyle = Math.floor((yy - 39) / 6) % 2 ? '#1d7a1d' : '#228a22'; g.fillRect(0, yy, X35W, 1); }
    g.fillStyle = 'rgba(255,255,255,0.75)';
    for (let k = -6; k <= 6; k++) for (let yy = 39; yy < X35H; yy++) { const t = (yy - 39) / (X35H - 39); g.fillRect(Math.round(160 + k * (26 + 22 * t)), yy, 1, 1); }
    drawText(g, 'FRIDAY NIGHT LIGHTS', 160, 16, 1, '#ffd000', 'center', '#000');
    const away = { c1: '#8a1f2a', c2: '#f0f0f0' };
    for (const [px, i] of [[62, 0], [96, 1], [130, 2]]) x35Person(g, px, 82, 2, { skin: SKINS[(i * 2 + 1) % 6], outfit: 'jersey', shirt: T.c1, stripe: T.c2, num: [7, 22, 54][i], pants: T.c2 === '#ffffff' ? '#e8e8e8' : '#e8e8e8', sock: T.c1, head: 'helmet', helmetCol: T.c1 });
    for (const [px, i] of [[190, 0], [224, 1], [258, 2]]) x35Person(g, px, 82, 2, { skin: SKINS[(i * 2 + 2) % 6], outfit: 'jersey', shirt: away.c1, stripe: away.c2, num: [91, 33, 24][i], pants: '#f0f0f0', sock: away.c1, head: 'helmet', helmetCol: '#f0f0f0', stripe: away.c1 });
    g.fillStyle = '#7a3e12'; g.fillRect(158, 78, 5, 3); g.fillStyle = '#ffffff'; g.fillRect(160, 79, 1, 1);
  },
  table(g, C, r) {
    const T = x35Team(C), A = x35Ath(C);
    g.fillStyle = '#8a3f2a'; g.fillRect(0, 0, X35W, 58);
    g.fillStyle = '#5a2a1c';
    for (let yy = 4; yy < 58; yy += 5) { g.fillRect(0, yy, X35W, 1); for (let xx = (yy / 5) % 2 ? 0 : 6; xx < X35W; xx += 12) g.fillRect(xx, yy - 4, 1, 4); }
    g.fillStyle = x35Dk(T.c2, 0.2); g.fillRect(58, 3, 204, 16);
    g.fillStyle = T.c1; g.fillRect(60, 5, 200, 12);
    drawText(g, 'SIGNING DAY', 160, 8, 1, T.c2, 'center', '#000');
    g.fillStyle = '#c89a5a'; g.fillRect(0, 58, X35W, 27);
    g.fillStyle = '#b8884a'; for (let yy = 62; yy < X35H; yy += 4) g.fillRect(0, yy, X35W, 1);
    x35Person(g, 160, 80, 2, { skin: A.skin, hair: A.hair, outfit: 'hoodie', shirt: T.c1, pants: '#2a2a3a' });
    // the table, the hats, the microphones
    g.fillStyle = '#ececec'; g.fillRect(66, 56, 188, 3);
    g.fillStyle = T.c1; g.fillRect(68, 59, 184, 26);
    g.fillStyle = x35Dk(T.c1, 0.2); for (let xx = 74; xx < 252; xx += 9) g.fillRect(xx, 59, 1, 26);
    g.fillStyle = T.c2; g.fillRect(68, 59, 184, 2);
    const hats = (C && C.hatCols) || ['#7a1f1f', '#1d3557', '#2f6a2f'];
    for (let i = 0; i < 3; i++) {
      const hx = 112 + i * 48, hc = hats[i] || '#888';
      g.fillStyle = hc; g.fillRect(hx - 7, 49, 14, 6); g.fillRect(hx - 5, 47, 10, 2);
      g.fillStyle = x35Lt(hc, 0.3); g.fillRect(hx - 1, 49, 2, 3);
      g.fillStyle = x35Dk(hc, 0.3); g.fillRect(hx - 9, 55, 18, 1); g.fillRect(hx + 7, 54, 4, 2);
    }
    for (const mx of [140, 182]) { g.fillStyle = '#222'; g.fillRect(mx, 48, 1, 8); g.fillRect(mx - 2, 55, 5, 1); g.fillStyle = '#444'; g.fillRect(mx - 1, 45, 3, 3); }
    // photographers and flashes
    x35Person(g, 24, 90, 2, { skin: SKINS[1], hair: '#3b2414', outfit: 'shirt', shirt: '#2a2a2a', pants: '#1a1a1a', prop: 'camera' });
    x35Person(g, 296, 90, 2, { skin: SKINS[4], hair: '#111111', head: 'cap', capCol: '#3a3a3a', outfit: 'shirt', shirt: '#3a3a4a', pants: '#1a1a1a', prop: 'camera' });
    for (const [fx, fy] of [[10, 36], [282, 38]]) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(fx - 4, fy, 9, 1); g.fillRect(fx, fy - 4, 1, 9); g.fillRect(fx - 1, fy - 1, 3, 3); }
  },
  stage(g, C, r) {
    const T = x35Team(C), A = x35Ath(C);
    g.fillStyle = '#0d1440'; g.fillRect(0, 0, X35W, X35H);
    for (let yy = 0; yy < 66; yy++) { g.fillStyle = `rgba(40,60,160,${(0.35 * (1 - yy / 66)).toFixed(2)})`; g.fillRect(40, yy, 240, 1); }
    // the spotlight
    g.fillStyle = 'rgba(255,248,210,0.14)'; g.beginPath(); g.moveTo(150, 0); g.lineTo(170, 0); g.lineTo(210, 85); g.lineTo(110, 85); g.closePath(); g.fill();
    // curtains
    for (const [cx, w] of [[0, 42], [278, 42]]) for (let xx = cx; xx < cx + w; xx++) { g.fillStyle = (xx - cx) % 6 < 2 ? '#5a0a14' : '#7a0d1a'; g.fillRect(xx, 0, 1, X35H); }
    g.fillStyle = '#7a0d1a'; g.fillRect(0, 0, X35W, 7); g.fillStyle = '#d8a21d'; g.fillRect(0, 7, X35W, 1);
    for (let xx = 0; xx < X35W; xx += 8) { g.fillStyle = '#5a0a14'; g.fillRect(xx, 4, 4, 3); }
    // the stage
    g.fillStyle = '#3a2a1a'; g.fillRect(42, 66, 236, 19); g.fillStyle = '#5a4028'; g.fillRect(42, 66, 236, 2);
    x35Person(g, 160, 80, 2, { skin: A.skin, hair: A.hair, outfit: 'suit', shirt: '#1e1e2a', tie: T.c1, pants: '#1e1e2a' });
    // the podium and its microphone
    g.fillStyle = '#5c3c18'; g.fillRect(144, 56, 32, 26); g.fillStyle = '#7a5226'; g.fillRect(146, 58, 28, 3);
    g.fillStyle = '#3e2810'; g.fillRect(174, 56, 2, 26);
    g.fillStyle = T.c1; g.fillRect(155, 64, 10, 10); g.fillStyle = T.c2; g.fillRect(157, 66, 6, 6); g.fillStyle = T.c1; g.fillRect(159, 68, 2, 2);
    g.fillStyle = '#222'; g.fillRect(166, 46, 1, 10); g.fillRect(164, 44, 3, 2);
    // the audience and the flashes
    for (let xx = 4; xx < X35W; xx += 11) { g.fillStyle = '#05050c'; g.fillRect(xx, 78 + (xx % 3), 9, 10); g.fillRect(xx + 2, 75 + (xx % 3), 5, 4); }
    for (let i = 0; i < 5; i++) { const fx = 20 + Math.floor(r() * 280), fy = 70 + Math.floor(r() * 8); g.fillStyle = '#ffffff'; g.fillRect(fx - 2, fy, 5, 1); g.fillRect(fx, fy - 2, 1, 5); }
  },
};

// paint a scene once and hand back an <img> for the story box
const _x35Cache = new Map();
x31Art = function (kind, C) {
  const paint = X35_SCENES[kind]; if (!paint) return '';
  const T = x35Team(C), A = x35Ath(C), key = [kind, T.c1, T.c2, A.skin, A.hair, A.num, (C && C.hatCols || []).join()].join('|');
  let url = _x35Cache.get(key);
  if (!url) {
    try {
      const cv = document.createElement('canvas'); cv.width = X35W; cv.height = X35H;
      const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
      paint(g, C, x35Rng(x35Hash(key)));
      url = cv.toDataURL('image/png'); _x35Cache.set(key, url);
    } catch (e) { console.warn('scene', kind, e); return ''; }
  }
  return `<img class="x35art" src="${url}" alt="">`;
};
(function () {
  const st = document.createElement('style');
  st.textContent = '.x35art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;image-rendering:pixelated;image-rendering:crisp-edges}';
  document.head.appendChild(st);
})();
