// v1.30: in Career Mode only the coach makes substitutions
async function z6ToCall() {
  for (let k = 0; k < 30000; k++) {
    if (M.phase === 'playcall' && M.poss === userSide()) return true;
    if (M.phase === 'presnap' && offC().isUser && (M.presnapT || 0) > 0.6) { try { snapBall(); } catch (e) { } }
    hx.tick(1); if (k % 10 === 0) hx.clickThrough();
    if (M.phase === 'final') return false;
    if (k % 400 === 0) await new Promise(r => setTimeout(r, 30));
  }
  return false;
}
function z6Tired(u, n) { const out = []; for (const pos of ['OL', 'WR']) for (const p of u.Lfull[pos].slice(0, STARTERS[pos] || 1)) if (out.length < n && !p.x31me) { M.energy[p.id] = 40; out.push(p); } return out; }
test('career: no sub buttons, the coach rests tired players', async (t) => {
  hx.stubSaves();
  const C = await hx.mkCareer('QB'); x30Kickoff(C.W, x30UserGame(C.W), 'full', () => { });
  t.ok(await z6ToCall(), 'never reached a play call');
  const u = M.T[userSide()], tired = z6Tired(u, 2), me = u.Lfull.QB.find(p => p.x31me);
  M.energy[me.id] = 40;
  GameUI.showPlaycall();
  t.ok(!document.querySelector('#pc [data-act="subOut"], #pc [data-act="subIn"]'), 'career play call still has sub buttons');
  x78CoachSubs();
  t.ok(tired.every(p => u.sub[p.id] > 0), 'the coach did not rest the tired starters');
  t.ok(!u.sub[me.id], 'the coach benched your own athlete');
  hx.close();
});
test('quick play: you still make your own subs', async (t) => {
  await hx.start('quick');
  t.ok(await z6ToCall(), 'never reached a play call');
  const u = M.T[userSide()], tired = z6Tired(u, 2);
  GameUI.showPlaycall();
  t.ok(document.querySelector('#pc [data-act="subOut"]'), 'quick play lost its sub buttons');
  x78CoachSubs();
  t.ok(!tired.some(p => u.sub[p.id]), 'the coach subbed in quick play');
  hx.close();
});
