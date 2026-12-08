// ===================== extras24: tutorial update + guided play-through =====================
//  TOUR       the franchise tour (extras8) now covers everything added since it was written:
//             holdouts, weekly decisions, breaking news, contract tools, scouting grades, motion,
//             jump balls, sneaks, release battles, special teams, defense extras and coach mode.
//  GUIDED     a real game with a coach at your side. Six short lessons, each on a live play, and
//             each step only checks off when you actually do it: pass, jump ball, run, QB sneak,
//             defense and a field goal. Start it from the title screen (TUTORIAL), HELP, or the
//             last step of the franchise tour.
'use strict';

// ---------------------------------------------------------------------
// 1. the franchise tour: new steps
// ---------------------------------------------------------------------
const _x24Steps = x8Steps;
x8Steps = function () {
  const s = _x24Steps.apply(this, arguments);
  try {
    const K = x8K;
    const front = [
      { t: 'WEEKLY DECISIONS', sel: '[data-tab="inbox"]', tab: 'home', say: `Every week the INBOX brings you a decision: a guy tweaked his hamstring, two players got into it at practice, reporters asking about the QB, how hard to practice. The staff tells you its plan. Don't answer and that's what happens.` },
      { t: 'HOLDOUTS', sel: '[data-tab="inbox"]', tab: 'home', say: `If a star thinks he's underpaid and he's unhappy, he might HOLD OUT and stop playing. You can negotiate, talk to him, wait him out or trade him. Leave it three weeks and he demands a trade. Money guys and divas do it the most.` },
      { t: 'BREAKING NEWS', tab: 'home', say: `When something big happens, a trade request, a blockbuster trade, a major injury, a holdout, a red BREAKING banner pops up at the top of the screen. Click it to clear it.` },
      { t: 'CONTRACT TOOLS', sel: '#hubBody', tab: 'contracts', say: `Contracts has more tools now: the FRANCHISE TAG, RESTRUCTURES to free up cap this year, 4-year rookie deals with a 5th-year option for first-rounders, and compensatory picks for free agents you lose. The salary cap stays the same every season.` },
      { t: 'PERSONALITY & MORALE', sel: '#hubBody tr[data-act="player"]', tab: 'roster', sub: 'list', say: `Every player has a personality: Team First, Competitor, Money Motivated, Diva or Steady. It changes how happy he is, and it can change over his career. Win a title and a guy turns Competitor; break a promise and he turns Money Motivated.` },
      { t: 'SCOUTING GRADES', sel: '#hubBody', tab: 'scout', say: `Receivers and tight ends have a RELEASE grade, corners and safeties a PRESS grade. Strength counts most. A strong corner holds a weak receiver at the line; a strong receiver runs right past a weak corner. Check it before you draft.` },
    ];
    const game = [
      { t: 'MOTION AND PRE-SNAP READS', game: 'x24pre', say: `Before the snap a faint white dotted line shows who goes in MOTION. Press ${K('E')} and he runs it: short motion on passes, jet motion on runs. ${K('H')} is a hard count to draw the defense offsides. The game also shows the safeties: 0, 1 or 2 deep.` },
      { t: 'RELEASE BATTLES', game: 'x24rel', say: `At the snap every receiver fights the man pressed on him. HELD UP means the corner won; BLEW BY HIM means the receiver did. Strong receivers get open fast against weak corners, so check your matchups.` },
      { t: 'JUMP BALLS', game: 'x24jump', say: `HOLD a number key to lob it up. While it's in the air a meter appears: press ${K('J')} when the marker is in the small green zone to high-point the catch. On defense, ${K('J')} jumps the route for the pick.` },
      { t: 'SHORT YARDAGE', game: 'x24sneak', say: `On 3rd or 4th and short the play-call screen has QB SNEAK and QB PUSH. After the snap a meter runs: press ${K('SPACE')} in the green to surge. On defense the same press anchors your line.` },
      { t: 'SPECIAL TEAMS', game: 'x24st', say: `On kickoffs ${K('Q')} is a squib kick and ${K('P')} a pooch. On returns press ${K('1')} ${K('2')} ${K('3')} for a middle, left-wall or right-wall return. Time a jump to block field goals and punts, and you can ice the kicker late in a half.` },
      { t: 'MORE DEFENSE', game: 'x24def', say: `Before the snap: ${K('R')} press coverage, ${K('N')} disguise the coverage, ${K('Q')} and ${K('E')} shift the line. When a blocker locks you up, press ${K('SPACE')} in the green to shed him. Near the carrier, try to strip the ball.` },
      { t: 'COACH MODE', game: 'x24coach', say: `Rather call plays than play them? Turn on COACH MODE in Settings or on the play-call screen. You pick every play and make the pre-snap changes, and your players run it.` },
      { t: 'TRY IT FOR REAL', game: 'x24try', say: `Want to try all of this on a real field? The GUIDED PLAY-THROUGH is a practice game where I walk you through passing, jump balls, running, a QB sneak, defense and a field goal, one play at a time. The button is right here, or under ${K('?')} any time.` },
    ];
    const last = s.length - 1;
    const gameIdx = s.findIndex(x => x.game === 'call');
    s.splice(last, 0, ...game);
    s.splice(gameIdx >= 0 ? gameIdx : last, 0, ...front);
  } catch (e) { console.warn(e); }
  return s;
};
const _x24Pic = x8GamePic;
x8GamePic = function (k) {
  const keys = list => `<div class="x8keys">${list.map(s => { const [a, ...b] = s.split(' '); return `<div>${x8K(a)}<small>${b.join(' ')}</small></div>`; }).join('')}</div>`;
  if (k === 'x24pre') return keys(['E MOTION', 'H HARD COUNT', 'Q AUDIBLE', 'F FLIP', 'R HOT ROUTE']);
  if (k === 'x24rel') return `<div class="x24tags"><span class="r">HELD UP</span><span class="g">BLEW BY HIM!</span><span>RELEASE 82 (A)</span><span>PRESS 64 (C)</span></div>`;
  if (k === 'x24jump') return `<div class="x8meter"><div><small>J: HIGH POINT IT</small><div class="bar x24j"><i></i></div></div></div>`;
  if (k === 'x24sneak') return `<div class="x8meter"><div><small>SPACE: SURGE!</small><div class="bar x24s"><i></i></div></div></div>`;
  if (k === 'x24st') return keys(['Q SQUIB', 'P POOCH', '1 MIDDLE', '2 LEFT', '3 RIGHT']);
  if (k === 'x24def') return keys(['R PRESS', 'N DISGUISE', 'Q SHIFT', 'SPACE SHED', 'J JUMP']);
  if (k === 'x24coach') return `<div class="x24tags"><span>COACH MODE: ON</span></div>`;
  if (k === 'x24try') return `<div class="center"><button class="btn on" data-act="x24Go">▶ PLAY THE GUIDED PLAY-THROUGH</button></div>`;
  return _x24Pic.apply(this, arguments);
};

