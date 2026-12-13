// ===================== extras84: online head to head, part 1: friends =====================
// Signed-in players (the leaderboard account from extras17) get a public profile and a friend list.
// Everything goes through x17Api: the publishable key plus the player's own sign-in token.
// The tables and their row-level security rules are in ONLINE_SETUP.md ("Online head to head, part 1").
// Players who are not signed in send nothing.
'use strict';

const X84 = { ready: null, timer: null, beatTimer: null, tab: 'friends', list: [], found: null, msg: null, sure: null, settledAt: 0, noSettle: false, recTotal: { w: 0, l: 0, d: 0, dc: 0 } };
const X84_ONLINE_MS = 75000;
function x84Reset() { X84.ready = null; X84.settledAt = 0; X84.noSettle = false; }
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

// Matches with only one report settle lazily: the server turns them into a draw and charges a
// disconnect after ten minutes. Once a minute is plenty, and a project without the part-4 SQL
// (404 on the rpc) is remembered so the friends list never retries it.
async function x84Settle() {
  if (X84.noSettle) return;
  if (Date.now() - X84.settledAt < 60000) return;
  X84.settledAt = Date.now();
  try { await x17Api('/rest/v1/rpc/h2h_settle', { method: 'POST', body: {} }); }
  catch (e) { if (e && e.status === 404) X84.noSettle = true; }
}

