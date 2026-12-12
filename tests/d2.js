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
