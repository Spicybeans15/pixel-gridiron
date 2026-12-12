// =====================================================================
// extras31: CAREER MODE
// Create a high school athlete, play Senior Night in front of college scouts,
// pick a school, play a college career (weekly energy, depth chart battles,
// skill points, abilities, NIL, awards, the transfer portal), then declare
// for the pro draft. The draft happens in the 32-team league from one of your
// franchise saves (or a fresh one) and your player joins that league for real.
// =====================================================================
'use strict';
window.X31C = null;
const X31_ARCH = {
  QB: [['FIELD GENERAL', ['awr', 'tha']], ['SCRAMBLER', ['spd', 'agi']], ['STRONG ARM', ['thp', 'tha']]],
  RB: [['POWER BACK', ['str', 'blk']], ['ELUSIVE BACK', ['agi', 'spd']], ['RECEIVING BACK', ['cth', 'agi']]],
  WR: [['DEEP THREAT', ['spd', 'cth']], ['ROUTE RUNNER', ['agi', 'awr']], ['POSSESSION', ['cth', 'str']]],
  TE: [['VERTICAL', ['spd', 'cth']], ['BLOCKING', ['blk', 'str']], ['HYBRID', ['cth', 'blk']]],
  OL: [['PASS PRO', ['blk', 'awr']], ['ROAD GRADER', ['str', 'blk']], ['AGILE', ['agi', 'blk']]],
  DL: [['SPEED RUSHER', ['spd', 'prs']], ['POWER RUSHER', ['str', 'prs']], ['RUN STOPPER', ['str', 'tck']]],
  LB: [['RUN STOPPER', ['tck', 'str']], ['COVERAGE', ['cov', 'spd']], ['PASS RUSHER', ['prs', 'spd']]],
  CB: [['MAN LOCKDOWN', ['cov', 'spd']], ['ZONE BALLHAWK', ['awr', 'cth']], ['SLOT', ['agi', 'cov']]],
  S: [['ENFORCER', ['tck', 'str']], ['CENTERFIELD', ['cov', 'spd']], ['HYBRID', ['tck', 'cov']]],
  K: [['ACCURATE', ['kac', 'awr']], ['BIG LEG', ['kpw', 'kac']]],
  P: [['DIRECTIONAL', ['kac', 'awr']], ['BIG LEG', ['kpw', 'kac']]],
};
const X31_TRAIT = { coach: ["COACH'S KID", '+6 Awareness, coaches trust you sooner'], farm: ['FARM STRONG', '+6 Strength, fewer injuries'], track: ['TRACK STAR', '+5 Speed'], film: ['FILM RAT', 'Film study gives double'], home: ['HOMETOWN HERO', 'Twice the fans, better NIL deals'] };
const X31_TOWN = { small: ['MILLBROOK', 'Miners', 'MIL', '#1d3557', '#f2b632', 'Small town: fewer scouts, a town that loves you'], sub: ['WESTFIELD GLEN', 'Wolves', 'WGL', '#2a5a2a', '#e6e6e6', 'Suburb: normal attention'], city: ['PORT CALDER', 'Comets', 'PCA', '#5a1f7a', '#ffd000', 'Big city: more scouts, higher expectations'] };
// abilities: each tier is a permanent rating boost with a name
const X31_ABIL = {
  QB: [['POCKET RADAR', { awr: 3 }], ['DIME DROPPER', { tha: 3 }], ['ICE VEINS', { awr: 2, tha: 2 }], ['FIELD MARSHAL', { awr: 3, tha: 3, thp: 2 }]],
  RB: [['JUKE BOX', { agi: 3 }], ['BULLDOZER', { str: 3 }], ['SECOND WIND', { spd: 2, agi: 2 }], ['FREIGHT TRAIN', { str: 3, spd: 3, agi: 2 }]],
  WR: [['SURE HANDS', { cth: 3 }], ['ROUTE ARTIST', { agi: 3 }], ['SKYWALKER', { cth: 2, spd: 2 }], ['MISMATCH', { spd: 3, cth: 3, agi: 2 }]],
  TE: [['SAFETY VALVE', { cth: 3 }], ['SEAM RUNNER', { spd: 3 }], ['BIG BODY', { blk: 2, str: 2 }], ['UNGUARDABLE', { cth: 3, spd: 2, blk: 2 }]],
  OL: [['ANCHOR', { str: 3 }], ['PULL MASTER', { agi: 3 }], ['BRICK WALL', { blk: 3 }], ['BLINDSIDE BODYGUARD', { blk: 3, str: 3, awr: 2 }]],
  DL: [['GET OFF', { spd: 3 }], ['EDGE THREAT', { prs: 3 }], ['RUN STUFFER', { tck: 2, str: 2 }], ['QB HUNTER', { prs: 3, spd: 3, str: 2 }]],
  LB: [['DIAGNOSE', { awr: 3 }], ['RUN STUFFER', { tck: 3 }], ['SIDELINE TO SIDELINE', { spd: 2, cov: 2 }], ['FIELD GENERAL D', { tck: 3, awr: 3, cov: 2 }]],
  CB: [['BALL HAWK', { cth: 3 }], ['LOCKDOWN', { cov: 3 }], ['PICK SIX', { cov: 2, spd: 2 }], ['NO-FLY ZONE', { cov: 3, spd: 3, awr: 2 }]],
  S: [['BALL HAWK', { cth: 3 }], ['ENFORCER', { tck: 3 }], ['CENTERFIELD', { cov: 2, spd: 2 }], ['NO-FLY ZONE', { cov: 3, tck: 3, awr: 2 }]],
  K: [['STEADY PLANT', { kac: 3 }], ['WIND READER', { awr: 3 }], ['BIG LEG', { kpw: 3 }], ['AUTOMATIC', { kac: 4, kpw: 3 }]],
  P: [['STEADY PLANT', { kac: 3 }], ['WIND READER', { awr: 3 }], ['BIG LEG', { kpw: 3 }], ['COFFIN CORNER', { kac: 4, kpw: 3 }]],
};
const X31_TIER = [['BRONZE', 5, 0], ['SILVER', 10, 0], ['GOLD', 18, 0], ['SUPERSTAR', 30, 85]];
const X31_GOALS = {
  QB: [['pyds', 150, 'Throw for 150 yards'], ['ptd', 2, 'Throw 2 touchdown passes'], ['noint', 0, 'No interceptions']],
  RB: [['rush', 80, 'Run for 80 yards'], ['rutd', 1, 'Score a rushing touchdown'], ['car', 12, 'Get 12 carries']],
  WR: [['ryds', 70, 'Catch for 70 yards'], ['rec', 4, 'Make 4 catches'], ['rtd', 1, 'Catch a touchdown']],
  TE: [['ryds', 40, 'Catch for 40 yards'], ['rec', 3, 'Make 3 catches'], ['rtd', 1, 'Catch a touchdown']],
  OL: [['nosa', 0, 'Allow no sacks'], ['pbs', 10, 'Pass block on 10 snaps'], ['win', 1, 'Win the game']],
  DL: [['sack', 1, 'Get a sack'], ['tkl', 3, 'Make 3 tackles'], ['qbp', 2, 'Pressure the QB twice']],
  LB: [['tkl', 5, 'Make 5 tackles'], ['sack', 1, 'Get a sack'], ['pd', 1, 'Break up a pass']],
  CB: [['pd', 1, 'Break up a pass'], ['dint', 1, 'Intercept a pass'], ['tkl', 3, 'Make 3 tackles']],
  S: [['pd', 1, 'Break up a pass'], ['dint', 1, 'Intercept a pass'], ['tkl', 3, 'Make 3 tackles']],
  K: [['fgm', 1, 'Make a field goal'], ['nofgx', 0, "Don't miss a kick"], ['xp', 2, 'Make 2 extra points']],
  P: [['pnt', 2, 'Punt twice'], ['win', 1, 'Win the game'], ['i20', 1, 'Pin a punt inside the 20']],
};
const X31_DEALS = [
  ["TONY'S PIZZA BARN", 'Score a touchdown at home', (l, c) => c.home && x31Tds(l) > 0, 1500],
  ['RIDGEWAY MOTORS', 'Win a road game', (l, c) => !c.home && c.won, 3000],
  ['BOLT SNEAKERS', 'Earn an A game grade', (l, c) => c.grade === 'A', 4000],
  ['PIXEL PALACE GAMES', 'Win a rivalry game', (l, c) => c.rival && c.won, 2500],
  ['MAPLE HOLLOW CREAMERY', 'Win at home', (l, c) => c.home && c.won, 1200],
];
const X31_AWARDS = { QB: 'THE IRON ARM', RB: 'THE BREAKAWAY', WR: 'THE SURE HANDS', TE: 'THE SURE HANDS', OL: 'THE ANVIL', DL: 'THE ANVIL', LB: 'THE CLAMP', CB: 'THE CLAMP', S: 'THE CLAMP', K: 'THE GOLDEN TOE', P: 'THE GOLDEN TOE' };
function x31Tds(l) { return (l.ptd || 0) + (l.rutd || 0) + (l.rtd || 0); }
function x31Me() { const C = X31C; if (!C) return null; if (C.school != null) { const t = C.W.schools[C.school]; const p = t && t.roster.find(x => x.x31me); if (p) return p; } return C.p; }
function x31Team() { const C = X31C; return C.school != null ? C.W.schools[C.school] : null; }
function x31Save() { X30UI.mode = 'career'; x30Save(); }

