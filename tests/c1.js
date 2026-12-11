// Phase C1: fewer clicks
test('CONTINUE resumes the most recently played mode', async (t) => {
  hx.stubSaves();
  const calls = []; const keep = Object.assign({}, X72_OPEN);
  for (const k in X72_OPEN) X72_OPEN[k] = L => calls.push(k);
  try {
    x72SetLast('franchise', 2); x72SetLast('career');
    t.ok(x72LastSave().mode === 'career', 'last ' + JSON.stringify(x72LastSave()));
    t.ok(x72Continue() === true && calls.join() === 'career', 'opened ' + calls.join());
    const L = hx.newLeague(); L.slot = 3; _x72SaveL.call(window); x72SetLast(L.commish ? 'commish' : 'franchise', L.slot);
    calls.length = 0; x72Continue();
    t.ok(calls.join() === 'franchise' && x72LastSave().slot === 3, 'opened ' + calls.join());
  } finally { Object.assign(X72_OPEN, keep); }
});
test('ESC closes a window and Enter fires its main button', async (t) => {
  hx.close();
  modal('<h2>TEST</h2><div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  t.ok(!document.querySelector('#modal.on'), 'ESC did not close the window');
  let hit = 0; window._x72hit = () => hit++;
  modal('<h2>TEST</h2><div class="center"><button class="btn" onclick="_x72hit()">GO</button></div>');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  t.ok(hit === 1, 'Enter clicks ' + hit);
  hx.close();
});
async function x72Measure(wantCpu) {
  for (let k = 0; k < 40; k++) {
    await hx.toSnap(null, 15000);
    const cpu = M.poss !== userSide();
    if (cpu === wantCpu && M.phase === 'live' && M.play && !M.play.kick) {
      for (let i = 0; i < 3; i++) hx.tick(1);
      const t0 = M.play.t; window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
      for (let i = 0; i < 10; i++) { hx.tick(1); if (M.phase !== 'live') break; }
      window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Tab' }));
      if (M.phase === 'live' && M.play) return (M.play.t - t0) / 10 * 60;
    }
    for (let i = 0; i < 400 && M.phase === 'live'; i++) hx.tick(1);
    if (cpu !== wantCpu) { M.poss = wantCpu ? other(userSide()) : userSide(); }
  }
  return null;
}
test('holding TAB runs CPU drives at 3x, user drives at 1x', async (t) => {
  await hx.start('quick');
  const cpu = await x72Measure(true), user = await x72Measure(false);
  t.ok(cpu != null && cpu > 2.5 && cpu < 3.5, 'CPU drive speed ' + cpu);
  t.ok(user != null && user > 0.8 && user < 1.2, 'user drive speed ' + user);
});
test('G calls the last play again', async (t) => {
  await hx.start('quick');
  const t0 = performance.now();
  while (performance.now() - t0 < 20000) {
    hx.tick(1);
    if (M.phase === 'playcall' && M.poss === userSide() && document.querySelector('#pc.on') && !document.querySelector('#pc .fourth')) break;
    if (M.phase !== 'live' && !(M.phase === 'playcall' && M.poss === userSide())) hx.clickThrough();
    await new Promise(r => setTimeout(r, 1));
  }
  t.ok(M.phase === 'playcall' && M.poss === userSide(), 'never reached the user play call');
  const p = OFF_PLAYBOOKS[M.T[userSide()].offPB].plays[2]; M.lastOp = p;
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true }));
  t.ok(M.play && M.play.op === p, 'G did not call ' + p.n);
  t.ok(x72Recent()[0] === p.n, 'recent ' + x72Recent().join(','));
});
