// ===================== extras16: more modes =====================
//  TOURNAMENT       4- or 8-team single-elimination cup with a bracket
//  FANTASY DRAFT    you and a CPU GM take turns drafting starters from every team, then play each other
//  MY TEAMS         create-a-team for exhibition modes: name, colors, stripe, playbooks, strength
//  SKILLS CHALLENGE playable QB accuracy and 40-yard dash (and the kicking challenge)
//  CLASSIC GAMES    close, rivalry and playoff franchise games are saved: replay them or replay the 4th quarter
//  RECORDS          personal single-game records and a game log for every game on this device
//  SHOP             coins from games, wins and achievements buy turf colors and footballs
'use strict';

const X16K = { st: 'pixelGridiron.x16', teams: 'pixelGridiron.x16teams', classic: 'pixelGridiron.x16classic', cup: 'pixelGridiron.x16cup' };
function x16S() {
  const S = Object.assign({ coins: 0, owned: ['turf:classic', 'ball:classic'], turf: 'classic', ball: 'classic', recs: {}, log: [], skills: {}, granted: false }, xLoad(X16K.st, {}));
  if (!S.granted) { // a head start for everything already earned on this device
    S.granted = true;
    const c = xCareer(), a = Object.keys(xAchGot()).length;
    S.coins += a * 50 + c.w * 10 + c.g * 5;
    xSave(X16K.st, S);
  }
  return S;
}
function x16Save(S) { xSave(X16K.st, S); }
function x16Coins(n, why) {
  if (!n) return; const S = x16S(); S.coins += n; x16Save(S);
  if (why) setTimeout(() => { try { toast(`+${n} COINS · ${why}`); } catch (e) { } }, 600);
}
const x16Pick = a => a[Math.floor(rnd() * a.length)];
function x16Leave() { window.LEAGUE = null; SFX.init(); closeModal(); }
const x16Clone = o => JSON.parse(JSON.stringify(o));

