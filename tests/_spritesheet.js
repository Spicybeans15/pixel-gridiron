// Visual check (not a test): draws player sprites in several poses, scaled up, over a turf backdrop.
// eval(await (await fetch('tests/_spritesheet.js')).text()); x81Sprites(8)
window.x81Sprites = function (scale) {
  document.getElementById('x81spr')?.remove();
  const sc = scale || 8, poses = ['stand', 'run', 'run', 'carry', 'throw', 'block', 'stance', 'run'];
  const pos = ['QB', 'OL', 'WR', 'RB', 'QB', 'DL', 'LB', 'CB'];
  const W = 34, H = 36, cv = document.createElement('canvas');
  cv.width = W * poses.length; cv.height = H * 2; cv.id = 'x81spr';
  cv.style.cssText = `position:fixed;left:4px;top:4px;z-index:99999;width:${cv.width * sc / 2}px;height:${cv.height * sc / 2}px;image-rendering:pixelated;background:#2f7a35`;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  g.fillStyle = '#2f7a35'; g.fillRect(0, 0, cv.width, cv.height);
  const cols = [{ helmet: '#c8102e', stripe: '#ffb81c', jersey: '#c8102e', trim: '#ffb81c', pants: '#ffffff', sock: '#c8102e', glove: '#ffffff', mask: '#e8e8e8' },
    { helmet: '#0b2265', stripe: '#ffffff', jersey: '#ffffff', trim: '#0b2265', pants: '#9aa5b1', sock: '#0b2265', glove: '#111111' }];
  for (let r = 0; r < 2; r++) for (let i = 0; i < poses.length; i++) {
    const p = { id: 'spr' + r + i, fn: 'A', ln: 'B' + i, skin: SKINS[(i + r * 3) % 6], pos: pos[i], num: 10 + i * 7, age: 26 };
    if (i === 2) p.look = { hair: 'dreads', beard: 'none', hc: '#17110d' };
    if (i === 5) p.look = { hair: 'long', beard: 'big', hc: '#6e4524' };
    try { _x3DrawPlayerRaw(g, i * W + 16, r * H + 30, { pose: poses[i], phase: 0.15 + i * 0.1, face: r ? -1 : 1, col: cols[r], skin: p.skin, stride: 0.8, pos: p.pos, p, hasBall: poses[i] === 'carry' }, 0.3); } catch (e) { console.error(e); }
  }
  document.body.appendChild(cv);
};
