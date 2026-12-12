// ===================== extras85: online head to head, part 2: challenges =====================
// Challenge an online friend: pick your team and quarter length, they get a pop-up to accept.
// Uses part 1 (extras84) for sign-in state and the friend list, and the challenges table from
// ONLINE_SETUP.md ("Online head to head, part 2"). Part 3 replaces x85OnMatch with the live game.
'use strict';

const X85 = { out: null, poll: null, incPoll: null, inc: null, incTimer: null, seen: {} };
const X85_TTL = 60000;

function x85CanChallenge(f) {
  if (!f || f.status !== 'friend') return { ok: false, why: '' };
  if (!f.online) return { ok: false, why: `${f.name} is offline.` };
  if (f.state === 'game') return { ok: false, why: `${f.name} is in a game.` };
  if (f.version !== GAME_VERSION_STR) return { ok: false, why: `${f.name} is on version ${f.version || '?'} and you're on ${GAME_VERSION_STR}. Whoever is behind should refresh the page.` };
  return { ok: true, why: '' };
}

async function x85Send(toId, team, qlen) {
  const s = await x84Me(); if (!s) throw new Error('Sign in first.');
  const rows = await x17Api('/rest/v1/challenges', { method: 'POST', prefer: 'return=representation', body: { from_id: s.id, to_id: toId, from_team: team, qlen } });
  return (rows || [])[0] || null;
}
async function x85Get(id) {
  const rows = await x17Api(`/rest/v1/challenges?id=eq.${encodeURIComponent(id)}&select=*`) || [];
  return rows[0] || null;
}
async function x85Incoming() {
  const s = await x84Me(); if (!s) return null;
  const rows = await x17Api(`/rest/v1/challenges?to_id=eq.${s.id}&status=eq.sent&order=created_at.desc&limit=5&select=*`) || [];
  const now = Date.now();
  return rows.find(r => !X85.seen[r.id] && now - Date.parse(r.created_at) < X85_TTL) || null;
}
async function x85Answer(id, accept, team) {
  const body = accept ? { status: 'accepted', to_team: team } : { status: 'declined' };
  const rows = await x17Api(`/rest/v1/challenges?id=eq.${encodeURIComponent(id)}&status=eq.sent`, { method: 'PATCH', prefer: 'return=representation', body }) || [];
  return rows[0] || null;
}
async function x85Close(id, status) {
  await x17Api(`/rest/v1/challenges?id=eq.${encodeURIComponent(id)}&status=eq.sent`, { method: 'PATCH', prefer: 'return=minimal', body: { status } });
}