// ---------------------------------------------------------------------
// MY TEAMS (create-a-team for exhibition modes)
// ---------------------------------------------------------------------
const X16_STR = [['strong', 'CONTENDER'], ['avg', 'AVERAGE'], ['weak', 'UNDERDOG']];
function x16MyTeams() { return xLoad(X16K.teams, []) || []; }
function x16SaveTeams(a) { xSave(X16K.teams, a); }
function x16GenRoster(str) {
  const c = [0, 1, 2, 3, 4, 5].map(() => makeTeam(Math.floor(rnd() * TEAM_DATA.length))).sort((a, b) => teamRatings(b).ovr - teamRatings(a).ovr);
  return (str === 'strong' ? c[0] : str === 'weak' ? c[5] : c[2]).roster;
}
function x16MakeTeam(D) {
  const t = makeTeam(Math.floor(rnd() * TEAM_DATA.length));
  Object.assign(t, { id: D.id, city: D.city, name: D.name, abbr: D.abbr, c1: D.c1, c2: D.c2, xStripe: D.stripe, offPB: D.offPB, defPB: D.defPB, x16my: true });
  t.roster = D.roster ? x16Clone(D.roster) : x16GenRoster(D.str);
  return t;
}
function x16MyTeamsModal() {
  const T = x16MyTeams();
  modal(`<h2>MY TEAMS</h2><p class="small muted">Build up to 4 teams of your own and use them in Tournaments and quick games against anyone. (Franchise mode has its own create-a-team on the team-pick screen.)</p>
    ${T.length ? `<table class="tbl"><tr><th></th><th>TEAM</th><th>OVR</th><th>OFFENSE · DEFENSE</th><th></th></tr>${T.map((d, i) => { const t = x16TeamFrom({ k: 'my', id: d.id }); return `<tr><td><span class="x16chip" style="background:${d.c1};color:${d.c2};border-color:${d.c2}">${esc(d.abbr)}</span></td><td><b>${esc(d.city)} ${esc(d.name)}</b></td><td>${t ? teamRatings(t).ovr : '?'}</td><td class="small">${esc(d.offPB)} · ${esc(d.defPB)}</td>
      <td><button class="btn xs" data-act="x16MyPlay" data-i="${i}">PLAY A GAME</button> <button class="btn xs" data-act="x16MyEdit" data-i="${i}">EDIT</button> <button class="btn xs" data-act="x16MyDel" data-i="${i}">✕</button></td></tr>`; }).join('')}</table>` : '<p class="muted">No teams yet.</p>'}
    <div class="center">${T.length < 4 ? '<button class="btn big" data-act="x16MyEdit" data-i="-1">＋ CREATE A TEAM</button>' : ''} <button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
function x16MyEdit(i) {
  const T = x16MyTeams(), d = T[i] || { city: 'Pixel City', name: 'Thunder', abbr: 'PXC', c1: '#7a2ad8', c2: '#ffd000', stripe: 'c2', offPB: Object.keys(OFF_PLAYBOOKS)[0], defPB: Object.keys(DEF_PLAYBOOKS)[0], str: 'avg' };
  const opt = (list, v) => list.map(k => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(k)}</option>`).join('');
  modal(`<h2>${T[i] ? 'EDIT TEAM' : 'CREATE A TEAM'}</h2>
    <div class="two"><div>
      <label>City</label><input id="x16City" maxlength="16" value="${esc(d.city)}">
      <label>Team name</label><input id="x16Name" maxlength="14" value="${esc(d.name)}">
      <label>Abbreviation (2-3 letters)</label><input id="x16Abbr" maxlength="3" value="${esc(d.abbr)}">
      <div class="two"><div><label>Main color</label><input type="color" id="x16C1" value="${d.c1}"></div><div><label>Second color</label><input type="color" id="x16C2" value="${d.c2}"></div></div>
      <label>Helmet stripe</label><select id="x16Stripe">${X5_STRIPES.map(([k, n]) => `<option value="${k}" ${d.stripe === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <label>Offense</label><select id="x16Off">${opt(Object.keys(OFF_PLAYBOOKS), d.offPB)}</select>
      <label>Defense</label><select id="x16Def">${opt(Object.keys(DEF_PLAYBOOKS), d.defPB)}</select>
      <label>Roster</label><select id="x16Str">${X16_STR.map(([k, n]) => `<option value="${k}" ${d.str === k ? 'selected' : ''}>${n}${T[i] ? ' (new players)' : ''}</option>`).join('')}${T[i] ? '<option value="keep" selected>KEEP MY PLAYERS</option>' : ''}</select>
    </div><div class="x5cprev"><canvas id="x16pH" width="24" height="30"></canvas><canvas id="x16pA" width="24" height="30"></canvas><div id="x16pChip"></div><small class="muted">HOME · AWAY</small></div></div>
    <div class="center"><button class="btn" data-act="x16MyTeams">CANCEL</button><button class="btn big" data-act="x16MySave" data-i="${i}">SAVE TEAM</button></div>`, true);
  const upd = () => {
    const D = x16ReadEdit();
    const fake = { c1: D.c1, c2: D.c2, xStripe: D.stripe, abbr: D.abbr };
    for (const [id, home] of [['x16pH', true], ['x16pA', false]]) {
      const cv = $('#' + id); if (!cv) continue;
      const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 24, 30);
      try { _x3DrawPlayerRaw(g, 12, 28, { pose: 'stand', phase: 0, face: 1, col: uniform(fake, home), skin: SKINS[2], stride: 0.6, pos: 'WR' }, 0); } catch (e) { }
    }
    const chip = $('#x16pChip'); if (chip) chip.innerHTML = `<span class="x16chip" style="background:${D.c1};color:${D.c2};border-color:${D.c2}">${esc(D.abbr)}</span><b>${esc(D.city)} ${esc(D.name)}</b>`;
  };
  for (const id of ['x16City', 'x16Name', 'x16Abbr', 'x16C1', 'x16C2', 'x16Stripe']) { const el = $('#' + id); if (el) { el.addEventListener('input', upd); el.addEventListener('change', upd); } }
  upd();
}
function x16ReadEdit() {
  const v = id => ($('#' + id) || {}).value || '';
  return {
    city: v('x16City').trim().slice(0, 16) || 'Pixel City', name: v('x16Name').trim().slice(0, 14) || 'Thunder',
    abbr: (v('x16Abbr') || 'NEW').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) || 'NEW',
    c1: v('x16C1') || '#7a2ad8', c2: v('x16C2') || '#ffd000', stripe: v('x16Stripe') || 'c2',
    offPB: v('x16Off'), defPB: v('x16Def'), str: v('x16Str') || 'avg',
  };
}
function x16MySave(i) {
  const T = x16MyTeams(), D = x16ReadEdit(), old = T[i];
  if (!OFF_PLAYBOOKS[D.offPB] || !DEF_PLAYBOOKS[D.defPB]) return;
  const id = old ? old.id : 800 + Math.max(-1, ...T.map(t => t.id - 800)) + 1;
  const rec = Object.assign({}, D, { id });
  if (D.str === 'keep' && old) { rec.roster = old.roster; rec.str = old.str; }
  else rec.roster = x16GenRoster(D.str);
  if (old) T[i] = rec; else T.push(rec);
  x16SaveTeams(T); x16TeamCache.delete(id);
  toast(`${D.city} ${D.name} saved.`); x16MyTeamsModal();
}
// teams by reference: { k: 'ex', id } (the 32 league teams) or { k: 'my', id }
const x16TeamCache = new Map();
function x16TeamFrom(ref) {
  if (!ref) return null;
  if (ref.k === 'ex') return xExTeams()[ref.id] || null;
  if (x16TeamCache.has(ref.id)) return x16TeamCache.get(ref.id);
  const d = x16MyTeams().find(t => t.id === ref.id); if (!d) return null;
  const t = x16MakeTeam(d); x16TeamCache.set(ref.id, t); return t;
}
function x16TeamOptions(sel, withRandom) {
  const my = x16MyTeams(), ex = xExTeams();
  return (withRandom ? '<option value="r">Random team</option>' : '') +
    (my.length ? `<optgroup label="MY TEAMS">${my.map(d => `<option value="my:${d.id}" ${sel === 'my:' + d.id ? 'selected' : ''}>${esc(d.city + ' ' + d.name)}</option>`).join('')}</optgroup>` : '') +
    `<optgroup label="LEAGUE">${ex.map(t => `<option value="ex:${t.id}" ${sel === 'ex:' + t.id ? 'selected' : ''}>${esc(t.city + ' ' + t.name)} (${teamRatings(t).ovr})</option>`).join('')}</optgroup>`;
}
function x16RefFrom(v) { if (!v || v === 'r') return { k: 'ex', id: Math.floor(rnd() * xExTeams().length) }; const [k, id] = v.split(':'); return { k, id: +id }; }
function x16Match(home, away, extra) {
  x16Leave();
  startMatch(Object.assign({ home, away, userSide: 'home', qlen: 180, difficulty: 0, exhibition: true, homeOff: home.offPB, homeDef: home.defPB, awayOff: away.offPB, awayDef: away.defPB, onEnd: () => showTitle() }, extra || {}));
}
function x16MyPlay(i) {
  const d = x16MyTeams()[i]; if (!d) return;
  const t = x16TeamFrom({ k: 'my', id: d.id });
  modal(`<h2>${esc(d.city)} ${esc(d.name)} · PLAY</h2><label>Opponent</label><select id="x16Opp">${x16TeamOptions('', true)}</select>
    <div class="center"><button class="btn" data-act="x16MyTeams">BACK</button><button class="btn big" data-act="x16MyGo" data-i="${i}">PLAY ▶</button></div>`);
  window._x16MyT = t;
}

// ---------------------------------------------------------------------
// TOURNAMENT
// ---------------------------------------------------------------------
function x16Cup() { return xLoad(X16K.cup, null); }
function x16CupSave(C) { xSave(X16K.cup, C); }
function x16CupModal() {
  const C = x16Cup();
  if (!C) {
    modal(`<h2>🏆 TOURNAMENT</h2><p class="small muted">A single-elimination cup. You play your games; the rest are simulated. Lose once and you're out. Win it all for 150 coins.</p>
      <label>Your team</label><select id="x16CupT">${x16TeamOptions('', true)}</select>
      <label>Size</label><select id="x16CupN"><option value="4">4 TEAMS (2 wins)</option><option value="8" selected>8 TEAMS (3 wins)</option></select>
      <label>Field</label><select id="x16CupF"><option value="top">THE BEST TEAMS</option><option value="rand">RANDOM TEAMS</option></select>
      <label>Quarter length</label><select id="x16CupQ"><option value="120">2 MIN</option><option value="180" selected>3 MIN</option><option value="300">5 MIN</option></select>
      <div class="center"><button class="btn" data-act="closeModal">CLOSE</button><button class="btn big" data-act="x16CupNew">START ▶</button></div>`);
    return;
  }
  const name = r => { const t = x16TeamFrom(r); return t ? t.abbr : '?'; };
  const cols = C.rounds.map((R, ri) => `<div class="x16rd"><small>${{ 8: 'QUARTERFINALS', 4: 'SEMIFINALS', 2: 'FINAL' }[C.n >> ri]}</small>${R.map(m => {
    const a = C.teams[m.a], b = C.teams[m.b], u = m.a === C.user || m.b === C.user, done = m.w != null;
    return `<div class="x16m ${u ? 'me' : ''}"><div class="${done && m.w === m.a ? 'w' : done ? 'l' : ''}">${esc(name(a))} <b>${done ? m.sa : ''}</b></div><div class="${done && m.w === m.b ? 'w' : done ? 'l' : ''}">${esc(name(b))} <b>${done ? m.sb : ''}</b></div></div>`;
  }).join('')}</div>`).join('');
  const cur = C.rounds[C.rounds.length - 1], mine = cur.find(m => (m.a === C.user || m.b === C.user) && m.w == null);
  const champ = C.champ != null ? x16TeamFrom(C.teams[C.champ]) : null;
  const out = C.out && C.champ == null;
  modal(`<h2>🏆 TOURNAMENT</h2>
    <div class="x16br">${cols}</div>
    ${champ ? `<p class="center"><b class="${C.champ === C.user ? 'pos' : ''}">${C.champ === C.user ? '🏆 YOU WON THE CUP!' : `CHAMPION: ${esc(champ.city + ' ' + champ.name)}`}</b></p>` : out ? '<p class="neg center">You were knocked out.</p>' : ''}
    <div class="center">${mine ? `<button class="btn big" data-act="x16CupPlay">PLAY ${esc(name(C.teams[mine.a === C.user ? mine.b : mine.a]))} ▶</button>` : ''}
    ${out ? '<button class="btn" data-act="x16CupSim">SIM TO THE END</button>' : ''}
    <button class="btn" data-act="x16CupQuit">${champ ? 'NEW TOURNAMENT' : 'ABANDON'}</button> <button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
function x16CupNew() {
  const v = id => ($('#' + id) || {}).value;
  const n = +v('x16CupN') || 8, field = v('x16CupF'), qlen = +v('x16CupQ') || 180;
  const me = x16RefFrom(v('x16CupT'));
  const meT = x16TeamFrom(me);
  let pool = xExTeams().filter(t => !(me.k === 'ex' && t.id === me.id));
  pool = field === 'top' ? pool.sort((a, b) => teamRatings(b).ovr - teamRatings(a).ovr).slice(0, n - 1) : pool.sort(() => rnd() - 0.5).slice(0, n - 1);
  const refs = [me].concat(pool.map(t => ({ k: 'ex', id: t.id })));
  const ord = refs.map((r, i) => ({ r, o: teamRatings(x16TeamFrom(r)).ovr + rnd() * 0.1 })).sort((a, b) => b.o - a.o).map(x => x.r);
  const user = ord.findIndex(r => r.k === me.k && r.id === me.id);
  const pairs = n === 8 ? [[0, 7], [3, 4], [1, 6], [2, 5]] : [[0, 3], [1, 2]];
  const C = { n, qlen, teams: ord, user, rounds: [pairs.map(([a, b]) => ({ a, b }))], champ: null, out: false };
  x16CupSave(C);
  toast(`${meT ? meT.abbr : 'You'} are the #${user + 1} seed.`);
  x16CupModal();
}
function x16CupSimMatch(m, C) {
  const A = x16TeamFrom(C.teams[m.a]), B = x16TeamFrom(C.teams[m.b]);
  const r = simGame(A, B, true, true);
  let sa = r.hs, sb = r.as; if (sa === sb) { if (rnd() < 0.5) sa += 3; else sb += 3; }
  m.sa = sa; m.sb = sb; m.w = sa > sb ? m.a : m.b;
}
function x16CupAdvance(C) {
  const cur = C.rounds[C.rounds.length - 1];
  for (const m of cur) if (m.w == null && m.a !== C.user && m.b !== C.user) x16CupSimMatch(m, C);
  if (C.out) for (const m of cur) if (m.w == null) x16CupSimMatch(m, C);
  if (cur.some(m => m.w == null)) return;
  if (cur.length === 1) {
    C.champ = cur[0].w;
    if (C.champ === C.user && !C.paid) { C.paid = true; x16Coins(150, 'TOURNAMENT CHAMPION'); xUnlock('x16cup'); }
    return;
  }
  const nx = [];
  for (let i = 0; i < cur.length; i += 2) nx.push({ a: cur[i].w, b: cur[i + 1].w });
  C.rounds.push(nx);
}
function x16CupPlay() {
  const C = x16Cup(); if (!C) return;
  const cur = C.rounds[C.rounds.length - 1], m = cur.find(x => (x.a === C.user || x.b === C.user) && x.w == null); if (!m) return;
  const meHome = m.a === C.user; // the higher seed is at home
  const A = x16TeamFrom(C.teams[m.a]), B = x16TeamFrom(C.teams[m.b]);
  x16Match(A, B, {
    userSide: meHome ? 'home' : 'away', qlen: C.qlen, playoff: true, x16cup: true,
    onEnd: (res) => {
      const C2 = x16Cup(); if (!C2) return showTitle();
      const R = C2.rounds[C2.rounds.length - 1], mm = R.find(x => x.a === m.a && x.b === m.b);
      if (mm && mm.w == null && res) {
        let sa = res.home, sb = res.away; if (sa === sb) { if (rnd() < 0.5) sa++; else sb++; }
        mm.sa = sa; mm.sb = sb; mm.w = sa > sb ? mm.a : mm.b;
        if (mm.w !== C2.user) C2.out = true;
        x16CupAdvance(C2); x16CupSave(C2);
      }
      showTitle(); setTimeout(x16CupModal, 200);
    },
  });
}
function x16CupSim() { const C = x16Cup(); if (!C) return; C.out = true; let g = 0; while (C.champ == null && g++ < 6) x16CupAdvance(C); x16CupSave(C); x16CupModal(); }

// ---------------------------------------------------------------------
// FANTASY DRAFT
// ---------------------------------------------------------------------
let X16F = null;
function x16FantasyModal() {
  modal(`<h2>📋 FANTASY DRAFT</h2><p class="small muted">Every player in the league is up for grabs. You and a CPU general manager take turns filling a starting lineup: QB, RB, 3 WR, TE, 5 OL, 4 DL, 3 LB, 3 CB, 2 S, K and P. Then you play each other. The bench is filled with free agents.</p>
    <label>Who picks first?</label><select id="x16FFirst"><option value="coin">COIN FLIP</option><option value="me">ME</option><option value="cpu">THE CPU</option></select>
    <label>Your colors</label><div class="two"><div><input type="color" id="x16FC1" value="#0b7a4b"></div><div><input type="color" id="x16FC2" value="#ffd000"></div></div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button><button class="btn big" data-act="x16FStart">START THE DRAFT ▶</button></div>`);
}
function x16FStart() {
  const v = id => ($('#' + id) || {}).value;
  const first = v('x16FFirst'), meFirst = first === 'me' ? true : first === 'cpu' ? false : rnd() < 0.5;
  const pool = [];
  for (const t of xExTeams()) for (const p of t.roster) if (!p.inj && STARTERS[p.pos]) pool.push({ p, tm: t.abbr });
  pool.sort((a, b) => b.p.ovr - a.p.ovr);
  X16F = { pool, me: [], cpu: [], turn: meFirst ? 'me' : 'cpu', round: 1, pick: 1, pos: 'QB', c1: v('x16FC1') || '#0b7a4b', c2: v('x16FC2') || '#ffd000', log: [] };
  if (!meFirst) x16FCpuPick();
  x16FDraw();
}
const X16_TOTAL = Object.values(STARTERS).reduce((a, b) => a + b, 0);
function x16FNeed(side, pos) { const have = X16F[side].filter(x => x.p.pos === pos).length; return STARTERS[pos] - have; }
function x16FDraft(side, e) {
  X16F.pool = X16F.pool.filter(x => x !== e); X16F[side].push(e);
  X16F.log.unshift(`${side === 'me' ? 'YOU' : 'CPU'}: ${e.p.pos} ${pname(e.p)} (${e.p.ovr})`);
  X16F.pick++; X16F.round = Math.ceil(X16F.pick / 2);
}
function x16FCpuPick() {
  const need = POS_LIST.filter(p => x16FNeed('cpu', p) > 0); if (!need.length) return;
  let best = null, bv = -1e9;
  for (const e of X16F.pool) {
    if (!need.includes(e.p.pos)) continue;
    const v = e.p.ovr + (e.p.pos === 'QB' ? 7 : e.p.pos === 'K' || e.p.pos === 'P' ? -14 : 0) + x16FNeed('cpu', e.p.pos) * 0.6 + rnd() * 3;
    if (v > bv) { bv = v; best = e; }
  }
  if (best) x16FDraft('cpu', best);
}
function x16FMine(e) {
  if (!X16F || X16F.me.length >= X16_TOTAL || x16FNeed('me', e.p.pos) <= 0) return;
  x16FDraft('me', e);
  if (X16F.cpu.length < X16_TOTAL) x16FCpuPick();
  // when you're full the CPU fills its remaining spots
  if (X16F.me.length >= X16_TOTAL) while (X16F.cpu.length < X16_TOTAL) x16FCpuPick();
  const need = POS_LIST.filter(p => x16FNeed('me', p) > 0);
  if (need.length && !need.includes(X16F.pos)) X16F.pos = need[0];
  x16FDraw();
}
function x16FAuto(all) {
  do {
    const need = POS_LIST.filter(p => x16FNeed('me', p) > 0); if (!need.length) break;
    let best = null, bv = -1e9;
    for (const e of X16F.pool) { if (!need.includes(e.p.pos)) continue; const v = e.p.ovr + (e.p.pos === 'QB' ? 7 : e.p.pos === 'K' || e.p.pos === 'P' ? -14 : 0); if (v > bv) { bv = v; best = e; } }
    if (!best) break;
    x16FMine(best);
  } while (all);
  x16FDraw();
}
function x16FDraw() {
  const F = X16F; if (!F) return;
  const done = F.me.length >= X16_TOTAL;
  const slots = side => POS_LIST.map(pos => { const g = F[side].filter(x => x.p.pos === pos); return `<div class="x16slot"><b>${pos}</b>${g.map(x => `<span>${esc(pname(x.p))} <i>${x.p.ovr}</i></span>`).join('')}${'<span class="muted">—</span>'.repeat(Math.max(0, STARTERS[pos] - g.length))}</div>`; }).join('');
  const avg = side => F[side].length ? Math.round(F[side].reduce((a, x) => a + x.p.ovr, 0) / F[side].length) : 0;
  const list = F.pool.filter(x => x.p.pos === F.pos).slice(0, 10);
  modal(`<h2>📋 FANTASY DRAFT · ${done ? 'COMPLETE' : 'PICK ' + F.pick + ' OF ' + X16_TOTAL * 2}</h2>
    ${done ? '' : `<div class="filters">${POS_LIST.map(p => { const n = x16FNeed('me', p); return `<button class="pchip ${F.pos === p ? 'on' : ''}" data-act="x16FPos" data-p="${p}" ${n <= 0 ? 'disabled' : ''}>${p}${n > 0 ? ' ×' + n : ' ✓'}</button>`; }).join('')}</div>
    <table class="tbl"><tr><th>PLAYER</th><th>TEAM</th><th>OVR</th><th></th></tr>${list.map(x => `<tr><td>${x.p.pos} ${esc(pname(x.p))}</td><td>${esc(x.tm)}</td><td><b>${x.p.ovr}</b></td><td><button class="btn xs" data-act="x16FPick" data-id="${x.p.id}">DRAFT</button></td></tr>`).join('')}</table>`}
    <div class="two"><div class="panel"><h3>YOUR TEAM · AVG ${avg('me')}</h3><div class="x16slots">${slots('me')}</div></div><div class="panel"><h3>CPU TEAM · AVG ${avg('cpu')}</h3><div class="x16slots">${slots('cpu')}</div></div></div>
    <p class="small muted">${F.log.slice(0, 4).map(esc).join(' · ')}</p>
    <div class="center">${done ? '<button class="btn big" data-act="x16FPlay">PLAY THE GAME ▶</button>' : '<button class="btn" data-act="x16FAuto">AUTO PICK</button> <button class="btn" data-act="x16FAutoAll">AUTO-DRAFT THE REST</button>'} <button class="btn" data-act="closeModal">QUIT</button></div>`, true);
}
function x16FTeam(side) {
  const F = X16F, me = side === 'me';
  const t = makeTeam(Math.floor(rnd() * TEAM_DATA.length));
  Object.assign(t, me ? { id: 901, city: 'Fantasy', name: 'Dream Team', abbr: 'YOU', c1: F.c1, c2: F.c2 } : { id: 902, city: 'CPU', name: 'Draft Kings', abbr: 'CPU', c1: '#202020', c2: '#ff3b3b' });
  const roster = F[side].map(x => x16Clone(x.p));
  for (const pos of POS_LIST) { let n = roster.filter(p => p.pos === pos).length; while (n++ < ROSTER_START[pos]) roster.push(makePlayer(pos, clamp(58 + gauss() * 4, 45, 68), rint(22, 30))); }
  t.roster = roster;
  return t;
}
function x16FPlay() {
  if (!X16F || X16F.me.length < X16_TOTAL) return;
  const A = x16FTeam('me'), B = x16FTeam('cpu');
  x16Match(A, B, { x16fantasy: true });
}

// ---------------------------------------------------------------------
// CLASSIC GAMES (saved from franchise mode)
// ---------------------------------------------------------------------
const X16_SLIM = ['hist', 'stats', 'career', 'log', 'awards', 'contract', 'xHist', 'offers', 'mailSeen'];
function x16SlimTeam(t) {
  const o = {};
  for (const k of ['id', 'city', 'name', 'abbr', 'c1', 'c2', 'xStripe', 'offPB', 'defPB', 'conf', 'div']) o[k] = t[k];
  o.roster = t.roster.map(p => { const q = {}; for (const k in p) if (!X16_SLIM.includes(k)) q[k] = p[k]; q.inj = 0; return q; });
  o.coaches = t.coaches;
  return x16Clone(o);
}
function x16SaveClassic() {
  try {
    const L = window.LEAGUE; if (!M || !M.opts.franchise || !L) return;
    const us = userSide(), them = other(us), su = M.score[us], st = M.score[them];
    const close = Math.abs(su - st) <= 3, po = !!M.opts.playoff, riv = !!M.opts.rivalry;
    if (!close && !po && !riv) return;
    const q3 = s => M.qs[s].slice(0, 3).reduce((a, b) => a + b, 0);
    const g = {
      t: Date.now(), label: `${L.season} ${po ? 'PLAYOFFS' : 'WEEK ' + L.week}${M.opts.title ? ' · TITLE GAME' : riv ? ' · RIVALRY' : ''}`,
      home: x16SlimTeam(M.T.home.team), away: x16SlimTeam(M.T.away.team), us, hs: M.score.home, as: M.score.away, q3h: q3('home'), q3a: q3('away'),
    };
    let C = xLoad(X16K.classic, []) || [];
    C.unshift(g); C = C.slice(0, 6);
    for (let n = C.length; n > 0; n--) { try { localStorage.setItem(X16K.classic, JSON.stringify(C.slice(0, n))); break; } catch (e) { } }
  } catch (e) { console.warn(e); }
}
function x16ClassicModal() {
  const C = xLoad(X16K.classic, []) || [];
  modal(`<h2>🎞 CLASSIC GAMES</h2><p class="small muted">Close games, rivalry games and playoff games you play in franchise mode are saved here (the last 6), rosters and all. Replay one from the start, or go back to the start of the 4th quarter and see if it ends differently.</p>
    ${C.length ? `<table class="tbl">${C.map((g, i) => `<tr><td class="small">${esc(g.label)}</td><td><b>${esc(g.away.abbr)} ${g.as} @ ${esc(g.home.abbr)} ${g.hs}</b></td><td class="small muted">after 3 qtrs: ${g.q3a}-${g.q3h}</td>
      <td><button class="btn xs" data-act="x16ClGo" data-i="${i}">REPLAY</button> <button class="btn xs" data-act="x16ClQ4" data-i="${i}">REPLAY THE 4TH</button></td></tr>`).join('')}</table>` : '<p class="muted">No classics yet. Play close, rivalry or playoff games in franchise mode.</p>'}
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
function x16ClassicGo(i, q4) {
  const g = (xLoad(X16K.classic, []) || [])[i]; if (!g) return;
  const H = x16Clone(g.home), A = x16Clone(g.away);
  for (const t of [H, A]) Object.assign(t, { w: 0, l: 0, t: 0, pf: 0, pa: 0 });
  const extra = { userSide: g.us, x16classic: true, qlen: 180 };
  if (q4) {
    const us = g.us === 'home' ? g.q3h : g.q3a, them = g.us === 'home' ? g.q3a : g.q3h;
    extra.scenario = { id: 'x16q4', n: 'WHAT IF?', d: `${g.label}: the 4th quarter, ${us}-${them}`, side: 'off', us, them, clock: 180, los: 25, to: 3 };
  }
  x16Match(H, A, extra);
}

// ---------------------------------------------------------------------
// RECORDS + coins after every game
// ---------------------------------------------------------------------
const X16_RECS = [
  ['pts', 'POINTS SCORED'], ['margin', 'BIGGEST WIN'], ['yds', 'TOTAL YARDS'], ['pyds', 'PASSING YARDS (PLAYER)'], ['rush', 'RUSHING YARDS (PLAYER)'],
  ['ryds', 'RECEIVING YARDS (PLAYER)'], ['td', 'TOUCHDOWNS'], ['sack', 'SACKS'], ['dint', 'INTERCEPTIONS'], ['long', 'LONGEST PLAY'],
];
function x16AfterGame() {
  if (!M || M.opts.practice || M._x16done || M.watch) return;
  M._x16done = true;
  const us = userSide(), them = other(us), su = M.score[us], st = M.score[them], won = su > st;
  const S = Object.values(M.stats).filter(s => s.p && M.pside[s.p.id] === us);
  const sum = k => S.reduce((a, s) => a + (s[k] || 0), 0), top = k => S.reduce((b, s) => (s[k] || 0) > (b ? b[k] || 0 : 0) ? s : b, null);
  const R = x16S(), when = new Date().toLocaleDateString(), vs = M.T[them].team.abbr;
  const mode = M.opts.franchise ? 'FRANCHISE' : M.opts.daily ? 'DAILY' : M.opts.x16cup ? 'TOURNAMENT' : M.opts.x16fantasy ? 'FANTASY' : M.opts.scenario ? 'SCENARIO' : M.x5two ? '2-PLAYER' : 'EXHIBITION';
  const vals = { pts: su, margin: won ? su - st : 0, yds: sum('pyds') + sum('rush'), td: sum('ptd') + sum('rutd'), sack: sum('sack'), dint: sum('dint'), long: M.xLong || 0 };
  for (const k of ['pyds', 'rush', 'ryds']) { const s = top(k); vals[k] = s ? s[k] || 0 : 0; if (s) vals[k + 'N'] = `${s.p.pos} ${pname(s.p)}`; }
  const news = [];
  for (const [k, n] of X16_RECS) {
    const v = vals[k] || 0, old = R.recs[k];
    if (v > 0 && (!old || v > old.v)) { R.recs[k] = { v, who: vals[k + 'N'] || M.T[us].team.abbr, vs, when, mode }; if (old) news.push(n); }
  }
  R.log.unshift({ when, mode, us: M.T[us].team.abbr, vs, su, st });
  R.log = R.log.slice(0, 25);
  // coins
  let c = 10 + (won ? 15 : 0) + vals.td * 2;
  if (M.xDailyWon) c += 40;
  R.coins += c;
  x16Save(R);
  setTimeout(() => { try { toast(`+${c} COINS${news.length ? ' · NEW RECORD: ' + news[0] : ''}`); } catch (e) { } }, 900);
  x16SaveClassic();
}
const _x16End = endGame;
endGame = function () {
  const r = _x16End.apply(this, arguments);
  try { x16AfterGame(); } catch (e) { console.warn(e); }
  return r;
};
// every achievement pays 50 coins
const _x16Unlock = xUnlock;
xUnlock = function (id) { const r = _x16Unlock.apply(this, arguments); if (r) x16Coins(50, 'ACHIEVEMENT'); return r; };
ACHS.push(['x16cup', 'CUP CHAMPION', 'Win a tournament'], ['x16fan', 'FANTASY GM', 'Win a fantasy draft game'], ['x16qb', 'BULLSEYE', 'Score 14+ in the QB accuracy challenge'], ['x16dash', 'TRACK STAR', 'Run a 40 under 4.40']);
for (const a of ACHS) ACH_N[a[0]] = a;
const _x16Rec = xRecordGame;
xRecordGame = function () {
  const r = _x16Rec.apply(this, arguments);
  try { const us = userSide(); if (M.opts.x16fantasy && M.score[us] > M.score[other(us)]) xUnlock('x16fan'); } catch (e) { }
  return r;
};
function x16RecordsModal() {
  const R = x16S();
  modal(`<h2>📊 RECORDS</h2><p class="small muted">Your best single games on this device, in every mode. Franchise records live in the franchise's own record book.</p>
    <table class="tbl"><tr><th>RECORD</th><th></th><th>BY</th><th>VS</th><th>MODE</th><th>DATE</th></tr>${X16_RECS.map(([k, n]) => { const r = R.recs[k]; return `<tr><td>${n}</td><td><b>${r ? r.v + (k === 'long' ? ' yd' : '') : '—'}</b></td><td>${r ? esc(r.who) : ''}</td><td>${r ? esc(r.vs) : ''}</td><td class="small">${r ? esc(r.mode) : ''}</td><td class="small muted">${r ? esc(r.when) : ''}</td></tr>`; }).join('')}</table>
    <h3>SKILLS CHALLENGE</h3><p class="small">QB ACCURACY: <b>${R.skills.qb != null ? R.skills.qb + ' PTS' : '—'}</b> · 40-YARD DASH: <b>${R.skills.dash ? R.skills.dash.toFixed(2) + 's' : '—'}</b></p>
    <h3>RECENT GAMES</h3>${R.log.length ? `<table class="tbl">${R.log.slice(0, 12).map(g => `<tr><td class="small muted">${esc(g.when)}</td><td class="small">${esc(g.mode)}</td><td><b class="${g.su > g.st ? 'pos' : g.su < g.st ? 'neg' : ''}">${g.su > g.st ? 'W' : g.su < g.st ? 'L' : 'T'} ${g.su}-${g.st}</b></td><td>${esc(g.us)} vs ${esc(g.vs)}</td></tr>`).join('')}</table>` : '<p class="muted">No games yet.</p>'}
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}

// ---------------------------------------------------------------------
// SHOP: turf colors and footballs
// ---------------------------------------------------------------------
const X16_SHOP = {
  turf: { n: 'FIELD TURF', items: { classic: ['CLASSIC GREEN', 0, null], blue: ['BLUE TURF', 300, '#1d5bd8'], purple: ['MIDNIGHT PURPLE', 300, '#6b2bd1'], red: ['RED ZONE', 400, '#c8202a'], black: ['BLACKOUT', 500, '#1a1a1a'], gold: ['GOLD RUSH', 500, '#d8a21d'] } },
  ball: { n: 'FOOTBALL', items: { classic: ['CLASSIC', 0, ['#7a3e12', '#5a2c0c', '#ffffff']], gold: ['GOLD BALL', 200, ['#e8b31c', '#a87a08', '#ffffff']], neon: ['NEON', 200, ['#39ff14', '#1f9e09', '#111111']], usa: ['STARS & STRIPES', 250, ['#d8222a', '#1d3d8f', '#ffffff']], ice: ['ICE', 250, ['#a8e6ff', '#4aa8d8', '#ffffff']], pink: ['PINK', 250, ['#ff6fb5', '#c2347a', '#ffffff']] } },
};
function x16ShopModal() {
  const S = x16S();
  const cat = (k) => { const C = X16_SHOP[k]; return `<h3>${C.n}</h3><div class="x16shop">${Object.entries(C.items).map(([id, [n, cost, col]]) => {
    const own = S.owned.includes(k + ':' + id), on = S[k] === id;
    const sw = k === 'turf' ? `<i style="background:${col || '#3f9b3f'}"></i>` : `<i style="background:${col[0]};border-color:${col[1]}"></i>`;
    return `<div class="x16item ${on ? 'on' : ''}">${sw}<b>${n}</b><small>${own ? (on ? 'EQUIPPED' : 'OWNED') : cost + ' COINS'}</small>
      ${on ? '' : own ? `<button class="btn xs" data-act="x16Equip" data-k="${k}" data-id="${id}">USE</button>` : `<button class="btn xs" data-act="x16Buy" data-k="${k}" data-id="${id}" ${S.coins < cost ? 'disabled' : ''}>BUY</button>`}</div>`;
  }).join('')}</div>`; };
  modal(`<h2>🛒 SHOP</h2><p>COINS: <b class="warn">${S.coins}</b></p><p class="small muted">Earn coins every game (+10, +15 for a win, +2 a touchdown), +50 per achievement, +40 for beating the daily challenge and +150 for winning a tournament. Your look is used in every game on this device.</p>
    ${cat('turf')}${cat('ball')}<div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
function x16Buy(k, id) {
  const S = x16S(), it = X16_SHOP[k] && X16_SHOP[k].items[id]; if (!it) return;
  if (S.owned.includes(k + ':' + id)) return;
  if (S.coins < it[1]) return toast('Not enough coins.', true);
  S.coins -= it[1]; S.owned.push(k + ':' + id); S[k] = id; x16Save(S);
  toast(`Bought ${it[0]}!`); x16ShopModal();
}
function x16Equip(k, id) { const S = x16S(); if (!S.owned.includes(k + ':' + id)) return; S[k] = id; x16Save(S); x16ShopModal(); }
let X16_LOOK = null;
function x16Look() { if (!X16_LOOK) { const S = x16S(); X16_LOOK = { turf: S.turf, ball: S.ball }; } return X16_LOOK; }
const _x16Field = drawField;
drawField = function (ctx, camX) {
  const r = _x16Field.apply(this, arguments);
  try {
    const it = X16_SHOP.turf.items[x16Look().turf], col = it && it[2];
    if (col) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'color'; ctx.fillStyle = col;
      const t = sy(0), b = sy(FIELD_W); ctx.fillRect(0, t, VIEW_W, b - t);
      ctx.restore();
    }
  } catch (e) { }
  return r;
};
const _x16Ball = drawBall;
drawBall = function (ctx, x, y, spin) {
  const it = X16_SHOP.ball.items[x16Look().ball];
  if (!it || x16Look().ball === 'classic') return _x16Ball.apply(this, arguments);
  const [a, b, w] = it[2];
  ctx.fillStyle = a;
  if (spin % 2) { ctx.fillRect(x - 1, y - 1, 3, 2); } else { ctx.fillRect(x - 2, y - 1, 4, 2); ctx.fillStyle = b; ctx.fillRect(x - 2, y, 1, 1); }
  ctx.fillStyle = w; ctx.fillRect(x, y - 1, 1, 1);
};
const _x16Start = startMatch;
startMatch = function () { X16_LOOK = null; return _x16Start.apply(this, arguments); };

// ---------------------------------------------------------------------
// SKILLS CHALLENGE: QB accuracy and the 40-yard dash, played in a little canvas
// ---------------------------------------------------------------------
let X16SK = null;
function x16SkillsModal() {
  const S = x16S();
  modal(`<h2>🎯 SKILLS CHALLENGE</h2><p class="small muted">Beat your best scores. New records pay 25 coins.</p>
    <div class="x5arcs">
      <button class="x5arc" data-act="x16SkQB"><span class="x5ai">🎯</span><b>QB ACCURACY</b><small>8 throws from 10 to 45 yards. Press SPACE (or tap) when the crosshair is on the target. Deep targets are worth 3.</small>${S.skills.qb != null ? `<em>BEST ${S.skills.qb} PTS</em>` : ''}</button>
      <button class="x5arc" data-act="x16SkDash"><span class="x5ai">💨</span><b>40-YARD DASH</b><small>Alternate ◀ and ▶ (or tap the two buttons) as fast as you can.</small>${S.skills.dash ? `<em>BEST ${S.skills.dash.toFixed(2)}s</em>` : ''}</button>
      <button class="x5arc" data-act="x5Kick"><span class="x5ai">🏈</span><b>KICKING CHALLENGE</b><small>Longer and longer field goals in the wind.</small></button>
    </div><div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}
function x16SkStart(kind) {
  modal(`<h2>${kind === 'qb' ? '🎯 QB ACCURACY' : '💨 40-YARD DASH'}</h2>
    <canvas id="x16sk" width="240" height="120" class="x16cv"></canvas>
    <p id="x16skTxt" class="center small"></p>
    <div class="center">${kind === 'dash' ? '<button class="btn big x16tap" data-act="x16SkL">◀</button> <button class="btn big x16tap" data-act="x16SkR">▶</button>' : '<button class="btn big x16tap" data-act="x16SkHit">THROW</button>'}
    <button class="btn" data-act="x16SkQuit">DONE</button></div>`, true);
  X16SK = kind === 'qb'
    ? { kind, i: 0, pts: 0, line: [], T: [[10, 1], [10, 1], [20, 2], [20, 2], [30, 3], [30, 3], [40, 3], [45, 3]], ch: 0, dir: 1, ty: 0.5, tdir: 1, flight: 0, last: 0, over: false }
    : { kind, x: 0, v: 0, t: 0, started: false, lastK: null, over: false, ph: 0 };
  X16SK.raf = requestAnimationFrame(x16SkLoop);
}
function x16SkLoop(ts) {
  const K = X16SK; if (!K) return;
  const cv = $('#x16sk'); if (!cv) { X16SK = null; return; }
  const dt = K.prev ? Math.min(0.05, (ts - K.prev) / 1000) : 0.016; K.prev = ts;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  g.fillStyle = '#2f7d32'; g.fillRect(0, 0, 240, 120);
  for (let i = 0; i < 240; i += 20) { g.fillStyle = (i / 20) % 2 ? '#2b752e' : '#32843a'; g.fillRect(i, 0, 20, 120); }
  if (K.kind === 'qb') x16SkQB(g, dt); else x16SkDash(g, dt);
  K.raf = requestAnimationFrame(x16SkLoop);
}
function x16SkQB(g, dt) {
  const K = X16SK, cur = K.T[K.i];
  const txt = $('#x16skTxt');
  if (K.over || !cur) { if (txt) txt.innerHTML = `FINAL: <b>${K.pts}</b> / 20 · ${K.line.join(' ')}`; drawText(g, K.pts + ' PTS', 120, 50, 2, '#ffd000', 'center', '#000'); return; }
  const dist = cur[0], X = 20 + dist * 4.4, rad = Math.max(3, 9 - dist * 0.13);
  // the target slides up and down, faster when it's deep
  K.ty += K.tdir * dt * (0.25 + dist * 0.008); if (K.ty > 0.85 || K.ty < 0.15) K.tdir *= -1;
  K.ch += K.dir * dt * 1.1; if (K.ch > 1 || K.ch < 0) { K.dir *= -1; K.ch = clamp(K.ch, 0, 1); }
  const TY = 10 + K.ty * 100, CY = 10 + K.ch * 100;
  g.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) g.fillRect(20 + i * 50, 0, 1, 120);
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X, TY, rad + 2, 0, 7); g.fill(); g.fillStyle = '#d82020'; g.beginPath(); g.arc(X, TY, rad, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(X - 1, TY - 1, 2, 2);
  g.fillStyle = '#ffd000'; g.fillRect(X - 12, CY, 24, 1); g.fillRect(X, CY - 4, 1, 9);
  g.fillStyle = '#e6e6e6'; g.fillRect(8, 56, 5, 9); g.fillStyle = '#7a3e12'; g.fillRect(13, 58, 3, 2);
  drawText(g, `THROW ${K.i + 1}/8 - ${dist} YDS - ${cur[1]} PT${cur[1] > 1 ? 'S' : ''}`, 120, 3, 1, '#ffffff', 'center', '#000');
  drawText(g, 'SCORE ' + K.pts, 236, 112, 1, '#ffd000', 'right', '#000');
  if (K.flash > 0) { K.flash -= dt; drawText(g, K.hit ? 'HIT!' : 'MISS', 120, 52, 2, K.hit ? '#7dff7d' : '#ff6060', 'center', '#000'); }
  if (txt) txt.textContent = 'SPACE or THROW when the crosshair crosses the target';
}
function x16SkThrow() {
  const K = X16SK; if (!K || K.kind !== 'qb' || K.over) return;
  const cur = K.T[K.i]; if (!cur) return;
  const TY = 10 + K.ty * 100, CY = 10 + K.ch * 100, rad = Math.max(3, 9 - cur[0] * 0.13);
  const hit = Math.abs(TY - CY) <= rad + 1;
  if (hit) K.pts += cur[1];
  K.line.push(hit ? '✓' : '✕'); K.hit = hit; K.flash = 0.7; K.i++;
  try { SFX.init(); hit ? SFX.catchB() : SFX.tone(160, 0.12, 'square', 0.04); } catch (e) { }
  if (K.i >= K.T.length) { K.over = true; x16SkDone('qb', K.pts); }
}
function x16SkDash(g, dt) {
  const K = X16SK, txt = $('#x16skTxt');
  const X = 20 + K.x * 5;
  g.fillStyle = '#ffffff'; g.fillRect(20, 0, 1, 120); g.fillRect(220, 0, 2, 120);
  for (let y = 0; y <= 40; y += 10) drawText(g, String(y), 20 + y * 5, 108, 1, '#ffffff', 'center');
  if (K.started && !K.over) {
    K.t += dt; K.v = Math.max(0, K.v - dt * 7); K.x = Math.min(40, K.x + K.v * dt);
    if (K.x >= 40) { K.over = true; x16SkDone('dash', +K.t.toFixed(2)); }
  }
  K.ph += K.v * dt * 1.2;
  try { _x3DrawPlayerRaw(g, Math.round(X), 70, { pose: K.v > 0.5 ? 'run' : 'stand', phase: K.ph, face: 1, col: { helmet: '#c8202a', stripe: '#ffffff', jersey: '#c8202a', trim: '#ffffff', pants: '#e6e6e6', sock: '#c8202a', glove: '#ffffff' }, skin: SKINS[3], stride: Math.min(1, K.v / 6), pos: 'WR' }, 0); } catch (e) { }
  drawText(g, (K.t).toFixed(2) + 's', 236, 3, 2, '#ffd000', 'right', '#000');
  if (txt) txt.textContent = K.over ? `TIME: ${K.t.toFixed(2)}s` : K.started ? 'GO GO GO!' : 'Alternate ◀ ▶ to start';
}
function x16SkStep(k) {
  const K = X16SK; if (!K || K.kind !== 'dash' || K.over) return;
  if (K.lastK === k) { K.v = Math.max(0, K.v - 0.6); return; } // same key twice: stumble
  K.lastK = k; K.started = true; K.v = Math.min(11.2, K.v + 1.45);
}
function x16SkDone(kind, v) {
  const S = x16S(), best = S.skills[kind];
  const better = kind === 'qb' ? best == null || v > best : !best || v < best;
  if (better) { S.skills[kind] = v; x16Save(S); if (best != null) x16Coins(25, 'NEW SKILLS RECORD'); }
  if (kind === 'qb' && v >= 14) xUnlock('x16qb');
  if (kind === 'dash' && v < 4.4) xUnlock('x16dash');
}
function x16SkQuit() { if (X16SK) cancelAnimationFrame(X16SK.raf); X16SK = null; x16SkillsModal(); }
window.addEventListener('keydown', (e) => {
  const K = X16SK; if (!K || !$('#x16sk')) return;
  if (K.kind === 'qb' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) x16SkThrow(); }
  if (K.kind === 'dash' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'a' || e.key === 'd')) { e.preventDefault(); if (!e.repeat) x16SkStep(e.key === 'ArrowLeft' || e.key === 'a' ? 'L' : 'R'); }
});

// ---------------------------------------------------------------------
// title menu
// ---------------------------------------------------------------------
(function () {
  const menu = document.querySelector('#title .menu'); if (!menu) return;
  const util = menu.querySelector('.x5util');
  const mk = (act, txt, cls) => { const b = document.createElement('button'); b.className = cls || 'btn'; b.dataset.act = act; b.textContent = txt; return b; };
  const row = (cls, ...els) => { const d = document.createElement('div'); d.className = cls; els.forEach(e => d.appendChild(e)); util ? menu.insertBefore(d, util) : menu.appendChild(d); return d; };
  row('x5row3', mk('x16Cup', 'TOURNAMENT'), mk('x16Fan', 'FANTASY DRAFT'), mk('x16Skills', 'SKILLS CHALLENGE'));
  row('x5row3', mk('x16My', 'MY TEAMS'), mk('x16Classic', 'CLASSIC GAMES'), mk('x17Board', 'LEADERBOARD'));
  if (util) { util.appendChild(mk('x16Recs', 'RECORDS', 'btn sm')); util.appendChild(mk('x16Shop', 'SHOP', 'btn sm')); }
})();
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset, i = +d.i;
  const acts = {
    x16Cup: () => x16CupModal(), x16CupNew: () => x16CupNew(), x16CupPlay: () => x16CupPlay(), x16CupSim: () => x16CupSim(),
    x16CupQuit: () => { const C = x16Cup(); if (C && C.champ == null && !confirm('Abandon this tournament?')) return; xSave(X16K.cup, null); x16CupModal(); },
    x16Fan: () => x16FantasyModal(), x16FStart: () => x16FStart(), x16FPos: () => { if (X16F) { X16F.pos = d.p; x16FDraw(); } },
    x16FPick: () => { const e = X16F && X16F.pool.find(x => String(x.p.id) === d.id); if (e) x16FMine(e); },
    x16FAuto: () => x16FAuto(false), x16FAutoAll: () => x16FAuto(true), x16FPlay: () => x16FPlay(),
    x16My: () => x16MyTeamsModal(), x16MyTeams: () => x16MyTeamsModal(), x16MyEdit: () => x16MyEdit(i), x16MySave: () => x16MySave(i),
    x16MyDel: () => { const T = x16MyTeams(); if (!T[i] || !confirm(`Delete ${T[i].city} ${T[i].name}?`)) return; x16TeamCache.delete(T[i].id); T.splice(i, 1); x16SaveTeams(T); x16MyTeamsModal(); },
    x16MyPlay: () => x16MyPlay(i), x16MyGo: () => { const t = window._x16MyT, o = x16TeamFrom(x16RefFrom(($('#x16Opp') || {}).value)); if (t && o) x16Match(t, o); },
    x16Classic: () => x16ClassicModal(), x16ClGo: () => x16ClassicGo(i, false), x16ClQ4: () => x16ClassicGo(i, true),
    x16Recs: () => x16RecordsModal(), x16Shop: () => x16ShopModal(), x16Buy: () => x16Buy(d.k, d.id), x16Equip: () => x16Equip(d.k, d.id),
    x16Skills: () => x16SkillsModal(), x16SkQB: () => x16SkStart('qb'), x16SkDash: () => x16SkStart('dash'),
    x16SkHit: () => x16SkThrow(), x16SkL: () => x16SkStep('L'), x16SkR: () => x16SkStep('R'), x16SkQuit: () => x16SkQuit(),
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { SFX.init(); SFX.click(); } catch (e) { } acts[d.act](); }
}, true);
// leaving the skills canvas any other way stops its loop
const _x16Close = closeModal;
closeModal = function () { if (X16SK) { cancelAnimationFrame(X16SK.raf); X16SK = null; } return _x16Close.apply(this, arguments); };

