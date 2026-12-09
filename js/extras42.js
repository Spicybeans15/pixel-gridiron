// =====================================================================
// extras42: College Mode phase 3, recruiting competition
// - 3 CPU schools bid on every recruit, with a visible top 3
// - recruiting battles: when two schools are close, a recruit needs 120 interest to commit
// - commits are VERBAL until Signing Day: a rival can flip one (yours too) during the season
// - dealbreakers: a recruit won't consider a school below a grade in one area
// - GEM and BUST labels revealed by scouting
// - junior college transfers (they join as sophomores) and walk-on tryouts
// - staff loyalty: coordinators may not follow you to a new job
// =====================================================================
'use strict';
const X42_G = ['F', 'D', 'C', 'B', 'A', 'A+'];
function x42Coach(W) { return X30UI.mode === 'coach' && W && W.coach; }
function x42Decorate(W, r) {
  const R = r.rec; if (R.bid) return;
  const others = W.schools.filter(t => t.id !== W.user && t.id !== R.top).map(t => ({ t, w: Math.exp(-Math.abs(t.prest - R.stars) * 0.9) * (0.4 + rnd()) })).sort((a, b) => b.w - a.w).slice(0, 2);
  R.bid = [{ t: R.top, i: R.topInt, w: 1 }].concat(others.map(o => ({ t: o.t.id, i: Math.round(R.topInt * (0.55 + rnd() * 0.35)), w: 0.8 + rnd() * 0.15 })));
  if (R.stars >= 3 && rnd() < 0.7) { const ks = Object.keys(X30_PRI); R.db = [pick(ks), R.stars >= 5 ? 3 : R.stars >= 4 ? 2 : 1]; }
  const g = rnd();
  if (g < 0.12) { R.gb = 'GEM'; x30Grow(r, 3); r.pot = Math.min(99, (r.pot || r.ovr) + 8); }
  else if (g < 0.24) { R.gb = 'BUST'; r.pot = Math.max(r.ovr, (r.pot || r.ovr) - 10); }
}
function x42Blocked(W, r) { const R = r.rec; if (!R.db) return false; return X42_G.indexOf(x30Pitch(W, R.db[0], r)) < R.db[1]; }
const _x42Recruits = x30Recruits;
x30Recruits = function (W) {
  const out = _x42Recruits.apply(this, arguments);
  try {
    // junior college players: older, readier, and they join as sophomores
    const regs = Object.keys(X30_REG), pos = ['QB', 'RB', 'WR', 'TE', 'OL', 'OL', 'DL', 'DL', 'LB', 'CB', 'S', 'WR'];
    for (const ps of pos) {
      const stars = rnd() < 0.35 ? 3 : 2, p = makePlayer(ps, clamp([0, 0, 52, 58][stars] + gauss() * 3, 44, 70), 20);
      p.dev = x30Dev(stars); p.pot = clamp(p.ovr + rint(5, 14), p.ovr, 99); p.stars = stars; p.cls = -1; p.contract = null;
      const cand = W.schools.filter(t => t.id !== W.user).sort((a, b) => Math.abs(a.prest - stars) - Math.abs(b.prest - stars) || rnd() - 0.5);
      const ks = Object.keys(X30_PRI), d1 = pick(ks); let d2 = pick(ks); while (d2 === d1) d2 = pick(ks);
      p.rec = { stars, reg: pick(regs), deal: [d1, d2], int: rint(0, 12), top: cand[0].id, topInt: rint(5, 25), off: false, sc: 0, commit: null, tgt: false, juco: true };
      out.push(p);
    }
    if (W.coach) for (const r of out) x42Decorate(W, r);
  } catch (e) { console.warn(e); }
  return out;
};
const _x42Fill = x30Fill;
x30Fill = function (W, t, joined) {
  const r = _x42Fill.apply(this, arguments);
  for (const p of joined || []) if (p.rec && p.rec.juco) { p.cls = 1; p.exp = 1; p.age = 20; }
  return r;
};
const _x42Mult = x30Mult;
x30Mult = function (W, r) { const m = _x42Mult.apply(this, arguments); try { if (x42Coach(W) && x42Blocked(W, r)) return m * 0.1; } catch (e) { } return m; };

