// =====================================================================
// extras4.js — player looks: hairstyles, facial hair, hair color,
// a pixel face card in the player popup, and a look editor for your guys.
// The in-game sprite (render.js drawPlayer) reads these looks too.
// =====================================================================
const X4_HAIR = [
  { k: 'buzz', n: 'BUZZ CUT' }, { k: 'short', n: 'SHORT' }, { k: 'fade', n: 'HIGH FADE' }, { k: 'curly', n: 'CURLS' },
  { k: 'afro', n: 'AFRO' }, { k: 'mohawk', n: 'MOHAWK' }, { k: 'dreads', n: 'DREADS' }, { k: 'braids', n: 'BRAIDS' },
  { k: 'long', n: 'LONG FLOW' }, { k: 'mullet', n: 'MULLET' }, { k: 'bun', n: 'MAN BUN' }, { k: 'bald', n: 'BALD' },
];
const X4_BEARD = [
  { k: 'none', n: 'CLEAN SHAVEN' }, { k: 'stubble', n: 'STUBBLE' }, { k: 'stache', n: 'MUSTACHE' }, { k: 'goatee', n: 'GOATEE' },
  { k: 'strap', n: 'CHIN STRAP' }, { k: 'full', n: 'FULL BEARD' }, { k: 'big', n: 'BIG BEARD' },
];
const X4_HC = [
  { c: '#17110d', n: 'BLACK' }, { c: '#3b2414', n: 'DARK BROWN' }, { c: '#6e4524', n: 'BROWN' }, { c: '#a8742e', n: 'DIRTY BLONDE' },
  { c: '#e2c26a', n: 'BLONDE' }, { c: '#a4421c', n: 'RED' }, { c: '#8d8d8d', n: 'GRAY' }, { c: '#ececec', n: 'WHITE' },
  { c: '#2f6fd6', n: 'DYED BLUE' }, { c: '#d64f9a', n: 'DYED PINK' },
];
const X4_HANG = { long: 1, dreads: 1, braids: 1, mullet: 1, afro: 1 };

function x4Hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const _x4Cache = new WeakMap();
// a player's look: saved custom look if he has one, otherwise a stable one rolled from his id + name
function x4Look(p) {
  if (!p) return null;
  if (p.look && p.look.hair) return p.look;
  let L = _x4Cache.get(p); if (L) return L;
  const h = x4Hash(`${p.id}|${p.fn}|${p.ln}`), r = (n, s) => ((h >>> s) % n);
  const dark = SKINS.indexOf(p.skin) >= 3;
  const hairs = dark ? ['buzz', 'fade', 'fade', 'short', 'curly', 'afro', 'dreads', 'dreads', 'braids', 'braids', 'bald', 'mohawk', 'long']
    : ['buzz', 'short', 'short', 'short', 'fade', 'curly', 'long', 'mullet', 'bun', 'bald', 'mohawk', 'buzz', 'long'];
  const hcs = dark ? [0, 0, 0, 0, 1, 1] : [0, 1, 1, 2, 2, 3, 4, 5];
  const beards = ['none', 'none', 'none', 'stubble', 'stubble', 'stache', 'goatee', 'strap', 'full', 'full', 'big'];
  let hc = hcs[r(hcs.length, 7)];
  if ((p.age || 0) >= 33 && r(3, 13) === 0) hc = 6;
  let hair = hairs[r(hairs.length, 0)];
  if ((p.age || 0) >= 32 && r(4, 17) === 0) hair = 'bald';
  L = { hair, beard: beards[r(beards.length, 21)], hc: X4_HC[hc].c };
  _x4Cache.set(p, L);
  return L;
}
function x4Mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
  return '#' + ((1 << 24) | (ch(16) << 8 << 8) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}

