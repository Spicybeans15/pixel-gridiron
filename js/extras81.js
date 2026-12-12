// =====================================================================
// extras81.js — lifelike face cards. Every player gets his own face shape
// (width, jaw, chin), eye color, brows, nose, lips and expression, rolled
// from his id so it never changes. Lit from the upper left like a studio
// headshot: soft backdrop in team colors, shaded skin, shoulder pads,
// jersey collar and his number on the shoulders. Same 40x44 canvas, so
// every place that shows a face (player card, tour guide, jumbotron,
// player of the game) gets the new look. Hair, beard and hair color still
// come from the PLAYER LOOK editor (x4Look).
// =====================================================================
const X81_EYES_DARK = ['#3a2416', '#4a2e1a', '#2e1c12', '#563620'];
const X81_EYES_LIGHT = ['#4a2e1a', '#5a3a1e', '#6b5a2a', '#3d6a9a', '#4f7a4a', '#6a7a86', '#2e1c12'];
const X81_BIG = { OL: 1, DL: 1, TE: 0.6, LB: 0.5, RB: 0.2 };
const X81_DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];

function x81Feat(p) {
  const h = x4Hash(`face|${p.id}|${p.fn}|${p.ln}`), h2 = x4Hash(`f2|${p.ln}|${p.id}|${p.fn}`);
  const r = (n, s) => ((h >>> s) % n), q = (n, s) => ((h2 >>> s) % n);
  const big = X81_BIG[p.pos] || 0, dark = SKINS.indexOf(p.skin) >= 3, age = p.age || 25;
  return {
    hw: Math.min(8.8, 7.2 + r(5, 0) * 0.3 + big * 0.6),     // half width at the cheekbones
    chinY: 29 + r(2, 3),                                     // where the chin ends
    chinW: 2.2 + r(4, 5) * 0.45 + big * 0.5,                 // pointed chin .. broad chin
    jawP: 1.3 + r(4, 7) * 0.55,                              // round jaw .. square jaw
    eyeOff: r(3, 9) === 0 ? 4.5 : 4,                         // eye spacing
    eyeCol: dark ? X81_EYES_DARK[r(4, 11)] : X81_EYES_LIGHT[r(7, 11)],
    brow: r(3, 14), browThick: r(3, 16) === 0 ? 2 : 1,
    noseW: 1 + r(3, 18) * 0.5 + (dark ? 0.5 : 0),            // half width of the nostrils
    noseLen: r(3, 20) === 0 ? 1 : 0,
    mouthW: 3 + r(2, 22),
    fullLips: dark ? r(3, 23) !== 0 : r(4, 23) === 0,
    smile: r(5, 25),                                         // 0-1 straight face, 2-3 slight smile, 4 grin
    ear: r(2, 28),
    neck: Math.min(8, 5 + big * 2 + q(2, 0) * 0.5),
    hairline: 11 + q(2, 1) - (age >= 31 && q(3, 3) === 0 ? 1 : 0),
    lines: age >= 33 ? 2 : age >= 30 ? 1 : 0,
    seed: h2,
  };
}