// the weekly recruiting race
function x42Leader(R) { return R.bid.slice().sort((a, b) => b.i - a.i)[0]; }
const _x42Tick = x30RecruitTick;
x30RecruitTick = function (W) {
  if (!x42Coach(W)) return _x42Tick.apply(this, arguments);
  const u = x30User(W);
  for (const r of W.recs) {
    x42Decorate(W, r);
    const R = r.rec, verbal = R.commit != null;
    for (const b of R.bid) { const t = W.schools[b.t]; b.i += (2.5 + t.prest * 1.1 + rnd() * 3.5) * b.w * (verbal && R.commit !== b.t ? 0.6 : 1); }
    const L = x42Leader(R); R.top = L.t; R.topInt = L.i;
    const blocked = x42Blocked(W, r);
    if (!verbal) {
      R.battle = R.off && !blocked && R.int >= 70 && L.i >= 70 && Math.abs(R.int - L.i) <= 10;
      const thr = R.battle ? 120 : 100;
      if (R.off && !blocked && R.int >= thr && R.int >= L.i + 8) { R.commit = W.user; W.news.unshift(`VERBAL! ${x30Stars(R.stars)} ${r.pos} ${r.fn} ${r.ln} commits to ${u.city}.`); }
      else if (L.i >= thr && L.i > R.int + 4) { R.commit = L.t; if (R.tgt || R.off) W.news.unshift(`${r.pos} ${r.fn} ${r.ln} commits to ${W.schools[L.t].city}. You lost him (for now).`); }
    } else {
      // flips: a verbal can still move if someone else pulls far ahead
      const mine = R.commit === W.user, ci = mine ? R.int : (R.bid.find(b => b.t === R.commit) || { i: R.topInt }).i;
      const rivals = R.bid.filter(b => b.t !== R.commit).map(b => ({ t: b.t, i: b.i }));
      if (!mine && R.off && !blocked) rivals.push({ t: W.user, i: R.int });
      const best = rivals.sort((a, b) => b.i - a.i)[0];
      if (best && best.i > ci + 15 && rnd() < 0.3) {
        const from = R.commit; R.commit = best.t;
        if (from === W.user) W.news.unshift(`FLIPPED: ${r.pos} ${r.fn} ${r.ln} drops ${u.city} for ${W.schools[best.t].city}!`);
        else if (best.t === W.user) W.news.unshift(`FLIP! ${x30Stars(R.stars)} ${r.pos} ${r.fn} ${r.ln} flips from ${W.schools[from].city} to ${u.city}!`);
      }
    }
  }
  W.rp = x30Points(W); W.visits = 0; W.gdv = 0; W.roadUsed = false;
};
// you can keep recruiting a verbal commit (to hold yours, or to flip someone else's)
const _x42Act = x30RecruitAct;
x30RecruitAct = function (k, id) {
  const W = X30UI.W; if (!x42Coach(W)) return _x42Act.apply(this, arguments);
  const r = W.recs.find(x => x.id === +id); if (!r) return;
  x42Decorate(W, r);
  const R = r.rec, was = R.commit, open = W.phase !== 'done' && W.phase !== 'off';
  if (was != null && !open) return;
  if (was != null) R.commit = null;
  const res = _x42Act.apply(this, arguments);
  if (R.commit === W.user && x42Blocked(W, r)) R.commit = null;
  if (R.commit == null && was != null) R.commit = was;
  if (was != null && was !== W.user && R.commit === W.user) { W.news.shift(); W.news.unshift(`FLIP! ${x30Stars(R.stars)} ${r.pos} ${r.fn} ${r.ln} flips from ${W.schools[was].city} to ${x30User(W).city}!`); }
  return res;
};
const _x42Html = x30RecruitHtml;
x30RecruitHtml = function (W) {
  if (!x42Coach(W)) return _x42Html.apply(this, arguments);
  const open = W.phase !== 'done' && W.phase !== 'off', held = [];
  const mineN = W.recs.filter(r => r.rec.commit === W.user).length;
  if (open) for (const r of W.recs) { x42Decorate(W, r); if (r.rec.commit != null) { held.push([r.rec, r.rec.commit]); r.rec.commit = null; } }
  let h;
  try { h = _x42Html.apply(this, arguments); } finally { for (const [R, c] of held) R.commit = c; }
  try {
    const byId = {}; for (const r of W.recs) byId[r.id] = r;
    const u = x30User(W);
    h = h.replace(/<b>\d+<\/b> commits/, `<b>${mineN}</b> verbal commits`);
    h = h.replace(/(<button class="btn xs" data-act="x30R" data-k="call" data-id="(\d+)">CALL<\/button>)/g, (m, b, id) => {
      const r = byId[id]; if (!r) return m; const R = r.rec;
      const list = R.bid.map(x => ({ n: W.schools[x.t].abbr, i: x.i, me: false }));
      if (R.off || R.tgt || R.int > 0) list.push({ n: 'YOU', i: R.int, me: true });
      const top3 = list.sort((a, b) => b.i - a.i).slice(0, 3).map(x => `<span class="${x.me ? 'y' : ''}">${esc(x.n)} ${Math.round(x.i)}</span>`).join(' · ');
      const tags = [];
      if (R.commit === W.user) tags.push('<b class="pos">VERBAL TO YOU</b>');
      else if (R.commit != null) tags.push(`<b class="neg">VERBAL: ${esc(W.schools[R.commit].abbr)}</b>`);
      if (R.battle && R.commit == null) tags.push('<b class="y">RECRUITING BATTLE (NEEDS 120)</b>');
      if (R.juco) tags.push('<span class="x30badge">JUCO</span>');
      if (R.sc && R.gb) tags.push(`<span class="x30badge x42${R.gb.toLowerCase()}">${R.gb}</span>`);
      if (R.db) { const g = x30Pitch(W, R.db[0], r), bad = X42_G.indexOf(g) < R.db[1]; tags.push(`<small class="${bad ? 'neg' : 'muted'}">DEALBREAKER: ${X30_PRI[R.db[0]]} NEEDS ${X42_G[R.db[1]]} OR BETTER (YOU: ${g})${bad ? ' ✕' : ' ✓'}</small>`); }
      return `<div class="x42tag">${tags.join(' ')}<div class="small muted">TOP 3: ${top3}</div></div>${b}`;
    });
    h = h.replace('<div class="filters">', `<p class="small muted">Three schools chase every recruit. Commits are VERBAL until Signing Day: keep calling yours, or another school can flip him. When you and the leader are close, it's a RECRUITING BATTLE and he needs 120 interest to commit. A DEALBREAKER means he won't pick a school below that grade. SCOUT reveals GEMS and BUSTS. JUCO players join as sophomores.</p><div class="filters">`);
  } catch (e) { console.warn(e); }
  return h;
};

