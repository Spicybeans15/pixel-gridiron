// =====================================================================
// extras58 (v1.05): new looks
// - the 3-3-5 Stack front and its own defensive playbook
// - simulated pressures: linebackers walk up like a blitz, then drop
// - Empty and Heavy formations with new plays in every offensive book
// - disguised coverages: the computer defense shows one safety shell
//   before the snap and plays another after it
// =====================================================================
'use strict';

// spacing matches the wider line from extras9 (DL at 1.6 deep, inline tight ends at 8.4, run lanes x1.8)
FRONTS['335'] = { name: '3-3-5 Stack', ids: { DL: 3, LB: 3, CB: 3, S: 2 }, DL: [[1.6, -5], [1.6, 0], [1.6, 5]], LB: [[5, -5.5], [5, 0], [5, 5.5]] };
FORMS.empty = { name: 'Shotgun Empty', qb: [-5, 0], skill: [['WR', -0.5, -19], ['WR', -1.5, -14], ['RB', -1.5, -8.4], ['WR', -1.5, 11], ['WR', -0.5, 19]] };
FORMS.heavy = { name: 'I-Form Heavy', qb: [-1.2, 0], skill: [['TE', -1, -8.4], ['TE', -1, 8.4], ['WR', -0.5, 19], ['FB', -4.2, 0], ['RB', -7, 0]] };
const x58Lane = path => path.map(([dx, dy]) => [dx, Math.abs(dy) < 5 ? +(dy * 1.8).toFixed(2) : dy]);

DEF_PLAYBOOKS['3-3-5 Stack'] = {
  tag: 'Stacked linebackers and 5 defensive backs: disguise, then bring it from anywhere',
  plays: [
    { n: 'Stack Cover 3', fr: '335', cov: 'c3', rush: [] },
    { n: 'Stack Quarters', fr: '335', cov: 'c4', rush: [] },
    { n: 'Stack Cover 1', fr: '335', cov: 'c1', rush: ['LB2'] },
    { n: 'Stack Fire', fr: '335', cov: 'c3', rush: ['LB1', 'LB3'], drop: ['DL1'] },
    { n: 'Stack Zero', fr: '335', cov: 'c0', rush: ['LB1', 'LB2', 'LB3'] },
    { n: 'Stack Cover 6', fr: '335', cov: 'c6', rush: [] },
    { n: 'Stack Sim', fr: '335', cov: 'c3', rush: ['CB3'], drop: ['DL3'], sim: 1 },
    { n: 'Stack 2-Man', fr: '335', cov: '2m', rush: [] },
  ],
};
const X58_SIM = {
  '4-3 Over': { n: 'Sim Cross', fr: '43', cov: 'c3', rush: ['LB2'], drop: ['DL1'], sim: 1 },
  '3-4 Odd': { n: 'Creeper', fr: '34', cov: 'c3', rush: ['LB1', 'LB2'], drop: ['DL2'], sim: 1 },
  'Tampa 2': { n: 'Tampa Sim', fr: '43', cov: 'c3', rush: ['LB1'], drop: ['DL4'], sim: 1 },
  'Nickel 4-2-5': { n: 'Nickel Creeper', fr: 'nickel', cov: 'c3', rush: ['LB2'], drop: ['DL4'], sim: 1 },
  '46 Bear': { n: 'Bear Sim', fr: '46', cov: 'c3', rush: ['LB2'], drop: ['DL1'], sim: 1 },
  'Dime 4-1-6': { n: 'Dime Sim', fr: 'dime', cov: 'c3', rush: ['LB1'], drop: ['DL4'], sim: 1 },
};
for (const k in X58_SIM) if (DEF_PLAYBOOKS[k] && !DEF_PLAYBOOKS[k].plays.some(p => p.n === X58_SIM[k].n)) DEF_PLAYBOOKS[k].plays.push(X58_SIM[k]);