// ---------------------------------------------------------------------
// story panels: an 8-bit text box that types out
// ---------------------------------------------------------------------
function x31Story(panels, done) {
  let i = 0;
  const show = () => {
    const P = panels[i];
    modal(`<div class="x31story"><div class="x31scene" style="background:${P.bg || '#0c0820'}">${P.art || ''}</div>
      <div class="x31box"><b class="c">${esc(P.who || '')}</b><div id="x31type"></div><span class="x31more">▼</span></div>
      <div class="center"><button class="btn" data-act="x31StoryNext">${i < panels.length - 1 ? 'NEXT ▶' : esc(P.btn || 'CONTINUE ▶')}</button>${i < panels.length - 1 ? '<button class="btn xs" data-act="x31StorySkip">SKIP</button>' : ''}</div></div>`);
    const el = $('#x31type'), txt = P.txt; let n = 0;
    clearInterval(window._x31TypeT);
    window._x31TypeT = setInterval(() => { n += 2; if (!el.isConnected) return clearInterval(window._x31TypeT); el.textContent = txt.slice(0, n); if (n % 6 === 0) try { SFX.tone(520 + (P.pitch || 0), 0.02, 'square', 0.02); } catch (e) { } if (n >= txt.length) clearInterval(window._x31TypeT); }, 22);
  };
  window._x31StoryNext = () => { i++; if (i >= panels.length) { closeModal(); done && done(); } else show(); };
  window._x31StorySkip = () => { i = panels.length; closeModal(); done && done(); };
  show();
}
function x31Art(kind, C) {
  const t = C && C.hs ? C.hs : { c1: '#1d3557', c2: '#f2b632' };
  const fig = (x, col, h) => `<i style="left:${x}%;bottom:18%;background:${col};height:${h || 26}%"></i>`;
  if (kind === 'locker') return `<div class="x31art" style="background:linear-gradient(#3a2a1a 0 60%,#2a1f14 60%)">${[10, 22, 34, 46, 58, 70, 82].map(x => `<s style="left:${x}%"></s>`).join('')}${fig(45, t.c1, 34)}</div>`;
  if (kind === 'stands') return `<div class="x31art" style="background:linear-gradient(#0c0c2a 0 30%,#202040 30% 70%,#1d7a1d 70%)">${[8, 16, 24, 70, 78, 86].map(x => fig(x, ['#f87858', '#58d854', '#3cbcfc', '#ffd000'][x % 4], 14)).join('')}<em style="left:40%">SCOUTS</em>${fig(42, '#ffffff', 12)}${fig(52, '#ffd000', 12)}</div>`;
  if (kind === 'field') return `<div class="x31art" style="background:linear-gradient(#000 0 40%,#1d7a1d 40%)">${fig(30, t.c1, 22)}${fig(60, '#7a1f1f', 22)}<em style="left:38%">FRIDAY NIGHT</em></div>`;
  if (kind === 'table') return `<div class="x31art" style="background:#2a1f4a"><b style="left:15%;width:70%;bottom:10%;height:22%"></b>${[25, 45, 65].map((x, i) => `<u style="left:${x}%;background:${(C.hatCols || [])[i] || '#888'}"></u>`).join('')}</div>`;
  if (kind === 'stage') return `<div class="x31art" style="background:radial-gradient(circle at 50% 0,#2a3a8a,#000830 70%)"><b style="left:44%;width:12%;bottom:18%;height:30%;background:#5c3c18"></b>${fig(47, '#fcbcb0', 14)}<em style="left:30%">PRO DRAFT</em></div>`;
  return '';
}

// ---------------------------------------------------------------------
// create an athlete
// ---------------------------------------------------------------------
function x31CreateModal() {
  const m = slotsMeta();
  const link = slotNums().map(n => m[n] ? `<option value="${n}">FRANCHISE SLOT ${n}: ${esc(m[n].abbr || '')} ${esc(m[n].name || 'SAVE')} · ${m[n].season || ''}${m[n].commish ? ' · COMMISSIONER' : ''}</option>` : '').join('');
  modal(`<h2>CAREER MODE · CREATE YOUR ATHLETE</h2><p class="small">From Senior Night to the pros. Your pro career happens in the league from one of your franchise saves.</p>
    <div class="x30form"><label>FIRST NAME<input id="x31fn" value="Jesse" maxlength="14"></label><label>LAST NAME<input id="x31ln" value="Carter" maxlength="16"></label>
    <label>NUMBER<input id="x31num" type="number" value="7" min="0" max="99"></label>
    <label>POSITION<select id="x31pos">${POS_LIST.map(p => `<option ${p === 'QB' ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    <label>ARCHETYPE<select id="x31arch"></select></label>
    <label>HOMETOWN<select id="x31town">${Object.entries(X31_TOWN).map(([k, v]) => `<option value="${k}">${v[0]} ${v[1].toUpperCase()}</option>`).join('')}</select></label>
    <label>DIFFICULTY<select id="x31diff">${DIFFS.map(([n, v], i) => `<option value="${v}" ${i === 1 ? 'selected' : ''}>${n.toUpperCase()}</option>`).join('')}</select></label>
    <label>PRO LEAGUE<select id="x31link">${link}<option value="0">FRESH 32-TEAM LEAGUE</option></select></label></div>
    <p class="small muted" id="x31townTxt"></p>
    <h3>BACKGROUND</h3><div class="x30pick">${Object.entries(X31_TRAIT).map(([k, [n, d]], i) => `<label class="pbopt"><input type="radio" name="x31tr" value="${k}" ${i === 0 ? 'checked' : ''}><b>${n}</b><small>${d}</small></label>`).join('')}</div>
    <div class="center"><button class="btn" data-act="closeModal">CANCEL</button><button class="btn big" data-act="x31Create">TO SENIOR NIGHT ▶</button></div>`, true);
  const upd = () => { const pos = $('#x31pos').value; $('#x31arch').innerHTML = X31_ARCH[pos].map(([n, ks], i) => `<option value="${i}">${n} (+${ks.map(k => ATTR_NAMES[k] || k).join(', +')})</option>`).join(''); $('#x31townTxt').textContent = X31_TOWN[$('#x31town').value][5]; };
  $('#x31pos').addEventListener('change', upd); $('#x31town').addEventListener('change', upd); upd();
}
function x31Create() {
  const pos = $('#x31pos').value, arch = X31_ARCH[pos][+$('#x31arch').value || 0], trait = (document.querySelector('input[name=x31tr]:checked') || {}).value || 'coach', town = $('#x31town').value;
  const W = x30NewWorld(START_SEASON);
  const p = makePlayer(pos, 58 + rnd() * 4, 17);
  p.fn = ($('#x31fn').value || 'Jesse').trim().slice(0, 14); p.ln = ($('#x31ln').value || 'Carter').trim().slice(0, 16);
  p.num = clamp(+$('#x31num').value || 7, 0, 99);
  p.a[arch[1][0]] = Math.min(99, p.a[arch[1][0]] + 6); p.a[arch[1][1]] = Math.min(99, p.a[arch[1][1]] + 6);
  if (trait === 'coach') p.a.awr += 6; if (trait === 'farm') p.a.str += 6; if (trait === 'track') p.a.spd += 5;
  for (const k of ATTRS) p.a[k] = clamp(p.a[k], 20, 99);
  p.ovr = calcOvr(pos, p.a);
  if (p.ovr < 60) x30Grow(p, 60 - p.ovr);
  let guard = 0; while (p.ovr > 72 && guard++ < 200) { const ks = ATTRS.filter(k => OVR_W[pos][k] && p.a[k] > 40); const k = pick(ks); p.a[k]--; p.ovr = calcOvr(pos, p.a); }
  p.x31me = true; p.cls = -1; p.dev = 'S'; p.devK = true; p.pot = Math.max(p.pot, p.ovr + 20); p.contract = null; p.inj = null;
  const T = X31_TOWN[town];
  window.X31C = {
    v: 1, W, p, pos, arch: arch[0], trait, town, diff: +$('#x31diff').value || 0, link: +$('#x31link').value || 0,
    hs: { name: T[0], mascot: T[1], abbr: T[2], c1: T[3], c2: T[4] }, stage: 'sn',
    sp: 0, trust: trait === 'coach' ? 60 : 50, gpa: 3.0, fans: town === 'small' ? 300 : town === 'city' ? 1200 : 600, cash: 0, energy: 10,
    plan: { train: 2, film: 1, acad: 1, brand: 1, rest: 1, attr: arch[1][0] }, abil: 0, seasons: [], awards: [], season: null, deal: null, gym: false, nutri: false, coachUsed: false, transfers: 0,
  };
  if (trait === 'home') X31C.fans *= 2;
  W.diff = X31C.diff;
  X30UI.mode = 'career'; X30UI.W = W; X30UI.tab = 'home';
  closeModal(); x31Save();
  x31Story([
    { who: 'COACH ' + x31HsCoach(X31C).toUpperCase(), art: x31Art('locker', X31C), txt: `Forty-eight minutes, ${p.fn}. Senior night. ${x31Foe(X31C)[0].replace(/\B\w+/g, c => c.toLowerCase())} is in our house, and the district title is on the line. Then it's the rest of your life.` },
    { who: 'THE STANDS', art: x31Art('stands', X31C), txt: `Your mom has a sign. Your kid sister Jamie has a foam finger. And up in the bleachers: college scouts with clipboards, here to see number ${p.num}.` },
    { who: 'EARL GAINES · WMLB 1340', art: x31Art('field', X31C), pitch: -80, txt: `Good evening from ${T[0]}! A lotta folks came a long way to see this kid. Let's play some football.`, btn: 'TO THE FIELD ▶' },
  ], () => x31Show());
}
// each career gets its own high school coach, Senior Night rival and hometown paper
const X31_FOES = [['DRY CREEK', 'Rattlers', 'DRY', '#7a1f1f', '#e6c27a'], ['PINE BLUFF', 'Panthers', 'PBF', '#1a1a1a', '#c8202a'], ['RIVERTON', 'Raiders', 'RVT', '#3a2a6a', '#c8c8c8'], ['GRANITE HILLS', 'Grizzlies', 'GRH', '#5a3a1a', '#f2b632'], ['BLACKWATER', 'Bears', 'BKW', '#0e3a2a', '#e6e6e6']];
const X31_PAPER = { small: 'LEDGER', sub: 'GAZETTE', city: 'COURIER' };
function x31Foe(C) { if (C.foe == null) C.foe = C.stage && C.stage !== 'hs' && C.stage !== 'sn' ? 0 : Math.floor(rnd() * X31_FOES.length); return X31_FOES[C.foe] || X31_FOES[0]; }
function x31HsCoach(C) { if (!C.hsCoach) C.hsCoach = C.stage && C.stage !== 'hs' && C.stage !== 'sn' ? 'Hank Purdy' : `${pick(X33_FN)} ${pick(X33_LN)}`; return C.hsCoach; }
function x31Paper(C) { return `THE ${C.hs.name} ${X31_PAPER[C.town] || 'LEDGER'}`; }
function x31Show() { X30UI.mode = 'career'; X30UI.W = X31C.W; screen('x30'); x31Render(); }

