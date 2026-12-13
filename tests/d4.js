// v1.51 online head to head, part 4: records, disconnect counts, lazy settlement
test('part 4 SQL settles a lone report, charges disconnects, and keeps RLS', async t => {
  const md = await (await fetch('ONLINE_SETUP.md?' + Date.now())).text();
  const p4 = md.split('## Online head to head, part 4')[1] || '';
  t.ok(p4, 'part 4 heading');
  t.ok(/create or replace function public\.h2h_finalize\(p_match uuid\)/.test(p4), 'finalize helper');
  t.ok(/create or replace function public\.h2h_settle\(\)/.test(p4), 'settle helper');
  t.ok(/interval '10 minutes'/.test(p4), 'ten minute lazy settlement');
  t.ok(/disconnects = h\.disconnects \+ excluded\.disconnects/.test(p4), 'disconnect totals are added');
  t.ok(/perform public\.h2h_finalize\(p_match\)/.test(p4), 'the report hands off to the helper');
  t.ok(/not your match/.test(p4) && /me in \(from_id, to_id\)/.test(p4), 'reports must come from the actual challenge');
  t.ok(/revoke all on function public\.h2h_finalize\(uuid\) from public, anon, authenticated/.test(p4), 'finalize is internal only');
  t.ok(/grant execute on function public\.h2h_settle\(\) to authenticated/.test(p4), 'players can settle their own matches');
  t.ok(/revoke all on function public\.h2h_settle\(\) from public, anon/.test(p4), 'settle is not public');
  t.ok(!/service_role|sb_secret_/i.test(p4), 'no secret keys');

  const sql = await (await fetch('ONLINE_H2H_COMPLETE.sql?' + Date.now())).text();
  t.ok(/create or replace function public\.h2h_finalize/.test(sql), 'complete SQL has finalize');
  t.ok(/create or replace function public\.h2h_settle/.test(sql), 'complete SQL has settle');
  t.ok(/interval '10 minutes'/.test(sql), 'complete SQL has the ten minute window');
});

function d4Fake(db) { // a tiny stand-in for Supabase: records calls, answers from db
  x84Reset(); const calls = [], keep = { api: x17Api, fresh: x17Fresh };
  x17Fresh = async () => db.me ? { id: db.me, name: db.myName || 'ME', access_token: 'tok' } : null;
  x17Api = async (path, o = {}) => {
    calls.push({ path, method: o.method || 'GET', body: o.body, prefer: o.prefer });
    if (db.answer) { const r = db.answer(path, o); if (r !== undefined) return r; }
    return [];
  };
  return { calls, restore() { x17Api = keep.api; x17Fresh = keep.fresh; x84Reset(); } };
}

test('disconnect totals come from every record and show on the profile and the friend row', async t => {
  const me = '22222222-0000-0000-0000-000000000000', lo = '11111111-0000-0000-0000-000000000000';
  const answer = p => {
    if (/\/rest\/v1\/friends\?/.test(p)) return [{ a: lo, b: me, status: 'accepted', requested_by: lo }];
    if (/h2h_records\?select=/.test(p)) return [{ opp_id: lo, w: 7, l: 3, d: 1, disconnects: 2 }];
    if (/profiles\?user_id=in\./.test(p)) return [{ user_id: lo, name: 'ZED', last_seen: new Date().toISOString(), state: 'menu', version: GAME_VERSION_STR }];
    return undefined;
  };
  const f = d4Fake({ me, answer });
  const L = await x84Friends();
  t.ok(X84.recTotal.w === 7 && X84.recTotal.l === 3 && X84.recTotal.d === 1 && X84.recTotal.dc === 2, 'grand total adds disconnects');
  t.ok(L.length === 1 && L[0].rec && L[0].rec.disconnects === 2, 'per-friend record keeps the count');
  t.ok(f.calls.some(c => /h2h_records\?select=.*disconnects/.test(c.path)), 'the select asks for disconnects');

  await x84Open();
  const shown = $('#modal').textContent;
  t.ok(/7-3-1 · 2 DISCONNECTS/.test(shown), 'profile line: ' + shown);
  t.ok((shown.match(/7-3-1 · 2 DISCONNECTS/g) || []).length === 2, 'profile and friend row');
  closeModal(); f.restore();

  t.ok(x84RecText({ w: 0, l: 0, d: 0, dc: 1 }) === '0-0-0 · 1 DISCONNECT', 'singular');
  t.ok(x84RecText({ w: 0, l: 0, d: 0, dc: 0 }) === '0-0-0 · 0 DISCONNECTS', 'plural for zero');
});

test('a friend row with no disconnects stays a plain record', async t => {
  const me = '22222222-0000-0000-0000-000000000000', lo = '11111111-0000-0000-0000-000000000000';
  const f = d4Fake({ me, answer: p => {
    if (/\/rest\/v1\/friends\?/.test(p)) return [{ a: lo, b: me, status: 'accepted', requested_by: lo }];
    if (/h2h_records\?select=/.test(p)) return [{ opp_id: lo, w: 1, l: 0, d: 0, disconnects: 0 }];
    if (/profiles\?user_id=in\./.test(p)) return [{ user_id: lo, name: 'ZED', last_seen: new Date().toISOString(), state: 'menu', version: GAME_VERSION_STR }];
    return undefined;
  } });
  await x84Open();
  const cell = $('#modal .x84tbl tr td').textContent;
  t.ok(/1-0-0/.test(cell) && !/DISCONNECT/.test(cell), 'no disconnect note when zero');
  t.ok(/0 DISCONNECTS/.test($('#modal').textContent), 'the profile still counts zero'); // the profile line
  closeModal(); f.restore();
});

test('settling runs at most once a minute and gives up when part 4 is missing', async t => {
  const me = '22222222-0000-0000-0000-000000000000';
  const f = d4Fake({ me, answer: () => [] });
  const settles = () => f.calls.filter(c => /rpc\/h2h_settle/.test(c.path));
  await x84Friends(); await x84Friends();
  t.ok(settles().length === 1 && settles()[0].method === 'POST', 'once in the first minute');
  X84.settledAt = Date.now() - 61000;
  await x84Friends();
  t.ok(settles().length === 2, 'again after a minute');

  const keep = x17Api;
  x17Api = async (p, o = {}) => {
    f.calls.push({ path: p, method: o.method || 'GET' });
    if (/h2h_settle/.test(p)) throw Object.assign(new Error('relation does not exist'), { status: 404 });
    return [];
  };
  X84.settledAt = 0; X84.noSettle = false;
  await x84Friends();
  t.ok(X84.noSettle === true, 'a 404 is remembered');
  const n = f.calls.length; X84.settledAt = 0;
  await x84Friends();
  t.ok(!f.calls.slice(n).some(c => /h2h_settle/.test(c.path)), 'never asks again');
  x17Api = keep; f.restore();
});
