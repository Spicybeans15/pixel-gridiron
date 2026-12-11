// =====================================================================
// extras71: Phase B7, Career and College pageantry
// - FIELD STORM: a home upset of a ranked team sends the students onto the field
// - ONE CAREER LINE: high school, college and pro rows in one MY PLAYER table
// - TARGETING LADDER: a Career athlete ejected in the 2nd half sits the 1st half of the next game
// - TOUGHEST PLACES TO PLAY: every school ranked by home win rate and road false starts
// =====================================================================
'use strict';
function x71W() { try { return (typeof X30UI !== 'undefined' && X30UI && X30UI.W) || (typeof X31C !== 'undefined' && X31C && X31C.W) || null; } catch (e) { return null; } }

// ---------------------------------------------------------------------
// FIELD STORM
// ---------------------------------------------------------------------
function x71StormCheck(W, home, away, hs, as) {
  if (!W || !home || !away || !(hs > as)) return false;
  const ra = x30RankOf(W, away); if (!ra) return false;
  const rh = x30RankOf(W, home);
  return !rh || rh > ra;
}
const _x71End = endGame;
endGame = function () {
  try {
    if (M && M.opts && M.opts.x30 && !M._x71done) {
      M._x71done = true;
      const W = x71W();
      if (x71StormCheck(W, M.T.home.team, M.T.away.team, M.score.home, M.score.away)) {
        M.x71storm = true; M.x71stormT = 0;
        M.x71fans = Array.from({ length: 200 }, (_, i) => ({ x: rnd(), side: i % 2, d: rnd() * 0.9, sp: 0.6 + rnd() * 0.7, c: rnd() < 0.5 ? M.T.home.team.c1 : M.T.home.team.c2 }));
        try { x63Sfx && x63Sfx('roar'); } catch (e) { }
      }
      // the ejection ladder: 2nd-half ejections carry into the next game
      for (const s of ['home', 'away']) for (const pos in M.T[s].Lfull) for (const p of M.T[s].Lfull[pos]) {
        if (!p || !p.x60ejHalf) continue;
        if (p.x60ejHalf.s >= 5) p.x60ejNext = true;
        delete p.x60ejHalf;
      }
      // road false starts at this stadium
      if (W && M.x71fs) { const H = W.x71fs || (W.x71fs = {}); const id = M.T.home.team.id; H[id] = (H[id] || 0) + M.x71fs; }
    }
  } catch (e) { console.warn('x71 end', e); }
  return _x71End.apply(this, arguments);
};
const _x71Render = renderMatch;
renderMatch = function (out) {
  const r = _x71Render.apply(this, arguments);
  try {
    if (M && M.x71storm && M.x71fans) {
      M.x71stormT = Math.min(3, (M.x71stormT || 0) + 1 / 60);
      const ctx = sceneCtx(), cv = ctx.canvas, w = cv.width, h = cv.height, k = M.x71stormT / 3;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (const f of M.x71fans) {
        const reach = clamp((k - f.d * 0.4) * f.sp, 0, 1) * 0.45;
        const y = f.side ? h * (1 - reach) - 3 : h * reach;
        ctx.fillStyle = f.c; ctx.fillRect(Math.round(f.x * w), Math.round(y), 2, 3);
      }
      if (M.x71stormT > 0.4) { try { drawText(ctx, 'UPSET!', w / 2, 18, 2, '#ffd000', 'center'); } catch (e) { } }
    }
  } catch (e) { }
  return r;
};
const _x71Pre = preSnapFlag;
preSnapFlag = function (txt, on) {
  try { if (M && M.opts && M.opts.x30 && txt === 'FALSE START' && on === 'away') M.x71fs = (M.x71fs || 0) + 1; } catch (e) { }
  return _x71Pre.apply(this, arguments);
};

