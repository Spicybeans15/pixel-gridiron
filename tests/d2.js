// v1.50 online head to head, part 2: challenges
test('setup guide has the part 2 SQL: challenges, RLS, guard trigger, no secrets', async t => {
  const md = await (await fetch('ONLINE_SETUP.md?' + Date.now())).text();
  const p2 = md.split('## Online head to head, part 2')[1] || '';
  t.ok(p2, 'section heading');
  t.ok(p2.includes('create table if not exists public.challenges'), 'table');
  t.ok(p2.includes('alter table public.challenges enable row level security'), 'RLS');
  t.ok(/create trigger challenges_guard before update on public\.challenges/.test(p2), 'guard trigger');
  t.ok(/f\.status = 'accepted'/.test(p2), 'only friends can be challenged');
  t.ok(!/service_role|sb_secret_/i.test(p2), 'no secret keys');
});

function d2Fake(db) { // a tiny stand-in for Supabase: records calls, answers from db
  x84Reset(); const calls = [], keep = { api: x17Api, fresh: x17Fresh };
  x17Fresh = async () => db.me ? { id: db.me, name: db.myName || 'ME', access_token: 'tok' } : null;
  x17Api = async (path, o = {}) => {
    calls.push({ path, method: o.method || 'GET', body: o.body, prefer: o.prefer });
    if (db.nosetup) throw Object.assign(new Error('relation does not exist'), { status: 404 });
    return db.answer ? db.answer(path, o) : [];
  };
  return { calls, restore() { x17Api = keep.api; x17Fresh = keep.fresh; x84Reset(); } };
}
const ME = '22222222-0000-0000-0000-000000000000', LO = '11111111-0000-0000-0000-000000000000';
const fr = o => Object.assign({ id: LO, name: 'ZED', tag: '#1111', status: 'friend', online: true, state: 'menu', version: GAME_VERSION_STR }, o);
test('who can be challenged', async t => {
  t.ok(x85CanChallenge(fr()).ok, 'online, menu, same version');
  t.ok(!x85CanChallenge(fr({ online: false })).ok && /offline/.test(x85CanChallenge(fr({ online: false })).why), 'offline');
  t.ok(/in a game/.test(x85CanChallenge(fr({ state: 'game' })).why), 'in a game');
  const v = x85CanChallenge(fr({ version: '0.01' }));
  t.ok(!v.ok && v.why.includes('0.01') && v.why.includes(GAME_VERSION_STR) && /refresh/.test(v.why), 'version mismatch');
});
test('send, read, incoming filters old and seen, answer only while sent', async t => {
  const now = Date.now(), iso = ms => new Date(now - ms).toISOString();
  const f = d2Fake({ me: ME, answer: (p, o) => (o.method || 'GET') === 'POST' ? [{ id: 'c1', status: 'sent' }]
    : (o.method || 'GET') === 'PATCH' ? (/c-gone/.test(p) ? [] : [{ id: 'c2', status: 'accepted', to_team: 4 }])
    : [{ id: 'old', created_at: iso(70000) }, { id: 'c2', created_at: iso(5000) }] });
  const r = await x85Send(LO, 3, 180);
  const post = f.calls.find(c => c.method === 'POST');
  t.ok(r.id === 'c1' && post.body.from_id === ME && post.body.to_id === LO && post.body.from_team === 3 && post.body.qlen === 180, 'send');
  t.ok((await x85Incoming()).id === 'c2', 'skips 70 s old');
  X85.seen.c2 = true; t.ok(await x85Incoming() === null, 'skips seen'); delete X85.seen.c2;
  t.ok((await x85Answer('c2', true, 4)).status === 'accepted', 'accept');
  t.ok(f.calls.some(c => c.method === 'PATCH' && /status=eq\.sent/.test(c.path) && c.body.to_team === 4), 'only while sent');
  t.ok(await x85Answer('c-gone', true, 4) === null, 'too late returns null');
  f.restore();
});
test('CHALLENGE button follows who can be challenged', async t => {
  const f = d2Fake({ me: ME, answer: p => /friends\?/.test(p) ? [{ a: LO, b: ME, status: 'accepted', requested_by: LO }] : [{ user_id: LO, name: 'ZED', last_seen: new Date().toISOString(), state: 'game', version: GAME_VERSION_STR }] });
  await x84Open(); const b = $('#modal [data-act="x85Chal"]');
  t.ok(b && b.disabled && /in a game/.test(b.title), 'disabled with reason');
  closeModal(); f.restore();
});

