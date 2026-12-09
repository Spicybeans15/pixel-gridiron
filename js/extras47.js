// =====================================================================
// extras47: respect the player's time (phase 5)
// - SETTINGS on both mode top bars: progression speed (Career skill points, College player growth and coach XP),
//   story scenes FULL / SHORT / OFF, warn-before-advancing, the College recruiting coordinator, Career plan presets
// - the pre-advance checklist: only what still needs a decision
// - SIM TO: next big game / end of regular season / end of season, with a one-screen digest
// - the event deck stays fresh: longer cooldowns, unseen cards first, new 3-card story arcs
// - save versioning: a schema number and ordered migrations on load
// =====================================================================
'use strict';

const X47_DEF = { sp: 1, grow: 1, cxp: 1, scene: 'full', warn: 1, rec: 0, pre: [null, null, null] };
function x47Obj() { return X30UI.mode === 'career' ? window.X31C : X30UI.W; }
function x47S(o) {
  o = o || x47Obj(); if (!o) return Object.assign({}, X47_DEF);
  o.x47 = Object.assign({}, X47_DEF, o.x47 || {});
  if (!Array.isArray(o.x47.pre)) o.x47.pre = [null, null, null];
  return o.x47;
}
function x47Coach(W) { return X30UI.mode === 'coach' && W && W.coach && W === X30UI.W; }
let x47Bypass = false;

// ---------------------------------------------------------------------
// 5.7 save versioning
// ---------------------------------------------------------------------
const X47_SCHEMA = 1;
const X47_MIGRATE = [
  // 0 -> 1: settings block and the arrays later phases lean on
  (o, mode) => {
    x47S(o);
    const W = mode === 'career' ? o.W : o;
    if (W) { W.news = W.news || []; W.hist = W.hist || []; }
    if (mode === 'career') { o.seasons = o.seasons || []; o.awards = o.awards || []; }
  },
];
function x47Migrate(o, mode) {
  if (!o || typeof o !== 'object') return o;
  let v = o.schema || 0;
  while (v < X47_SCHEMA) { try { X47_MIGRATE[v](o, mode); } catch (e) { console.warn('migration', v, e); } v++; }
  o.schema = X47_SCHEMA;
  return o;
}
const _x47Load = x30Load;
x30Load = async function (mode) { const o = await _x47Load.apply(this, arguments); return x47Migrate(o, mode); };

// ---------------------------------------------------------------------
// 5.1 progression speed
// ---------------------------------------------------------------------
// skill points and coach XP: scale whatever was gained since the last save
function x47Scale(o, key, mult, fk) {
  const last = o['_x47' + key];
  if (last != null && mult !== 1) {
    const cur = key === 'xp' ? o.coach.xp : o.sp;
    if (cur > last) {
      const d = (cur - last) * (mult - 1) + (o[fk] || 0), add = Math.trunc(d);
      o[fk] = d - add;
      if (key === 'xp') { o.coach.xp = Math.max(0, o.coach.xp + add); o.coach.lvl = 1 + Math.floor(o.coach.xp / 1500); }
      else o.sp = Math.max(0, o.sp + add);
    }
  }
  o['_x47' + key] = key === 'xp' ? o.coach.xp : o.sp;
}
const _x47Save = x30Save;
x30Save = function () {
  try {
    const o = x47Obj();
    if (o) {
      const S = x47S(o); o.schema = o.schema || X47_SCHEMA;
      if (X30UI.mode === 'career' && typeof o.sp === 'number') x47Scale(o, 'sp', S.sp, '_x47spf');
      if (X30UI.mode === 'coach' && o.coach) x47Scale(o, 'xp', S.cxp, '_x47xpf');
    }
  } catch (e) { console.warn(e); }
  return _x47Save.apply(this, arguments);
};
// player growth in the offseason (your roster only)
const _x47Prog = x30Progress;
x30Progress = function (W) {
  const m = x47Coach(W) ? x47S(W).grow : 1;
  if (m !== 1) for (const p of x30User(W).roster) p._x47g = m;
  try { return _x47Prog.apply(this, arguments); }
  finally { for (const t of W.schools) for (const p of t.roster) delete p._x47g; }
};
const _x47Grow = x30Grow;
x30Grow = function (p, gain) {
  if (p && p._x47g) { gain = Math.round(gain * p._x47g); delete p._x47g; }
  return _x47Grow.call(this, p, gain);
};

