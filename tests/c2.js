// Phase C2: clarity and accessibility
test('every abbreviation in the roster headers has a glossary entry', async (t) => {
  hx.stubSaves(); hx.newLeague();
  Hub.tab = 'roster'; screen('hub'); Hub.render();
  const ths = Array.from(document.querySelectorAll('#hub table.tbl th')).map(th => th.textContent.trim()).filter(Boolean);
  t.ok(ths.length > 5, 'no roster headers ' + ths.length);
  const words = ['NAME', 'AGE', 'KEY', 'RATINGS', 'CONTRACT', 'SEASON', 'STATUS', 'ASKING', 'OFFERS', '#'];
  const missing = [];
  for (const h of ths) { if (x73Gloss(h)) continue; for (const w of h.split(/\s+/)) if (!words.includes(w) && !x73Gloss(w)) missing.push(w); }
  for (const a of ATTRS) if (!x73Gloss(a)) missing.push(a);
  t.ok(!missing.length, 'missing ' + missing.join(','));
  showTitle();
});
async function x73Live() {
  await hx.start('quick'); await hx.toSnap(null, 15000);
  for (let i = 0; i < 600 && !(M.phase === 'live' && M.play && !M.play.kick && M.ents.length > 4); i++) hx.tick(1);
  return M.phase === 'live';
}
test('REDUCE MOTION stops big-hit shake', async (t) => {
  const keep = GSET.x73motion;
  try {
    t.ok(await x73Live(), 'no live play');
    const off = M.ents.filter(e => e.side === 'off'), def = M.ents.filter(e => e.side === 'def');
    GSET.x73motion = false; M.shake = 0;
    const c = off[0], d = def[0]; c.vx = 8; d.vx = -8;
    tackle(d, c, true, false);
    t.ok(M.shake > 0, 'big hit without the switch did not shake ' + M.shake);
    await x73Live();
    const c2 = M.ents.filter(e => e.side === 'off')[0], d2 = M.ents.filter(e => e.side === 'def')[0]; c2.vx = 8; d2.vx = -8;
    GSET.x73motion = true; M.shake = 0;
    tackle(d2, c2, true, false);
    t.ok(M.shake === 0, 'shake with REDUCE MOTION ' + M.shake);
  } finally { GSET.x73motion = keep; hx.close(); }
});
test('deutan meters are not green and the zone has brackets', async (t) => {
  const keep = GSET.x73cb;
  try {
    await hx.start('quick');
    M.km = { kind: 'fg', kp: filler('K'), ctx: offC(), stage: 0, t: 0, aim: 0, pow: 0, aimL: 0, powL: 0 }; M.los = 70; M.ballY = MID_Y; M.ball = M.ball || { x: 70, y: MID_Y, z: 0 };
    GSET.x73cb = 'deutan'; M.x73zone = null;
    drawKickMeter(sceneCtx());
    const z = M.x73zone || {};
    const hex = String(z.col || '#00ff00').replace('#', ''), r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    t.ok(!(g > r + 30 && g > b + 30), 'zone still green ' + z.col);
    t.ok(z.br === true, 'no brackets');
    GSET.x73cb = 'off'; drawKickMeter(sceneCtx());
    t.ok(M.x73zone.br === true, 'no brackets with colorblind off');
  } finally { GSET.x73cb = keep; M.km = null; hx.close(); }
});
test('a rebound jump key jumps and the old key does not', async (t) => {
  const keep = JSON.stringify(GSET.x73keys || {});
  try {
    await hx.start('quick');
    x73Bind('jump', 'h');
    KEYS.j = KEYS.J = false;
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true }));
    t.ok(x9K('j') === true, 'H did not press jump');
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
    t.ok(x9K('j') === false, 'J still jumps');
    x73Bind('jump', 'j');
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
    t.ok(x9K('j') === true, 'reset did not bring J back');
  } finally { GSET.x73keys = JSON.parse(keep); hx.close(); }
});
