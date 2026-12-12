// v1.40 FRANCHISE LOOK: a broadcast-style franchise hub. css/franchise.css carries the styling; this file
// switches it on while the hub is on screen, paints a stadium backdrop in your team's colors, and adds
// helmets in team colors (plain shells with stripes, no logos) to the header, the next-opponent banner
// and the game card, plus a play-sheet clipboard on the TO DO card.
'use strict';

function x83On() { try { return localStorage.getItem('pg_flook') !== 'off'; } catch (e) { return true; } }

// a helmet seen from the side, facing right (f = -1 faces left): shell in c1, stripe in c2, gray mask
function x83Helmet(c1, c2, f, cls) {
  const id = 'h' + Math.random().toString(36).slice(2, 8), sh = shade(c1, -0.45), hi = shade(c1, 0.45);
  return `<svg class="${cls || ''}" viewBox="0 0 140 112" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><radialGradient id="${id}g" cx="38%" cy="28%" r="75%"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${c1}"/><stop offset="1" stop-color="${sh}"/></radialGradient>
  <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9edf2"/><stop offset="1" stop-color="#8d96a3"/></linearGradient></defs>
  <g transform="${f < 0 ? 'translate(140 0) scale(-1 1)' : ''}">
    <ellipse cx="66" cy="104" rx="50" ry="6" fill="rgba(0,0,0,.35)"/>
    <path d="M14 70 C8 34 38 8 74 8 C106 8 126 30 124 60 L122 70 L100 72 L96 84 L74 92 L48 94 C30 92 18 84 14 70 Z" fill="url(#${id}g)" stroke="${sh}" stroke-width="2.5"/>
    <path d="M24 30 C40 14 64 9 86 11 L84 18 C62 17 42 22 28 36 Z" fill="${c2}" opacity=".95"/>
    <path d="M30 22 C46 12 64 10 80 12" stroke="rgba(255,255,255,.55)" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="56" cy="62" r="7.5" fill="${sh}" stroke="rgba(0,0,0,.45)" stroke-width="1.5"/><circle cx="56" cy="62" r="3.2" fill="#111"/>
    <path d="M96 84 L118 86 C124 86 128 82 128 76 L128 58" fill="none" stroke="#1d2129" stroke-width="5" stroke-linecap="round"/>
    <g fill="none" stroke="url(#${id}m)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M100 52 L134 54 L134 86 L104 90"/><path d="M102 66 L134 68"/><path d="M104 78 L134 79"/><path d="M118 53 L118 88"/>
    </g>
    <path d="M18 74 C26 86 40 92 58 92" stroke="rgba(0,0,0,.35)" stroke-width="3" fill="none"/>
  </g></svg>`;
}

// the clipboard on the TO DO card: a play drawn in X's and O's
function x83Clip() {
  return `<svg class="fl-clip" viewBox="0 0 200 250" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect x="8" y="14" width="184" height="230" rx="10" fill="#6b4a2b" stroke="#3b2814" stroke-width="3"/>
  <rect x="20" y="30" width="160" height="204" rx="3" fill="#f4f1e8"/>
  <g stroke="#c9c2b0" stroke-width="1">${[60, 84, 108, 132, 156, 180, 204].map(y => `<line x1="28" y1="${y}" x2="172" y2="${y}"/>`).join('')}</g>
  <rect x="70" y="4" width="60" height="22" rx="5" fill="#b8bec7" stroke="#59606b" stroke-width="2.5"/>
  <g fill="none" stroke="#1f3f8f" stroke-width="3" stroke-linecap="round">
    ${[50, 72, 94, 116, 138].map(x => `<circle cx="${x + 6}" cy="170" r="7"/>`).join('')}<circle cx="100" cy="196" r="7"/><circle cx="36" cy="160" r="7"/><circle cx="166" cy="160" r="7"/>
    <path d="M36 152 L36 92 L70 78"/><path d="M166 152 L166 104 L132 72"/><path d="M100 188 C120 176 136 150 150 128"/>
  </g>
  <g stroke="#b3261e" stroke-width="3.5" stroke-linecap="round">
    ${[[60, 130], [100, 120], [140, 130], [50, 76], [150, 88]].map(([x, y]) => `<path d="M${x - 6} ${y - 6} L${x + 6} ${y + 6} M${x + 6} ${y - 6} L${x - 6} ${y + 6}"/>`).join('')}
  </g>
  <path d="M152 36 L178 12" stroke="#222" stroke-width="5" stroke-linecap="round"/><path d="M150 38 L156 33" stroke="#d9c06a" stroke-width="5" stroke-linecap="round"/>
</svg>`;
}

