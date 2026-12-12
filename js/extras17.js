// ===================== extras17: online daily-challenge leaderboard =====================
// Players make an account with an email and a password, then post their daily challenge score.
// Accounts and scores live in a Supabase project (see ONLINE_SETUP.md and js/online-config.js).
// Supabase Auth stores and checks passwords; this file never keeps a password, only the session tokens.
'use strict';

const X17K = { sess: 'pixelGridiron.x17sess', day: 'pixelGridiron.x17day' };
function x17Cfg() { const c = window.PG_ONLINE || {}; return c.url && c.anonKey ? { url: String(c.url).replace(/\/+$/, ''), key: c.anonKey } : null; }
function x17Sess() { return xLoad(X17K.sess, null); }
function x17SetSess(s) { if (s) xSave(X17K.sess, s); else { try { localStorage.removeItem(X17K.sess); } catch (e) { } } }
async function x17Api(path, { method = 'GET', body, auth = true, prefer } = {}) {
  const C = x17Cfg(); if (!C) throw new Error('The leaderboard is not set up.');
  // the project key goes in apikey; Authorization carries only a signed-in player's token
  // (works with both the legacy "anon" key and the newer "publishable" keys)
  const h = { apikey: C.key, 'Content-Type': 'application/json' };
  const tok = auth === true ? ((await x17Fresh()) || {}).access_token : typeof auth === 'string' ? auth : null;
  if (tok) h.Authorization = 'Bearer ' + tok;
  if (prefer) h.Prefer = prefer;
  const r = await fetch(C.url + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { }
  if (!r.ok) throw Object.assign(new Error((j && (j.msg || j.error_description || j.message || j.error)) || ('Request failed (' + r.status + ')')), { status: r.status });
  return j;
}
function x17Keep(j) {
  if (!j || !j.access_token) return null;
  const u = j.user || {};
  const s = { access_token: j.access_token, refresh_token: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, id: u.id, email: u.email, name: (u.user_metadata && u.user_metadata.name) || (u.email || '').split('@')[0] };
  x17SetSess(s); return s;
}
async function x17Fresh() {
  const s = x17Sess(); if (!s) return null;
  if (Date.now() < s.exp - 60000) return s;
  try { return x17Keep(await x17Api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh_token }, auth: false })); }
  catch (e) { if (e && (e.status === 400 || e.status === 401)) x17SetSess(null); return null; } // offline: keep the session and try again later
}
const X17_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const X17_NAME = /^[A-Za-z0-9 _-]{2,16}$/;
async function x17SignUp(email, pw, name) {
  if (!X17_EMAIL.test(email)) throw new Error('Enter a valid email address.');
  if (pw.length < 8) throw new Error('Use a password of at least 8 characters.');
  if (!X17_NAME.test(name)) throw new Error('Leaderboard name: 2-16 letters, numbers, spaces, - or _.');
  const j = await x17Api('/auth/v1/signup', { method: 'POST', body: { email, password: pw, data: { name } }, auth: false });
  return x17Keep(j); // null when the project asks people to confirm their email first
}
async function x17SignIn(email, pw) {
  if (!X17_EMAIL.test(email) || !pw) throw new Error('Enter your email and password.');
  return x17Keep(await x17Api('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password: pw }, auth: false }));
}
async function x17SignOut() { try { await x17Api('/auth/v1/logout', { method: 'POST' }); } catch (e) { } x17SetSess(null); }
async function x17Forgot(email) {
  if (!X17_EMAIL.test(email)) throw new Error('Enter your email address first.');
  await x17Api('/auth/v1/recover', { method: 'POST', body: { email }, auth: false });
}
async function x17Top(day) { return await x17Api(`/rest/v1/daily_scores?day=eq.${encodeURIComponent(day)}&select=name,score,won,goal,user_id&order=score.desc&limit=25`, { auth: false }) || []; }
async function x17Submit(rec) {
  const s = await x17Fresh(); if (!s) throw new Error('Sign in to post your score.');
  const q = `?user_id=eq.${s.id}&day=eq.${encodeURIComponent(rec.day)}`;
  const mine = await x17Api('/rest/v1/daily_scores' + q + '&select=score');
  const row = { day: rec.day, name: s.name, score: rec.score, won: rec.won, goal: rec.goal };
  if (!mine || !mine.length) await x17Api('/rest/v1/daily_scores', { method: 'POST', body: Object.assign({ user_id: s.id }, row), prefer: 'return=minimal' });
  else if (rec.score > mine[0].score) await x17Api('/rest/v1/daily_scores' + q, { method: 'PATCH', body: row, prefer: 'return=minimal' });
  else return false;
  return true;
}

// ---------- today's score, from the daily challenge ----------
// win 1000 · goal met 500 · 20 a point of margin · 1 a yard · 50 a touchdown (never below 0)
function x17Score(su, st, sum, goal) {
  return Math.max(0, (su > st ? 1000 : 0) + (goal ? 500 : 0) + (su - st) * 20 + sum('pyds') + sum('rush') + (sum('ptd') + sum('rutd')) * 50);
}
function x17Day() { return xLoad(X17K.day, null); }
const _x17Rec = xRecordGame;
xRecordGame = function () {
  const r = _x17Rec.apply(this, arguments);
  try {
    if (M && M.opts.daily) {
      const us = userSide(), them = other(us), su = M.score[us], st = M.score[them];
      const S = Object.values(M.stats).filter(s => s.p && M.pside[s.p.id] === us), sum = k => S.reduce((a, s) => a + (s[k] || 0), 0);
      const goal = xDailyMet(M.opts.daily, su, st, sum), score = x17Score(su, st, sum, goal), day = M.opts.daily.key;
      let D = x17Day(); if (!D || D.day !== day) D = { day, best: -1, posted: -1 };
      if (score > D.best) Object.assign(D, { best: score, won: su > st, goal });
      xSave(X17K.day, D);
      M.x17Score = score;
      setTimeout(() => { try { toast(`DAILY SCORE: ${score.toLocaleString()}${score >= D.best ? ' (TODAY\'S BEST)' : ''}`); } catch (e) { } }, 1400);
      if (x17Cfg() && x17Sess() && D.best > D.posted) x17PostBest(true);
    }
  } catch (e) { console.warn(e); }
  return r;
};
async function x17PostBest(quiet) {
  const D = x17Day(); if (!D || D.best < 0) return;
  try {
    const ok = await x17Submit({ day: D.day, score: D.best, won: !!D.won, goal: !!D.goal });
    D.posted = Math.max(D.posted, D.best); xSave(X17K.day, D);
    if (!quiet || ok) toast(ok ? `Posted ${D.best.toLocaleString()} to the leaderboard!` : 'Your posted score is already higher.');
  } catch (e) { if (!quiet) toast(e.message, true); }
}

// ---------- the leaderboard screen ----------
let X17_TAB = 'in';
async function x17Board(msg) {
  const C = x17Cfg(), day = (typeof xToday === 'function' ? xToday() : new Date().toISOString().slice(0, 10));
  const D = x17Day(), mine = D && D.day === day && D.best >= 0 ? D : null;
  const local = `<p class="small">TODAY (${esc(day)}): ${mine ? `your best is <b>${mine.best.toLocaleString()}</b>${mine.goal ? ' · goal met' : ''}` : 'you haven\'t played the daily challenge yet.'} <button class="btn xs" data-act="x17Daily">PLAY TODAY'S CHALLENGE</button></p>
    <p class="small muted">Score: 1,000 for a win, 500 for meeting the goal, 20 per point of margin, 1 per yard, 50 per touchdown.</p>`;
  if (!C) {
    modal(`<h2>🌐 LEADERBOARD</h2>${local}<p class="warn">The online leaderboard isn't connected yet.</p><p class="small muted">Whoever runs this copy of the game can turn it on by following ONLINE_SETUP.md (a free Supabase project, about 10 minutes).</p>
      <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
    return;
  }
  const s = await x17Fresh();
  let acct;
  if (s) {
    acct = `<p class="small">Signed in as <b>${esc(s.name)}</b> <span class="muted">(${esc(s.email || '')})</span> <button class="btn xs" data-act="x17Out">SIGN OUT</button>
      ${mine && mine.best > (mine.posted || -1) ? ` <button class="btn xs" data-act="x17Post">POST MY ${mine.best.toLocaleString()}</button>` : ''}</p>`;
  } else {
    const up = X17_TAB === 'up';
    acct = `<div class="panel x17acct"><div class="filters"><button class="pchip ${up ? '' : 'on'}" data-act="x17Tab" data-t="in">SIGN IN</button><button class="pchip ${up ? 'on' : ''}" data-act="x17Tab" data-t="up">CREATE ACCOUNT</button></div>
      <form id="x17Form" autocomplete="on" onsubmit="return false">
      <label>Email</label><input id="x17Email" type="email" autocomplete="email" maxlength="120">
      <label>Password${up ? ' (8+ characters)' : ''}</label><input id="x17Pw" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" maxlength="72">
      ${up ? '<label>Leaderboard name (shown to everyone; your email is never shown)</label><input id="x17Name" maxlength="16" autocomplete="nickname">' : ''}
      <div class="center"><button class="btn" data-act="${up ? 'x17Up' : 'x17In'}">${up ? 'CREATE ACCOUNT' : 'SIGN IN'}</button>${up ? '' : ' <button class="btn xs" data-act="x17Forgot">FORGOT PASSWORD?</button>'}</div></form></div>`;
  }
  modal(`<h2>🌐 LEADERBOARD · ${esc(day)}</h2>${msg ? `<p class="${msg.bad ? 'neg' : 'pos'}">${esc(msg.t)}</p>` : ''}${local}${acct}<div id="x17List"><p class="muted">Loading today's scores...</p></div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
  try {
    const rows = await x17Top(day), el = $('#x17List'); if (!el) return;
    el.innerHTML = rows.length ? `<table class="tbl"><tr><th>#</th><th>PLAYER</th><th>SCORE</th><th></th></tr>${rows.map((r, i) => `<tr class="${s && r.user_id === s.id ? 'me' : ''}"><td>${i + 1}</td><td>${esc(r.name)}</td><td><b>${(+r.score).toLocaleString()}</b></td><td class="small">${r.won ? 'W' : 'L'}${r.goal ? ' · GOAL' : ''}</td></tr>`).join('')}</table>` : '<p class="muted">No scores yet today. Be the first!</p>';
  } catch (e) { const el = $('#x17List'); if (el) el.innerHTML = `<p class="neg">Couldn't load the leaderboard: ${esc(e.message)}</p>`; }
}
async function x17Do(fn) {
  const v = id => ($('#' + id) || {}).value || '';
  try {
    if (fn === 'in') { await x17SignIn(v('x17Email').trim(), v('x17Pw')); const D = x17Day(); if (D && D.best > D.posted) await x17PostBest(true); return x17Board({ t: 'Signed in.' }); }
    if (fn === 'up') {
      const s = await x17SignUp(v('x17Email').trim(), v('x17Pw'), v('x17Name').trim());
      if (!s) { X17_TAB = 'in'; return x17Board({ t: 'Account created. Check your email for a confirmation link, then sign in.' }); }
      const D = x17Day(); if (D && D.best > D.posted) await x17PostBest(true);
      return x17Board({ t: 'Account created. You\'re signed in.' });
    }
    if (fn === 'forgot') { await x17Forgot(v('x17Email').trim()); return x17Board({ t: 'If that email has an account, a password reset link is on its way.' }); }
  } catch (e) { return x17Board({ t: e.message, bad: true }); }
}

// links from Supabase emails come back to the game with a session in the URL:
// a confirmation link signs the player in; a password-reset link asks for a new password
async function x17FromLink() {
  const h = location.hash || ''; if (!/access_token=/.test(h) || !x17Cfg()) return;
  const q = new URLSearchParams(h.slice(1)), tok = q.get('access_token'), type = q.get('type');
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
  try {
    const u = await x17Api('/auth/v1/user', { auth: tok });
    x17Keep({ access_token: tok, refresh_token: q.get('refresh_token'), expires_in: +q.get('expires_in') || 3600, user: u });
    if (type === 'recovery') {
      modal(`<h2>SET A NEW PASSWORD</h2><div class="x17acct"><form onsubmit="return false"><label>New password (8+ characters)</label><input id="x17New" type="password" autocomplete="new-password" maxlength="72">
        <div class="center"><button class="btn" data-act="x17SetPw">SAVE PASSWORD</button></div></form></div>`);
    } else x17Board({ t: 'Email confirmed. You\'re signed in.' });
  } catch (e) { setTimeout(() => toast('That link has expired. Ask for a new one from the leaderboard.', true), 800); }
}
async function x17SetPw() {
  const pw = ($('#x17New') || {}).value || '';
  if (pw.length < 8) return toast('Use at least 8 characters.', true);
  try { await x17Api('/auth/v1/user', { method: 'PUT', body: { password: pw } }); x17Board({ t: 'Password changed. You\'re signed in.' }); }
  catch (e) { toast(e.message, true); }
}
setTimeout(x17FromLink, 600);

// the daily challenge screen links to the leaderboard
const _x17DailyM = xDailyModal;
xDailyModal = function () {
  _x17DailyM.apply(this, arguments);
  const c = $('#modal .center'); if (c) c.insertAdjacentHTML('beforeend', ' <button class="btn" data-act="x17Board">🌐 LEADERBOARD</button>');
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset, acts = {
    x17Board: () => x17Board(), x17Tab: () => { X17_TAB = d.t; x17Board(); },
    x17In: () => x17Do('in'), x17Up: () => x17Do('up'), x17Forgot: () => x17Do('forgot'),
    x17Out: async () => { await x17SignOut(); x17Board({ t: 'Signed out.' }); },
    x17Post: async () => { await x17PostBest(false); x17Board(); },
    x17Daily: () => xDailyModal(), x17SetPw: () => x17SetPw(),
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { SFX.init(); SFX.click(); } catch (e) { } acts[d.act](); }
}, true);
(function () { const st = document.createElement('style'); st.textContent = '.x17acct input{width:100%;box-sizing:border-box}.x17acct form{margin:0}tr.me td{color:#ffd000}'; document.head.appendChild(st); })();
