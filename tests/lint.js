// New extras files: canvas strings stay in the charset, x9Flash text stays within 26 characters.
const LINT_OK = /^[A-Z0-9\-.!:' \/?+#&%<>·—(),\n${}]*$/;
test('lint new extras files', async (t) => {
  for (let n = 60; n <= 74; n++) {
    const r = await fetch('js/extras' + n + '.js?' + Date.now()); if (!r.ok) continue;
    const src = await r.text();
    const re = /(drawText|floatText|x9Flash)\(\s*(?:ctx,\s*)?(?:[^'"`,]*,\s*){0,3}?(['"`])((?:\\.|(?!\2).)*)\2/g;
    let m;
    while ((m = re.exec(src))) {
      const fn = m[1], s = m[3].replace(/\$\{[^}]*\}/g, '');
      t.ok(LINT_OK.test(s), `extras${n}: ${fn} text outside charset: "${m[3]}"`);
      if (fn === 'x9Flash') { t.ok(s.length <= 26, `extras${n}: x9Flash over 26 chars: "${m[3]}"`); t.ok(!s.includes('·'), `extras${n}: x9Flash uses ·`); }
    }
  }
});