TIPS.push(
  'TIP: TOURNAMENT mode: win 2 or 3 straight playoff games for the cup and 150 coins.',
  'TIP: Spend coins in the SHOP on new turf colors and footballs.',
  'TIP: Build your own teams in MY TEAMS and take them into tournaments.',
  'TIP: Close and playoff franchise games are saved in CLASSIC GAMES. Replay the 4th quarter and change history.',
);
const _x16Help = showHelp;
showHelp = function () {
  _x16Help.apply(this, arguments);
  const h = $('#modal .help'); if (!h) return;
  h.insertAdjacentHTML('afterbegin', `<h3>MORE MODES</h3>
  <p><b>Tournament:</b> a 4- or 8-team single-elimination cup with a bracket. You play your games, the rest are simulated.</p>
  <p><b>Fantasy draft:</b> you and a CPU GM take turns drafting a starting lineup from every team, then play each other.</p>
  <p><b>My teams:</b> create up to 4 teams (name, colors, helmet stripe, playbooks, roster strength) for tournaments and quick games.</p>
  <p><b>Skills challenge:</b> QB accuracy (time the crosshair on the target) and the 40-yard dash (alternate ◀ ▶), plus the kicking challenge.</p>
  <p><b>Classic games:</b> close, rivalry and playoff games from franchise mode are saved. Replay one, or replay just the 4th quarter.</p>
  <p><b>Records & shop:</b> single-game records for every game on this device. Coins from games, wins and achievements buy turf colors and footballs.</p>
  <p><b>Leaderboard:</b> post your daily challenge score online and see how you rank (needs a free account).</p>`);
};