// ---------------------------------------------------------------------
// 2. the guided play-through
// ---------------------------------------------------------------------
const X24_LESSONS = [
  {
    t: 'PASSING', need: 'pass', sit: { poss: 'home', los: 30, down: 1, togo: 10 }, max: 3,
    say: () => `Let's throw it. Pick a PASS play. At the line you'll see a white dotted line: that's the motion path. Send him with ${x8K('E')}, snap it with ${x8K('SPACE')}, then throw with the number over a receiver.`,
    tasks: [['pick', 'Pick a PASS play card'], ['motion', 'Press E to send a man in motion'], ['snap', 'Press SPACE to snap the ball'], ['throw', 'Throw: press 1-5 (tap = bullet, hold = lob)']],
    req: ['snap', 'throw'],
  },
  {
    t: 'JUMP BALLS', need: 'pass', sit: { poss: 'home', los: 45, down: 1, togo: 10 }, max: 3,
    say: () => `Now a jump ball. HOLD a number key to lob it. While it's in the air a meter shows up top: press ${x8K('J')} when the white marker hits the small green zone. Green is a perfect leap; yellow is OK.`,
    tasks: [['pick', 'Pick a PASS play'], ['snap', 'SPACE to snap'], ['throw', 'HOLD a number key for a lob'], ['jump', 'Press J when the meter appears (aim for green)']],
    req: ['jump'],
  },
  {
    t: 'RUNNING', need: 'run', sit: { poss: 'home', los: 35, down: 1, togo: 10 }, max: 3,
    say: () => `Run the ball. Pick a RUN play and snap it. Steer with ${x8K('ARROWS')} or ${x8K('WASD')}, then try a move: ${x8K('SPACE')} juke, ${x8K('F')} stiff arm, ${x8K('H')} hurdle, ${x8K('V')} dive, hold ${x8K('Z')} to sprint.`,
    tasks: [['pick', 'Pick a RUN play'], ['snap', 'SPACE to snap'], ['steer', 'Steer with the arrows or WASD'], ['move', 'Try a move: SPACE, F, H, V or Z']],
    req: ['steer', 'move'],
  },
  {
    t: 'SHORT YARDAGE', need: 'sneak', sit: { poss: 'home', los: 58, down: 3, togo: 1 }, max: 2,
    say: () => `3rd and 1. Pick QB SNEAK or QB PUSH from the yellow SHORT YARDAGE row. After the snap, watch the meter and press ${x8K('SPACE')} when the marker is in the green to surge forward.`,
    tasks: [['pick', 'Pick QB SNEAK or QB PUSH'], ['snap', 'SPACE to snap'], ['surge', 'SPACE again in the green to surge']],
    req: ['surge'],
  },
  {
    t: 'DEFENSE', need: 'def', sit: { poss: 'away', los: 30, down: 1, togo: 10 }, max: 2,
    say: () => `Their ball. Pick a defensive play. Before the snap you can press ${x8K('R')} for press coverage. After the snap press ${x8K('SPACE')} to switch to the man nearest the ball, then run into the ball carrier to tackle him. ${x8K('V')} dives at him.`,
    tasks: [['pick', 'Pick a defensive play'], ['press', 'Optional: R for press coverage before the snap'], ['switch', 'After the snap, SPACE to switch players'], ['tackle', 'Bring the ball carrier down']],
    req: ['switch'],
  },
  {
    t: 'FIELD GOALS', need: 'fg', sit: { poss: 'home', los: 80, down: 4, togo: 6 }, max: 2,
    say: () => `4th down at their 20. Choose FIELD GOAL. Press ${x8K('SPACE')} to stop the swinging AIM marker in the green, then ${x8K('SPACE')} again to set the POWER. The white tick shows how much leg you need.`,
    tasks: [['pick', 'Choose FIELD GOAL'], ['aim', 'SPACE to stop the AIM marker'], ['power', 'SPACE again for POWER']],
    req: ['aim', 'power'],
  },
];
const X24 = { on: false, i: 0, f: {}, tries: 0, msg: '', sig: '', keep: null, fromLeague: false };
function x24On() { return X24.on && M && M.opts && M.opts.x24; }
function x24L() { return X24_LESSONS[X24.i]; }
function x24Start() {
  // leave the franchise tour quietly: ending it the normal way redraws the hub, which queues the
  // season-settings and draft-class pop-ups on top of the practice game
  try {
    if (window._x8Touring) {
      window._x8Touring = false; window._x8Asking = false;
      if (X8.typing) { clearInterval(X8.typing); X8.typing = null; }
      const o = $('#x8tour'); if (o) o.remove();
      document.body.classList.remove('x8on');
      if (window.LEAGUE) window.LEAGUE.xTut = 'done';
    }
  } catch (e) { }
  closeModal();
  X24.keep = window.LEAGUE || null; X24.fromLeague = !!X24.keep;
  window.LEAGUE = null; // keep franchise-only hooks out of the practice game
  X24.on = true; X24.i = 0; X24.f = {}; X24.tries = 0; X24.msg = ''; X24.sig = '';
  const teams = xExTeams(), h = pick(teams); let a = pick(teams); while (a === h) a = pick(teams);
  try {
    startMatch({ home: h, away: a, userSide: 'home', qlen: 900, difficulty: 0, exhibition: true, x24: true, homeOff: h.offPB, homeDef: h.defPB, awayOff: a.offPB, awayDef: a.defPB, onEnd: () => x24Exit() });
  } catch (e) { console.warn(e); x24Exit(); toast('The guided game could not start.', true); return; }
  x24Panel();
}
function x24Exit() {
  X24.on = false;
  const p = $('#x24p'); if (p) p.remove();
  try { stopMatch(); } catch (e) { }
  try { $('#pc') && $('#pc').classList.remove('on'); GameUI.hidePresnap && GameUI.hidePresnap(); } catch (e) { }
  if (X24.keep) { window.LEAGUE = X24.keep; X24.keep = null; Hub.show(); } else showTitle();
}
// the next snap: grade the lesson that just ran, then set up the next one
function x24Between() {
  const L = x24L(); if (!L) return;
  if (X24.f.played) {
    const ok = L.req.every(k => X24.f[k]);
    if (ok || ++X24.tries >= L.max) {
      x24Note(ok ? `${L.t}: done!` : `${L.t}: let's move on. You can practice it in any game.`);
      try { SFX.click(); } catch (e) { }
      X24.i++; X24.tries = 0;
    } else {
      const miss = L.tasks.filter(([k]) => L.req.includes(k) && !X24.f[k]).map(([, d]) => d.toLowerCase());
      X24.msg = `Not quite. Try again: ${miss.join(', ')}.`;
    }
    X24.f = {};
  }
  if (X24.i >= X24_LESSONS.length) { x24Done(); return; }
}
function x24Note(t) { X24.msg = t; try { toast(t); } catch (e) { } }
function x24Done() {
  X24.on = false;
  M.phase = 'final'; M.ents = []; M.play = null; M.ball = null;
  try { $('#pc').classList.remove('on'); } catch (e) { }
  const p = $('#x24p'); if (p) p.remove();
  try { x5Save('x24done', 1); } catch (e) { }
  modal(`<h2>YOU'RE READY, COACH</h2>
    <p>You've worked through passing and motion, jump balls, running moves, a QB sneak, defense and a field goal. That's every core control.</p>
    <div class="panel"><h3>A FEW MORE CONTROLS</h3><div class="x8keys">${['X THROW AWAY', 'P LATERAL', 'B CONTROL A BLOCKER', 'H HARD COUNT', 'N DISGUISE', 'C CAMERA', 'ESC PAUSE'].map(s => { const [a, ...b] = s.split(' '); return `<div>${x8K(a)}<small>${b.join(' ')}</small></div>`; }).join('')}</div>
    <p class="small muted">Rather just call the plays? Turn on COACH MODE in Settings. The full rulebook is under HELP.</p></div>
    <div class="center">${X24.fromLeague ? '<button class="btn big" data-act="x24Exit">BACK TO MY FRANCHISE ▶</button>' : '<button class="btn big" data-act="x24Quick">PLAY A QUICK GAME ▶</button><button class="btn" data-act="x24Exit">MAIN MENU</button>'}</div>`, true);
}
// franchise pop-ups wait until you're back in the franchise (the hub asks again when it reopens)
const _x24Draft = x7DraftModal;
x7DraftModal = function () { if (X24.on) return; return _x24Draft.apply(this, arguments); };
const _x24Prompt = x3MaybePrompt;
x3MaybePrompt = function () { if (X24.on) return; return _x24Prompt.apply(this, arguments); };
const _x24TPC = toPlaycall;
toPlaycall = function () {
  if (x24On()) {
    x24Between();
    if (!X24.on) return;
    const s = x24L().sit;
    M.poss = s.poss; M.los = s.los; M.down = s.down; M.togo = s.togo; M.ballY = MID_Y;
    M.qtr = 1; M.clock = Math.max(M.clock, 600); M.twoPt = false; M.fourthGo = false; M.hurry = false;
    x24Panel(true);
  }
  return _x24TPC.apply(this, arguments);
};
// every road back to a snap goes through toPlaycall: no kickoffs, extra points or quarter breaks in the lessons
const _x24KO = kickoffTo;
kickoffTo = function () {
  if (x24On()) { queueBanner('GUIDED PLAY-THROUGH', 'LEARN THE CONTROLS ONE PLAY AT A TIME', 1.6, '#ffd000'); queueBanner(null, null, 0, null, () => toPlaycall()); return; }
  return _x24KO.apply(this, arguments);
};
const _x24AS = afterScore;
afterScore = function () { if (x24On()) return toPlaycall(); return _x24AS.apply(this, arguments); };
const _x24PAT = patThenKick;
patThenKick = function () { if (x24On()) return toPlaycall(); return _x24PAT.apply(this, arguments); };
const _x24CP = contPlay;
contPlay = function () { if (x24On()) return queueBanner(null, null, 0, null, () => toPlaycall()); return _x24CP.apply(this, arguments); };
const _x24CQ = checkQuarter;
checkQuarter = function () { if (x24On()) return false; return _x24CQ.apply(this, arguments); };
// each lesson takes the kind of play it teaches
const _x24Call = callPlay;
callPlay = function (choice) {
  if (x24On()) {
    const need = x24L().need, isObj = choice && typeof choice === 'object';
    let bad = '';
    if (choice === 'sim' || choice === 'punt') bad = 'Not in the guided game: follow the lesson.';
    else if (need === 'pass' && !(isObj && choice.t === 'pass')) bad = 'This lesson needs a PASS play.';
    else if (need === 'run' && !(isObj && choice.t === 'run' && !choice.x22)) bad = 'This lesson needs a RUN play.';
    else if (need === 'sneak' && !(isObj && choice.x22)) bad = 'Pick QB SNEAK or QB PUSH from the yellow SHORT YARDAGE row.';
    else if (need === 'fg' && choice !== 'fg') bad = 'Choose FIELD GOAL for this lesson.';
    if (bad) { X24.msg = bad; toast(bad, true); GameUI.showPlaycall(); x24Panel(true); return; }
  }
  return _x24Call.apply(this, arguments);
};
// watch for each step
function x24Track() {
  const L = x24L(); if (!L || !M) return;
  const f = X24.f, P = M.play, us = userSide();
  if (P && (M.phase === 'presnap' || M.phase === 'live')) {
    if (L.need === 'pass' && !P.isRun && !P.kick) f.pick = true;
    if (L.need === 'run' && P.isRun && !P.x22sn) f.pick = true;
    if (L.need === 'sneak' && P.x22sn) f.pick = true;
    if (L.need === 'def' && M.poss !== us && !P.kick) f.pick = true;
    if (P.skills && P.skills.some(s => s.x21mo || s.motionUsed)) f.motion = true;
    if (L.need === 'def' && P.press) f.press = true;
  }
  if (M.phase === 'kickaim' || (P && P.kick === 'fg')) { if (L.need === 'fg') { f.pick = true; f.played = true; } }
  if (M.phase === 'live' && P && !P.kick) {
    f.snap = true; f.played = true;
    if (P.throwT != null || P.windup || (M.ball && M.ball.state === 'air')) f.throw = true;
    if (P.x12jump) f.jump = true;
    if (P.x22sn && P.x22sn.uq != null) f.surge = true;
    if (P.over && L.need === 'def' && P.result && /tackle|sack|oob/.test(P.result.kind)) f.tackle = true;
  }
  x24Panel();
}
window.addEventListener('keydown', ev => {
  try {
    if (!x24On()) return;
    const L = x24L(); if (!L) return;
    const k = ev.key, f = X24.f, P = M.play, live = M.phase === 'live' && P && !P.over;
    if (live && L.need === 'run' && /^(Arrow(Up|Down|Left|Right)|[wasdWASD])$/.test(k)) f.steer = true;
    if (live && L.need === 'run' && P.t > 0.15 && /^( |[fhvzFHVZ]|Shift)$/.test(k)) f.move = true;
    if (live && L.need === 'def' && k === ' ' && P.t > 0.05) f.switch = true;
    if (L.need === 'fg' && k === ' ' && (M.phase === 'kickaim' || M.phase === 'kick')) { if (f.aim) f.power = true; else f.aim = true; }
    if (L.need === 'jump' && live && (k === 'j' || k === 'J')) f.jumpTry = true;
  } catch (e) { }
}, true);
const _x24Upd = update;
update = function (dt) {
  const r = _x24Upd.apply(this, arguments);
  try { if (x24On()) x24Track(); } catch (e) { console.warn(e); }
  return r;
};
// the coach's panel
function x24Panel(force) {
  if (!X24.on) return;
  const L = x24L(); if (!L) return;
  let p = $('#x24p');
  if (!p) { p = document.createElement('div'); p.id = 'x24p'; document.body.appendChild(p); force = true; }
  // on the play-call screen the panel shrinks to a checklist in the bottom corner so it never hides a play card
  const pcOn = !!($('#pc') && $('#pc').classList.contains('on'));
  const sig = X24.i + '|' + X24.tries + '|' + X24.msg + '|' + pcOn + '|' + L.tasks.map(([k]) => X24.f[k] ? 1 : 0).join('');
  if (!force && sig === X24.sig) return;
  X24.sig = sig;
  p.classList.toggle('pc', pcOn);
  p.innerHTML = `<div class="x24h"><b>GUIDED PLAY-THROUGH</b><span>LESSON ${X24.i + 1}/${X24_LESSONS.length}</span></div>
    <h3>${L.t}${X24.tries ? ` <small>TRY ${X24.tries + 1}</small>` : ''}</h3>
    <p class="x24say">${L.say()}</p>
    <ul>${L.tasks.map(([k, d]) => `<li class="${X24.f[k] ? 'ok' : ''} ${L.req.includes(k) ? 'req' : ''}"><i>${X24.f[k] ? '✓' : ''}</i>${esc(d)}</li>`).join('')}</ul>
    ${X24.msg ? `<p class="x24msg">${esc(X24.msg)}</p>` : ''}
    <div class="x24b"><button class="btn xs" data-act="x24Skip">SKIP LESSON ▶</button><button class="btn xs" data-act="x24Exit">✕ EXIT</button></div>`;
}
// tidy up if the game is left some other way (pause menu, final screen)
setInterval(() => {
  if (!X24.on) return;
  const g = $('#game');
  if (!M || !M.opts || !M.opts.x24 || (g && !g.classList.contains('on'))) { X24.on = false; const p = $('#x24p'); if (p) p.remove(); if (X24.keep) { window.LEAGUE = X24.keep; X24.keep = null; } }
}, 600);

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset, acts = {
    x24Go: () => x24Start(),
    x24Exit: () => { closeModal(); x24Exit(); },
    x24Quick: () => { closeModal(); x24Exit(); setTimeout(() => { const q = document.querySelector('#title [data-act="xQuick"]'); if (q) q.click(); }, 50); },
    x24Skip: () => {
      if (!x24On()) return;
      X24.i++; X24.tries = 0; X24.f = {}; X24.msg = '';
      if (X24.i >= X24_LESSONS.length) return x24Done();
      // between plays: set the new lesson up now; mid-play it starts at the next snap
      if (M.phase === 'playcall') { $('#pc').classList.remove('on'); toPlaycall(); } else x24Panel(true);
    },
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); acts[d.act](); }
}, true);