// ---------- in-game sprite bits (called from drawPlayer; hr() is facing-aware, +dx = front) ----------
function x4HangOutline(hr, hair) {
  if (hair === 'long') hr(-6, -2, 4, 7);
  else if (hair === 'dreads') hr(-6, -2, 3, 8);
  else if (hair === 'braids') hr(-6, -1, 3, 7);
  else if (hair === 'mullet') hr(-6, -1, 3, 5);
  else if (hair === 'afro') hr(-5, -3, 2, 6);
}
function x4HangHair(ctx, hr, L) {
  if (!X4_HANG[L.hair]) return;
  const c = L.hc, d = shade(c, -0.3);
  ctx.fillStyle = c;
  switch (L.hair) {
    case 'long': hr(-5, -1, 2, 4); hr(-4, 3, 2, 1); ctx.fillStyle = d; hr(-5, 2, 1, 1); break;
    case 'dreads': hr(-5, -1, 1, 6); hr(-4, 0, 1, 6); ctx.fillStyle = d; hr(-5, 1, 1, 1); hr(-4, 3, 1, 1); hr(-5, 4, 1, 1); break;
    case 'braids': hr(-4, 0, 1, 5); hr(-5, 1, 1, 4); ctx.fillStyle = d; hr(-4, 2, 1, 1); hr(-5, 3, 1, 1); break;
    case 'mullet': hr(-4, 0, 1, 3); hr(-5, 1, 1, 2); break;
    case 'afro': hr(-4, -2, 1, 4); break;
  }
}
function x4FaceHair(ctx, hr, L, skin) {
  const c = L.hc;
  switch (L.beard) {
    case 'stubble': ctx.fillStyle = x4Mix(skin, c, 0.35); hr(1, 1, 3, 1); hr(1, 2, 2, 1); break;
    case 'stache': ctx.fillStyle = c; hr(2, 0, 2, 1); break;
    case 'goatee': ctx.fillStyle = c; hr(3, 0, 1, 1); hr(1, 2, 2, 1); break;
    case 'strap': ctx.fillStyle = c; hr(1, 0, 1, 2); hr(1, 2, 2, 1); break;
    case 'full': ctx.fillStyle = c; hr(1, 0, 1, 2); hr(2, 0, 2, 1); hr(1, 2, 2, 1); hr(3, 1, 1, 1); break;
    case 'big': ctx.fillStyle = c; hr(1, 0, 1, 2); hr(2, 0, 2, 1); hr(1, 2, 3, 1); hr(3, 1, 1, 1); hr(1, 3, 3, 1); hr(2, 4, 1, 1); break;
  }
}