test('waiting: accepted goes to the ready screen', async t => {
  let row = { id: 'w1', status: 'sent', from_team: 0, to_team: null, qlen: 180, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: () => [row] });
  x85Wait(row, fr()); row = Object.assign({}, row, { status: 'accepted', to_team: 5 });
  await x85WaitTick();
  t.ok(/MATCH READY/.test($('#modal').textContent) && !X85.poll, 'ready, polling stopped');
  closeModal(); f.restore();
});
test('waiting: friend accepts in the last second, expiry still lets the match go ahead', async t => {
  let row = { id: 'w2', status: 'sent', from_team: 0, qlen: 180, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: (p, o) => { if (o.method === 'PATCH') { row = Object.assign({}, row, { status: 'accepted', to_team: 2 }); return []; } return [row]; } });
  x85Wait(row, fr()); X85.out.t0 = Date.now() - 61000;
  await x85WaitTick();
  t.ok(/MATCH READY/.test($('#modal').textContent), 'ready, not expired');
  closeModal(); f.restore();
});
test('waiting: closing the pop-up cancels the challenge', async t => {
  const row = { id: 'w3', status: 'sent', from_team: 0, qlen: 180, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: () => [row] });
  x85Wait(row, fr()); closeModal(); await x85WaitTick();
  t.ok(f.calls.some(c => c.method === 'PATCH' && c.body.status === 'cancelled') && !X85.poll, 'cancelled');
  f.restore();
});
test('setup pop-up: teams show no ratings, 3 minutes by default', async t => {
  x85Setup(LO);
  t.ok($('#x85Team').options.length === TEAM_DATA.length && !/\(\d+\)/.test($('#x85Team').textContent), 'teams without OVR');
  t.ok($('#x85Q').value === '180', '3-minute default'); closeModal();
});

test('incoming: nothing during a game, shown on a menu', async t => {
  const row = { id: 'i1', from_id: LO, to_id: ME, status: 'sent', from_team: 1, qlen: 300, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: p => /challenges\?/.test(p) ? [row] : /profiles\?user_id=eq/.test(p) ? [{ name: 'ZED' }] : [] });
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 'game'));
  await x85IncTick(); t.ok(!$('#x85inc'), 'not during a game');
  screen('title'); await x85IncTick();
  t.ok($('#x85inc') && /ZED CHALLENGES YOU/.test($('#x85inc').textContent) && /5-MIN/.test($('#x85inc').textContent), 'shown on the title');
  $('#x85inc').remove(); f.restore();
});
test('incoming: accepting a friend you are also waiting on cancels your own challenge', async t => {
  const mine = { id: 'mine', status: 'sent', from_team: 0, qlen: 180, created_at: new Date().toISOString() };
  const theirs = { id: 'theirs', from_id: LO, to_id: ME, status: 'sent', from_team: 1, qlen: 180, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: (p, o) => o.method === 'PATCH' ? (/theirs/.test(p) ? [Object.assign({}, theirs, { status: 'accepted', to_team: 2 })] : []) : [mine] });
  x85Wait(mine, fr()); x85ShowInc(theirs, 'ZED'); $('#x85IncTeam').value = '2';
  $('#x85inc [data-act="x85Yes"]').click(); await new Promise(r => setTimeout(r, 60));
  t.ok(f.calls.some(c => c.method === 'PATCH' && /mine/.test(c.path) && c.body.status === 'cancelled'), 'own challenge cancelled');
  t.ok(!X85.poll && /MATCH READY/.test($('#modal').textContent) && !$('#x85inc'), 'ready');
  closeModal(); f.restore();
});
test('incoming: declining marks it seen and sends declined', async t => {
  const row = { id: 'i3', from_id: LO, to_id: ME, status: 'sent', from_team: 1, qlen: 180, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: () => [Object.assign({}, row, { status: 'declined' })] });
  x85ShowInc(row, 'ZED'); $('#x85inc [data-act="x85Nope"]').click(); await new Promise(r => setTimeout(r, 60));
  t.ok(f.calls.some(c => c.method === 'PATCH' && c.body.status === 'declined') && X85.seen.i3 && !$('#x85inc'), 'declined');
  f.restore();
});

