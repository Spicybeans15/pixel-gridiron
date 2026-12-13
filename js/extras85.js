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
  const filter = status === 'cancelled' ? 'status=in.(sent,accepted)' : 'status=eq.sent';
  await x17Api(`/rest/v1/challenges?id=eq.${encodeURIComponent(id)}&${filter}`, { method: 'PATCH', prefer: 'return=minimal', body: { status } });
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
  modal(`<div class="x85pop x85setup"><h2>CHALLENGE ${esc(f.name)}</h2>
    <label>Your team</label>${x85TeamSel('x85Team')}
    <label>Quarter length</label><select id="x85Q"><option value="120">2 minutes</option><option value="180" selected>3 minutes</option><option value="300">5 minutes</option></select>
    <div id="x85Msg"></div>
    <div class="center"><button class="btn" data-act="x84Open">◀ BACK</button> <button class="btn big" data-act="x85Go" data-id="${f.id}">SEND CHALLENGE</button></div></div>`, true);
}
async function x85Go(friendId) {
  if (X85.sending) return; // a double click sends one challenge
  X85.sending = true;
  const team = +($('#x85Team') || {}).value || 0, q = +($('#x85Q') || {}).value || 180;
  const say = txt => { const m = $('#x85Msg'); if (m) m.innerHTML = `<p class="neg">${esc(txt)}</p>`; };
  const btn = $('#modal [data-act="x85Go"]'); if (btn) btn.disabled = true;
  try {
    X84.list = await x84Friends(); // the list may be minutes old: check the friend again
    const f = x85Friend(friendId), c = x85CanChallenge(f);
    if (!c.ok) return say(c.why || "You can't challenge this player.");
    if (!$('#modal .x85setup')) return;
    const row = await x85Send(f.id, team, q);
    if (!row) throw new Error('No answer from the server.');
    if (!$('#modal .x85setup')) { try { await x85Close(row.id, 'cancelled'); } catch (e) { } return; } // left while sending
    x85Wait(row, f);
  } catch (e) { say("Couldn't send the challenge: " + e.message); }
  finally { X85.sending = false; const b = $('#modal [data-act="x85Go"]'); if (b) b.disabled = false; }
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

// part 3: connect the two games and kick off
async function x85OnMatch(row, side, oppName) {
  x85StopWait();
  const opp = side === 'home' ? row.to_id : row.from_id;
  if (X85.inc && opp && X85.inc.row.from_id === opp) { X85.seen[X85.inc.row.id] = true; x85HideInc(); } // the stale pop-up must not sit over the match
  const mine = side === 'home' ? row.from_team : row.to_team, theirs = side === 'home' ? row.to_team : row.from_team;
  // the in-page test harness has no second device: stop at the ready screen
  if (window.hx && hx._stubbed) {
    modal(`<div class="x85pop"><h2>MATCH READY</h2>
      <p>YOU (${esc(x85TeamName(mine))}) vs ${esc(oppName || 'YOUR FRIEND')} (${esc(x85TeamName(theirs))}) · ${row.qlen / 60}-MIN QUARTERS</p>
      <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div></div>`, true);
    return;
  }
  modal(`<div class="x85pop x87conn"><h2>ONLINE GAME</h2><p>CONNECTING...</p>
    <p class="small muted">You (${esc(x85TeamName(side === 'home' ? row.from_team : row.to_team))}) vs ${esc(oppName || 'YOUR FRIEND')} (${esc(x85TeamName(side === 'home' ? row.to_team : row.from_team))}) · ${row.qlen / 60}-MIN QUARTERS</p>
    <div class="center"><button class="btn" data-act="x85Cancel">CANCEL</button></div></div>`, true);
  const role = side === 'home' ? 'ref' : 'guest';
  const say = txt => { const p = $('#modal .x87conn p'); if (p) p.textContent = txt; };
  try {
    const link = await x86Connect(row, role, say, { name: oppName });
    if (!$('#modal .x87conn')) { try { link.close(); } catch (e) { } return; }
    await x87Begin(row, side, oppName, link);
  } catch (e) {
    if (!/cancelled/.test(e.message)) {
      modal(`<div class="x85pop"><h2>ONLINE GAME</h2><p class="neg">${esc(e.message || "Couldn't connect.")}</p>
        <div class="center"><button class="btn" data-act="x84Open">◀ BACK</button> <button class="btn" data-act="closeModal">CLOSE</button></div></div>`, true);
    } else {
      x85Said(e.message);
    }
  }
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return;
  const act = b.dataset.act;
  if (act === 'x85Chal') return x85Setup(b.dataset.id);
  if (act === 'x85Go') return void x85Go(b.dataset.id);
  if (act === 'x85Cancel') { const o = X85.out; x85StopWait(); if (o) x85Close(o.id, 'cancelled').catch(() => { }); return void x84Open(); }
});