// ---------- the face card portrait (front-facing, 40x44 pixels) ----------
function x4Portrait(cv, p, col) {
  const c = cv.getContext('2d'), W = 40, H = 44;
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, W, H);
  const L = x4Look(p), skin = p.skin || '#b07a4a', hc = L.hc, hd = shade(hc, -0.3), hl = shade(hc, 0.25);
  const sk2 = shade(skin, -0.18), sk3 = shade(skin, -0.32), sk1 = shade(skin, 0.12);
  const R = (x, y, w, h, s) => { c.fillStyle = s; c.fillRect(x, y, w, h); };
  const ell = (cx, cy, rx, ry, s, y0, y1) => { // filled pixel ellipse, optionally only rows y0..y1
    c.fillStyle = s;
    for (let y = Math.ceil(cy - ry); y <= Math.floor(cy + ry); y++) {
      if (y0 != null && (y < y0 || y > y1)) continue;
      const t = (y + 0.5 - cy) / ry, hw = rx * Math.sqrt(Math.max(0, 1 - t * t));
      const a = Math.round(cx - hw), b = Math.round(cx + hw);
      if (b > a) c.fillRect(a, y, b - a, 1);
    }
  };
  // backdrop: team color with diagonal stripes
  R(0, 0, W, H, shade(col.jersey, -0.45));
  c.fillStyle = shade(col.jersey, -0.32);
  for (let i = -H; i < W; i += 6) for (let y = 0; y < H; y++) { const x = i + y; if (x >= 0 && x < W) c.fillRect(x, y, 2, 1); }
  // hair that sits behind the head
  if (L.hair === 'afro') { ell(20, 15, 15, 13, hd); ell(20, 14, 14, 12, hc); }
  if (L.hair === 'long') { R(8, 14, 24, 22, hd); R(9, 13, 22, 23, hc); }
  // one dreadlock: 2px wide, banded like twisted rope, darker rounded tip
  const dread = (x, y0, len) => {
    R(x - 1, y0, 4, len + 1, '#120e1e');
    for (let y = y0; y < y0 + len; y++) { R(x, y, 2, 1, (y - y0) % 3 === 2 ? hd : hc); if ((y - y0) % 3 === 0) R(x, y, 1, 1, hl); }
    R(x, y0 + len - 1, 2, 1, hd);
  };
  if (L.hair === 'dreads') { // locks hang behind the head, a gap between each
    [[6, 17], [9, 20], [12, 21]].forEach(([x, n]) => { dread(x, 11, n); dread(38 - x, 11, n); });
  }
  if (L.hair === 'braids') { for (const x of [9, 11, 28, 30]) { R(x, 16, 2, 18, hc); for (let y = 17; y < 34; y += 3) R(x, y, 2, 1, hd); } }
  if (L.hair === 'mullet') { R(11, 24, 18, 12, hd); R(12, 24, 16, 11, hc); }
  // shoulders + jersey
  R(1, 35, 38, 9, '#120e1e'); R(2, 36, 36, 8, col.jersey);
  R(2, 36, 36, 1, shade(col.jersey, 0.2));
  R(2, 40, 3, 4, col.trim); R(35, 40, 3, 4, col.trim); // sleeve stripes
  R(14, 34, 12, 3, '#120e1e'); R(15, 35, 10, 2, col.trim); // collar
  // neck
  R(15, 27, 10, 9, '#120e1e'); R(16, 27, 8, 9, skin); R(16, 31, 8, 2, sk2);
  // ears
  R(9, 17, 3, 6, '#120e1e'); R(28, 17, 3, 6, '#120e1e'); R(10, 18, 2, 4, sk2); R(28, 18, 2, 4, sk2);
  // head: darker rim so the face has a soft round shape, lighter forehead
  ell(20, 19, 9.6, 12, '#120e1e'); ell(20, 19, 8.6, 11, sk2); ell(20, 18.5, 7.8, 10.3, skin);
  ell(20, 18.5, 6.6, 10.3, sk1, 9, 12);
  R(17, 30, 6, 1, sk3); // soft shadow under the chin instead of a hard outline
  const MOUTH = '#4a2420';
  const face = () => { // eyes, brows, nose (mirror-symmetric around x=20)
    R(14, 18, 3, 2, '#ffffff'); R(23, 18, 3, 2, '#ffffff');
    R(15, 18, 1, 2, '#1a1220'); R(24, 18, 1, 2, '#1a1220');
    R(14, 20, 3, 1, sk2); R(23, 20, 3, 1, sk2); // under-eye
    const bc = L.hair === 'bald' && L.beard === 'none' ? sk3 : (L.hc === '#ececec' || L.hc === '#e2c26a' ? shade(hc, -0.25) : hd);
    R(13, 16, 4, 1, bc); R(23, 16, 4, 1, bc);
    R(20, 19, 1, 3, sk2); R(18, 22, 4, 1, sk2); R(19, 21, 1, 1, sk1); // nose
  };
  face();
  // hair on top
  const cap = (yb) => { ell(20, 19, 8.8, 11.2, hc, 7, yb); };
  switch (L.hair) {
    case 'bald': R(14, 10, 4, 1, shade(skin, 0.3)); R(13, 11, 2, 1, shade(skin, 0.3)); break;
    case 'buzz': ell(20, 19, 8.8, 11.2, x4Mix(skin, hc, 0.55), 7, 12); R(11, 13, 1, 4, x4Mix(skin, hc, 0.55)); R(28, 13, 1, 4, x4Mix(skin, hc, 0.55)); break;
    case 'short': cap(12); R(11, 13, 2, 5, hc); R(27, 13, 2, 5, hc); R(14, 13, 6, 1, hc); R(15, 8, 6, 1, hl); break;
    case 'fade': ell(20, 12, 8, 6, hd, 5, 13); ell(20, 12, 7.4, 5.4, hc, 6, 13); R(11, 13, 1, 5, x4Mix(skin, hc, 0.45)); R(28, 13, 1, 5, x4Mix(skin, hc, 0.45)); R(15, 7, 7, 1, hl); break;
    case 'curly': for (let i = 0; i < 9; i++) { const x = 11.2 + i * 2.2, y = 8 + ((i * 5) % 3); ell(x, y, 2.6, 2.6, hc); ell(x - 0.5, y - 0.5, 1, 1, hl); } cap(12); R(11, 12, 2, 5, hc); R(27, 12, 2, 5, hc); break;
    case 'afro': ell(20, 12, 13, 9, hc, 0, 13); for (let i = 0; i < 6; i++) R(9 + i * 4, 4 + (i % 2), 1, 1, hl); break;
    case 'mohawk': ell(20, 19, 8.8, 11.2, x4Mix(skin, hc, 0.4), 8, 13); R(17, 1, 6, 13, hd); R(18, 2, 4, 12, hc); R(18, 2, 1, 6, hl); break;
    case 'dreads': cap(12); for (const x of [14, 17, 22, 25]) R(x, 8, 1, 5, hd); R(19, 7, 2, 1, hl); // roped top
      dread(10, 12, 12); dread(28, 12, 12); break; // locks falling over the ears
    case 'braids': cap(13); for (let x = 13; x <= 26; x += 3) R(x, 7, 1, 7, x4Mix(skin, hc, 0.25)); break;
    case 'long': cap(13); R(11, 12, 2, 12, hc); R(27, 12, 2, 12, hc); R(17, 12, 5, 2, hc); R(14, 8, 6, 1, hl); break;
    case 'mullet': cap(12); R(11, 13, 2, 6, hc); R(27, 13, 2, 6, hc); R(14, 8, 6, 1, hl); break;
    case 'bun': cap(12); ell(20, 5, 3.6, 3.2, hd); ell(20, 5, 2.8, 2.4, hc); R(11, 13, 1, 4, hc); R(28, 13, 1, 4, hc); R(15, 9, 8, 1, hl); break;
  }
  // facial hair: everything below the nose; the mouth is always drawn last so it stays readable
  const mid = hc === '#ececec' ? '#d8d8d8' : hc, md = shade(mid, -0.25);
  const lower = (s, y0, y1) => ell(20, 18.5, 7.8, 10.3, s, y0, y1);
  const burns = (s, y1) => { R(12, 15, 2, y1 - 15, s); R(26, 15, 2, y1 - 15, s); };
  const stache = () => { R(17, 23, 6, 1, mid); R(16, 24, 2, 1, mid); R(22, 24, 2, 1, mid); };
  let smile = true;
  switch (L.beard) {
    case 'stubble': { const s = x4Mix(skin, hc, 0.28); lower(s, 23, 29); burns(s, 22); R(16, 23, 8, 1, s); R(17, 22, 1, 1, skin); R(22, 22, 1, 1, skin); break; }
    case 'stache': stache(); smile = false; break;
    case 'goatee': stache(); R(18, 26, 4, 4, mid); R(19, 30, 2, 1, mid); R(19, 27, 2, 1, hl); smile = false; break;
    case 'strap': lower(mid, 22, 29); burns(mid, 22); ell(20, 17.5, 6.2, 10, skin, 22, 27); R(16, 23, 8, 2, skin); break;
    case 'full': lower(mid, 22, 29); burns(mid, 22); stache(); R(18, 22, 4, 1, sk2); R(16, 27, 1, 1, hl); R(23, 28, 1, 1, hl); R(20, 29, 1, 1, md); smile = false; break;
    case 'big': ell(20, 27, 9.2, 9.5, '#120e1e', 22, 38); ell(20, 27, 8.4, 8.8, mid, 22, 37); lower(mid, 22, 29); burns(mid, 22); stache(); R(18, 22, 4, 1, sk2);
      for (let y = 29; y <= 35; y += 2) { R(17, y, 1, 1, md); R(22, y + 1, 1, 1, md); R(19, y + 1, 1, 1, hl); } smile = false; break;
  }
  // mouth
  if (smile) { R(17, 25, 6, 1, MOUTH); R(16, 24, 1, 1, MOUTH); R(23, 24, 1, 1, MOUTH); R(18, 26, 4, 1, sk2); }
  else R(18, 25, 4, 1, MOUTH);
  // frame
  c.fillStyle = '#120e1e'; c.fillRect(0, 0, W, 1); c.fillRect(0, H - 1, W, 1); c.fillRect(0, 0, 1, H); c.fillRect(W - 1, 0, 1, H);
}
// the in-game sprite, scaled up, so you can see the look under the helmet
function x4SpritePreview(cv, p, col) {
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, cv.width, cv.height);
  try { _x3DrawPlayerRaw(c, 12, 27, { pose: 'stand', phase: 0, face: 1, col, skin: p.skin || '#b07a4a', stride: 0.6, pos: p.pos, p }, 0); } catch (e) { }
}
function x4ColFor(t) {
  if (t) return uniform(t, true);
  return { helmet: '#6a6a78', stripe: '#d0d0d0', jersey: '#4a4a58', trim: '#d0d0d0', pants: '#d0d0d0', sock: '#4a4a58', glove: '#ffffff' };
}

