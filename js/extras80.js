// =====================================================================
// extras80 (v1.34) Career Mode: a great game wins the head coach over
// An A game used to add only +3 to the head coach relationship. Now the
// better the game, the bigger the jump (on top of the usual +3):
//   A game            +7 more (+10 in all) and +3 coach trust
//   big game (24+)    +12 more (+15) and +5 trust
//   monster game (32+) +17 more (+20) and +8 trust
// (points use the same scale as the game grade, where 16 is an A)
// =====================================================================
'use strict';
function x80Pts(p, l) {
  l = l || {};
  return ({
    QB: (l.pyds || 0) / 25 + (l.ptd || 0) * 4 - (l.int || 0) * 4 + (l.rush || 0) / 10,
    RB: (l.rush || 0) / 10 + (l.rutd || 0) * 6 + (l.ryds || 0) / 10,
    WR: (l.ryds || 0) / 9 + (l.rtd || 0) * 6 + (l.rec || 0),
    TE: (l.ryds || 0) / 8 + (l.rtd || 0) * 6 + (l.rec || 0),
    OL: 10 - (l.sa || 0) * 4 + 4,
    DL: (l.tkl || 0) * 1.5 + (l.sack || 0) * 5 + (l.qbp || 0) * 1.5,
    LB: (l.tkl || 0) * 1.3 + (l.sack || 0) * 4 + (l.pd || 0) * 3 + (l.dint || 0) * 6,
    CB: (l.tkl || 0) + (l.pd || 0) * 4 + (l.dint || 0) * 8,
    S: (l.tkl || 0) + (l.pd || 0) * 4 + (l.dint || 0) * 8,
    K: (l.fgm || 0) * 4 + (l.xp || 0) - (l.fgx || 0) * 4 + 3,
    P: (l.pnt || 0) * 1.5 + (l.i20 || 0) * 3 + 5,
  })[p.pos] || 0;
}
// how much a game is worth to the head coach: [extra relationship, trust, what he says]
function x80Bonus(p, grade, line) {
  if (grade !== 'A') return null;
  const pts = x80Pts(p, line);
  if (pts >= 32) return [17, 8, 'Head coach: "That was one of the best games I\'ve ever coached." (+20 relationship, +8 trust)'];
  if (pts >= 24) return [12, 5, 'Head coach: "That\'s the guy we recruited." (+15 relationship, +5 trust)'];
  return [7, 3, 'Head coach: "That\'s what I\'m talking about." (+10 relationship, +3 trust)'];
}
const _x80After = x31AfterWeek;
x31AfterWeek = function () {
  try {
    const C = X31C, R = C && C.lastRecap;
    if (R && C.stage === 'college' && R.line !== 'DID NOT PLAY' && typeof x39RelAdd === 'function') {
      const b = x80Bonus(x31Me(), R.grade, C._line);
      if (b) {
        x39RelAdd(C, 'hc', b[0], `huge game vs ${R.opp}`);
        C.trust = clamp(C.trust + b[1], 0, 100);
        R.notes.push(b[2]);
      }
    }
  } catch (e) { console.warn('x80', e); }
  return _x80After.apply(this, arguments);
};