// ---------------------------------------------------------------------
// 5.2 story scenes: FULL / SHORT / OFF
// ---------------------------------------------------------------------
const _x47Story = x31Story;
x31Story = function (panels, done) {
  const sc = window._x47Simming ? 'off' : x47S().scene;
  if (sc === 'off' || !panels || !panels.length) { setTimeout(() => done && done(), 0); return; }
  if (sc === 'short' && panels.length > 1) panels = panels.slice(-1);
  return _x47Story.call(this, panels, done);
};
// quiet toasts while simming several weeks
const _x47Toast = toast;
toast = function () { if (window._x47Simming) return; return _x47Toast.apply(this, arguments); };

// ---------------------------------------------------------------------
// 5.3 autopilot: the recruiting coordinator (College)
// ---------------------------------------------------------------------
function x47Needs(W) {
  const u = x30User(W), need = {};
  for (const pos in ROSTER_START) {
    const keep = u.roster.filter(p => p.pos === pos && (p.cls || 0) < 3).length;
    const com = W.recs.filter(r => r.pos === pos && r.rec.commit === W.user).length;
    need[pos] = ROSTER_START[pos] + 1 - keep - com;
  }
  return need;
}
function x47AutoRec(W) {
  if (!x47S(W).rec || !W.recs || !(W.rp > 0)) return;
  const u = x30User(W), need = x47Needs(W), log = [];
  const open = () => W.recs.filter(r => r.rec.off && r.rec.commit == null);
  const fit = r => r.rec.commit == null && r.rec.stars <= Math.ceil(u.prest) + 1;
  for (const r of open()) if (need[r.pos] != null) need[r.pos] -= 0.5; // two open offers cover one spot
  // offers to need positions, best fits first
  let slots = Math.max(0, 12 - open().length);
  // one offer at a time to whichever position needs it most right now
  let guard0 = 0;
  while (slots > 0 && guard0++ < 30) {
    const cands = W.recs.filter(r => fit(r) && !r.rec.off && (need[r.pos] || 0) > 0)
      .sort((a, b) => (need[b.pos] - need[a.pos]) || (b.rec.stars - a.rec.stars) || (b.rec.int - a.rec.int));
    const r = cands[0]; if (!r || !x30RecruitAct('offer', r.id)) break;
    slots--; need[r.pos]--; log.push(`offered ${r.pos} ${r.ln}`);
  }
  // visits to the three closest to committing, then calls
  const hot = open().sort((a, b) => b.rec.int - a.rec.int);
  for (const r of hot.slice(0, 3)) if (W.rp >= 15 && (W.visits || 0) < 3) { if (x30RecruitAct('visit', r.id)) log.push(`visited ${r.pos} ${r.ln}`); }
  let guard = 0;
  while (W.rp >= 3 && guard++ < 60) {
    const live = open(); if (!live.length) break;
    const r = live[guard % live.length]; if (!x30RecruitAct('call', r.id)) break;
  }
  if (log.length) {
    const L = W.x47log || (W.x47log = []);
    L.unshift(`${x30PhaseTxt(W)}: ${log.slice(0, 6).join(', ')}${log.length > 6 ? ` and ${log.length - 6} more` : ''}`);
    W.x47log = L.slice(0, 8);
  }
}