async function x84Friends() {
  const s = await x84Me(); if (!s) return [];
  await x84Settle();
  const rows = await x17Api('/rest/v1/friends?select=a,b,status,requested_by') || [];
  if (!rows.length) { X84.recTotal = { w: 0, l: 0, d: 0, dc: 0 }; return []; }
  const other = r => r.a === s.id ? r.b : r.a;
  const ids = rows.map(other);
  const profs = await x17Api(`/rest/v1/profiles?user_id=in.(${ids.join(',')})&select=user_id,name,last_seen,state,version`) || [];
  let recs = [];
  if (!X84.noRec) {
    try { recs = await x17Api('/rest/v1/h2h_records?select=opp_id,w,l,d,disconnects') || []; }
    catch (e) { if (e && e.status === 404) X84.noRec = true; }
  }
  const R = {}; recs.forEach(r => { R[r.opp_id] = r; });
  X84.recTotal = { w: 0, l: 0, d: 0, dc: 0 };
  recs.forEach(r => {
    X84.recTotal.w += r.w || 0; X84.recTotal.l += r.l || 0; X84.recTotal.d += r.d || 0;
    X84.recTotal.dc += r.disconnects || 0;
  });
  const prof = {}; profs.forEach(p => { prof[p.user_id] = p; });
  const now = Date.now();
  const list = rows.map(r => {
    const id = other(r), p = prof[id] || {}, rec = R[id] || null;
    const status = r.status === 'accepted' ? 'friend' : r.requested_by === s.id ? 'outgoing' : 'incoming';
    const online = !!p.last_seen && now - Date.parse(p.last_seen) <= X84_ONLINE_MS;
    return { id, name: p.name || 'PLAYER', tag: x84Tag(id), status, online, state: online ? (p.state || 'menu') : '', version: p.version || '', rec };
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

// ---------------------------------------------------------------------
// the ONLINE HEAD TO HEAD button and pop-up
// ---------------------------------------------------------------------
function x84Button() {
  if (document.querySelector('#title [data-act="x84Open"]')) return;
  const two = document.querySelector('#title [data-act="x5Two"]'); if (!two) return;
  const row = document.createElement('div'); row.className = 'x84row';
  row.innerHTML = '<button class="btn" data-act="x84Open">ONLINE HEAD TO HEAD</button>';
  two.parentElement.after(row);
}
const _x84Screen = screen;
screen = function (id) {
  const r = _x84Screen.apply(this, arguments);
  if (id === 'title') { try { x84Button(); } catch (e) { } }
  return r;
};

function x84PopOpen() { return !!document.querySelector('#modal .x84pop'); }
function x84Stop() { if (X84.timer) { clearInterval(X84.timer); X84.timer = null; } }
function x84Shell(inner) { modal(`<div class="x84pop"><h2>ONLINE HEAD TO HEAD</h2>${inner}</div>`, true); }
const X84_CLOSE = '<div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>';

function x84ShowState(st) {
  if (st === 'signedout') return x84Shell(`<p>Sign in to play friends online. Use the same account as the leaderboard.</p>
    <div class="center"><button class="btn" data-act="x84SignIn">SIGN IN</button> <button class="btn" data-act="closeModal">CLOSE</button></div>`);
  if (st === 'error') return x84Shell(`<p class="neg">Couldn't reach online play. Check your connection and try again.</p>${X84_CLOSE}`);
  return x84Shell(`<p>Online play isn't set up yet.</p>${X84_CLOSE}`);
}

function x84RecText(t) {
  t = t || {};
  const dc = t.dc || 0;
  return `${t.w || 0}-${t.l || 0}-${t.d || 0} · ${dc} DISCONNECT${dc === 1 ? '' : 'S'}`;
}
function x84Row(f, btns) {
  const where = f.status !== 'friend' ? '' : f.state === 'game' ? 'IN A GAME' : f.online ? 'ONLINE' : 'OFFLINE';
  const dcn = f.rec ? (f.rec.disconnects || 0) : 0;
  const rec = f.rec ? `<small class="muted">${f.rec.w || 0}-${f.rec.l || 0}-${f.rec.d || 0}${dcn ? ` · ${dcn} DISCONNECT${dcn === 1 ? '' : 'S'}` : ''}</small>` : '';
  return `<tr><td><span class="x84dot ${f.online ? 'on' : ''}"></span>${esc(f.name)} <small class="muted">${f.tag}</small>${rec ? ' ' + rec : ''}</td><td class="small">${where}</td><td class="right">${btns}</td></tr>`;
}
function x84ChalBtn(f) {
  const c = typeof x85CanChallenge === 'function' ? x85CanChallenge(f) : { ok: false, why: '' };
  return `<button class="btn xs" data-act="x85Chal" data-id="${f.id}" ${c.ok ? '' : 'disabled'} title="${esc(c.why)}">CHALLENGE</button>`;
}
function x84Body() {
  const L = X84.list, tbl = rows => `<table class="tbl x84tbl">${rows}</table>`;
  if (X84.tab === 'requests') {
    const inc = L.filter(f => f.status === 'incoming'), out = L.filter(f => f.status === 'outgoing');
    if (!inc.length && !out.length) return '<p class="muted">No friend requests.</p>';
    return (inc.length ? `<p class="small"><b>ASKING TO BE YOUR FRIEND</b></p>` + tbl(inc.map(f => x84Row(f,
      `<button class="btn xs" data-act="x84Ok" data-id="${f.id}">ACCEPT</button> <button class="btn xs" data-act="x84No" data-id="${f.id}">DECLINE</button>`)).join('')) : '')
      + (out.length ? `<p class="small"><b>WAITING FOR AN ANSWER</b></p>` + tbl(out.map(f => x84Row(f,
        `<button class="btn xs" data-act="x84No" data-id="${f.id}">CANCEL</button>`)).join('')) : '');
  }
  if (X84.tab === 'add') {
    const res = X84.found ? (X84.found.length ? tbl(X84.found.map(f => `<tr><td>${esc(f.name)} <small class="muted">${f.tag}</small></td><td class="right"><button class="btn xs" data-act="x84Add" data-id="${f.id}">ADD</button></td></tr>`).join('')) : '') : '';
    return `<p class="small muted">Type a friend's leaderboard name exactly.</p>
      <div class="x84find"><input id="x84Name" maxlength="16" autocomplete="off"><button class="btn" data-act="x84Find">FIND</button></div>${res}`;
  }
  const fr = L.filter(f => f.status === 'friend');
  if (!fr.length) return '<p class="muted">No friends yet. Add one by their leaderboard name.</p>';
  return tbl(fr.map(f => x84Row(f, `${x84ChalBtn(f)} <button class="btn xs" data-act="x84Rm" data-id="${f.id}">${X84.sure === f.id ? 'SURE?' : 'REMOVE'}</button>`)).join(''));
}
function x84Paint(full) {
  if (!x84PopOpen()) return;
  const inc = X84.list.filter(f => f.status === 'incoming').length;
  const tab = (t, n) => `<button class="pchip ${X84.tab === t ? 'on' : ''}" data-act="x84Tab" data-t="${t}">${n}</button>`;
  $('#x84Tabs').innerHTML = tab('friends', 'FRIENDS') + tab('requests', inc ? `REQUESTS (${inc})` : 'REQUESTS') + tab('add', 'ADD FRIEND');
  $('#x84Msg').innerHTML = X84.msg ? `<p class="${X84.msg.bad ? 'neg' : 'pos'}">${esc(X84.msg.t)}</p>` : '';
  const recEl = $('#x84rec'); if (recEl && X84.recTotal) recEl.textContent = x84RecText(X84.recTotal);
  if (full || X84.tab !== 'add') $('#x84Body').innerHTML = x84Body(); // never wipe what's being typed
}

async function x84Open() {
  x84Stop(); X84.msg = null; X84.found = null; X84.sure = null;
  const st = await x84Ready();
  if (st !== 'ok') return x84ShowState(st);
  x84Beat();
  const s = await x84Me();
  x84Shell(`<p class="small">ONLINE · <b>${esc(s ? s.name : '')}</b> · RECORD <b id="x84rec">${x84RecText(X84.recTotal)}</b></p><div class="filters" id="x84Tabs"></div><div id="x84Msg"></div><div id="x84Body"><p class="muted">Loading...</p></div>${X84_CLOSE}`);
  try { X84.list = await x84Friends(); } catch (e) { X84.list = []; X84.msg = { t: "Couldn't load your friends: " + e.message, bad: true }; }
  x84Paint(true);
  x84Stop(); X84.timer = setInterval(x84Refresh, 5000); // a second open while this one waited must not leave two timers
}
async function x84Refresh() {
  if (!x84PopOpen()) return x84Stop();
  const st = await x84Ready();
  if (st !== 'ok') { x84Stop(); return x84ShowState(st); }
  try { X84.list = await x84Friends(); } catch (e) { return; }
  x84Paint(false);
}
async function x84Do(act, d) {
  try {
    if (act === 'x84Rm') {
      if (X84.sure !== d.id) { X84.sure = d.id; return x84Paint(true); }
      X84.sure = null; await x84Remove(d.id);
    } else if (act === 'x84No') await x84Remove(d.id);
    else if (act === 'x84Ok') { await x84Accept(d.id); X84.msg = { t: "You're now friends." }; }
    else if (act === 'x84Find') {
      const name = ($('#x84Name') || {}).value || '';
      X84.found = await x84Find(name);
      X84.msg = X84.found.length ? null : { t: 'No player with that name.', bad: true };
      const keep = name; x84Paint(true); if ($('#x84Name')) $('#x84Name').value = keep;
      return;
    } else if (act === 'x84Add') {
      const r = await x84Request(d.id);
      X84.msg = r === 'sent' ? { t: 'Request sent.' } : r === 'accepted' ? { t: "You're now friends." } : { t: 'Already a friend or already asked.', bad: true };
      X84.found = null;
    }
    X84.list = await x84Friends(); x84Paint(true);
  } catch (e) { X84.msg = { t: 'Something went wrong: ' + e.message, bad: true }; x84Paint(true); }
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return;
  const act = b.dataset.act;
  if (act === 'x84Open') return void x84Open();
  if (act === 'x84SignIn') { closeModal(); return void x17Board(); }
  if (act === 'x84Tab') { X84.tab = b.dataset.t; X84.msg = null; X84.sure = null; return x84Paint(true); }
  if (['x84Rm', 'x84No', 'x84Ok', 'x84Find', 'x84Add'].includes(act)) x84Do(act, b.dataset);
});
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target && ev.target.id === 'x84Name') { ev.preventDefault(); x84Do('x84Find', {}); } });

x84Button();
X84.beatTimer = setInterval(x84Beat, 30000);
x84Beat();
