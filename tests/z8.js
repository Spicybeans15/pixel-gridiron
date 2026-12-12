// v1.32: your career quarterback isn't a pick machine
async function z8Live() {
  for (let k = 0; k < 40000; k++) {
    if (M.phase === 'presnap' && offC().isUser && (M.presnapT || 0) > 0.6) { try { snapBall(); } catch (e) { } }
    hx.tick(1);
    if (M.phase === 'live' && M.play && !M.play.kick && M.play.qb && M.play.qb.hasBall) return true;
    if (k % 10 === 0) hx.clickThrough();
    if (M.phase === 'final') return false;
    if (k % 400 === 0) await new Promise(r => setTimeout(r, 30));
  }
  return false;
}
async function z8Pick(roll) {
  const P = M.play, qb = P.qb, d = M.ents.find(e => e.side === 'def' && e.pos === 'CB');
  P.passer = qb; qb.hasBall = false; M.ball.state = 'air';
  const r0 = x79Roll; x79Roll = () => roll;
  try { interception(d); } finally { x79Roll = r0; }
  return P.turnover === 'int';
}
test('career QB: most would-be picks fall incomplete', async (t) => {
  hx.stubSaves();
  const C = await hx.mkCareer('QB'); x30Kickoff(C.W, x30UserGame(C.W), 'full', () => { });
  t.ok(await z8Live(), 'no live snap'); if (M.phase !== 'live') return hx.close();
  t.ok(M.play.qb.p.id === M.opts.lockPid, 'not your QB');
  const before = (M.stats[M.opts.lockPid] || {}).int || 0;
  t.ok(!(await z8Pick(0.9)), 'a pick still counted on a high roll');
  t.ok(((M.stats[M.opts.lockPid] || {}).int || 0) === before, 'the dropped pick went on his line');
  hx.close();
  x30Kickoff(C.W, x30UserGame(C.W), 'full', () => { });
  t.ok(await z8Live(), 'no live snap'); if (M.phase !== 'live') return hx.close();
  t.ok(await z8Pick(0.05), 'no picks can happen at all');
  hx.close();
});
test('quick play: picks are unchanged', async (t) => {
  await hx.start('quick');
  t.ok(await z8Live(), 'no live snap'); if (M.phase !== 'live') return hx.close();
  t.ok(await z8Pick(0.9), 'quick play pick was taken away');
  hx.close();
});
