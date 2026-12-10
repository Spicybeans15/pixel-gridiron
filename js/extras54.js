// =====================================================================
// extras54 (v1.01)
// - College and Career: 32 real programs with lookalike 2026 players and
//   head coaches (college26.js). New games only.
// - Pro league: lookalike head coaches for all 32 teams. New franchises only.
// - Film on the other team's DEFENSE: Franchise film room, a College FILM
//   staff-hours row, Career weekly film. Studied calls give FILM READs on offense.
// - Defense at the line: U = defensive audible (1-4), Y = cushion (press / normal / soft)
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// the college world
// ---------------------------------------------------------------------
X30_SCHOOLS.splice(0, X30_SCHOOLS.length, ...X54_SCHOOLS);
const X54_CLS = { FR: 0, SO: 1, JR: 2, SR: 3 };
function x54CollegeReal(code, ovr, cls, name) {
  const pos = code === 'DE' ? 'DL' : code;
  let best = null;
  for (let i = 0; i < 40; i++) {
    const p = x30Player(pos, ovr, cls);
    if (code === 'DE' && p.a.str > p.a.prs) { const s = p.a.str; p.a.str = p.a.prs; p.a.prs = s; p.ovr = calcOvr(pos, p.a); }
    if (!best || Math.abs(p.ovr - ovr) < Math.abs(best.ovr - ovr)) best = p;
    if (Math.abs(p.ovr - ovr) <= 1) break;
  }
  const sp = name.indexOf(' ');
  best.fn = name.slice(0, sp); best.ln = name.slice(sp + 1);
  best.dev = ovr >= 86 ? 'E' : ovr >= 80 ? 'S' : ovr >= 74 ? 'I' : best.dev;
  best.pot = clamp(best.ovr + (3 - cls) * rint(2, 5) + 2, best.ovr, 99);
  best.x54real = 1;
  return best;
}
const _x54MkTeam = x30MkTeam;
x30MkTeam = function (d, id) {
  const t = _x54MkTeam.apply(this, arguments);
  try {
    const src = X54_ROSTERS[t.abbr]; if (!src) return t;
    const by = {};
    for (const s of src.split(';')) {
      const m = s.trim().match(/^(\w+) (\d+) (FR|SO|JR|SR) (.+)$/); if (!m) continue;
      const pos = m[1] === 'DE' ? 'DL' : m[1];
      (by[pos] = by[pos] || []).push(x54CollegeReal(m[1], +m[2], X54_CLS[m[3]], m[4]));
    }
    for (const pos in by) {
      const gen = t.roster.filter(p => p.pos === pos).sort((a, b) => b.ovr - a.ovr);
      by[pos].forEach((p, k) => { const old = gen[k]; if (old) { p.num = old.num; t.roster[t.roster.indexOf(old)] = p; } else t.roster.push(p); });
    }
    const used = new Set();
    for (const p of t.roster.filter(q => q.x54real).concat(t.roster.filter(q => !q.x54real))) {
      const nr = NUM_RANGE[p.pos];
      for (let k = 0; used.has(p.num) && k < 60; k++) p.num = nr.length > 2 && k % 2 ? rint(nr[2], nr[3]) : rint(nr[0], nr[1]);
      used.add(p.num);
    }
  } catch (e) { console.warn(e); }
  return t;
};
const _x54NewWorld = x30NewWorld;
x30NewWorld = function () {
  const W = _x54NewWorld.apply(this, arguments);
  try {
    W.x54real = 1; W.hc = {};
    for (const t of W.schools) { const h = x33NewHc(t.prest); if (X54_HC[t.abbr]) h.n = X54_HC[t.abbr]; W.hc[t.id] = h; }
  } catch (e) { console.warn(e); }
  return W;
};