x4Portrait = function (cv, p, col) {
  const c = cv.getContext('2d'), W = 40, H = 44;
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, W, H);
  const L = x4Look(p), F = x81Feat(p);
  const skin = p.skin || '#b07a4a';
  const skH = shade(skin, 0.2), sk1 = shade(skin, 0.1), sk2 = shade(skin, -0.13), sk3 = shade(skin, -0.27), sk4 = shade(skin, -0.45), OL = shade(skin, -0.66);
  const hc = L.hc, hl = hc === '#17110d' ? '#3a3036' : shade(hc, 0.3), hd = shade(hc, -0.35), hO = x4Mix(shade(hc, -0.6), '#120e1e', 0.5);
  const P = (x, y, s) => { c.fillStyle = s; c.fillRect(x, y, 1, 1); };
  const R = (x, y, w, h, s) => { c.fillStyle = s; c.fillRect(x, y, w, h); };
  const noise = (x, y) => ((((x + 7) * 73856093) ^ ((y + 3) * 19349663) ^ F.seed) >>> 0) % 997 / 997;
  const MX = x => 39 - x; // mirror across the middle of the face

  // ---- face shape: half width for each row ----
  const TOP = 7;
  const hwAt = y => {
    if (y < 19) { const t = (y + 0.5 - 18.5) / 11.8; return t <= -1 ? 0 : F.hw * Math.sqrt(1 - t * t); }
    if (y <= 22) return F.hw;
    const t = Math.min(1, (y + 0.5 - 22) / (F.chinY + 0.5 - 22));
    return F.chinW + (F.hw - F.chinW) * (1 - Math.pow(t, F.jawP));
  };
  const span = y => { const w = hwAt(y); const a = Math.round(19.5 - w + 0.5); return [a, MX(a) + 1]; }; // [first, last+1]
  const inFace = (x, y) => { if (y < TOP || y > F.chinY) return false; const [a, b] = span(y); return x >= a && x < b; };

  // ---- backdrop: soft studio light in team colors ----
  const bgL = x4Mix(shade(col.jersey, -0.1), '#a0a0b0', 0.4), bgD = shade(col.jersey, -0.62);
  const pal = [0, 1, 2, 3, 4].map(i => x4Mix(bgL, bgD, i / 4)), bay = [0, 2, 3, 1];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = Math.min(1, Math.hypot((x - 19.5) / 23, (y - 13) / 27)) * 4, b = Math.floor(k);
    P(x, y, pal[Math.min(4, b + ((k - b) > (bay[(y % 2) * 2 + (x % 2)] + 0.5) / 4 ? 1 : 0))]);
  }

  // ---- hair shading shared by every style ----
  const hairCol = (x, y, base, lite, dark) => {
    const n = noise(x, y), d = x - 19.5;
    if (d < -3 && y < 12) return n > 0.45 ? lite : base;     // light catches the top left
    if (d > 4) return n > 0.7 ? base : dark;                 // far side in shadow
    return n > 0.9 ? lite : n < 0.18 ? dark : base;
  };
  const dread = (x, y0, len) => {
    R(x - 1, y0, 4, len + 1, hO);
    for (let y = y0; y < y0 + len; y++) { R(x, y, 2, 1, (y - y0) % 3 === 2 ? hd : hc); if ((y - y0) % 3 === 0) P(x, y, hl); }
    R(x, y0 + len - 1, 2, 1, hd);
  };

  // ---- hair that sits behind the head and shoulders ----
  const sideL = Math.round(19.5 - F.hw);
  if (L.hair === 'afro') {
    for (let y = 0; y < 30; y++) for (let x = 3; x < 37; x++) {
      const e = ((x + 0.5 - 19.5) / 15) ** 2 + ((y + 0.5 - 13) / 12.5) ** 2;
      if (e > 1) continue;
      if (e > 0.9 && noise(x, y) < 0.35) continue;           // fuzzy edge
      P(x, y, e > 0.93 ? hd : hairCol(x, y, hc, hl, hd));
    }
  }
  if (L.hair === 'long') {
    for (let y = 6; y < 36; y++) {
      // follows the skull at the top, falls straight past the ears, flares a little onto the shoulders
      const w = y < 18 ? (F.hw + 2.6) * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - 18.5) / 12.6) ** 2)) : F.hw + 2.6 + Math.max(0, y - 28) * 0.35;
      const a = Math.round(19.5 - w + 0.5), b = MX(a);
      for (let x = a; x <= b; x++) {
        const n = noise(x, y), end = y > 31 && n < (y - 31) / 5;
        if (end) continue;
        P(x, y, x === a || x === b ? hO : x - a < 2 || b - x < 2 ? hd : (x % 3 === 0 ? hd : x < 16 && n > 0.5 ? hl : hc));
      }
    }
  }
  if (L.hair === 'dreads') [[sideL - 4, 18], [sideL - 2, 21], [sideL, 22]].forEach(([x, n]) => { dread(x, 12, n); dread(MX(x) - 1, 12, n); });
  if (L.hair === 'braids') for (const x of [sideL - 2, sideL]) for (const xx of [x, MX(x) - 1]) { R(xx - 1, 16, 4, 19, hO); for (let y = 16; y < 34; y++) R(xx, y, 2, 1, (y % 3 === 0) ? hd : (y % 3 === 1 ? hc : hl)); }
  if (L.hair === 'mullet') for (let y = 22; y < 37; y++) for (let x = 19 - F.neck - 3; x <= 20 + F.neck + 3; x++) { if (y > 34 && noise(x, y) < 0.5) continue; P(x, y, x % 3 === 0 ? hd : hc); }

  // ---- shoulders, pads and jersey ----
  const nw = F.neck, jer = col.jersey, jL = shade(jer, 0.18), jD = shade(jer, -0.2), jO = shade(jer, -0.6);
  const yTop = x => {
    const d = Math.abs(x + 0.5 - 20);
    if (d <= nw) return 36;
    if (d < 10) return Math.round(36 - (d - nw) / (10 - nw) * 3);
    if (d <= 16) return 33;
    return Math.round(33 + (d - 16) * 0.8);
  };
  // traps: the neck widens into the shoulders above the jersey line
  for (let x = 0; x < W; x++) {
    const d = Math.abs(x + 0.5 - 20);
    if (d > nw && d < 10) for (let y = Math.round(30 + (d - nw) * 0.9); y < yTop(x); y++) P(x, y, x < 20 ? sk1 : sk2);
  }
  for (let x = 0; x < W; x++) {
    const t = yTop(x);
    P(x, t - 1, jO);
    for (let y = t; y < H; y++) P(x, y, (y < t + 2 && x < 14) ? jL : (x > 29 ? jD : jer));
  }
  // pad seams and the TV numbers on the shoulders
  for (let y = 34; y < 40; y++) { P(9 + (y - 34 >> 1), y, jD); P(MX(9 + (y - 34 >> 1)), y, shade(jer, -0.32)); }
  const num = String(p.num != null ? p.num : '').slice(0, 2);
  const digits = (x0, y0, s) => {
    for (let i = 0; i < num.length; i++) { const g = X81_DIG[+num[i]]; if (!g) continue; for (let k = 0; k < 15; k++) if (g[k] === '1') P(x0 + i * 4 + k % 3, y0 + (k / 3 | 0), s); }
  };
  if (num) { const w = num.length * 4 - 1; const nc = x4Mix(col.trim, jer, 0.45); digits(Math.round(5.5 - w / 2) + 1, 38, nc); digits(Math.round(33.5 - w / 2), 38, shade(nc, -0.2)); }

  // ---- neck ----
  for (let y = 24; y < 39; y++) for (let x = 20 - nw; x < 20 + nw; x++) P(x, y, x >= 20 + nw - 2 ? sk2 : x <= 20 - nw ? sk2 : skin);
  for (let y = 24; y < 37; y++) { P(19 - nw, y, OL); P(20 + nw, y, OL); }
  R(20 - nw, F.chinY + 1, nw * 2, 2, sk3);                    // shadow the jaw throws on the neck
  R(20 - nw + 1, F.chinY + 3, nw * 2 - 2, 1, sk2);
  if (L.beard !== 'big') { P(19, F.chinY + 4, sk1); P(20, F.chinY + 4, sk1); P(19, F.chinY + 5, sk2); } // throat
  // collar: a V cut into the jersey, trimmed in the team's second color
  for (let y = 35; y < 40; y++) {
    const hwv = Math.max(0, Math.round(nw - (y - 35) * (nw / 4.2)));
    if (hwv <= 0) { P(19, y, col.trim); P(20, y, col.trim); break; }
    for (let x = 20 - hwv; x < 20 + hwv; x++) P(x, y, y > 36 ? sk2 : skin);
    P(19 - hwv, y, col.trim); P(20 + hwv, y, col.trim); P(18 - hwv, y, shade(col.trim, -0.3)); P(21 + hwv, y, shade(col.trim, -0.3));
  }


  // ---- head: outline, skin, studio shading ----
  for (let y = TOP - 1; y <= F.chinY + 1; y++) {
    const [a, b] = span(Math.min(F.chinY, Math.max(TOP, y)));
    if (y === TOP - 1 || y === F.chinY + 1) { R(a, y, b - a, 1, OL); continue; }
    P(a - 1, y, OL); P(b, y, OL);
    for (let x = a; x < b; x++) {
      let s = skin;
      if (x === b - 1) s = sk3; else if (x === b - 2 || (x === b - 3 && y > 21)) s = sk2;   // far side
      else if (x === a) s = sk2;                                                            // rim
      else if (x <= a + 2 && y >= 9 && y <= 21) s = sk1;                                    // lit side
      if (y >= 23 && y <= 26 && (x === a + 1 || x === b - 3)) s = sk2;                     // under the cheekbones
      if (y >= F.chinY - 1 && (x === a || x === b - 1)) s = sk3;                           // jawline
      P(x, y, s);
    }
  }
  // ---- ears: drawn over the head outline so they join the head, rounded top and bottom ----
  {
    const [a, b] = span(19), y0 = 17 - F.ear, y1 = 22;
    for (let y = y0; y <= y1; y++) {
      const end = y === y0 || y === y1;
      P(a - 1, y, end ? sk2 : (y > y0 + 1 && y < y1 - 1 ? sk3 : sk2));
      P(b, y, end ? sk3 : (y > y0 + 1 && y < y1 - 1 ? sk4 : sk3));
      if (!end) { P(a - 2, y, y === y0 + 1 ? sk1 : skin); P(b + 1, y, sk2); P(a - 3, y, OL); P(b + 2, y, OL); }
      else { P(a - 2, y, OL); P(b + 1, y, OL); }
    }
    P(a - 1, y0 - 1, OL); P(b, y0 - 1, OL); P(a - 1, y1 + 1, OL); P(b, y1 + 1, OL);
  }
  for (let x = 14; x < 19; x++) if (noise(x, 9) > 0.35) P(x, 9 + (x & 1), skH);           // forehead highlight
  P(sideL + 2, 20, skH); P(sideL + 2, 21, skH); P(sideL + 3, 20, skH);                     // cheekbone
  P(19, F.chinY - 1, sk1); P(18, F.chinY, sk2); P(21, F.chinY, sk3);                      // chin
  if (F.lines) { for (let x = 16; x <= 23; x++) if (x % 2 === 0) P(x, 12, sk2); }        // forehead crease
  if (F.lines > 1) { P(16, 24, sk2); P(16, 25, sk2); P(23, 24, sk3); P(23, 25, sk3); }    // smile lines

  // ---- eyes ----
  const x0L = Math.round(19.5 - F.eyeOff - 1.5), x0R = MX(x0L) - 3;
  const lash = x4Mix(skin, '#140c10', 0.82), white = '#ece6de', white2 = '#cfc6bc';
  const brc = L.hair === 'bald' && L.beard === 'none' ? x4Mix(skin, '#1a120c', 0.6)
    : (['#2f6fd6', '#d64f9a'].includes(hc) ? '#2a1a10' : (['#ececec', '#e2c26a', '#8d8d8d'].includes(hc) ? x4Mix(hc, skin, 0.35) : hd));
  for (const [x0, side] of [[x0L, -1], [x0R, 1]]) {
    const inner = side < 0 ? x0 + 3 : x0, outer = side < 0 ? x0 : x0 + 3;
    R(x0, 17, 4, 1, sk2);                                                // eye socket shade
    R(x0, 18, 4, 1, lash); P(outer, 18, sk3);                            // upper lid and lashes
    P(outer, 19, white2); P(inner, 19, white);
    P(x0 + 1, 19, F.eyeCol); P(x0 + 2, 19, F.eyeCol);
    P(side < 0 ? x0 + 2 : x0 + 1, 19, x4Mix(F.eyeCol, '#000000', 0.5)); // pupil toward the camera
    R(x0 + 1, 20, 2, 1, sk2);                                            // lower lid
    if (F.lines > 1) P(outer, 20, sk3);
    // brows
    const bx = side < 0 ? x0 - 1 : x0 + 4;
    const row = (y, from, to) => { for (let i = from; i <= to; i++) P(side < 0 ? bx + i : bx - i, y, brc); };
    if (F.brow === 0) { row(16, 0, 4); if (F.browThick > 1) row(15, 1, 3); }
    else if (F.brow === 1) { row(15, 1, 3); row(16, 0, 0); row(16, 4, 4); if (F.browThick > 1) row(16, 1, 2); }
    else { row(15, 0, 2); row(16, 2, 4); if (F.browThick > 1) row(16, 0, 1); }
  }

  // ---- nose ----
  const nb = 23 + F.noseLen - 1;                                  // row of the nostrils
  for (let y = 19; y < nb - 1; y++) { P(19, y, sk1); P(21, y, sk2); }
  P(19, nb - 1, skH); P(20, nb - 1, sk1); P(21, nb - 1, sk2);    // tip
  const nl = Math.round(19.5 - F.noseW - 0.5), nr = MX(nl);
  P(nl, nb, sk2); P(nr, nb, sk3); P(nl + 1, nb, sk4); P(nr - 1, nb, sk4);
  for (let x = nl + 2; x <= nr - 2; x++) P(x, nb, sk2);
  P(nr, nb - 1, sk2); P(nr + 1, nb, sk2);                          // side of the nose away from the light
  P(19, nb + 1, sk2); P(20, nb + 1, sk2);                          // groove above the lip

  // ---- facial hair ----
  const fc = hc === '#ececec' ? '#d8d8d8' : hc, fl = hc === '#17110d' ? '#3a3036' : shade(fc, 0.25), fd = shade(fc, -0.3);
  const ml = 20 - F.mouthW, mr = MX(ml);                          // mouth corners
  const beardZone = (x, y) => {
    if (!inFace(x, y)) return false;
    const d = Math.abs(x + 0.5 - 19.5);
    if (y >= nb + 1) return true;
    if (d >= F.hw - 1.6 && y >= 16) return true;                   // sideburns
    if (d >= F.hw - 3 && y >= 21) return true;                     // cheeks
    return false;
  };
  const lipZone = (x, y) => y >= 24 && y <= 26 + (F.fullLips ? 1 : 0) && x >= ml && x <= mr;
  let upperLip = true;
  const fill = (test, colorAt) => { for (let y = 14; y <= F.chinY; y++) for (let x = 8; x < 32; x++) if (test(x, y)) P(x, y, colorAt(x, y)); };
  const beardCol = (x, y) => { const n = noise(x, y), d = x - 19.5; if (d > 3.5) return n > 0.75 ? fc : fd; if (d < -3.5 && n > 0.72) return fl; return n < 0.08 ? fd : fc; };
  switch (L.beard) {
    case 'stubble': { const s1 = x4Mix(skin, fc, 0.22), s2 = x4Mix(skin, fc, 0.36); fill((x, y) => beardZone(x, y) && !lipZone(x, y), (x, y) => ((x + y) & 1) ? s1 : s2); break; }
    case 'stache': fill((x, y) => (y === nb + 1 || y === 24) && x >= ml && x <= mr || (y === 25 && (x === ml || x === mr)), beardCol); upperLip = false; break;
    case 'goatee': fill((x, y) => ((y === nb + 1 || y === 24) && x >= ml && x <= mr) || (y === 25 && (x === ml || x === mr)) || (y >= 27 && x >= 17 && x <= 22 && inFace(x, y)) || (y === 26 && (x === 19 || x === 20)), beardCol); upperLip = false; break;
    case 'strap': fill((x, y) => { if (!inFace(x, y) || y < 16) return false; const [a, b] = span(y); return x <= a + 1 || x >= b - 2 || y >= F.chinY - 1; }, beardCol); break;
    case 'full': fill((x, y) => beardZone(x, y) && !(y >= 25 && y <= 26 && x > ml && x < mr), beardCol); upperLip = false; break;
    case 'big': {
      const [a, b] = span(F.chinY - 2), rx = (b - a) / 2 + 1;
      for (let y = F.chinY - 2; y < 39; y++) for (let x = 6; x < 34; x++) {
        const e = ((x + 0.5 - 19.5) / rx) ** 2 + ((y + 0.5 - (F.chinY - 2)) / 9) ** 2;
        if (e > 1) continue;
        P(x, y, e > 0.82 ? fd : beardCol(x, y));
      }
      fill((x, y) => beardZone(x, y) && !(y >= 25 && y <= 26 && x > ml && x < mr), beardCol); upperLip = false; break;
    }
  }

  // ---- mouth ----
  const lipU = x4Mix(skin, '#6e2a2a', 0.36), lipL = x4Mix(skin, '#b05a52', 0.26), lipHi = x4Mix(lipL, '#ffffff', 0.18), MOUTH = x4Mix(skin, '#24100f', 0.72);
  const hasBeardLip = L.beard === 'full' || L.beard === 'big';
  if (upperLip) { for (let x = ml + 1; x < mr; x++) P(x, 24, lipU); }
  if (F.smile === 4) {                                              // grin
    P(ml, 24, MOUTH); P(mr, 24, MOUTH); P(ml + 1, 25, MOUTH); P(mr - 1, 25, MOUTH);
    for (let x = ml + 2; x <= mr - 2; x++) P(x, 25, '#efe9df');
    for (let x = ml + 2; x <= mr - 2; x++) P(x, 26, lipL);
  } else {
    const up = F.smile >= 2;
    for (let x = ml + 1; x < mr; x++) P(x, 25, MOUTH);
    if (up) { P(ml, 24, MOUTH); P(mr, 24, MOUTH); } else { P(ml, 25, MOUTH); P(mr, 25, MOUTH); }
    for (let x = ml + 1; x < mr; x++) P(x, 26, lipL);
    if (F.fullLips) for (let x = ml + 2; x < mr - 1; x++) P(x, 27, lipL);
  }
  P(ml + 2, 26, lipHi);
  if (!hasBeardLip) { const ys = F.fullLips ? 28 : 27; for (let x = 18; x <= 21; x++) P(x, ys, sk2); }

  // ---- hair on top ----
  const hairline = x => {
    const d = Math.abs(x + 0.5 - 19.5);
    if (d >= F.hw - 1) return 16;                                   // down past the temples to the ears
    if (d >= F.hw - 2.5) return F.hairline + 1;
    if (d >= 3) return F.hairline - (F.hairline < 11 ? 1 : 0);      // receding corners on older guys
    return F.hairline;
  };
  const capFill = (volTop, volSide, colorAt, lineAt) => {
    const rx = F.hw + 0.7 + volSide, ry = 11.8 + volTop;
    for (let y = 0; y < 18; y++) for (let x = 6; x < 34; x++) {
      if (y >= (lineAt || hairline)(x)) continue;
      const e = ((x + 0.5 - 19.5) / rx) ** 2 + ((y + 0.5 - 18.5) / ry) ** 2;
      if (e > 1) continue;
      const s = colorAt(x, y, e); if (s) P(x, y, s);
    }
  };
  const base = (x, y) => hairCol(x, y, hc, hl, hd);
  switch (L.hair) {
    case 'bald': P(15, 9, skH); P(16, 9, skH); P(14, 10, skH); P(17, 8, sk1); break;
    case 'buzz': { const b1 = x4Mix(skin, hc, 0.55), b2 = x4Mix(skin, hc, 0.68); capFill(0, 0, (x, y) => (noise(x, y) > 0.5 ? b1 : b2)); break; }
    case 'short': capFill(1, 0.3, (x, y, e) => (e > 0.9 ? hd : base(x, y))); for (let y = 8; y < 11; y++) P(16, y, hd); break;
    case 'fade': {
      const f1 = x4Mix(skin, hc, 0.4), f2 = x4Mix(skin, hc, 0.6);
      capFill(1.6, 0, (x, y, e) => { const d = Math.abs(x + 0.5 - 19.5); if (d > F.hw - 2.5 && y > 9) return y > 12 ? f1 : f2; return e > 0.92 ? hd : base(x, y); });
      break;
    }
    case 'curly': capFill(2.4, 1, (x, y, e) => { if (e > 0.86 && noise(x, y) < 0.4) return null; const n = noise(x >> 1, y >> 1); return n > 0.62 ? hl : n < 0.22 ? hd : hc; }); break;
    case 'afro': capFill(0, 0, (x, y) => base(x, y)); break;
    case 'mohawk': {
      const m1 = x4Mix(skin, hc, 0.38);
      capFill(0, 0, () => m1);
      for (let y = 1; y < 13; y++) for (let x = 17; x <= 22; x++) {
        if (y < 3 && (x === 17 || x === 22)) continue;
        P(x, y, x === 17 || x === 22 ? hd : base(x, y));
      }
      break;
    }
    case 'dreads':
      capFill(0.8, 0.2, (x, y) => (x % 3 === 0 ? hd : y % 3 === 0 ? hl : hc));
      dread(sideL - 1, 13, 13); dread(MX(sideL - 1) - 1, 13, 13);
      break;
    case 'braids': { const scalp = x4Mix(skin, hc, 0.3); capFill(0.3, 0, (x, y) => (x % 3 === 0 ? scalp : ((x + y) & 1) ? hc : hd)); break; }
    case 'long':
      capFill(1, 0.4, (x, y, e) => (x === 19 || x === 20) && y > 6 ? hd : (e > 0.9 ? hd : base(x, y)));
      for (let y = 13; y < 31; y++) for (const x of [sideL - 2, sideL - 1, MX(sideL - 1), MX(sideL - 2)]) { if (y > 28 && noise(x, y) < 0.5) continue; P(x, y, x === sideL - 2 || x === MX(sideL - 2) ? hd : hc); }
      break;
    case 'mullet': capFill(0.8, 0.2, (x, y, e) => (e > 0.9 ? hd : base(x, y))); break;
    case 'bun':
      capFill(0.3, 0, (x, y) => ((y & 1) ? hc : (x < 18 ? hl : hd)));
      for (let y = 1; y < 8; y++) for (let x = 16; x <= 23; x++) { const e = ((x + 0.5 - 19.5) / 3.6) ** 2 + ((y + 0.5 - 4.5) / 3) ** 2; if (e <= 1) P(x, y, e > 0.7 ? hd : base(x, y)); }
      R(17, 7, 6, 1, hd);
      break;
  }

  // ---- frame ----
  c.fillStyle = '#120e1e'; c.fillRect(0, 0, W, 1); c.fillRect(0, H - 1, W, 1); c.fillRect(0, 0, 1, H); c.fillRect(W - 1, 0, 1, H);
};

