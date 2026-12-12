// v1.40 franchise look
test('the hub wears the franchise look and every tab still renders', async t => {
  hx.newLeague(); Hub.tab = 'home'; Hub.show(); closeModal();
  t.ok(document.body.classList.contains('flook'), 'look on in the hub');
  t.ok(document.querySelector('#hubTop .fl-hhelm'), 'header helmet');
  t.ok(document.querySelector('.nextgame .fl-ghelm.l') && document.querySelector('.nextgame .fl-ghelm.r'), 'game card helmets');
  t.ok(document.querySelector('.fl-oppban'), 'next opponent banner');
  t.ok(/url\(data:image/.test(document.body.style.getPropertyValue('--fl-bg')), 'stadium backdrop painted');
  t.ok(!/NFL/i.test(document.getElementById('hub').innerHTML.replace(/[a-z]nfl|nfl[a-z]/gi, '')), 'no league marks');
  for (const k of ['inbox', 'roster', 'ps', 'fa', 'front', 'contracts', 'dev', 'trade', 'scout', 'playbook', 'owner', 'standings', 'schedule', 'history', 'home']) {
    Hub.tab = k; let ok = true; try { Hub.render(); } catch (e) { ok = false; }
    t.ok(ok && document.getElementById('hubBody').innerHTML.length > 50, k + ' renders');
    t.ok(document.body.classList.contains('flook'), k + ' keeps the look');
  }
  closeModal();
});
test('leaving the hub drops the look; switching it off restores the old hub', async t => {
  screen('title'); t.ok(!document.body.classList.contains('flook'), 'off on title');
  Hub.show(); closeModal(); t.ok(document.body.classList.contains('flook'), 'back on in hub');
  const keep = x83On; x83On = () => false; Hub.render();
  t.ok(!document.body.classList.contains('flook'), 'off when switched off');
  x83On = keep; Hub.render();
  t.ok(document.body.classList.contains('flook'), 'on again');
  screen('title');
});
