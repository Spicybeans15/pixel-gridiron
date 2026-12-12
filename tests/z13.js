// v1.38: star lookalikes look like the real players they're modeled on
function z13Find(L, name) { for (const t of L.teams) for (const p of t.roster) if (`${p.fn} ${p.ln}` === name) return p; return null; }
test('a new league gives the stars their real looks', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague();
  for (const r of [['Brock Purdey', 0, 'short', 'none'], ['Lamar Jaxon', 4, 'braids', 'full'], ['Maxx Crosbi', 0, 'buzz', 'big'], ['Patrick Mahomez', 2, 'curly', 'goatee'], ['Travis Kelsey', 0, 'short', 'full'], ['Morgan Mozes', 4, 'bald', 'big'], ['Tyler Warrin', 0, 'long', 'stubble']]) {
    const p = z13Find(L, r[0]);
    t.ok(!!p, r[0] + ' not in the league');
    if (!p) continue;
    t.ok(p.skin === SKINS[r[1]], `${r[0]} skin ${p.skin}`);
    t.ok(x4Look(p).hair === r[2] && x4Look(p).beard === r[3], `${r[0]} look ${JSON.stringify(x4Look(p))}`);
  }
  t.ok(X82_LOOKS.length >= 600, 'only ' + X82_LOOKS.length + ' looks');
  for (const r of X82_LOOKS) {
    t.ok(r[1] >= 0 && r[1] < SKINS.length && X4_HAIR.some(h => h.k === r[2]) && X4_BEARD.some(b => b.k === r[3]) && X4_HC[r[4]], 'bad look row ' + r[0]);
  }
});
test('an old save gets the looks once, and a look you changed stays yours', async (t) => {
  hx.stubSaves();
  const L = hx.newLeague(), a = z13Find(L, 'Brock Purdey'), b = z13Find(L, 'Josh Allan');
  delete a.x82; delete a.look; a.skin = SKINS[5];             // as an old save had him
  delete b.x82; b.look = { hair: 'mohawk', beard: 'big', hc: X4_HC[8].c }; b.skin = SKINS[3]; // you restyled him
  x82ApplyLeague(L);
  t.ok(a.skin === SKINS[0] && a.look.hair === 'short', 'old save did not get the real look');
  t.ok(b.look.hair === 'mohawk' && b.skin === SKINS[3], 'your custom look was overwritten');
  a.look.hair = 'afro'; x82ApplyLeague(L);
  t.ok(a.look.hair === 'afro', 'the real look was applied twice over your edit');
});
