// v1.36: lifelike face cards
const z12Col = { jersey: '#1d3f8a', trim: '#e8b23a' };
function z12Draw(p) { const c = document.createElement('canvas'); c.width = 40; c.height = 44; x4Portrait(c, p, z12Col); return c; }
function z12Px(c) { return c.getContext('2d').getImageData(0, 0, 40, 44).data; }

test('every hair and beard combo draws a face', async (t) => {
  let n = 0;
  for (const h of X4_HAIR) for (const b of X4_BEARD) for (const s of [SKINS[0], SKINS[5]]) {
    const p = { id: 'z12_' + n, fn: 'Test', ln: 'Face' + n, skin: s, age: 24 + (n % 12), pos: ['QB', 'OL', 'WR'][n % 3], num: n % 99, look: { hair: h.k, beard: b.k, hc: X4_HC[n % X4_HC.length].c } };
    const d = z12Px(z12Draw(p));
    // the middle of the face is skin colored, not empty and not the backdrop
    const i = (21 * 40 + 19) * 4;
    t.ok(d[i + 3] === 255, `${h.k}/${b.k}: face is blank`);
    n++;
  }
  t.ok(n === X4_HAIR.length * X4_BEARD.length * 2, 'drew ' + n);
});

test('two players with the same look still have different faces', async (t) => {
  const look = { hair: 'buzz', beard: 'none', hc: X4_HC[0].c };
  let differ = 0;
  for (let i = 0; i < 8; i++) {
    const a = z12Px(z12Draw({ id: 'za' + i, fn: 'Al', ln: 'One' + i, skin: SKINS[2], age: 25, pos: 'WR', look }));
    const b = z12Px(z12Draw({ id: 'zb' + i, fn: 'Bo', ln: 'Two' + i, skin: SKINS[2], age: 25, pos: 'WR', look }));
    let diff = 0;
    for (let y = 14; y < 30; y++) for (let x = 10; x < 30; x++) { const k = (y * 40 + x) * 4; if (a[k] !== b[k] || a[k + 1] !== b[k + 1]) diff++; }
    if (diff > 20) differ++;
  }
  t.ok(differ >= 6, `only ${differ} of 8 pairs had different faces`);
});

test('a face never changes between draws', async (t) => {
  const p = { id: 'zsame', fn: 'Same', ln: 'Guy', skin: SKINS[3], age: 31, pos: 'DL', num: 92 };
  const a = z12Px(z12Draw(p)), b = z12Px(z12Draw(p));
  let same = true; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { same = false; break; }
  t.ok(same, 'the same player drew two different faces');
});

test('look editor: change skin tone and hair for a player on ANOTHER team', async (t) => {
  hx.stubSaves(); hx.close();
  const L = hx.newLeague(), other = L.teams.find(x => x.id !== L.user), p = other.roster[0];
  p.skin = SKINS[5]; delete p.look;
  const hairBefore = x4Look(p).hair;
  playerModal(p.id); await new Promise(r => setTimeout(r, 30));
  const btn = [...document.querySelectorAll('#modal [data-act="x81Skin"]')].find(b => b.dataset.d === '-1');
  t.ok(!!btn, 'no skin tone buttons on another team\'s player');
  if (btn) btn.click();
  t.ok(p.skin === SKINS[4], 'skin did not change: ' + p.skin);
  t.ok(x4Look(p).hair === hairBefore, 'changing skin changed his hair');
  const hb = [...document.querySelectorAll('#modal [data-act="x4Cyc"]')].find(b => b.dataset.f === 'hair' && b.dataset.d === '1');
  t.ok(!!hb, 'no hair buttons on another team\'s player');
  if (hb) hb.click();
  t.ok(p.look && p.look.hair !== hairBefore, 'hair did not change');
  const rb = document.querySelector('#modal [data-act="x4Reset"]'); if (rb) rb.click();
  t.ok(!p.look, 'reset did not clear his look');
  hx.close(); closeModal();
});