// ---------------------------------------------------------------------
// 5.4 the pre-advance checklist
// ---------------------------------------------------------------------
function x47Issues() {
  const out = [];
  if (X30UI.mode === 'career') {
    const C = window.X31C; if (!C || C.stage !== 'college') return out;
    const W = C.W, left = x31Energy(C) - x31PlanCost(C.plan);
    if (left > 0) out.push([`${left} energy unused in this week's plan`, 'Spend it on training, film, class or rest.']);
    if (C.sp >= 5) out.push([`${C.sp} skill points to spend`, 'Upgrades are on the MY PLAYER panel.']);
    try { const X = x46C(C); if (X && W.phase === 'regular' && X46_EX[W.week] && X.ex[W.week] == null) out.push([`${X46_EX[W.week]} this week`, 'Take it yourself, or it is graded from your prep.']); } catch (e) { }
  } else {
    const W = X30UI.W; if (!x47Coach(W)) return out;
    try { if (W.phase === 'regular' && typeof x46Used === 'function') { const H = x46H(W), m = x46Max(W), u = x46Used(H); if (u < m) out.push([`${m - u} staff hours unspent`, 'Set them on the HOME page.']); } } catch (e) { }
    if (!x47S(W).rec && W.rp >= 15 && (W.recs || []).some(r => r.rec.commit == null && (r.rec.off || r.rec.tgt))) out.push([`${W.rp} recruiting points left`, 'Spend them on the RECRUITING board, or turn on the recruiting coordinator in SETTINGS.']);
  }
  return out;
}
function x47Check(mode) {
  if (x47Bypass || window._x47Simming || !x47S().warn) return false;
  const I = x47Issues(); if (!I.length) return false;
  modal(`<h2>BEFORE YOU ADVANCE</h2>${I.map(([a, b]) => `<p>▶ <b>${esc(a)}</b><br><small class="muted">${esc(b)}</small></p>`).join('')}
    <div class="center"><button class="btn" data-act="closeModal">FIX IT</button><button class="btn" data-act="x47Go" data-m="${esc(mode || 'sim')}">PLAY ANYWAY ▶</button></div>
    <p class="center"><button class="btn xs" data-act="x47NoWarn">DON'T ASK AGAIN</button></p>`);
  return true;
}
const _x47PlayUser = x30PlayUser;
x30PlayUser = function (mode) {
  try { const W = X30UI.W; if (x47Coach(W)) { x47AutoRec(W); if (x47Check(mode)) return; } } catch (e) { console.warn(e); }
  x47Bypass = false;
  return _x47PlayUser.apply(this, arguments);
};
const _x47PlayWeek = x31PlayWeek;
x31PlayWeek = function (mode) {
  try { if (X30UI.mode === 'career' && x47Check(mode)) return; } catch (e) { console.warn(e); }
  x47Bypass = false;
  return _x47PlayWeek.apply(this, arguments);
};

