// =====================================================================
// extras69: Phase B5, the Daily Challenge ritual
// - STREAK with a 7-day strip; one STREAK SHIELD per 7-day run covers a missed day
// - COPY RESULT: plain text, no emoji, never names the matchup
//   PIXEL GRIDIRON DAILY #214 W 24-21 | TD TD FG PUNT TO | STREAK 6
// - the first finished attempt each day is RANKED; later runs are PRACTICE
// - one seeded DAILY MODIFIER per day (SNOW GAME, BACKUP QB, NO TIMEOUTS, KICKER HURT, WINDY)
// - board posts fall back to this device when the online board is missing or refuses
// =====================================================================
'use strict';
const X69K = 'pixelGridiron.x69', X69_LOCAL = 'pixelGridiron.x69local';
const X69_EPOCH = Date.UTC(2026, 4, 11); // daily #1
let _x69 = null;
function x69Load() { if (!_x69) _x69 = Object.assign({ streak: 0, shields: 0, lastDay: null, days: [], tries: {} }, xLoad(X69K, {})); return _x69; }
function x69Store() { xSave(X69K, _x69); }
function x69Reset(st) { _x69 = Object.assign({ streak: 0, shields: 0, lastDay: null, days: [], tries: {} }, st || {}); return _x69; }
function x69DayNum(key) { const [y, m, d] = String(key).split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - X69_EPOCH) / 864e5) + 1; }
function x69Streak() { const S = x69Load(); return { streak: S.streak, shields: S.shields, lastDay: S.lastDay }; }
// a finished daily on `day`: grow, save with a shield, or restart the streak
function x69Mark(day) {
  const S = x69Load();
  if (S.lastDay === day) return x69Streak();
  const gap = S.lastDay ? x69DayNum(day) - x69DayNum(S.lastDay) : 99;
  if (gap === 1) S.streak++;
  else if (gap === 2 && S.shields > 0) { S.shields--; S.streak++; S.shieldUsed = day; }
  else S.streak = 1;
  if (S.streak > 0 && S.streak % 7 === 0) S.shields = Math.min(1, S.shields + 1);
  S.lastDay = day; S.days = (S.days || []).concat(day).slice(-30);
  x69Store();
  return x69Streak();
}
function x69Strip(today) {
  const S = x69Load(), set = new Set(S.days || []), n = x69DayNum(today), out = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(X69_EPOCH + (n - 1 - i) * 864e5).toISOString().slice(0, 10); out.push(set.has(d) ? '✓' : '·'); }
  return out.join(' ');
}