const X58_OFF = {
  'West Coast': [
    { n: 'Empty Stick', f: 'empty', t: 'pass', drop: 'q', r: ['slant', 'stick', 'flat', 'stick', 'slant'] },
    { n: 'Heavy Boot', f: 'heavy', t: 'pass', drop: 'boot', r: ['drag', 'flat', 'deepOver', 'pp', 'swing'] },
  ],
  'Air Raid': [
    { n: 'Empty Mesh', f: 'empty', t: 'pass', drop: '5', r: ['corner', 'shallow', 'checkdown', 'shallow', 'go'] },
    { n: 'Empty Y-Stick', f: 'empty', t: 'pass', drop: 'q', r: ['go', 'stick', 'flat', 'stick', 'go'] },
  ],
  'Air Coryell': [
    { n: 'Empty Verticals', f: 'empty', t: 'pass', drop: '5', r: ['go', 'seam', 'checkdown', 'seam', 'go'] },
    { n: 'Heavy Max Post', f: 'heavy', t: 'pass', drop: '7', r: ['pp', 'post', 'go', 'pp', 'pp'] },
  ],
  'Shanahan Wide Zone': [
    { n: 'Heavy Outside Zone', f: 'heavy', t: 'run', c: 4, path: [[-5.5, 3], [-1, 7], [4, 9], [16, 9]], r: ['blk', 'blk', 'blk', 'blk'] },
    { n: 'Heavy PA Shot', f: 'heavy', t: 'pass', drop: 'pa', r: ['pp', 'post', 'go', 'pp', 'flat'] },
  ],
  'Erhardt-Perkins': [
    { n: 'Heavy Power', f: 'heavy', t: 'run', c: 4, path: [[-5, 0.5], [0, -1.5], [14, -2]], r: ['blk', 'blk', 'blk', 'blk'] },
    { n: 'Empty Ghost', f: 'empty', t: 'pass', drop: '5', r: ['post', 'flat', 'checkdown', 'corner', 'go'] },
  ],
  'Spread RPO': [
    { n: 'Empty QB Draw', f: 'empty', t: 'run', c: 'QB', delay: 0.6, path: [[-5, 0], [-3, 0.5], [2, 0.5], [16, 0.5]], r: ['go', 'go', 'go', 'go', 'go'] },
    { n: 'Heavy Read Keep', f: 'heavy', t: 'run', c: 'QB', path: [[-1.2, 0], [-1, -3], [3, -6], [16, -7]], r: ['blk', 'blk', 'blk', 'blk', 'blk'] },
  ],
};
for (const k in X58_OFF) if (OFF_PLAYBOOKS[k]) for (const p of X58_OFF[k]) if (!OFF_PLAYBOOKS[k].plays.some(q => q.n === p.n)) { if (p.t === 'run' && p.path) p.path = x58Lane(p.path); OFF_PLAYBOOKS[k].plays.push(p); }
// coach styles reach for the new sets
const _x58OSR = x57OffStyleRaw;
x57OffStyleRaw = function (op, o) {
  const m = _x58OSR.apply(this, arguments);
  if (op && op.f === 'heavy' && o === 'GROUND & POUND') return m * 1.6;
  if (op && op.f === 'empty' && (o === 'AIR IT OUT' || o === 'QUICK GAME')) return m * 1.5;
  return m;
};

// ---------- pre-snap: sim pressure walk-ups and disguises ----------
// disguises already exist (extras19: 30% of computer snaps, with the ROTATE! cue); the coach's style now sets how often
const X58_DIS = { "BEND DON'T BREAK": 0.45, LOCKDOWN: 0.35, SWARM: 0.3, 'BLITZ HAPPY': 0.22 };
function x58After(op, dp) {
  const P = M.play; if (!P || P.kick || !dp || (M.opts && M.opts.x24)) return;
  const los = M.los;
  // simulated pressure: the linebackers who will drop line up like blitzers, just off the defensive line
  if (dp.sim) for (const e of P.cov) if (e.pos === 'LB') { e.x = e.homeX = los + 3; }
  // a sim pressure only rushes 4: the computer offense's blitz memory (extras15) shouldn't count yours as a blitz
  if (dp.sim && !M.rebuild && defC().isUser && !offC().isUser && M.x15Blitz && M.x15Blitz.length) M.x15Blitz[M.x15Blitz.length - 1] = x57IsBlitz(dp);
  // disguise rate by coach style (re-rolled only on a fresh play, kept through audibles)
  if (M.rebuild || defC().isUser || M.twoPt || M.los >= 88 || dp.cov === 'pv' || typeof x19Disguise !== 'function') return;
  const sty = typeof x57Style === 'function' ? x57Style(defC().team) : { d: '' };
  const on = window._x58Force ? true : rnd() < (X58_DIS[sty.d] || 0.3);
  if (on !== !!M.x19Dis) { M.x19Dis = on; x19Disguise(on); }
}
// film room blitz %: sim pressures (4 rushers) are not blitzes
x54Tend = function (team) {
  const pl = x54DefPlays(team), n = Math.max(1, pl.length);
  const man = pl.filter(p => COVERAGES[p.cov] && COVERAGES[p.cov].man).length, bl = pl.filter(x57IsBlitz).length;
  return `Defense: <b>${esc(team.defPB)}</b> · about <b>${Math.round(man / n * 100)}%</b> man coverage and <b>${Math.round(bl / n * 100)}%</b> blitzes in their book.`;
};
const _x58Setup = setupPlay;
setupPlay = function (op, dp) {
  const r = _x58Setup.apply(this, arguments);
  try { x58After(op, dp); } catch (e) { console.warn('x58 setup', e); }
  return r;
};