// ---------------------------------------------------------------------
// 5.5 sim to milestone
// ---------------------------------------------------------------------
function x47Big(W, g) {
  if (!g) return false;
  const opp = W.schools[g.h === W.user ? g.a : g.h];
  return W.phase !== 'regular' || x30Rival(W, W.user).id === opp.id || (x30RankOf(W, opp) > 0 && x30RankOf(W, opp) <= 15);
}
const x47Wait = ms => new Promise(r => setTimeout(r, ms));
async function x47SimTo(target) {
  closeModal();
  const career = X30UI.mode === 'career', C = window.X31C, W = career ? C.W : X30UI.W;
  if (!W) return;
  if (target === 'big' && x47Big(W, x30UserGame(W))) return toast('This is a big game. Play it or sim it yourself.');
  const dig = []; let n = 0, why = '';
  window._x47Simming = true;
  try {
    while (n < 40) {
      if (career ? C.ev : W.ev) { why = 'A decision is waiting for you.'; break; }
      if (career && (C.review || C.stage !== 'college')) { why = 'The season review is ready.'; break; }
      if (W.phase === 'done' || W.phase === 'off') { why = 'The season is over.'; break; }
      if (target === 'reg' && W.phase !== 'regular') { why = 'The regular season is complete.'; break; }
      const g = x30UserGame(W);
      if (target === 'big' && n > 0 && x47Big(W, g)) { const o = W.schools[g.h === W.user ? g.a : g.h]; why = `Big game next: ${o.city} ${o.name}.`; break; }
      const top = W.news[0], g0 = career && C.season ? C.season.games.length : 0, wk = x30PhaseTxt(W);
      x47Bypass = true;
      if (career) x31PlayWeek('sim'); else x30PlayUser('sim');
      x47Bypass = false; n++;
      await x47Wait(40);
      if (career) {
        const G = C.season ? C.season.games : [];
        if (G.length > g0) { const x = G[G.length - 1]; dig.push(`${wk}: ${x.won ? 'W' : 'L'} ${x.sc} vs ${x.opp} · ${x.line} · GRADE ${x.grade}`); }
        else dig.push(`${wk}: no game`);
      } else {
        const i = W.news.indexOf(top), fresh = (i < 0 ? W.news.slice(0, 6) : W.news.slice(0, i)).slice(0, 6);
        dig.push(`${wk}: ${fresh.length ? fresh.reverse().join(' · ') : 'quiet week'}`);
      }
      const m = $('#modal');
      if (m.classList.contains('on')) {
        if (career && /GAME GRADE/.test(m.textContent) && m.querySelectorAll('[data-act]').length <= 2) closeModal();
        else { why = 'Something needs your attention.'; break; }
      }
    }
  } catch (e) { console.warn(e); why = 'Stopped.'; }
  finally { window._x47Simming = false; x47Bypass = false; }
  if (career) x31Render(); else x30Render();
  const body = `<h2>SIM DIGEST</h2><p>${n} week${n === 1 ? '' : 's'} simmed. ${esc(why)}</p><div class="x47dig">${dig.map(s => `<div class="small">▶ ${esc(s)}</div>`).join('') || '<div class="small muted">Nothing happened.</div>'}</div><div class="center"><button class="btn" data-act="closeModal">CONTINUE</button></div>`;
  if ($('#modal').classList.contains('on')) { window._x47Dig = body; toast(`${n} weeks simmed. ${why}`); }
  else modal(body, true);
}
function x47SimMenu() {
  modal(`<h2>SIM TO...</h2><p class="small muted">Weeks are simmed with your current plan${X30UI.mode === 'coach' ? ' (and the recruiting coordinator, if it is on)' : ''}. It stops for any decision.</p>
    <div class="center x47col"><button class="btn" data-act="x47Sim" data-t="big">NEXT BIG GAME</button><button class="btn" data-act="x47Sim" data-t="reg">END OF REGULAR SEASON</button><button class="btn" data-act="x47Sim" data-t="end">END OF SEASON</button><button class="btn" data-act="x47Sim" data-t="dec">NEXT DECISION</button></div>`);
}
const _x47Card = x30GameCard;
x30GameCard = function (W, g) {
  const h = _x47Card.apply(this, arguments);
  return h ? h.replace(/(data-m="sim">SIM GAME<\/button>)/, '$1<button class="btn" data-act="x47SimTo">SIM TO ▼</button>') : h;
};

