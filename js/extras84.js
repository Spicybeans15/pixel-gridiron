// ===================== extras84: online head to head, part 1: friends =====================
// Signed-in players (the leaderboard account from extras17) get a public profile and a friend list.
// Everything goes through x17Api: the publishable key plus the player's own sign-in token.
// The tables and their row-level security rules are in ONLINE_SETUP.md ("Online head to head, part 1").
// Players who are not signed in send nothing.
'use strict';

const X84 = { ready: null, timer: null, beatTimer: null, tab: 'friends', list: [], found: null, msg: null, sure: null };
const X84_ONLINE_MS = 75000;
function x84Reset() { X84.ready = null; }
function x84Pair(id1, id2) { return id1 < id2 ? { a: id1, b: id2 } : { a: id2, b: id1 }; }
function x84Tag(id) { return '#' + String(id).slice(0, 4).toUpperCase(); }

// 'ok' | 'noconfig' | 'signedout' | 'nosetup' | 'error' (could not reach Supabase; not cached)
async function x84Ready() {
  if (!x17Cfg()) return 'noconfig';
  const s = await x17Fresh(); if (!s) return 'signedout';
  if (X84.ready) return X84.ready;
  try { await x17Api('/rest/v1/profiles?select=user_id&limit=1'); X84.ready = 'ok'; }
  catch (e) { if (e && e.status === 404) X84.ready = 'nosetup'; else return 'error'; }
  return X84.ready;
}
async function x84Me() { return await x17Fresh(); }

async function x84Beat() {
  try {
    if (await x84Ready() !== 'ok') return;
    const s = await x84Me(); if (!s) return;
    const state = (typeof x83Cur === 'function' && x83Cur() === 'game') ? 'game' : 'menu';
    await x17Api('/rest/v1/profiles', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
      body: { user_id: s.id, name: s.name, last_seen: new Date().toISOString(), version: GAME_VERSION_STR, state } });
  } catch (e) { }
}

async function x84Find(name) {
  name = String(name || '').trim();
  if (!X17_NAME.test(name)) return [];
  const s = await x84Me(); if (!s) return [];
  const rows = await x17Api(`/rest/v1/profiles?name=ilike.${encodeURIComponent(name)}&select=user_id,name&limit=20`) || [];
  const want = name.toLowerCase();
  return rows.filter(r => r.user_id !== s.id && String(r.name).toLowerCase() === want)
    .map(r => ({ id: r.user_id, name: r.name, tag: x84Tag(r.user_id) }));
}

async function x84Friends() {
  const s = await x84Me(); if (!s) return [];
  const rows = await x17Api('/rest/v1/friends?select=a,b,status,requested_by') || [];
  if (!rows.length) return [];
  const other = r => r.a === s.id ? r.b : r.a;
  const ids = rows.map(other);
  const profs = await x17Api(`/rest/v1/profiles?user_id=in.(${ids.join(',')})&select=user_id,name,last_seen,state,version`) || [];
  const P = {}; profs.forEach(p => { P[p.user_id] = p; });
  const now = Date.now();
  const list = rows.map(r => {
    const id = other(r), p = P[id] || {};
    const status = r.status === 'accepted' ? 'friend' : r.requested_by === s.id ? 'outgoing' : 'incoming';
    const online = !!p.last_seen && now - Date.parse(p.last_seen) <= X84_ONLINE_MS;
    return { id, name: p.name || 'PLAYER', tag: x84Tag(id), status, online, state: online ? (p.state || 'menu') : '', version: p.version || '' };
  });
  const rank = x => x.status === 'incoming' ? 0 : x.status === 'friend' ? (x.online ? 1 : 2) : 3;
  return list.sort((x, y) => rank(x) - rank(y) || String(x.name).localeCompare(String(y.name)));
}

function x84PairQ(id, me) { const p = x84Pair(me, id); return `a=eq.${p.a}&b=eq.${p.b}`; }
async function x84Request(id) {
  const s = await x84Me(); if (!s || id === s.id) return 'exists';
  const rows = await x17Api(`/rest/v1/friends?${x84PairQ(id, s.id)}&select=a,b,status,requested_by`) || [];
  const r = rows[0];
  if (r) {
    if (r.status === 'pending' && r.requested_by !== s.id) { await x84Accept(id); return 'accepted'; }
    return 'exists';
  }
  const p = x84Pair(s.id, id);
  await x17Api('/rest/v1/friends', { method: 'POST', prefer: 'return=minimal', body: { a: p.a, b: p.b, status: 'pending', requested_by: s.id } });
  return 'sent';
}
async function x84Accept(id) {
  const s = await x84Me(); if (!s) return;
  await x17Api(`/rest/v1/friends?${x84PairQ(id, s.id)}`, { method: 'PATCH', prefer: 'return=minimal', body: { status: 'accepted' } });
}
async function x84Remove(id) {
  const s = await x84Me(); if (!s) return;
  await x17Api(`/rest/v1/friends?${x84PairQ(id, s.id)}`, { method: 'DELETE', prefer: 'return=minimal' });
}