// ---------------------------------------------------------------------
// PLAYER LOOK editor: skin tone row, and you can edit the look of ANY
// player in the league (not just your own roster), so a lookalike can be
// made to look the way you want. Your edits are saved with the league.
// ---------------------------------------------------------------------
const X81_SKIN_N = ['LIGHT', 'LIGHT TAN', 'TAN', 'BROWN', 'DARK BROWN', 'DEEP'];
const _x81CardHtml = x4CardHtml;
x4CardHtml = function (p, mine) { return _x81CardHtml(p, true); };
function x81Refresh(f) {
  try { saveLeague(); } catch (e) { }
  try { _x5Faces.delete(f.p.id); } catch (e) { }
  x4MountCard(f.p, f.t);
}
x4Set = function (id, fn) {
  const f = findPlayer(id); if (!f) return;
  const cur = Object.assign({}, x4Look(f.p));
  fn(cur);
  f.p.look = cur;
  x81Refresh(f);
};
const _x81Mount = x4MountCard;
x4MountCard = function (p, t) {
  _x81Mount(p, t);
  try {
    const card = $('#modal') && $('#modal').querySelector('.x4card'); if (!card) return;
    const si = SKINS.indexOf(p.skin);
    const row = `<div class="x4row x81skin"><small>SKIN TONE</small><button class="btn xs" data-act="x81Skin" data-d="-1" data-id="${p.id}">◀</button><b><i class="x4sw" style="background:${p.skin || SKINS[2]}"></i>${si < 0 ? 'CUSTOM' : X81_SKIN_N[si]}</b><button class="btn xs" data-act="x81Skin" data-d="1" data-id="${p.id}">▶</button></div>`;
    const first = card.querySelector('.x4ctl .x4row');
    if (first) first.insertAdjacentHTML('beforebegin', row);
  } catch (e) { console.warn(e); }
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a !== 'x81Skin' && a !== 'x4Reset') return;
  const id = isNaN(+b.dataset.id) ? b.dataset.id : +b.dataset.id;
  const f = findPlayer(id); if (!f) return;
  if (a === 'x81Skin') {
    ev.stopPropagation(); ev.preventDefault();
    if (!f.p.look || !f.p.look.hair) f.p.look = Object.assign({}, x4Look(f.p)); // keep his hair when the tone changes
    const i = SKINS.indexOf(f.p.skin), d = +b.dataset.d;
    f.p.skin = SKINS[((i < 0 ? 2 : i) + d + SKINS.length) % SKINS.length];
    x81Refresh(f);
  } else if (!f.t || f.t.id !== LEAGUE.user) { // reset for other teams' players (your own are handled in extras4)
    delete f.p.look; try { _x4Cache.delete(f.p); } catch (e) { }
    x81Refresh(f);
  }
}, true);
