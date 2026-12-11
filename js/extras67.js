// =====================================================================
// extras67: Phase B3, Quick Play and Exhibition
// - PARTY RULES: NO FLAGS, LONG BOMB (40+ yard TDs score 9), SUDDEN DEATH,
//   4 DOWNS ALWAYS, BACKYARD (no kickoffs or punts, start at the 25),
//   SURVIVAL (each TD tires the scoring offense)
// - FIRST TO 21 and FIRST TO 3 TDs game lengths
// - RUN IT BACK (same teams, sides swapped) and NEW MATCHUP on the final screen
// Party games give coins but never touch records or career highs (x60IsParty).
// =====================================================================
'use strict';
const X67_PRESETS = {
  nofl: { n: 'NO FLAGS', d: 'No penalties at all.' },
  longbomb: { n: 'LONG BOMB', d: 'Touchdowns from 40+ yards out score 9.' },
  sudden: { n: 'SUDDEN DEATH', d: 'First score wins.' },
  fourdowns: { n: '4 DOWNS ALWAYS', d: 'No punts or field goals. Go for it.' },
  backyard: { n: 'BACKYARD', d: 'No kickoffs or punts. Every drive starts at the 25.' },
  survival: { n: 'SURVIVAL', d: 'Every touchdown tires out the team that scored.' },
};
function x67Rule(id) { const o = M && M.opts; return !!(o && o.x67rule === id); }
function x67Apply(cfg, rule, firstTo) {
  if (rule && X67_PRESETS[rule]) { cfg.x67rule = rule; cfg.party = true; }
  if (rule === 'sudden') cfg.firstTo = 1;
  if (firstTo) { cfg.firstTo = firstTo; cfg.party = true; }
  return cfg;
}

// NO FLAGS
const _x67Pen = rollPenalty;
rollPenalty = function () { if (x67Rule('nofl')) return null; return _x67Pen.apply(this, arguments); };
const _x67Pre = preSnapFlag;
preSnapFlag = function () { if (x67Rule('nofl')) return; return _x67Pre.apply(this, arguments); };

// LONG BOMB and SURVIVAL: watch every touchdown
const _x67Core = finishPlayCore;
finishPlayCore = function () {
  let o = null, los = 0, before = null, kind = null, spot = null;
  try { const P = M.play, r = P && P.result; if (r) { o = M.poss; los = M.los; kind = r.kind; spot = r.spot; before = M.score[o]; } } catch (e) { }
  const ret = _x67Core.apply(this, arguments);
  try {
    if (o && kind === 'td' && M.score[o] === before + 6) {
      const yds = Math.round((spot != null ? spot : 100) - los);
      M.x67lastTd = { side: o, yds };
      if (x67Rule('longbomb') && yds >= 40) { M.score[o] += 3; queueBanner('LONG BOMB!', `${yds} YARDS · 9 POINTS`, 1.6, '#ff9a3c'); }
      if (x67Rule('survival')) { M.x67tired = M.x67tired || { home: 0, away: 0 }; M.x67tired[o]++; queueBanner('SURVIVAL', `${M.T[o].team.abbr} OFFENSE -${M.x67tired[o] * 3}`, 1.3, '#ff6060'); }
    }
  } catch (e) { console.warn('x67 td', e); }
  return ret;
};
const _x67A = A;
A = function (e, k) {
  const v = _x67A.apply(this, arguments);
  try { if (M && M.x67tired && e && e.side === 'off' && M.x67tired[M.poss]) return v - M.x67tired[M.poss] * 3; } catch (er) { }
  return v;
};

// 4 DOWNS ALWAYS and BACKYARD: the CPU always goes for it
const _x67Fourth = cpuFourthDown;
cpuFourthDown = function () { if (x67Rule('fourdowns') || x67Rule('backyard')) return 'go'; return _x67Fourth.apply(this, arguments); };
// BACKYARD: no kickoffs, the receiving team starts at its 25
const _x67Ko = kickoffTo;
kickoffTo = function (side, sub, from) {
  if (!x67Rule('backyard')) return _x67Ko.apply(this, arguments);
  M.poss = side; M.down = 1; M.togo = 10; M.los = 25; M.ballY = MID_Y;
  queueBanner('BACKYARD BALL', `${M.T[side].team.abbr} FROM THE 25`, 1.1, '#ffffff');
  queueBanner(null, null, 0, null, () => toPlaycall());
};

// FIRST TO X: the clock stands still and the game ends at the target
const _x67Update = update;
update = function (dt) {
  const r = _x67Update.apply(this, arguments);
  try {
    const o = M && M.opts;
    if (o && o.firstTo && M.phase !== 'final') {
      if (M.qtr <= 4 && M.clock < M.qlen) M.clock = M.qlen;
      const goal = o.firstTo, tds = o.firstToTd;
      const hit = s => tds ? (M.x67tds && M.x67tds[s] >= tds) : M.score[s] >= goal;
      if ((hit('home') || hit('away')) && !(M.banner && M.banner.text)) endGame();
    }
  } catch (e) { console.warn('x67 first to', e); }
  return r;
};
const _x67Core2 = finishPlayCore;
finishPlayCore = function () {
  const before = M && M.score ? { home: M.score.home, away: M.score.away } : null;
  const r = _x67Core2.apply(this, arguments);
  try {
    if (before && M.opts && M.opts.firstToTd) {
      M.x67tds = M.x67tds || { home: 0, away: 0 };
      for (const s of ['home', 'away']) if (M.score[s] - before[s] >= 6) M.x67tds[s]++;
    }
  } catch (e) { }
  return r;
};