// ---------------------------------------------------------------------
// SENIOR NIGHT
// ---------------------------------------------------------------------
function x31BaseStars(ovr) { return ovr >= 71 ? 4.5 : ovr >= 68 ? 4 : ovr >= 64 ? 3 : 2; }
function x31Interested(C) {
  if (C.int) return C.int;
  const st = x31BaseStars(C.p.ovr) + (C.town === 'city' ? 0.5 : C.town === 'small' ? -0.5 : 0);
  const list = shuffle(C.W.schools.filter(t => Math.abs(t.prest - st) <= 1.5)).slice(0, C.town === 'small' ? 3 : C.town === 'city' ? 6 : 4);
  C.int = list.map(t => t.id);
  return C.int;
}
function x31SNHtml(C) {
  const p = C.p, G = X31_GOALS[p.pos], sch = x31Interested(C).map(id => C.W.schools[id]);
  if (C.snRes) return x31SNResultHtml(C);
  const F = x31Foe(C), locked = C.lock !== false && typeof x34Unit === 'function' && !!x34Unit(p.pos);
  return `<div class="homegrid"><div><div class="panel x30next"><h3>SENIOR NIGHT · ${esc(C.hs.name)} ${esc(C.hs.mascot.toUpperCase())} VS ${esc(F[0])} ${esc(F[1].toUpperCase())}</h3>
    <p class="y">STAKES: win the district title and the last playoff spot. Scouts are watching.</p>
    <h3>SCOUT GOALS</h3>${G.map(g => `<div class="goal"><span>${esc(g[2])}</span><small class="muted">${esc(sch.length ? sch[G.indexOf(g) % sch.length].abbr : '')} SCOUT</small></div>`).join('')}
    <p class="small muted">Every goal you hit raises your grade. Your grade sets your final star rating and your college offers. ${locked ? (p.pos === 'K' || p.pos === 'P' ? 'Player Lock is on: in a live game you take your own kicks and the coach runs the rest.' : `Player Lock is on: in a live game you control only #${p.num} ${esc(p.fn)}.`) : `You control the whole team; the goals are for ${esc(p.fn)}.`}</p>
    <div class="center"><button class="btn big" data-act="x31SN" data-m="full">PLAY SENIOR NIGHT ▶</button><button class="btn" data-act="x31SN" data-m="q4">PLAY THE CLUTCH 4TH QUARTER</button><button class="btn" data-act="x31SN" data-m="sim">SIM THE GAME</button></div></div></div>
    <div><div class="panel"><h3>RECRUITING STATUS</h3><p>${x30Stars(x31BaseStars(p.ovr))} · OVR ${p.ovr}</p>${sch.map(t => `<div>${teamChip(t)} ${esc(t.city)} ${esc(t.name)} <small class="muted">${x30Stars(t.prest)}</small></div>`).join('')}</div>
    ${x31CardHtml(C, p)}</div></div>`;
}
function x31HsTeams(C) {
  const T = C.hs, us = x30MkTeam([T.name, T.mascot, T.abbr, T.c1, T.c2, 'MW', 0.4], 900), F = x31Foe(C), them = x30MkTeam([F[0], F[1], F[2], F[3], F[4], 'MW', 0.9], 901);
  us.city = T.name; them.city = F[0];
  // the hometown team is built around its star
  us.roster = us.roster.filter((q, i) => !(q.pos === C.p.pos && i === us.roster.findIndex(z => z.pos === C.p.pos)));
  us.roster.push(C.p);
  return [us, them];
}
function x31SNPlay(mode) {
  const C = X31C, [us, them] = x31HsTeams(C), p = C.p;
  C.starter = true;
  const fin = (hs, as, stats, pre) => {
    const line = x30AddLine({}, (stats && stats[p.id]) || {});
    if (pre) x30AddLine(line, x30SimLine(p, 0.72));
    x31SNGrade(C, hs, as, line);
  };
  if (mode === 'sim') {
    const r = simGame(us, them, true, true);
    return fin(r.hs, r.as, { [p.id]: x30SimLine(p, 1, 3) });
  }
  const W = { schools: { 900: us, 901: them }, user: 900, diff: C.diff };
  W.schools[900] = us; W.schools[901] = them;
  x30Kickoff(W, { h: 900, a: 901, name: 'SENIOR NIGHT' }, mode, (res) => { x31Show(); fin(res.hs, res.as, res.stats, mode === 'q4' && !(res.pre && res.pre.seeded)); });
}
function x31GoalVal(k, l, won) {
  if (k === 'noint') return (l.int || 0) === 0 && (l.att || 0) > 0;
  if (k === 'nosa') return (l.sa || 0) === 0;
  if (k === 'nofgx') return (l.fgx || 0) === 0;
  if (k === 'win') return won;
  return l[k] || 0;
}
function x31GoalMet(g, l, won) { const v = x31GoalVal(g[0], l, won); return typeof v === 'boolean' ? v : v >= g[1]; }
function x31SNGrade(C, hs, as, line) {
  const won = hs > as, G = X31_GOALS[C.p.pos];
  let sc = 0, met = 0;
  for (const g of G) { const v = x31GoalVal(g[0], line, won); const r = typeof v === 'boolean' ? (v ? 1 : 0) : g[1] ? Math.min(1.25, v / g[1]) : 1; sc += r; if (x31GoalMet(g, line, won)) met++; }
  let score = sc / G.length * 40 + met * 10 + (won ? 15 : 0) + (won && Math.abs(hs - as) <= 8 ? 10 : 0) - (line.int || 0) * 5;
  const grade = score >= 95 ? 'A+' : score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F';
  const d = { 'A+': 1, A: 0.5, B: 0, C: -0.5, D: -1, F: -1.5 }[grade];
  const stars = clamp(x31BaseStars(C.p.ovr) + d + (C.town === 'city' ? 0.25 : 0), 1, 5);
  C.stars = Math.round(stars * 2) / 2;
  C.snRes = { hs, as, won, line, met, grade, score: Math.round(score) };
  // offers: schools near your star rating; a walk-on spot at a big program if you're a 2-star or below
  const pool = C.W.schools.filter(t => t.prest <= C.stars + 0.5 && t.prest >= C.stars - 1.5);
  const offers = shuffle(pool).slice(0, clamp(Math.round(C.stars) + 1, 2, 6)).map(t => ({ id: t.id }));
  if (C.stars <= 2) { const big = C.W.schools.filter(t => t.prest >= 4); offers.push({ id: pick(big).id, walk: true }); }
  for (const o of offers) { const t = C.W.schools[o.id]; o.prom = x31Promise(C, t, o.walk); o.honest = rnd() < 0.7; }
  C.offers = offers; C.visits = 0;
  x31Save(); x31Show();
  const T = C.hs;
  x31Story([
    { who: won ? 'DISTRICT CHAMPIONS!' : 'THE LOCKER ROOM', art: x31Art(won ? 'field' : 'locker', C), txt: won ? `${T.name} wins ${hs}-${as}! The ${T.mascot} are district champs and the town storms the field.` : `${T.name} falls ${hs}-${as}. Coach ${x31HsCoach(C).split(' ').pop()} sits down next to you. "You left it all out there, kid. They saw it."` },
    { who: x31Paper(C), art: `<div class="x31paper">THE ${esc(T.name)}<br>${X31_PAPER[C.town] || 'LEDGER'}</div>`, txt: `${won ? `"#${C.p.num} LEADS ${T.mascot.toUpperCase()} TO THE TITLE!"` : `"EVEN IN DEFEAT, #${C.p.num} SHOWED HE BELONGS."`}  Senior Night grade: ${grade}. You're now a ${C.stars}-star recruit with ${offers.length} offers.`, btn: 'SEE MY OFFERS ▶' },
  ], () => { C.stage = 'recruit'; x31Save(); x31Show(); });
}
function x31SNResultHtml(C) {
  const R = C.snRes, G = X31_GOALS[C.p.pos];
  return `<div class="panel x30next"><h3>SENIOR NIGHT: ${R.won ? 'WIN' : 'LOSS'} ${Math.max(R.hs, R.as)}-${Math.min(R.hs, R.as)} · GRADE ${R.grade}</h3><p>${esc(x30LineTxt(R.line))}</p>
    ${G.map(g => `<div class="goal"><span>${esc(g[2])}</span><b class="${x31GoalMet(g, R.line, R.won) ? 'pos' : 'neg'}">${x31GoalMet(g, R.line, R.won) ? '✔' : '✘'}</b></div>`).join('')}
    <div class="center"><button class="btn big" data-act="x31Stage" data-s="recruit">SEE MY OFFERS ▶</button></div></div>`;
}

