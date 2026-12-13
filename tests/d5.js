// Phase D5: the field-wear/weather strip is baked once per state, not re-hashed every frame
test('field wear caches its strip and covers the whole camera range', async (t) => {
  await hx.start('quick');
  const cv = document.createElement('canvas'); cv.width = VIEW_W; cv.height = VIEW_H;
  const g = cv.getContext('2d');
  const keep = { wx: M.wx, qtr: M.qtr, clock: M.clock, divots: M.divots, camX: M.camX, camY: CAMY };
  const grab = () => g.getImageData(0, 0, VIEW_W, VIEW_H).data;
  const tally = px => { let lit = 0, bright = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3]) { lit++; if (px[i] > 200 && px[i + 2] > 220) bright++; } return { lit, bright }; };
  const same = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
  try {
    M.wx = { k: 'snow' }; M.qtr = 3; M.clock = M.qlen * 0.6; M.divots = []; M.camX = 20; CAMY = 0;
    _wearCache = null;
    drawFieldWear(g);
    const first = grab(), cache = _wearCache, wear = cache.wear, snow = cache.snow;
    const n = tally(first);
    t.ok(n.lit > 2000, 'snowed field drew only ' + n.lit + ' px');
    t.ok(n.bright > 400, 'snow is too faint: ' + n.bright + ' bright px');
    g.clearRect(0, 0, VIEW_W, VIEW_H);
    drawFieldWear(g);
    t.ok(_wearCache === cache && cache.wear === wear && cache.snow === snow, 'rebuilt the strip for the same weather and progress');
    t.ok(same(first, grab()), 'the cached strip does not match the first frame');
    M.camX = 54;
    g.clearRect(0, 0, VIEW_W, VIEW_H);
    drawFieldWear(g);
    const edge = grab();
    t.ok(tally(edge).lit > 2000, 'nothing drawn at the right edge of the camera range');
    t.ok(tally(edge).bright > 400, 'no snow at the right edge');
    t.ok(!same(first, edge), 'the strip did not follow the camera');
    M.wx = { k: 'clear' }; M.qtr = 1; M.clock = 0;
    g.clearRect(0, 0, VIEW_W, VIEW_H);
    drawFieldWear(g);
    t.ok(_wearCache !== cache && _wearCache.snow === null, 'weather change did not rebuild the strip');
    t.ok(tally(grab()).lit === 0, 'fresh turf should be clean');
  } finally {
    M.wx = keep.wx; M.qtr = keep.qtr; M.clock = keep.clock; M.divots = keep.divots; M.camX = keep.camX; CAMY = keep.camY;
    _wearCache = null; _rainList = null;
  }
});
