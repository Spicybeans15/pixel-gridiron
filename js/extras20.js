// =====================================================================
// extras20: COMMISSIONER MODE (v65)
// A franchise where you run the whole league: edit any player's ratings,
// contract, age, position or team; create players; edit teams and records;
// change the cap; switch teams; force trades and signings; turn injuries off.
// =====================================================================
function x20L() { return window.LEAGUE || null; }
function x20On() { const L = x20L(); return !!(L && L.commish); }
function x20C() { const L = x20L(); return L.commish || (L.commish = {}); }
function x20Id(v) { return isNaN(+v) ? v : +v; }
const X20_ATTR = { spd: 'SPEED', str: 'STRENGTH', agi: 'AGILITY', awr: 'AWARENESS', cth: 'CATCHING', thp: 'THROW POWER', tha: 'THROW ACCURACY', blk: 'BLOCKING', tck: 'TACKLING', cov: 'COVERAGE', prs: 'PASS RUSH', kpw: 'KICK POWER', kac: 'KICK ACCURACY' };

// ---------------------------------------------------------------------
// finding and moving players (rosters, practice squads, IR, free agents, draft class)
// ---------------------------------------------------------------------
function x20Where(p) {
  const L = x20L();
  for (const t of L.teams) {
    if (t.roster.includes(p)) return { t, k: 'roster' };
    if (psOf(t).includes(p)) return { t, k: 'ps' };
    if ((t.ir || []).includes(p)) return { t, k: 'ir' };
  }
  if (L.fa.includes(p)) return { t: null, k: 'fa' };
  if ((L.draftClass || []).includes(p)) return { t: null, k: 'draft' };
  return null;
}
function x20All() {
  const L = x20L(), out = [];
  for (const t of L.teams) for (const p of t.roster.concat(psOf(t), t.ir || [])) out.push({ p, t });
  for (const p of L.fa) out.push({ p, t: null, fa: true });
  for (const p of L.draftClass || []) out.push({ p, t: null, draft: true });
  return out;
}
function x20Find(id) { return x20All().find(x => x.p.id === id) || null; }
function x20Detach(p) {
  const L = x20L();
  for (const t of L.teams) { t.roster = t.roster.filter(x => x !== p); t.ps = psOf(t).filter(x => x !== p); t.ir = (t.ir || []).filter(x => x !== p); }
  L.fa = L.fa.filter(x => x !== p);
  if (L.draftClass) L.draftClass = L.draftClass.filter(x => x !== p);
  p.onPS = false; p.onIR = false; p.userBid = null; p.bids = []; delete p.x18w; delete p.x18claim;
  try { const S = x18S(); S.ment = (S.ment || []).filter(m => m.v !== p.id && m.y !== p.id); } catch (e) { }
}
function x20MoveTo(p, dest) {
  const L = x20L();
  x20Detach(p);
  if (dest === 'fa') { p.contract = null; p.ext = null; L.fa.push(p); return; }
  if (dest === 'draft') { p.contract = null; p.ext = null; if (!p.sc) p.sc = { lv: 3, n: 0, np: 0, star: false, college: pick(COLLEGES), ht: BODY[p.pos][0], wt: BODY[p.pos][1], forty: 4.6, cv: draftValue(p), rank: L.draftClass.length + 1, proj: 7 }; p.exp = 0; L.draftClass.push(p); return; }
  const t = L.teams[+dest]; if (!t) return;
  delete p.sc;
  if (!p.contract) p.contract = makeContract(marketValue(p, L.cap), wantYears(p), wantGtd(p));
  t.roster.push(p);
}
function x20Remove(p) { x20Detach(p); x20L().news.unshift(`COMMISSIONER: ${p.pos} ${p.fn} ${p.ln} was removed from the league.`); }

