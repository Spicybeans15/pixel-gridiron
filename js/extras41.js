// =====================================================================
// extras41: Career Mode phase 3, a deeper high school year
// - HIGHLIGHT TAPE: every game cuts clips (SPEED, POWER, CLUTCH, SMARTS) and each
//   college weighs those clips its own way; one clutch rep a week adds a clip
// - offers arrive during the season when a school likes your tape enough
// - a national position ranking that moves every week
// - verbal commits, and flipping when a bigger school calls
// - every offer comes with a perk
// =====================================================================
'use strict';
const X41_T = { SPEED: 'SPEED', POWER: 'POWER', CLUTCH: 'CLUTCH', SMARTS: 'FOOTBALL IQ' };
const X41_PERKS = [
  ['EARLY ENROLLMENT', 'Enroll in January: +2 OVR before your first season', C => { const me = x31Me(); x30Grow(me, 2); }],
  ['STRENGTH STAFF', 'A personal lifting plan: +2 strength', C => { const me = x31Me(); me.a.str = Math.min(99, me.a.str + 2); me.ovr = calcOvr(me.pos, me.a); }],
  ['NIL STARTER DEAL', 'A $5,000 signing deal from a local business', C => { C.cash += 5000; }],
  ['FAMILY TICKETS', 'Season tickets for your family: family relationship +15', C => { C.rel = C.rel || { hc: 50, pc: 50, room: 55, riv: 40, fam: 70 }; C.rel.fam = Math.min(100, C.rel.fam + 15); }],
  ['FILM ROOM ACCESS', 'Study the playbook all summer: +2 awareness', C => { const me = x31Me(); me.a.awr = Math.min(99, me.a.awr + 2); me.ovr = calcOvr(me.pos, me.a); }],
  ['HEAD COACH\'S WORD', 'The head coach backs you: +10 coach trust', C => { C.trust = clamp(C.trust + 10, 0, 100); }],
  ['MEDIA DAY STAR', 'They put you on the poster: +1,000 fans', C => { C.fans += 1000; }],
];
function x41Hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return (n ^ (n >>> 15)) >>> 0; }
// what each school looks for on tape
function x41Wants(t) { const ks = Object.keys(X41_T), h = x41Hash(t.id * 7 + 3), a = ks[h % 4], b = ks[(h >> 3) % 4 === h % 4 ? (h % 4 + 1) % 4 : (h >> 3) % 4]; return [a, b]; }
function x41Weight(t, type) { const w = x41Wants(t); return type === w[0] ? 1.6 : type === w[1] ? 1.25 : 0.7; }
function x41Perk(id) { return X41_PERKS[x41Hash(id * 13 + 5) % X41_PERKS.length]; }
function x41Clips(C, line, won, close) {
  const pos = C.p.pos, v = k => line[k] || 0, out = [], add = (type, q, txt) => out.push({ type, q: clamp(q, 0.2, 1.5), txt });
  const tds = v('ptd') + v('rutd') + v('rtd');
  if (v('rush') >= 80) add('SPEED', v('rush') / 140, `${v('rush')} rushing yards`);
  if (v('ryds') >= 70) add('SPEED', v('ryds') / 120, `${v('ryds')} receiving yards`);
  if (v('pyds') >= 150) add('SMARTS', v('pyds') / 260, `${v('pyds')} passing yards`);
  if (pos === 'QB' && v('att') > 0 && !v('int')) add('SMARTS', 0.8, 'no interceptions');
  if (tds) add(pos === 'QB' ? 'SMARTS' : 'SPEED', 0.5 + tds * 0.3, `${tds} touchdown${tds > 1 ? 's' : ''}`);
  if (v('tkl') >= 5) add('POWER', v('tkl') / 9, `${v('tkl')} tackles`);
  if (v('sack')) add('POWER', 0.6 + v('sack') * 0.35, `${v('sack')} sack${v('sack') > 1 ? 's' : ''}`);
  if (v('dint') || v('pd') >= 2) add('SMARTS', 0.5 + v('dint') * 0.45 + v('pd') * 0.15, v('dint') ? `${v('dint')} interception${v('dint') > 1 ? 's' : ''}` : `${v('pd')} pass breakups`);
  if (pos === 'OL' && !v('sa')) add('POWER', 0.9, 'no sacks allowed');
  if (v('fgm')) add('CLUTCH', 0.5 + v('fgm') * 0.25, `${v('fgm')} field goal${v('fgm') > 1 ? 's' : ''}`);
  if (v('i20')) add('SMARTS', 0.5 + v('i20') * 0.3, `${v('i20')} punt${v('i20') > 1 ? 's' : ''} inside the 20`);
  if (won && close) add('CLUTCH', 0.9, 'won a close one');
  return out.slice(0, 4);
}
function x41Tape(C) { return C.tape || (C.tape = []); }
function x41Score(C, t) { return x41Tape(C).reduce((s, c) => s + c.q * x41Weight(t, c.type), 0); }
function x41Stars(C) { return Math.round(x31BaseStars(C.p.ovr) * 2) / 2; }
// offers during the season
function x41OfferWeek(C) {
  const st = x41Stars(C), have = new Set((C.hsOffers || []).map(o => o.id)), news = [];
  const pool = C.W.schools.filter(t => !have.has(t.id) && t.prest <= st + 1).map(t => ({ t, s: x41Score(C, t), need: 1.1 + t.prest * 0.85 })).filter(x => x.s >= x.need).sort((a, b) => b.t.prest - a.t.prest || b.s - a.s);
  for (const x of pool.slice(0, rnd() < 0.5 ? 1 : 2)) { (C.hsOffers || (C.hsOffers = [])).push({ id: x.t.id, wk: C.hsG.length }); news.push(x.t); }
  return news;
}
function x41Rank(C) {
  const st = x41Stars(C), tape = x41Tape(C).reduce((s, c) => s + c.q, 0);
  return clamp(Math.round(88 - st * 14 - tape * 2.2 + (x41Hash(C.p.id) % 7)), 1, 99);
}
// after each high school game
const _x41HsGrade = x34HsGrade;
x34HsGrade = function (C, hs, as, line) {
  try {
    const clips = x41Clips(C, line, hs > as, Math.abs(hs - as) <= 8);
    if (C.repClip && C.repClip.g === C.hsG.length) { clips.push(C.repClip.c); C.repClip = null; }
    const g = C.hsG.length + 1; for (const c of clips) x41Tape(C).push(Object.assign({ g }, c));
  } catch (e) { console.warn(e); }
  const prev = C.rank == null ? x41Rank(C) : C.rank;
  _x41HsGrade.apply(this, arguments);
  try {
    C.rankPrev = prev; C.rank = x41Rank(C);
    const got = x41OfferWeek(C);
    if (got.length) setTimeout(() => toast(`NEW OFFER${got.length > 1 ? 'S' : ''}: ${got.map(t => t.city).join(', ')}!`), 400);
    // a bigger school might try to flip your verbal
    const v = C.verbal != null ? C.W.schools[C.verbal] : null;
    if (v) { const big = got.find(t => t.prest > v.prest); if (big) C.flipFrom = big.id; }
    x31Save(); x31Render();
  } catch (e) { console.warn(e); }
};
// Senior Night: tape and in-season offers carry over
const _x41SN = x31SNGrade;
x31SNGrade = function (C, hs, as, line) {
  try { const clips = x41Clips(C, line, hs > as, Math.abs(hs - as) <= 8); for (const c of clips) x41Tape(C).push(Object.assign({ g: 5, sn: true }, c, { q: Math.min(1.5, c.q * 1.2) })); } catch (e) { }
  _x41SN.apply(this, arguments);
  try {
    const ids = new Set(C.offers.map(o => o.id));
    for (const o of C.hsOffers || []) if (!ids.has(o.id)) { const t = C.W.schools[o.id]; C.offers.push({ id: o.id, prom: x31Promise(C, t, false), honest: rnd() < 0.7, hs: true }); ids.add(o.id); }
    // a verbal is a promise both ways: that offer stays, even after a bad Senior Night
    if (C.verbal != null) { const i = C.offers.findIndex(o => o.id === C.verbal); if (i > 0) C.offers.unshift(C.offers.splice(i, 1)[0]); C.sel = 0; for (const o of C.offers) if (o.id === C.verbal) o.verbal = true; }
    for (const o of C.offers) o.perk = x41Perk(o.id)[0];
    x31Save();
  } catch (e) { console.warn(e); }
};
// the perk comes with you
const _x41Commit = x31Commit;
x31Commit = function () { try { const C = X31C, o = C.offers[C.sel || 0]; C.perkDue = o && o.perk ? o.perk : null; C.flipCost = C.verbal != null && o && o.id !== C.verbal; } catch (e) { } return _x41Commit.apply(this, arguments); };
const _x41Render = x31Render;
x31Render = function () {
  try {
    const C = window.X31C;
    if (C && C.stage === 'college' && C.perkDue) {
      const P = X41_PERKS.find(x => x[0] === C.perkDue); C.perkDue = null;
      if (P) { P[2](C); setTimeout(() => toast(`SIGNING PERK: ${P[0]}. ${P[1]}`), 300); }
      if (C.flipCost) { C.flipCost = false; C.trust = clamp(C.trust - 4, 0, 100); C.fans = Math.round(C.fans * 0.95); }
      x31Save();
    }
  } catch (e) { console.warn(e); }
  return _x41Render.apply(this, arguments);
};
function x41BoardHtml(C) {
  const off = (C.hsOffers || []).map(o => C.W.schools[o.id]), v = C.verbal != null ? C.W.schools[C.verbal] : null;
  const r = C.rank == null ? x41Rank(C) : C.rank, d = C.rankPrev != null ? C.rankPrev - r : 0;
  const T = x41Tape(C);
  const byType = Object.keys(X41_T).map(k => [k, T.filter(c => c.type === k).reduce((s, c) => s + c.q, 0)]);
  const flip = C.flipFrom != null && C.verbal != null && C.flipFrom !== C.verbal ? C.W.schools[C.flipFrom] : null;
  return `<div class="panel"><h3>NATIONAL RANKING</h3><p><b class="y" style="font-size:14px">#${r}</b> ${C.p.pos} IN THE NATION ${d > 0 ? `<b class="pos">▲ ${d}</b>` : d < 0 ? `<b class="neg">▼ ${-d}</b>` : ''}</p><p class="small muted">Your star rating and your highlight tape move it every week.</p></div>
    <div class="panel"><h3>HIGHLIGHT TAPE · ${T.length} CLIP${T.length === 1 ? '' : 'S'}</h3>
      <p class="small">${byType.map(([k, s]) => `${X41_T[k]} <b>${s.toFixed(1)}</b>`).join(' · ')}</p>
      ${T.slice(-5).reverse().map(c => `<div class="small">▶ <b>${X41_T[c.type]}</b> ${esc(c.txt)} <small class="muted">${c.sn ? 'SENIOR NIGHT' : `GAME ${c.g}`} · ${c.q >= 1 ? '★★★' : c.q >= 0.7 ? '★★' : '★'}</small></div>`).join('') || '<p class="small muted">Make plays and the clips pile up. Each college weighs them differently.</p>'}</div>
    <div class="panel"><h3>OFFERS · ${off.length}</h3>
      ${flip ? `<p class="y small">${esc(flip.city)} just offered and wants you to flip from ${esc(v.city)}!</p>` : ''}
      ${off.map(t => { const w = x41Wants(t), pk = x41Perk(t.id); return `<div class="goal"><span>${teamChip(t)} ${esc(t.city)} ${x30Stars(t.prest)}<br><small class="muted">WANTS ${X41_T[w[0]]} + ${X41_T[w[1]]} · PERK: ${esc(pk[0])}</small></span>${C.verbal === t.id ? '<b class="pos">VERBAL ✓</b>' : `<button class="btn xs" data-act="x41Verbal" data-id="${t.id}">${v ? 'FLIP' : 'VERBAL'}</button>`}</div>`; }).join('') || '<p class="small muted">No offers yet. Schools offer when your tape is good enough for them.</p>'}
      <p class="small muted">A verbal commit locks in that offer even if Senior Night goes badly. You can flip later, but your new coaches will hear about it (-4 trust, -5% fans).</p></div>`;
}
const _x41Hs = x34HsHtml;
x34HsHtml = function (C) {
  let h = _x41Hs.apply(this, arguments);
  try {
    const i = C.hsG.length, can = i < 4 && !(C.repClip && C.repClip.g === i);
    const rep = i < 4 ? `<div class="goal"><span><b>CLUTCH REP</b><br><small class="muted">3rd and 8, the scouts' favorite drill. Nail it for a CLUTCH clip on this week's tape.</small></span>${can ? '<button class="btn xs" data-act="x41Rep">RUN IT</button>' : '<b class="pos">ON TAPE ✓</b>'}</div>` : '';
    h = h.replace('<div class="panel"><h3>YOUR GAMES</h3>', `<div class="panel">${rep}</div><div class="panel"><h3>YOUR GAMES</h3>`);
    h = h.replace('<div><div class="panel"><h3>RECRUITING STATUS</h3>', `<div>${x41BoardHtml(C)}<div class="panel"><h3>RECRUITING STATUS</h3>`);
  } catch (e) { console.warn(e); }
  return h;
};
const _x41SNH = x31SNHtml;
x31SNHtml = function (C) {
  let h = _x41SNH.apply(this, arguments);
  try { if (!C.snRes) h = h.replace('<div><div class="panel"><h3>RECRUITING STATUS</h3>', `<div>${x41BoardHtml(C)}<div class="panel"><h3>RECRUITING STATUS</h3>`); } catch (e) { }
  return h;
};
const _x41Rec = x31RecruitHtml;
x31RecruitHtml = function (C) {
  let h = _x41Rec.apply(this, arguments);
  try {
    const o = C.offers[C.sel != null ? C.sel : 0];
    if (o && o.perk) { const P = X41_PERKS.find(x => x[0] === o.perk); h = h.replace('<tr><td>COACH\'S PROMISE</td>', `<tr><td>SIGNING PERK</td><td><b class="y">${esc(P[0])}</b> <small>${esc(P[1])}</small></td></tr><tr><td>COACH'S PROMISE</td>`); }
    if (C.verbal != null) h = h.replace('<div class="x31pins">', `<p class="small">YOUR VERBAL: <b class="y">${esc(C.W.schools[C.verbal].city)}</b>${o && o.id !== C.verbal ? ' · signing anywhere else is a flip (-4 trust, -5% fans)' : ''}</p><div class="x31pins">`);
  } catch (e) { console.warn(e); }
  return h;
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act^="x41"]'); if (!b) return;
  const C = window.X31C; if (!C || X30UI.mode !== 'career') return;
  ev.stopPropagation(); ev.preventDefault();
  try { SFX.init(); SFX.click(); } catch (e) { }
  if (b.dataset.act === 'x41Verbal') {
    const id = +b.dataset.id, t = C.W.schools[id], was = C.verbal != null ? C.W.schools[C.verbal] : null;
    askYes(was ? `Flip your verbal from ${was.city} to ${t.city}?` : `Verbally commit to ${t.city} ${t.name}?`, () => {
      if (was) { C.flips = (C.flips || 0) + 1; C.fans = Math.round(C.fans * 0.97); }
      C.verbal = id; C.flipFrom = null;
      C.W.news.unshift(`${x41Stars(C)}-STAR ${C.p.pos} ${C.p.fn} ${C.p.ln} ${was ? `flips from ${was.city} to` : 'commits to'} ${t.city}.`);
      x31Save(); x31Render(); toast(was ? `FLIPPED to ${t.city}!` : `VERBAL COMMIT: ${t.city}!`);
    });
    return;
  }
  if (b.dataset.act === 'x41Rep') {
    const i = C.hsG.length; if (i >= 4) return;
    x39Reps('CLUTCH REP · 3RD AND 8', 'One rep. Stop it in the middle.', 1, 1.8, (res) => {
      const q = res[0];
      C.repClip = { g: i, c: { type: 'CLUTCH', q: 0.3 + q * 1.1, txt: q >= 0.8 ? 'nailed the 3rd-and-8 drill' : q >= 0.5 ? 'converted the 3rd-and-8 drill' : 'came up short on 3rd and 8' } };
      x31Save(); x31Render(); toast(q >= 0.8 ? 'PERFECT REP! A great clip for the tape.' : q >= 0.5 ? 'Good rep. It goes on the tape.' : 'Not your best. It still goes on the tape.', q < 0.5);
    });
  }
}, true);