// ---- final review fixes ----
test('fix: both accept each other at once, the one whose own challenge was taken plays home', async t => {
  const mine = { id: 'm5', status: 'sent', from_team: 0, to_team: 3, qlen: 180, created_at: new Date().toISOString() };
  const theirs = { id: 't5', from_id: LO, to_id: ME, status: 'sent', from_team: 1, qlen: 180, created_at: new Date().toISOString() };
  const f = d2Fake({ me: ME, answer: (p, o) => o.method === 'PATCH' ? [] : /m5/.test(p) ? [Object.assign({}, mine, { status: 'accepted' })] : [] });
  x85Wait(mine, fr()); x85ShowInc(theirs, 'ZED');
  $('#x85inc [data-act="x85Yes"]').click(); await new Promise(r => setTimeout(r, 80));
  t.ok(!f.calls.some(c => c.method === 'PATCH' && /t5/.test(c.path)), 'did not also accept theirs');
  t.ok(/MATCH READY/.test($('#modal').textContent) && $('#modal').textContent.includes('YOU (' + x85TeamName(0)), 'home on own challenge');
  closeModal(); f.restore();
});
test('fix: the incoming pop-up hides for a game, after the match, and when the row ends', async t => {
  const row = { id: 'i6', from_id: LO, to_id: ME, status: 'sent', from_team: 1, qlen: 180, created_at: new Date().toISOString() };
  let st = 'sent'; const f = d2Fake({ me: ME, answer: () => [Object.assign({}, row, { status: st })] });
  screen('title'); x85ShowInc(row, 'ZED');
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 'game'));
  await x85IncCheck(); t.ok(!$('#x85inc') && !X85.seen.i6, 'hidden during a game, can come back');
  screen('title'); x85ShowInc(row, 'ZED');
  x85OnMatch(Object.assign({}, row, { id: 'other', from_id: ME, to_id: LO, to_team: 2 }), 'home', 'ZED');
  t.ok(!$('#x85inc') && X85.seen.i6, 'hidden once a match with that friend is ready'); closeModal(); delete X85.seen.i6;
  x85ShowInc(row, 'ZED'); st = 'cancelled'; await x85IncCheck();
  t.ok(!$('#x85inc') && X85.seen.i6, 'hidden when the challenger cancels');
  f.restore();
});
test('fix: SEND re-checks the friend first', async t => {
  const f = d2Fake({ me: ME, answer: p => /friends\?/.test(p) ? [{ a: LO, b: ME, status: 'accepted', requested_by: LO }] : [{ user_id: LO, name: 'ZED', last_seen: new Date().toISOString(), state: 'game', version: GAME_VERSION_STR }] });
  X84.list = [fr()]; x85Setup(LO); await x85Go(LO);
  t.ok(!f.calls.some(c => c.method === 'POST' && !/h2h_settle/.test(c.path)) && /in a game/.test($('#x85Msg').textContent), 'refused with the reason');
  closeModal(); f.restore();
});
test('fix: SEND only once, and leaving the pop-up while sending cancels it', async t => {
  let release; const gate = new Promise(r => release = r);
  const f = d2Fake({ me: ME, answer: async (p, o) => /friends\?/.test(p) ? [{ a: LO, b: ME, status: 'accepted', requested_by: LO }]
    : /profiles\?/.test(p) ? [{ user_id: LO, name: 'ZED', last_seen: new Date().toISOString(), state: 'menu', version: GAME_VERSION_STR }]
    : /h2h_settle/.test(p) ? []
    : o.method === 'POST' ? (await gate, [{ id: 's7', status: 'sent', from_team: 0, qlen: 180 }]) : [] });
  X84.list = [fr()]; x85Setup(LO);
  const a = x85Go(LO), b = x85Go(LO); await new Promise(r => setTimeout(r, 40)); closeModal(); release(); await a; await b;
  t.ok(f.calls.filter(c => c.method === 'POST' && !/h2h_settle/.test(c.path)).length === 1, 'one POST');
  t.ok(f.calls.some(c => c.method === 'PATCH' && /s7/.test(c.path) && c.body.status === 'cancelled') && !X85.poll && !$('#modal .x85wait'), 'cancelled, no waiting screen');
  f.restore();
});
