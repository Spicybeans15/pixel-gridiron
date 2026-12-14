// WANTS OUT ON A WINNING TEAM: the "stars on losing teams want out" story is
// priced off the record, so a team that climbs back to .450 or better should
// stop showing it immediately — on the player card, the trade block and in the
// inbox — instead of waiting for the next weekly advance.
const WO_SAVE = 'pixelGridiron.franchise.v1';
const woOther = L => L.teams.find(t => t.id !== L.user && (t.roster || []).length > 0);

test('opening a save clears a stale wants-out on a 2-0 team', async (t) => {
  hx.stubSaves(); hx.close();
  const L = hx.newLeague(), o = woOther(L), p = o.roster[0];
  L.week = 3; o.w = 2; o.l = 0; o.t = 0;
  p.x12out = { tid: o.id, d: 0.21, s: L.season, w: 2 };
  o.block = [p.id];
  o.blockWhy = { [p.id]: 'Wants out · 21% off his usual price' };
  L.xInbox = [{ id: 9, s: L.season, wk: 2, from: 'LEAGUE INSIDER', subj: `${p.pos} ${p.fn} ${p.ln} wants out`, body: 'The team is losing.', acts: [{ l: 'VIEW PLAYER', act: 'player', id: p.id }], read: false, prio: 2 }];
  L.xInK = [];
  hx.mem[WO_SAVE] = JSON.stringify(L);
  const loaded = await loadLeague(1);
  t.ok(loaded, 'the save should load');
  const lt = loaded && loaded.teams.find(q => q.id === o.id), lp = lt && lt.roster.find(q => q.id === p.id);
  t.ok(lp && !lp.x12out, 'a 2-0 team should not keep a wants-out player on load');
  t.ok(lt && !(lt.block || []).includes(p.id), 'he should come off the trade block');
  t.ok(lt && !(lt.blockWhy || {})[p.id], 'the discounted price should be gone');
  const mail = loaded && (loaded.xInbox || []).find(m => (m.acts || []).some(a => a.act === 'player' && +a.id === p.id));
  t.ok(mail && mail.done === 'WITHDRAWN', 'the inbox story should be closed as withdrawn');
});

test('opening a save on a losing team keeps the story and reprices it', async (t) => {
  hx.stubSaves(); hx.close();
  const L = hx.newLeague(), o = woOther(L), p = o.roster[0];
  L.week = 6; o.w = 0; o.l = 5; o.t = 0;
  p.x12out = { tid: o.id, d: 0.1, s: L.season, w: 6 };
  hx.mem[WO_SAVE] = JSON.stringify(L);
  const loaded = await loadLeague(1);
  const lt = loaded && loaded.teams.find(q => q.id === o.id), lp = lt && lt.roster.find(q => q.id === p.id);
  t.ok(lp && lp.x12out, 'an 0-5 team should keep its wants-out player');
  t.ok(lp && Math.abs(lp.x12out.d - 0.38) < 0.02, 'the discount should match the current record, got ' + (lp && lp.x12out.d));
});

test('the player card hides the badge once the team is 2-0', async (t) => {
  hx.stubSaves(); hx.close();
  const L = hx.newLeague(), o = woOther(L), p = o.roster[0];
  o.w = 2; o.l = 0; o.t = 0;
  p.x12out = { tid: o.id, d: 0.21, s: L.season, w: 2 };
  playerModal(p.id); await new Promise(r => setTimeout(r, 30));
  const html = (document.querySelector('#modal') || {}).innerHTML || '';
  t.ok(!/WANTS OUT/.test(html), 'a 2-0 team should not show WANTS OUT on the card');
  t.ok(!p.x12out, 'opening the card should drop the stale flag');
  hx.close(); closeModal();
});

test('the player card names the team and shows the current discount', async (t) => {
  hx.stubSaves(); hx.close();
  const L = hx.newLeague(), o = woOther(L), p = o.roster[0];
  o.w = 0; o.l = 5; o.t = 0;
  p.x12out = { tid: o.id, d: 0.1, s: L.season, w: 6 };
  playerModal(p.id); await new Promise(r => setTimeout(r, 30));
  const html = (document.querySelector('#modal') || {}).innerHTML || '';
  t.ok(/WANTS OUT/.test(html), 'an 0-5 team should still show WANTS OUT');
  t.ok(html.indexOf('The ' + o.name + ' are 0-5') >= 0, 'the card should name the team, got: ' + html.slice(html.indexOf('WANTS OUT'), html.indexOf('WANTS OUT') + 90));
  t.ok(html.indexOf('38% less') >= 0, 'the card should show the current 38% discount, not the stale 10%');
  hx.close(); closeModal();
});
