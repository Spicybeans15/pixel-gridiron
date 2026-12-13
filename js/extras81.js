// =====================================================================
// extras81.js — lifelike face cards. A media-day studio headshot drawn in
// a 120x132 space and scaled onto whatever canvas it lands on, so the
// player card, tour guide, jumbotron, player of the week and Hall of Fame
// all show the same portrait. Every player gets his own face shape, eye
// color, brows, nose, lips and expression, rolled from his id so it never
// changes. Hair, beard and hair color come from the PLAYER LOOK editor
// (x4Look); skin tone from the skin-tone row.
// =====================================================================
const X81_EYES_DARK = ['#3a2416', '#4a2e1a', '#2e1c12', '#563620'];
const X81_EYES_LIGHT = ['#4a2e1a', '#5a3a1e', '#6b5a2a', '#3d6a9a', '#4f7a4a', '#6a7a86', '#2e1c12'];
const X81_BIG = { OL: 1, DL: 1, TE: 0.6, LB: 0.5, RB: 0.2 };

function x81Feat(p) {
  const fn = p.fn || '', ln = p.ln || '', id = p.id == null ? '' : p.id;
  const h = x4Hash('face|' + id + '|' + fn + '|' + ln);
  const h2 = x4Hash('f2|' + ln + '|' + id + '|' + fn);
  const r = (n, s) => ((h >>> s) % n);
  const q = (n, s) => ((h2 >>> s) % n);
  const big = X81_BIG[p.pos] || 0;
  const dark = SKINS.indexOf(p.skin) >= 3;
  const age = p.age || 25;
  const eyeW = 10.7 + r(3, 10) * 0.55 + big * 0.25;
  return {
    hw: 28.6 + r(5, 0) * 1.2 + big * 1.5,
    len: 75 + r(4, 2) * 2.2,
    jaw: 0.82 + r(5, 4) * 0.03,
    chin: 0.40 + r(4, 6) * 0.03,
    eyeW: eyeW,
    eyeH: 3.9 + r(2, 12) * 0.55,
    eyeSepR: 1.05 + r(3, 8) * 0.05,
    eyeCol: dark ? X81_EYES_DARK[r(4, 11)] : X81_EYES_LIGHT[r(7, 11)],
    brow: r(3, 14),
    browThick: 3.4 + r(3, 16) * 0.9,
    noseW: 12.4 + r(4, 18) * 1.2 + (dark ? 0.8 : 0),
    nose: r(3, 20),
    mouthW: 18.4 + r(4, 22) * 1.6 + big * 0.4,
    lip: 3.8 + r(4, 24) * 0.7 + (dark ? 0.4 : 0),
    smile: r(5, 26),
    ear: r(2, 28),
    neckW: 12.5 + big * 2.8 + q(2, 0) * 1.3,
    hairline: 0.168 + q(3, 1) * 0.018 - (age >= 34 && q(3, 3) === 0 ? 0.012 : 0),
    lines: age >= 36 ? 2 : age >= 31 ? 1 : 0,
    freckles: !dark && q(4, 4) === 0,
    mole: q(6, 5) === 0,
    cleft: q(4, 6) === 0,
    seed: h2 >>> 0
  };
}

