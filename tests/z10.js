// v1.34: a great game wins the head coach over
function z10Week(C, grade, line) {
  C.lastRecap = { won: true, sc: '35-14', opp: 'TEST U', line: 'x', grade, sp: 4, notes: [], starter: true };
  C._line = line;
  x31AfterWeek(); closeModal();
}
test('career: a great game raises the head coach relationship a lot', async (t) => {
  hx.stubSaves();
  const C = await hx.mkCareer('QB'), R = x39Rel(C);
  R.hc = 50; const t0 = C.trust;
  z10Week(C, 'A', { pyds: 420, ptd: 4 });
  t.ok(R.hc >= 65, 'a 420-yard, 4-TD game only moved the head coach to ' + R.hc);
  t.ok(C.trust >= t0 + 5, `trust ${t0} to ${C.trust}`);
  R.hc = 50; z10Week(C, 'A', { pyds: 260, ptd: 2 });
  t.ok(R.hc >= 57 && R.hc < 65, 'a solid A game moved the head coach to ' + R.hc);
  R.hc = 50; z10Week(C, 'B', { pyds: 200, ptd: 1 });
  t.ok(R.hc <= 52, 'a B game moved the head coach to ' + R.hc);
  hx.close();
});