// ---------------------------------------------------------------------
// the player editor
// ---------------------------------------------------------------------
function x20Edit(id) {
  const f = x20Find(x20Id(id)); if (!f) return toast('Player not found.', true);
  const p = f.p, L = x20L(), c = p.contract, w = OVR_W[p.pos];
  const loc = f.draft ? 'draft' : f.fa ? 'fa' : String(f.t.id);
  const teams = L.teams.slice().sort((a, b) => a.city.localeCompare(b.city));
  const num = (idn, v, min, max, step) => `<input type="number" id="${idn}" value="${v}" min="${min}" max="${max}" step="${step || 1}">`;
  const attrs = ATTRS.slice().sort((a, b) => (w[b] || 0) - (w[a] || 0)).map(k => `<label class="x20a ${w[k] ? 'key' : ''}"><span>${X20_ATTR[k]}${w[k] ? ' ★' : ''}</span><input type="range" min="20" max="99" value="${p.a[k]}" data-k="${k}" class="x20r"><b id="x20v_${k}">${p.a[k]}</b></label>`).join('');
  modal(`<h2>✎ EDIT PLAYER <small class="muted">· COMMISSIONER</small></h2>
    <div class="x20form">
      <label>FIRST NAME<input id="x20fn" value="${esc(p.fn)}" maxlength="16"></label>
      <label>LAST NAME<input id="x20ln" value="${esc(p.ln)}" maxlength="18"></label>
      <label>POSITION<select id="x20pos">${POS_LIST.map(x => `<option ${x === p.pos ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>NUMBER${num('x20num', p.num, 0, 99)}</label>
      <label>AGE${num('x20age', p.age, 18, 45)}</label>
      <label>YEARS PRO${num('x20exp', p.exp || 0, 0, 25)}</label>
      <label>POTENTIAL${num('x20pot', p.pot, 20, 99)}</label>
      <label>MORALE${num('x20mor', p.mor == null ? 70 : p.mor, 0, 100)}</label>
      <label>PERSONALITY<select id="x20pers">${Object.keys(PERS).map(x => `<option ${x === p.pers ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>SKILL POINTS${num('x20sp', p.sp || 0, 0, 99)}</label>
      <label>TEAM<select id="x20team"><option value="fa" ${loc === 'fa' ? 'selected' : ''}>FREE AGENT</option>${L.draftClass ? `<option value="draft" ${loc === 'draft' ? 'selected' : ''}>DRAFT CLASS</option>` : ''}${teams.map(t => `<option value="${t.id}" ${loc === String(t.id) ? 'selected' : ''}>${esc(t.city)} ${esc(t.name)}${t.id === L.user ? ' (YOU)' : ''}</option>`).join('')}</select></label>
    </div>
    <h3>RATINGS <small class="muted">· OVR <b id="x20ovr" class="${ovrCls(p.ovr)}">${p.ovr}</b> as a <span id="x20posl">${p.pos}</span> · ★ counts toward OVR</small></h3>
    <div class="x20attrs">${attrs}</div>
    <div class="center"><button class="btn xs" data-act="x20Set" data-v="99">ALL 99</button><button class="btn xs" data-act="x20Set" data-v="+5">ALL +5</button><button class="btn xs" data-act="x20Set" data-v="-5">ALL −5</button><button class="btn xs" data-act="x20Set" data-v="key99">MAX ★ RATINGS</button></div>
    <h3>CONTRACT</h3>
    <div class="x20form">
      <label>SALARY / YEAR ($M)${num('x20sal', c ? c.sal : marketValue(p, L.cap), MIN_SALARY, 200, 0.05)}</label>
      <label>YEARS LEFT${num('x20yrs', c ? c.yrs : wantYears(p), 1, 10)}</label>
      <label>GUARANTEED LEFT ($M)${num('x20gtd', c ? c.gtd : 0, 0, 2000, 0.05)}</label>
      <label class="x20chk"><input type="checkbox" id="x20ext" ${p.ext ? '' : 'disabled'}> CANCEL EXTENSION${p.ext ? ` (${money(p.ext.sal)} × ${p.ext.yrs})` : ''}</label>
    </div>
    <p class="small muted">Market value: ${money(marketValue(p, L.cap))}/yr. Free agents and draft prospects ignore the contract until they join a team (a fair one is written for them if you leave it).</p>
    <div class="x20form">
      ${p.inj ? `<label class="x20chk"><input type="checkbox" id="x20heal" checked> HEAL (${esc(p.inj.type)}, ${injLabel(p)})</label>` : ''}
      ${p.tradeReq ? '<label class="x20chk"><input type="checkbox" id="x20treq" checked> DROP HIS TRADE REQUEST</label>' : ''}
      ${p.noNeg ? '<label class="x20chk"><input type="checkbox" id="x20neg" checked> MAKE HIM WILLING TO NEGOTIATE</label>' : ''}
    </div>
    <div class="center"><button class="btn big" data-act="x20Save" data-id="${p.id}">SAVE CHANGES</button><button class="btn" data-act="closeModal">CANCEL</button><button class="btn danger" data-act="x20Del" data-id="${p.id}">REMOVE FROM LEAGUE</button></div>`, true);
  const preview = () => {
    const a = {}; document.querySelectorAll('#modal .x20r').forEach(r => { a[r.dataset.k] = +r.value; $('#x20v_' + r.dataset.k).textContent = r.value; });
    const pos = $('#x20pos').value, o = calcOvr(pos, a), el = $('#x20ovr');
    el.textContent = o; el.className = ovrCls(o); $('#x20posl').textContent = pos;
  };
  document.querySelectorAll('#modal .x20r').forEach(r => r.addEventListener('input', preview));
  $('#x20pos').addEventListener('change', preview);
  window._x20Prev = preview;
}
function x20SetAll(v) {
  const pos = $('#x20pos').value, w = OVR_W[pos];
  document.querySelectorAll('#modal .x20r').forEach(r => {
    const k = r.dataset.k, cur = +r.value;
    r.value = v === '99' ? 99 : v === '+5' ? Math.min(99, cur + 5) : v === '-5' ? Math.max(20, cur - 5) : (w[k] ? 99 : cur);
  });
  if (window._x20Prev) window._x20Prev();
}
function x20Save(id) {
  const f = x20Find(x20Id(id)); if (!f) return;
  const p = f.p, L = x20L(), val = s => $(s) ? $(s).value : null, n = (s, d) => { const v = +val(s); return isFinite(v) ? v : d; };
  p.fn = (val('#x20fn') || p.fn).trim().slice(0, 16) || p.fn; p.ln = (val('#x20ln') || p.ln).trim().slice(0, 18) || p.ln;
  p.pos = val('#x20pos') || p.pos;
  p.num = clamp(Math.round(n('#x20num', p.num)), 0, 99);
  p.age = clamp(Math.round(n('#x20age', p.age)), 18, 45);
  p.exp = clamp(Math.round(n('#x20exp', p.exp)), 0, 25);
  document.querySelectorAll('#modal .x20r').forEach(r => { p.a[r.dataset.k] = clamp(+r.value, 20, 99); });
  p.ovr = calcOvr(p.pos, p.a);
  p.pot = clamp(Math.round(n('#x20pot', p.pot)), p.ovr, 99);
  p.mor = clamp(Math.round(n('#x20mor', p.mor)), 0, 100);
  p.pers = val('#x20pers') || p.pers;
  p.sp = clamp(Math.round(n('#x20sp', p.sp || 0)), 0, 99);
  delete p.dAge; // let the aging curve re-roll for the new age
  if ($('#x20heal') && $('#x20heal').checked) { p.inj = null; }
  if ($('#x20treq') && $('#x20treq').checked) delete p.tradeReq;
  if ($('#x20neg') && $('#x20neg').checked) { p.noNeg = false; p.refusals = 0; }
  if ($('#x20ext') && $('#x20ext').checked) p.ext = null;
  const dest = val('#x20team'), was = f.draft ? 'draft' : f.fa ? 'fa' : String(f.t.id);
  const sal = round2(clamp(n('#x20sal', MIN_SALARY), MIN_SALARY, 200)), yrs = clamp(Math.round(n('#x20yrs', 1)), 1, 10), gtd = round2(clamp(n('#x20gtd', 0), 0, sal * yrs));
  const writeContract = () => { p.contract = { yrs, sal, gtd, gpct: sal * yrs ? round2(gtd / (sal * yrs)) : 0 }; };
  if (dest !== was) {
    if (dest !== 'fa' && dest !== 'draft') writeContract();
    x20MoveTo(p, dest);
    const to = dest === 'fa' ? 'free agency' : dest === 'draft' ? 'the draft class' : L.teams[+dest].abbr;
    L.news.unshift(`COMMISSIONER: ${p.pos} ${p.fn} ${p.ln} moved to ${to}.`);
  } else if (f.t) writeContract();
  saveLeague(); closeModal(); Hub.render(); toast(`${p.fn} ${p.ln} saved · ${p.pos} ${p.ovr} OVR`);
}

// ---------------------------------------------------------------------
// the COMMISSIONER tab
// ---------------------------------------------------------------------
Hub.x20t = 'players'; Hub.x20q = ''; Hub.x20team = 'all'; Hub.x20pos = 'ALL'; Hub.x20tid = null;
function x20ListHtml() {
  const L = x20L(), q = (Hub.x20q || '').toLowerCase().trim();
  let list = x20All();
  if (Hub.x20team === 'fa') list = list.filter(x => x.fa); else if (Hub.x20team === 'draft') list = list.filter(x => x.draft); else if (Hub.x20team !== 'all') list = list.filter(x => x.t && String(x.t.id) === Hub.x20team);
  if (Hub.x20pos !== 'ALL') list = list.filter(x => x.p.pos === Hub.x20pos);
  if (q) list = list.filter(x => (x.p.fn + ' ' + x.p.ln).toLowerCase().includes(q));
  list.sort((a, b) => b.p.ovr - a.p.ovr);
  const n = list.length; list = list.slice(0, 120);
  return `<p class="small muted">${n} player${n === 1 ? '' : 's'}${n > 120 ? ' · showing the top 120, narrow it down to see more' : ''}</p>
  <table class="tbl rows"><tr><th>NAME</th><th>TEAM</th><th>POS</th><th>AGE</th><th>OVR</th><th>POT</th><th>CONTRACT</th><th></th></tr>
  ${list.map(({ p, t, fa, draft }) => `<tr><td class="link" data-act="x20Edit" data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}${p.inj ? injBadge(p) : ''}</td><td>${t ? teamChip(t) + ' ' + t.abbr + (p.onPS ? ' PS' : p.onIR ? ' IR' : '') : fa ? '<span class="muted">FA</span>' : draft ? '<span class="muted">DRAFT</span>' : ''}</td><td>${p.pos}</td><td>${p.age}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td class="${ovrCls(p.pot)}">${p.pot}</td><td class="small">${p.contract && t ? `${money(p.contract.sal)} × ${p.contract.yrs}` : '-'}</td><td><button class="btn xs" data-act="x20Edit" data-id="${p.id}">✎ EDIT</button></td></tr>`).join('')}</table>`;
}
function x20PlayersHtml() {
  const L = x20L(), teams = L.teams.slice().sort((a, b) => a.city.localeCompare(b.city));
  const chips = ['ALL'].concat(POS_LIST).map(x => `<button class="pchip ${Hub.x20pos === x ? 'on' : ''}" data-act="x20Pos" data-pos="${x}">${x}</button>`).join('');
  return `<div class="panel"><div class="x20bar"><input id="x20q" placeholder="SEARCH BY NAME" value="${esc(Hub.x20q || '')}">
    <select id="x20tf"><option value="all">ALL PLAYERS</option><option value="fa" ${Hub.x20team === 'fa' ? 'selected' : ''}>FREE AGENTS</option><option value="draft" ${Hub.x20team === 'draft' ? 'selected' : ''}>DRAFT CLASS</option>${teams.map(t => `<option value="${t.id}" ${Hub.x20team === String(t.id) ? 'selected' : ''}>${esc(t.city)} ${esc(t.name)}</option>`).join('')}</select></div>
    <div class="filters">${chips}</div><div id="x20list">${x20ListHtml()}</div></div>`;
}
function x20TeamsHtml() {
  const L = x20L(), tid = Hub.x20tid == null ? L.user : Hub.x20tid, t = L.teams[tid], B = t.biz || {};
  const teams = L.teams.slice().sort((a, b) => a.city.localeCompare(b.city));
  const num = (idn, v, min, max, step) => `<input type="number" id="${idn}" value="${v}" min="${min}" max="${max}" step="${step || 1}">`;
  return `<div class="panel"><div class="x20bar"><select id="x20tsel">${teams.map(x => `<option value="${x.id}" ${x.id === tid ? 'selected' : ''}>${esc(x.city)} ${esc(x.name)}${x.id === L.user ? ' (YOU)' : ''}</option>`).join('')}</select></div>
    <h3>${teamChip(t, true)} ${esc(t.city)} ${esc(t.name)} <small class="muted">· OVR ${teamRatings(t).ovr} · cap space ${money(capSpace(t))}</small></h3>
    <div class="x20form">
      <label>CITY<input id="x20tc" value="${esc(t.city)}" maxlength="18"></label>
      <label>NAME<input id="x20tn" value="${esc(t.name)}" maxlength="18"></label>
      <label>ABBREVIATION<input id="x20ta" value="${esc(t.abbr)}" maxlength="3"></label>
      <label>MAIN COLOR<input type="color" id="x20c1" value="${t.c1}"></label>
      <label>SECOND COLOR<input type="color" id="x20c2" value="${t.c2}"></label>
      <label>WINS${num('x20w', t.w, 0, 20)}</label><label>LOSSES${num('x20l', t.l, 0, 20)}</label><label>TIES${num('x20ti', t.t || 0, 0, 20)}</label>
      <label>FAN HAPPINESS${num('x20fan', t.fans == null ? 50 : t.fans, 0, 100)}</label>
      <label>TEAM FUNDS ($M)${num('x20cash', B.cash || 0, 0, 100000, 0.5)}</label>
      <label>DEAD MONEY ($M)${num('x20dead', t.deadCap || 0, 0, 1000, 0.05)}</label>
    </div>
    <div class="center"><button class="btn" data-act="x20TeamSave" data-id="${t.id}">SAVE TEAM</button>
    ${t.id !== L.user ? `<button class="btn" data-act="x20Take" data-id="${t.id}">TAKE CONTROL OF THIS TEAM</button>` : ''}
    <button class="btn" data-act="x20Heal" data-id="${t.id}">HEAL EVERYONE</button><button class="btn" data-act="x20Fix" data-id="${t.id}">FILL EMPTY SPOTS</button></div>
    <p class="small muted">Taking control of another team makes it yours, with its roster, cap and schedule. Your old team goes to the CPU.</p></div>`;
}
function x20LeagueHtml() {
  const L = x20L(), C = x20C();
  const tog = (k, lbl, sub) => `<div class="goal"><span><b>${lbl}</b><br><small class="muted">${sub}</small></span><button class="btn xs ${C[k] ? 'on' : ''}" data-act="x20Tog" data-k="${k}">${C[k] ? 'ON' : 'OFF'}</button></div>`;
  return `<div class="homegrid"><div><div class="panel"><h3>RULES</h3>
    ${tog('noCap', 'NO SALARY CAP FOR YOU', 'Your team can spend as much as it wants.')}
    ${tog('trades', 'CPU TEAMS ACCEPT ANY TRADE', 'Every trade you propose goes through (rosters still need to make sense).')}
    ${tog('deadline', 'NO TRADE DEADLINE', 'Trade any week of the season.')}
    ${tog('sign', 'PLAYERS ACCEPT ANY OFFER', 'Extensions always go through and free agents pick you.')}
    ${tog('noInj', 'NO INJURIES', 'Nobody gets hurt during the season.')}
    </div></div><div>
    <div class="panel"><h3>SALARY CAP</h3><div class="x20form"><label>${L.season} CAP ($M)<input type="number" id="x20cap" value="${L.cap}" min="50" max="5000" step="1"></label></div>
      <div class="center"><button class="btn xs" data-act="x20Cap">SET CAP</button></div><p class="small muted">Applies to every team this season. It goes back to normal growth next season.</p></div>
    <div class="panel"><h3>QUICK TOOLS</h3><div class="x20tools">
      <button class="btn xs" data-act="x20Tool" data-k="healAll">HEAL ALL INJURIES</button>
      <button class="btn xs" data-act="x20Tool" data-k="sp">+5 SKILL POINTS TO YOUR ROSTER</button>
      <button class="btn xs" data-act="x20Tool" data-k="mor">EVERYONE ON YOUR TEAM IS HAPPY</button>
      <button class="btn xs" data-act="x20Tool" data-k="scout">REVEAL THE WHOLE DRAFT CLASS</button>
      <button class="btn xs" data-act="x20Tool" data-k="dead">CLEAR YOUR DEAD MONEY</button>
      <button class="btn xs" data-act="x20Tool" data-k="cash">+$100M TEAM FUNDS</button>
      ${L.phase === 'regular' ? '<button class="btn xs" data-act="x20Tool" data-k="simReg">SIM TO THE END OF THE REGULAR SEASON</button>' : ''}
    </div></div></div></div>`;
}
function x20CreateHtml() {
  const L = x20L(), teams = L.teams.slice().sort((a, b) => a.city.localeCompare(b.city));
  return `<div class="panel"><h3>CREATE A PLAYER</h3><div class="x20form">
    <label>POSITION<select id="x20npos">${POS_LIST.map(x => `<option>${x}</option>`).join('')}</select></label>
    <label>AGE<input type="number" id="x20nage" value="23" min="18" max="45"></label>
    <label>STARTING OVR<input type="number" id="x20novr" value="75" min="40" max="99"></label>
    <label>ADD TO<select id="x20nteam"><option value="${L.user}">YOUR TEAM</option><option value="fa">FREE AGENTS</option><option value="draft">DRAFT CLASS</option>${teams.map(t => `<option value="${t.id}">${esc(t.city)} ${esc(t.name)}</option>`).join('')}</select></label>
  </div><div class="center"><button class="btn" data-act="x20New">CREATE AND EDIT ▶</button></div>
  <p class="small muted">A new player gets random ratings around the OVR you pick. The editor opens next so you can name him and fine-tune everything.</p></div>`;
}
Hub.r_commish = function () {
  const sub = [['players', 'PLAYERS'], ['teams', 'TEAMS'], ['league', 'LEAGUE & RULES'], ['create', 'CREATE PLAYER']];
  const body = { players: x20PlayersHtml, teams: x20TeamsHtml, league: x20LeagueHtml, create: x20CreateHtml }[Hub.x20t] || x20PlayersHtml;
  return `<div class="fonav x7rnav x20nav">${sub.map(([k, n]) => `<button class="pchip ${Hub.x20t === k ? 'on' : ''}" data-act="x20Tab" data-t="${k}">${n}</button>`).join('')}</div>
    <p class="small muted">COMMISSIONER MODE: you run the league. Every change saves right away.</p>${body()}`;
};
const _x20Render = Hub.render;
Hub.render = function () {
  if (this.tab === 'commish' && !x20On()) this.tab = 'home';
  _x20Render.apply(this, arguments);
  try {
    if (!x20On()) return;
    const nav = $('#hubNav'), home = nav && nav.querySelector('[data-tab="home"]');
    if (home && !nav.querySelector('[data-tab="commish"]')) home.insertAdjacentHTML('afterend', `<button class="tab x20tab ${this.tab === 'commish' ? 'on' : ''}" data-act="tab" data-tab="commish">★ COMMISSIONER</button>`);
    const sub = $('#hubTop .ht-sub');
    if (sub && !sub.querySelector('.x20badge')) sub.insertAdjacentHTML('afterbegin', '<span class="x20badge link" data-act="tab" data-tab="commish">COMMISSIONER</span> ');
    if (this.tab !== 'commish') return;
    const q = $('#x20q');
    if (q) q.addEventListener('input', () => { Hub.x20q = q.value; $('#x20list').innerHTML = x20ListHtml(); });
    const tf = $('#x20tf'); if (tf) tf.addEventListener('change', () => { Hub.x20team = tf.value; $('#x20list').innerHTML = x20ListHtml(); });
    const ts = $('#x20tsel'); if (ts) ts.addEventListener('change', () => { Hub.x20tid = +ts.value; Hub.render(); });
  } catch (e) { console.warn(e); }
};
// every player card gets an edit button
const _x20PM = playerModal;
playerModal = function (id) {
  _x20PM.apply(this, arguments);
  try { if (!x20On()) return; const h = $('#modal h2'); if (h && !h.querySelector('.x20pe')) h.insertAdjacentHTML('beforeend', ` <button class="btn xs x20pe" data-act="x20Edit" data-id="${id}">✎ EDIT</button>`); } catch (e) { }
};
const _x20Prospect = prospectModal;
prospectModal = function (id) {
  _x20Prospect.apply(this, arguments);
  try { if (!x20On()) return; const h = $('#modal h2'); if (h && !h.querySelector('.x20pe')) h.insertAdjacentHTML('beforeend', ` <button class="btn xs x20pe" data-act="x20Edit" data-id="${id}">✎ EDIT</button>`); } catch (e) { }
};

// ---------------------------------------------------------------------
// rules: cap, trades, deadline, signings, injuries
// ---------------------------------------------------------------------
const _x20Cap = capSpace;
capSpace = function (t) { const L = x20L(); if (L && L.commish && L.commish.noCap && t && t.id === L.user) return 9999; return _x20Cap.apply(this, arguments); };
const _x20Next = nextYearCommit;
nextYearCommit = function (t, extra) { const L = x20L(); if (L && L.commish && L.commish.noCap && t && t.id === L.user) return 0; return _x20Next.apply(this, arguments); };
const _x20TW = tradeWindowOpen;
tradeWindowOpen = function () { const L = x20L(); if (L && L.commish && L.commish.deadline && L.phase !== 'playoffs') return true; return _x20TW.apply(this, arguments); };
let _x20Force = false;
const _x20ATR = aiTradeRead;
aiTradeRead = function () { return _x20Force ? 999 : _x20ATR.apply(this, arguments); };
const _x20APR = aiPkgRead;
aiPkgRead = function () { const r = _x20APR.apply(this, arguments); if (_x20Force) r.margin = Math.max(r.margin, 999); return r; };
const _x20Unt = aiUntouchables;
aiUntouchables = function () { return _x20Force ? new Set() : _x20Unt.apply(this, arguments); };
const _x20UPT = userProposeTrade;
userProposeTrade = function () { _x20Force = x20On() && !!x20C().trades; try { return _x20UPT.apply(this, arguments); } finally { _x20Force = false; } };
const _x20UPP = userProposePackage;
userProposePackage = function () { _x20Force = x20On() && !!x20C().trades; try { return _x20UPP.apply(this, arguments); } finally { _x20Force = false; } };
const _x20Eval = evalOffer;
evalOffer = function () { const v = _x20Eval.apply(this, arguments); return x20On() && x20C().sign ? Math.max(v, 2) : v; };
const _x20Chances = faChances;
faChances = function (p, userOffer) {
  const r = _x20Chances.apply(this, arguments);
  if (userOffer && x20On() && x20C().sign) { for (const o of r) o.pct = o.tid === x20L().user ? 1 : 0; }
  return r;
};
const _x20Inj = weeklyInjuries;
weeklyInjuries = function () { if (x20On() && x20C().noInj) return; return _x20Inj.apply(this, arguments); };
const _x20Adv = advanceWeek;
advanceWeek = function () {
  const r = _x20Adv.apply(this, arguments);
  try { if (x20On() && x20C().noInj) for (const t of x20L().teams) for (const p of t.roster.concat(t.ir || [])) if (p.inj && !p.inj.x18s) p.inj = null; } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// starting a commissioner league from the title screen
// ---------------------------------------------------------------------
const _x20Pick = showTeamPick;
showTeamPick = function () {
  _x20Pick.apply(this, arguments);
  try { const h = document.querySelector('#teamPick .pagehead h2'); if (h) h.textContent = window._x20New ? 'COMMISSIONER MODE · CHOOSE YOUR TEAM' : 'FRANCHISE · CHOOSE YOUR TEAM'; } catch (e) { }
};
const _x20PickTeam = pickTeam;
pickTeam = function () {
  _x20PickTeam.apply(this, arguments);
  try { if (!window._x20New) return; const b = document.querySelector('#modal [data-act="startFranchise"]'); if (b) b.textContent = 'START COMMISSIONER LEAGUE ▶'; const h = $('#modal h2'); if (h) h.insertAdjacentHTML('afterend', '<p class="small">COMMISSIONER MODE: you still run this team, but you can edit any player, contract or team in the league from the ★ COMMISSIONER tab.</p>'); } catch (e) { }
};
const _x20StartF = startFranchise;
startFranchise = function () {
  const com = !!window._x20New;
  _x20StartF.apply(this, arguments);
  try {
    if (!com) return;
    window._x20New = false;
    const L = x20L(); L.commish = { on: 1 };
    L.news.unshift('Welcome, Commissioner. The ★ COMMISSIONER tab lets you change anything in the league.');
    saveLeague(); Hub.render();
  } catch (e) { console.warn(e); }
};
// the save slot card shows the mode
const _x20Meta = metaFor;
metaFor = function (L) { const m = _x20Meta.apply(this, arguments); if (L && L.commish) m.commish = 1; return m; };
const _x20Saves = savesModal;
savesModal = function () {
  _x20Saves.apply(this, arguments);
  try {
    const m = slotsMeta();
    for (const n in m) if (m[n] && m[n].commish) document.querySelectorAll(`#modal [data-n="${n}"]`).forEach(b => { const card = b.closest('.slot'); if (card && !card.querySelector('.x20badge')) card.insertAdjacentHTML('afterbegin', '<span class="x20badge">COMMISSIONER</span>'); });
  } catch (e) { }
};

// ---------------------------------------------------------------------
// clicks
// ---------------------------------------------------------------------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset, L = x20L();
  if (d.act === 'franchise' || d.act === 'toTitle') window._x20New = false;
  const done = msg => { saveLeague(); Hub.render(); if (msg) toast(msg); };
  const acts = {
    x20Commish: () => { window._x20New = true; showTeamPick(); }, // from the title screen
    x20New: () => {
      const pos = $('#x20npos').value, age = clamp(+$('#x20nage').value || 23, 18, 45), ovr = clamp(+$('#x20novr').value || 70, 40, 99), dest = $('#x20nteam').value;
      const p = makePlayer(pos, ovr, age); p.pot = Math.max(p.pot, p.ovr);
      x20MoveTo(p, dest);
      L.news.unshift(`COMMISSIONER: created ${p.pos} ${p.fn} ${p.ln} (${p.ovr}).`);
      saveLeague(); x20Edit(p.id);
    },
    x20Edit: () => x20Edit(d.id),
    x20Set: () => x20SetAll(d.v),
    x20Save: () => x20Save(d.id),
    x20Del: () => { const f = x20Find(x20Id(d.id)); if (!f) return; askYes(`Remove ${f.p.fn} ${f.p.ln} from the league for good?`, () => { x20Remove(f.p); saveLeague(); closeModal(); Hub.render(); toast('Player removed.'); }); },
    x20Tab: () => { Hub.x20t = d.t; Hub.render(); },
    x20Pos: () => { Hub.x20pos = d.pos; Hub.render(); },
    x20TeamSave: () => {
      const t = L.teams[+d.id], B = t.biz || (t.biz = {}), v = s => $(s).value;
      t.city = v('#x20tc').trim().slice(0, 18) || t.city; t.name = v('#x20tn').trim().slice(0, 18) || t.name;
      t.abbr = (v('#x20ta').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3)) || t.abbr;
      t.c1 = v('#x20c1') || t.c1; t.c2 = v('#x20c2') || t.c2;
      t.w = clamp(+v('#x20w') || 0, 0, 20); t.l = clamp(+v('#x20l') || 0, 0, 20); t.t = clamp(+v('#x20ti') || 0, 0, 20);
      t.fans = clamp(+v('#x20fan') || 0, 0, 100); B.cash = round2(Math.max(0, +v('#x20cash') || 0)); t.deadCap = round2(Math.max(0, +v('#x20dead') || 0));
      done(`${t.city} ${t.name} saved.`);
    },
    x20Take: () => {
      const t = L.teams[+d.id];
      askYes(`Take control of the ${t.city} ${t.name}? Your current team goes to the CPU.`, () => {
        L.user = t.id; L.news.unshift(`COMMISSIONER: you now run the ${t.city} ${t.name}.`);
        Hub.x20tid = null; saveLeague(); closeModal(); Hub.render(); toast(`You now run the ${t.name}.`);
      });
    },
    x20Heal: () => { const t = L.teams[+d.id]; for (const p of t.roster.concat(psOf(t), t.ir || [])) if (p.inj) p.inj = null; done('Everyone is healthy.'); },
    x20Fix: () => {
      const t = L.teams[+d.id]; let n = 0;
      for (const pos of POS_LIST) while (depth(t, pos).length < ROSTER_MIN[pos]) { const p = makePlayer(pos, 55 + rnd() * 10, rint(22, 27)); p.contract = makeContract(MIN_SALARY, 1, 0); t.roster.push(p); n++; }
      done(n ? `Signed ${n} player${n > 1 ? 's' : ''} to fill empty spots.` : 'No empty spots.');
    },
    x20Tog: () => { const C = x20C(); C[d.k] = !C[d.k]; done(); },
    x20Cap: () => { const v = +$('#x20cap').value; if (!(v >= 50)) return toast('Enter a cap of at least $50M.', true); L.cap = round2(v); done(`The ${L.season} cap is now ${money(L.cap)}.`); },
    x20Tool: () => {
      const u = userTeam(), mine = u.roster.concat(psOf(u), u.ir || []);
      const k = d.k;
      if (k === 'healAll') { for (const t of L.teams) for (const p of t.roster.concat(psOf(t), t.ir || [])) if (p.inj) p.inj = null; return done('Every injury in the league is healed.'); }
      if (k === 'sp') { for (const p of mine) p.sp = (p.sp || 0) + 5; return done('+5 skill points for every player on your team.'); }
      if (k === 'mor') { for (const p of mine) { ensureMor(p); p.mor = 100; delete p.tradeReq; } return done('Your whole team is thrilled.'); }
      if (k === 'scout') { for (const p of L.draftClass || []) if (p.sc) p.sc.lv = 3; return done('Every prospect is fully scouted.'); }
      if (k === 'dead') { u.deadCap = 0; return done('Dead money cleared.'); }
      if (k === 'cash') { const B = u.biz || (u.biz = {}); B.cash = round2((B.cash || 0) + 100); return done('+$100M in team funds.'); }
      if (k === 'simReg') {
        askYes('Sim every game left in the regular season?', () => {
          closeModal(); let g = 0;
          window._x12AutoTest = true;
          try { while (L.phase === 'regular' && g++ < 25) { simFranchiseGame(); closeModal(); } } finally { window._x12AutoTest = false; }
          Hub.tab = 'home'; done('Regular season complete.');
        });
      }
    },
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { SFX.init(); SFX.click(); } catch (e) { } try { acts[d.act](); } catch (e) { console.warn(e); toast('Something went wrong with that change.', true); } }
}, true);