// ---------------------------------------------------------------------
// TARGETING: the next half
// ---------------------------------------------------------------------
const _x71Start = startMatch;
startMatch = function (opts) {
  const r = _x71Start.apply(this, arguments);
  try {
    M.x71susp = [];
    if (opts && opts.x30) for (const s of ['home', 'away']) for (const pos in M.T[s].Lfull) for (const p of M.T[s].Lfull[pos]) {
      if (p && p.x60ejNext) { delete p.x60ejNext; M.inj[p.id] = { type: 'Suspended', tier: 0, wk: 0, x71susp: true }; M.x71susp.push(p.id); M.alerts.push({ txt: `${p.pos} ${pname(p)} SITS THE 1ST HALF (TARGETING)`, good: false }); }
    }
  } catch (e) { console.warn('x71 start', e); }
  return r;
};
const _x71Update = update;
update = function (dt) {
  const r = _x71Update.apply(this, arguments);
  try {
    if (M && M.x71susp && M.x71susp.length && M.qtr >= 3) {
      for (const id of M.x71susp) if (M.inj[id] && M.inj[id].x71susp) delete M.inj[id];
      M.x71susp = [];
      queueBanner('BACK IN', 'SUSPENSION OVER', 1, '#7dff7d');
    }
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// TOUGHEST PLACES TO PLAY
// ---------------------------------------------------------------------
function x71Toughest(W) {
  W = W || x71W(); if (!W || !W.schools) return [];
  const home = {};
  for (const wk of (W.sched || [])) for (const g of wk || []) if (g && g.r) { const H = home[g.h] || (home[g.h] = { g: 0, w: 0 }); H.g++; if (g.r.hs > g.r.as) H.w++; }
  const fs = W.x71fs || {};
  return W.schools.map(t => {
    const H = home[t.id] || { g: 0, w: 0 }, wr = H.g ? H.w / H.g : 0.5;
    const score = Math.round((wr * 60 + (fs[t.id] || 0) * 6 + (t.prest || 0) * 4 + (t.fans || 50) * 0.1) * 10) / 10;
    return { tid: t.id, score, wr: Math.round(wr * 100), fs: fs[t.id] || 0 };
  }).sort((a, b) => b.score - a.score);
}
function x71ToughHtml(W) {
  const rows = x71Toughest(W).slice(0, 10);
  return `<div class="panel x71tough"><h3>TOUGHEST PLACES TO PLAY</h3><table class="tbl"><tr><th>#</th><th>SCHOOL</th><th>HOME W%</th><th>ROAD FALSE STARTS</th></tr>${rows.map((r, i) => { const t = W.schools[r.tid]; return `<tr><td>${i + 1}</td><td>${esc(t.city)}</td><td>${r.wr}%</td><td>${r.fs}</td></tr>`; }).join('')}</table></div>`;
}

// ---------------------------------------------------------------------
// ONE CAREER LINE: high school, college, pro
// ---------------------------------------------------------------------
function x71CareerRows(C) {
  const rows = [];
  if (C.snRes) rows.push({ lvl: 'HIGH SCHOOL', year: C.hsYear || (C.seasons[0] ? C.seasons[0].year - 1 : ''), team: (C.hs && C.hs.name) || 'HIGH SCHOOL', rec: C.snRes.won ? 'W' : 'L', stats: x30LineTxt(C.snRes.line || {}), note: 'SENIOR NIGHT · ' + (C.snRes.grade || '') });
  else if (C.hs) rows.push({ lvl: 'HIGH SCHOOL', year: '', team: C.hs.name || 'HIGH SCHOOL', rec: '-', stats: '', note: '' });
  for (const S of C.seasons || []) rows.push({ lvl: 'COLLEGE', year: S.year, team: S.schoolName || '', rec: S.rec || '', stats: x30LineTxt(S.line || {}), note: (S.aw || []).join(', ') });
  if (C.pro) rows.push({ lvl: 'PRO', year: C.pro.season, team: `${C.pro.city} ${C.pro.name}`, rec: '-', stats: '', note: C.pro.pick ? `ROUND ${C.pro.round}, PICK ${C.pro.pick}` : 'UNDRAFTED' });
  return rows;
}
function x71CareerLineHtml(C) {
  const rows = x71CareerRows(C);
  return `<div class="panel x71line"><h3>CAREER LINE</h3><table class="tbl"><tr><th>LEVEL</th><th>YEAR</th><th>TEAM</th><th>REC</th><th>STATS</th><th></th></tr>${rows.map(r => `<tr><td>${r.lvl}</td><td>${r.year}</td><td>${esc(r.team)}</td><td>${esc(String(r.rec))}</td><td class="small">${esc(r.stats)}</td><td class="small">${esc(r.note)}</td></tr>`).join('')}</table></div>`;
}
const _x71R = x31Render;
x31Render = function () {
  const r = _x71R.apply(this, arguments);
  try {
    const C = X31C, body = document.querySelector('#x30Body');
    if (C && body && X30UI.tab === 'player' && !body.querySelector('.x71line')) body.insertAdjacentHTML('beforeend', x71CareerLineHtml(C));
    if (C && body && X30UI.tab === 'career' && !body.querySelector('.x71tough') && C.W) body.insertAdjacentHTML('beforeend', x71ToughHtml(C.W));
  } catch (e) { console.warn('x71 render', e); }
  return r;
};
