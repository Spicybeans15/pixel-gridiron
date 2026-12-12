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