// ---------------------------------------------------------------------
// pro head coaches
// ---------------------------------------------------------------------
const X54_PRO_HC = {
  BAL: 'John Harbaw', CIN: 'Zac Tayler', CLE: 'Kevin Stefanskey', PIT: 'Mike Tomlen', BUF: 'Sean McDermit', MIA: 'Mike McDaniels',
  NE: 'Mike Vrable', NYK: 'Aaron Glen', HOU: 'DeMeco Ryanz', IND: 'Shane Steichin', JAX: 'Liam Cohen', NSH: 'Mike McCoi',
  DEN: 'Sean Paton', KC: 'Andy Reed', LV: 'Pete Carol', LAS: 'Jim Harbaw', CHI: 'Ben Johnsun', DET: 'Dan Campbel',
  GB: 'Matt LaFleure', MIN: 'Kevin O\'Connel', DAL: 'Brian Schottenheimar', NYE: 'Mike Kafca', PHI: 'Nick Siriani', WAS: 'Dan Quin',
  ATL: 'Raheem Moris', CHA: 'Dave Canalez', NO: 'Kellen Moor', TB: 'Todd Boles', PHX: 'Jonathan Gannen', LA: 'Sean McVey',
  SF: 'Kyle Shanahen', SEA: 'Mike MacDonnel',
};
const _x54MakeTeam = makeTeam;
makeTeam = function (i) {
  const t = _x54MakeTeam.apply(this, arguments);
  try {
    const n = X54_PRO_HC[t.abbr], c = t.coaches && t.coaches.HC;
    if (n && c) { const sp = n.indexOf(' '); c.fn = n.slice(0, sp); c.ln = n.slice(sp + 1); c.ovr = Math.max(c.ovr, 70); c.x54real = 1; }
  } catch (e) { console.warn(e); }
  return t;
};