// ---------------------------------------------------------------------
// RECRUITING: the corkboard, official visits, signing day
// ---------------------------------------------------------------------
function x31DepthRank(t, p) { return t.roster.filter(q => q.pos === p.pos && q !== p && !q.x31me && q.cls < 3 && q.ovr > p.ovr).length + 1; }
function x31Promise(C, t, walk) {
  if (walk) return 'WALK ON: EARN EVERYTHING';
  const r = x31DepthRank(t, C.p), s = STARTERS[C.p.pos];
  return r <= s ? 'START AS A FRESHMAN' : r <= s + 1 ? 'COMPETE FOR THE STARTING JOB' : 'REDSHIRT AND DEVELOP';
}
function x31RecruitHtml(C) {
  const p = C.p, sel = C.sel != null ? C.sel : 0, o = C.offers[sel], t = C.W.schools[o.id];
  const rank = x31DepthRank(t, p), prom = o.seen ? (o.honest || rank > STARTERS[p.pos] + 1 ? o.prom : 'START AS A FRESHMAN') : '???';
  const pins = C.offers.map((x, i) => { const s = C.W.schools[x.id]; return `<button class="x31pen ${i === sel ? 'on' : ''}" data-act="x31Sel" data-i="${i}" style="--c1:${s.c1};--c2:${s.c2}"><span>${esc(s.abbr)}</span></button>`; }).join('');
  const nil = Math.round((t.prest * 2500 + C.fans * 2) / 100) * 100;
  return `<div class="x31cork"><div class="panel"><h3>YOUR STOCK ${x30Stars(C.stars)} · SENIOR NIGHT GRADE ${C.snRes.grade}</h3><div class="x31pins">${pins}</div></div>
    <div class="panel x30next"><h3>${teamChip(t, true)} ${esc(t.city)} ${esc(t.name)} ${x30Stars(t.prest)}${o.walk ? ' <span class="x30badge">WALK-ON</span>' : ''}</h3>
    <table class="tbl"><tr><td>CONFERENCE</td><td>${X30_CONFS[t.conf]}</td></tr><tr><td>DEPTH CHART AT ${p.pos}</td><td>#${rank}${rank <= STARTERS[p.pos] ? ' (STARTER)' : ''}</td></tr>
    <tr><td>HOME</td><td>${X30_REG[t.reg]}</td></tr><tr><td>ACADEMICS</td><td>${x30Grade(t.acad)}</td></tr><tr><td>TEAM OVR</td><td>${x30Ovr(t)}</td></tr>
    <tr><td>NIL POTENTIAL</td><td>${o.walk ? 'NONE' : '$' + nil.toLocaleString() + ' / YEAR'}</td></tr>
    <tr><td>COACH'S PROMISE</td><td>${esc(prom)}${o.seen && !o.honest && (C.trait === 'coach' || C.trait === 'film') ? ' <b class="neg">(?) something felt off</b>' : ''}</td></tr></table>
    <p class="small muted">Official visits left: ${3 - C.visits}. A visit reveals the coach's promise. Some coaches oversell.</p>
    <div class="center">${o.seen || C.visits >= 3 ? '' : '<button class="btn" data-act="x31Visit">OFFICIAL VISIT</button>'}<button class="btn big" data-act="x31Commit">COMMIT TO ${esc(t.abbr)} ▶</button></div></div></div>`;
}
function x31Commit() {
  const C = X31C, o = C.offers[C.sel || 0], t = C.W.schools[o.id], p = C.p;
  const fin = C.offers.slice(0, 3).map(x => C.W.schools[x.id]); if (!fin.includes(t)) fin[2] = t;
  C.hatCols = fin.map(s => s.c1);
  x31Story([{ who: 'SIGNING DAY', art: x31Art('table', C), txt: `Three hats on the table in the ${C.hs.name} gym: ${fin.map(s => s.abbr).join(', ')}. The cameras are rolling. You reach for... ${t.city}!` },
    { who: `HEAD COACH, ${t.city.toUpperCase()}`, art: x31Art('locker', { hs: t }), txt: `Welcome to ${t.city}, ${p.fn}. ${o.walk ? 'Nothing is given here. Earn it.' : 'We told you the plan. Now go make it real.'}`, btn: 'START COLLEGE ▶' }], () => {
    p.cls = 0; p.age = 18; p.exp = 0; p.stars = C.stars;
    t.roster.push(p);
    C.school = t.id; C.walk = !!o.walk; C.prom = o.prom; C.stage = 'college'; C.W.user = t.id; C.p = null;
    C.trust = clamp(C.trust + (o.prom === 'START AS A FRESHMAN' && o.honest ? 15 : 0) - (o.walk ? 15 : 0), 10, 100);
    C.season = x31NewSeasonLog(C);
    C.W.news.unshift(`${x30Stars(C.stars)} ${p.pos} ${p.fn} ${p.ln} signs with ${t.city}.`);
    x31Save(); x31Show();
  });
}

