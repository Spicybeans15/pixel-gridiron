// v1.31: lob and bullet passes travel faster
test('lob and bullet passes are faster', async (t) => {
  const v = 22, n = throwSpec(null, v, 40), lob = throwSpec('lob', v, 40), bul = throwSpec('bullet', v, 20);
  t.ok(40 / lob.v <= 2.0, `a 40-yard lob hangs ${(40 / lob.v).toFixed(2)}s`);
  t.ok(20 / bul.v <= 0.66, `a 20-yard bullet takes ${(20 / bul.v).toFixed(2)}s`);
  t.ok(lob.v < n.v && bul.v > n.v, 'lob should still be the slowest and bullet the fastest');
  t.ok(lob.peak > n.peak && bul.peak < n.peak, 'lob should still float highest and bullet stay lowest');
});
test('a real lob lands sooner', async (t) => {
  await hx.start('quick');
  const ok = await hx.toSnap(null, 20000); t.ok(ok, 'no snap'); if (!ok) return;
  for (let k = 0; k < 120 && M.play && M.play.qb && !M.play.qb.hasBall; k++) hx.step(1);
  const P = M.play; if (!P || P.kick || !P.qb || !P.qb.hasBall) { hx.close(); return; }
  const qb = P.qb, r = M.ents.find(e => e.side === 'off' && e !== qb && (e.pos === 'WR' || e.pos === 'TE'));
  r.x = qb.x + 38; r.vx = r.vy = 0;
  releaseTo(qb, r, 'lob');
  t.ok(M.ball && M.ball.T <= 2.1, 'lob flight ' + (M.ball && M.ball.T));
  hx.close();
});