// RUN IT BACK and NEW MATCHUP
let _x67Last = null;
const _x67Start = startMatch;
startMatch = function (cfg) {
  try {
    if (cfg && cfg.exhibition && !cfg.practice && !cfg.daily && !cfg.arcade && !cfg.franchise && !cfg.scenario && !cfg.two && !cfg.x16cup && !cfg.x16fantasy && !cfg.playoff && !cfg.x24 && !cfg.x30) _x67Last = Object.assign({}, cfg);
    else _x67Last = null;
  } catch (e) { }
  return _x67Start.apply(this, arguments);
};
function x67RunBack() {
  if (!_x67Last) return false;
  const c = Object.assign({}, _x67Last);
  const sw = { home: c.away, away: c.home, homeOff: c.awayOff, homeDef: c.awayDef, awayOff: c.homeOff, awayDef: c.homeDef, userSide: c.userSide === 'home' ? 'away' : 'home' };
  Object.assign(c, sw);
  try { const f = document.querySelector('#final'); if (f) f.classList.remove('on'); } catch (e) { }
  window.LEAGUE = null;
  startMatch(c);
  return true;
}
function x67NewMatchup() {
  if (!_x67Last) return false;
  const teams = xExTeams(), c = Object.assign({}, _x67Last), us = c.userSide === 'home' ? c.home : c.away;
  let o = pick(teams); while (o === us || o.abbr === us.abbr) o = pick(teams);
  if (c.userSide === 'home') { c.away = o; c.awayOff = o.offPB; c.awayDef = o.defPB; } else { c.home = o; c.homeOff = o.offPB; c.homeDef = o.defPB; }
  try { const f = document.querySelector('#final'); if (f) f.classList.remove('on'); } catch (e) { }
  window.LEAGUE = null;
  startMatch(c);
  return true;
}
const _x67Final = GameUI.showFinal;
GameUI.showFinal = function () {
  _x67Final.apply(this, arguments);
  try {
    if (!_x67Last || !M || !M.opts || M.opts.franchise) return;
    const box = document.querySelector('#final .center');
    if (box && !box.querySelector('[data-act="x67Back"]')) box.insertAdjacentHTML('afterbegin', '<button class="btn" data-act="x67Back">RUN IT BACK ▶</button><button class="btn" data-act="x67New">NEW MATCHUP</button>');
    if (M.opts.x67rule) { const h = document.querySelector('#final h2'); if (h && !h.querySelector('.x67tag')) h.insertAdjacentHTML('beforeend', ` <small class="x67tag">${X67_PRESETS[M.opts.x67rule].n}</small>`); }
  } catch (e) { console.warn('x67 final', e); }
};
document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('[data-act="x67Back"],[data-act="x67New"]'); if (!b) return;
  e.stopPropagation();
  if (b.dataset.act === 'x67Back') x67RunBack(); else x67NewMatchup();
}, true);

// the Exhibition setup gets PARTY RULES and FIRST TO X pickers
const _x67Ex = typeof showExhibition === 'function' ? showExhibition : null;
if (_x67Ex) {
  showExhibition = function () {
    const r = _x67Ex.apply(this, arguments);
    try {
      const q = document.querySelector('#exQ');
      if (q && !document.querySelector('#x67rule')) {
        q.insertAdjacentHTML('afterend', `<label>Party rules</label><select id="x67rule"><option value="">NONE (STANDARD GAME)</option>${Object.entries(X67_PRESETS).map(([k, v]) => `<option value="${k}">${v.n}: ${v.d}</option>`).join('')}</select>
          <label>Win condition</label><select id="x67first"><option value="">PLAY THE CLOCK</option><option value="21">FIRST TO 21</option><option value="td3">FIRST TO 3 TDs</option></select>`);
      }
    } catch (e) { console.warn('x67 ex', e); }
    return r;
  };
}
const _x67ExStart = exStart;
exStart = function () {
  const rule = (document.querySelector('#x67rule') || {}).value || '', first = (document.querySelector('#x67first') || {}).value || '';
  if (!rule && !first) return _x67ExStart.apply(this, arguments);
  const real = startMatch;
  startMatch = function (cfg) {
    startMatch = real;
    x67Apply(cfg, rule, first === '21' ? 21 : first === 'td3' ? 99 : 0);
    if (first === 'td3') cfg.firstToTd = 3;
    return real.call(this, cfg);
  };
  try { return _x67ExStart.apply(this, arguments); } finally { startMatch = real; }
};
