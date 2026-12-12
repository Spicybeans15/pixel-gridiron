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

// ---------------------------------------------------------------------
// sending a challenge and waiting for the answer
// ---------------------------------------------------------------------
function x85TeamName(i) { const d = TEAM_DATA[i]; return d ? `${d[0]} ${d[1]}` : 'TEAM'; }
function x85TeamSel(id) {
  const def = +xLoad('pg_x85team', 0) || 0;
  return `<div class="x85team"><span class="x85sw" style="--c1:${(TEAM_DATA[def] || [])[3] || '#333'};--c2:${(TEAM_DATA[def] || [])[4] || '#999'}"></span><select id="${id}">${TEAM_DATA.map((d, i) =>
    `<option value="${i}" ${i === def ? 'selected' : ''}>${esc(x85TeamName(i))}</option>`).join('')}</select></div>`;
}
document.addEventListener('change', ev => {
  const s = ev.target; if (!s || (s.id !== 'x85Team' && s.id !== 'x85IncTeam')) return;
  const d = TEAM_DATA[+s.value] || [], sw = s.parentElement.querySelector('.x85sw');
  if (sw) { sw.style.setProperty('--c1', d[3] || '#333'); sw.style.setProperty('--c2', d[4] || '#999'); }
  xSave('pg_x85team', +s.value);
});
function x85Friend(id) { return (X84.list || []).find(f => f.id === id) || { id, name: 'PLAYER' }; }

function x85Setup(friendId) {
  const f = x85Friend(friendId);
  modal(`<div class="x85pop"><h2>CHALLENGE ${esc(f.name)}</h2>
    <label>Your team</label>${x85TeamSel('x85Team')}
    <label>Quarter length</label><select id="x85Q"><option value="120">2 minutes</option><option value="180" selected>3 minutes</option><option value="300">5 minutes</option></select>
    <div id="x85Msg"></div>
    <div class="center"><button class="btn" data-act="x84Open">◀ BACK</button> <button class="btn big" data-act="x85Go" data-id="${f.id}">SEND CHALLENGE</button></div></div>`, true);
}
async function x85Go(friendId) {
  const f = x85Friend(friendId), team = +($('#x85Team') || {}).value || 0, q = +($('#x85Q') || {}).value || 180;
  try {
    const row = await x85Send(f.id, team, q);
    if (!row) throw new Error('No answer from the server.');
    x85Wait(row, f);
  } catch (e) { const m = $('#x85Msg'); if (m) m.innerHTML = `<p class="neg">Couldn't send the challenge: ${esc(e.message)}</p>`; }
}

function x85StopWait() { if (X85.poll) clearInterval(X85.poll); X85.poll = null; X85.out = null; X85.busy = false; }
function x85Wait(row, f) {
  x85StopWait();
  modal(`<div class="x85pop x85wait"><h2>CHALLENGE SENT</h2><p>WAITING FOR ${esc(f.name)}... <b id="x85Sec">60</b></p>
    <p class="small muted">${esc(x85TeamName(row.from_team))} · ${row.qlen / 60}-MIN QUARTERS</p>
    <div class="center"><button class="btn" data-act="x85Cancel">CANCEL</button></div></div>`, true);
  X85.out = { id: row.id, row, friend: f, t0: Date.now() };
  X85.poll = setInterval(x85WaitTick, 1000);
}
function x85Said(txt) {
  modal(`<div class="x85pop"><h2>CHALLENGE</h2><p>${esc(txt)}</p><div class="center"><button class="btn" data-act="x84Open">◀ BACK</button> <button class="btn" data-act="closeModal">CLOSE</button></div></div>`, true);
}
async function x85WaitTick() {
  const o = X85.out; if (!o) return x85StopWait();
  if (X85.busy) return; X85.busy = true;
  try {
    if (!document.querySelector('#modal .x85wait')) { x85StopWait(); try { await x85Close(o.id, 'cancelled'); } catch (e) { } return; }
    const left = Math.max(0, Math.ceil((X85_TTL - (Date.now() - o.t0)) / 1000));
    const sec = $('#x85Sec'); if (sec) sec.textContent = left;
    let row = await x85Get(o.id);
    if (X85.out !== o) return;
    if (row && row.status === 'sent' && left <= 0) {
      await x85Close(o.id, 'expired');
      row = await x85Get(o.id);
      if (X85.out !== o) return;
      if (!row || row.status !== 'accepted') { x85StopWait(); return x85Said(`${o.friend.name} didn't answer.`); }
    }
    if (!row) return;
    if (row.status === 'accepted') { x85StopWait(); return x85OnMatch(row, 'home', o.friend.name); }
    if (row.status === 'declined') { x85StopWait(); return x85Said(`${o.friend.name} said no this time.`); }
    if (row.status === 'cancelled' || row.status === 'expired') { x85StopWait(); return x85Said(`That challenge ended.`); }
  } catch (e) { } finally { if (X85.out === o) X85.busy = false; }
}

// part 3 replaces this with the live game
function x85OnMatch(row, side, oppName) {
  const mine = side === 'home' ? row.from_team : row.to_team, theirs = side === 'home' ? row.to_team : row.from_team;
  modal(`<div class="x85pop"><h2>MATCH READY</h2>
    <p>YOU (${esc(x85TeamName(mine))}) vs ${esc(oppName || 'YOUR FRIEND')} (${esc(x85TeamName(theirs))}) · ${row.qlen / 60}-MIN QUARTERS</p>
    <p class="small muted">Live online games arrive in the next update.</p>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div></div>`, true);
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return;
  const act = b.dataset.act;
  if (act === 'x85Chal') return x85Setup(b.dataset.id);
  if (act === 'x85Go') return void x85Go(b.dataset.id);
  if (act === 'x85Cancel') { const o = X85.out; x85StopWait(); if (o) x85Close(o.id, 'cancelled').catch(() => { }); return void x84Open(); }
});
