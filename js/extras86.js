// ===================== extras86: online head to head, part 3: the link =====================
// One direct WebRTC data channel between two friends, signalled through the challenge row.
// If a direct connection cannot be made, both sides fall back to a private Supabase Realtime
// channel for that one match. ?h2hlocal=1 (development only) uses BroadcastChannel between tabs.
'use strict';

const X86_STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
const X86_DIRECT_MS = 15000, X86_POLL_MS = 1000, X86_GATHER_MS = 3000;

function x86Local() {
  try { return new URLSearchParams(location.search).has('h2hlocal'); } catch (e) { return false; }
}
function x86Sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// One queue-backed link shape for all three transports.
function x86Link(kind, sendRaw, closeRaw) {
  const L = { kind, onmsg: null, onclose: null, _q: [], _dead: false };
  L._recv = m => {
    if (L._dead) return;
    if (!L.onmsg) { L._q.push(m); return; }
    try { L.onmsg(m); } catch (e) { console.warn(e); }
  };
  L._setHandler = fn => { L.onmsg = fn; const q = L._q.splice(0); q.forEach(m => L._recv(m)); };
  L.send = o => { if (!L._dead) { try { sendRaw(o); } catch (e) { } } };
  L.close = () => { if (L._dead) return; L._dead = true; try { closeRaw(); } catch (e) { } };
  return L;
}

// The challenge row: normal Supabase, or a shared localStorage row for two local tabs.
function x86LocalRow(id) {
  const k = 'pg_x86row_' + id;
  try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; }
}
function x86LocalPatch(id, body) {
  const k = 'pg_x86row_' + id, row = x86LocalRow(id) || { id };
  Object.assign(row, body);
  try { localStorage.setItem(k, JSON.stringify(row)); } catch (e) { }
  return row;
}
async function x86Row(id) {
  if (x86Local()) return x86LocalRow(id);
  const rows = await x17Api(`/rest/v1/challenges?id=eq.${encodeURIComponent(id)}&select=*`) || [];
  return rows[0] || null;
}
async function x86Patch(id, body) {
  if (x86Local()) return x86LocalPatch(id, body);
  const rows = await x17Api(`/rest/v1/challenges?id=eq.${encodeURIComponent(id)}&status=in.(accepted,started)`,
    { method: 'PATCH', prefer: 'return=representation', body }) || [];
  return rows[0] || null;
}

function x86Gather(pc) {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise(res => {
    let done = false;
    const fin = () => { if (done) return; done = true; clearTimeout(t); try { pc.removeEventListener('icegatheringstatechange', chk); } catch (e) { } res(); };
    const chk = () => { if (pc.iceGatheringState === 'complete') fin(); };
    const t = setTimeout(fin, X86_GATHER_MS);
    try { pc.addEventListener('icegatheringstatechange', chk); } catch (e) { fin(); }
  });
}
function x86WaitOpen(dc, ms) {
  if (dc.readyState === 'open') return Promise.resolve();
  return new Promise((res, rej) => {
    let done = false;
    const fin = e => { if (done) return; done = true; clearTimeout(t); if (e === 'open') res(); else rej(new Error('The direct connection closed.')); };
    const t = setTimeout(() => fin('timeout'), ms);
    dc.addEventListener('open', () => fin('open'));
    dc.addEventListener('close', () => fin('close'));
    dc.addEventListener('error', () => fin('error'));
  });
}
function x86Cancelled(row, name) {
  return row && ['cancelled', 'declined', 'expired'].includes(row.status)
    ? new Error(`${name || 'Your friend'} cancelled the challenge.`) : null;
}

// Direct peer-to-peer: non-trickle SDP written to the row by each side.
async function x86Direct(row, role, onStatus, name, opts) {
  const pc = new RTCPeerConnection({ iceServers: X86_STUN });
  let dc = null, open = null, offerUsed = null;
  const failed = () => { try { pc.close(); } catch (e) { } };
  try {
    if (role === 'ref') {
      dc = pc.createDataChannel('pg', { ordered: true });
      open = x86WaitOpen(dc, X86_DIRECT_MS);
      await pc.setLocalDescription(await pc.createOffer());
      await x86Gather(pc);
      await x86Patch(row.id, { offer: JSON.stringify(pc.localDescription) });
      const t0 = Date.now();
      let ans = null;
      while (Date.now() - t0 < X86_DIRECT_MS) {
        const r = await x86Row(row.id);
        const bad = x86Cancelled(r, name); if (bad) throw bad;
        if (r && r.answer && (!(opts && opts.lastAnswer) || r.answer !== opts.lastAnswer)) { ans = r.answer; break; }
        if (r && r.answer_ice && r.answer_ice.fallback) throw new Error('fallback');
        await x86Sleep(X86_POLL_MS);
      }
      if (!ans) throw new Error('fallback');
      await pc.setRemoteDescription(JSON.parse(ans));
      await open;
      await x86Patch(row.id, { status: 'started' });
    } else {
      const t0 = Date.now();
      let offer = null;
      while (Date.now() - t0 < X86_DIRECT_MS) {
        const r = await x86Row(row.id);
        const bad = x86Cancelled(r, name); if (bad) throw bad;
        if (r && r.offer && (!(opts && opts.lastOffer) || r.offer !== opts.lastOffer)) { offer = r.offer; break; }
        if (r && r.offer_ice && r.offer_ice.fallback) throw new Error('fallback');
        await x86Sleep(X86_POLL_MS);
      }
      if (!offer) throw new Error('fallback');
      offerUsed = offer;
      let dcResolve = null;
      const dcPromise = new Promise(res => { dcResolve = res; });
      pc.ondatachannel = ev => { if (dcResolve) dcResolve(ev.channel); };
      await pc.setRemoteDescription(JSON.parse(offer));
      await pc.setLocalDescription(await pc.createAnswer());
      await x86Gather(pc);
      await x86Patch(row.id, { answer: JSON.stringify(pc.localDescription) });
      dc = await Promise.race([dcPromise, x86Sleep(10000).then(() => null)]);
      if (!dc) throw new Error('fallback');
      open = x86WaitOpen(dc, X86_DIRECT_MS);
      await open;
      try { await x86Patch(row.id, { status: 'started' }); } catch (e) { }
    }
    const L = x86Link('direct', o => dc.readyState === 'open' && dc.send(JSON.stringify(o)), () => { failed(); });
    L.offer = offerUsed;
    dc.onmessage = ev => { try { L._recv(JSON.parse(ev.data)); } catch (e) { } };
    dc.onclose = () => { L._dead = true; if (L.onclose) L.onclose(); };
    dc.onerror = () => { L._dead = true; if (L.onclose) L.onclose(); };
    return L;
  } catch (e) {
    failed();
    throw e;
  }
}

