// Phase C3: juice and flavor
test('hit-stop pauses the play for 4-6 frames, none with REDUCE MOTION', async (t) => {
  const keep = GSET.x73motion;
  try {
    await hx.start('quick'); await hx.toSnap(null, 15000);
    for (let i = 0; i < 600 && !(M.phase === 'live' && M.play && !M.play.kick); i++) hx.tick(1);
    t.ok(M.phase === 'live', 'no live play');
    GSET.x73motion = false;
    let rendered = 0; const r0 = renderMatch; renderMatch = function () { rendered++; return r0.apply(this, arguments); };
    try {
      x74HitStop(80);
      let still = 0;
      for (let i = 0; i < 10 && M.phase === 'live'; i++) { const t0 = M.play.t; hx.tick(1); renderMatch(document.getElementById('cv').getContext('2d')); if (M.play && M.play.t === t0) still++; }
      t.ok(still >= 4 && still <= 6, 'paused frames ' + still);
      t.ok(rendered >= 10, 'render stopped ' + rendered);
      if (M.phase === 'live') {
        GSET.x73motion = true; x74HitStop(80);
        const t1 = M.play.t; hx.tick(1);
        t.ok(M.play.t !== t1, 'hit-stop ran with REDUCE MOTION');
      }
    } finally { renderMatch = r0; }
  } finally { GSET.x73motion = keep; hx.close(); }
});
test('nicknames are stable and use the canvas charset', async (t) => {
  const L = hx.newLeague();
  const all = L.teams.flatMap(tm => tm.roster);
  const ok = /^[A-Z0-9 \-.!:'\/?+#&%<>(),]*$/;
  let named = 0;
  for (const p of all) {
    const a = x74Nick(p), b = x74Nick(p);
    t.ok(a === b, 'unstable for ' + p.id);
    if (a) { named++; t.ok(ok.test(a), 'bad chars ' + a); }
  }
  t.ok(named > 0, 'nobody has a nickname');
  const p = all[0]; p.x74nick = 'Rocket $$ man';
  t.ok(x74Nick(p) === 'ROCKET MAN', 'edited ' + x74Nick(p));
  p.x74nick = ''; t.ok(x74Nick(p) === null, 'cleared nickname');
  delete p.x74nick;
  showTitle();
});