x4Portrait = function (cv, p, col) {
  const c = cv.getContext('2d');
  if (!c) return;
  const VW = 120, VH = 132;
  const sc = Math.min(cv.width / VW, cv.height / VH) || 1;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(sc, 0, 0, sc, (cv.width - VW * sc) / 2, (cv.height - VH * sc) / 2);
  c.imageSmoothingEnabled = true;
  c.lineJoin = 'round';
  c.lineCap = 'round';

  const L = x4Look(p) || { hair: 'short', beard: 'none', hc: '#3b2414' };
  const F = x81Feat(p);
  const skin = p.skin || '#b07a4a';
  const sk0 = shade(skin, 0.32), skH = shade(skin, 0.18), sk1 = shade(skin, 0.07);
  const sk2 = shade(skin, -0.10), sk3 = shade(skin, -0.22), sk4 = shade(skin, -0.37), OL = shade(skin, -0.60);
  const hc = L.hc || '#3b2414';
  const hl = hc === '#17110d' ? '#3a3036' : shade(hc, 0.32);
  const hd = shade(hc, -0.36), hO = x4Mix(shade(hc, -0.6), '#120e1e', 0.5);
  // brows keep a natural tone even when the hair is bleached, gray or dyed
  const browC = hc === '#2f6fd6' || hc === '#d64f9a' ? '#3b2414'
    : hc === '#ececec' ? '#7a726a'
    : hc === '#e2c26a' ? '#9a7742'
    : hc === '#8d8d8d' ? '#6a6259'
    : hc;
  const bhl = shade(browC, 0.26), bhd = shade(browC, -0.34);
  const jy = (col && col.jersey) || '#3a3f55';
  const tr = (col && col.trim) || '#d8d8e0';
  const hm = (col && col.helmet) || jy;

  // seeded random so skin, fabric and hair texture never change
  let seed = F.seed || 1;
  const rnd = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const rgba = (h, a) => {
    let x = String(h || '#000000').replace('#', '');
    if (x.length === 3) x = x.split('').map(v => v + v).join('');
    const n = parseInt(x, 16) || 0;
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  };
  const grad = (x0, y0, x1, y1, stops) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  };
  const soft = (x, y, rx, ry, colr, a) => {
    c.save();
    c.translate(x, y);
    c.scale(Math.max(0.01, rx), Math.max(0.01, ry));
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgba(colr, a));
    g.addColorStop(0.55, rgba(colr, a * 0.55));
    g.addColorStop(1, rgba(colr, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 1, 0, 6.2832);
    c.fill();
    c.restore();
  };
  const ellipse = (x, y, rx, ry, rot) => {
    c.beginPath();
    c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, 6.2832);
  };
  const path = (build, fill, stroke, lw) => {
    c.beginPath();
    build();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
  };

  // ---- proportions ----
  const cx = 60, crown = 12;
  const len = F.len, chinY = crown + len;
  const hw = F.hw, jw = hw * F.jaw, chw = hw * F.chin;
  const eyeW = F.eyeW, eyeH = F.eyeH, eyeSep = eyeW * F.eyeSepR;
  const eyeY = crown + len * 0.44;
  const browY = eyeY - 5.9;
  const noseTip = crown + len * 0.615, noseBase = noseTip + 2.8, noseW = F.noseW;
  const mouthY = crown + len * 0.79;
  const jawY = crown + len * 0.75;
  const cheekY = crown + len * 0.55;
  const chinLow = chinY + 2.6;
  const hairY0 = crown + len * F.hairline;
  const earTopY = eyeY - 8.6, earBotY = noseBase - 2.2;
  const mw = F.mouthW / 2, lip = F.lip;
  const nw = F.neckW;

  // ---- studio backdrop ----
  c.fillStyle = grad(0, 0, VW, VH, [[0, x4Mix(hm, '#0b1020', 0.72)], [0.55, x4Mix(jy, '#070a12', 0.66)], [1, '#05070c']]);
  c.fillRect(0, 0, VW, VH);
  soft(50, 54, 82, 76, hl, 0.18);
  soft(86, 30, 52, 50, jy, 0.16);
  c.save();
  c.globalAlpha = 0.045;
  c.fillStyle = '#ffffff';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(44, 0); c.lineTo(0, 96); c.closePath(); c.fill();
  c.restore();
  for (let i = 0; i < 12; i++) {
    const bx = rnd() * VW, by = rnd() * 118, br = 2.4 + rnd() * 7;
    soft(bx, by, br, br, i % 3 ? hl : tr, 0.05 + rnd() * 0.07);
  }

  // ---- neck ----
  const neckPath = () => {
    c.moveTo(cx - nw * 0.72, chinY - 16);
    c.bezierCurveTo(cx - nw * 0.8, chinY + 6, cx - nw * 1.0, 104, cx - nw * 1.35, 121);
    c.lineTo(cx + nw * 1.35, 121);
    c.bezierCurveTo(cx + nw * 1.0, 104, cx + nw * 0.8, chinY + 6, cx + nw * 0.72, chinY - 16);
    c.closePath();
  };
  path(neckPath, grad(cx - nw, 80, cx + nw, 122, [[0, sk1], [0.42, sk2], [1, sk3]]));
  c.save();
  c.beginPath(); neckPath(); c.clip();
  soft(cx, chinY + 5, nw * 1.25, 11, sk4, 0.52);
  soft(cx - nw * 0.32, 102, nw * 0.55, 13, skH, 0.32);
  soft(cx + nw * 1.02, 106, nw * 0.6, 16, sk4, 0.42);
  soft(cx - nw * 1.02, 108, nw * 0.45, 15, sk3, 0.20);
  c.strokeStyle = rgba(sk4, 0.32);
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(cx - nw * 0.5, chinY + 8); c.quadraticCurveTo(cx - nw * 0.62, 104, cx - nw * 0.78, 115);
  c.moveTo(cx + nw * 0.5, chinY + 8); c.quadraticCurveTo(cx + nw * 0.62, 104, cx + nw * 0.78, 115);
  c.stroke();
  soft(cx + 1.2, 100, 1.6, 5.2, sk4, 0.30); // throat shadow
  soft(cx - 1.4, 99, 1.0, 4.5, skH, 0.30);   // throat highlight
  c.restore();

  // ---- shoulder pads and jersey ----
  const jGrad = grad(0, 104, 0, 132, [[0, shade(jy, 0.20)], [0.5, jy], [1, shade(jy, -0.4)]]);
  path(() => {
    c.moveTo(0, 132); c.lineTo(0, 127);
    c.bezierCurveTo(3, 121, 9, 117, 18, 114.5);
    c.bezierCurveTo(28, 111.5, 38, 109.8, 46, 109.2);
    c.lineTo(46, 112.4);
    c.quadraticCurveTo(60, 120.6, 74, 112.4);
    c.lineTo(74, 109.2);
    c.bezierCurveTo(82, 109.8, 92, 111.5, 102, 114.5);
    c.bezierCurveTo(111, 117, 117, 121, 120, 127);
    c.lineTo(120, 132); c.closePath();
  }, jGrad);
  // pad ridges
  c.save();
  c.globalAlpha = 0.20;
  c.strokeStyle = '#ffffff';
  c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(11, 119); c.bezierCurveTo(25, 111.5, 39, 109.4, 47, 109); c.stroke();
  c.beginPath(); c.moveTo(109, 119); c.bezierCurveTo(95, 111.5, 81, 109.4, 73, 109); c.stroke();
  c.globalAlpha = 0.22;
  c.strokeStyle = shade(jy, -0.6);
  c.lineWidth = 2.0;
  c.beginPath(); c.moveTo(13, 121.5); c.bezierCurveTo(27, 114, 40, 111.8, 48, 111.4); c.stroke();
  c.beginPath(); c.moveTo(107, 121.5); c.bezierCurveTo(93, 114, 80, 111.8, 72, 111.4); c.stroke();
  c.restore();
  // sleeve seams + trim
  c.save();
  c.globalAlpha = 0.75;
  c.strokeStyle = tr;
  c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(19, 113.4); c.bezierCurveTo(16, 120, 14, 126, 13.5, 132); c.stroke();
  c.beginPath(); c.moveTo(101, 113.4); c.bezierCurveTo(104, 120, 106, 126, 106.5, 132); c.stroke();
  c.globalAlpha = 0.22;
  c.strokeStyle = shade(jy, -0.55);
  c.lineWidth = 3.4;
  c.beginPath(); c.moveTo(21.5, 113.8); c.bezierCurveTo(18.5, 120, 16.5, 126, 16, 132); c.stroke();
  c.beginPath(); c.moveTo(98.5, 113.8); c.bezierCurveTo(101.5, 120, 103.5, 126, 104, 132); c.stroke();
  c.restore();
  // collar
  c.save();
  c.strokeStyle = tr;
  c.lineWidth = 3.6;
  c.beginPath(); c.moveTo(45, 109.6); c.quadraticCurveTo(60, 122.4, 75, 109.6); c.stroke();
  c.strokeStyle = rgba('#ffffff', 0.30);
  c.lineWidth = 0.8;
  c.beginPath(); c.moveTo(46.2, 109.9); c.quadraticCurveTo(60, 121.4, 73.8, 109.9); c.stroke();
  c.strokeStyle = rgba('#000000', 0.35);
  c.lineWidth = 1.0;
  c.beginPath(); c.moveTo(45.8, 111.6); c.quadraticCurveTo(60, 124.2, 74.2, 111.6); c.stroke();
  c.restore();

  // ---- ears ----
  const drawEar = (side) => {
    const ex = cx + side * hw * 0.975;
    const ey = (earTopY + earBotY) / 2, eh = (earBotY - earTopY) / 2;
    c.save();
    c.beginPath();
    c.moveTo(ex - side * 2.2, ey - eh * 0.9);
    c.bezierCurveTo(ex + side * 3.5, ey - eh * 0.85, ex + side * 3.9, ey + eh * 0.35, ex + side * 0.6, ey + eh * 0.88);
    c.bezierCurveTo(ex - side * 1.8, ey + eh * 0.98, ex - side * 3.2, ey + eh * 0.4, ex - side * 2.2, ey - eh * 0.9);
    c.closePath();
    c.fillStyle = grad(ex - 4, ey - eh, ex + 4, ey + eh, [[0, sk2], [0.6, sk1], [1, sk3]]);
    c.fill();
    c.strokeStyle = rgba(OL, 0.35);
    c.lineWidth = 0.7;
    c.stroke();
    c.beginPath();
    c.ellipse(ex + side * 1.1, ey + 0.4, 2.1, eh * 0.42, side * 0.2, 0, 6.2832);
    c.strokeStyle = rgba(sk4, 0.5);
    c.lineWidth = 0.9;
    c.stroke();
    c.restore();
  };
  drawEar(-1);
  drawEar(1);

  // ---- head ----
  const facePath = () => {
    c.moveTo(cx, crown);
    c.bezierCurveTo(cx - hw * 0.42, crown - 1.5, cx - hw * 0.86, crown + 8.5, cx - hw, cheekY - 11);
    c.bezierCurveTo(cx - hw * 1.012, cheekY + 5, cx - jw * 0.995, jawY - 9, cx - jw, jawY);
    c.bezierCurveTo(cx - jw * 0.965, jawY + 8.5, cx - chw * 1.35, chinY - 5.5, cx - chw, chinY);
    c.bezierCurveTo(cx - chw * 0.62, chinLow + 1.2, cx - chw * 0.28, chinLow + 1.4, cx, chinLow);
    c.bezierCurveTo(cx + chw * 0.28, chinLow + 1.4, cx + chw * 0.62, chinLow + 1.2, cx + chw, chinY);
    c.bezierCurveTo(cx + chw * 1.35, chinY - 5.5, cx + jw * 0.965, jawY + 8.5, cx + jw, jawY);
    c.bezierCurveTo(cx + jw * 0.995, jawY - 9, cx + hw * 1.012, cheekY + 5, cx + hw, cheekY - 11);
    c.bezierCurveTo(cx + hw * 0.86, crown + 8.5, cx + hw * 0.42, crown - 1.5, cx, crown);
    c.closePath();
  };
  path(facePath, grad(0, crown, 0, chinLow, [[0, skH], [0.45, sk1], [1, sk2]]));
  c.save();
  c.beginPath(); facePath(); c.clip();
  // key light from upper left, falloff to the right
  c.fillStyle = grad(cx - hw * 1.25, 0, cx + hw * 1.25, 0, [[0, rgba('#fff3de', 0.10)], [0.48, rgba('#fff3de', 0)], [1, rgba('#1b0d06', 0.23)]]);
  c.fillRect(cx - hw, crown - 2, hw * 2, len + 6);
  // native skin tone through the middle so the face is not a pale mask
  soft(cx + hw * 0.05, cheekY + 2, hw * 0.74, len * 0.21, skin, 0.14);
  // structural shading
  soft(cx - hw * 0.34, crown + len * 0.20, hw * 0.62, len * 0.13, sk0, 0.28);
  soft(cx - hw * 0.48, cheekY - 3, 9.5, 6.5, sk0, 0.20);
  soft(cx + hw * 0.36, crown + len * 0.32, 8.5, 12, sk3, 0.20);
  soft(cx - hw * 0.87, crown + len * 0.32, 6.5, 15, sk4, 0.16);
  soft(cx - eyeSep, eyeY - 1.4, eyeW * 0.72, eyeH * 1.8, sk3, 0.28);
  soft(cx + eyeSep, eyeY - 1.4, eyeW * 0.72, eyeH * 1.8, sk3, 0.28);
  soft(cx - hw * 0.58, cheekY + 12, 7, 9.5, sk3, 0.16);
  soft(cx + hw * 0.58, cheekY + 12, 7, 9.5, sk3, 0.23);
  soft(cx + hw * 0.55, jawY + 1, 11.5, 11, sk4, 0.20);
  soft(cx - hw * 0.48, jawY + 2, 9.5, 10, sk4, 0.12);
  soft(cx, chinY - 7.5, 6.2, 3.4, sk0, 0.22);
  soft(cx, chinY + 0.6, 5.4, 2.4, sk3, 0.20);
  // nasolabial folds
  const nlA = 0.18 + F.lines * 0.07;
  for (let d = -1; d <= 1; d += 2) {
    c.strokeStyle = rgba(sk4, nlA);
    c.lineWidth = 1.15;
    c.beginPath();
    c.moveTo(cx + d * noseW * 0.42, noseBase + 0.4);
    c.quadraticCurveTo(cx + d * (noseW * 0.55), mouthY - 6.5, cx + d * (mw * 0.52 + 1), mouthY - 1.5);
    c.stroke();
  }
  // skin texture
  for (let i = 0; i < 170; i++) {
    const x = cx - hw + rnd() * hw * 2, y = crown + 2 + rnd() * (len - 2);
    c.fillStyle = rgba(rnd() < 0.5 ? sk3 : sk4, 0.04 + rnd() * 0.05);
    c.fillRect(x, y, 0.7, 0.7);
  }
  if (F.freckles) {
    for (let i = 0; i < 36; i++) {
      const x = cx + (rnd() - 0.5) * hw * 1.25, y = cheekY - 9 + rnd() * 13;
      c.fillStyle = rgba(shade(skin, -0.34), 0.14 + rnd() * 0.13);
      c.beginPath(); c.arc(x, y, 0.5 + rnd() * 0.45, 0, 6.2832); c.fill();
    }
  }
  if (F.mole) {
    const x = cx + (rnd() < 0.5 ? -1 : 1) * (hw * 0.36 + rnd() * 4), y = cheekY - 3 + rnd() * 11;
    c.fillStyle = rgba(shade(skin, -0.5), 0.75);
    c.beginPath(); c.arc(x, y, 0.8, 0, 6.2832); c.fill();
  }
  // age lines
  if (F.lines) {
    c.save();
    c.strokeStyle = rgba(sk4, 0.28);
    c.lineWidth = 0.7;
    for (let i = 0; i <= F.lines; i++) {
      const y = crown + len * (0.21 + i * 0.035);
      c.beginPath(); c.moveTo(cx - hw * 0.52, y); c.quadraticCurveTo(cx - hw * 0.18, y - 1.5, cx + hw * 0.02, y - 0.7); c.stroke();
      c.beginPath(); c.moveTo(cx + hw * 0.52, y); c.quadraticCurveTo(cx + hw * 0.18, y - 1.5, cx - hw * 0.02, y - 0.7); c.stroke();
    }
    for (let d = -1; d <= 1; d += 2) {
      for (let i = 0; i < 2; i++) {
        const ox = cx + d * (eyeSep + eyeW * 0.5 + 1.6), oy = eyeY - 1.6 + i * 2.2;
        c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + d * (3.2 + i), oy - 1.4 + i * 1.1); c.stroke();
      }
    }
    c.restore();
  }
  // face outline, lit from the left
  c.strokeStyle = grad(cx - hw, 0, cx + hw, 0, [[0, rgba(sk0, 0.35)], [0.4, rgba(sk2, 0.35)], [1, rgba(OL, 0.62)]]);
  c.lineWidth = 0.75;
  c.beginPath(); facePath(); c.stroke();

  // ---- brows ----
  const bxi = cx - eyeSep + eyeW * 0.98, bxo = cx - eyeSep - eyeW * 1.16;
  const drawBrow = (d) => {
    const ix = cx + d * (eyeSep - eyeW * 0.42), ox = cx + d * (eyeSep + eyeW * 0.62);
    const iy = browY + 1.0, oy = browY + (F.brow === 1 ? 0.1 : F.brow === 2 ? 1.4 : 0.6);
    const mx = cx + d * eyeSep, my = browY - 0.2;
    const th = F.browThick;
    path(() => {
      c.moveTo(ix, iy + th * 0.5);
      c.quadraticCurveTo(mx, my - th * 0.25, ox, oy);
      c.quadraticCurveTo(mx, my + th * 0.62, ix, iy - th * 0.38);
      c.closePath();
    }, grad(ix, browY - th, ox, browY + th, [[0, bhl], [0.55, browC], [1, bhd]]));
    for (let i = 0; i < 15; i++) {
      const t = rnd();
      const x = ix + (ox - ix) * t;
      const y = iy + (oy - iy) * t - Math.sin(t * Math.PI) * 1.4;
      c.strokeStyle = rgba(i % 2 ? bhd : bhl, 0.20 + rnd() * 0.22);
      c.lineWidth = 0.45;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + d * (1.1 + rnd() * 1.3), y + (rnd() - 0.4) * 1.1);
      c.stroke();
    }
  };
  drawBrow(-1);
  drawBrow(1);

  // ---- eyes ----
  const lashCol = rgba(shade(browC, -0.45), 0.62);
  const drawEye = (d) => {
    const ex = cx + d * eyeSep, ey = eyeY;
    const ew = eyeW / 2, eh = eyeH / 2;
    const inn = ex - d * ew, out = ex + d * ew;
    const yIn = ey + 0.55, yOut = ey + 0.15;
    const lidTop = ey - eh;
    const openPath = () => {
      c.moveTo(inn, yIn);
      c.bezierCurveTo(inn + d * ew * 0.25, lidTop - 0.6, out - d * ew * 0.25, lidTop + 0.1, out, yOut);
      c.bezierCurveTo(out - d * ew * 0.35, ey + eh * 0.78, inn + d * ew * 0.35, ey + eh * 0.92, inn, yIn);
      c.closePath();
    };
    path(openPath, grad(0, ey - eh, 0, ey + eh, [[0, '#ddd3c4'], [0.55, '#cdbfad'], [1, '#b4a491']]));
    c.save();
    c.beginPath(); openPath(); c.clip();
    const ix = ex + d * 0.5, iy = ey + 0.2, ir = eh * 1.0 + 0.6;
    const ig = c.createRadialGradient(ix - ir * 0.25, iy - ir * 0.25, ir * 0.08, ix, iy, ir);
    ig.addColorStop(0, shade(F.eyeCol, 0.38));
    ig.addColorStop(0.55, F.eyeCol);
    ig.addColorStop(0.9, shade(F.eyeCol, -0.38));
    ig.addColorStop(1, shade(F.eyeCol, -0.62));
    ellipse(ix, iy, ir, ir);
    c.fillStyle = ig;
    c.fill();
    c.strokeStyle = rgba(shade(F.eyeCol, -0.72), 0.7);
    c.lineWidth = 0.9;
    c.stroke();
    // iris fibers
    c.save();
    ellipse(ix, iy, ir * 0.97, ir * 0.97); c.clip();
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * 6.2832 + rnd() * 0.2;
      c.strokeStyle = rgba(i % 2 ? shade(F.eyeCol, -0.45) : shade(F.eyeCol, 0.35), 0.20);
      c.lineWidth = 0.5;
      c.beginPath();
      c.moveTo(ix + Math.cos(a) * ir * 0.36, iy + Math.sin(a) * ir * 0.36);
      c.lineTo(ix + Math.cos(a) * ir * 0.94, iy + Math.sin(a) * ir * 0.94);
      c.stroke();
    }
    c.restore();
    // pupil
    const pg = c.createRadialGradient(ix - 0.4, iy - 0.4, 0.15, ix, iy, ir * 0.46);
    pg.addColorStop(0, '#2a201e');
    pg.addColorStop(1, '#070505');
    ellipse(ix, iy, ir * 0.43, ir * 0.43);
    c.fillStyle = pg;
    c.fill();
    // catchlights
    c.fillStyle = 'rgba(255,255,255,0.78)';
    ellipse(ix - ir * 0.32, iy - ir * 0.34, 0.95, 0.85); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.26)';
    ellipse(ix + ir * 0.3, iy + ir * 0.42, 0.45, 0.4); c.fill();
    // lid shadow over the top of the eye
    c.fillStyle = grad(0, ey - eh - 0.6, 0, ey - eh * 0.15, [[0, rgba('#1a0e08', 0.44)], [1, rgba('#1a0e08', 0)]]);
    c.fillRect(ix - ir - 1.5, ey - eh - 1, ir * 2 + 3, eh + 1);
    // tiny vessels in the corners
    c.strokeStyle = 'rgba(150,64,54,0.20)';
    c.lineWidth = 0.4;
    c.beginPath();
    c.moveTo(inn + d * 1.2, yIn - 0.2); c.quadraticCurveTo(inn + d * 3, yIn - 0.8, inn + d * 4.2, yIn - 0.2);
    c.moveTo(out - d * 1.2, yOut + 0.6); c.quadraticCurveTo(out - d * 2.6, yOut + 1.1, out - d * 3.6, yOut + 0.8);
    c.stroke();
    c.restore();
    // lash line
    c.strokeStyle = lashCol;
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(inn, yIn);
    c.bezierCurveTo(inn + d * ew * 0.25, lidTop - 0.6, out - d * ew * 0.25, lidTop + 0.1, out, yOut);
    c.stroke();
    // lower lid
    c.strokeStyle = rgba(sk4, 0.36);
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(inn + d * 0.9, yIn + 0.7);
    c.bezierCurveTo(inn + d * ew * 0.4, ey + eh * 0.92, out - d * ew * 0.35, ey + eh * 0.72, out, yOut + 0.5);
    c.stroke();
    c.strokeStyle = 'rgba(255,235,220,0.18)';
    c.lineWidth = 0.5;
    c.beginPath();
    c.moveTo(inn + d * 1.4, yIn + 1.2);
    c.bezierCurveTo(inn + d * ew * 0.4, ey + eh * 1.02, out - d * ew * 0.35, ey + eh * 0.82, out - d * 0.8, yOut + 0.95);
    c.stroke();
    // crease
    c.strokeStyle = rgba(sk4, 0.24);
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(inn + d * 0.6, yIn - 2.1);
    c.quadraticCurveTo(ex, lidTop - 1.7, out - d * 0.5, yOut - 1.9);
    c.stroke();
  };
  drawEye(-1);
  drawEye(1);

  // ---- nose ----
  soft(cx - noseW * 0.08, noseTip - 2.6, noseW * 0.30, 3.2, sk0, 0.34);
  c.strokeStyle = rgba(sk0, 0.5);
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(cx - 2.1, browY + 5.5);
  c.quadraticCurveTo(cx - 3.5, noseTip - 8, cx - 1.1, noseTip - 1.4);
  c.stroke();
  c.strokeStyle = rgba(sk3, 0.5);
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(cx + 1.9, browY + 4.6);
  c.quadraticCurveTo(cx + 3.3, noseTip - 8, cx + 1.3, noseTip - 0.8);
  c.stroke();
  for (let d = -1; d <= 1; d += 2) {
    soft(cx + d * noseW * 0.43, noseBase - 1.5, noseW * 0.25, noseW * 0.21, sk1, 0.85);
    c.strokeStyle = rgba(sk4, 0.42);
    c.lineWidth = 1.0;
    c.beginPath();
    c.moveTo(cx + d * noseW * 0.5, noseBase - 6.2);
    c.quadraticCurveTo(cx + d * noseW * 0.7, noseBase - 2, cx + d * noseW * 0.44, noseBase + 0.3);
    c.stroke();
    c.save();
    c.globalAlpha = 0.85;
    c.fillStyle = '#2a100c';
    c.beginPath();
    c.ellipse(cx + d * noseW * 0.27, noseBase - 0.1, noseW * 0.13, 1.0, d * 0.25, 0, 6.2832);
    c.fill();
    c.restore();
  }
  soft(cx, noseBase + 2.4, noseW * 0.52, 3.0, sk4, 0.42);
  // philtrum
  c.strokeStyle = rgba(sk4, 0.24);
  c.lineWidth = 0.8;
  for (let d = -1; d <= 1; d += 2) {
    c.beginPath();
    c.moveTo(cx + d * 1.6, noseBase + 2.2);
    c.lineTo(cx + d * 1.15, mouthY - lip * 0.55 - 0.6);
    c.stroke();
  }
  c.restore(); // end face clip

  // ---- lip geometry (painted after the beard so it stays visible) ----
  const lipBase = x4Mix(skin, '#8f3f3d', SKINS.indexOf(p.skin) >= 3 ? 0.27 : 0.40);
  const lipLow = x4Mix(skin, '#b25d59', SKINS.indexOf(p.skin) >= 3 ? 0.29 : 0.35);
  const lift = F.smile >= 4 ? 2.4 : F.smile === 3 ? 1.7 : F.smile === 2 ? 0.9 : F.smile === 1 ? 0.3 : 0;
  const cLy = mouthY - lift;
  const topPeak = mouthY - lip * 0.92, topDip = topPeak + lip * 0.42;
  const upperPath = () => {
    c.moveTo(cx - mw, cLy);
    c.bezierCurveTo(cx - mw * 0.72, cLy - lip * 0.15, cx - mw * 0.5, topPeak + 0.5, cx - mw * 0.28, topPeak);
    c.quadraticCurveTo(cx - mw * 0.12, topPeak + lip * 0.22, cx, topDip);
    c.quadraticCurveTo(cx + mw * 0.12, topPeak + lip * 0.22, cx + mw * 0.28, topPeak);
    c.bezierCurveTo(cx + mw * 0.5, topPeak + 0.5, cx + mw * 0.72, cLy - lip * 0.15, cx + mw, cLy);
    c.quadraticCurveTo(cx, mouthY + 0.9, cx - mw, cLy);
    c.closePath();
  };
  const lowerPath = () => {
    c.moveTo(cx - mw, cLy);
    c.quadraticCurveTo(cx - mw * 0.62, mouthY + lip * 0.62, cx - mw * 0.28, mouthY + lip * 0.92);
    c.quadraticCurveTo(cx, mouthY + lip * 1.06, cx + mw * 0.28, mouthY + lip * 0.92);
    c.quadraticCurveTo(cx + mw * 0.62, mouthY + lip * 0.62, cx + mw, cLy);
    c.quadraticCurveTo(cx, mouthY + 0.6, cx - mw, cLy);
    c.closePath();
  };
  if (F.cleft) {
    c.strokeStyle = rgba(sk4, 0.20);
    c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(cx, chinY - 5.4); c.lineTo(cx, chinY - 1.2); c.stroke();
    soft(cx - 2.6, chinY - 4, 2.2, 3.6, sk0, 0.18);
    soft(cx + 2.6, chinY - 4, 2.2, 3.6, sk0, 0.14);
  }

  // ---- facial hair ----
  const beardPath = (ext, wide) => {
    const bx = hw * (0.94 + (wide || 0));
    c.moveTo(cx - bx, mouthY - 7);
    c.bezierCurveTo(cx - bx * 1.02, jawY - 3, cx - jw * 1.02, jawY + 7, cx - jw * 0.88, chinY - 4 + ext);
    c.quadraticCurveTo(cx, chinY + 10 + ext, cx + jw * 0.88, chinY - 4 + ext);
    c.bezierCurveTo(cx + jw * 1.02, jawY + 7, cx + bx * 1.02, jawY - 3, cx + bx, mouthY - 7);
    c.quadraticCurveTo(cx, mouthY + 1, cx - bx, mouthY - 7);
    c.closePath();
  };
  const beardTexture = (ext, wide, n) => {
    c.save();
    c.beginPath(); beardPath(ext, wide); c.clip();
    c.fillStyle = grad(cx - hw, mouthY, cx + hw, chinY + 12 + (ext || 0), [[0, rgba(hl, 0.72)], [0.35, rgba(hc, 0.95)], [1, rgba(hd, 0.98)]]);
    c.fillRect(cx - hw * 1.3, mouthY - 12, hw * 2.6, chinY - mouthY + 30 + (ext || 0));
    for (let i = 0; i < (n || 260); i++) {
      const x = cx + (rnd() * 2 - 1) * hw * 1.06, y = mouthY - 8 + rnd() * (chinY - mouthY + 16 + (ext || 0));
      const g = rnd();
      c.strokeStyle = rgba(g < 0.34 ? hl : g < 0.62 ? hc : g < 0.86 ? hd : hO, 0.18 + rnd() * 0.34);
      c.lineWidth = 0.5 + rnd() * 0.4;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + (rnd() * 2 - 1) * 1.2, y + 1.8, x + (rnd() * 2 - 1) * 1.6, y + 3.6 + rnd() * 2.4);
      c.stroke();
    }
    c.restore();
  };
  // stray hairs around the beard outline so it fades into the skin instead
  // of ending on a hard drawn edge
  const beardFuzz = (ext, wide) => {
    const bx = hw * (0.94 + (wide || 0)), by = chinY - 4 + (ext || 0);
    for (let i = 0; i < 130; i++) {
      let x, y, ox, oy;
      if (rnd() < 0.5) {
        const side = rnd() < 0.5 ? -1 : 1;
        x = cx + side * bx * (0.97 + rnd() * 0.05);
        y = mouthY - 6 + rnd() * (jawY - mouthY + 10);
        ox = side; oy = (rnd() - 0.5) * 0.7;
      } else {
        const u = rnd() * 2 - 1;
        x = cx + u * jw * 0.92;
        y = by + (1 - u * u) * 12.5 + (rnd() - 0.5) * 2.5;
        ox = u * 0.5; oy = 1;
      }
      c.strokeStyle = rgba(rnd() < 0.4 ? hl : rnd() < 0.75 ? hc : hd, 0.10 + rnd() * 0.24);
      c.lineWidth = 0.4 + rnd() * 0.35;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + ox * (1 + rnd() * 1.6), y + oy * (1 + rnd() * 2.0));
      c.stroke();
    }
  };
  const mustache = () => {
    const m2 = mw * 0.58, top = mouthY - lip * 1.28, bot = mouthY - lip * 0.22;
    c.save();
    c.beginPath();
    c.moveTo(cx - m2, bot);
    c.quadraticCurveTo(cx - m2 * 0.72, top - 1.2, cx - m2 * 0.2, top);
    c.quadraticCurveTo(cx, top - 0.6, cx + m2 * 0.2, top);
    c.quadraticCurveTo(cx + m2 * 0.72, top - 1.2, cx + m2, bot);
    c.quadraticCurveTo(cx + m2 * 0.55, bot - 1.2, cx, bot - 0.8);
    c.quadraticCurveTo(cx - m2 * 0.55, bot - 1.2, cx - m2, bot);
    c.closePath();
    c.fillStyle = grad(cx - m2, top, cx + m2, bot, [[0, hd], [0.4, hc], [1, hd]]);
    c.fill();
    c.clip();
    for (let i = 0; i < 80; i++) {
      const x = cx - m2 + rnd() * m2 * 2, y = top + rnd() * (bot - top);
      c.strokeStyle = rgba(rnd() < 0.5 ? hl : hd, 0.22);
      c.lineWidth = 0.5;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (x < cx ? -1 : 1) * (1 + rnd() * 2), y + 1.4 + rnd() * 2);
      c.stroke();
    }
    c.restore();
  };
  const bd = L.beard || 'none';
  if (bd === 'stubble') {
    c.save();
    c.beginPath(); beardPath(0, 0); c.clip();
    c.globalAlpha = 0.55;
    c.fillStyle = rgba(hc, 0.10);
    c.fillRect(0, mouthY - 8, VW, chinY - mouthY + 20);
    c.globalAlpha = 1;
    for (let i = 0; i < 420; i++) {
      const x = cx + (rnd() * 2 - 1) * hw * 1.04, y = mouthY - 8 + rnd() * (chinY - mouthY + 12);
      c.fillStyle = rgba(rnd() < 0.5 ? hd : hc, 0.10 + rnd() * 0.26);
      c.fillRect(x, y, 0.8, 0.8);
    }
    c.restore();
  } else if (bd === 'strap') {
    c.save();
    c.strokeStyle = hc;
    c.lineWidth = 6.4;
    c.beginPath();
    c.moveTo(cx - hw * 0.9, mouthY - 6);
    c.bezierCurveTo(cx - hw * 0.96, jawY - 2, cx - jw * 0.98, jawY + 7, cx - jw * 0.8, chinY - 5);
    c.quadraticCurveTo(cx, chinY + 4, cx + jw * 0.8, chinY - 5);
    c.bezierCurveTo(cx + jw * 0.98, jawY + 7, cx + hw * 0.96, jawY - 2, cx + hw * 0.9, mouthY - 6);
    c.stroke();
    c.strokeStyle = rgba(hl, 0.45);
    c.lineWidth = 1.2;
    c.stroke();
    c.restore();
  } else if (bd === 'goatee') {
    c.save();
    c.beginPath();
    c.ellipse(cx, chinY - 5, chw * 1.08 + 2, 10.5, 0, 0, 6.2832);
    c.clip();
    c.fillStyle = grad(cx, chinY - 16, cx, chinY + 5, [[0, hc], [1, hd]]);
    c.fillRect(cx - chw - 5, chinY - 20, chw * 2 + 10, 30);
    for (let i = 0; i < 90; i++) {
      const x = cx + (rnd() * 2 - 1) * chw, y = chinY - 14 + rnd() * 18;
      c.strokeStyle = rgba(rnd() < 0.5 ? hl : hd, 0.18 + rnd() * 0.25);
      c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() * 2 - 1), y + 3); c.stroke();
    }
    c.restore();
    c.fillStyle = hc;
    c.beginPath(); c.ellipse(cx, mouthY + lip * 1.18, 3.1, 2.1, 0, 0, 6.2832); c.fill();
  } else if (bd === 'full' || bd === 'big') {
    beardTexture(bd === 'big' ? 13 : 0, bd === 'big' ? 0.10 : 0, bd === 'big' ? 380 : 280);
    beardFuzz(bd === 'big' ? 13 : 0, bd === 'big' ? 0.10 : 0);
    if (bd === 'big') {
      c.save();
      c.strokeStyle = rgba(hc, 0.85);
      c.lineWidth = 0.7;
      for (let i = 0; i < 44; i++) {
        const x = cx + (rnd() * 2 - 1) * jw * 0.95, y = chinY + 7;
        c.strokeStyle = rgba(rnd() < 0.5 ? hc : hd, 0.7);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (rnd() * 2 - 1) * 2.2, y + 4 + rnd() * 6);
        c.stroke();
      }
      c.restore();
    }
  }

  // mouth is drawn after the beard so the lips stay visible
  path(upperPath, grad(0, topPeak, 0, mouthY, [[0, shade(lipBase, 0.10)], [1, shade(lipBase, -0.18)]]));
  path(lowerPath, grad(0, mouthY, 0, mouthY + lip, [[0, shade(lipLow, -0.06)], [1, lipLow]]));
  c.strokeStyle = rgba('#2a100f', 0.80);
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(cx - mw, cLy);
  c.quadraticCurveTo(cx, mouthY + 0.6, cx + mw, cLy);
  c.stroke();
  if (F.smile >= 4) {
    const openTop = mouthY + 0.1, openBot = mouthY + lip * 0.92;
    path(() => {
      c.moveTo(cx - mw * 0.86, cLy + 0.4);
      c.quadraticCurveTo(cx, openTop - 0.7, cx + mw * 0.86, cLy + 0.4);
      c.quadraticCurveTo(cx, openBot + 0.5, cx - mw * 0.86, cLy + 0.4);
      c.closePath();
    }, '#2b0f0d');
    path(() => {
      c.moveTo(cx - mw * 0.8, cLy + 0.9);
      c.quadraticCurveTo(cx, openTop - 0.2, cx + mw * 0.8, cLy + 0.9);
      c.quadraticCurveTo(cx, openTop + 2.6, cx - mw * 0.8, cLy + 0.9);
      c.closePath();
    }, grad(0, cLy, 0, openTop + 3, [[0, '#cec5b4'], [1, '#f8f3e8']]));
    c.strokeStyle = 'rgba(120,108,92,0.35)';
    c.lineWidth = 0.4;
    for (let i = 1; i <= 5; i++) {
      const x = cx - mw * 0.8 + (mw * 1.6) * i / 6;
      c.beginPath();
      c.moveTo(x, openTop - 0.2 + Math.abs(x - cx) * 0.05);
      c.lineTo(x, openTop + 2.3);
      c.stroke();
    }
    soft(cx, mouthY + lip * 0.55, mw * 0.42, 0.9, '#2a100f', 0.18);
  }
  soft(cx, mouthY + lip * 0.36, mw * 0.34, lip * 0.16, '#ffe8e0', 0.18);
  soft(cx - mw * 0.1, topPeak + lip * 0.32, mw * 0.25, 0.8, '#ffded6', 0.11);
  if (bd === 'stache' || bd === 'full' || bd === 'big') mustache();

  // ---- hair ----
  const hlY = (x) => {
    const ax = Math.abs(x - cx) / hw;
    return hairY0 + Math.pow(ax, 1.5) * 5.0 + ax * ax * 2.0;
  };
  const capPath = (topExtra, sideExtra) => {
    const top = crown - 1.2 - (topExtra || 0), side = hw * (1.03 + (sideExtra || 0));
    c.moveTo(cx - side * 0.94, earTopY - 2);
    c.bezierCurveTo(cx - side * 1.06, earTopY - 10, cx - side * 1.06, crown + 14, cx - hw * 0.93, crown + 3.5);
    c.bezierCurveTo(cx - hw * 0.70, crown - 5, cx - hw * 0.30, top, cx, top);
    c.bezierCurveTo(cx + hw * 0.30, top, cx + hw * 0.70, crown - 5, cx + hw * 0.93, crown + 3.5);
    c.bezierCurveTo(cx + side * 1.06, crown + 14, cx + side * 1.06, earTopY - 10, cx + side * 0.94, earTopY - 2);
    c.quadraticCurveTo(cx + hw * 0.74, hlY(cx + hw * 0.74) - 3.5, cx + hw * 0.44, hlY(cx + hw * 0.44));
    c.quadraticCurveTo(cx + hw * 0.18, hlY(cx + hw * 0.18) + 0.6, cx, hlY(cx));
    c.quadraticCurveTo(cx - hw * 0.18, hlY(cx - hw * 0.18) + 0.6, cx - hw * 0.44, hlY(cx - hw * 0.44));
    c.quadraticCurveTo(cx - hw * 0.74, hlY(cx - hw * 0.74) - 3.5, cx - side * 0.94, earTopY - 2);
    c.closePath();
  };
  const paintCap = (topExtra, sideExtra, o) => {
    o = o || {};
    c.save();
    c.beginPath(); capPath(topExtra || 0, sideExtra || 0); c.clip();
    c.globalAlpha = o.baseAlpha == null ? 1 : o.baseAlpha;
    c.fillStyle = grad(cx - hw, crown - ((topExtra || 0) + 3), cx + hw, earTopY + 7, [[0, hl], [0.45, hc], [1, hd]]);
    c.fillRect(0, 0, VW, VH);
    c.globalAlpha = 1;
    const n = o.n || 70, sl = o.len || 6;
    for (let i = 0; i < n; i++) {
      const ex = cx + (rnd() * 2 - 1) * hw * 1.05;
      const ey = hlY(ex) - 0.5 - rnd() * sl;
      const sx = cx - hw * 0.22 + (rnd() * 2 - 1) * hw * 0.55;
      const sy = crown - 1 + rnd() * 3;
      const g = rnd();
      c.strokeStyle = rgba(g < 0.42 ? hl : g < 0.70 ? hc : g < 0.92 ? hd : hO, 0.12 + rnd() * 0.22);
      c.lineWidth = 0.5 + rnd() * 0.55;
      c.beginPath();
      c.moveTo(sx, sy);
      c.quadraticCurveTo((sx + ex) / 2 + (rnd() * 2 - 1) * 3, (sy + ey) / 2, ex, ey);
      c.stroke();
    }
    // break the hairline rim with irregular skin gaps so it never reads
    // as a headband, then float hairs across it and let them fade
    for (let i = 0; i < 32; i++) {
      const x = cx - hw * 0.97 + rnd() * hw * 1.94;
      soft(x, hlY(x) + 0.2 + (rnd() - 0.35) * 2.0, 2.4 + rnd() * 2.6, 1.5 + rnd() * 1.3, skin, 0.14 + rnd() * 0.22);
    }
    soft(cx - hw * 0.4, crown - (topExtra || 0) - 1, hw * 0.7, 10, hl, 0.13);
    c.restore();
    for (let i = 0; i < (o.fringe == null ? 80 : o.fringe); i++) {
      const t = rnd() * 2 - 1, x = cx + t * hw * 0.99, edge = hlY(x) + (rnd() - 0.5) * 1.7;
      const ln2 = 0.8 + rnd() * 3.0 + Math.abs(t) * 1.4;
      c.strokeStyle = rgba(rnd() < 0.42 ? hl : rnd() < 0.74 ? hc : hd, 0.14 + rnd() * 0.34);
      c.lineWidth = 0.4 + rnd() * 0.4;
      c.beginPath();
      c.moveTo(x, edge - ln2);
      c.lineTo(x + (rnd() * 2 - 1) * 1.0, edge + 0.5 + rnd() * 2.2);
      c.stroke();
    }
  };
  const sideburn = (side, len2, w) => {
    const x = cx + side * hw * 0.94, top = earTopY - 3;
    c.save();
    c.beginPath();
    c.moveTo(x - w * 0.55, top);
    c.bezierCurveTo(x + w * 0.55, top, x + w * 0.5, top + len2 * 0.65, x + w * 0.12, top + len2);
    c.lineTo(x - w * 0.2, top + len2 - 0.8);
    c.bezierCurveTo(x - w * 0.6, top + len2 * 0.55, x - w * 0.62, top + 2, x - w * 0.55, top);
    c.closePath();
    c.fillStyle = grad(x, top, x, top + len2, [[0, hl], [0.5, hc], [1, hd]]);
    c.fill();
    c.restore();
  };
  const style = L.hair || 'short';
  if (style === 'bald') {
    c.save();
    c.beginPath(); facePath(); c.clip();
    soft(cx - hw * 0.26, crown + 9, hw * 0.5, 10, '#fff6e8', 0.20);
    soft(cx + hw * 0.18, crown + 13, hw * 0.3, 8, skH, 0.15);
    c.restore();
    for (let d = -1; d <= 1; d += 2) {
      for (let i = 0; i < 40; i++) {
        const x = cx + d * (hw * (0.9 + rnd() * 0.12)), y = earTopY + rnd() * 14;
        c.fillStyle = rgba(hc, 0.16);
        c.fillRect(x, y, 0.7, 0.6);
      }
    }
  } else if (style === 'buzz') {
    paintCap(1.5, -0.01, { n: 170, len: 5, baseAlpha: 0.82, fringe: 150 });
    c.save();
    c.beginPath(); capPath(1.5, -0.01); c.clip();
    for (let i = 0; i < 260; i++) {
      const x = cx + (rnd() * 2 - 1) * hw;
      const y = crown - 2 + rnd() * (hlY(x) - crown + 4);
      c.fillStyle = rgba(skin, 0.08 + rnd() * 0.20);
      c.fillRect(x, y, 0.8 + rnd() * 0.7, 0.7);
    }
    c.restore();
    sideburn(-1, 7, 2.6);
    sideburn(1, 7, 2.6);
  } else if (style === 'short') {
    paintCap(3, 0, { n: 80, len: 8 });
    c.save();
    c.beginPath(); capPath(3, 0); c.clip();
    c.strokeStyle = rgba(sk3, 0.45);
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(cx - hw * 0.3, crown + 1);
    c.quadraticCurveTo(cx - hw * 0.42, crown + 5, cx - hw * 0.5, hlY(cx - hw * 0.5) - 1);
    c.stroke();
    c.strokeStyle = rgba(hl, 0.45);
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(cx - hw * 0.3 + 1.1, crown + 1);
    c.quadraticCurveTo(cx - hw * 0.42 + 1.1, crown + 5, cx - hw * 0.5 + 1.1, hlY(cx - hw * 0.5) - 1);
    c.stroke();
    c.restore();
    sideburn(-1, 10, 3.2);
    sideburn(1, 10, 3.2);
  } else if (style === 'fade') {
    paintCap(5, 0.02, { n: 60, len: 9 });
    c.save();
    c.beginPath();
    c.moveTo(cx - hw * 1.12, earTopY - 2); c.lineTo(cx - hw * 0.8, earTopY - 2);
    c.lineTo(cx - hw * 0.8, earBotY + 2); c.lineTo(cx - hw * 0.98, earBotY + 2); c.closePath();
    c.moveTo(cx + hw * 0.8, earTopY - 2); c.lineTo(cx + hw * 1.12, earTopY - 2);
    c.lineTo(cx + hw * 0.98, earBotY + 2); c.lineTo(cx + hw * 0.8, earBotY + 2); c.closePath();
    c.clip();
    c.fillStyle = rgba(hc, 0.45);
    c.fillRect(cx - hw, earTopY - 4, hw * 2, earBotY - earTopY + 8);
    for (let i = 0; i < 26; i++) {
      const y = earTopY - 2 + rnd() * 13;
      c.strokeStyle = rgba(hd, 0.22);
      c.lineWidth = 0.5;
      c.beginPath();
      c.moveTo(cx - hw * 1.15, y); c.lineTo(cx - hw * 0.78, y);
      c.moveTo(cx + hw * 0.78, y); c.lineTo(cx + hw * 1.15, y);
      c.stroke();
    }
    c.restore();
    sideburn(-1, 4, 2.4);
    sideburn(1, 4, 2.4);
  } else if (style === 'curly') {
    c.save();
    c.beginPath();
    const top = crown - 8, side = hw * 1.08;
    c.moveTo(cx - side, earTopY + 2);
    c.bezierCurveTo(cx - side * 1.08, crown + 12, cx - hw * 0.98, crown + 1, cx - hw * 0.6, top + 3);
    c.bezierCurveTo(cx - hw * 0.28, top - 2, cx + hw * 0.28, top - 2, cx + hw * 0.6, top + 3);
    c.bezierCurveTo(cx + hw * 0.98, crown + 1, cx + side * 1.08, crown + 12, cx + side, earTopY + 2);
    c.quadraticCurveTo(cx + hw * 0.7, hlY(cx + hw * 0.7) - 3, cx + hw * 0.42, hlY(cx + hw * 0.42));
    c.quadraticCurveTo(cx, hlY(cx) + 1, cx - hw * 0.42, hlY(cx - hw * 0.42));
    c.quadraticCurveTo(cx - hw * 0.7, hlY(cx - hw * 0.7) - 3, cx - side, earTopY + 2);
    c.closePath();
    c.clip();
    c.fillStyle = grad(cx - hw, crown - 8, cx + hw, earTopY, [[0, hl], [0.5, hc], [1, hd]]);
    c.fillRect(0, 0, VW, VH);
    for (let i = 0; i < 280; i++) {
      const a = rnd() * 6.2832, rr = Math.sqrt(rnd());
      const x = cx + Math.cos(a) * rr * hw * 1.02, y = crown + 2 + Math.sin(a) * rr * 11;
      c.strokeStyle = rgba(rnd() < 0.42 ? hl : rnd() < 0.72 ? hc : hd, 0.28 + rnd() * 0.34);
      c.lineWidth = 0.7 + rnd() * 0.5;
      c.beginPath();
      c.arc(x, y, 1.2 + rnd() * 1.5, rnd() * 3.1, rnd() * 3.1 + 3.4);
      c.stroke();
    }
    c.restore();
    sideburn(-1, 8, 3);
    sideburn(1, 8, 3);
  } else if (style === 'afro') {
    paintCap(14, 0.12, { n: 130, len: 10 });
    for (let i = 0; i < 28; i++) {
      const a = Math.PI + (i / 27) * Math.PI;
      const x = cx + Math.cos(a) * hw * 1.06, y = crown - 5 + Math.sin(a) * 13;
      ellipse(x, y, 3.0 + rnd() * 1.6, 2.8 + rnd() * 1.4);
      c.fillStyle = rgba(rnd() < 0.4 ? hl : rnd() < 0.6 ? hc : hd, 0.95);
      c.fill();
    }
    c.save();
    c.beginPath(); capPath(14, 0.12); c.clip();
    for (let i = 0; i < 260; i++) {
      const x = cx - hw * 1.1 + rnd() * hw * 2.2, y = crown - 12 + rnd() * 30;
      c.strokeStyle = rgba(rnd() < 0.4 ? hl : rnd() < 0.7 ? hc : hd, 0.26 + rnd() * 0.2);
      c.lineWidth = 0.6 + rnd() * 0.4;
      c.beginPath(); c.arc(x, y, 1 + rnd() * 1.5, 0, 5); c.stroke();
    }
    c.restore();
    sideburn(-1, 6, 3.4);
    sideburn(1, 6, 3.4);
  } else if (style === 'mohawk') {
    c.save();
    c.beginPath();
    for (let d = -1; d <= 1; d += 2) {
      c.moveTo(cx + d * hw * 0.28, hlY(cx + d * hw * 0.28) - 6);
      c.lineTo(cx + d * hw * 1.1, earTopY + 1);
      c.lineTo(cx + d * hw * 1.1, earTopY - 4);
      c.closePath();
    }
    c.clip();
    c.fillStyle = rgba(hc, 0.20);
    c.fillRect(0, 0, VW, VH);
    c.restore();
    const w0 = 8;
    c.save();
    c.beginPath();
    c.moveTo(cx - w0, hlY(cx - w0));
    c.quadraticCurveTo(cx - w0 * 1.5, crown - 8, cx - w0 * 0.5, crown - 16);
    c.quadraticCurveTo(cx, crown - 18.5, cx + w0 * 0.5, crown - 16);
    c.quadraticCurveTo(cx + w0 * 1.5, crown - 8, cx + w0, hlY(cx + w0));
    c.quadraticCurveTo(cx, hlY(cx) + 3, cx - w0, hlY(cx - w0));
    c.closePath();
    c.clip();
    c.fillStyle = grad(0, crown - 18, 0, hlY(cx), [[0, hl], [0.5, hc], [1, hd]]);
    c.fillRect(0, 0, VW, VH);
    for (let i = 0; i < 70; i++) {
      const x = cx + (rnd() * 2 - 1) * w0, y = crown - 16 + rnd() * 24;
      c.strokeStyle = rgba(rnd() < 0.5 ? hl : hd, 0.3);
      c.lineWidth = 0.5;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (rnd() * 2 - 1) * 1.2, y + 4 + rnd() * 4);
      c.stroke();
    }
    c.restore();
    sideburn(-1, 6, 2.4);
    sideburn(1, 6, 2.4);
  } else if (style === 'dreads') {
    paintCap(5, 0.03, { n: 80, len: 8 });
    // rope ridges over the cap so it reads as locs, not a smooth helmet
    c.save();
    c.beginPath(); capPath(5, 0.03); c.clip();
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x0 = cx - hw * 0.82 + t * hw * 1.64;
      const y0 = crown + 1 + Math.abs(t - 0.5) * 6;
      c.strokeStyle = rgba(i % 2 ? hc : hd, 0.75);
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(cx + (x0 - cx) * 0.25, crown - 1);
      c.quadraticCurveTo(x0, y0 + 4, x0, hlY(x0) + 1);
      c.stroke();
      c.strokeStyle = rgba(hl, 0.30);
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(cx + (x0 - cx) * 0.25, crown - 0.2);
      c.quadraticCurveTo(x0, y0 + 4, x0, hlY(x0));
      c.stroke();
    }
    c.restore();
    for (let i = 0; i < 12; i++) {
      const side = i < 6 ? -1 : 1, k = i % 6, t = k / 5;
      const x0 = cx + side * hw * (0.93 + t * 0.14), y0 = crown - 3 + t * 9;
      const len2 = 32 + rnd() * 30;
      const x1 = x0 + side * (2 + rnd() * 4), y1 = y0 + len2;
      c.strokeStyle = rgba(hd, 0.9);
      c.lineWidth = 3.2 + rnd() * 1.2;
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + side * 5, y0 + len2 * 0.55, x1, y1); c.stroke();
      c.strokeStyle = rgba(hc, 0.95);
      c.lineWidth = 2.3;
      c.beginPath(); c.moveTo(x0 - 0.5, y0 + 1); c.quadraticCurveTo(x0 + side * 4, y0 + len2 * 0.55, x1 - 0.3, y1 - 1); c.stroke();
      c.strokeStyle = rgba(hl, 0.35);
      c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(x0 + 0.5, y0 + 2); c.quadraticCurveTo(x0 + side * 4, y0 + len2 * 0.55, x1, y1 - 2); c.stroke();
    }
    sideburn(-1, 10, 3);
    sideburn(1, 10, 3);
  } else if (style === 'braids') {
    paintCap(4, 0.02, { n: 40, len: 6 });
    c.save();
    c.beginPath(); capPath(4, 0.02); c.clip();
    for (let i = 0; i < 9; i++) {
      const off = -hw * 0.85 + i * (hw * 1.7 / 8);
      c.strokeStyle = rgba(i % 2 ? hc : hd, 0.55);
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(cx + off * 0.45, crown + 1);
      c.quadraticCurveTo(cx + off * 0.8, crown + 9, cx + off, hlY(cx + off) - 1);
      c.stroke();
      c.strokeStyle = rgba(hl, 0.32);
      c.lineWidth = 0.7;
      c.stroke();
    }
    c.restore();
    for (let d = -1; d <= 1; d += 2) {
      for (let k = 0; k < 3; k++) {
        const x0 = cx + d * (hw * 0.95 + k * 3.2), y0 = earTopY - 2;
        const lens = 26 + rnd() * 24;
        for (let y = 0; y < lens; y += 4) {
          const wob = Math.sin((y / 4 + k) * 1.7) * 1.1;
          c.strokeStyle = rgba(y % 8 < 4 ? hc : hd, 0.9);
          c.lineWidth = 2.5;
          c.beginPath(); c.moveTo(x0 + wob, y0 + y); c.lineTo(x0 + wob, y0 + y + 3.3); c.stroke();
        }
      }
    }
    sideburn(-1, 4, 2.4);
    sideburn(1, 4, 2.4);
  } else if (style === 'long') {
    for (let d = -1; d <= 1; d += 2) {
      c.save();
      c.beginPath();
      c.moveTo(cx + d * hw * 0.98, crown + 10);
      c.bezierCurveTo(cx + d * hw * 1.09, crown + 30, cx + d * hw * 1.07, 80, cx + d * hw * 1.03, 102);
      c.quadraticCurveTo(cx + d * hw * 1.05, 112, cx + d * hw * 0.92, 109);
      c.bezierCurveTo(cx + d * hw * 0.99, 86, cx + d * hw * 0.97, 48, cx + d * hw * 0.90, crown + 10);
      c.closePath();
      c.fillStyle = grad(d < 0 ? cx - hw : cx, crown, d < 0 ? cx : cx + hw, 108,
        d < 0 ? [[0, hd], [0.5, hc], [1, hl]] : [[0, hl], [0.5, hc], [1, hd]]);
      c.fill();
      for (let i = 0; i < 34; i++) {
        const x = cx + d * (hw * (0.92 + rnd() * 0.40)), y = crown + 16 + rnd() * 86;
        c.strokeStyle = rgba(rnd() < 0.4 ? hl : hd, 0.24);
        c.lineWidth = 0.6;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + d * 3, y + 8, x + d * 2, y + 16);
        c.stroke();
      }
      c.restore();
    }
    paintCap(4, 0.06, { n: 100, len: 12 });
    sideburn(-1, 16, 4);
    sideburn(1, 16, 4);
  } else if (style === 'mullet') {
    paintCap(2, 0.02, { n: 60, len: 7 });
    for (let d = -1; d <= 1; d += 2) {
      c.save();
      c.beginPath();
      c.moveTo(cx + d * hw * 0.99, earTopY - 2);
      c.quadraticCurveTo(cx + d * hw * 1.11, 62, cx + d * hw * 1.12, 94);
      c.quadraticCurveTo(cx + d * hw * 1.08, 110, cx + d * hw * 0.92, 114);
      c.quadraticCurveTo(cx + d * hw * 0.95, 86, cx + d * hw * 0.94, earTopY - 2);
      c.closePath();
      c.fillStyle = grad(cx + d * hw * 0.94, earTopY, cx + d * hw * 1.12, 114, [[0, hc], [1, hd]]);
      c.fill();
      for (let i = 0; i < 26; i++) {
        const x = cx + d * hw * (0.95 + rnd() * 0.28), y = earTopY + rnd() * 70;
        c.strokeStyle = rgba(rnd() < 0.4 ? hl : hd, 0.22);
        c.lineWidth = 0.6;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 8 + rnd() * 6); c.stroke();
      }
      c.restore();
    }
    sideburn(-1, 8, 3);
    sideburn(1, 8, 3);
  } else if (style === 'bun') {
    paintCap(3, 0.01, { n: 50, len: 7 });
    const bx = cx + hw * 0.42, by = crown - 9;
    c.fillStyle = grad(bx - 6, by - 6, bx + 6, by + 6, [[0, hl], [0.6, hc], [1, hd]]);
    c.beginPath(); c.ellipse(bx, by, 7, 6.2, 0.3, 0, 6.2832); c.fill();
    for (let i = 0; i < 24; i++) {
      const a = rnd() * 6.2832, rr = Math.sqrt(rnd()) * 5;
      c.strokeStyle = rgba(rnd() < 0.5 ? hl : hd, 0.3);
      c.lineWidth = 0.5;
      c.beginPath(); c.arc(bx + Math.cos(a) * rr, by + Math.sin(a) * rr * 0.9, 1.4, a, a + 2.4); c.stroke();
    }
    c.strokeStyle = rgba(hd, 0.8);
    c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(bx, by + 5.4, 6, 1.8, 0.3, 0, 3.1416); c.stroke();
    sideburn(-1, 6, 2.6);
    sideburn(1, 6, 2.6);
  } else {
    paintCap(3, 0, { n: 70, len: 7 });
    sideburn(-1, 9, 3);
    sideburn(1, 9, 3);
  }

  // soft cast shadow from the hairline onto the forehead
  if (style !== 'bald') {
    c.save();
    c.beginPath(); facePath(); c.clip();
    for (let i = 0; i <= 14; i++) {
      const x = cx - hw * 0.92 + i * (hw * 1.84 / 14);
      soft(x, hlY(x) + 2.2, 4.0, 1.9, shade(skin, -0.42), 0.12);
    }
    c.restore();
  }

  // ---- finish: vignette and frame ----
  const vg = c.createRadialGradient(cx, 54, 28, cx, 58, 92);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(0.7, 'rgba(0,0,0,0.10)');
  vg.addColorStop(1, 'rgba(0,0,0,0.48)');
  c.fillStyle = vg;
  c.fillRect(0, 0, VW, VH);
  c.strokeStyle = 'rgba(8,6,12,0.9)';
  c.lineWidth = 2;
  c.strokeRect(1, 1, VW - 2, VH - 2);
  c.strokeStyle = 'rgba(255,255,255,0.06)';
  c.lineWidth = 0.6;
  c.strokeRect(2.6, 2.6, VW - 5.2, VH - 5.2);
  c.setTransform(1, 0, 0, 1, 0, 0);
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