// walk-on tryouts on Signing Day
function x42Walkons(W) {
  if (W.woY === W.year && W.wo) return W.wo;
  const u = x30User(W), base = x30Base(u.prest) - 8;
  W.woY = W.year; W.woAdded = 0;
  W.wo = ['WR', 'LB', 'OL', 'CB', 'RB', 'S', 'DL', 'TE'].sort(() => rnd() - 0.5).slice(0, 4).map((pos, i) => { const p = x30Player(pos, base + gauss() * 3, 0); if (i === 0) { p.pot = Math.min(99, p.ovr + rint(18, 26)); p.x42gem = true; } return p; });
  return W.wo;
}
const _x42Off = x30OffHtml;
x30OffHtml = function (W) {
  let h = _x42Off.apply(this, arguments);
  try {
    if (!x42Coach(W) || W.offStep !== 'signing') return h;
    const L = x42Walkons(W), left = 2 - (W.woAdded || 0);
    const panel = `<div class="panel"><h3>WALK-ON TRYOUTS · ${left} SPOT${left === 1 ? '' : 'S'} LEFT</h3><p class="small muted">Free roster spots. Most walk-ons never play, but every so often one of them is a diamond in the rough.</p>
      ${L.map((p, i) => `<div class="goal"><span>${p.pos} ${esc(p.fn)} ${esc(p.ln)} <small class="muted">OVR ${p.ovr}</small></span>${p.x42in ? '<b class="pos">ON THE TEAM ✓</b>' : `<button class="btn xs" data-act="x42Wo" data-i="${i}" ${left > 0 ? '' : 'disabled'}>ADD</button>`}</div>`).join('')}</div>`;
    h = h.replace('<div class="center"><button class="btn big" data-act="x30Off"', panel + '<div class="center"><button class="btn big" data-act="x30Off"');
  } catch (e) { console.warn(e); }
  return h;
};
// staff loyalty
const _x42Take = x33TakeJob;
x33TakeJob = function (W, id) {
  const stay = [];
  try {
    for (const k of ['oc', 'dc']) { const c = W.prog[k]; if (!c) continue; if (c.loy == null) c.loy = rint(35, 95); if (rnd() > 0.25 + c.loy / 120) stay.push([k, c]); }
  } catch (e) { }
  const old = x30User(W);
  const r = _x42Take.apply(this, arguments);
  try {
    for (const [k, c] of stay) { W.prog[k] = null; W.news.unshift(`${k === 'oc' ? 'Offensive' : 'Defensive'} coordinator ${c.n} stays at ${old.city} instead of following you.`); }
    for (const k of ['oc', 'dc']) if (W.prog[k]) W.news.unshift(`${k === 'oc' ? 'Offensive' : 'Defensive'} coordinator ${W.prog[k].n} follows you to ${x30User(W).city}`.replace(/\.?$/, '.'));
    if (stay.length) setTimeout(() => toast(`${stay.map(([, c]) => c.n).join(' and ')} stayed behind. Hire a replacement in the PROGRAM tab.`, true), 600);
    x30Save(); x30Render();
  } catch (e) { console.warn(e); }
  return r;
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act="x42Wo"]'); if (!b) return;
  const W = X30UI.W; if (!x42Coach(W)) return;
  ev.stopPropagation(); ev.preventDefault();
  const L = x42Walkons(W), p = L[+b.dataset.i]; if (!p || p.x42in || (W.woAdded || 0) >= 2) return;
  p.x42in = true; W.woAdded = (W.woAdded || 0) + 1;
  const q = Object.assign({}, p); delete q.x42in; delete q.x42gem; q.cls = 0; q.age = 18; q.exp = 0; q.fresh = true; q.walkon = true; if (p.x42gem) q.pot = p.pot;
  x30User(W).roster.push(q);
  W.news.unshift(`Walk-on ${p.pos} ${p.fn} ${p.ln} makes the team.`);
  x30Save(); x30Render(); toast(`${p.fn} ${p.ln} makes the team!`);
}, true);
(function () {
  const st = document.createElement('style');
  st.textContent = `.x42tag{font-size:7px;line-height:1.6;margin-bottom:3px}.x30badge.x42gem{background:#58d854;color:#120e1e}.x30badge.x42bust{background:#c8202a}`;
  document.head.appendChild(st);
})();
