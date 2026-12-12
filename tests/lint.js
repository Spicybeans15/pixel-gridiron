// New extras files: every string argument of a canvas text call stays in the charset (x99Lint in
// _harness.js), x9Flash text stays within 26 characters, and no file carries double-encoded text
// (a broken save turns · into "Â·").
test('lint new extras files', async (t) => {
  for (let n = 60; n <= 81; n++) {
    const r = await fetch('js/extras' + n + '.js?' + Date.now()); if (!r.ok) continue;
    const src = await r.text();
    t.ok(!/Â|â€|Ã/.test(src), `extras${n}: double-encoded text (Â / â€ / Ã) in the file`);
    for (const b of x99Lint(src)) t.ok(false, `extras${n}: ${b}`);
  }
});
