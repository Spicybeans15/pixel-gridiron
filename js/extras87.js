// ===================== extras87: online head to head, part 3: the live match =====================
// Both games run the same deterministic simulation (seeded rnd, fixed 60 Hz steps). The
// challenger is the referee: it sends every input and every match step to the friend. The friend
// sends only its own inputs. This keeps the two pictures identical without streaming the field.
'use strict';

const X87 = {
  role: null, side: null, seed: 0, row: null, link: null, oppName: 'YOUR FRIEND',
  tick: 0, started: false, paused: false, lost: false, ended: false, inStart: false,
  q: [], picks: { home: null, away: null }, queued: false, cmd: null, log: [],
  acc: 0, last: 0, gen: 0, pickDeadline: 0, pauseLeft: 0, pauseTimer: null,
  waitTimer: null, hostTimer: null, lastOffer: null,
};
const X87_PICK_MS = 25000;
const X87_KEYS = {
  ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  ' ': 'act', Enter: 'act', z: 'sprint', Z: 'sprint', Shift: 'spin', f: 'move', F: 'move',
  h: 'h', H: 'h', v: 'v', V: 'v', x: 'x', X: 'x',
  '1': 't1', '2': 't2', '3': 't3', '4': 't4', '5': 't5',
};

function x87Rng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
function x87TeamPack(team) { return JSON.parse(JSON.stringify(team)); }
function x87TeamUnpack(obj) { return JSON.parse(JSON.stringify(obj)); }
function x87SideName() { return M && X87.side ? M.T[X87.side].team.abbr : ''; }
function x87OppSide() { return X87.side === 'home' ? 'away' : 'home'; }

// ---------------------------------------------------------------- starting the match
async function x87Begin(row, side, oppName, link) {
  x87End();
  try { stopMatch(); } catch (e) { }
  M = null;
  X87.row = row; X87.side = side; X87.role = side === 'home' ? 'ref' : 'guest'; X87.oppName = oppName || 'YOUR FRIEND';
  X87.link = link; X87.pauseCount = { home: 0, away: 0 }; X87.result = null; X87.ended = false; X87.lost = false; X87.paused = false;
  X87.lastOffer = null; X87.lastAnswer = null;
  link._setHandler(x87OnMsg); link.onclose = x87LinkLost;
  x87StartPing();
  if (X87.role === 'ref') {
    const teams = xExTeams();
    let home = teams[row.from_team] || teams[0];
    let away = teams[row.to_team] || teams[1];
    if (home === away) away = teams.find(t => t !== home) || teams[1];
    X87.seed = (Math.random() * 0x7fffffff) | 0;
    X87.home = home; X87.away = away;
    X87.hello = { t: 'hello', seed: X87.seed, qlen: row.qlen, home: x87TeamPack(home), away: x87TeamPack(away), from: row.from_id, to: row.to_id };
    link.send(X87.hello);
    if (X87.helloTimer) clearInterval(X87.helloTimer);
    X87.helloTimer = setInterval(() => { if (!M && X87.link && !X87.ended) { try { X87.link.send(X87.hello); } catch (e) { } } else { clearInterval(X87.helloTimer); X87.helloTimer = null; } }, 1000);
    x87Connecting('WAITING FOR ' + X87.oppName + '...');
  } else {
    x86Row(row.id).then(r => { if (r && r.offer) X87.lastOffer = r.offer; }).catch(() => { });
    link.send({ t: 'hi' });
    x87Connecting('CONNECTING...');
  }
}

function x87Connecting(txt) {
  modal(`<div class="x85pop x87conn"><h2>ONLINE GAME</h2><p>${esc(txt)}</p><p class="small muted">A direct connection lets each player's browser see the other's IP address. You only ever connect to accepted friends.</p>
    <div class="center"><button class="btn" data-act="x87Cancel">CANCEL</button></div></div>`, true);
}

function x87StartLocal(home, away, qlen) {
  X87.inStart = true;
  X87.simRng = x87Rng(X87.seed);
  rnd = X87.simRng;
  try {
    startMatch({ home, away, userSide: 'home', qlen, difficulty: 0, exhibition: true, two: true, light: 'night', x68blind: false,
      homeOff: home.offPB, homeDef: home.defPB, awayOff: away.offPB, awayDef: away.defPB, onEnd: () => { } });
  } finally { X87.inStart = false; rnd = Math.random; }
  if (M) { M.x87 = X87; M._loop = true; }
  X87.tick = 0; X87.picks = { home: null, away: null }; X87.queued = false; X87.cmd = null; X87.log = [];
}