// ---------------------------------------------------------------------
// help, tips, style
// ---------------------------------------------------------------------
TIPS.push('TIP: COMMISSIONER MODE on the title screen lets you edit any player, contract or team in the league.');
const _x20Help = showHelp;
showHelp = function () {
  _x20Help.apply(this, arguments);
  try {
    const h = $('#modal .help'); if (!h) return;
    h.insertAdjacentHTML('beforeend', `<h3>COMMISSIONER MODE</h3><p>Start it from the title screen. It plays like a franchise, but the <b>★ COMMISSIONER</b> tab lets you change anything:</p>
    <p><b>PLAYERS:</b> search every player in the league (free agents and the draft class too) and edit his name, position, number, age, every rating, potential, morale, personality, skill points, contract and team. You can also heal him or remove him from the league. Every player card has an <b>✎ EDIT</b> button.</p>
    <p><b>TEAMS:</b> rename any team, change its colors, record, fans, funds and dead money, heal its players, fill empty roster spots, or take control of it.</p>
    <p><b>LEAGUE & RULES:</b> set the salary cap, and turn on no cap for your team, CPU teams accepting any trade, no trade deadline, players accepting any offer, or no injuries. Quick tools heal everyone, hand out skill points, reveal the draft class and more.</p>
    <p><b>CREATE PLAYER:</b> make a new player at any position and rating and put him on any team, in free agency or in the draft.</p>`);
  } catch (e) { }
};
(function () {
  const st = document.createElement('style');
  st.textContent = `.x20form{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px 10px;margin:6px 0}
  .x20form label{display:flex;flex-direction:column;gap:2px;font-size:8px;color:var(--muted,#9a9ab0)}
  .x20form input,.x20form select,.x20bar input,.x20bar select{background:var(--panel);color:var(--txt);border:2px solid var(--line);font-family:inherit;font-size:10px;padding:4px;min-width:0}
  .x20form input[type=color]{height:28px;padding:1px}
  .x20form .x20chk{flex-direction:row;align-items:center;gap:6px;font-size:9px;color:var(--txt)}
  .x20attrs{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:3px 14px;margin:4px 0}
  .x20a{display:grid;grid-template-columns:110px 1fr 26px;align-items:center;gap:6px;font-size:9px}.x20a.key span{color:#ffd000}.x20a b{text-align:right}
  .x20bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px}.x20bar input{flex:1;min-width:160px}
  .x20tools{display:flex;flex-direction:column;gap:5px;align-items:flex-start}
  .x20tab:not(.on){color:#ffd000}.x20badge{display:inline-block;background:#ffd000;color:#120e1e;padding:1px 5px;font-size:8px;letter-spacing:1px;margin-right:4px}
  .x20pe{vertical-align:middle;margin-left:6px}
  .menu .x20menu{background:#2a1f4a;color:#ffd000;box-shadow:0 4px 0 #ffd000,0 6px 0 #000;border:2px solid #ffd000;text-shadow:none}`;
  document.head.appendChild(st);
})();
// the big COMMISSIONER MODE button sits under CONTINUE / NEW FRANCHISE on the title screen
(function () {
  const big = document.querySelector('#title .menu .x5big'); if (!big || document.querySelector('[data-act="x20Commish"]')) return;
  const b = document.createElement('button'); b.className = 'btn x20menu'; b.dataset.act = 'x20Commish'; b.textContent = '★ COMMISSIONER MODE';
  big.appendChild(b);
})();
