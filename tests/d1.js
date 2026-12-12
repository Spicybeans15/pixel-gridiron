// v1.49 online head to head, part 1: friends
test('setup guide has the part 1 SQL with row-level security and no secret keys', async t => {
  const md = await (await fetch('ONLINE_SETUP.md?' + Date.now())).text();
  t.ok(/## Online head to head, part 1/.test(md), 'section heading');
  for (const tb of ['profiles', 'friends']) {
    t.ok(md.includes('create table if not exists public.' + tb), tb + ' table');
    t.ok(md.includes('alter table public.' + tb + ' enable row level security'), tb + ' RLS');
  }
  t.ok(md.includes('grant update (status) on public.friends to authenticated'), 'only status is updatable');
  t.ok(!/service_role|sb_secret_/i.test(md.split('## Online head to head, part 1')[1] || ''), 'no secret keys');
});

function d1Fake(db) { // a tiny stand-in for Supabase: records calls, answers from db
  x84Reset(); const calls = [], keep = { api: x17Api, fresh: x17Fresh };
  x17Fresh = async () => db.me ? { id: db.me, name: db.myName || 'ME', access_token: 'tok' } : null;
  x17Api = async (path, o = {}) => {
    calls.push({ path, method: o.method || 'GET', body: o.body, prefer: o.prefer });
    if (db.nosetup) throw Object.assign(new Error('relation does not exist'), { status: 404 });
    return db.answer ? db.answer(path, o) : [];
  };
  return { calls, restore() { x17Api = keep.api; x17Fresh = keep.fresh; x84Reset(); } };
}
const ME = '22222222-0000-0000-0000-000000000000', LO = '11111111-0000-0000-0000-000000000000', HI = '33333333-0000-0000-0000-000000000000';

test('pairs are stored smaller id first', async t => {
  t.ok(x84Pair(ME, LO).a === LO && x84Pair(ME, LO).b === ME, 'lo first');
  t.ok(x84Pair(ME, HI).a === ME && x84Pair(ME, HI).b === HI, 'me first');
});
test('not set up yet: says so, never throws, heartbeat stays quiet', async t => {
  const f = d1Fake({ me: ME, nosetup: true });
  t.ok(await x84Ready() === 'nosetup', 'nosetup');
  const n = f.calls.length; await x84Beat(); await x84Beat();
  t.ok(f.calls.length === n, 'no heartbeat calls once known not set up');
  f.restore();
});
test('signed out: nothing is sent', async t => {
  const f = d1Fake({ me: null });
  t.ok(await x84Ready() === 'signedout', 'signedout'); await x84Beat();
  t.ok(f.calls.length === 0, 'no calls'); f.restore();
});
test('heartbeat upserts own profile with version and state', async t => {
  screen('title'); const f = d1Fake({ me: ME, myName: 'SPICY' }); await x84Beat();
  const c = f.calls.find(c => c.method === 'POST' && /\/rest\/v1\/profiles/.test(c.path));
  t.ok(c && c.body.user_id === ME && c.body.name === 'SPICY' && c.body.version === GAME_VERSION_STR && c.body.state === 'menu', 'row');
  t.ok(c && /merge-duplicates/.test(c.prefer), 'upsert'); f.restore();
});
test('find: exact name, any case, wildcards are literal, duplicates get tags', async t => {
  const f = d1Fake({ me: ME, answer: () => [{ user_id: LO, name: 'Big_Al' }, { user_id: HI, name: 'big_al' }, { user_id: '44440000-0000-0000-0000-000000000000', name: 'BigXAl' }, { user_id: ME, name: 'big_al' }] });
  const r = await x84Find('BIG_AL');
  t.ok(r.length === 2 && r.every(x => x.name.toLowerCase() === 'big_al'), 'only exact matches, not me');
  t.ok(r[0].tag === '#1111' && r[1].tag === '#3333', 'tags'); f.restore();
});
test('friends list: sorted, online by last seen, in-game state', async t => {
  const now = Date.now(), iso = ms => new Date(now - ms).toISOString();
  const P4 = '44440000-0000-0000-0000-000000000000';
  const f = d1Fake({ me: ME, answer: p => /friends\?/.test(p)
    ? [{ a: LO, b: ME, status: 'accepted', requested_by: LO }, { a: ME, b: HI, status: 'pending', requested_by: HI }, { a: ME, b: P4, status: 'pending', requested_by: ME }]
    : [{ user_id: LO, name: 'ZED', last_seen: iso(10000), state: 'game', version: '1.49' }, { user_id: HI, name: 'AMY', last_seen: iso(200000), state: 'menu', version: '1.49' }, { user_id: P4, name: 'BOB', last_seen: iso(1000), state: 'menu', version: '1.49' }] });
  const L = await x84Friends();
  t.ok(L.map(x => x.status).join() === 'incoming,friend,outgoing', 'order');
  t.ok(L[1].online === true && L[1].state === 'game', 'online, in a game');
  t.ok(L[0].online === false, '200 s ago is offline'); f.restore();
});
test('request: new, cross request accepts, existing is reported', async t => {
  let rows = [];
  const f = d1Fake({ me: ME, answer: (p, o) => (o.method || 'GET') === 'GET' ? rows : [] });
  t.ok(await x84Request(HI) === 'sent', 'sent');
  const ins = f.calls.find(c => c.method === 'POST' && /friends/.test(c.path));
  t.ok(ins && ins.body.a === ME && ins.body.b === HI && ins.body.requested_by === ME && ins.body.status === 'pending', 'insert body');
  rows = [{ a: LO, b: ME, status: 'pending', requested_by: LO }];
  t.ok(await x84Request(LO) === 'accepted', 'cross request accepts');
  t.ok(f.calls.some(c => c.method === 'PATCH' && c.body.status === 'accepted'), 'patched');
  rows = [{ a: ME, b: HI, status: 'pending', requested_by: ME }];
  t.ok(await x84Request(HI) === 'exists', 'already pending'); f.restore();
});

test('one ONLINE button on the title, after the 2-PLAYER row, even after re-showing the title', async t => {
  screen('title'); x84Button(); screen('title'); x84Button();
  const b = document.querySelectorAll('#title [data-act="x84Open"]');
  t.ok(b.length === 1, 'exactly one');
  const two = document.querySelector('#title [data-act="x5Two"]').parentElement;
  t.ok(b[0] && b[0].parentElement === two.nextElementSibling, 'right after the 2-PLAYER row');
});
test('ONLINE pop-up: not set up, signed out, and friends view', async t => {
  let f = d1Fake({ me: ME, nosetup: true }); await x84Open();
  t.ok(/isn't set up yet/.test($('#modal').textContent), 'not set up'); closeModal(); f.restore();
  f = d1Fake({ me: null }); await x84Open();
  t.ok(/Sign in to play friends online/.test($('#modal').textContent) && $('#modal [data-act="x84SignIn"]'), 'signed out'); closeModal(); f.restore();
  f = d1Fake({ me: ME, answer: p => /friends\?/.test(p) ? [{ a: LO, b: ME, status: 'accepted', requested_by: LO }] : [{ user_id: LO, name: 'ZED', last_seen: new Date().toISOString(), state: 'game', version: '1.49' }] });
  await x84Open();
  t.ok(/ZED/.test($('#modal').textContent) && /IN A GAME/.test($('#modal').textContent), 'friend row with state');
  t.ok($('#modal [data-act="x85Chal"]').disabled, 'cannot challenge a friend who is in a game');
  t.ok(!/[\u{1F300}-\u{1FAFF}]/u.test($('#modal').innerHTML), 'no emoji');
  closeModal(); f.restore();
});
test('signed out while open: next refresh shows sign-in and stops refreshing', async t => {
  const db = { me: ME, answer: () => [] }, f = d1Fake(db); await x84Open();
  db.me = null; x84Reset(); await x84Refresh();
  t.ok(/Sign in to play friends online/.test($('#modal').textContent), 'signed-out view');
  t.ok(!X84.timer, 'timer stopped'); closeModal(); f.restore();
});
test('remove needs a second click', async t => {
  const f = d1Fake({ me: ME, answer: p => /friends\?/.test(p) ? [{ a: LO, b: ME, status: 'accepted', requested_by: LO }] : [{ user_id: LO, name: 'ZED', last_seen: new Date().toISOString(), state: 'menu', version: '1.49' }] });
  await x84Open(); const rm = () => $('#modal [data-act="x84Rm"]');
  rm().click(); await new Promise(r => setTimeout(r, 50));
  t.ok(/SURE\?/.test(rm().textContent) && !f.calls.some(c => c.method === 'DELETE'), 'asks first');
  rm().click(); await new Promise(r => setTimeout(r, 50));
  t.ok(f.calls.some(c => c.method === 'DELETE'), 'removed on second click'); closeModal(); f.restore();
});

test('a network failure while refreshing the sign-in keeps the player signed in', async t => {
  const keep = { sess: x17Sess, set: x17SetSess, api: x17Api };
  let cleared = 0;
  x17Sess = () => ({ access_token: 'old', refresh_token: 'r', exp: 0, id: ME, name: 'ME' });
  x17SetSess = v => { if (v === null) cleared++; };
  try {
    x17Api = async () => { throw new Error('Failed to fetch'); };
    t.ok(await x17Fresh() === null && cleared === 0, 'offline: session kept');
    x17Api = async () => { throw Object.assign(new Error('Invalid Refresh Token'), { status: 400 }); };
    await x17Fresh(); t.ok(cleared === 1, 'rejected refresh token: signed out');
  } finally { x17Sess = keep.sess; x17SetSess = keep.set; x17Api = keep.api; }
});
test('opening the pop-up twice quickly leaves only one refresh timer', async t => {
  const f = d1Fake({ me: ME, answer: () => [] });
  const made = [], gone = new Set(), keepSI = window.setInterval, keepCI = window.clearInterval;
  window.setInterval = (fn, ms) => { const id = keepSI(fn, ms); if (ms === 5000) made.push(id); return id; };
  window.clearInterval = id => { gone.add(id); return keepCI(id); };
  try { await Promise.all([x84Open(), x84Open()]); x84Stop(); }
  finally { window.setInterval = keepSI; window.clearInterval = keepCI; }
  const leaked = made.filter(id => !gone.has(id));
  leaked.forEach(id => clearInterval(id));
  t.ok(made.length >= 1 && leaked.length === 0, 'no lost timers (' + made.length + ' made, ' + leaked.length + ' leaked)');
  closeModal(); f.restore();
});
