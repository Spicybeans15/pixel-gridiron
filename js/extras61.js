// =====================================================================
// extras61: Phase A2, a CPU that coaches like a person
// - situation-aware run/pass mix (score, time, down and distance)
// - each coach has a 4th-down personality (league-wide about 70% go on 4th and 1)
// - chases what's working, plays safe after a sack or a pick
// - reads personnel mismatches and tells you what it's attacking
// - remembers your run/pass habits by down (ADAPTIVE CPU setting) and gives you a halftime tell
// - play-action punishes a defense that's sitting on the run
// - small, believable coaching mistakes
// =====================================================================
'use strict';
SETTING_ROWS.push(['x61adapt', 'ADAPTIVE CPU', [['off', 'OFF'], ['normal', 'NORMAL'], ['aggressive', 'AGGRESSIVE']], 'The CPU defense learns your run/pass habits by down and leans against them. You get a one-line tell at halftime. Daily Challenge and ranked arcade games always use NORMAL.']);
if (GSET.x61adapt == null) GSET.x61adapt = 'normal';
function x61Adapt() { return x60IsRanked() ? 'normal' : (GSET.x61adapt || 'normal'); }

// ---------------------------------------------------------------------
// the play mix
// ---------------------------------------------------------------------
function x61SecsLeft() { return M.qtr >= 5 ? M.clock : (4 - M.qtr) * M.qlen + M.clock; }
function x61Ctx() { return { margin: scoreDiff(), secsLeft: x61SecsLeft(), down: M.down, dist: M.togo, yardLine: M.los }; }
function x61PassWeight(c) {
  let w = c.down === 1 ? 0.5 : c.dist >= 7 ? 0.7 : c.dist <= 2 ? 0.35 : 0.55;
  if (c.down === 3 && c.dist >= 4) w = Math.max(w, 0.8);
  if (c.secsLeft <= 300) {
    if (c.margin <= -9) w = Math.max(w, 0.86);
    else if (c.margin < 0 && c.secsLeft <= 120) w = Math.max(w, 0.75);
    else if (c.margin > 0) w = Math.min(w, 0.3); // ahead late: run the clock
  }
  if (c.yardLine >= 97) w = Math.min(w, 0.45);
  return clamp(w, 0.05, 0.95);
}
function x61Coach(ctx) {
  const id = ctx && ctx.team ? (ctx.team.id || 0) : 0;
  const style = ctx && (ctx.x104style || (ctx.team && ctx.team.x104style));
  let agg = 0.55 + ((id * 37 + 11) % 36) / 100;
  if (style === 'aggressive') agg = Math.max(agg, 0.82);
  if (style === 'conservative') agg = Math.min(agg, 0.6);
  return { agg, err: 0.4 + ((id * 13) % 10) / 10 };
}
function x61GoForIt(coach, c) {
  let p = coach.agg * (c.dist <= 1 ? 1 : c.dist <= 2 ? 0.7 : c.dist <= 4 ? 0.3 : 0.05);
  if (c.yardLine < 35) p *= 0.4;
  if (c.secsLeft <= 300 && c.margin < 0) p = Math.max(p, 0.85);
  return rnd() < p;
}
function x61Side() { return M.poss; }
function x61Mem() { return M.x61 || (M.x61 = { last: {}, safe: {}, tend: {}, tellShown: false, edge: {} }); }
const X61_DEEP = ['go', 'post', 'fade', 'seam', 'corner', 'deepOver', 'glance', 'sail', 'wheel'];
const _x61Off = cpuOffPlay;
cpuOffPlay = function () {
  try {
    if (!M || M.twoPt || M.opts.practice) return _x61Off.apply(this, arguments);
    // the older AI (late sideline throws, quick throws on blitzes, sneaks, coach styles) decides first
    const was = M.x15Beat; M.x15Beat = false;
    const orig = _x61Off.apply(this, arguments);
    const beat = M.x15Beat; M.x15Beat = was || beat;
    const S = x61Mem(), side = x61Side(), pb = OFF_PLAYBOOKS[offC().offPB].plays;
    if (!pb.includes(orig) || beat) return orig;
    if (M.qtr >= 4 && M.clock < 150 && scoreDiff() < 0) return orig;
    const last = S.last[side];
    // chase what's working: the same concept again
    if (last && last.hot >= 2 && rnd() < 0.5) { last.hot = 0; return last.play; }
    let w = x61PassWeight(x61Ctx());
    const edge = S.edge[side]; if (edge === 'run') w -= 0.1; else if (edge === 'pass') w += 0.1;
    // after a sack or a pick: something safe
    if (S.safe[side] > 0) {
      S.safe[side]--;
      const safe = pb.filter(p => p.t === 'run' || (p.t === 'pass' && !(p.r || []).some(r => X61_DEEP.includes(r))));
      if (safe.length) return pick(safe);
    }
    if (typeof x57On === 'function' && x57On()) return orig; // the coach's style picks run or pass
    const want = rnd() < w ? 'pass' : 'run';
    const opts = pb.filter(p => p.t === want);
    return pick(opts.length ? opts : pb);
  } catch (e) { console.warn('x61 off', e); return _x61Off.apply(this, arguments); }
};
const _x61Fourth = cpuFourthDown;
cpuFourthDown = function () {
  const d = _x61Fourth.apply(this, arguments);
  try {
    if (M.x60ot) return d;
    const c = x61Ctx(), coach = x61Coach(offC());
    const lateChase = c.secsLeft <= 300 && c.margin < 0;
    if (!lateChase && c.dist <= 4 && c.yardLine >= 35 && c.yardLine <= 75) {
      if (x61GoForIt(coach, c)) return 'go';
      return d === 'fg' ? 'fg' : 'punt';
    }
  } catch (e) { console.warn(e); }
  return d;
};