// ---------- face card inside the player popup ----------
function x4CardHtml(p, mine) {
  const L = x4Look(p);
  const hi = X4_HAIR.findIndex(h => h.k === L.hair), bi = X4_BEARD.findIndex(b => b.k === L.beard);
  const ci = X4_HC.findIndex(h => h.c === L.hc);
  const row = (lbl, field, txt, sw) => `<div class="x4row"><small>${lbl}</small>${mine ? `<button class="btn xs" data-act="x4Cyc" data-f="${field}" data-d="-1" data-id="${p.id}">◀</button>` : ''}<b>${sw ? `<i class="x4sw" style="background:${sw}"></i>` : ''}${txt}</b>${mine ? `<button class="btn xs" data-act="x4Cyc" data-f="${field}" data-d="1" data-id="${p.id}">▶</button>` : ''}</div>`;
  return `<div class="x4card panel" data-id="${p.id}">
    <div class="x4pics"><canvas class="x4face" width="40" height="44"></canvas><div class="x4spr"><canvas width="24" height="30"></canvas><small>IN GAME</small></div></div>
    <div class="x4ctl"><h3>${mine ? 'PLAYER LOOK' : 'FACE CARD'}</h3>
      ${row('HAIR', 'hair', X4_HAIR[hi < 0 ? 0 : hi].n)}
      ${row('FACIAL HAIR', 'beard', X4_BEARD[bi < 0 ? 0 : bi].n)}
      ${row('HAIR COLOR', 'hc', ci < 0 ? 'CUSTOM' : X4_HC[ci].n, L.hc)}
      ${mine ? `<div class="x4btns"><button class="btn xs" data-act="x4Rand" data-id="${p.id}">🎲 RANDOM</button>${p.look ? `<button class="btn xs" data-act="x4Reset" data-id="${p.id}">RESET</button>` : ''}</div>
      <p class="small muted">Long hair, dreads and braids hang out of the helmet, and beards show under the facemask in games.</p>` : ''}
    </div></div>`;
}
function x4PaintCard(root, p, t) {
  const col = x4ColFor(t);
  const f = root.querySelector('.x4face'), s = root.querySelector('.x4spr canvas');
  if (f) x4Portrait(f, p, col);
  if (s) x4SpritePreview(s, p, col);
}
function x4MountCard(p, t) {
  const m = $('#modal'); if (!m) return;
  const old = m.querySelector('.x4card'); const mine = !!(t && window.LEAGUE && t.id === LEAGUE.user);
  const html = x4CardHtml(p, mine);
  if (old) old.outerHTML = html;
  else { const top = m.querySelector('.pm-top'); if (!top) return; top.insertAdjacentHTML('afterend', html); }
  x4PaintCard(m.querySelector('.x4card'), p, t);
}
const _x4PlayerModal = playerModal;
playerModal = function (id) {
  _x4PlayerModal(id);
  try { const f = findPlayer(id); if (f) x4MountCard(f.p, f.t); } catch (e) { console.warn(e); }
};
function x4Set(id, fn) {
  const f = findPlayer(id); if (!f || !f.t || f.t.id !== LEAGUE.user) return;
  const cur = Object.assign({}, x4Look(f.p));
  fn(cur);
  f.p.look = cur;
  try { saveLeague(); } catch (e) { }
  x4MountCard(f.p, f.t);
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a !== 'x4Cyc' && a !== 'x4Rand' && a !== 'x4Reset') return;
  ev.stopPropagation(); ev.preventDefault();
  const id = isNaN(+b.dataset.id) ? b.dataset.id : +b.dataset.id;
  if (a === 'x4Cyc') {
    const d = +b.dataset.d, fld = b.dataset.f;
    x4Set(id, (L) => {
      const list = fld === 'hair' ? X4_HAIR.map(h => h.k) : fld === 'beard' ? X4_BEARD.map(h => h.k) : X4_HC.map(h => h.c);
      const i = list.indexOf(L[fld]);
      L[fld] = list[((i < 0 ? 0 : i) + d + list.length) % list.length];
    });
  } else if (a === 'x4Rand') {
    x4Set(id, (L) => {
      L.hair = X4_HAIR[Math.floor(Math.random() * X4_HAIR.length)].k;
      L.beard = X4_BEARD[Math.floor(Math.random() * X4_BEARD.length)].k;
      L.hc = X4_HC[Math.floor(Math.random() * 6)].c;
    });
  } else if (a === 'x4Reset') {
    const f = findPlayer(id); if (!f || !f.t || f.t.id !== LEAGUE.user) return;
    delete f.p.look; _x4Cache.delete(f.p);
    try { saveLeague(); } catch (e) { }
    x4MountCard(f.p, f.t);
  }
}, true);