// ---------------------------------------------------------------------
// settings
// ---------------------------------------------------------------------
function x47Opt(k, label, vals, cur, fmt) {
  return `<div class="goal"><span><b>${label}</b></span><span>${vals.map(v => `<button class="btn xs ${v === cur ? 'on' : ''}" data-act="x47O" data-k="${k}" data-v="${v}">${fmt ? fmt(v) : v}</button>`).join(' ')}</span></div>`;
}
const X47_PK = ['train', 'film', 'acad', 'brand', 'rest'];
function x47PlanTxt(P) { return P ? X47_PK.filter(k => P[k]).map(k => `${k.toUpperCase()} ${P[k]}`).join(', ') || 'EMPTY' : 'EMPTY'; }
function x47SetHtml() {
  const S = x47S(), career = X30UI.mode === 'career', x = v => `${v}X`;
  let h = `<h2>SETTINGS</h2><p class="small muted">Saved with this game. Change them any time; achievements still count.</p>`;
  if (career) h += x47Opt('sp', 'SKILL POINT SPEED', [0.75, 1, 1.5, 2, 3], S.sp, x);
  else h += x47Opt('grow', 'PLAYER GROWTH', [0.75, 1, 1.5, 2], S.grow, x) + x47Opt('cxp', 'COACH XP', [1, 1.5, 2, 3], S.cxp, v => v === 3 ? 'FASTEST' : x(v));
  h += x47Opt('scene', 'STORY SCENES', ['full', 'short', 'off'], S.scene, v => v.toUpperCase());
  h += x47Opt('warn', 'WARN BEFORE ADVANCING', [1, 0], S.warn, v => v ? 'ON' : 'OFF');
  if (!career) {
    const W = X30UI.W;
    h += x47Opt('rec', 'RECRUITING COORDINATOR', [0, 1], S.rec, v => v ? 'ON' : 'OFF');
    h += `<p class="small muted">The coordinator spends your recruiting points before each game: offers at need positions, visits to the closest targets, then calls.</p>${(W.x47log || []).slice(0, 3).map(s => `<div class="small">▶ ${esc(s)}</div>`).join('')}`;
  } else {
    const C = window.X31C;
    h += `<h3>WEEKLY PLAN PRESETS</h3><p class="small muted">Your plan carries over each week. Save it here to switch quickly.</p>`;
    h += S.pre.map((P, i) => `<div class="goal"><span><b>PRESET ${i + 1}</b><br><small class="muted">${esc(x47PlanTxt(P))}</small></span><span><button class="btn xs" data-act="x47PS" data-i="${i}">SAVE</button> <button class="btn xs" data-act="x47PL" data-i="${i}" ${P ? '' : 'disabled'}>LOAD</button></span></div>`).join('');
    h += `<p class="small">THIS WEEK: ${esc(x47PlanTxt(C && C.plan))}</p>`;
  }
  return h + `<div class="center"><button class="btn" data-act="closeModal">DONE</button></div>`;
}
function x47AddBtn() {
  const b = $('#x30Top .x30btns');
  if (b && !b.querySelector('[data-act="x47Set"]')) b.insertAdjacentHTML('afterbegin', '<button class="btn sm" data-act="x47Set">SETTINGS</button>');
}
const _x47Render = x30Render;
x30Render = function () { const r = _x47Render.apply(this, arguments); try { if (X30UI.mode === 'coach') x47AddBtn(); } catch (e) { } return r; };
const _x47Render31 = x31Render;
x31Render = function () { const r = _x47Render31.apply(this, arguments); try { x47AddBtn(); } catch (e) { } return r; };