// ---------------------------------------------------------------------
// what happened on the last play: concepts that work, sacks and picks, your habits
// ---------------------------------------------------------------------
const _x61Finish = finishPlayCore;
finishPlayCore = function () {
  try {
    const P = M.play, r = P && P.result;
    if (P && r && !P.kick && !M.twoPt && P.op) {
      const S = x61Mem(), side = M.poss, g = r.spot != null ? r.spot - M.los : 0;
      if (!offC().isUser) {
        const L = S.last[side];
        if (L && L.play.n === P.op.n) L.hot = g >= 8 ? L.hot + 1 : 0;
        else S.last[side] = { play: P.op, hot: g >= 8 ? 1 : 0 };
        if (r.kind === 'sack' || P.turnover) S.safe[side] = 1 + (rnd() < 0.5 ? 1 : 0);
      } else x61Note(P.op);
    }
  } catch (e) { console.warn('x61 fin', e); }
  return _x61Finish.apply(this, arguments);
};
// your habits by down: play-action counts as a pass, never as a run
function x61Note(op) {
  const S = x61Mem(), key = M.down >= 3 ? '3rd' : M.down === 2 ? '2nd' : '1st';
  const T = S.tend[key] || (S.tend[key] = { run: 0, pass: 0 });
  if (op.t === 'run' && op.drop !== 'pa') T.run++; else T.pass++;
}
function x61Lean(key) {
  const T = x61Mem().tend[key]; if (!T) return null;
  const n = T.run + T.pass; if (n < 4) return null;
  if (T.run / n >= 0.7) return 'run'; if (T.pass / n >= 0.7) return 'pass'; return null;
}
const _x61Def = cpuDefPlay;
cpuDefPlay = function () {
  let p = _x61Def.apply(this, arguments);
  try {
    const ad = x61Adapt(); if (ad === 'off' || !offC().isUser) return p;
    const key = M.down >= 3 ? '3rd' : M.down === 2 ? '2nd' : '1st', lean = x61Lean(key);
    if (!lean) return p;
    const runStop = q => q.fr === '46' || q.cov === 'c1' || q.cov === 'c0';
    const fits = lean === 'run' ? runStop(p) : !runStop(p);
    if (!fits && rnd() < (ad === 'aggressive' ? 0.8 : 0.5)) p = _x61Def.apply(this, arguments);
  } catch (e) { console.warn(e); }
  return p;
};
// play-action against a defense sitting on the run
const _x61Setup = setupPlay;
setupPlay = function (op, dp) {
  const r = _x61Setup.apply(this, arguments);
  try {
    const P = M.play;
    if (P && op && op.drop === 'pa' && offC().isUser) {
      const key = M.down >= 3 ? '3rd' : M.down === 2 ? '2nd' : '1st';
      if (x61Lean(key) === 'run' || (dp && (dp.fr === '46' || dp.cov === 'c0'))) P.x61pa = true;
    }
  } catch (e) { console.warn(e); }
  return r;
};
const _x61A = A;
A = function (e, k) {
  let v = _x61A.apply(this, arguments);
  try { if (M.play && M.play.x61pa && e.side === 'off' && (k === 'tha' || k === 'cth' || k === 'spd')) v += 2; } catch (er) { }
  return v;
};

