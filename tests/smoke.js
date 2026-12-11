// Every mode plays a few seconds with random input and no errors; Quick Play reaches a live snap with no keys.
for (const mode of ['quick', 'exhibition', 'two', 'daily', 'arcade', 'franchise', 'career', 'college']) {
  test('smoke ' + mode, async (t) => {
    const r = await hx.playFull(mode, 2500);
    t.ok(!r.errs.length, mode + ' errors: ' + r.errs.join(' | '));
    t.ok(r.snaps > 0 || r.phase === 'final', mode + ' never reached a live snap (phase ' + r.phase + ')');
  });
}
test('quick play reaches a snap without keys (skip setting off)', async (t) => {
  if (typeof SET !== 'undefined' && 'x62skip' in SET) SET.x62skip = 'off';
  await hx.start('quick');
  let f = 0, live = false;
  while (f < 1800 && !live) { for (let i = 0; i < 30; i++, f++) { hx.tick(1); if (M.phase === 'live') { live = true; break; } } if (!live) { const pc = document.getElementById('pc'); if (M.phase === 'playcall' && pc && pc.classList.contains('on')) { const c = [...document.querySelectorAll('#pc .pcard:not(.static)')].find(b => b.offsetParent); if (c) c.click(); } } await new Promise(r => setTimeout(r, 2)); }
  t.ok(live, 'no live snap within 1800 frames');
});