// ---------------------------------------------------------------------
// 5.6 a fresher event deck
// ---------------------------------------------------------------------
x37Pick = function (deck, X, S) {
  S.seen = S.seen || {}; S.fl = S.fl || {};
  const wk = S.wk || 0;
  const due = (S.due || []).filter(d => d.at <= wk);
  for (const d of due) { S.due = S.due.filter(x => x !== d); const c = deck.find(k => k.id === d.id); if (c && (!c.when || c.when(X))) return c; }
  const cool = deck.length > 30 ? 24 : 12; // roughly two seasons for the big deck
  const ok = deck.filter(c => !c.follow && (!c.once || S.seen[c.id] == null) && (S.seen[c.id] == null || wk - S.seen[c.id] >= cool) && (!c.when || c.when(X)));
  if (!ok.length) return null;
  const wt = c => (c.w || 1) * (S.seen[c.id] == null ? 2.5 : 1);
  let r = rnd() * ok.reduce((s, c) => s + wt(c), 0);
  for (const c of ok) { r -= wt(c); if (r <= 0) return c; }
  return ok[ok.length - 1];
};
X37_CAREER.push(
  { id: 'runner1', who: 'A MAN IN A NICE CAR', when: X => !xf(X, 'runner'), txt: X => `After practice, a man you've never met says he "represents some people" and slides an envelope across the hood of his car. It's thick.`,
    ch: [['TAKE IT', X => [XE.cash(X, 1500), XE.flag(X, 'runner'), XE.due(X, 'runner2', 3)]], ['REPORT HIM TO COMPLIANCE', X => [XE.tr(X, 4), 'compliance thanks you']], ['WALK AWAY', X => ['you never see him again']]] },
  { id: 'runner2', follow: true, who: 'THE MAN IN THE NICE CAR', txt: X => `He's back with a bigger envelope. He wants a handshake promise that you'll sign with his agency when you go pro.`,
    ch: [['SHAKE ON IT', X => [XE.cash(X, 3000), XE.due(X, 'runner3', 3)]], ['GIVE THE MONEY BACK', X => [XE.cash(X, -1500), XE.tr(X, 2)]]] },
  { id: 'runner3', follow: true, who: 'COMPLIANCE OFFICE', txt: X => `The compliance office calls you in. Someone has photos of you and a man in a nice car.`,
    ch: [['TELL THE TRUTH', X => [XE.sus(X), XE.tr(X, -4), XE.fans(X, -5)]], ['DENY EVERYTHING', X => rnd() < 0.5 ? [XE.sus(X), XE.tr(X, -12), XE.fans(X, -12), 'they had receipts'] : ['the story goes away', XE.tr(X, -2)]]] },
  { id: 'walk1', who: 'A WALK-ON', txt: X => `A walk-on in your position room stays after every practice. He asks if you'd run extra reps with him on Sundays.`,
    ch: [['SURE (-1 ENERGY)', X => [XE.en(X, -1), XE.due(X, 'walk2', 4)]], ['NOT THIS SEASON', X => []]] },
  { id: 'walk2', follow: true, who: 'THE WALK-ON', txt: X => `The walk-on you've been working with made the travel squad. He told the whole locker room it was because of you.`,
    ch: [['TELL HIM HE EARNED IT', X => [XE.tr(X, 3), XE.due(X, 'walk3', 4)]], ['KEEP GRINDING TOGETHER', X => [XE.en(X, -1), XE.at(X, 'awr', 1), XE.due(X, 'walk3', 4)]]] },
  { id: 'walk3', follow: true, who: 'THE LOCKER ROOM', txt: X => `Coach just put the walk-on on scholarship in front of the whole team. He pointed at you. The team votes you a leader.`,
    ch: [['GIVE A SPEECH', X => [XE.tr(X, 5), XE.sp(X, 2)]], ['LET HIM HAVE THE MOMENT', X => [XE.tr(X, 3), XE.fans(X, 6)]]] },
  { id: 'camp', who: 'YOUR OLD YOUTH COACH', txt: X => `Your old youth coach is running a free camp back home on your off day. The kids would lose their minds if you showed up.`,
    ch: [['GO (-1 ENERGY)', X => [XE.en(X, -1), XE.fans(X, 8)]], ['SEND A SIGNED BALL', X => [XE.fans(X, 2)]]] },
  { id: 'cards', who: 'A TRADING CARD COMPANY', txt: X => `A trading card company wants you in its rookie autograph set. 500 signatures by Friday.`,
    ch: [['SIGN THEM ALL', X => [XE.cash(X, 1200), XE.en(X, -1)]], ['SIGN HALF', X => [XE.cash(X, 500)]], ['PASS', X => []]] },
  { id: 'flight', who: 'TRAVEL DELAY', txt: X => `The team flight is grounded for six hours by a storm. The terminal is full of fans in your colors.`,
    ch: [['TAKE PHOTOS WITH FANS', X => [XE.fans(X, 4), XE.en(X, -1)]], ['STUDY AT THE GATE', X => [XE.gpa(X, 0.05)]], ['WATCH FILM ON YOUR TABLET', X => [XE.tr(X, 2)]]] },
  { id: 'mentor', who: 'A FORMER PRO', txt: X => `A former pro who played your position is in town. He offers to break down your film for an hour, no charge.`,
    ch: [['SAY YES', X => [XE.at(X, 'awr', 1), XE.tr(X, 1)]], ['ASK ABOUT THE PROS INSTEAD', X => [XE.fans(X, 2), 'he tells you to save your money']]] },
  { id: 'studygrp', who: 'A STUDY GROUP', when: X => X.C.gpa < 3, txt: X => `A study group in your toughest class has an open seat. They meet the same night as position meetings.`,
    ch: [['JOIN', X => [XE.gpa(X, 0.12), XE.tr(X, -2)]], ['SKIP IT', X => []]] },
  { id: 'podcast', who: 'A STUDENT PODCAST', txt: X => `The campus podcast wants you on. The hosts are funny, and they ask hard questions.`,
    ch: [['GO ON AND BE YOURSELF', X => rnd() < 0.75 ? [XE.fans(X, 6)] : [XE.fans(X, 3), XE.tr(X, -3), 'a joke about the coach went viral']], ['DECLINE', X => []]] },
  { id: 'lift', who: 'THE STRENGTH COACH', txt: X => `The strength coach is starting a 6 a.m. lifting group for players who want more. It's brutal.`,
    ch: [['JOIN (-1 ENERGY)', X => [XE.en(X, -1), XE.at(X, 'str', 1)]], ['I NEED MY SLEEP', X => []]] },
);
X38_DECK.push(
  { id: 'stad1', who: 'THE CITY COUNCIL', when: X => X.W.prog && X.W.prog.fac.stad < 5, txt: X => `The city is voting on a bond to renovate your stadium. Your voice could swing it, but campaigning eats into recruiting time.`,
    ch: [['CAMPAIGN FOR IT', X => [YE.rp(X, -10), YE.due(X, 'stad2', 3)]], ['STAY OUT OF POLITICS', X => [YE.sec(X, 1)]]] },
  { id: 'stad2', follow: true, who: 'THE BOND VOTE', txt: X => `The bond passed by 212 votes. The boosters want a team worthy of a new stadium.`,
    ch: [['PROMISE THEM A BIG SEASON', X => [YE.cash(X, 1.5), YE.sec(X, -2), YE.due(X, 'stad3', 3)]], ['THANK THE VOTERS', X => [YE.sec(X, 2), YE.due(X, 'stad3', 3)]]] },
  { id: 'stad3', follow: true, who: 'RIBBON CUTTING', txt: X => `The first phase of the renovation is done. New seats, new lights, new sound.`,
    ch: [['CUT THE RIBBON', X => { const f = X.W.prog.fac; if (f.stad < 5) f.stad++; return ['STADIUM upgraded', YE.mor(X, 3)]; }]] },
  { id: 'qb1', who: 'YOUR BACKUP QB', txt: X => `Your backup quarterback asks for a meeting. He thinks he's better than the starter and wants a real shot, or he's entering the portal.`,
    ch: [['PROMISE HIM A SERIES EACH GAME', X => [YE.mor(X, 1), YE.due(X, 'qb2', 3)]], ['TELL HIM TO WAIT HIS TURN', X => rnd() < 0.5 ? [YE.mor(X, -2), 'he plans to transfer after the season'] : [YE.mor(X, 1), 'he stays and competes']]] },
  { id: 'qb2', follow: true, who: 'THE QB ROOM', txt: X => `The backup played well in his series. Now the starter's parents are calling the athletic department.`,
    ch: [['STICK WITH THE STARTER', X => [YE.mor(X, 1), YE.sec(X, -1)]], ['OPEN COMPETITION', X => [YE.mor(X, -2), YE.due(X, 'qb3', 2)]]] },
  { id: 'qb3', follow: true, who: 'THE LOCKER ROOM', txt: X => `The quarterback competition split the locker room. The seniors want you to address it.`,
    ch: [['TEAM MEETING', X => [YE.mor(X, 6)]], ['LET THE CAPTAINS HANDLE IT', X => rnd() < 0.6 ? [YE.mor(X, 3)] : [YE.mor(X, -4), 'it gets worse before it gets better']]] },
  { id: 'band', who: 'THE BAND DIRECTOR', txt: X => `The marching band needs your practice field for two afternoons to rehearse the halftime show.`,
    ch: [['SHARE THE FIELD', X => [YE.mor(X, -1), YE.sec(X, 2)]], ['SAY NO', X => [YE.sec(X, -1)]]] },
  { id: 'docu', who: 'A DOCUMENTARY CREW', txt: X => `A streaming show wants to follow your program for a season. Recruits love it. Players hate cameras in the locker room.`,
    ch: [['LET THEM IN', X => [YE.rec(X, 4), YE.mor(X, -3)]], ['PRACTICES ONLY', X => [YE.rec(X, 2)]], ['NO CAMERAS', X => [YE.mor(X, 1)]]] },
  { id: 'legend', who: 'A PROGRAM LEGEND', txt: X => `The greatest player in school history offers to speak to the team before the next game.`,
    ch: [['GIVE HIM THE LOCKER ROOM', X => [YE.mor(X, 5)]], ['INVITE RECRUITS TOO', X => [YE.mor(X, 2), YE.rec(X, 3)]]] },
  { id: 'storm', who: 'WEATHER SERVICE', txt: X => `Lightning will shut down practice for two days this week.`,
    ch: [['FILM SESSIONS INDOORS', X => [YE.mor(X, -1), YE.xp(X, 50)]], ['GIVE THEM THE DAYS OFF', X => [YE.mor(X, 3)]]] },
);