// entry points: the title screen corner, HELP, and the end of the franchise tour (above)
(function () {
  const t = document.getElementById('title');
  if (t) t.insertAdjacentHTML('afterbegin', '<button class="btn sm x24tBtn" data-act="x24Go">TUTORIAL</button>');
  const st = document.createElement('style');
  // .btn:active sets top:3px on press; pin the button to the bottom-left corner in every state and press with a transform instead
  st.textContent = `.btn.x24tBtn,.btn.x24tBtn:active{position:absolute;top:auto;bottom:14px;left:12px;z-index:5}.btn.x24tBtn:active{transform:translateY(3px)}
  #x24p{position:fixed;left:8px;top:8px;z-index:9500;width:min(300px,42vw);background:rgba(16,20,42,.94);border:3px solid #ffd000;box-shadow:4px 4px 0 #000;padding:8px 10px;color:#fff;pointer-events:none}
  #x24p.pc{top:auto;bottom:8px;width:min(250px,34vw);padding:6px 8px}#x24p.pc .x24say{display:none}#x24p.pc h3{font-size:10px}
  #x24p .x24h{display:flex;justify-content:space-between;font-size:8px;color:#ffd000;margin-bottom:4px}
  #x24p h3{margin:2px 0 4px;color:#62e0ff;font-size:12px}#x24p h3 small{color:#ffd000;font-size:8px}
  #x24p .x24say{font-size:9px;line-height:1.6;margin:0 0 6px}
  #x24p ul{list-style:none;margin:0;padding:0}
  #x24p li{font-size:9px;line-height:1.5;margin:3px 0;display:flex;gap:6px;align-items:flex-start;opacity:.85}
  #x24p li i{flex:0 0 12px;height:12px;border:2px solid #8a92c0;font-style:normal;font-size:9px;line-height:9px;text-align:center;color:#0b1020}
  #x24p li.req i{border-color:#ffd000}
  #x24p li.ok{opacity:1;color:#62ff8a}#x24p li.ok i{background:#62ff8a;border-color:#62ff8a}
  #x24p .x24msg{font-size:9px;color:#ffd000;margin:6px 0 0}
  #x24p .x24b{display:flex;gap:6px;justify-content:flex-end;margin-top:6px;pointer-events:auto}
  .x24tags{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}.x24tags span{font-size:9px;padding:3px 6px;background:#1a2040;border:2px solid #333c66}
  .x24tags .r{color:#ff9de0}.x24tags .g{color:#7dff7d}
  .x8meter .bar.x24j{background:linear-gradient(90deg,#3a3460 0 66%,#ffd000 66% 81%,#62ff8a 81% 90%,#ffd000 90%)}
  .x8meter .bar.x24s{background:linear-gradient(90deg,#3a3460 0 45%,#ffd000 45% 62%,#62ff8a 62% 76%,#ffd000 76% 92%,#3a3460 92%)}`;
  document.head.appendChild(st);
})();
const _x24Help = showHelp;
showHelp = function () {
  _x24Help.apply(this, arguments);
  try {
    const h = $('#modal .help'); if (!h || (M && M._loop && $('#game') && $('#game').classList.contains('on'))) return;
    h.insertAdjacentHTML('beforebegin', '<div class="center" style="margin-bottom:10px"><button class="btn on" data-act="x24Go">▶ GUIDED PLAY-THROUGH: LEARN THE CONTROLS ON THE FIELD</button></div>');
  } catch (e) { }
};
TIPS.push('TIP: New to the game? Press TUTORIAL on the title screen for a guided play-through of every control.');