// a stadium at night in your team's colors: light banks, a three-deck crowd, ribbon boards and the field
const _x83Bg = { key: '', url: '' };
function x83Stadium(t) {
  const key = t.abbr + t.c1 + t.c2;
  if (_x83Bg.key === key) return _x83Bg.url;
  const W = 1600, H = 900, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  let s = 0; for (const ch of key) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const sky = g.createLinearGradient(0, 0, 0, 420); sky.addColorStop(0, '#03060c'); sky.addColorStop(1, '#0d1626');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const bowl = (x) => ((x - W / 2) / (W / 2)) ** 2 * 60; // the stands curve up toward the corners
  const crowdCols = [t.c1, t.c1, t.c2, '#f2f2f2', '#1a1a1a', '#2b2b2b', shade(t.c1, -0.4), '#c9a27e', '#7a5236', '#e0c0a0'];
  const deck = (y0, y1, dim) => {
    for (let y = y0; y < y1; y += 6) for (let x = 0; x < W; x += 5) {
      const yy = y - bowl(x);
      g.globalAlpha = dim * (0.55 + rnd() * 0.45);
      g.fillStyle = crowdCols[Math.floor(rnd() * crowdCols.length)];
      g.fillRect(x, yy, 4, 4);
      if (rnd() < 0.5) { g.fillStyle = '#d8b48f'; g.fillRect(x + 1, yy - 2, 2, 2); }
    }
    g.globalAlpha = 1;
  };
  const band = (y, h, col) => { g.fillStyle = col; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, y - bowl(x)); for (let x = W; x >= 0; x -= 20) g.lineTo(x, y + h - bowl(x)); g.fill(); };
  deck(150, 270, 0.45); band(270, 14, '#0a0f18');
  band(284, 12, t.c1); // ribbon board
  g.fillStyle = 'rgba(255,255,255,.85)'; g.font = 'bold 10px Arial'; for (let x = 60; x < W; x += 340) g.fillText((t.city + ' ' + t.name).toUpperCase(), x, 294 - bowl(x));
  deck(300, 400, 0.65); band(400, 10, '#0a0f18'); band(410, 10, t.c2);
  deck(420, 505, 0.85); band(505, 22, '#141c28');
  // light banks with glow
  const bank = (cx, cy, w, h) => {
    const gl = g.createRadialGradient(cx, cy, 10, cx, cy, w * 1.6); gl.addColorStop(0, 'rgba(255,250,230,.5)'); gl.addColorStop(1, 'rgba(255,250,230,0)');
    g.fillStyle = gl; g.fillRect(cx - w * 2, cy - w * 2, w * 4, w * 4);
    g.fillStyle = '#20262f'; g.fillRect(cx - w / 2 - 4, cy - h / 2 - 4, w + 8, h + 8);
    for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 8; xx++) { g.fillStyle = '#fffdf2'; g.shadowColor = '#fff6d0'; g.shadowBlur = 14; g.fillRect(cx - w / 2 + xx * (w / 8) + 2, cy - h / 2 + yy * (h / 3) + 2, w / 8 - 4, h / 3 - 4); }
    g.shadowBlur = 0;
  };
  bank(150, 70, 150, 34); bank(W - 150, 70, 150, 34); bank(560, 40, 110, 24); bank(W - 560, 40, 110, 24);
  // field: mowed stripes and yard lines running away to the far sideline
  const fy = 527, vx = W / 2, vy = 200;
  const turf = g.createLinearGradient(0, fy, 0, H); turf.addColorStop(0, '#2d6a35'); turf.addColorStop(1, '#1d4d25');
  g.fillStyle = turf; g.fillRect(0, fy, W, H - fy);
  for (let i = 0; i < 14; i++) { const y = fy + (H - fy) * ((i / 14) ** 1.6), y2 = fy + (H - fy) * (((i + 1) / 14) ** 1.6); if (i % 2) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, y, W, y2 - y); } }
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, fy + 18); g.lineTo(W, fy + 18); g.stroke();
  g.lineWidth = 2.5;
  for (let k = -10; k <= 10; k++) { const bx = vx + k * 260; const tx = vx + (bx - vx) * ((fy + 18 - vy) / (H - vy)); g.beginPath(); g.moveTo(tx, fy + 18); g.lineTo(bx, H); g.stroke(); }
  // soften like a camera, then darken for reading
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const o = out.getContext('2d'); o.filter = 'blur(2px)'; o.drawImage(cv, 0, 0); o.filter = 'none';
  const vg = o.createRadialGradient(W / 2, H * 0.45, 200, W / 2, H * 0.5, W * 0.75); vg.addColorStop(0, 'rgba(4,8,16,.25)'); vg.addColorStop(1, 'rgba(4,8,16,.75)');
  o.fillStyle = vg; o.fillRect(0, 0, W, H);
  let url = '';
  try { url = out.toDataURL('image/jpeg', 0.82); } catch (e) { }
  _x83Bg.key = key; _x83Bg.url = url;
  return url;
}