// Supabase Realtime broadcast fallback (Phoenix v1 JSON over a plain WebSocket).
async function x86Relay(row, role, onStatus, name) {
  const C = x17Cfg(); if (!C) throw new Error('Online play is not set up.');
  const s = await x84Me(); if (!s) throw new Error('Sign in first.');
  const topic = `realtime:h2h-${row.id}`;
  const url = C.url.replace(/^http/, 'ws') + `/realtime/v1/websocket?apikey=${encodeURIComponent(C.key)}&vsn=1.0.0`;
  const ws = new WebSocket(url);
  let ref = 1, joined = false, dead = false, hb = null;
  const L = x86Link('relay', o => {
    if (ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ topic, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: o }, ref: String(++ref) }));
  }, () => { dead = true; clearInterval(hb); try { ws.close(); } catch (e) { } });
  const done = new Promise((resolve, reject) => {
    let joinRef = '';
    const t = setTimeout(() => { if (!joined) { try { ws.close(); } catch (e) { } reject(new Error('fallback')); } }, 8000);
    ws.onopen = () => {
      joinRef = String(++ref);
      ws.send(JSON.stringify({ topic, event: 'phx_join', payload: { config: { broadcast: { self: false }, private: true, presence: { key: s.id } }, access_token: s.access_token }, ref: joinRef }));
    };
    ws.onmessage = ev => {
      let m = null; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.event === 'phx_reply' && m.ref === joinRef && m.payload && m.payload.status === 'ok') {
        if (!joined) { joined = true; clearTimeout(t); resolve(); }
        return;
      }
      if (m.event === 'phx_error' || m.event === 'phx_close') { if (L.onclose) L.onclose(); return; }
      if (m.event === 'broadcast') {
        const p = m.payload || {};
        if (p.event === 'm' || p.event === 'message') L._recv(p.payload);
        return;
      }
      if (m.topic === topic && m.event === 'm') L._recv(m.payload);
    };
    ws.onclose = () => { if (!joined) { clearTimeout(t); reject(new Error('fallback')); } else if (!dead) { dead = true; if (L.onclose) L.onclose(); } };
    ws.onerror = () => { };
  });
  try { await done; } catch (e) { try { ws.close(); } catch (er) { } throw e; }
  hb = setInterval(() => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) })); }, 25000);
  L._dead = false;
  return L;
}

// Development transport: two tabs on the same browser.
function x86LocalLink(row, role) {
  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('pg-h2h-' + row.id) : null;
  if (!bc) throw new Error('This browser cannot open a local test link.');
  const L = x86Link('local', o => bc.postMessage({ role, o }), () => { try { bc.close(); } catch (e) { } });
  bc.onmessage = ev => { if (!ev.data || ev.data.role === role) return; L._recv(ev.data.o); };
  L._bc = bc;
  return L;
}

// x86Connect(row, 'ref'|'guest', onStatus) -> Link, or throws with a player-readable message.
async function x86Connect(row, role, onStatus, opts) {
  const say = onStatus || (() => { });
  const name = (opts && opts.name) || 'Your friend';
  say('CONNECTING...');
  if (x86Local()) return x86LocalLink(row, role);
  try {
    return await x86Direct(row, role, say, name, opts);
  } catch (e) {
    if (/cancelled/.test(e.message)) throw e;
    if (!x17Cfg()) throw e; // no fallback configured: report the real direct-connection error
    if (role === 'ref') { try { await x86Patch(row.id, { offer_ice: { fallback: true } }); } catch (er) { } }
    else { try { await x86Patch(row.id, { answer_ice: { fallback: true } }); } catch (er) { } }
    say('SLOW CONNECTION MODE');
    try { return await x86Relay(row, role, say, name); }
    catch (er) { throw new Error("Couldn't connect. Try again in a minute."); }
  }
}