// ---------------------------------------------------------------------
// COLLEGE: the weekly loop
// ---------------------------------------------------------------------
function x31NewSeasonLog(C) { return { year: C.W.year, school: C.school, line: {}, gp: 0, gs: 0, pts: 0, games: [] }; }
function x31Energy(C) { return 10 + (C.gym ? 2 : 0); }
function x31PlanCost(P) { return P.train * 2 + P.film * 2 + P.acad + P.brand + P.rest; }
function x31Starter(C) {
  const t = x31Team(), me = x31Me(); if (!t || !me) return false;
  if (me.inj) return false;
  const eff = me.ovr + (C.trust - 50) / 8;
  const better = t.roster.filter(q => q.pos === me.pos && q !== me && !q.inj && q.ovr > eff).length;
  return better < (STARTERS[me.pos] || 1);
}
// the depth chart follows the coach: your athlete starts only if he's earned it
const _x31Depth = depth;
depth = function (team, pos) {
  const arr = _x31Depth.apply(this, arguments);
  try {
    const C = X31C; if (!C || X30UI.mode !== 'career' || !team || !team.college) return arr;
    const i = arr.findIndex(p => p.x31me); if (i < 0) return arr;
    const me = arr[i]; if (me.inj) return arr;
    const rest = arr.filter(p => p !== me);
    rest.splice(C.starter ? 0 : Math.min(STARTERS[pos] || 1, rest.length), 0, me);
    return rest;
  } catch (e) { return arr; }
};
function x31GameGrade(p, l, won) {
  const pts = { QB: (l.pyds || 0) / 25 + (l.ptd || 0) * 4 - (l.int || 0) * 4 + (l.rush || 0) / 10, RB: (l.rush || 0) / 10 + (l.rutd || 0) * 6 + (l.ryds || 0) / 10, WR: (l.ryds || 0) / 9 + (l.rtd || 0) * 6 + (l.rec || 0),
    TE: (l.ryds || 0) / 8 + (l.rtd || 0) * 6 + (l.rec || 0), OL: 10 - (l.sa || 0) * 4 + (won ? 4 : 0), DL: (l.tkl || 0) * 1.5 + (l.sack || 0) * 5 + (l.qbp || 0) * 1.5, LB: (l.tkl || 0) * 1.3 + (l.sack || 0) * 4 + (l.pd || 0) * 3 + (l.dint || 0) * 6,
    CB: (l.tkl || 0) + (l.pd || 0) * 4 + (l.dint || 0) * 8, S: (l.tkl || 0) + (l.pd || 0) * 4 + (l.dint || 0) * 8, K: (l.fgm || 0) * 4 + (l.xp || 0) - (l.fgx || 0) * 4 + 3, P: (l.pnt || 0) * 1.5 + (l.i20 || 0) * 3 + (won ? 5 : 2) }[p.pos] || 0;
  return pts >= 16 ? 'A' : pts >= 11 ? 'B' : pts >= 6 ? 'C' : pts >= 2 ? 'D' : 'F';
}
function x31ApplyPlan(C, me) {
  const P = C.plan, out = [];
  if (x31PlanCost(P) > x31Energy(C)) { P.rest = 0; while (x31PlanCost(P) > x31Energy(C)) { for (const k of ['brand', 'acad', 'film', 'train']) if (P[k] > 0 && x31PlanCost(P) > x31Energy(C)) P[k]--; } }
  if (P.train) { let sp = 0; for (let i = 0; i < P.train; i++) sp += 1 + (rnd() < 0.4 ? 1 : 0); C.sp += sp; out.push(`+${sp} SP from training`); C.trust = clamp(C.trust + P.train, 0, 100); }
  if (P.film) { const g = P.film * (C.trait === 'film' ? 2 : 1); C.filmF = (C.filmF || 0) + g * 0.5; while (C.filmF >= 1) { C.filmF--; if (me.a.awr < 99) me.a.awr++; } me.ovr = calcOvr(me.pos, me.a); C.trust = clamp(C.trust + P.film, 0, 100); out.push('film: awareness up'); }
  C.gpa = clamp(C.gpa - 0.12 + P.acad * 0.12, 0, 4);
  if (P.brand) { C.fans = Math.round(C.fans * (1 + 0.04 * P.brand) + 60 * P.brand); }
  return out;
}
function x31PlayWeek(mode) {
  const C = X31C, W = C.W, me = x31Me(), t = x31Team(), g = x30UserGame(W);
  if (!g) { x30Advance(W); x31AfterWeek(null); return; }
  const notes = x31ApplyPlan(C, me);
  // midterms: below a 2.0 GPA means a one-game suspension
  if (W.phase === 'regular' && W.week === 7 && C.gpa < 2) { me.inj = { type: 'Academic suspension', wk: 1, x31s: 1 }; notes.push('ACADEMICALLY INELIGIBLE this week'); }
  C.starter = x31Starter(C);
  const opp = W.schools[g.h === W.user ? g.a : g.h], home = g.h === W.user, rival = x30Rival(W, W.user).id === opp.id;
  const finish = (hs, as, line, ot) => {
    const won = (home ? hs > as : as > hs);
    const played = !me.inj || me.inj.x31s ? !me.inj : false;
    const grade = played ? x31GameGrade(me, line, won) : '-';
    const sp = { A: 4, B: 3, C: 2, D: 1, F: 0 }[grade] || 0;
    C.sp += sp; if (played && C.starter) C.trust = clamp(C.trust + { A: 6, B: 4, C: 1, D: -2, F: -5 }[grade] - (line.int || 0) * 2, 0, 100);
    if (!C.starter && played && (grade === 'A' || grade === 'B')) C.trust = clamp(C.trust + 3, 0, 100);
    const S = C.season; if (played) { S.gp++; if (C.starter) S.gs++; x30AddLine(S.line, line); S.pts += { A: 4, B: 3, C: 2, D: 1, F: 0 }[grade] || 0; }
    S.games.push({ wk: W.phase === 'regular' ? W.week : W.phase, opp: opp.abbr, won, sc: `${Math.max(hs, as)}-${Math.min(hs, as)}`, line: played ? x30LineTxt(line) : (me.inj ? me.inj.type.toUpperCase() : 'DNP'), grade });
    const extra = [];
    if (played && grade === 'A' && won && rnd() < 0.55) { C.awards.push(`${W.year} ${X30_CONFS[t.conf]} PLAYER OF THE WEEK`); extra.push('CONFERENCE PLAYER OF THE WEEK!'); C.fans += 400; }
    // NIL deal in the mailbox
    if (C.deal) { const D = X31_DEALS[C.deal.i]; if (played && D[2](line, { home, won, grade, rival })) { C.cash += D[3] * (C.trait === 'home' ? 1.5 : 1); extra.push(`NIL: ${D[0]} paid $${(D[3] * (C.trait === 'home' ? 1.5 : 1)).toLocaleString()}`); C.deal = null; } }
    if (!C.deal && rnd() < 0.35 + C.fans / 20000) C.deal = { i: Math.floor(rnd() * X31_DEALS.length) };
    // injuries
    if (me.inj && !me.inj.x31s) { me.inj.wk--; if (me.inj.wk <= 0) me.inj = null; }
    if (me.inj && me.inj.x31s) me.inj = null;
    if (played && C.starter && rnd() < 0.03 * (1 - (C.plan.rest || 0) * 0.15) * (C.trait === 'farm' ? 0.8 : 1) * (C.nutri ? 0.7 : 1)) { const wk = rint(1, 3); me.inj = { type: pick(['Ankle sprain', 'Hamstring', 'Shoulder']), wk }; extra.push(`INJURED: out ${wk} week${wk > 1 ? 's' : ''}`); }
    if (C.pen && --C.pen.n <= 0) { me.a.awr = Math.min(99, me.a.awr + C.pen.v); me.ovr = calcOvr(me.pos, me.a); C.pen = null; extra.push('You know the new playbook now (+awareness).'); }
    C.lastRecap = { won, sc: `${Math.max(hs, as)}-${Math.min(hs, as)}`, opp: `${opp.city} ${opp.name}`, line: played ? x30LineTxt(line) : 'DID NOT PLAY', grade, sp, notes: notes.concat(extra), ot, starter: C.starter };
  };
  if (mode === 'sim') {
    const share = me.inj ? 0 : C.starter ? 1 : 0.15;
    const ug = g; x30Advance(W);
    const r = ug.r, line = share ? x30SimLine(me, share) : {};
    finish(r.hs, r.as, line, false); x31AfterWeek();
    return;
  }
  x30Kickoff(W, g, mode, (res) => {
    let line = x30AddLine({}, (res.stats && res.stats[me.id]) || {});
    if (res.pre && !res.pre.seeded && !me.inj) x30AddLine(line, x30SimLine(me, C.starter ? 0.72 : 0.1));
    x30Advance(W, { hs: res.hs, as: res.as });
    finish(res.hs, res.as, line, res.ot); x31AfterWeek();
  });
}
function x31AfterWeek() {
  const C = X31C, W = C.W;
  if (W.phase === 'done') x31SeasonEnd(C);
  x31Save(); x31Show();
  if (C.lastRecap) {
    const R = C.lastRecap; C.lastRecap = null;
    modal(`<h2>${R.won ? 'WIN' : 'LOSS'} ${R.sc} vs ${esc(R.opp)}${R.ot ? ' (OT)' : ''}</h2><p><b>${esc(X31C ? (x31Me().fn + ' ' + x31Me().ln) : '')}:</b> ${esc(R.line)}</p>
      <p>GAME GRADE <b class="y">${R.grade}</b> · +${R.sp} SKILL POINTS · ${R.starter ? 'STARTER' : 'BACKUP'}</p>${R.notes.map(n => `<p class="small">▶ ${esc(n)}</p>`).join('')}
      <div class="center"><button class="btn" data-act="closeModal">CONTINUE</button></div>`);
  }
}
// ---------------------------------------------------------------------
// season end: awards, growth, NIL, then declare / return / transfer
// ---------------------------------------------------------------------
function x31SeasonEnd(C) {
  if (C.endDone === C.W.year) return; C.endDone = C.W.year;
  const S = C.season, me = x31Me(), t = x31Team(), W = C.W;
  const avg = S.gp ? S.pts / S.gp : 0, aw = [];
  if (S.gs >= 8 && avg >= 3.2 && t.w >= 9) aw.push('THE GOLDEN HELMET');
  if (S.gs >= 8 && avg >= 3.0) aw.push(X31_AWARDS[me.pos]);
  if (S.gs >= 8 && avg >= 2.8) aw.push('ALL-AMERICAN');
  else if (S.gs >= 6 && avg >= 2.3) aw.push('ALL-CONFERENCE');
  if (W.natChamp === t.id) aw.push('NATIONAL CHAMPION');
  else if (W.champs[t.conf] === t.id) aw.push(`${X30_CONFS[t.conf]} CHAMPION`);
  S.aw = aw; for (const a of aw) C.awards.push(`${W.year} ${a}`);
  const nil = C.walk && S.gs < 4 ? 0 : Math.round(((C.stars || 2) * 2000 + C.fans * 1.5 + aw.length * 4000 + S.gs * 300) * (0.6 + t.prest * 0.2) / 100) * 100;
  S.nil = nil; C.cash += nil;
  x30Grow(me, rint(1, 3));
  S.cls = me.cls; S.ovr = me.ovr; S.rec = `${t.w}-${t.l}`; S.schoolName = t.city;
  C.seasons.push(S);
  C.coachUsed = false;
  C.review = true;
}
function x31SeasonEndHtml(C) {
  const S = C.seasons[C.seasons.length - 1], me = x31Me(), t = x31Team();
  const done = me.cls >= 3, canDeclare = me.cls >= 2, canTransfer = S.gs < 6 && C.transfers < 1 && !done;
  if (S.aw && S.aw.includes('THE GOLDEN HELMET') && !C.ghStory) { C.ghStory = 1; setTimeout(() => x31Story([{ who: 'THE GOLDEN HELMET', art: x31Art('stage', C), txt: `Three finalists in suits on a stage under the lights. "And the Golden Helmet goes to... ${me.fn} ${me.ln}, ${t.city}!"` }], () => { }), 50); }
  return `<div class="panel x30next"><h3>${S.year} SEASON REVIEW · ${X30_CLS[me.cls] || 'SR'} YEAR AT ${esc(t.city.toUpperCase())}</h3>
    <p>${esc(t.city)} went ${S.rec}. You played ${S.gp} games (${S.gs} starts): ${esc(x30LineTxt(S.line))}</p>
    ${S.aw.length ? `<p class="y">AWARDS: ${S.aw.map(esc).join(' · ')}</p>` : '<p class="muted">No awards this year.</p>'}
    <p>NIL earnings: <b>$${S.nil.toLocaleString()}</b> · OVR now <b>${me.ovr}</b></p>
    <div class="center">
      ${done ? '<button class="btn big" data-act="x31Declare">ENTER THE PRO DRAFT ▶</button>' : `${canDeclare ? '<button class="btn big" data-act="x31Declare">DECLARE FOR THE DRAFT</button>' : ''}<button class="btn ${canDeclare ? '' : 'big'}" data-act="x31Return">${canDeclare ? 'RETURN FOR SENIOR YEAR' : 'ON TO NEXT SEASON ▶'}</button>${canTransfer ? '<button class="btn" data-act="x31Portal">ENTER THE TRANSFER PORTAL</button>' : ''}`}</div>
    ${canTransfer ? '<p class="small muted">Not enough playing time? The portal lets you move to a school where you would start. You can transfer once.</p>' : ''}</div>`;
}
function x31NextSeason() {
  const C = X31C, W = C.W, me = x31Me();
  const keep = x31Team();
  x30AutoOff(W, true);
  me.cls++; me.age++; me.exp = me.cls;
  C.review = false; C.season = x31NewSeasonLog(C); C.gpa = Math.max(C.gpa, 2.4);
  x31Save(); x31Show();
}
function x31PortalModal() {
  const C = X31C, me = x31Me();
  const opts = C.W.schools.filter(t => t.id !== C.school).map(t => ({ t, r: x31DepthRank(t, me) })).filter(o => o.r <= STARTERS[me.pos]).sort((a, b) => b.t.prest - a.t.prest).slice(0, 5);
  modal(`<h2>TRANSFER PORTAL</h2><p class="small">Schools where you would start. Transferring resets the coach's trust and you'll need 4 games to learn the playbook (−3 awareness until then).</p>
    <table class="tbl rows">${opts.map(o => `<tr><td>${teamChip(o.t)} ${esc(o.t.city)} ${esc(o.t.name)}</td><td>${x30Stars(o.t.prest)}</td><td>DEPTH #${o.r}</td><td><button class="btn xs" data-act="x31Transfer" data-id="${o.t.id}">TRANSFER</button></td></tr>`).join('') || '<tr><td>Nobody is interested right now.</td></tr>'}</table>
    <div class="center"><button class="btn" data-act="closeModal">STAY</button></div>`);
}
function x31Transfer(id) {
  const C = X31C, me = x31Me(), from = x31Team(), to = C.W.schools[id];
  from.roster = from.roster.filter(p => p !== me); to.roster.push(me);
  C.school = id; C.W.user = id; C.transfers++; C.trust = 45; C.pen = { n: 4, v: 3 }; me.a.awr = Math.max(20, me.a.awr - 3); me.ovr = calcOvr(me.pos, me.a);
  C.W.news.unshift(`${me.pos} ${me.fn} ${me.ln} transfers from ${from.city} to ${to.city}.`);
  closeModal(); x31NextSeason(); toast(`Welcome to ${to.city}.`);
}

// ---------------------------------------------------------------------
// the PRO DRAFT, in your franchise league
// ---------------------------------------------------------------------
function x31Meter(label, done) {
  modal(`<h2>THE COMBINE · ${esc(label)}</h2><p class="small">Press STOP when the marker is in the green.</p><div class="x31meter"><i id="x31mk"></i><b></b></div>
    <div class="center"><button class="btn big" data-act="x31Stop">STOP!</button></div>`);
  let x = 0, v = 1.6, on = true;
  const step = () => { if (!on) return; x += v; if (x >= 100 || x <= 0) v = -v; const el = $('#x31mk'); if (!el) { on = false; return; } el.style.left = x + '%'; requestAnimationFrame(step); };
  requestAnimationFrame(step);
  window._x31Stop = () => { on = false; const sc = clamp(1 - Math.abs(x - 50) / 50, 0, 1); closeModal(); done(sc); };
}
function x31Declare() {
  const C = X31C, me = x31Me();
  C.stage = 'draft'; C.combine = {};
  x31Save();
  x31Meter('40-YARD DASH', (a) => {
    C.combine.forty = round2(clamp(4.25 + (99 - me.a.spd) * 0.018 - a * 0.08 + 0.04, 4.22, 5.4));
    x31Meter('VERTICAL JUMP', (b) => {
      C.combine.vert = Math.round(26 + (me.a.agi - 40) * 0.2 + b * 6);
      C.combine.bonus = Math.round((a + b) * 2);
      x31Save(); x31Show();
      toast(`40: ${C.combine.forty}s · Vertical: ${C.combine.vert}"`);
    });
  });
}
function x31DraftHtml(C) {
  const me = x31Me();
  if (C.pro && C.stage === 'pro') return x31ProHtml(C);
  const aw = C.awards.filter(a => /GOLDEN HELMET|ALL-AMERICAN|THE /.test(a)).length;
  const m = C.link ? slotsMeta()[C.link] : null;
  return `<div class="panel x30next"><h3>DRAFT DAY</h3><p>${esc(me.fn)} ${esc(me.ln)} · ${me.pos} · OVR ${me.ov || me.ovr} · ${C.awards.length} awards</p>
    <p>COMBINE: 40-yard dash <b>${C.combine.forty || '-'}s</b> · vertical <b>${C.combine.vert || '-'}"</b></p>
    <p>PRO LEAGUE: <b>${C.link && m ? `FRANCHISE SLOT ${C.link} (${esc(m.city || '')} ${esc(m.name || '')}, ${m.season})` : 'A FRESH 32-TEAM LEAGUE'}</b></p>
    <p class="small muted">The draft order comes from that league's standings. Teams that need a ${me.pos} like you more.${aw ? ' Your awards raise your stock.' : ''}</p>
    ${C.link && !m ? '<p class="neg">That franchise save is gone. You will be drafted into a fresh league.</p>' : ''}
    <div class="center"><button class="btn big" data-act="x31DraftGo">GO TO THE DRAFT ▶</button></div></div>`;
}
async function x31RunDraft() {
  const C = X31C, me = x31Me();
  let L = null, slot = C.link;
  if (slot) L = await parseSave(LS.get(slotKey(slot))).catch(() => null);
  const oldPid = _pid;
  if (!L) {
    slot = 0;
    L = newLeague(0, Object.keys(OFF_PLAYBOOKS)[0], Object.keys(DEF_PLAYBOOKS)[0]);
    L._pid = _pid; window.LEAGUE = null;
    L.settings = { diff: C.diff || 0, qlen: 180 };
  }
  _pid = Math.max(oldPid, _pid);
  let pid = L._pid || 100000;
  const t = x31Team(), pro = x30ToProspect(me, pid++, t.city);
  L._pid = pid;
  // four years of college used up most of his upside: the pros grade what he is now
  pro.pot = clamp(Math.min(pro.pot, pro.ovr + rint(3, 9)), pro.ovr, 99);
  const aw = C.awards.join(' ');
  let dv = draftValue(pro) + (/GOLDEN HELMET/.test(aw) ? 6 : 0) + (/ALL-AMERICAN/.test(aw) ? 3 : 0) + (C.combine.bonus || 0);
  const cls = (L.draftClass || []).slice().sort((a, b) => draftValue(b) - draftValue(a));
  let pickNo = cls.filter(q => draftValue(q) > dv).length + 1 + rint(-2, 3);
  // teams that need his position reach for him
  const order = L.teams.slice().sort((a, b) => (a.w - a.l) - (b.w - b.l) || teamRatings(a).ovr - teamRatings(b).ovr);
  pickNo = clamp(pickNo, 1, 260);
  let team, rd, pk;
  if (pickNo <= 224) {
    rd = Math.ceil(pickNo / 32); const inRd = (pickNo - 1) % 32;
    // look ahead a few picks for a team thin at his position
    let best = inRd;
    for (let k = Math.max(0, inRd - 3); k <= inRd; k++) { const tm = order[k]; if (depth(tm, me.pos).length < (ROSTER_MIN[me.pos] || 2) + 1 || (depth(tm, me.pos)[0] || { ovr: 0 }).ovr < me.ovr) { best = k; break; } }
    team = order[best]; pk = (rd - 1) * 32 + best + 1;
  } else { team = pick(L.teams); rd = 0; pk = 0; }
  const prev = cls.slice(Math.max(0, pk - 6), pk - 1).map((q, i) => ({ q, t: order[(pk - 6 + i + 64) % 32] }));
  // sign him: rookie deal, on the roster, in the league for real
  delete pro.sc; pro.rookie = true; pro.x31career = { name: `${me.fn} ${me.ln}`, college: t.city, awards: C.awards.length };
  pro.draft = pk ? { season: L.season, pick: pk, round: rd } : null;
  pro.contract = makeContract(pk ? rookieSalary(pk) : MIN_SALARY, pk ? 4 : 2, pk && pk <= 32 ? 1 : 0.2);
  if (team.roster.length >= ROSTER_MAX) {
    const cut = team.roster.filter(q => q.pos === pro.pos).sort((a, b) => a.ovr - b.ovr)[0] || team.roster.slice().sort((a, b) => a.ovr - b.ovr)[0];
    team.roster = team.roster.filter(q => q !== cut); cut.contract = null; (L.fa || (L.fa = [])).push(cut);
  }
  team.roster.push(pro);
  L.news = L.news || []; L.news.unshift(`${pk ? `DRAFT: with pick ${pk}, the ${team.city} ${team.name} select` : `${team.city} ${team.name} sign undrafted`} ${pro.pos} ${pro.fn} ${pro.ln} out of ${t.city}.`);
  C.pro = { pid: pro.id, season: L.season, team: team.id, abbr: team.abbr, city: team.city, name: team.name, c1: team.c1, c2: team.c2, pick: pk, round: rd, slot: 0, linked: !!slot };
  C.pendingL = L; C.pendingSlot = slot;
  // the draft-day show
  const T = { c1: team.c1, c2: team.c2, abbr: team.abbr };
  modal(`<div class="x31story"><div class="x31scene">${x31Art('stage', C)}</div>
    <h2>${pk ? `ROUND ${rd} · PICK ${pk}` : 'UNDRAFTED'}</h2>
    ${prev.length ? `<table class="tbl">${prev.map(o => `<tr><td>${teamChip(o.t)}</td><td>${esc(o.q.fn)} ${esc(o.q.ln)}</td><td>${o.q.pos}</td><td class="small">${esc((o.q.sc || {}).college || '')}</td></tr>`).join('')}</table>` : ''}
    <div class="x31box"><b class="c">THE COMMISSIONER</b><div>${pk ? `"With the ${pk}${['th', 'st', 'nd', 'rd'][(pk % 100 > 10 && pk % 100 < 14) ? 0 : Math.min(pk % 10, 4) % 4] || 'th'} pick in the draft, the ${esc(team.city)} ${esc(team.name)} select... ${esc(me.fn)} ${esc(me.ln)}, ${me.pos}, ${esc(t.city)}!"` : `The phone rings after the draft. The ${esc(team.city)} ${esc(team.name)} want you in camp.`}</div></div>
    <div class="center">${teamChip(team, true)}</div>
    ${slot ? `<label class="x30chk"><input type="checkbox" id="x31take"> Also make the ${esc(team.name)} my team in franchise slot ${slot} (my GM job moves there)</label>` : ''}
    <div class="center"><button class="btn big" data-act="x31SignPro">SIGN AND GO PRO ▶</button></div></div>`, true);
  x31Save();
}
async function x31SignPro() {
  const C = X31C, L = C.pendingL; if (!L) return;
  let slot = C.pendingSlot;
  if (slot && $('#x31take') && $('#x31take').checked) L.user = C.pro.team;
  if (!slot) { L.user = C.pro.team; slot = firstFreeSlot(); if (!slot) { closeModal(); return x31PickSlot(); } }
  L.slot = slot; L._pid = Math.max(L._pid || 0, ...[].concat(...L.teams.map(t => t.roster)).map(p => p.id || 0)) + 1;
  await importSave(JSON.stringify(L), slot);
  C.pro.slot = slot; C.pendingL = null; C.stage = 'pro';
  x31Save(); closeModal(); x31Show();
}
function x31PickSlot() {
  const m = slotsMeta();
  modal(`<h2>WHERE SHOULD YOUR PRO CAREER BE SAVED?</h2><p>Every franchise slot is in use. Pick one to replace with the league that drafted you.</p>
    <div class="center">${slotNums().map(n => `<button class="btn danger" data-act="x31Slot" data-n="${n}">REPLACE SLOT ${n}: ${esc((m[n] || {}).abbr || '?')}</button>`).join('')}</div>`);
}
function x31ProHtml(C) {
  const P = C.pro, me = x31Me();
  return `<div class="panel x30next"><h3>${P.pick ? `ROUND ${P.round}, PICK ${P.pick}` : 'UNDRAFTED FREE AGENT'}: ${esc(P.city)} ${esc(P.name)}</h3>
    <p>${esc(me.fn)} ${esc(me.ln)} is on the ${esc(P.city)} ${esc(P.name)} roster in <b>franchise slot ${P.slot}</b>, with a rookie contract. Every player card in that league shows his CAREER MODE badge.</p>
    <p>Open that save to keep his career going in the pros: he plays, grows, gets paid and chases rings in the same league you know.</p>
    <div class="center"><button class="btn big" data-act="x31GoPro">PLAY IN FRANCHISE MODE ▶</button><button class="btn" data-act="x31Coach">RETIRE AND COACH IN COLLEGE MODE</button><button class="btn" data-act="x30Quit">TITLE SCREEN</button></div>
    <h3>CAREER</h3>${x31CareerHtml(C)}</div>`;
}