function x83Teams(abbrs) {
  const L = window.LEAGUE; if (!L) return [];
  return abbrs.map(a => L.teams.find(t => t.abbr === a)).filter(Boolean);
}

function x83Decorate() {
  const on = x83On() && document.getElementById('hub')?.classList.contains('on') && window.LEAGUE;
  document.body.classList.toggle('flook', !!on);
  if (!on) return;
  const L = LEAGUE, t = userTeam();
  const url = x83Stadium(t);
  if (url) document.body.style.setProperty('--fl-bg', `url(${url})`);
  // header helmet
  const ht = document.querySelector('#hubTop .ht-team');
  if (ht && !ht.querySelector('.fl-hhelm')) ht.insertAdjacentHTML('afterbegin', x83Helmet(t.c1, t.c2, 1, 'fl-hhelm'));
  if (Hub.tab !== 'home') return;
  const body = document.getElementById('hubBody'); if (!body) return;
  // TO DO clipboard
  const todo = body.querySelector('.x6todo');
  if (todo && !todo.querySelector('.fl-clip')) todo.insertAdjacentHTML('beforeend', x83Clip());
  // next opponent banner
  const opp = [...body.querySelectorAll('.panel')].find(p => /^NEXT OPPONENT/.test((p.querySelector('h3') || {}).textContent || ''));
  if (opp && !opp.querySelector('.fl-oppban')) {
    const chip = opp.querySelector('.chip'), o = chip && x83Teams([chip.textContent.trim()])[0];
    if (o) {
      opp.classList.add('fl-opp');
      opp.insertAdjacentHTML('beforeend', `<div class="fl-oppban" style="--o1:${shade(o.c1, -0.15)};--u1:${shade(t.c1, -0.15)}">${x83Helmet(o.c1, o.c2, 1)}<em>VS</em>${x83Helmet(t.c1, t.c2, -1)}</div>`);
    }
  }
  // game card helmets, facing each other
  const ng = body.querySelector('.nextgame');
  if (ng && !ng.querySelector('.fl-ghelm')) {
    const ts = x83Teams([...ng.querySelectorAll('.ng-teams .chip')].map(c => c.textContent.trim()));
    if (ts.length === 2) ng.insertAdjacentHTML('afterbegin', x83Helmet(ts[0].c1, ts[0].c2, 1, 'fl-ghelm l') + x83Helmet(ts[1].c1, ts[1].c2, -1, 'fl-ghelm r'));
  }
}

const _x83Render = Hub.render;
Hub.render = function () {
  const r = _x83Render.apply(this, arguments);
  try { x83Decorate(); } catch (e) { console.warn('franchise look', e); }
  return r;
};
const _x83Screen = screen;
screen = function (id) {
  const r = _x83Screen.apply(this, arguments);
  try { if (id !== 'hub') document.body.classList.remove('flook'); else x83Decorate(); } catch (e) { }
  return r;
};
