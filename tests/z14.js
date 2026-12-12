// v1.40 franchise look
test('the hub wears the franchise look and every tab still renders', async t => {
  hx.newLeague(); Hub.tab = 'home'; Hub.show(); closeModal();
  t.ok(document.body.classList.contains('flook'), 'look on in the hub');
  t.ok(document.querySelector('#hubTop .fl-hhelm'), 'header helmet');
  t.ok(document.querySelectorAll('.nextgame .fl-ghelm').length === 2, 'game card helmets');
  t.ok(document.querySelectorAll('.fl-opp .fl-mini').length === 2, 'next opponent helmets');
  t.ok(document.getElementById('x83bg') && TitleAnim.on, 'title crowd running behind the hub');
  t.ok(document.querySelector('.fl-scene canvas') && document.querySelector('.fl-clip'), 'sideline scene and clipboard');
  t.ok(!/NFL/i.test(document.getElementById('hub').innerHTML.replace(/[a-z]nfl|nfl[a-z]/gi, '')), 'no league marks');
  for (const k of ['inbox', 'roster', 'ps', 'fa', 'front', 'contracts', 'dev', 'trade', 'scout', 'playbook', 'owner', 'standings', 'schedule', 'history', 'home']) {
    Hub.tab = k; let ok = true; try { Hub.render(); } catch (e) { ok = false; }
    t.ok(ok && document.getElementById('hubBody').innerHTML.length > 50, k + ' renders');
    t.ok(document.body.classList.contains('flook'), k + ' keeps the look');
  }
  closeModal();
});
test('every menu has the look, the game does not; switching it off restores the old look', async t => {
  screen('title'); t.ok(document.body.classList.contains('flook') && document.body.classList.contains('fl-title'), 'on for the title menu');
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 'game')); x83Decorate();
  t.ok(!document.body.classList.contains('flook'), 'off during a game');
  t.ok(document.body.classList.contains('fl-pop'), 'game pop-ups keep the look');
  Hub.show(); closeModal(); t.ok(document.body.classList.contains('flook'), 'back on in hub');
  const keep = x83On; x83On = () => false; Hub.render();
  t.ok(!document.body.classList.contains('flook'), 'off when switched off');
  x83On = keep; Hub.render();
  t.ok(document.body.classList.contains('flook'), 'on again');
  screen('title');
});
test('title logo sits on a framed board; once; off restores it', async t => {
  const tin = document.querySelector('#title .title-in');
  const order = () => [...tin.children].map(e => e.id || e.className).join('|');
  const keep = x83On; x83On = () => false; screen('title'); x83Decorate();
  const before = order();
  x83On = keep; x83Decorate(); x83Decorate();
  const b = tin.querySelectorAll('.fl-board');
  t.ok(b.length === 1, 'one board');
  t.ok(b[0] && b[0].querySelector('.logo') && b[0].querySelector('.verline'), 'logo and version inside');
  const bt = b[0] && b[0].querySelector('.fl-btitle');
  t.ok(bt && /WELCOME TO THE STADIUM/.test(bt.textContent), 'border title');
  t.ok(bt && bt.getAttribute('aria-hidden') === 'true' && !b[0].querySelector('h1,h2,h3,h4,h5,h6'), 'border title is decoration, not a heading');
  t.ok(tin.querySelector('#trophyCv').nextElementSibling === b[0], 'trophy above the board');
  x83On = () => false; x83Decorate();
  t.ok(!tin.querySelector('.fl-board') && order() === before, 'off restores the exact original order');
  x83On = keep; x83Decorate();
});