// ---------------------------------------------------------------------
// rendering
// ---------------------------------------------------------------------
function x31CardHtml(C, p) {
  const w = OVR_W[p.pos], keys = ['spd', 'str', 'agi', 'awr'].concat(ATTRS.filter(k => w[k] && !['spd', 'str', 'agi', 'awr'].includes(k)));
  const bar = (k) => `<div class="x31rate"><span>${esc(ATTR_NAMES[k] || k).toUpperCase()}${w[k] ? ' ★' : ''}</span><div class="x30bar" style="width:100px"><i style="width:${p.a[k]}%"></i></div><b>${p.a[k]}</b>${C.stage === 'college' ? `<button class="btn xs" data-act="x31Up" data-k="${k}">+ (${x31Cost(p.a[k])})</button>` : ''}</div>`;
  return `<div class="panel"><h3>#${p.num} ${esc(p.fn)} ${esc(p.ln)} · ${p.pos} · ${esc(C.arch)}</h3><p>OVR <b class="${ovrCls(p.ovr)}">${p.ovr}</b>${C.stage === 'college' ? ` · <b class="y">${C.sp}</b> SKILL POINTS` : ''} · ${X31_TRAIT[C.trait][0]}</p>${keys.map(bar).join('')}</div>`;
}
function x31Cost(v) { return v < 80 ? 1 : v < 90 ? 2 : 3; }
function x31AbilHtml(C, p) {
  const A = X31_ABIL[p.pos];
  return `<div class="panel"><h3>ABILITIES</h3>${A.map(([n, mod], i) => { const [tier, cost, req] = X31_TIER[i]; const has = C.abil > i, next = C.abil === i;
    return `<div class="goal"><span><b class="${has ? 'y' : ''}">${tier}: ${n}</b><br><small class="muted">${Object.entries(mod).map(([k, v]) => `+${v} ${ATTR_NAMES[k] || k}`).join(', ')}${req ? ` · needs OVR ${req}` : ''}</small></span>${has ? '<b class="pos">✔</b>' : next ? `<button class="btn xs" data-act="x31Abil" ${C.sp < cost || p.ovr < req ? 'disabled' : ''}>UNLOCK ${cost} SP</button>` : `<small class="muted">${cost} SP</small>`}</div>`; }).join('')}</div>`;
}
function x31CareerHtml(C) {
  const rows = C.seasons.map(S => `<tr><td>${S.year}</td><td>${esc(S.schoolName || '')}</td><td>${X30_CLS[S.cls] || ''}</td><td>${S.rec}</td><td>${S.gp}/${S.gs}</td><td class="small">${esc(x30LineTxt(S.line))}</td><td class="small">${(S.aw || []).map(esc).join(', ')}</td></tr>`).join('');
  return `<table class="tbl"><tr><th>YEAR</th><th>SCHOOL</th><th>CLASS</th><th>TEAM</th><th>GP/GS</th><th>STATS</th><th>AWARDS</th></tr>${rows || '<tr><td colspan="7" class="muted">Your first season is under way.</td></tr>'}</table>
    ${C.awards.length ? `<p class="y small">${C.awards.map(esc).join(' · ')}</p>` : ''}`;
}
function x31WeekHtml(C) {
  const W = C.W, me = x31Me(), t = x31Team();
  if (C.review) return x31SeasonEndHtml(C);
  const g = x30UserGame(W), P = C.plan, E = x31Energy(C), used = x31PlanCost(P);
  const starter = x31Starter(C), rank = t.roster.filter(q => q.pos === me.pos && q !== me && !q.inj && q.ovr > me.ovr + (C.trust - 50) / 8).length + 1;
  const act = (k, n, cost, d) => `<div class="goal"><span><b>${n}</b> <small class="muted">(${cost} energy each)</small><br><small class="muted">${d}</small></span><span><button class="btn xs" data-act="x31Plan" data-k="${k}" data-v="-1">−</button> <b>${P[k]}</b> <button class="btn xs" data-act="x31Plan" data-k="${k}" data-v="1">+</button></span></div>`;
  const D = C.deal ? X31_DEALS[C.deal.i] : null;
  const attrs = ATTRS.filter(k => OVR_W[me.pos][k]);
  let card;
  if (g) card = x30GameCard(W, g).replace(/data-act="x30Play"/g, 'data-act="x31Play"');
  else card = `<div class="panel"><h3>${x30PhaseTxt(W)}</h3><p>Your team's season is over. Watch the rest of the postseason.</p><div class="center"><button class="btn big" data-act="x31Play" data-m="sim">SIM ▶</button></div></div>`;
  return `<div class="homegrid"><div>${card}
    <div class="panel"><h3>THIS WEEK · ENERGY ${used}/${E}</h3>
    ${act('train', 'TRAINING', 2, 'Practice drills: 1-2 skill points each')}
    ${act('film', 'FILM STUDY', 2, `Raises awareness${C.trait === 'film' ? ' (double for a Film Rat)' : ''} and coach trust`)}
    ${act('acad', 'ACADEMICS', 1, `GPA ${C.gpa.toFixed(2)}. Below 2.0 at midterms (week 7) means a suspension`)}
    ${act('brand', 'SOCIAL & BRAND', 1, `${C.fans.toLocaleString()} fans. Bigger brand, bigger NIL`)}
    ${act('rest', 'REST', 1, 'Lowers your injury risk this week')}
    ${used > E ? '<p class="neg">Too much planned: trim it to your energy.</p>' : ''}
    <p class="small muted">Your plan happens when you play or sim this week's game.</p></div></div>
    <div><div class="panel"><h3>DEPTH CHART</h3><p>${me.inj ? `<b class="neg">${esc(me.inj.type.toUpperCase())}</b>` : starter ? '<b class="pos">STARTER</b>' : `<b class="y">BACKUP</b> · #${rank} at ${me.pos}`}</p>
      <p>COACH TRUST</p><div class="x30bar" style="width:100%"><i style="width:${C.trust}%"></i></div><p class="small muted">Good practice and good games raise it. Turnovers and bad grades drop it. Trust plus OVR wins the job.</p></div>
    <div class="panel"><h3>MAILBOX</h3>${D ? `<p><b>${esc(D[0])}</b> NIL offer: ${esc(D[1])} → <b class="y">$${D[3].toLocaleString()}</b></p>` : '<p class="muted">No deals right now.</p>'}<p>CASH <b>$${Math.round(C.cash).toLocaleString()}</b></p>
      <div class="x30tools"><button class="btn xs" data-act="x31Buy" data-k="gym" ${C.gym ? 'disabled' : ''}>HOME GYM $8,000 (+2 ENERGY)</button>
      <button class="btn xs" data-act="x31Buy" data-k="nutri" ${C.nutri ? 'disabled' : ''}>NUTRITION PLAN $5,000 (FEWER INJURIES)</button>
      <select id="x31coachK">${attrs.map(k => `<option value="${k}">${ATTR_NAMES[k] || k}</option>`).join('')}</select><button class="btn xs" data-act="x31Buy" data-k="coach" ${C.coachUsed ? 'disabled' : ''}>PRIVATE COACH $6,000 (+2, ONCE A SEASON)</button></div></div></div></div>`;
}
function x31Render() {
  const C = X31C; if (!C) return showTitle();
  const me = x31Me(), t = x31Team(), W = C.W;
  $('#x30Top').innerHTML = `<div class="x30team">${t ? teamChip(t, true) : `<span class="chip big" style="background:${C.hs.c1};border-color:${C.hs.c2}">${esc(C.hs.abbr)}</span>`}<div><div class="x30tn">#${me.num} ${esc(me.fn)} ${esc(me.ln)}</div>
    <div class="x30sub"><span class="x30badge">CAREER MODE</span> ${me.pos} · OVR ${me.ovr} · ${t ? `${esc(t.city)} ${t.w}-${t.l} · ${X30_CLS[me.cls] || 'SR'} · ${W.year} · ${x30PhaseTxt(W)}` : C.stage === 'sn' ? 'SENIOR NIGHT' : 'RECRUITING'}</div></div></div>
    <div class="x30btns"><button class="btn sm" data-act="help">?</button><button class="btn sm" data-act="x30Quit">SAVE & EXIT</button></div>`;
  const tabs = C.stage === 'college' ? [['home', 'THIS WEEK'], ['player', 'MY PLAYER'], ['roster', 'TEAM'], ['sched', 'SCHEDULE'], ['stand', 'STANDINGS'], ['career', 'CAREER']] : [['home', C.stage === 'sn' ? 'SENIOR NIGHT' : C.stage === 'recruit' ? 'RECRUITING' : 'DRAFT'], ['player', 'MY PLAYER']].concat(C.stage === 'pro' || C.stage === 'draft' ? [['career', 'CAREER']] : []);
  if (!tabs.some(x => x[0] === X30UI.tab)) X30UI.tab = 'home';
  $('#x30Nav').innerHTML = tabs.map(([k, n]) => `<button class="tab ${X30UI.tab === k ? 'on' : ''}" data-act="x30Tab" data-t="${k}">${n}</button>`).join('');
  let h = '';
  if (X30UI.tab === 'player') h = `<div class="homegrid"><div>${x31CardHtml(C, me)}</div><div>${C.stage === 'college' ? x31AbilHtml(C, me) : ''}</div></div>`;
  else if (X30UI.tab === 'roster') h = x30RosterHtml(W);
  else if (X30UI.tab === 'sched') h = x30SchedHtml(W) + `<div class="panel"><h3>YOUR GAMES</h3><table class="tbl">${(C.season ? C.season.games : []).map(g => `<tr><td>${g.wk}</td><td>${g.won ? 'W' : 'L'} ${g.sc} vs ${esc(g.opp)}</td><td class="small">${esc(g.line)}</td><td><b>${g.grade}</b></td></tr>`).join('')}</table></div>`;
  else if (X30UI.tab === 'stand') h = x30StandHtml(W);
  else if (X30UI.tab === 'career') h = `<div class="panel"><h3>CAREER</h3>${x31CareerHtml(C)}</div>`;
  else h = C.stage === 'sn' ? x31SNHtml(C) : C.stage === 'recruit' ? x31RecruitHtml(C) : C.stage === 'college' ? x31WeekHtml(C) : x31DraftHtml(C);
  $('#x30Body').innerHTML = h;
}

// ---------------------------------------------------------------------
// entering from the title screen, and moving on to College Mode
// ---------------------------------------------------------------------
async function x31Enter() {
  window.LEAGUE = null; SFX.init();
  const o = await x30Load('career');
  if (o && o.W) {
    const me = (() => { if (o.school != null) { const p = o.W.schools[o.school].roster.find(x => x.x31me); if (p) return p; } return o.p; })();
    modal(`<h2>CAREER MODE</h2><p>#${me.num} ${esc(me.fn)} ${esc(me.ln)} · ${me.pos} · OVR ${me.ovr} · ${o.stage === 'college' ? esc(o.W.schools[o.school].city) + ' ' + o.W.year : o.stage.toUpperCase()}</p>
      <div class="center"><button class="btn big" data-act="x31Cont">CONTINUE ▶</button><button class="btn danger" data-act="x31NewAsk">NEW ATHLETE</button><button class="btn" data-act="closeModal">BACK</button></div>`);
    window._x31Saved = o;
  } else x31CreateModal();
}
function x31ToCoach() {
  const C = X31C, me = x31Me(), legacy = C.awards.length;
  const almaName = C.seasons.length ? C.W.schools[C.seasons[C.seasons.length - 1].school].abbr : null;
  closeModal();
  x30NewCoachModal({ fn: me.fn, ln: me.ln, bonus: legacy >= 4 ? 2 : 1, almaName, legend: `${legacy >= 4 ? 'FAMOUS NAME' : 'HOMETOWN LEGEND'}: your playing career (${legacy} awards) opens doors. Your alma mater wants you, and recruits already know your name.` });
}
// franchise player cards: a badge for players who came from Career Mode or College Mode
const _x31PM = playerModal;
playerModal = function (id) {
  _x31PM.apply(this, arguments);
  try {
    const f = findPlayer(isNaN(+id) ? id : +id); const p = f && f.p; if (!p) return;
    const h = $('#modal h2'); if (!h) return;
    if (p.x31career && !h.querySelector('.x31pb')) h.insertAdjacentHTML('beforeend', ` <span class="x30badge x31pb">CAREER MODE · ${esc(p.x31career.college)}</span>`);
    else if (p.x30from && !h.querySelector('.x31pb')) h.insertAdjacentHTML('beforeend', ` <span class="x30badge x31pb">COLLEGE: ${esc(p.x30from)}</span>`);
  } catch (e) { }
};

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset, C = X31C;
  const acts = {
    x31Enter: () => x31Enter(),
    x31Cont: () => { window.X31C = window._x31Saved; X30UI.mode = 'career'; X30UI.W = X31C.W; X30UI.tab = 'home'; closeModal(); x31Show(); },
    x31NewAsk: () => askYes('Start a new athlete? Your current Career Mode save is replaced.', () => { closeModal(); x31CreateModal(); }),
    x31Create: () => x31Create(),
    x31StoryNext: () => window._x31StoryNext && window._x31StoryNext(),
    x31StorySkip: () => window._x31StorySkip && window._x31StorySkip(),
    x31SN: () => x31SNPlay(d.m),
    x31Stage: () => { C.stage = d.s; x31Save(); x31Show(); },
    x31Sel: () => { C.sel = +d.i; x31Render(); },
    x31Visit: () => { const o = C.offers[C.sel || 0]; if (C.visits >= 3 || o.seen) return; o.seen = true; C.visits++; x31Save(); x31Render(); toast(`Visit to ${C.W.schools[o.id].city}: the coach makes his pitch.`); },
    x31Commit: () => x31Commit(),
    x31Play: () => x31PlayWeek(d.m),
    x31Plan: () => { const P = C.plan, v = +d.v; P[d.k] = clamp(P[d.k] + v, 0, 6); if (v > 0 && x31PlanCost(P) > x31Energy(C)) { P[d.k] -= v; return toast('Not enough energy.', true); } x31Save(); x31Render(); },
    x31Up: () => { const me = x31Me(), c = x31Cost(me.a[d.k]); if (me.a[d.k] >= 99) return; if (C.sp < c) return toast('Not enough skill points.', true); C.sp -= c; me.a[d.k]++; me.ovr = calcOvr(me.pos, me.a); if (me.ovr > me.pot) me.pot = me.ovr; x31Save(); x31Render(); },
    x31Abil: () => { const me = x31Me(), [, cost, req] = X31_TIER[C.abil], A = X31_ABIL[me.pos][C.abil]; if (!A || C.sp < cost || me.ovr < req) return; C.sp -= cost; for (const [k, v] of Object.entries(A[1])) me.a[k] = Math.min(99, me.a[k] + v); me.ovr = calcOvr(me.pos, me.a); C.abil++; x31Save(); x31Render(); toast(`Unlocked ${A[0]}!`); },
    x31Buy: () => {
      const price = { gym: 8000, nutri: 5000, coach: 6000 }[d.k]; if (C.cash < price) return toast('Not enough cash. Win NIL deals and grow your brand.', true);
      if (d.k === 'coach') { if (C.coachUsed) return; const me = x31Me(), k = $('#x31coachK').value; me.a[k] = Math.min(99, me.a[k] + 2); me.ovr = calcOvr(me.pos, me.a); C.coachUsed = true; }
      else C[d.k] = true;
      C.cash -= price; x31Save(); x31Render(); toast('Done!');
    },
    x31Declare: () => x31Declare(),
    x31Return: () => x31NextSeason(),
    x31Portal: () => x31PortalModal(),
    x31Transfer: () => x31Transfer(+d.id),
    x31Stop: () => window._x31Stop && window._x31Stop(),
    x31DraftGo: () => x31RunDraft(),
    x31SignPro: () => x31SignPro(),
    x31Slot: () => { C.pendingSlot = +d.n; const L = C.pendingL; L.user = C.pro.team; L.slot = +d.n; importSave(JSON.stringify(L), +d.n).then(() => { C.pro.slot = +d.n; C.pendingL = null; C.stage = 'pro'; x31Save(); closeModal(); x31Show(); }); },
    x31GoPro: () => { const n = C.pro.slot; x31Save(); playSlot(n); },
    x31Coach: () => x31ToCoach(),
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { SFX.init(); SFX.click(); } catch (e) { } try { acts[d.act](); } catch (e) { console.warn(e); toast('Something went wrong.', true); } }
}, true);
// College Mode's PLAY buttons run the career week when you're a player
const _x31PlayUser = x30PlayUser;
x30PlayUser = function (mode) { if (X30UI.mode === 'career') return x31PlayWeek(mode); return _x31PlayUser.apply(this, arguments); };

(function () {
  const st = document.createElement('style');
  st.textContent = `.x31story{max-width:640px;margin:0 auto}.x31scene{height:170px;position:relative;border:3px solid #fff;margin-bottom:8px;overflow:hidden;image-rendering:pixelated}
  .x31art{position:absolute;inset:0}.x31art i{position:absolute;width:5%;border-top:6px solid #fcfcfc}.x31art s{position:absolute;top:12%;width:8%;height:46%;background:#6a5a3a;border:2px solid #2a1f14}
  .x31art em{position:absolute;top:8%;color:#ffd000;font-style:normal;font-size:10px}.x31art b{position:absolute;background:#5c3c18}.x31art u{position:absolute;bottom:32%;width:12%;height:16%;border-radius:40% 40% 0 0;text-decoration:none}
  .x31paper{position:absolute;inset:8% 20%;background:#f4f0e6;color:#111;font-size:16px;text-align:center;padding-top:20px;letter-spacing:2px}
  .x31box{border:3px solid #fff;background:#000;padding:10px;min-height:70px;font-size:10px;line-height:1.7;position:relative;margin-bottom:8px}.x31box .c{color:#3cbcfc}
  .x31more{position:absolute;right:8px;bottom:4px;animation:x31b .5s steps(1) infinite}@keyframes x31b{50%{opacity:0}}
  .x31pins{display:flex;gap:16px;flex-wrap:wrap;padding:8px 0}
  .x31pen{background:none;border:0;cursor:pointer;width:72px;height:48px;position:relative;font-family:inherit}
  .x31pen:before{content:'';position:absolute;left:0;top:0;border-left:60px solid var(--c1);border-top:24px solid transparent;border-bottom:24px solid transparent}
  .x31pen span{position:relative;color:var(--c2);font-size:9px;left:-10px}.x31pen.on{outline:3px dashed #ffd000;outline-offset:3px}
  .x31cork{background:radial-gradient(#a86c28 1px,transparent 1px) 0 0/8px 8px,#8c5418;padding:10px;border:3px solid #000}
  .x31rate{display:grid;grid-template-columns:130px 110px 30px auto;align-items:center;gap:6px;font-size:8px;margin:3px 0}
  .x31meter{position:relative;height:24px;border:3px solid #fff;background:linear-gradient(90deg,#8a1f2a 0 38%,#58d854 38% 62%,#8a1f2a 62%);margin:14px 0}
  .x31meter i{position:absolute;top:-6px;width:4px;height:30px;background:#fff}
  .x30tools{display:flex;flex-direction:column;gap:6px;align-items:flex-start}`;
  document.head.appendChild(st);
})();