const _x87Loop = loopStart;
loopStart = function () {
  if (X87.inStart) { if (M) M._loop = true; return; }
  return _x87Loop.apply(this, arguments);
};

function x87StartHostLoop() {
  if (!M || !M.x87) return;
  X87.started = true; X87.last = 0; X87.acc = 0;
  const gen = ++X87.gen;
  const frame = ts => {
    if (!M || !M.x87 || X87.ended || gen !== X87.gen) return;
    const now = ts / 1000;
    let dt = X87.last ? Math.min(0.1, now - X87.last) : DT; X87.last = now;
    if (X87.started && !X87.paused && !X87.lost) {
      X87.acc += dt;
      let n = 0;
      while (X87.acc >= DT && n < 6) { try { x87HostTick(); } catch (e) { console.warn(e); } X87.acc -= DT; n++; }
      if (M.phase === 'playcall') x87PickClock();
    }
    try { M._rdt = dt; renderMatch(document.getElementById('cv').getContext('2d')); GameUI.hud(); } catch (e) { }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
function x87StartGuestLoop() {
  if (!M || !M.x87) return;
  X87.started = true;
  const gen = ++X87.gen;
  const frame = ts => {
    if (!M || !M.x87 || X87.ended || gen !== X87.gen) return;
    let restore = () => { };
    try {
      restore = x87Interpolate(ts);
      M._rdt = 1 / 60;
      renderMatch(document.getElementById('cv').getContext('2d'));
    } catch (e) { }
    finally { try { restore(); } catch (e) { } }
    try {
      GameUI.hud();
      if (M.phase === 'playcall') x87PaintPickClock();
    } catch (e) { }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function x87StartPing() {
  if (X87.pingTimer) clearInterval(X87.pingTimer);
  X87.lastRecv = Date.now();
  X87.pingTimer = setInterval(() => {
    if (X87.ended || !X87.link) return;
    if (Date.now() - (X87.lastRecv || 0) > 5000) { x87LinkLost(); return; }
    try { X87.link.send({ t: 'ping', n: X87.tick }); } catch (e) { }
  }, 1000);
}

// ---------------------------------------------------------------- message pump
function x87OnMsg(m) {
  if (!m || !m.t || X87.ended) return;
  X87.lastRecv = Date.now();
  if (m.t === 'ping') { try { X87.link.send({ t: 'pong', n: m.n }); } catch (e) { } return; }
  if (m.t === 'pong') return;
  if (m.t === 'hello' && X87.role === 'guest' && !M) {
    X87.seed = m.seed;
    x87StartLocal(x87TeamUnpack(m.home), x87TeamUnpack(m.away), m.qlen);
    X87.link.send({ t: 'ready' });
    return;
  }
  if (m.t === 'hi' && X87.role === 'ref' && !M && X87.hello) { X87.link.send(X87.hello); return; }
  if (m.t === 'ready' && X87.role === 'ref' && !M) {
    if (X87.helloTimer) { clearInterval(X87.helloTimer); X87.helloTimer = null; }
    x87StartLocal(X87.home, X87.away, X87.row.qlen);
    X87.link.send({ t: 'go', k: 0 });
    x87StartHostLoop();
    return;
  }
  if (m.t === 'go' && X87.role === 'guest') { X87.tick = m.k || 0; x87StartGuestLoop(); return; }
  if (m.t === 'step' && X87.role === 'guest') { x87GuestStep(m); return; }
  if (m.t === 'in' && X87.role === 'ref') {
    for (const e of (Array.isArray(m.e) ? m.e : [])) if (e && e[0] === 'a') X87.q.push(e);
    return;
  }
  if (m.t === 'pick' && X87.role === 'ref') {
    if (m.s && m.s !== x87OppSide()) return;
    X87.picks[x87OppSide()] = x87CleanPick(x87OppSide(), m.c); x87MaybeStart(); return;
  }
  if (m.t === 'fourthGo' && X87.role === 'guest') { if (M) { M.fourthGo = true; if (M.phase === 'playcall') GameUI.showPlaycall(); } return; }
  if (m.t === 'pause') { if (X87.role === 'guest') x87ShowPause(m.by, m.left, m.reason); else if (m.by !== 'home') x87DoPause('away'); return; }
  if (m.t === 'resume') { X87.lost = false; x87HidePause(); return; }
  if (m.t === 'forfeit' && X87.role === 'ref') { x87Final('forfeit', x87OppSide()); return; }
  if (m.t === 'bye') { x87RemoteFinal(m); return; }
  if (m.t === 'nopause') { gameAlert('NO PAUSES LEFT'); return; }
  if (m.t === 'here' && X87.role === 'ref') { x87Resend(m.k); return; }
  if (m.t === 'here' && X87.role === 'guest') { try { X87.link.send({ t: 'here', k: X87.tick }); } catch (e) { } return; }
  if (m.t === 'reconnect' && X87.role === 'ref') { /* the friend is ready for a new offer */ return; }
}

function x87ApplyCmd(cmd) {
  if (!cmd || !M) return;
  try {
    if (cmd.k === 'setup') { GameUI.hidePlaycall(); setupPlay(cmd.op, cmd.dp); }
    else if (cmd.k === 'kick') { GameUI.hidePlaycall(); startKick(cmd.kind); }
  } catch (e) { console.warn(e); }
}
function x87HostTick() {
  const ev = X87.q.splice(0);
  let cmd = null;
  rnd = X87.simRng;
  try {
    if (X87.cmd && X87.cmd.tick === X87.tick) { cmd = X87.cmd.cmd; X87.cmd = null; x87ApplyCmd(cmd); }
    for (const e of ev) x87ApplyEvent(e);
    update(DT);
  } finally { rnd = Math.random; }
  if (M.phase === 'final' && !X87.ended) x87Final('final');
  const msg = { t: 'step', k: X87.tick, e: ev };
  if (cmd) msg.cmd = cmd;
  try { X87.link.send(msg); } catch (e) { }
  X87.log.push(msg); if (X87.log.length > 900) X87.log.shift();
  X87.tick++;
}
function x87GuestStep(m) {
  if (X87.ended) return;
  if (m.k !== X87.tick) {
    if (m.k < X87.tick) return;
    X87.tick = m.k; // skipped frames after a reconnect: pick up from the referee
  }
  rnd = X87.simRng;
  try {
    if (m.cmd) x87ApplyCmd(m.cmd);
    for (const e of (m.e || [])) x87ApplyEvent(e);
    x87PrevFrame();
    update(DT);
  } finally { rnd = Math.random; }
  if (M.phase === 'final' && !X87.ended) x87Final('final');
  X87.tick++;
}

// ---------------------------------------------------------------- inputs
function x87Queue(e) {
  if (!e || !M || X87.ended) return;
  if (X87.role === 'ref') X87.q.push(e);
  else if (X87.link) X87.link.send({ t: 'in', e });
}
function x87ApplyEvent(e) {
  if (!M || !e) return;
  const side = e[0] === 'h' ? 'home' : 'away', act = e[1], down = !!e[2];
  const bs = x5BallSide();
  if (act === 'x') { if (side === bs) KEYS.x = down; return; }
  if (/^t[1-5]$/.test(act)) {
    if (!down) {
      KEYS[act] = false;
      if (side === bs && M.phase === 'live' && M.play && M.ball && M.ball.holder === M.play.qb) {
        (M.throwQ || (M.throwQ = [])).push({ n: +act[1], lob: !!e[3] });
      }
    }
    return;
  }
  if (side === bs || M.phase !== 'live') {
    if (side !== bs && M.phase !== 'live' && act !== 'act') return;
    if (act === 'act') { if (down && side === bs) KEYS[' '] = true; return; }
    if (side !== bs) return;
    const k = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', sprint: 'z', move: 'f', h: 'h', v: 'v', spin: 'Shift' }[act];
    if (k) KEYS[k] = down;
    return;
  }
  if (['up', 'down', 'left', 'right'].includes(act)) X5D[act] = down;
  else if (act === 'sprint') X5D.sprint = down;
  else if (act === 'act' && down) { if (x5BallSide() !== side) x5PickDefender(true); }
  else if ((act === 'move' || act === 'v') && down && M.x5d && M.ball && M.ball.holder && M.ball.holder.team !== M.x5d.team) {
    try { doDiveTackle(M.x5d, M.ball.holder); } catch (er) { }
  }
}

const X87_THROW = {};
function x87Key(e, kind) {
  if (!M || !M.x87 || X87.ended) return;
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (e._x87syn) return;
  if (e.key === 'Escape' && kind === 'down') {
    e.stopImmediatePropagation(); e.preventDefault();
    if (M.phase !== 'final' && !X87.lost) x87PauseRequest();
    return;
  }
  const act = X87_KEYS[e.key]; if (!act) return;
  e.stopImmediatePropagation(); e.preventDefault();
  if (X87.paused || X87.lost || M.phase === 'final') return;
  if (kind === 'down') {
    if (e.repeat) return;
    if (/^t[1-5]$/.test(act)) { X87_THROW[act] = performance.now(); return; }
    if (act === 'act' || act === 'move' || act === 'spin' || act === 'x') x87Queue([X87.side === 'home' ? 'h' : 'a', act, true]);
    else x87Queue([X87.side === 'home' ? 'h' : 'a', act, true]);
  } else {
    if (/^t[1-5]$/.test(act)) {
      const t0 = X87_THROW[act] || performance.now(); X87_THROW[act] = 0;
      x87Queue([X87.side === 'home' ? 'h' : 'a', act, false, performance.now() - t0 > 200]);
    } else if (!['act', 'move', 'spin', 'x', 'h', 'v'].includes(act)) {
      x87Queue([X87.side === 'home' ? 'h' : 'a', act, false]);
    }
  }
}
window.addEventListener('keydown', e => x87Key(e, 'down'), true);
window.addEventListener('keyup', e => x87Key(e, 'up'), true);
window.addEventListener('blur', () => { for (const k in X5D) X5D[k] = false; });

// ---------------------------------------------------------------- play calling
const _x87ToPlaycall = toPlaycall;
toPlaycall = function () {
  if (M && M.x87) {
    X87.picks = { home: null, away: null }; X87.queued = false; X87.cmd = null;
    X87.pickDeadline = Date.now() + X87_PICK_MS;
  }
  const r = _x87ToPlaycall.apply(this, arguments);
  if (M && M.x87 && M.phase === 'playcall') x87PlaycallStart();
  return r;
};
function x87PlaycallStart() {
  if (!X87.pickDeadline || X87.pickDeadline < Date.now()) X87.pickDeadline = Date.now() + X87_PICK_MS;
  if (X87.hostTimer) clearTimeout(X87.hostTimer);
  if (X87.role === 'ref') X87.hostTimer = setTimeout(() => { if (M && M.phase === 'playcall') x87MaybeStart(true); }, X87_PICK_MS + 30);
}
const _x87ShowPC = GameUI.showPlaycall;
GameUI.showPlaycall = function () {
  if (!M || !M.x87 || M.phase !== 'playcall') return _x87ShowPC.apply(this, arguments);
  const keep = M.x5us; M.x5us = X87.side;
  try { _x87ShowPC.apply(this, arguments); } catch (e) { } finally { M.x5us = keep; }
  try { x87DressPlaycall(); } catch (e) { }
};
function x87DressPlaycall() {
  const pc = $('#pc'); if (!pc) return;
  pc.querySelectorAll('.x5who,.pc-two,.pc-btns,.fatigue').forEach(el => el.remove());
  const team = M.T[X87.side].team;
  const head = pc.querySelector('.pc-head');
  const line = `<div class="x87pc"><b>ONLINE</b> · YOU ARE ${esc(team.abbr)} · <span id="x87pickSec">PICK IN ${Math.ceil(Math.max(0, X87.pickDeadline - Date.now()) / 1000)}</span></div>`;
  if (!pc.querySelector('.x87pc')) (head || pc).insertAdjacentHTML('afterbegin', line);
  if (X87.picks[X87.side]) x87DisablePicks();
  x87PaintPickClock();
}
function x87DisablePicks() {
  const pc = $('#pc'); if (!pc) return;
  pc.querySelectorAll('.pcard,.fopt').forEach(b => { b.disabled = true; b.classList.add('picked'); });
  const el = $('#x87pickSec'); if (el) el.textContent = 'WAITING FOR ' + X87.oppName;
}
function x87PaintPickClock() {
  if (!M || M.phase !== 'playcall') return;
  const el = $('#x87pickSec'); if (!el) return;
  if (X87.picks[X87.side]) { el.textContent = 'WAITING FOR ' + X87.oppName; return; }
  const left = Math.max(0, Math.ceil((X87.pickDeadline - Date.now()) / 1000));
  el.textContent = 'PICK IN ' + left;
}
function x87PickClock() {
  x87PaintPickClock();
  if (X87.role === 'ref' && M.phase === 'playcall' && Date.now() > X87.pickDeadline) x87MaybeStart(true);
}

function x87LocalPick(c) {
  if (!M || M.phase !== 'playcall' || X87.picks[X87.side]) return;
  X87.picks[X87.side] = c;
  if (X87.role === 'guest') X87.link.send({ t: 'pick', s: X87.side, c });
  x87DisablePicks();
  if (X87.role === 'ref') x87MaybeStart();
}
// never run a play object sent over the wire: find the same named play in this team's book
function x87CleanPick(side, c) {
  if (!M) return null;
  if (typeof c === 'string') return side === M.poss && (c === 'fg' || c === 'punt') ? c : null;
  if (!c || !c.n) return null;
  const team = M.T[side], off = M.poss === side;
  const pb = off ? OFF_PLAYBOOKS[team.offPB] : DEF_PLAYBOOKS[team.defPB];
  return (pb && pb.plays.find(p => p.n === c.n)) || null;
}
function x87MaybeStart(force) {
  if (X87.role !== 'ref' || !M || M.phase !== 'playcall' || X87.queued) return;
  const off = M.poss, def = other(off);
  let op = X87.picks[off], dp = X87.picks[def];
  if (typeof op === 'string') { x87QueueCmd({ k: 'kick', kind: op }); return; }
  if (!op) { if (!force) return; op = cpuOffPlay(); }
  if (!dp) { if (!force) return; dp = cpuDefPlay(); }
  x87QueueCmd({ k: 'setup', op, dp });
}
function x87QueueCmd(cmd) {
  if (X87.queued) return;
  X87.queued = true;
  X87.cmd = { tick: X87.tick, cmd };
  x87DisablePicks();
  if (X87.hostTimer) { clearTimeout(X87.hostTimer); X87.hostTimer = null; }
}
document.addEventListener('click', ev => {
  if (!M || !M.x87) return;
  const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return;
  const act = b.dataset.act;
  if (!['callPlay', 'callSpecial', 'fourthGo'].includes(act) || M.phase !== 'playcall') return;
  ev.stopImmediatePropagation(); ev.preventDefault();
  if (act === 'fourthGo') {
    M.fourthGo = true;
    if (X87.role === 'guest') X87.link.send({ t: 'fourthGo' });
    GameUI.showPlaycall();
    return;
  }
  if (act === 'callSpecial') {
    const s = b.dataset.s;
    if (s === 'fg' || s === 'punt') return x87LocalPick(s);
    return;
  }
  const us = X87.side, onOff = M.poss === us, team = M.T[us];
  const pb = onOff ? OFF_PLAYBOOKS[team.offPB] : DEF_PLAYBOOKS[team.defPB];
  const play = pb.plays[+b.dataset.i];
  if (play) x87LocalPick(play);
}, true);

// ---------------------------------------------------------------- automatic special decisions
const _x87Pat = GameUI.showPatChoice;
GameUI.showPatChoice = function () {
  if (!M || !M.x87) return _x87Pat.apply(this, arguments);
  try { if (cpuGoesForTwo(userSide())) startTwoPt(userSide()); else startKick('pat'); } catch (e) { }
};
const _x87KickChoice = GameUI.showKickChoice;
GameUI.showKickChoice = function () {
  if (!M || !M.x87) return _x87KickChoice.apply(this, arguments);
  try { startKick('kickoff'); } catch (e) { }
};
const _x87Half = GameUI.showHalftime;
GameUI.showHalftime = function () {
  if (!M || !M.x87) return _x87Half.apply(this, arguments);
  try { kickoffTo(other(M.recvFirst)); } catch (e) { }
};
const _x87Pen = GameUI.showPenalty;
GameUI.showPenalty = function () {
  if (!M || !M.x87) return _x87Pen.apply(this, arguments);
  try { resolvePenalty(true); } catch (e) { }
};
const _x87FinalUI = GameUI.showFinal;
GameUI.showFinal = function () {
  if (!M || !M.x87) return _x87FinalUI.apply(this, arguments);
  const keep = M.x5us; M.x5us = X87.side;
  try { _x87FinalUI.apply(this, arguments); } catch (e) { } finally { M.x5us = keep; }
  x87FinalNote();
};

// ---------------------------------------------------------------- pause, forfeit, disconnect
function x87Overlay(html) {
  let el = $('#x87pause');
  if (!el) { el = document.createElement('div'); el.id = 'x87pause'; document.body.appendChild(el); }
  el.innerHTML = `<div class="mbox">${html}</div>`; el.classList.add('on');
}
function x87HidePause() {
  const el = $('#x87pause'); if (el) el.remove();
  X87.paused = false; X87.lost = false; if (M) M.paused = false;
  X87.pauseLeft = 0;
  if (X87.pauseTimer) { clearInterval(X87.pauseTimer); X87.pauseTimer = null; }
  if (X87.waitTimer) { clearInterval(X87.waitTimer); X87.waitTimer = null; }
  if (X87.hereTimer) { clearInterval(X87.hereTimer); X87.hereTimer = null; }
}
function x87PauseRequest() {
  if (X87.ended || !X87.link) return;
  if (X87.role === 'guest') { X87.link.send({ t: 'pause', by: 'away' }); return; }
  x87DoPause('home');
}
function x87DoPause(by) {
  if (!M || X87.ended || X87.paused) return;
  by = by === 'away' ? 'away' : 'home';
  if ((X87.pauseCount || (X87.pauseCount = { home: 0, away: 0 }))[by] >= 3) {
    if (by === X87.side) gameAlert('NO PAUSES LEFT'); else X87.link.send({ t: 'nopause' });
    return;
  }
  X87.pauseCount[by]++;
  X87.paused = true; M.paused = true;
  const left = 60;
  X87.link.send({ t: 'pause', by, left });
  x87ShowPause(by, left);
}
function x87ShowPause(by, left, reason) {
  X87.paused = true; if (M) M.paused = true;
  X87.pauseLeft = left || 60;
  const who = by === X87.side ? 'YOU' : X87.oppName;
  const draw = () => {
    const el = $('#x87pause');
    if (!el) return;
    if (reason === 'wait') {
      el.querySelector('.x87cnt').textContent = 'WAITING FOR PLAYER... ' + X87.pauseLeft;
      return;
    }
    el.querySelector('.x87cnt').textContent = 'PAUSED BY ' + who + ' · ' + X87.pauseLeft;
  };
  x87Overlay(`<h2>PAUSED</h2><p class="x87cnt">PAUSED BY ${esc(who)} · ${X87.pauseLeft}</p>
    <div class="center col"><button class="btn big" data-act="x87Resume">RESUME</button><button class="btn" data-act="x87Forfeit">FORFEIT</button></div>`);
  if (X87.pauseTimer) clearInterval(X87.pauseTimer);
  X87.pauseTimer = setInterval(() => {
    if (!X87.paused) return;
    X87.pauseLeft--;
    draw();
    if (X87.pauseLeft <= 0) {
      if (X87.lost) { clearInterval(X87.pauseTimer); X87.pauseTimer = null; return; }
      if (X87.role === 'ref') x87Resume();
      else x87HidePause();
    }
  }, 1000);
}
function x87Resume() {
  if (!M || X87.ended) return;
  if (!X87.link) { x87HidePause(); return; }
  if (X87.role === 'guest' && !X87.paused) { X87.link.send({ t: 'resume' }); return; }
  X87.link.send({ t: 'resume' });
  x87HidePause();
}
function x87Forfeit() {
  if (!M || X87.ended) return;
  if (X87.role === 'guest' && X87.link) X87.link.send({ t: 'forfeit' });
  x87Final('forfeit', X87.side);
}

function x87LinkLost() {
  if (!M || X87.ended || X87.lost) return;
  X87.lost = true; X87.paused = true; M.paused = true;
  if (X87.hostTimer) { clearTimeout(X87.hostTimer); X87.hostTimer = null; }
  if (X87.pingTimer) { clearInterval(X87.pingTimer); X87.pingTimer = null; }
  x87ShowPause(X87.side, 60, 'wait');
  X87.waitLeft = 60;
  if (X87.waitTimer) clearInterval(X87.waitTimer);
  X87.waitTimer = setInterval(() => {
    X87.waitLeft--;
    const el = $('#x87pause .x87cnt');
    if (el) el.textContent = 'WAITING FOR PLAYER... ' + Math.max(0, X87.waitLeft);
    if (X87.waitLeft <= 0) {
      clearInterval(X87.waitTimer); X87.waitTimer = null;
      x87Final('disconnect', X87.side);
    }
  }, 1000);
  x87TryReconnect();
}
function x87TryReconnect() {
  if (!X87.row || X87.ended) return;
  const tryOnce = async () => {
    if (X87.ended || !X87.lost) return;
    try {
      let lastAnswer = null, lastOffer = X87.lastOffer;
      if (X87.role === 'ref') { const r = await x86Row(X87.row.id); lastAnswer = r && r.answer; }
      const L = await x86Connect(X87.row, X87.role, () => { }, { name: X87.oppName, lastOffer, lastAnswer });
      if (X87.ended) { L.close(); return; }
      if (L.offer) X87.lastOffer = L.offer;
      X87.link = L; L._setHandler(x87OnMsg); L.onclose = x87LinkLost;
      x87StartPing();
      const announce = () => { try { X87.link.send({ t: 'here', k: X87.tick }); } catch (e) { } };
      announce();
      if (X87.hereTimer) clearInterval(X87.hereTimer);
      X87.hereTimer = setInterval(() => {
        if (!X87.lost || X87.ended) { clearInterval(X87.hereTimer); X87.hereTimer = null; return; }
        announce();
      }, 1000);
    } catch (e) {
      if (!X87.ended && X87.lost) setTimeout(tryOnce, 3000);
    }
  };
  setTimeout(tryOnce, 1500);
}
function x87Resend(fromTick) {
  if (X87.role !== 'ref') return;
  const send = () => {
    if (!X87.link || X87.ended) return;
    for (const msg of X87.log) if (msg.k >= fromTick) X87.link.send(msg);
    X87.link.send({ t: 'resume' });
    X87.lost = false; x87HidePause();
  };
  setTimeout(send, 300);
}

// ---------------------------------------------------------------- ending and results
function x87Final(reason, by) {
  if (!M || X87.ended) return;
  if (M.phase !== 'final') { try { M.phase = 'final'; GameUI.showFinal(); } catch (e) { } }
  const my = M.score[X87.side], their = M.score[x87OppSide()];
  let outcome = my > their ? 'win' : my < their ? 'loss' : 'draw';
  if (reason === 'forfeit') outcome = by === X87.side ? 'loss' : 'win';
  if (reason === 'disconnect') outcome = 'draw';
  const res = {
    match_id: X87.row ? X87.row.id : '', my_score: my, their_score: their, outcome,
    quit: reason === 'forfeit', disconnect: reason === 'disconnect', reason,
    side: X87.side, at: new Date().toISOString(),
  };
  try {
    localStorage.setItem('pg_x87result', JSON.stringify(res));
    if (x86Local()) localStorage.setItem('pg_x87result_' + X87.side, JSON.stringify(res));
  } catch (e) { }
  X87.result = res;
  X87.ended = true;
  const pauseEl = $('#x87pause'); if (pauseEl) pauseEl.remove();
  if (X87.hostTimer) clearTimeout(X87.hostTimer);
  if (X87.waitTimer) clearInterval(X87.waitTimer);
  if (X87.pauseTimer) clearInterval(X87.pauseTimer);
  if (X87.role === 'ref' && reason !== 'remote') {
    try { X87.link.send({ t: 'bye', hs: M.score.home, as: M.score.away, reason, by, res }); } catch (e) { }
  }
  x87Report(res);
  x87FinalNote();
  setTimeout(() => x87End(), 1400);
}
function x87RemoteFinal(m) {
  if (!M) return;
  if (m.hs != null) M.score.home = m.hs;
  if (m.as != null) M.score.away = m.as;
  x87Final(m.reason || 'final', m.by);
}
function x87FinalNote() {
  setTimeout(() => {
    if (!X87.result) return;
    const box = $('#final .mbox'); if (!box) return;
    const old = box.querySelector('.x87res'); if (old) old.remove();
    const r = X87.result;
    const line = r.outcome === 'win' ? 'YOU WIN' : r.outcome === 'loss' ? 'YOU LOSE' : 'DRAW';
    const txt = `ONLINE · ${line}${r.quit ? ' · FORFEIT' : ''}${r.disconnect ? ' · DISCONNECT' : ''}`;
    box.insertAdjacentHTML('beforeend', `<p class="xextra x87res ${r.outcome === 'win' ? 'pos' : r.outcome === 'loss' ? 'neg' : ''}">${esc(txt)}</p>`);
  }, 60);
}
async function x87Report(res) {
  if (!res.match_id || x86Local()) return;
  try {
    const s = await x84Me(); if (!s) return;
    await x17Api('/rest/v1/rpc/h2h_report', { method: 'POST', body: {
      p_match: res.match_id, p_opp: X87.row ? (X87.side === 'home' ? X87.row.to_id : X87.row.from_id) : null,
      p_my: res.my_score, p_their: res.their_score, p_outcome: res.outcome, p_quit: res.quit, p_disconnect: res.disconnect,
    } });
  } catch (e) { }
}

function x87PrevFrame() {
  if (!M) return;
  X87.prev = X87.prev || { e: {}, ball: null };
  const p = X87.prev; p.e = {};
  for (const e of M.ents) p.e[e.id] = [e.x, e.y];
  p.ball = M.ball ? [M.ball.x, M.ball.y] : null;
}
function x87Interpolate(ts) {
  if (!M || !X87.prev) return () => { };
  const a = Math.min(1, ((ts || 0) % 33) / 33);
  const saved = [];
  for (const e of M.ents) {
    const q = X87.prev.e[e.id]; if (!q) continue;
    saved.push([e, e.x, e.y]);
    e.x = q[0] + (e.x - q[0]) * a; e.y = q[1] + (e.y - q[1]) * a;
  }
  let bs = null;
  if (M.ball && X87.prev.ball) { bs = [M.ball.x, M.ball.y]; M.ball.x = X87.prev.ball[0] + (M.ball.x - X87.prev.ball[0]) * a; M.ball.y = X87.prev.ball[1] + (M.ball.y - X87.prev.ball[1]) * a; }
  return () => {
    for (const [e, x, y] of saved) { e.x = x; e.y = y; }
    if (bs && M.ball) { M.ball.x = bs[0]; M.ball.y = bs[1]; }
  };
}

function x87End() {
  if (X87.role && !X87.ended) X87.ended = true;
  if (X87.link) { try { X87.link.close(); } catch (e) { } }
  if (X87.hostTimer) clearTimeout(X87.hostTimer);
  if (X87.helloTimer) clearInterval(X87.helloTimer);
  if (X87.waitTimer) clearInterval(X87.waitTimer);
  if (X87.pauseTimer) clearInterval(X87.pauseTimer);
  if (X87.pingTimer) clearInterval(X87.pingTimer);
  if (X87.hereTimer) clearInterval(X87.hereTimer);
  X87.hostTimer = X87.helloTimer = X87.waitTimer = X87.pauseTimer = X87.pingTimer = X87.hereTimer = null;
  try { if (M) { M.x87 = null; M._loop = false; } } catch (e) { }
  rnd = Math.random;
  X87.gen++;
  X87.role = null; X87.side = null; X87.link = null; X87.row = null; X87.started = false;
  X87.paused = false; X87.lost = false; X87.q = []; X87.log = []; X87.prev = null;
  const el = $('#x87pause'); if (el) el.remove();
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'x87Resume') { ev.preventDefault(); x87Resume(); }
  else if (b.dataset.act === 'x87Forfeit') { ev.preventDefault(); x87Forfeit(); }
  else if (b.dataset.act === 'x87Cancel') {
    ev.preventDefault();
    if (X87.row && X87.role === 'ref' && typeof x85Close === 'function') x85Close(X87.row.id, 'cancelled').catch(() => { });
    x87End(); closeModal(); showTitle();
  }
}, true);
