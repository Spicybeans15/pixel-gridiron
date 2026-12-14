// EXTRAS 94 — FRANCHISE SYSTEMS
// Persona Engine tags, negotiation Patience/Interest meters, season-long wear & tear with
// load management, Free Agent Frenzy bidding rounds, camp position battles, the draft ticker
// and commissioner toggles. Wraps league.js / ui.js / extras12 / extras33 / extras44.
'use strict';

(function () {
  // ---------- settings ----------
  if (GSET.x94persona == null) GSET.x94persona = true;
  if (GSET.x94meters == null) GSET.x94meters = true;
  if (GSET.x94wear == null) GSET.x94wear = true;
  if (GSET.x94frenzy == null) GSET.x94frenzy = true;
  if (GSET.x94battles == null) GSET.x94battles = true;
  if (typeof SETTING_ROWS !== 'undefined') {
    SETTING_ROWS.push(['x94persona', 'PERSONALITY TAGS', [[true, 'ON'], [false, 'OFF']], 'Personas colour morale swings and negotiation patience.']);
    SETTING_ROWS.push(['x94meters', 'NEGOTIATION METERS', [[true, 'ON'], [false, 'OFF']], 'Show the agent\'s patience and interest while you haggle.']);
    SETTING_ROWS.push(['x94wear', 'WEAR AND TEAR', [[true, 'ON'], [false, 'OFF']], 'Snaps add up. Rest players or watch injuries climb.']);
    SETTING_ROWS.push(['x94frenzy', 'FREE AGENT FRENZY', [[true, 'ON'], [false, 'OFF']], 'Visible bidding rounds on each free agency day.']);
    SETTING_ROWS.push(['x94battles', 'CAMP BATTLES', [[true, 'ON'], [false, 'OFF']], 'Settle close position fights during training camp.']);
  }

  // ---------- style ----------
  (function () {
    const st = document.createElement('style');
    st.textContent = `
.x94chips{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 8px}
.x94chip{font:700 9px/1.4 monospace;letter-spacing:.5px;padding:2px 6px;border-radius:3px;border:1px solid #4b3f77;background:#241d3d;color:#cfc7ff}
.x94chip.iron{color:#7fe0ff;border-color:#2a6b7f}.x94chip.prima{color:#ff8ad0;border-color:#7a2a5f}
.x94chip.mentor{color:#8dffa8;border-color:#2a7a45}.x94chip.grinder{color:#ffd67a;border-color:#7a5f2a}
.x94chip.clutch{color:#ffe14d;border-color:#7a6d2a}.x94chip.vol{color:#ff8a6a;border-color:#7a3b2a}
.x94chip.classy{color:#9fc7ff;border-color:#2a4a7a}
.x94wearbox{margin:8px 0;padding:8px;border:1px solid #3a2f60;border-radius:6px;background:#1c1730}
.x94wearbox h3{margin:0 0 6px}
.x94wearbar{height:8px;background:#2b2547;border-radius:4px;overflow:hidden;margin-bottom:4px}
.x94wearbar b{display:block;height:100%}
.x94meters{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
.x94m{padding:6px 8px;border:1px solid #3a2f60;border-radius:6px;background:#1c1730}
.x94m small{display:block;letter-spacing:1px;color:#a99fce}
.x94m em{font:700 10px monospace;color:#fff;font-style:normal}
.x94frenzy{margin:8px 0;padding:8px;border:1px solid #6b5a2a;border-radius:6px;background:#241f14}
.x94frenzy h3{margin:0 0 4px;color:#ffd67a}
.x94frenzy .fa-row{display:flex;justify-content:space-between;font:11px monospace;padding:1px 0;color:#e3ddc9}
.x94battle{margin:8px 0;padding:8px;border:1px solid #2a6b7f;border-radius:6px;background:#14241f}
.x94battle h3{margin:0 0 4px;color:#7fe0ff}
.x94battle .fa-row{display:flex;justify-content:space-between;font:11px monospace;padding:1px 0;color:#d8e8ea}
.x94ticker{display:flex;gap:6px;overflow-x:auto;padding:4px 0 6px;border-bottom:1px solid #3a2f60;margin-bottom:6px}
.x94ticker .tk{flex:0 0 auto;font:700 9px/1.4 monospace;letter-spacing:.5px;padding:2px 6px;border-radius:3px;background:#241d3d;color:#d8d2ee;border:1px solid #4b3f77}
.x94ticker .lbl{flex:0 0 auto;font:700 9px/1.4 monospace;color:#ffd67a;letter-spacing:1px;padding:2px 0}
.x94comm .fa-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:3px 0;font:11px monospace;color:#d8d2ee}
`;
    document.head.appendChild(st);
  })();

  // ================= PERSONA ENGINE =================
  const XA4_TAGS = [
    { k: 'IRONMAN', n: 'IRONMAN', c: 'iron', d: 'Never misses snaps. Stays steady through injuries.', w: { 'Team First': 3, Competitor: 2, Steady: 3, Diva: 0, 'Money Motivated': 1 } },
    { k: 'PRIMADONNA', n: 'PRIMADONNA', c: 'prima', d: 'Wants targets and spotlight. Unhappy in a small role.', w: { Diva: 5, 'Money Motivated': 2, Competitor: 1 } },
    { k: 'MENTOR', n: 'MENTOR', c: 'mentor', d: 'Lifts the young players around him.', w: { 'Team First': 4, Steady: 3 } },
    { k: 'GRINDER', n: 'GRINDER', c: 'grinder', d: 'First in the building, last to leave.', w: { 'Team First': 2, Steady: 3, Competitor: 2 } },
    { k: 'CLUTCH', n: 'CLUTCH', c: 'clutch', d: 'Raises his game when it matters most.', w: { Competitor: 4, Diva: 1, 'Team First': 1 } },
    { k: 'VOLATILE', n: 'VOLATILE', c: 'vol', d: 'Mood swings with every result.', w: { Diva: 3, Competitor: 2, 'Money Motivated': 2 } },
    { k: 'CLASS ACT', n: 'CLASS ACT', c: 'classy', d: 'A leader in the locker room and the community.', w: { Steady: 4, 'Team First': 3 } },
  ];
  const XA4_TAG = {};
  for (const T of XA4_TAGS) XA4_TAG[T.k] = T;

  function xA4Tag(p) {
    if (!p) return null;
    if (p.tag && XA4_TAG[p.tag]) return p.tag;
    if (!p.pers) p.pers = pickPers();
    let tot = 0; const ws = [];
    for (const T of XA4_TAGS) { const w = (T.w[p.pers] || 0) + 1; ws.push([T.k, w]); tot += w; }
    let r = rnd() * tot, pick = 'GRINDER';
    for (const w of ws) { r -= w[1]; if (r <= 0) { pick = w[0]; break; } }
    p.tag = pick;
    return pick;
  }

  const _xA4MoraleFactors = moraleFactors;
  moraleFactors = function (p, t) {
    const f = _xA4MoraleFactors.apply(this, arguments);
    try {
      if (!GSET.x94persona || !p || !f) return f;
      ensureMor(p);
      const tag = xA4Tag(p);
      const add = (d, txt) => { if (d) f.push({ d: Math.round(d), txt, kind: 'tag' }); };
      if (tag === 'IRONMAN') add(p.inj ? -6 : 3, 'Ironman mentality');
      else if (tag === 'PRIMADONNA') add((p.depth || 1) > 1 ? -5 : (p.targets || 0) >= 5 ? 3 : 0, 'Wants the spotlight');
      else if (tag === 'MENTOR') add(t && t.roster.some(x => x !== p && x.pos === p.pos && x.cls <= 1) ? 4 : 0, 'Mentors the young guys');
      else if (tag === 'GRINDER') add(3, 'Outworks everyone');
      else if (tag === 'CLUTCH') add(t && t.w >= t.l ? 3 : -1, 'Lives for the moment');
      else if (tag === 'VOLATILE') add(rint(-5, 5), 'Volatile personality');
      else if (tag === 'CLASS ACT') add(4, 'Class act in the locker room');
    } catch (e) { }
    return f;
  };

  function xA4TagsHtml(p) {
    if (!GSET.x94persona) return '';
    const tag = xA4Tag(p) || 'GRINDER', T = XA4_TAG[tag];
    const pers = p.pers || 'Steady';
    return `<div class="x94chips"><span class="x94chip ${T.c}" title="${esc(T.d)}">${T.n}</span><span class="x94chip">${esc(pers).toUpperCase()}</span></div>`;
  }

  // ================= WEAR AND TEAR =================
  const XA4_WEAR = { QB: 5, RB: 9, WR: 4, TE: 3, OL: 5, DL: 6, LB: 7, CB: 4, S: 4, K: 1, P: 1 };

  function xA4WearColor(w) { return w >= 75 ? '#ff5a4a' : w >= 50 ? '#ffb03a' : w >= 25 ? '#ffd000' : '#5ad07a'; }

  function xA4WearHtml(p, t) {
    if (!GSET.x94wear) return '';
    const w = clamp(Math.round(p.wear || 0), 0, 100);
    const c = xA4WearColor(w);
    const mine = t && LEAGUE && t.id === LEAGUE.user;
    const lbl = w >= 75 ? 'RUN DOWN' : w >= 50 ? 'HEAVY LEGS' : w >= 25 ? 'FRESH ENOUGH' : 'FRESH';
    return `<div class="x94wearbox"><h3>WEAR &amp; TEAR <span style="color:${c}">${w}/100 · ${lbl}</span></h3>
      <div class="x94wearbar"><b style="width:${w}%;background:${c}"></b></div>
      <p class="small muted">Snaps, hits and age add up each week. Heavy wear raises injury risk and slows recovery.${mine && !p.inj && !p.onPS && !p.onIR ? ' Rest him to bring it back down.' : ''}</p>
      ${mine && !p.inj && !p.onPS && !p.onIR ? `<div class="center"><button class="btn xs" data-act="xA4Rest" data-id="${p.id}">${p.rest ? 'CLEAR REST DAY' : 'REST THIS WEEK'}</button></div>` : ''}</div>`;
  }

  const _xA4PlayerModal = playerModal;
  playerModal = function (id) {
    _xA4PlayerModal.apply(this, arguments);
    try {
      const f = findPlayer(id); if (!f || !f.p) return;
      const m = $('#modal'); if (!m) return;
      const h2 = m.querySelector('h2');
      if (h2) h2.insertAdjacentHTML('afterend', xA4TagsHtml(f.p));
      const attrs = m.querySelector('.attrs');
      if (attrs) attrs.insertAdjacentHTML('beforebegin', xA4WearHtml(f.p, f.t));
    } catch (e) { }
  };

  const _xA4Injure = maybeInjure;
  maybeInjure = function (e, mult) {
    try {
      const W = (typeof X30UI !== 'undefined' && X30UI) ? X30UI.W : null;
      if (W && W.comm && W.comm.inj === 0 && M && M.opts && M.opts.x30) return;
      if (GSET.x94wear && e && e.p) {
        const w = e.p.wear || 0;
        if (w > 45) mult = (mult == null ? 1 : mult) * (1 + (w - 40) / 110);
      }
    } catch (err) { }
    return _xA4Injure.call(this, e, mult);
  };

  // ================= NEGOTIATION METERS =================
  function xA4Pat(p) { return p.x94pat == null ? 100 : clamp(p.x94pat, 0, 100); }
  function xA4Interest(p, offer, ask, kind) {
    let score = 0.7;
    try {
      if (kind === 'fa') score = offerScore(p, userTeam(), offer);
      else score = evalOffer(p, offer, ask || askFor(p, userTeam(), kind || 'ext'));
    } catch (e) { }
    return clamp(Math.round((score - 0.8) / 0.2 * 100), 0, 100);
  }
  function xA4MeterPaint(p, offer, ask, kind) {
    const pat = xA4Pat(p), int = offer ? xA4Interest(p, offer, ask, kind) : 0;
    const pw = $('#xA4Pat'), pn = $('#xA4PatN'), iw = $('#xA4Int'), inn = $('#xA4IntN');
    if (pw) { pw.style.width = pat + '%'; pw.style.background = pat <= 20 ? '#ff5a4a' : pat <= 50 ? '#ffb03a' : '#5ad07a'; }
    if (pn) pn.textContent = pat + '%';
    if (iw) { iw.style.width = int + '%'; iw.style.background = int >= 80 ? '#5ad07a' : int >= 45 ? '#ffd000' : '#ff7a5a'; }
    if (inn) inn.textContent = int + '%';
  }

  function xA4MeterMount(id, kind) {
    if (!GSET.x94meters) return;
    const f = findPlayer(id); if (!f || !f.p) return;
    const sum = $('#ngSum'); if (!sum) return;
    const p = f.p;
    if (!document.getElementById('xA4Pat')) {
      sum.insertAdjacentHTML('beforebegin', `<div class="x94meters"><div class="x94m"><small>PATIENCE</small><div class="x94wearbar"><b id="xA4Pat" style="width:100%;background:#5ad07a"></b></div><em id="xA4PatN">100%</em></div><div class="x94m"><small>INTEREST</small><div class="x94wearbar"><b id="xA4Int" style="width:0%;background:#ff7a5a"></b></div><em id="xA4IntN">0%</em></div></div>`);
    }
    const upd = function () {
      try {
        const y = +$('#ngYr').value, a = round2(+$('#ngAr').value), g = +$('#ngGr').value / 100;
        const offer = { aav: a, yrs: y, gpct: g };
        const ask = (Hub && Hub._ng) ? Hub._ng.ask : askFor(p, userTeam(), kind || 'ext');
        xA4MeterPaint(p, offer, ask, kind);
      } catch (e) { }
    };
    for (const sel of ['#ngYr', '#ngAr', '#ngGr']) { const el = $(sel); if (el) el.addEventListener('input', upd); }
    upd();
  }

  const _xA4Negotiate = negotiate;
  negotiate = function (id, kind) {
    try {
      const f = findPlayer(id);
      if (f && f.p && GSET.x94meters) {
        const cool = LEAGUE.season + '-' + LEAGUE.week;
        if (f.p.x94cool === cool) { toast('His agent is done talking until next week.', true); return; }
      }
    } catch (e) { }
    _xA4Negotiate.apply(this, arguments);
    try { xA4MeterMount(id, kind); } catch (e) { }
  };

  const _xA4Submit = submitOffer;
  submitOffer = function (id, kind) {
    let p = null, before = 0;
    try { const f = findPlayer(id); p = f && f.p; before = p ? (p.refusals || 0) : 0; } catch (e) { }
    const r = _xA4Submit.apply(this, arguments);
    try {
      if (p && GSET.x94meters && (p.refusals || 0) > before) {
        p.x94pat = Math.max(0, xA4Pat(p) - 20);
        if (p.x94pat <= 0) p.x94cool = LEAGUE.season + '-' + LEAGUE.week;
        xA4MeterPaint(p);
        if (p.x94pat <= 0) {
          const msg = $('#ngMsg');
          if (msg) { msg.textContent = 'His patience is gone. Come back next week with a better offer.'; msg.className = 'ngmsg neg'; }
          toast('The agent walked out of the room.', true);
        }
        saveLeague();
      }
    } catch (e) { }
    return r;
  };

  // ================= WEEKLY TICK =================
  const _xA4Advance = advanceWeek;
  advanceWeek = function () {
    const r = _xA4Advance.apply(this, arguments);
    try { xA4WeekAfter(); } catch (e) { }
    return r;
  };

  function xA4WeekAfter() {
    const L = LEAGUE; if (!L) return;
    if (GSET.x94wear) {
      for (const team of L.teams) {
        for (const p of team.roster) {
          if (p.inj || p.onIR) continue;
          let w = p.wear || 0;
          if (p.onPS) { p.wear = Math.max(0, Math.round(w - 6)); continue; }
          if (p.rest) { p.wear = Math.max(0, Math.round(w - 22)); p.rest = 0; continue; }
          w += (XA4_WEAR[p.pos] || 4) + (p.age >= 30 ? 2 : 0) + rint(-1, 2);
          p.wear = clamp(Math.round(w), 0, 100);
        }
      }
    }
    if (GSET.x94meters) {
      for (const team of L.teams) for (const p of team.roster) {
        if (p.x94pat == null) continue;
        p.x94pat = Math.min(100, p.x94pat + 20);
        if (p.x94cool && p.x94cool !== L.season + '-' + L.week) p.x94cool = null;
      }
    }
    saveLeague();
  }

  // ================= FREE AGENT FRENZY =================
  function xA4FrenzyHtml() {
    if (!GSET.x94frenzy) return '';
    const L = LEAGUE; if (!L || L.phase !== 'fa' || !L.fa || !L.fa.length) return '';
    const day = clamp((L.faDay | 0) + 1, 1, 3);
    const top = L.fa.slice().sort((a, b) => b.ovr - a.ovr).slice(0, 5);
    const t = (typeof userTeam === 'function' ? userTeam() : null) || L.teams[L.user];
    const askOf = p => { try { return askFor(p, t, 'fa').aav; } catch (e) { return 0; } };
    const rows = top.map(p => `<div class="fa-row"><span>${p.pos} ${esc(p.fn)} ${esc(p.ln)}</span><span>${p.ovr} OVR · ${money(askOf(p))}${p.userBid ? ' · YOUR BID' : ''}</span></div>`).join('');
    const can = day < 3;
    return `<div class="x94frenzy"><h3>FREE AGENT FRENZY · ROUND ${day} OF 3</h3>
      <p class="small muted">Every round the whole league makes its pitches at once. Place your offers, then run the round. Players you miss may sign elsewhere immediately.</p>
      ${rows}${can ? `<div class="center" style="margin-top:6px"><button class="btn sm" data-act="xA4Round">RUN BIDDING ROUND ▶</button></div>` : '<p class="small" style="color:#ffd67a">Final round. Advance the day to start the season.</p>'}</div>`;
  }

  const _xA4FA = Hub.r_fa;
  Hub.r_fa = function () {
    const h = _xA4FA.apply(this, arguments);
    try {
      const panel = xA4FrenzyHtml();
      if (panel && h.indexOf('<div class="filters">') >= 0) return h.replace('<div class="filters">', panel + '<div class="filters">');
    } catch (e) { }
    return h;
  };

  function xA4Round() {
    const L = LEAGUE;
    if (!L || L.phase !== 'fa') return toast('Bidding rounds run during free agency.', true);
    if ((L.faDay | 0) >= 2) return toast('This is the final day. Advance to start the season.', true);
    ensureBids();
    const res = resolveFA(0.4) || [];
    const signed = res.filter(x => x && (x.out === 'won' || x.out === 'lost')).length;
    const lost = res.filter(x => x && x.out === 'lost').length;
    L.faDay = (L.faDay | 0) + 1;
    L.news.unshift(`FREE AGENCY ROUND ${L.faDay + 1}: ${signed} players signed around the league.`);
    saveLeague(); try { Hub.render(); } catch (e) { }
    toast(`Bidding round complete. ${signed} signed${lost ? `, ${lost} slipped away` : ''}.`);
  }

  // ================= CAMP POSITION BATTLES =================
  const XA4_BPOS = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S'];

  function xA4BattlePairs(t) {
    if (!t || !t.roster) return [];
    t.x94battle = t.x94battle || {};
    const key = (typeof x12CampKey === 'function') ? x12CampKey() : 0;
    const out = [];
    for (const pos of XA4_BPOS) {
      let d = [];
      try { d = depth(t, pos) || []; } catch (e) { d = []; }
      const ok = d.filter(p => !p.onPS && !p.onIR && !p.inj);
      if (ok.length < 2) continue;
      const a = ok[0], b = ok[1];
      if (Math.abs(a.ovr - b.ovr) > 6) continue;
      if (t.x94battle[pos] === key) continue;
      out.push({ pos, a, b, key });
    }
    return out;
  }

  function xA4BattleHtml(t) {
    if (!GSET.x94battles) return '';
    const pairs = xA4BattlePairs(t); if (!pairs.length) return '';
    const rows = pairs.slice(0, 4).map(x => `<div class="fa-row"><span>${x.pos}: ${esc(x.a.fn)} ${esc(x.a.ln)} (${x.a.ovr}) vs ${esc(x.b.fn)} ${esc(x.b.ln)} (${x.b.ovr})</span><button class="btn xs" data-act="xA4Battle" data-pos="${x.pos}">RUN IT ▶</button></div>`).join('');
    return `<div class="x94battle"><h3>POSITION BATTLES</h3><p class="small muted">Two close starters, one rep. The winner earns a practice bump and the locker room takes notice.</p>${rows}</div>`;
  }

  const _xA4Camp = x12CampModal;
  x12CampModal = function () {
    const r = _xA4Camp.apply(this, arguments);
    try {
      if (!GSET.x94battles) return r;
      if (typeof x12CampOpen === 'function' && !x12CampOpen()) return r;
      const t = userTeam(); if (!t) return r;
      const html = xA4BattleHtml(t); if (!html) return r;
      const m = $('#modal'); if (!m) return r;
      const btn = m.querySelector('.center [data-act="x12CampEnd"]');
      if (btn && btn.parentElement) btn.parentElement.insertAdjacentHTML('beforebegin', html);
    } catch (e) { }
    return r;
  };

  function xA4Battle(pos) {
    const t = userTeam(); if (!t) return;
    const pair = xA4BattlePairs(t).find(x => x.pos === pos); if (!pair) return;
    const { a, b, key } = pair;
    const sa = a.ovr + rnd() * 12, sb = b.ovr + rnd() * 12;
    const win = sa >= sb ? a : b, lose = sa >= sb ? b : a;
    let raised = false;
    try {
      const keys = ['spd', 'acc', 'str', 'agi', 'cth', 'prs', 'cov', 'tkl'];
      for (const k of keys) {
        if (typeof spCanRaise === 'function' && spCanRaise(win, k)) { win.a[k] = (win.a[k] || 0) + 1; raised = true; break; }
      }
      if (raised) win.ovr = calcOvr(win.pos, win.a);
    } catch (e) { }
    ensureMor(win); ensureMor(lose);
    win.mor = Math.min(100, win.mor + 6); lose.mor = Math.max(0, lose.mor - 4);
    t.x94battle[pos] = key;
    const line = `CAMP BATTLE: ${win.pos} ${win.fn} ${win.ln} won the rep over ${lose.fn} ${lose.ln}${raised ? ' and earned a practice bump' : ''}.`;
    LEAGUE.news.unshift(line);
    saveLeague();
    toast(line);
    x12CampModal();
  }

  // ================= DRAFT TICKER =================
  function xA4TickerHtml(L) {
    const D = L && L.draft; if (!D || !D.log || !D.log.length) return '';
    const items = D.log.slice(0, 6).map(x => `<span class="tk">${esc(String(x && x.txt != null ? x.txt : x).replace(/^R\d+ #\d+ [A-Z]+: /, ''))}</span>`).join('');
    return `<div class="x94ticker"><span class="lbl">THE PICK IS IN</span>${items}</div>`;
  }

  const _xA4Scout = Hub.r_scout;
  Hub.r_scout = function () {
    const h = _xA4Scout.apply(this, arguments);
    try {
      const tk = xA4TickerHtml(LEAGUE);
      if (tk && h.indexOf('<div class="onclock">') >= 0) return h.replace('<div class="onclock">', tk + '<div class="onclock">');
    } catch (e) { }
    return h;
  };

  // ================= COMMISSIONER TOGGLES =================
  function xA4Comm(W) {
    if (!W) return null;
    if (!W.comm) W.comm = { inj: 1, nil: 1, portal: 1 };
    for (const k of ['inj', 'nil', 'portal']) if (W.comm[k] == null) W.comm[k] = 1;
    return W.comm;
  }

  const _xA4League = x44LeagueHtml;
  x44LeagueHtml = function (W) {
    let h = _xA4League.apply(this, arguments);
    try {
      const c = xA4Comm(W); if (!c || !h) return h;
      const rows = [
        ['inj', 'INJURIES', 'College games can injure players.'],
        ['nil', 'NIL OFFERS', 'Your program can pitch NIL money.'],
        ['portal', 'TRANSFER PORTAL', 'Players can enter and be signed.'],
      ].map(([k, n, d]) => `<div class="fa-row"><span>${n}<br><small class="muted">${d}</small></span><button class="btn xs" data-act="xA4Comm" data-k="${k}" data-v="${c[k] ? 0 : 1}">${c[k] ? 'ON' : 'OFF'}</button></div>`).join('');
      const panel = `<div class="panel x94comm"><h3>COMMISSIONER RULES</h3>${rows}</div>`;
      const i = h.indexOf('<div class="panel"><h3>YOUR SCHOOL</h3>');
      if (i >= 0) h = h.slice(0, i) + panel + h.slice(i);
    } catch (e) { }
    return h;
  };

  function xA4CommToggle(d) {
    const W = (typeof X30UI !== 'undefined' && X30UI) ? X30UI.W : null;
    if (!W) return toast('Start a college dynasty to set commissioner rules.', true);
    const c = xA4Comm(W); if (!c) return;
    const k = d.k; if (k !== 'inj' && k !== 'nil' && k !== 'portal') return;
    c[k] = +d.v ? 1 : 0;
    if (k === 'portal') {
      if (!c.portal) W.portal = { list: [], extra: [], out: [], signed: 0, tried: {}, closed: 1 };
      else delete W.portal;
    }
    try { x30Save(); if (typeof x30Render === 'function') x30Render(); } catch (e) { }
    toast(k === 'inj' ? (c.inj ? 'Injuries are back on.' : 'Injuries are off for college games.') : k === 'nil' ? (c.nil ? 'NIL offers are back on.' : 'NIL offers are off.') : (c.portal ? 'The transfer portal is open.' : 'The transfer portal is closed.'));
  }

  const _xA4Portal = x33PortalInit;
  x33PortalInit = function (W) {
    try {
      if (W && W.comm && W.comm.portal === 0) {
        if (!W.portal) W.portal = { list: [], extra: [], out: [], signed: 0, tried: {}, closed: 1 };
        return;
      }
    } catch (e) { }
    return _xA4Portal.apply(this, arguments);
  };

  const _xA4Nil = x44NilModal;
  x44NilModal = function (W, id) {
    try { if (W && W.comm && W.comm.nil === 0) return toast('The commissioner has turned off NIL offers.', true); } catch (e) { }
    return _xA4Nil.apply(this, arguments);
  };

  // ================= CLICK ROUTER =================
  document.addEventListener('click', function (ev) {
    let el = null;
    try { el = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null; } catch (e) { }
    if (!el) return;
    const d = el.dataset, a = d.act;
    if (a === 'xA4Rest') {
      ev.stopPropagation(); ev.preventDefault();
      const f = findPlayer(+d.id); if (!f || !f.p) return;
      f.p.rest = f.p.rest ? 0 : 1;
      saveLeague();
      toast(f.p.rest ? `${f.p.fn} ${f.p.ln} will rest this week.` : `${f.p.fn} ${f.p.ln} is back in the rotation.`);
      playerModal(+d.id);
    } else if (a === 'xA4Round') {
      ev.stopPropagation(); ev.preventDefault(); xA4Round();
    } else if (a === 'xA4Battle') {
      ev.stopPropagation(); ev.preventDefault(); xA4Battle(d.pos);
    } else if (a === 'xA4Comm') {
      ev.stopPropagation(); ev.preventDefault(); xA4CommToggle(d);
    }
  }, true);

  // expose for tests
  window.xA4Tag = xA4Tag;
  window.xA4Pat = xA4Pat;
  window.xA4WeekAfter = xA4WeekAfter;
  window.xA4BattlePairs = xA4BattlePairs;
  window.xA4BattleHtml = xA4BattleHtml;
  window.xA4Comm = xA4Comm;
  window.xA4FrenzyHtml = xA4FrenzyHtml;
  window.xA4TickerHtml = xA4TickerHtml;
  window.xA4Round = xA4Round;
})();