// ---------------------------------------------------------------------
// personnel: lean on the biggest edge each drive, and say so
// ---------------------------------------------------------------------
function x61Avg(ctx, pos, k, n) { const a = ((ctx.Lfull && ctx.Lfull[pos]) || []).slice(0, n).filter(Boolean); return a.length ? a.reduce((s, p) => s + (p.a[k] || 60), 0) / a.length : 60; }
function x61Edge(off, def) {
  const run = x61Avg(off, 'OL', 'blk', 5) + x61Avg(off, 'RB', 'str', 1) / 2 - x61Avg(def, 'DL', 'prs', 4) - x61Avg(def, 'LB', 'tck', 3) / 2;
  const pass = x61Avg(off, 'WR', 'spd', 3) + x61Avg(off, 'WR', 'cth', 3) - x61Avg(def, 'CB', 'cov', 3) - x61Avg(def, 'CB', 'spd', 3);
  if (Math.max(run, pass) < 4) return null;
  return run > pass ? { k: 'run', txt: 'THEY\'RE RUNNING AT YOUR FRONT' } : { k: 'pass', txt: 'THEY\'RE ATTACKING YOUR CORNERS' };
}
let _x61LastPoss = null;
const _x61TPC = toPlaycall;
toPlaycall = function () {
  try {
    if (M && M.phase !== 'final') {
      const off = offC(), def = defC();
      if (_x61LastPoss !== M.poss) {
        _x61LastPoss = M.poss;
        if (!off.isUser && def.isUser) {
          const ed = x61Edge(off, def), S = x61Mem();
          S.edge[M.poss] = ed ? ed.k : null;
          if (ed && rnd() < 0.5) queueBanner('SCOUTING', ed.txt, 1.3, '#9fd8ff');
        }
      }
      // a believable mistake: a wasted timeout from a sloppy CPU sideline
      if (!off.isUser && def.isUser && off.to > 0 && M.qtr <= 3 && rnd() < 0.004 * x61Coach(off).err) {
        off.to--; queueBanner('TIMEOUT', `${off.team.abbr} WASTES ONE`, 1.1, '#9a9ab0');
      }
    }
  } catch (e) { console.warn(e); }
  return _x61TPC.apply(this, arguments);
};
function x61Tell() {
  const S = M && M.x61; if (!S) return null;
  for (const [key, txt] of [['3rd', '3RD DOWN'], ['1st', '1ST DOWN'], ['2nd', '2ND DOWN']]) {
    const lean = x61Lean(key);
    if (lean) return `THEY SEE YOU ${lean === 'run' ? 'RUN' : 'THROW'} ON ${txt}`;
  }
  return null;
}
// the halftime tell
const _x61CQ = checkQuarter;
checkQuarter = function () {
  const q = M.qtr;
  const r = _x61CQ.apply(this, arguments);
  try {
    if (q === 2 && M.qtr === 3 && x61Adapt() !== 'off') { const t = x61Tell(); if (t && (M.T.home.isUser || M.T.away.isUser)) queueBanner('DEFENSE ADJUSTS', t, 1.8, '#ffd000'); }
  } catch (e) { }
  return r;
};