// ---------------------------------------------------------------------
// film on their defense
// ---------------------------------------------------------------------
function x54DefPlays(team) { const pb = team && DEF_PLAYBOOKS[team.defPB]; return pb ? pb.plays : []; }
function x54Order(plays, key) {
  let h = 7; for (const ch of 'D' + key) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return plays.map((p, i) => ({ n: p.n, k: Math.abs(Math.sin(h + i * 7.233) * 43758.5453) % 1 })).sort((a, b) => a.k - b.k).map(x => x.n);
}
function x54Seen(team, key, n) { return new Set(x54Order(x54DefPlays(team), key).slice(0, Math.max(0, n))); }
function x54CovTxt(p) { return `${FRONTS[p.fr] ? FRONTS[p.fr].name : p.fr} · ${COVERAGES[p.cov] ? COVERAGES[p.cov].name : p.cov}`; }
function x54Cards(team, S) {
  return x54DefPlays(team).map((p, i) => S.has(p.n)
    ? `<div class="pcard static"><canvas class="diag" width="120" height="66" data-kind="def" data-pb="${esc(team.defPB)}" data-i="${i}"></canvas><b>${esc(p.n)}</b><small>${esc(x54CovTxt(p))}</small></div>`
    : `<div class="pcard static x14lock"><div class="x14q">?</div><b>NOT STUDIED</b><small>More film</small></div>`).join('');
}
function x54Tend(team) {
  const pl = x54DefPlays(team), n = Math.max(1, pl.length);
  // a blitz: more than the front's usual 4 rushers (a 3-man front brings one linebacker as standard)
  const blitz = p => { const f = FRONTS[p.fr], dl = f && f.ids ? f.ids.DL : 4, extra = (p.rush || []).filter(d => /^(LB|CB|S)/.test(d)).length; return dl + extra > 4 + (dl === 3 ? 1 : 0) || (COVERAGES[p.cov] && COVERAGES[p.cov].extraRush); };
  const man = pl.filter(p => COVERAGES[p.cov] && COVERAGES[p.cov].man).length, bl = pl.filter(blitz).length;
  return `Defense: <b>${esc(team.defPB)}</b> · about <b>${Math.round(man / n * 100)}%</b> man coverage and <b>${Math.round(bl / n * 100)}%</b> blitzes in their book.`;
}
// Franchise: film days now break down their defense too
function x54FranN() { return typeof x14Count === 'function' ? x14Count('film') * X14_PER_DAY : 0; }
const _x54Room = x14Room;
x14Room = function () {
  _x54Room.apply(this, arguments);
  try {
    const o = x14Opp(); if (!o || !x14Count('film') || !$('#modal')) return;
    const S = x54Seen(o.team, o.key, x54FranN()), tot = x54DefPlays(o.team).length;
    const c = $('#modal .center:last-of-type');
    const html = `<h3>THEIR DEFENSE · ${Math.min(S.size, tot)}/${tot} STUDIED</h3><p class="small">${x54Tend(o.team)} When they call a studied defense, your offense can read it before the snap: <b>FILM READ</b>, coverage shown, offense <b>+3</b> that play.</p><div class="pcgrid">${x54Cards(o.team, S)}</div>`;
    if (c) c.insertAdjacentHTML('beforebegin', html); else $('#modal').insertAdjacentHTML('beforeend', html);
    drawAllDiagrams($('#modal'));
  } catch (e) { console.warn(e); }
};
// College: a FILM row in staff hours
X46_H.film = ['FILM', 'Each hour breaks down one of your next opponent\'s defensive calls'];
const _x54H = x46H;
x46H = function (W) { const H = _x54H.apply(this, arguments); if (H.film == null) H.film = 0; return H; };
x46Used = function (H) { return H.prac + H.rec + H.acad + H.boost + (H.film || 0); };
function x54Next(W) {
  try {
    if (!W || W.phase === 'off' || W.phase === 'done') return null;
    const g = x30UserGame(W); if (!g || g.played) return null;
    const o = W.schools[g.h === W.user ? g.a : g.h];
    return o ? { team: o, key: `${W.year}|${W.phase}|${W.week}|${o.id}` } : null;
  } catch (e) { return null; }
}
function x54Ctx() {
  // the film file for the game you're about to play in College or Career
  const m = X30UI.mode;
  if (m === 'coach' && X30UI.W && X30UI.W.coach) {
    const W = X30UI.W, o = x54Next(W); if (!o) return null;
    const h = x46H(W).film || 0;
    return { o, n: h, chance: h ? Math.min(0.8, 0.3 + h * 0.05) : 0, how: `${h} staff hour${h === 1 ? '' : 's'} of film` };
  }
  if (m === 'career' && window.X31C && X31C.W) {
    const C = X31C, o = x54Next(C.W); if (!o) return null;
    const f = (C.plan && C.plan.film) || 0;
    return { o, n: f * 2, chance: f ? Math.min(0.8, 0.3 + f * 0.1) : 0, how: `${f} film point${f === 1 ? '' : 's'} in your weekly plan` };
  }
  return null;
}
function x54RoomModal() {
  const X = x54Ctx(); if (!X) return toast('No game this week.', true);
  const S = x54Seen(X.o.team, X.o.key, X.n), tot = x54DefPlays(X.o.team).length;
  modal(`<h2>FILM ROOM · ${esc(X.o.team.city)} ${esc(X.o.team.name)}</h2>
    <p class="small">${x54Tend(X.o.team)}</p>
    <p class="small">${esc(X.how)}: <b>${Math.min(S.size, tot)}/${tot}</b> of their defensive calls studied. When they call one, your offense reads it <b>${Math.round(X.chance * 100)}%</b> of the time: <b>FILM READ</b>, coverage shown before the snap, offense <b>+3</b> that play.</p>
    <p class="small muted">${X30UI.mode === 'coach' ? 'Add FILM hours in STAFF HOURS on the HOME page to study more.' : 'Put more points into FILM in your weekly plan to study more.'}</p>
    <div class="pcgrid">${x54Cards(X.o.team, S)}</div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
  drawAllDiagrams($('#modal'));
}
const _x54Home = x30HomeHtml;
x30HomeHtml = function (W) {
  let h = _x54Home.apply(this, arguments);
  try { if (x46On(W) && x54Next(W)) h = h.replace('Every 5 coach levels adds 2 hours.</p>', 'Every 5 coach levels adds 2 hours.</p><div class="center"><button class="btn xs" data-act="x54Room">FILM ROOM</button></div>'); } catch (e) { }
  return h;
};
const _x54R31 = x31Render;
x31Render = function () {
  const r = _x54R31.apply(this, arguments);
  try {
    const b = $('#x30Top .x30btns'), C = window.X31C;
    if (b && C && (C.stage === 'college' || C.stage === 'hs') && x54Next(C.W) && !b.querySelector('[data-act="x54Room"]')) b.insertAdjacentHTML('afterbegin', '<button class="btn sm" data-act="x54Room">FILM</button>');
  } catch (e) { }
  return r;
};

// in games: a FILM READ on their defense
const _x54Start = startMatch;
startMatch = function (opts) {
  const r = _x54Start.apply(this, arguments);
  try {
    if (!M || !opts || opts.watch) return r;
    let F = null;
    if (opts.franchise && typeof x14Opp === 'function' && x14L()) {
      const o = x14Opp(), L = x14L();
      if (o && x14Count('film')) F = { team: o.team, S: x54Seen(o.team, o.key, x54FranN()), chance: x14ReadChance() };
      if (F && !(M.T.home.team.id === o.team.id || M.T.away.team.id === o.team.id) || (F && L.user !== M.T[userSide()].team.id)) F = null;
    } else if (opts.x30) {
      const X = x54Ctx();
      if (X && X.n > 0 && (M.T.home.team === X.o.team || M.T.away.team === X.o.team || M.T.home.team.id === X.o.team.id || M.T.away.team.id === X.o.team.id)) F = { team: X.o.team, S: x54Seen(X.o.team, X.o.key, X.n), chance: X.chance };
    }
    if (F && F.S.size) {
      M.x54 = { opp: F.team.id, S: F.S, chance: F.chance, reads: 0 };
      M.alerts && M.alerts.push({ txt: `Film on their defense: ${F.S.size} calls studied. Watch for FILM READ on offense.`, good: true });
    }
  } catch (e) { console.warn(e); }
  return r;
};
const _x54Setup = setupPlay;
setupPlay = function (op, dp) {
  const r = _x54Setup.apply(this, arguments);
  try { x54AfterSetup(dp); } catch (e) { console.warn('x54 setup', e); }
  return r;
};
function x54AfterSetup(dp) {
  const P = M.play; if (!P || P.kick || !dp) return;
  // your defense: keep your cushion from play to play
  if (defC().isUser && !offC().isUser) { x54ApplyCush(); return; }
  const X = M.x54; if (!X || !offC().isUser || defC().team.id !== X.opp) return;
  if (M.rebuild && M.x54dp === dp) P.x54Read = M.x54was;
  else { M.x54dp = dp; M.x54was = P.x54Read = X.S.has(dp.n) && rnd() < X.chance; if (P.x54Read) X.reads++; }
  if (!P.x54Read) return;
  const man = COVERAGES[dp.cov] && COVERAGES[dp.cov].man;
  for (const e of M.ents) if (e.side === 'def' && (e.pos === 'CB' || e.pos === 'S') && e.assign) e.tag = e.assign.type === 'man' ? 'MAN' : e.assign.deep ? 'DEEP' : 'ZONE';
  if (!M.rebuild && typeof x9Flash === 'function') x9Flash(dp.n, `FILM READ! ${(COVERAGES[dp.cov] ? COVERAGES[dp.cov].name : '').toUpperCase()}${man ? ' (MAN)' : ''} · OFFENSE +3`, '#7dd8ff', 2.2);
}
const _x54A = A;
A = function (e, k) {
  const v = _x54A(e, k);
  return M && M.play && M.play.x54Read && e && e.side === 'off' && e.team && e.team.isUser ? v + 3 : v;
};

// ---------------------------------------------------------------------
// defense at the line: cushion and audibles
// ---------------------------------------------------------------------
const X54_CUSH = ['normal', 'press', 'soft'], X54_CUSHN = { normal: 'NORMAL', press: 'PRESS', soft: 'SOFT (OFF)' };
function x54UserDef() { return psActive() && defC().isUser && !offC().isUser; }
function x54ApplyCush() {
  const c = M.x54cush || 'normal';
  for (const e of M.ents) {
    if (e.side !== 'def' || e.pos !== 'CB') continue;
    if (e.x54x0 == null) e.x54x0 = e.x;
    e.x = c === 'press' ? M.los + 1.1 : c === 'soft' ? Math.max(e.x54x0, M.los + 8.5) : e.x54x0;
    e.homeX = e.x;
    if (c !== 'normal') e.tag = c === 'press' ? 'PRESS' : 'SOFT'; else if (e.tag === 'PRESS' || e.tag === 'SOFT') e.tag = null;
  }
  if (M.play) M.play.press = c === 'press';
}
function x54CycleCush() {
  M.x54cush = X54_CUSH[(X54_CUSH.indexOf(M.x54cush || 'normal') + 1) % 3];
  x54ApplyCush(); try { SFX.click(); } catch (e) { }
  const e = M.ents.find(x => x.side === 'def' && x.pos === 'CB');
  if (e) floatText(e.x, e.y, `CUSHION: ${X54_CUSHN[M.x54cush]}`, '#ff9de0');
}
function x54AudList() {
  const P = M.play, pl = DEF_PLAYBOOKS[defC().defPB] ? DEF_PLAYBOOKS[defC().defPB].plays : [];
  const others = pl.filter(p => p.n !== P.dp.n), out = [], covs = new Set([P.dp.cov]);
  for (const p of others) if (out.length < 4 && !covs.has(p.cov)) { out.push(p); covs.add(p.cov); }
  for (const p of others) if (out.length < 4 && !out.includes(p)) out.push(p);
  return out.slice(0, 4);
}
function x54DefAudible(i) {
  const l = x54AudList()[i]; if (!l || !x54UserDef()) return;
  const P = M.play, keep = { pclk: M.pclk, clkRun: M.clkRun, t: M.presnapT };
  M.rebuild = true;
  try { setupPlay(P.op, l); } finally { M.rebuild = false; }
  M.pclk = keep.pclk; M.clkRun = keep.clkRun; M.presnapT = Math.max(0.31, keep.t);
  if (typeof GameUI !== 'undefined') { GameUI.psMode = ''; GameUI.presnap(); }
  const e = M.ents.find(x => x.side === 'def' && x.pos === 'LB') || M.ents.find(x => x.side === 'def');
  if (e) floatText(e.x, e.y - 2, 'AUDIBLE!', '#ff9de0');
  try { SFX.click(); } catch (err) { }
  pbpLog(`${defC().team.abbr} defense audibles to ${l.n}`, '', M.poss);
}
const _x54PsKey = presnapKey;
presnapKey = function (k) {
  try {
    if (x54UserDef()) {
      const kl = k.length === 1 ? k.toLowerCase() : k, ui = GameUI, mode = ui.psMode || '';
      if (mode === 'daud' && /^[1-4]$/.test(kl)) { x54DefAudible(+kl - 1); return true; }
      if (kl === 'u') { ui.psMode = mode === 'daud' ? '' : 'daud'; ui.presnap(); return true; }
      if (kl === 'y') { x54CycleCush(); ui.presnap(); return true; }
      if (kl === 'Escape' && mode === 'daud') { ui.psMode = ''; ui.presnap(); return true; }
    }
  } catch (e) { console.warn(e); }
  return _x54PsKey.apply(this, arguments);
};
const _x54Ps = GameUI.presnap;
GameUI.presnap = function () {
  _x54Ps.apply(this, arguments);
  try {
    const el = $('#psbar'); if (!el || !el.classList.contains('on') || !M || !M.play || !x54UserDef()) return;
    if ((this.psMode || '') === 'daud') {
      el.innerHTML = '<b>DEFENSE AUDIBLE TO:</b>' + x54AudList().map((p, i) => `<button class="pchip" data-act="x54DAud" data-i="${i}">${i + 1} · ${esc(p.n)} <small>${esc(COVERAGES[p.cov] ? COVERAGES[p.cov].name : '')}</small></button>`).join('') + '<button class="pchip" data-act="x54Mode" data-m="">✕ BACK</button>';
    } else {
      const c = M.x54cush || 'normal';
      el.insertAdjacentHTML('beforeend', `<button class="pchip" data-act="x54Mode" data-m="daud">U · AUDIBLE</button><button class="pchip ${c !== 'normal' ? 'on' : ''}" data-act="x54Cush">Y · CUSHION: ${X54_CUSHN[c]}</button>`);
    }
  } catch (e) { console.warn(e); }
};
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-act^="x54"]'); if (!b) return;
  e.stopImmediatePropagation(); e.preventDefault();
  const d = b.dataset;
  try {
    if (d.act === 'x54Room') { try { SFX.click(); } catch (er) { } return x54RoomModal(); }
    if (d.act === 'x54DAud') { x54DefAudible(+d.i); }
    else if (d.act === 'x54Mode') { if (x54UserDef()) { GameUI.psMode = d.m || ''; GameUI.presnap(); } }
    else if (d.act === 'x54Cush') { if (x54UserDef()) { x54CycleCush(); GameUI.presnap(); } }
    b.blur && b.blur();
  } catch (er) { console.warn(er); }
}, true);
