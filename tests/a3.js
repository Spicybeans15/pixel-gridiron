// Phase A3: the broadcast package
const x62Run = async (maxF, until) => { for (let f = 0; f < maxF; f += 10) { hx.tick(10); if (until()) return true; if (M.phase === 'final') return false; if (f % 60 === 0) { hx.clickThrough(); await new Promise(r => setTimeout(r, 1)); } } return false; };

test('drive card after a scoring drive', async (t) => {
  GSET.x62skip = 'full';
  await hx.start('quick'); await hx.toSnap(null, 20000);
  // drop the offense at the 3 and let plays run until someone scores
  M.x62log = [];
  const ok = await x62Run(40000, () => (M.x62log || []).some(c => c.kind === 'drive' && /TOUCHDOWN|FIELD GOAL/.test(c.text)) || ((M.phase === 'playcall' || M.phase === 'presnap') && M.los < 95 && !M.twoPt && (M.los = 97) && false));
  const c = (M.x62log || []).find(c => c.kind === 'drive');
  t.ok(ok && c, 'no drive card after a score');
  t.ok(c && /DRIVE: \d+ PLAYS · -?\d+ YDS · \d+:\d\d/.test(c.text), 'drive text: ' + (c && c.text));
});

test('skip OFF: no cold open, toss or preview', async (t) => {
  GSET.x62skip = 'off'; await hx.start('quick');
  const q = [M.banner].concat(M.bannerQ).filter(Boolean);
  t.ok(!q.some(b => b.x62co || b.x62coin || b.x62pick), 'toss or cold open queued with skip off');
  t.ok(!M.x62toss, 'toss state exists with skip off');
  GSET.x62skip = 'full'; await hx.start('quick');
  const q2 = [M.banner].concat(M.bannerQ).filter(Boolean);
  t.ok(q2.some(b => b.x62coin) && q2.some(b => b.x62co), 'full should show the cold open and toss');
  let f = 0; while (f < 1200 && !(M.phase === 'live' || M.phase === 'kick' || (M.play && M.play.kick))) { hx.tick(5); f += 5; }
  t.ok(M.x62toss && M.x62toss.done && M.recvFirst, 'toss never resolved');
});

test('one storyline banner per quarter', async (t) => {
  await hx.start('quick'); M.x62bq = {};
  t.ok(x62Banner('RECORD WATCH', 'NEEDS 42 YDS') === true, 'first banner refused');
  t.ok(x62Banner('REVENGE GAME') === false, 'second banner in the same quarter allowed');
  M.qtr = 2; t.ok(x62Banner('REVENGE GAME') === true, 'new quarter should allow one');
});

test('down tags', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 20000); M.play = null; M.twoPt = null;
  M.down = 3; M.togo = 12; M.los = 40; t.ok(x62DownTag() === '3RD & LONG', '3rd & 12: ' + x62DownTag());
  M.down = 4; M.los = 94; M.togo = 6; t.ok(x62DownTag() === '4TH & GOAL', '4th & goal: ' + x62DownTag());
  M.down = 2; M.los = 50; M.togo = 0.5; t.ok(x62DownTag() === '& INCHES', 'inches: ' + x62DownTag());
  M.down = 2; M.los = 50; M.togo = 6; t.ok(x62DownTag() === null, '2nd & 6 should have no tag');
});

test('flag slab is yellow, down text is not', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 20000);
  hx.step(400);
  M.phase = 'presnap'; M.play = null; M.x62flag = { t: 0.5 };
  const cv = document.createElement('canvas'); cv.width = VIEW_W; cv.height = VIEW_H; const ctx = cv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawScoreBug(ctx);
  const px = (x0, y0, w, h, rgb) => { const d = ctx.getImageData(x0, y0, w, h).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - rgb[0]) < 8 && Math.abs(d[i + 1] - rgb[1]) < 8 && Math.abs(d[i + 2] - rgb[2]) < 8) n++; return n; };
  const by = VIEW_H - 21;
  t.ok(px(4, by - 11, 220, 10, [255, 224, 0]) > 20, 'no yellow FLAG slab drawn');
  t.ok(px(4 + 120, by + 3, 54, 7, [255, 208, 0]) === 0, 'down-and-distance text is still yellow');
  t.ok(px(4 + 120, by + 3, 54, 7, [255, 255, 255]) > 5, 'down-and-distance text missing');
});

test('two-minute warning once per half', async (t) => {
  await hx.start('quick'); await hx.toSnap(null, 20000);
  M.x62log = []; M.x62tmw = {}; M.qtr = 2; M.clock = 115;
  t.ok(x62TwoMin() === true, 'warning did not fire');
  t.ok(x62TwoMin() === false, 'warning fired twice in a half');
  M.qtr = 4; M.clock = 100; t.ok(x62TwoMin() === true, 'second-half warning did not fire');
  t.ok(M.x62log.filter(c => c.kind === 'tmw').length === 2, 'expected 2 warning cards');
  t.ok(/TWO-MINUTE WARNING/.test(M.x62log[0].text), 'card text ' + M.x62log[0].text);
});