// ---------------------------------------------------------------------
// clicks
// ---------------------------------------------------------------------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x47"]'); if (!b) return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.click(); } catch (e) { }
  const d = b.dataset, save = () => (X30UI.mode === 'career' ? x31Save() : x30Save());
  if (d.act === 'x47Set') return modal(x47SetHtml());
  if (d.act === 'x47O') {
    const S = x47S(), v = d.k === 'scene' ? d.v : +d.v;
    S[d.k] = v; save(); return modal(x47SetHtml());
  }
  if (d.act === 'x47PS' || d.act === 'x47PL') {
    const C = window.X31C; if (!C) return;
    const S = x47S(C), i = +d.i;
    if (d.act === 'x47PS') { S.pre[i] = {}; for (const k of X47_PK) S.pre[i][k] = C.plan[k] || 0; save(); toast(`Saved preset ${i + 1}.`); }
    else {
      const P = S.pre[i]; if (!P) return;
      const old = Object.assign({}, C.plan); Object.assign(C.plan, P);
      if (x31PlanCost(C.plan) > x31Energy(C)) { Object.assign(C.plan, old); return toast('Not enough energy for that preset this week.', true); }
      save(); x31Render(); toast(`Loaded preset ${i + 1}.`);
    }
    return modal(x47SetHtml());
  }
  if (d.act === 'x47Go') { closeModal(); x47Bypass = true; return X30UI.mode === 'career' ? x31PlayWeek(d.m) : x30PlayUser(d.m); }
  if (d.act === 'x47NoWarn') { x47S().warn = 0; save(); closeModal(); return toast('Warnings off. Turn them back on in SETTINGS.'); }
  if (d.act === 'x47SimTo') {
    const C = window.X31C;
    if (X30UI.mode === 'career' ? C && C.ev : X30UI.W && X30UI.W.ev) { toast('Make this week\'s decision first (top of the page).', true); return window.scrollTo(0, 0); }
    return x47SimMenu();
  }
  if (d.act === 'x47Sim') return x47SimTo(d.t);
}, true);

(function () {
  const st = document.createElement('style');
  st.textContent = `.x47col{display:flex;flex-direction:column;gap:6px;align-items:center}.x47dig{max-height:50vh;overflow:auto;margin:6px 0;line-height:1.7}
  .btn.xs.on{background:#ffd000;color:#000}`;
  document.head.appendChild(st);
})();