(function () {
  const st = document.createElement('style');
  st.textContent = `.x16chip{display:inline-block;border:2px solid;padding:1px 4px;font-size:8px;margin-right:6px}
  .x16br{display:flex;gap:10px;overflow-x:auto;padding:6px 0}.x16rd{display:flex;flex-direction:column;justify-content:space-around;gap:8px;min-width:120px}
  .x16rd small{color:var(--mut);font-size:8px}.x16m{border:2px solid var(--line);background:var(--panel)}.x16m.me{border-color:#ffd000}
  .x16m div{display:flex;justify-content:space-between;padding:3px 6px;font-size:9px}.x16m div.w{color:#7dff7d}.x16m div.l{color:var(--mut);text-decoration:line-through}
  .x16slots{display:grid;grid-template-columns:1fr;gap:2px}.x16slot{font-size:8px}.x16slot b{display:inline-block;width:26px;color:#ffd000}.x16slot span{margin-right:8px}.x16slot i{color:var(--mut);font-style:normal}
  .x16shop{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:6px}.x16item{border:2px solid var(--line);padding:6px;display:flex;flex-direction:column;gap:3px;align-items:flex-start}
  .x16item.on{border-color:#7dff7d}.x16item i{display:block;width:100%;height:14px;border:2px solid #120e1e}.x16item small{font-size:8px;color:var(--mut)}
  .x16cv{width:100%;max-width:720px;image-rendering:pixelated;display:block;margin:0 auto;border:2px solid var(--line)}
  .x16tap{min-width:90px;touch-action:manipulation}`;
  document.head.appendChild(st);
})();