// ---------------------------------------------------------------------
// receiving a challenge: its own overlay, so it never wipes an open pop-up
// ---------------------------------------------------------------------
function x85HideInc() { if (X85.incTimer) clearInterval(X85.incTimer); X85.incTimer = null; X85.inc = null; const el = $('#x85inc'); if (el) el.remove(); }
function x85ShowInc(row, name) {
  x85HideInc();
  X85.inc = { row, name };
  const left = () => Math.max(0, Math.ceil((X85_TTL - (Date.now() - Date.parse(row.created_at))) / 1000));
  const d = document.createElement('div'); d.id = 'x85inc'; d.className = 'x85inc';
  d.innerHTML = `<h3>${esc(name)} CHALLENGES YOU · ${row.qlen / 60}-MIN QUARTERS</h3>
    <p class="small">${esc(name)} plays as ${esc(x85TeamName(row.from_team))}. ANSWER IN <b id="x85IncSec">${left()}</b></p>
    <label class="small">Your team</label>${x85TeamSel('x85IncTeam')}
    <div class="center"><button class="btn" data-act="x85Nope">DECLINE</button> <button class="btn" data-act="x85Yes">ACCEPT</button></div>`;
  document.body.appendChild(d);
  X85.incN = 0;
  X85.incTimer = setInterval(x85IncCheck, 1000);
}
// every second: count down, step aside for a game (it can come back after), and every 3 s check the row is still open
async function x85IncCheck() {
  const I = X85.inc; if (!I) return;
  const n = Math.max(0, Math.ceil((X85_TTL - (Date.now() - Date.parse(I.row.created_at))) / 1000)), el = $('#x85IncSec');
  if (el) el.textContent = n;
  if (n <= 0) { X85.seen[I.row.id] = true; return x85HideInc(); }
  if (x83Cur() === 'game') return x85HideInc();
  if (X85.incN++ % 3) return;
  try { const r = await x85Get(I.row.id); if (X85.inc === I && (!r || r.status !== 'sent')) { X85.seen[I.row.id] = true; x85HideInc(); } } catch (e) { }
}
async function x85IncTick() {
  try {
    if ($('#x85inc') || x83Cur() === 'game') return;
    if (await x84Ready() !== 'ok') return;
    const row = await x85Incoming(); if (!row || $('#x85inc') || x83Cur() === 'game') return;
    const p = await x17Api(`/rest/v1/profiles?user_id=eq.${row.from_id}&select=name`) || [];
    if ($('#x85inc') || x83Cur() === 'game') return;
    x85ShowInc(row, (p[0] && p[0].name) || 'A FRIEND');
  } catch (e) { }
}
async function x85Reply(accept) {
  const I = X85.inc; if (!I) return;
  const team = +($('#x85IncTeam') || {}).value || 0;
  X85.seen[I.row.id] = true; x85HideInc();
  try {
    if (!accept) return void await x85Answer(I.row.id, false);
    // both challenged each other: cancel mine first. If the friend already took mine, play that one (home)
    const o = X85.out;
    if (o && o.friend && o.friend.id === I.row.from_id) {
      x85StopWait();
      const gone = await x17Api(`/rest/v1/challenges?id=eq.${encodeURIComponent(o.id)}&status=eq.sent`, { method: 'PATCH', prefer: 'return=representation', body: { status: 'cancelled' } }).catch(() => [{}]) || [];
      if (!gone.length) { const mine = await x85Get(o.id); if (mine && mine.status === 'accepted') return x85OnMatch(mine, 'home', o.friend.name); }
    }
    const res = await x85Answer(I.row.id, true, team);
    if (!res) return x85Said("That challenge isn't there any more.");
    x85OnMatch(res, 'away', I.name);
  } catch (e) { if (accept) x85Said("Couldn't answer the challenge: " + e.message); }
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'x85Yes') x85Reply(true);
  else if (b.dataset.act === 'x85Nope') x85Reply(false);
});
X85.incPoll = setInterval(x85IncTick, 5000);