(function x4Css() {
  const s = document.createElement('style');
  s.textContent = `
  .x4card{display:flex;gap:14px;align-items:center;margin:8px 0;padding:10px}
  .x4pics{display:flex;gap:10px;align-items:flex-end}
  .x4face{width:120px;height:132px;image-rendering:pixelated;border-radius:4px;box-shadow:0 3px 0 #0006}
  .x4spr{display:flex;flex-direction:column;align-items:center;gap:2px}
  .x4spr canvas{width:72px;height:90px;image-rendering:pixelated;background:linear-gradient(#2c7a3a,#256a32);border-radius:4px;box-shadow:0 3px 0 #0006}
  .x4spr small{font-size:9px;opacity:.7}
  .x4ctl{flex:1;min-width:180px}
  .x4ctl h3{margin:0 0 6px}
  .x4row{display:flex;align-items:center;gap:6px;margin:4px 0}
  .x4row small{width:92px;opacity:.75}
  .x4row b{flex:1;text-align:center;display:flex;align-items:center;justify-content:center;gap:5px;min-width:100px}
  .x4sw{display:inline-block;width:10px;height:10px;border:1px solid #000}
  .x4btns{display:flex;gap:6px;margin-top:6px}
  @media (max-width:560px){.x4card{flex-direction:column}}
  `;
  document.head.appendChild(s);
})();