// ---------------------------------------------------------------------
// the daily modifier
// ---------------------------------------------------------------------
const X69_MODS = [
  { k: 'none', n: 'NO MODIFIER' },
  { k: 'snow', n: 'SNOW GAME' },
  { k: 'backup', n: 'BACKUP QB' },
  { k: 'noto', n: 'NO TIMEOUTS' },
  { k: 'kicker', n: 'KICKER HURT' },
  { k: 'wind', n: 'WINDY' },
];
function x69Mod(key) { const R = xSeedRng('pg-x69mod-' + key); R(); return X69_MODS[Math.floor(R() * X69_MODS.length)]; }
const _x69Spec = xDailySpec;
xDailySpec = function () {
  const D = _x69Spec.apply(this, arguments);
  try {
    const m = x69Mod(D.key); D.mod = m.k; D.modN = m.n;
    if (m.k === 'snow') D.wx = 'snow';
    if (m.k === 'wind') D.wx = 'wind';
  } catch (e) { }
  return D;
};
function x69ModOn(k) { return !!(M && M.opts && M.opts.daily && M.opts.daily.mod === k); }
const _x69A = A;
A = function (e, k) {
  const v = _x69A.apply(this, arguments);
  try {
    if (M && M.opts && M.opts.daily && e && e.team === M.T[userSide()]) {
      if (x69ModOn('backup') && e.pos === 'QB') return v - 8;
      if (x69ModOn('kicker') && (e.pos === 'K' || (e.p && e.p.pos === 'K')) && (k === 'kac' || k === 'kpw')) return v - 15;
    }
  } catch (er) { }
  return v;
};
const _x69Update = update;
update = function (dt) {
  const r = _x69Update.apply(this, arguments);
  try { if (x69ModOn('noto')) M.T[userSide()].to = 0; } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// drive log for the share card
// ---------------------------------------------------------------------
const _x69Poss = changePoss;
changePoss = function () {
  try {
    if (M && M.opts && M.opts.daily) {
      const us = userSide(), P = M.play;
      if (M.poss === us && !(P && (P.kick === 'kickoff' || P.kick === 'onside'))) {
        const pts = M.score[us] - (M.x69start == null ? 0 : M.x69start);
        const tag = pts >= 6 ? 'TD' : pts >= 3 ? 'FG' : P && P.kick === 'punt' ? 'PUNT' : P && P.turnover ? 'TO' : 'DOWNS';
        (M.x69drives || (M.x69drives = [])).push(tag);
      }
    }
  } catch (e) { }
  const r = _x69Poss.apply(this, arguments);
  try { if (M && M.opts && M.opts.daily && M.poss === userSide()) M.x69start = M.score[userSide()]; } catch (e) { }
  return r;
};
function x69Share(res) {
  const W = res.su > res.st ? 'W' : res.su < res.st ? 'L' : 'T';
  const drives = (res.drives && res.drives.length ? res.drives : ['-']).slice(0, 14).join(' ');
  return `PIXEL GRIDIRON DAILY #${x69DayNum(res.day)} ${W} ${res.su}-${res.st} | ${drives} | STREAK ${res.streak || 0}`;
}

// ---------------------------------------------------------------------
// posting: online when the board takes it, this device when it doesn't
// ---------------------------------------------------------------------
const X69_OFF = {};
function x69LocalRows(board) { return xLoad(X69_LOCAL, {})[board] || []; }
function x69SaveLocal(board, row) {
  const all = xLoad(X69_LOCAL, {}), list = all[board] || (all[board] = []);
  list.push(Object.assign({ at: Date.now() }, row)); list.sort((a, b) => (b.score || 0) - (a.score || 0)); all[board] = list.slice(0, 25);
  xSave(X69_LOCAL, all);
  (window._x69mem || (window._x69mem = {}))[board] = all[board];
}
async function x69Post(board, row) {
  try {
    if (!x17Cfg()) throw Object.assign(new Error('off'), { off: true });
    const s = await x17Fresh(); if (!s) throw Object.assign(new Error('signin'), { signin: true });
    if (board === 'daily') {
      await x17Submit({ day: row.day, score: row.score, won: !!row.won, goal: !!row.goal });
      const D = x17Day(); if (D && D.day === row.day) { D.posted = Math.max(D.posted, row.score); xSave(X17K.day, D); }
    } else if (board === 'arcade') { // one all-time best per player per mode
      const q = `?user_id=eq.${s.id}&mode=eq.${encodeURIComponent(row.mode)}`;
      const have = await x17Api('/rest/v1/arcade_scores' + q + '&select=score') || [];
      if (!have.length) await x17Api('/rest/v1/arcade_scores', { method: 'POST', body: { user_id: s.id, mode: row.mode, name: s.name, score: row.score }, prefer: 'return=minimal' });
      else if (row.score > have[0].score) await x17Api('/rest/v1/arcade_scores' + q, { method: 'PATCH', body: { name: s.name, score: row.score }, prefer: 'return=minimal' });
    } else await x17Api('/rest/v1/' + (board === 'weekly' ? 'weekly_scores' : board), { method: 'POST', body: Object.assign({ user_id: s.id, name: s.name }, row), prefer: 'return=minimal' });
    X69_OFF[board] = false;
    return 'online';
  } catch (e) {
    if (!e.signin) X69_OFF[board] = x69NotSetUp(e) ? true : 'net';
    try { x69SaveLocal(board, row); } catch (er) { }
    return 'local';
  }
}
// not set up: no config, or the server says the table is missing; anything else is a connection problem
function x69NotSetUp(e) { return !!(e && (e.off || e.status === 404 || /not set up|does not exist|could not find the table/i.test(e.message || ''))); }
function x69BoardHtml(board) {
  const rows = (window._x69mem && window._x69mem[board]) || x69LocalRows(board);
  const off = X69_OFF[board];
  const head = off === 'net' ? '<p class="warn">COULD NOT REACH THE ONLINE BOARD</p><p class="small muted">Your scores are kept on this device for now. Check your connection and try again.</p>'
    : off ? '<p class="warn">ONLINE BOARD NOT SET UP YET</p><p class="small muted">Your scores are kept on this device for now.</p>' : '';
  return `${head}<h3>THIS DEVICE</h3>${rows.length ? `<table class="tbl"><tr><th>#</th><th>DAY</th><th>SCORE</th></tr>${rows.slice(0, 10).map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.day || '')}</td><td>${(+r.score || 0).toLocaleString()}</td></tr>`).join('')}</table>` : '<p class="small muted">No scores on this device yet.</p>'}`;
}

// ---------------------------------------------------------------------
// finishing a daily: ranked or practice
// ---------------------------------------------------------------------
function x69Finish(res) {
  const S = x69Load(), n = (S.tries[res.day] || 0) + 1;
  S.tries[res.day] = n;
  for (const d in S.tries) if (x69DayNum(d) < x69DayNum(res.day) - 10) delete S.tries[d];
  const ranked = n === 1 && !res.archive;
  let st = x69Streak();
  if (ranked) st = x69Mark(res.day); else x69Store();
  const out = { ranked, practice: !ranked, streak: st.streak, share: x69Share(Object.assign({}, res, { streak: st.streak })) };
  if (ranked) out.post = x69Post('daily', { day: res.day, score: res.score || 0, won: res.su > res.st, goal: !!res.goal });
  return out;
}
const _x69Rec = xRecordGame;
xRecordGame = function () {
  const isDaily = !!(M && M.opts && M.opts.daily && !M._x69done);
  let before = null;
  if (isDaily) { try { before = x17Day(); } catch (e) { } window.x69Hold = true; }
  let r;
  try { r = _x69Rec.apply(this, arguments); } finally { window.x69Hold = false; }
  try {
    if (isDaily) {
      M._x69done = true;
      const us = userSide(), them = other(us), D = M.opts.daily;
      const res = { day: D.key, su: M.score[us], st: M.score[them], drives: M.x69drives || [], score: M.x17Score || 0, goal: false };
      try { const Ss = Object.values(M.stats).filter(s => s.p && M.pside[s.p.id] === us), sum = k => Ss.reduce((a, s) => a + (s[k] || 0), 0); res.goal = xDailyMet(D, res.su, res.st, sum); } catch (e) { }
      const out = x69Finish(res);
      M.x69out = out;
      if (out.practice && before) xSave(X17K.day, before); // a practice run never changes the ranked score
    }
  } catch (e) { console.warn('x69 finish', e); }
  return r;
};
// x17's own posting waits for x69 (the ranked attempt posts once, from x69Post)
const _x69PostBest = x17PostBest;
x17PostBest = function (quiet) { if (window.x69Hold) return Promise.resolve(); return _x69PostBest.apply(this, arguments); };

// ---------------------------------------------------------------------
// screens
// ---------------------------------------------------------------------
const _x69Modal = xDailyModal;
xDailyModal = function () {
  const r = _x69Modal.apply(this, arguments);
  try {
    const D = window._xDaily && window._xDaily.D, st = x69Streak(), today = D ? D.key : xToday();
    const tried = (x69Load().tries || {})[today] || 0;
    const h2 = document.querySelector('#modal h2');
    if (h2 && !document.querySelector('.x69bar')) h2.insertAdjacentHTML('afterend', `<div class="x69bar"><b>DAILY #${x69DayNum(today)}</b> · STREAK ${st.streak}${st.shields ? ' · SHIELD ×' + st.shields : ''}<br><span class="x69strip">${x69Strip(today)}</span>
      ${D && D.modN && D.mod !== 'none' ? `<p class="warn">TODAY'S MODIFIER: ${esc(D.modN)}</p>` : ''}
      <p class="small ${tried ? 'muted' : 'pos'}">${tried ? 'You already played your ranked attempt today. Another run is PRACTICE.' : 'Your first finished game today is your RANKED attempt.'}</p></div>`);
  } catch (e) { console.warn('x69 modal', e); }
  return r;
};
const _x69Final = GameUI.showFinal;
GameUI.showFinal = function () {
  _x69Final.apply(this, arguments);
  try {
    if (!M || !M.opts || !M.opts.daily || !M.x69out) return;
    const box = document.querySelector('#final .center'), out = M.x69out;
    if (box && !box.querySelector('[data-act="x69Copy"]')) box.insertAdjacentHTML('afterbegin', '<button class="btn" data-act="x69Copy">COPY RESULT</button>');
    const h = document.querySelector('#final h2');
    if (h && !document.querySelector('.x69res')) h.insertAdjacentHTML('afterend', `<p class="small center x69res">${out.practice ? 'PRACTICE RUN · not posted' : 'RANKED ATTEMPT'} · STREAK ${out.streak}</p><p class="small center muted x69share">${esc(out.share)}</p>`);
  } catch (e) { console.warn('x69 final', e); }
};
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('[data-act="x69Copy"]'); if (!b) return;
  e.stopPropagation();
  const txt = M && M.x69out ? M.x69out.share : '';
  try { navigator.clipboard.writeText(txt).then(() => toast('Result copied.'), () => toast(txt)); } catch (er) { toast(txt); }
}, true);
const _x69Board = x17Board;
x17Board = async function () {
  const r = await _x69Board.apply(this, arguments);
  try {
    const m = document.querySelector('#modal .mbox, #modal');
    const list = document.querySelector('#x17List');
    const html = `<div class="panel x69dev">${x69BoardHtml('daily')}</div>`;
    if (list && !document.querySelector('.x69dev')) list.insertAdjacentHTML('afterend', html);
    else if (m && !document.querySelector('.x69dev') && X69_OFF.daily) m.insertAdjacentHTML('beforeend', html);
  } catch (e) { }
  return r;
};
