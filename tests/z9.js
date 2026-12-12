// v1.33: CPU quarterbacks stop forcing deep balls into coverage, and coach mode throws its screens
test('a covered deep receiver is not "open"', async (t) => {
  M = M || {}; const los = 30, save = M.los; M.los = los;
  try {
    const short = cpuReadOpen({ x: los + 5 }, 1.3), deep = cpuReadOpen({ x: los + 30 }, 1.3), deepOpen = cpuReadOpen({ x: los + 30 }, 4);
    t.ok(deep < short, `deep ${deep} vs short ${short}`);
    t.ok(deep < 1.0, 'a deep man with a defender 1.3 yards away still rates as open: ' + deep);
    t.ok(deepOpen > 2.5, 'a wide-open deep man should still look open: ' + deepOpen);
  } finally { M.los = save; }
});
async function z9UserCall() {
  for (let k = 0; k < 30000; k++) {
    if (M.phase === 'playcall' && M.poss === userSide()) return true;
    hx.tick(1); if (k % 10 === 0) hx.clickThrough();
    if (M.phase === 'final') return false;
    if (k % 400 === 0) await new Promise(r => setTimeout(r, 20));
  }
  return false;
}
test('coach mode: the HB screen goes to the back, never deep', async (t) => {
  const was = GSET.x22coach; GSET.x22coach = 1;
  try {
    await hx.start('quick');
    let tries = 0, screens = 0;
    for (let n = 0; n < 4; n++) {
      if (!(await z9UserCall())) break;
      const op = Object.values(OFF_PLAYBOOKS)[0].plays.find(p => p.n === 'HB Slip Screen');
      callPlay(op);
      let tgt = null, P = null, live = false;
      for (let k = 0; k < 1500; k++) {
        if (M.phase === 'presnap') { try { snapBall(); } catch (e) { } }
        hx.tick(1); P = M.play;
        if (P && P.passer) { tgt = P.target || 'away'; break; }
        if (M.phase === 'live') live = true; else if (live) break;
      }
      if (!P || !P.passer) continue;
      tries++;
      if (tgt === P.skills[op.screen]) screens++;
      else t.ok(tgt === 'away' || !tgt || tgt.x - M.los < 12, `screen thrown ${tgt && tgt.pos} ${Math.round(tgt.x - M.los)} yards downfield`);
    }
    t.ok(tries >= 2 && screens >= tries - 1, `screens ${screens} of ${tries}`);
  } finally { GSET.x22coach = was; hx.close(); }
});
