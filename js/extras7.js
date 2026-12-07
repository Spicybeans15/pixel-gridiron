// =====================================================================
// extras7.js — player traits for every position, a starting lineup
//   editor with auto-optimize, an inbox, a draft class strength pick
//   each season, and contract incentives that unlock a SUPERMAX deal.
//   (age regression, fewer injuries and better O-line blocking live in
//   league.js / engine.js / features.js)
// =====================================================================

const x7L = () => window.LEAGUE;
const x7Save = () => { try { saveLeague(); } catch (e) { } };
const x7Name = p => `${p.fn} ${p.ln}`;
const x7Wk = () => { const L = x7L(); return L.phase === 'regular' ? 'WK ' + L.week : L.phase === 'playoffs' ? 'PLAYOFFS' : 'OFFSEASON'; };
const x7ModalOn = () => { const m = $('#modal'); return m && m.classList.contains('on'); };

// ---------------------------------------------------------------------
// 1. TRAITS
// a: flat attribute boosts in games you play · run: extra run blocking
// hold: extra seconds of pass protection · hawk: interception chance x
// sec: his own fumble chance x · force: fumbles he causes x
// ---------------------------------------------------------------------
const X7_TR = {
  gun: { n: 'GUNSLINGER', pos: 'QB', d: 'Huge arm. Throws a faster, longer ball.', a: { thp: 5 } },
  gen: { n: 'FIELD GENERAL', pos: 'QB', d: 'Reads defenses before the snap. Smarter and more accurate.', a: { awr: 6, tha: 2 } },
  scr: { n: 'SCRAMBLER', pos: 'QB', d: 'Dangerous with his legs when the pocket breaks down.', a: { spd: 5, agi: 4 } },
  poc: { n: 'POCKET PASSER', pos: 'QB', d: 'Pinpoint accuracy from a clean pocket.', a: { tha: 4, awr: 2 } },
  elu: { n: 'ELUSIVE', pos: 'RB', d: 'Makes defenders miss in space.', a: { agi: 6, spd: 1 } },
  pow: { n: 'POWER BACK', pos: 'RB', d: 'Runs through arm tackles.', a: { str: 6 } },
  sec: { n: 'BALL SECURITY', pos: ['RB', 'WR'], d: 'Almost never fumbles.', sec: 0.35 },
  rcv: { n: 'RECEIVING BACK', pos: 'RB', d: 'A real weapon out of the backfield.', a: { cth: 6 } },
  dep: { n: 'DEEP THREAT', pos: 'WR', d: 'Takes the top off a defense.', a: { spd: 5 } },
  hnd: { n: 'SURE HANDS', pos: ['WR', 'TE'], d: 'Catches everything thrown his way.', a: { cth: 6 }, sec: 0.7 },
  rte: { n: 'ROUTE RUNNER', pos: 'WR', d: 'Crisp breaks create separation.', a: { agi: 5, awr: 2 } },
  con: { n: 'CONTESTED CATCH', pos: ['WR', 'TE'], d: 'Wins 50/50 balls.', a: { str: 4, cth: 2 } },
  val: { n: 'SAFETY VALVE', pos: 'TE', d: "His QB's best friend on third down.", a: { cth: 4, awr: 3 } },
  bte: { n: 'BLOCKING TE', pos: 'TE', d: 'An extra lineman in the run game.', a: { blk: 7 }, run: 2 },
  sea: { n: 'SEAM STRETCHER', pos: 'TE', d: 'Too fast for linebackers.', a: { spd: 5 } },
  grd: { n: 'ROAD GRADER', pos: 'OL', d: 'Drives defenders off the ball on runs.', run: 6 },
  pro: { n: 'PASS PRO', pos: 'OL', d: 'Keeps the pocket clean much longer.', hold: 0.45 },
  anc: { n: 'ANCHOR', pos: 'OL', d: "Won't get bull-rushed.", a: { str: 4, blk: 2 }, hold: 0.15 },
  rsh: { n: 'PASS RUSHER', pos: 'DL', d: 'Lives in the backfield.', a: { prs: 6 } },
  stf: { n: 'RUN STUFFER', pos: 'DL', d: 'Clogs every running lane.', a: { str: 3, tck: 4 } },
  stp: { n: 'STRIP SACKER', pos: ['DL', 'LB'], d: 'Goes for the ball, not just the man.', a: { prs: 2 }, force: 1.9 },
  rst: { n: 'RUN STOPPER', pos: 'LB', d: 'Sure tackler between the tackles.', a: { tck: 6 } },
  clb: { n: 'COVERAGE LB', pos: 'LB', d: 'Can run with tight ends and backs.', a: { cov: 6 }, hawk: 1.15 },
  blz: { n: 'BLITZER', pos: 'LB', d: 'Times the snap and gets home.', a: { prs: 6 } },
  hwk: { n: 'BALL HAWK', pos: ['CB', 'S'], d: 'Much more likely to pick off passes.', a: { awr: 2 }, hawk: 1.45 },
  shd: { n: 'SHUTDOWN', pos: 'CB', d: 'Erases his man from the game plan.', a: { cov: 6 } },
  prc: { n: 'PRESS CORNER', pos: 'CB', d: 'Jams receivers at the line.', a: { str: 5, cov: 2 } },
  hit: { n: 'HARD HITTER', pos: ['CB', 'S'], d: 'Big hits jar the ball loose.', a: { tck: 4 }, force: 1.6 },
  enf: { n: 'ENFORCER', pos: 'S', d: 'Intimidating in run support.', a: { tck: 5, str: 2 }, force: 1.3 },
  ctf: { n: 'CENTER FIELDER', pos: 'S', d: 'Covers sideline to sideline.', a: { cov: 3, spd: 3 }, hawk: 1.2 },
  leg: { n: 'BIG LEG', pos: ['K', 'P'], d: 'Range for days.', a: { kpw: 7 } },
  ice: { n: 'ICE VEINS', pos: 'K', d: 'Never misses when it matters.', a: { kac: 6 } },
  cof: { n: 'COFFIN CORNER', pos: 'P', d: 'Pins teams deep with touch and placement.', a: { kac: 6 } },
};
function x7TraitsFor(pos) { return Object.keys(X7_TR).filter(k => { const p = X7_TR[k].pos; return Array.isArray(p) ? p.includes(pos) : p === pos; }); }
function x7Give(p) {
  if (!p || p.tr !== undefined) return p;
  const opts = x7TraitsFor(p.pos), o = p.ovr || 60;
  p.tr = [];
  if (opts.length && rnd() < clamp(0.3 + (o - 60) * 0.012, 0.22, 0.75)) {
    p.tr.push(pick(opts));
    if (o >= 85 && rnd() < 0.25) { const left = opts.filter(k => k !== p.tr[0]); if (left.length) p.tr.push(pick(left)); }
  }
  return p;
}
function x7Tr(p) { return (p && p.tr) || []; }
function x7TrBadges(p, big) {
  return x7Tr(p).map(k => X7_TR[k] ? `<span class="badge x7t${big ? ' big' : ''}" title="${esc(X7_TR[k].d)}">${X7_TR[k].n}</span>` : '').join(' ');
}
const _x7MakePlayer = makePlayer;
makePlayer = function () { return x7Give(_x7MakePlayer.apply(this, arguments)); };
function x7EnsureTraits() {
  const L = x7L(); if (!L || L.xTrV) return;
  for (const t of L.teams) for (const p of t.roster.concat(psOf(t), t.ir || [])) x7Give(p);
  for (const p of L.fa || []) x7Give(p);
  for (const p of L.draftClass || []) x7Give(p);
  L.xTrV = 1;
}

// game hooks
const _x7A = A;
A = function (e, k) {
  let v = _x7A(e, k);
  const tr = e && e.p && e.p.tr;
  if (tr && tr.length) for (const t of tr) {
    const d = X7_TR[t]; if (!d) continue;
    if (d.a && d.a[k]) v += d.a[k];
    if (d.run && k === 'blk' && typeof M !== 'undefined' && M.play && M.play.isRun) v += d.run;
  }
  return v;
};
x7Blk = function (b) { let s = 0; for (const t of x7Tr(b && b.p)) if (X7_TR[t] && X7_TR[t].hold) s += X7_TR[t].hold; return s; };
x7Hawk = function (e) { let m = 1; for (const t of x7Tr(e && e.p)) if (X7_TR[t] && X7_TR[t].hawk) m *= X7_TR[t].hawk; return m; };
x7Fum = function (c, d) {
  let m = 1;
  for (const t of x7Tr(c && c.p)) if (X7_TR[t] && X7_TR[t].sec) m *= X7_TR[t].sec;
  for (const t of x7Tr(d && d.p)) if (X7_TR[t] && X7_TR[t].force) m *= X7_TR[t].force;
  return m;
};

// ---------------------------------------------------------------------
// 2. STARTING LINEUP (manual depth chart + auto-optimize)
// ---------------------------------------------------------------------
function x7Order(t, pos) {
  const ids = (t.xDepth && t.xDepth[pos]) || [];
  const at = p => { const i = ids.indexOf(p.id); return i < 0 ? 1000 + (100 - p.ovr) : i; };
  return t.roster.filter(p => p.pos === pos).sort((a, b) => at(a) - at(b) || b.ovr - a.ovr);
}
function x7Manual(t) { const L = x7L(); return L && t && t.id === L.user && t.xAuto === false && t.xDepth; }
const _x7Depth = depth;
depth = function (team, pos) {
  if (!x7Manual(team)) return _x7Depth(team, pos);
  const all = x7Order(team, pos);
  const ok = all.filter(p => !p.inj);
  if (ok.length === all.length) return all;
  return ok.length >= (STARTERS[pos] || 1) ? ok : ok.concat(all.filter(p => p.inj));
};
function x7Optimize(t) {
  t.xDepth = {};
  for (const pos of POS_LIST) t.xDepth[pos] = t.roster.filter(p => p.pos === pos).sort((a, b) => (a.inj ? 1 : 0) - (b.inj ? 1 : 0) || b.ovr - a.ovr).map(p => p.id);
}
function x7Lineup(pos) {
  const t = userTeam();
  if (!t.xDepth) x7Optimize(t);
  const auto = t.xAuto !== false;
  const list = auto ? t.roster.filter(p => p.pos === pos).sort((a, b) => b.ovr - a.ovr) : x7Order(t, pos);
  return { t, auto, list };
}
function x7LineupHtml() {
  const t = userTeam(), auto = t.xAuto !== false;
  const groups = POS_LIST.map(pos => {
    const { list } = x7Lineup(pos), n = STARTERS[pos] || 1;
    const healthyStarters = depth(t, pos).slice(0, n);
    const rows = list.map((p, i) => {
      const st = i < n, plays = healthyStarters.includes(p);
      return `<tr class="${st ? 'x7st' : 'x7bn'}"><td class="x7slot">${st ? (pos + (n > 1 ? i + 1 : '')) : 'BENCH'}</td>
        <td class="link" data-act="player" data-id="${p.id}">#${p.num} ${esc(x7Name(p))}${injBadge(p)} ${x7TrBadges(p)}</td>
        <td>${p.age}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td>
        <td class="small">${st && !plays ? '<span class="neg">INJURED · BACKUP STARTS</span>' : !st && plays ? '<span class="pos">STARTING (INJURY FILL-IN)</span>' : st ? 'STARTER' : ''}</td>
        <td class="x7mv"><button class="btn xs" data-act="x7Mv" data-pos="${pos}" data-id="${p.id}" data-d="-1" ${i === 0 ? 'disabled' : ''}>▲</button><button class="btn xs" data-act="x7Mv" data-pos="${pos}" data-id="${p.id}" data-d="1" ${i === list.length - 1 ? 'disabled' : ''}>▼</button>${!st ? `<button class="btn xs" data-act="x7Start" data-pos="${pos}" data-id="${p.id}">START</button>` : ''}</td></tr>`;
    }).join('');
    return `<div class="panel x7grp"><h3>${pos} <small class="muted">${n} starter${n > 1 ? 's' : ''} · ${list.length} on roster</small></h3>${list.length ? `<table class="tbl">${rows}</table>` : '<p class="small neg">Nobody at this position.</p>'}</div>`;
  }).join('');
  return `<div class="panel x7lhead"><div><h3>STARTING LINEUP</h3>
      <p class="small muted">${auto ? 'AUTO-OPTIMIZE is ON: your highest-rated healthy players start every week. Move anyone to take control yourself.' : 'You are setting the lineup. Injured starters are skipped automatically and the next man up plays.'}</p></div>
      <div class="x7lbtns"><button class="btn ${auto ? 'on' : ''}" data-act="x7Auto">AUTO-OPTIMIZE: ${auto ? 'ON' : 'OFF'}</button><button class="btn" data-act="x7Opt">OPTIMIZE NOW</button></div></div>
    <div class="x7grid">${groups}</div>`;
}
function x7Move(pos, id, d) {
  const t = userTeam();
  if (t.xAuto !== false) { x7Optimize(t); t.xAuto = false; }
  const ids = x7Order(t, pos).map(p => p.id), i = ids.indexOf(id), j = i + d;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  t.xDepth[pos] = ids;
  x7Save(); Hub.render();
}
function x7MakeStarter(pos, id) {
  const t = userTeam();
  if (t.xAuto !== false) { x7Optimize(t); t.xAuto = false; }
  const ids = x7Order(t, pos).map(p => p.id).filter(x => x !== id), n = STARTERS[pos] || 1;
  ids.splice(n - 1, 0, id);
  t.xDepth[pos] = ids;
  const p = t.roster.find(x => x.id === id), out = t.roster.find(x => x.id === ids[n]);
  if (p) toast(`${x7Name(p)} is now a starter${out ? `. ${x7Name(out)} goes to the bench` : ''}.`);
  x7Save(); Hub.render();
}

// ---------------------------------------------------------------------
// 3. INBOX
// ---------------------------------------------------------------------
function x7Inbox() { const L = x7L(); L.xInbox = L.xInbox || []; L.xInK = L.xInK || []; return L.xInbox; }
function x7Mail(key, from, subj, body, acts, prio) {
  const L = x7L(); if (!L) return null;
  const box = x7Inbox();
  if (key && L.xInK.includes(key)) return null;
  if (key) { L.xInK.push(key); if (L.xInK.length > 400) L.xInK.splice(0, L.xInK.length - 400); }
  const m = { id: (L.xInId = (L.xInId || 0) + 1), s: L.season, wk: x7Wk(), from, subj, body, acts: acts || [], read: false, prio: prio || 0 };
  box.unshift(m);
  if (box.length > 70) box.length = 70;
  return m;
}
function x7Unread() { return x7Inbox().filter(m => !m.read).length; }
function x7ScanInbox() {
  const L = x7L(), u = userTeam(); if (!L || !u) return;
  if (!L.xInWelcome) {
    L.xInWelcome = 1;
    x7Mail('welcome', 'FRONT OFFICE', 'Welcome to your inbox', 'Important news lands here: contract talks, injuries, trade calls, incentive bonuses and draft updates. The number on the INBOX tab shows unread messages.');
  }
  const pl = u.roster.concat(psOf(u), u.ir || []);
  // extension interest
  if ((L.phase === 'regular' && L.week >= 6) || L.phase === 'resign') for (const p of u.roster) {
    if (!p.contract || p.contract.yrs !== 1 || p.ext || p.noNeg || p.ovr < 70) continue;
    ensureMor(p);
    const keen = p.mor >= 60;
    x7Mail(`ext-${p.id}-${L.season}`, `AGENT OF ${x7Name(p).toUpperCase()}`, `${p.pos} ${x7Name(p)} ${keen ? 'wants an extension' : 'is open to talks'}`,
      `${x7Name(p)} (${p.ovr} OVR, age ${p.age}) is in the last year of his deal. ${keen ? "He likes it here and would love to get something done before free agency." : "He isn't thrilled right now, but he'll listen to a strong offer."} Market value: ${money(marketValue(p, L.cap))}/yr.`,
      [{ l: 'NEGOTIATE', act: 'negotiate', id: p.id, kind: 'ext' }, { l: 'VIEW PLAYER', act: 'player', id: p.id }], p.ovr >= 80 ? 2 : 1);
  }
  // trade requests
  for (const p of u.roster) if (p.tradeReq && !p.tradeReq.denied)
    x7Mail(`treq-${p.id}-${p.tradeReq.season}-${p.tradeReq.week}`, x7Name(p).toUpperCase(), `${p.pos} ${x7Name(p)} has requested a trade`, `"${p.tradeReq.reason || "I need a fresh start."}" Meet with him from his player card, or shop him in the Trade Hub.`, [{ l: 'VIEW PLAYER', act: 'player', id: p.id }, { l: 'TRADE HUB', act: 'tab', tab: 'trade' }], 2);
  // injuries
  for (const p of pl) if (p.inj && (p.inj.wk >= 2 || injOut(p)))
    x7Mail(`inj-${p.id}-${L.season}-${p.inj.type}`, 'TEAM DOCTOR', `${p.pos} ${x7Name(p)}: ${p.inj.type}`, `${x7Name(p)} is ${injLabel(p).toLowerCase()}.${p.inj.wk >= IR_MIN ? ' You can place him on injured reserve to free a roster spot.' : ''}`, [{ l: 'VIEW PLAYER', act: 'player', id: p.id }, { l: 'LINEUP', act: 'x7Lineup' }], p.ovr >= 75 ? 1 : 0);
  // trade calls
  const inc = (L.incoming || []).length;
  if (inc && typeof tradeWindowOpen === 'function' && tradeWindowOpen())
    x7Mail(`tro-${L.season}-${L.phase}-${L.week}`, 'LEAGUE OFFICE', `${inc} trade offer${inc > 1 ? 's' : ''} for your players`, 'Other GMs have called about your players. Offers expire when the week ends.', [{ l: 'TRADE HUB', act: 'tab', tab: 'trade' }], 1);
  // incentive check-in at midseason
  if (L.phase === 'regular' && L.week >= 9 && !L.xInK.includes(`incp-${L.season}`)) {
    const lines = pl.filter(p => p.contract && p.contract.inc && p.contract.incEv !== L.season).map(p => {
      const r = x7IncRes(p, p.contract); return `${p.pos} ${x7Name(p)} ${r.filter(x => x.ok).length}/${r.length}`;
    });
    if (lines.length) x7Mail(`incp-${L.season}`, 'CAP MANAGER', 'Midseason incentive report', `Incentives locked in so far: ${lines.join(' · ')}. Anyone who hits all of his can claim his SUPERMAX after the season. Open a player card to see each target.`, [{ l: 'ROSTER', act: 'tab', tab: 'roster' }]);
  }
}
function x7InboxHtml() {
  const box = x7Inbox();
  const html = `<div class="panel x7inhead"><h3>INBOX <small class="muted">${box.length} message${box.length === 1 ? '' : 's'}</small></h3>
      ${box.length ? '<button class="btn xs" data-act="x7Clear">DELETE READ</button>' : ''}</div>
    ${box.length ? box.map(m => `<div class="panel x7msg ${m.read ? '' : 'unread'} ${m.prio >= 2 ? 'hot' : ''}">
      <div class="x7mh"><b>${esc(m.subj)}</b><small class="muted">${esc(m.from)} · ${m.s} ${esc(m.wk)}</small></div>
      <p class="small">${esc(m.body)}</p>
      <div class="x7ma">${m.done ? `<span class="badge g">${esc(m.done)}</span>` : m.acts.map(a => `<button class="btn xs ${a.hot ? 'on' : ''}" data-act="${a.act}" ${a.id != null ? `data-id="${a.id}"` : ''} ${a.kind ? `data-kind="${a.kind}"` : ''} ${a.tab ? `data-tab="${a.tab}"` : ''} ${a.y != null ? `data-y="${a.y}"` : ''} data-mid="${m.id}">${a.l}</button>`).join('')}
        <button class="btn xs x7del" data-act="x7Del" data-mid="${m.id}">✕</button></div></div>`).join('') : '<div class="panel"><p class="muted">No messages.</p></div>'}`;
  box.forEach(m => m.read = true);
  return html;
}
Hub.r_inbox = function () { return x7InboxHtml(); };

// ---------------------------------------------------------------------
// 4. DRAFT CLASS STRENGTH
// ---------------------------------------------------------------------
const X7_STR = {
  weak: { n: 'WEAK', d: 'Thin at the top. Few starters, fewer stars.', o: -4, p: -4, c: '#ff5a6a' },
  normal: { n: 'NORMAL', d: 'A typical class: a handful of stars and solid depth.', o: 0, p: 0, c: '#ffd000' },
  strong: { n: 'STRONG', d: 'Deep with starters and more high-ceiling picks.', o: 3, p: 3, c: '#62ff8a' },
  gen: { n: 'GENERATIONAL', d: 'Loaded. Several once-in-a-decade talents at the top.', o: 4, p: 5, c: '#c48cff' },
};
function x7ClassStr() { const L = x7L(), c = L && L.draftClass; return c && c.length && c[0].sc ? c[0].sc.str || null : null; }
function x7ApplyStr(k) {
  const L = x7L(), cls = L.draftClass, S = X7_STR[k]; if (!cls || !S) return;
  if (cls.some(p => p.sc && p.sc.str)) return;
  for (const p of cls) {
    if (S.o) {
      const w = OVR_W[p.pos];
      for (const a in w) p.a[a] = clamp(p.a[a] + S.o + rint(-1, 1), 25, 99);
      const old = p.ovr; p.ovr = calcOvr(p.pos, p.a);
      p.pot = clamp(p.pot + (p.ovr - old) + S.p - S.o + rint(-1, 1), p.ovr, 99);
    } else if (S.p) p.pot = clamp(p.pot + S.p, p.ovr, 99);
  }
  if (k === 'gen') {
    const n = rint(4, 6), pool = ['QB', 'QB', 'RB', 'WR', 'WR', 'TE', 'OL', 'DL', 'DL', 'LB', 'CB', 'S'];
    cls.sort((a, b) => draftValue(a) - draftValue(b)).splice(0, n);
    for (let i = 0; i < n; i++) {
      const pos = pick(pool), p = makePlayer(pos, 79 + rnd() * 5, rint(21, 22)), b = BODY[pos];
      p.exp = 0; p.rookie = true; p.pot = clamp(p.ovr + rint(12, 18), 95, 99); p.x7Gen = true;
      p.sc = { lv: 0, n: gauss(), np: gauss(), star: false, college: pick(COLLEGES), ht: b[0] + rint(-2, 2), wt: b[1] + rint(-14, 14), forty: round2(clamp(4.24 + (99 - p.a.spd) * 0.019 + gauss() * 0.03, 4.22, 5.5)) };
      cls.push(p);
    }
  }
  for (const p of cls) { p.sc.str = k; if (p.sc.lv < 3) p.sc.cv = draftValue(p) + gauss() * 4; else p.sc.cv = draftValue(p); }
  cls.sort((a, b) => b.sc.cv - a.sc.cv);
  cls.forEach((p, i) => { p.sc.rank = i + 1; p.sc.proj = Math.min(DRAFT_ROUNDS, Math.ceil((i + 1) / 32)); });
  window._x7Ask = false;
  const yr = L.season + 1;
  x7Mail(`dstr-${L.season}-${L.phase}`, 'SCOUTING DEPARTMENT', `${yr} draft class: ${S.n}`, `${S.d}${k === 'gen' ? ' Our scouts are already buzzing about the names at the top of the board.' : ''} Spend your scouting points on the Scouting tab.`, [{ l: 'SCOUTING', act: 'tab', tab: 'scout' }]);
}
function x7DraftModal() {
  window._x7Ask = true;
  modal(`<div id="x7draft"><h2>UPCOMING DRAFT CLASS</h2>
    <p class="small">How strong should next year's draft class be? Stronger classes have better players at every pick, for you and for every other team. If you close this without picking, it's random.</p>
    <div class="x7dgrid">${Object.entries(X7_STR).map(([k, s]) => `<button class="x7dbtn" data-act="x7Draft" data-k="${k}" style="--c:${s.c}"><b>${s.n}</b><small>${s.d}</small></button>`).join('')}</div>
    <div class="center"><button class="btn" data-act="x7Draft" data-k="random">SURPRISE ME (RANDOM)</button></div></div>`);
}
function x7RandStr() { const r = rnd(); return r < 0.22 ? 'weak' : r < 0.67 ? 'normal' : r < 0.93 ? 'strong' : 'gen'; }
function x7PickStr(k, auto) {
  if (k === 'random') k = x7RandStr();
  x7ApplyStr(k); x7Save();
  if (!auto) closeModal();
  toast(`Draft class set: ${X7_STR[k].n}${auto ? ' (random)' : ''}.`);
  Hub.render();
}

// ---------------------------------------------------------------------
// 5. CONTRACT INCENTIVES + SUPERMAX
// ---------------------------------------------------------------------
const X7_INC = {
  QB: [['pyds', 3900, 'PASS YDS'], ['ptd', 32, 'PASS TD']],
  RB: [['rush', 1250, 'RUSH YDS'], ['rutd', 14, 'RUSH TD']],
  WR: [['ryds', 1100, 'REC YDS'], ['rec', 85, 'CATCHES'], ['rtd', 11, 'REC TD']],
  TE: [['ryds', 650, 'REC YDS'], ['rec', 60, 'CATCHES'], ['rtd', 7, 'REC TD']],
  DL: [['sack', 9, 'SACKS'], ['tkl', 55, 'TACKLES']],
  LB: [['tkl', 135, 'TACKLES'], ['sack', 4, 'SACKS']],
  CB: [['dint', 4, 'INTS'], ['tkl', 75, 'TACKLES']],
  S: [['dint', 3, 'INTS'], ['tkl', 100, 'TACKLES']],
  K: [['fgm', 8, 'FGS MADE']],
  OL: [], P: [],
};
function x7MakeInc(p, sal) {
  const L = x7L(), f = clamp(0.88 + (p.ovr - 70) * 0.012, 0.85, 1.12), inc = [];
  const opts = (X7_INC[p.pos] || []).slice();
  while (opts.length > 2) opts.splice(Math.floor(rnd() * opts.length), 1);
  for (const [k, n, l] of opts) { const v = n * f; inc.push({ k, n: v >= 100 ? Math.round(v / 25) * 25 : Math.max(1, Math.round(v)), l }); }
  inc.push(rnd() < 0.5 || inc.length < 2 ? { k: 'W', n: clamp(Math.round(8 + (p.ovr - 70) / 8), 8, 12), l: 'TEAM WINS' } : { k: 'PO', n: 1, l: 'MAKE PLAYOFFS' });
  if (inc.length < 3) inc.push({ k: 'PO', n: 1, l: 'MAKE PLAYOFFS' });
  if (inc.length < 3) inc.push({ k: 'W', n: clamp(Math.round(9 + (p.ovr - 70) / 8), 9, 12), l: 'TEAM WINS' });
  if (['OL', 'K', 'P'].includes(p.pos)) inc.push({ k: 'PW', n: 1, l: 'WIN A PLAYOFF GAME' });
  return inc.filter((x, i, a) => a.findIndex(y => y.k === x.k) === i);
}
function x7AttachInc(p, c) {
  const L = x7L(); if (!c || c.inc || c.smaxed || !p || p.ovr < 68) return;
  c.inc = x7MakeInc(p, c.sal);
  c.smax = round2(Math.max(c.sal + 3, Math.min(L.cap * 0.16, c.sal * 1.45 + 2)));
}
function x7IncRes(p, c) {
  const L = x7L(), s = p.stats || {}, t = userTeam();
  return (c.inc || []).map(i => {
    let cur, ok;
    if (i.k === 'W') { cur = t.w; ok = t.w >= i.n; }
    else if (i.k === 'PO') { const inPO = !!(L.playoffs && L.playoffs.seeds && L.playoffs.seeds.flat().includes(t.id)); cur = inPO ? 'YES' : L.phase === 'regular' ? 'TBD' : 'NO'; ok = inPO; }
    else if (i.k === 'PW') { const w = (L.poWins && L.poWins[t.id]) || 0; ok = w >= 1; cur = ok ? 'YES' : L.phase === 'resign' ? 'NO' : 'TBD'; }
    else { cur = s[i.k] || 0; ok = cur >= i.n; }
    return { lbl: i.k === 'PO' || i.k === 'PW' ? i.l : `${i.n.toLocaleString()} ${i.l}`, cur: typeof cur === 'number' ? `${cur.toLocaleString()}/${i.n.toLocaleString()}` : cur, ok };
  });
}
function x7IncHtml(p) {
  const L = x7L(), c = p.contract;
  let h = '';
  if (c && c.inc) {
    const r = x7IncRes(p, c), all = r.every(x => x.ok);
    h += `<div class="panel x7inc"><h3>CONTRACT INCENTIVES <small class="muted">${c.incEv === L.season ? 'GRADED' : L.season + ' SEASON'}</small></h3>
      ${r.map(x => `<div class="goal"><span>${esc(x.lbl)}</span><b class="${x.ok ? 'pos' : 'muted'}">${x.ok ? '✓ ' : ''}${esc(x.cur)}</b></div>`).join('')}
      <p class="small">Hit ALL of them and he's entitled to a <b class="o-elite">SUPERMAX</b> of <b>${money(c.smax)}/yr</b> for 5 years (set when he signed).${all && c.incEv !== L.season ? ' <b class="pos">On track right now!</b>' : ''}</p></div>`;
  }
  if (p.ext && p.ext.inc) h += `<p class="small muted">His extension includes incentives too: ${p.ext.inc.map(i => i.k === 'PO' || i.k === 'PW' ? i.l : `${i.n} ${i.l}`).join(', ')} · SUPERMAX ${money(p.ext.smax)}/yr.</p>`;
  if ((p.ext && p.ext.smaxed) || (c && c.smaxed)) h += '<p class="small"><span class="badge g">SUPERMAX</span> He earned and signed a supermax deal.</p>';
  return h;
}
function x7EvalInc() {
  const L = x7L(), u = userTeam(), miss = [];
  for (const p of u.roster.concat(psOf(u), u.ir || [])) {
    const c = p.contract; if (!c || !c.inc || c.incEv === L.season) continue;
    c.incEv = L.season;
    const r = x7IncRes(p, c), met = r.filter(x => x.ok).length;
    if (met === r.length) {
      p.x7Smax = { amt: c.smax, s: L.season };
      x7Mail(`smax-${p.id}-${L.season}`, `AGENT OF ${x7Name(p).toUpperCase()}`, `SUPERMAX: ${p.pos} ${x7Name(p)} hit every incentive`,
        `${x7Name(p)} cashed in all ${r.length} incentives this season (${r.map(x => x.lbl).join(', ')}). Under his contract he's entitled to a 5-year SUPERMAX at ${money(c.smax)}/yr, starting next season. Turning it down will crush his morale and could lead to a trade request.`,
        [{ l: `GIVE SUPERMAX ${money(c.smax)}/YR`, act: 'x7Smax', id: p.id, y: 1, hot: true }, { l: 'DECLINE', act: 'x7Smax', id: p.id, y: 0 }, { l: 'VIEW PLAYER', act: 'player', id: p.id }], 3);
    } else miss.push(`${p.pos} ${x7Name(p)} ${met}/${r.length}`);
  }
  if (miss.length) x7Mail(`incm-${L.season}`, 'CAP MANAGER', `${L.season} incentives: ${miss.length} player${miss.length > 1 ? 's' : ''} fell short`, `No supermax for: ${miss.join(' · ')}. Their incentives reset next season.`);
}
function x7Supermax(id, yes, mid) {
  const L = x7L(), f = findPlayer(id); if (!f || !f.t || f.t.id !== L.user) return;
  const p = f.p, o = p.x7Smax; if (!o) return toast('That offer has expired.', true);
  ensureMor(p);
  if (yes) {
    const c = makeContract(o.amt, 5, 0.8); c.smaxed = true;
    p.ext = c; p.noNeg = false; p.mor = Math.min(100, p.mor + 25);
    if (p.tradeReq && p.tradeReq.kind === 'money') delete p.tradeReq;
    L.news.unshift(`${userTeam().abbr} gave ${p.pos} ${x7Name(p)} a SUPERMAX: 5 yrs, ${money(c.sal)}/yr.`);
    try { x6Post('sign', `${x7Name(p)} got PAID. Supermax! Worth every penny.`, 1); } catch (e) { }
    toast(`${x7Name(p)} signed his supermax: 5 yrs / ${money(c.sal * 5)}.`);
  } else {
    p.mor = Math.max(0, p.mor - 28);
    if (!p.tradeReq && rnd() < 0.45) { p.tradeReq = { reason: 'You promised me a supermax if I hit my numbers. I did.', kind: 'money', season: L.season, week: L.week }; toast(`${x7Name(p)} is furious and has requested a trade.`, true); }
    else toast(`${x7Name(p)} is very unhappy you declined his supermax.`, true);
  }
  delete p.x7Smax;
  const m = x7Inbox().find(x => x.id === mid); if (m) m.done = yes ? 'SUPERMAX SIGNED' : 'DECLINED';
  x7Save(); Hub.render();
}

// contract hooks: new deals for your team carry incentives
const _x7Sign = signPlayer;
signPlayer = function (t, p, contract, silent) {
  const r = _x7Sign.apply(this, arguments);
  try { const L = x7L(); if (L && t && t.id === L.user && !(p.rookie && p.exp === 0)) x7AttachInc(p, contract); } catch (e) { }
  return r;
};
function x7EnsureInc() {
  const L = x7L(); if (!L) return;
  // extensions you agree to pick up incentives too
  for (const p of userTeam().roster.concat(psOf(userTeam()))) if (p.ext && !p.ext.inc && !p.ext.smaxed) x7AttachInc(p, p.ext);
  if (L.xIncV) return;
  L.xIncV = 1;
  const u = userTeam(); let n = 0;
  for (const p of u.roster) if (p.contract && p.ovr >= 75 && p.contract.yrs >= 1) { x7AttachInc(p, p.contract); if (p.contract.inc) n++; }
  if (n) x7Mail('inc-intro', 'CAP MANAGER', 'New: contract incentives & SUPERMAX deals', `${n} of your superstars now have season incentives in their contracts. If a player hits ALL of his incentives, he's entitled to a SUPERMAX extension at the amount set when he signed. Check any player card to track his progress. Every new contract you give a superstar (85+ OVR) comes with incentives.`, [{ l: 'ROSTER', act: 'tab', tab: 'roster' }], 1);
}

// season hooks
const _x7Adv = advancePlayoffRound;
advancePlayoffRound = function () {
  const L = x7L(), before = L.phase;
  const r = _x7Adv.apply(this, arguments);
  try { if (before === 'playoffs' && L.phase === 'resign') { x7EvalInc(); x7Save(); } } catch (e) { console.warn(e); }
  return r;
};
const _x7Roll = rolloverSeason;
rolloverSeason = function () {
  const L = x7L(), u = userTeam();
  const snap = u.roster.concat(psOf(u), u.ir || []).map(p => ({ p, ovr: p.ovr }));
  const r = _x7Roll.apply(this, arguments);
  try {
    const u2 = userTeam(), still = new Set(u2.roster.concat(psOf(u2), u2.ir || []));
    const decl = [], gone = [];
    for (const s of snap) {
      if (!still.has(s.p)) { if (!L.fa.includes(s.p) && s.p.age >= 30) gone.push(s.p); continue; }
      if (s.p.age >= 33 && s.ovr - s.p.ovr >= 3) decl.push(`${s.p.pos} ${x7Name(s.p)} (${s.p.age}): ${s.ovr} → ${s.p.ovr}`);
    }
    if (decl.length) x7Mail(`age-${L.season}`, 'HEAD TRAINER', `Father Time: ${decl.length} veteran${decl.length > 1 ? 's' : ''} declined`, `Age caught up with ${decl.join(' · ')}. Not every veteran slows down at the same age, but plan for replacements.`, [{ l: 'ROSTER', act: 'tab', tab: 'roster' }], 1);
    if (gone.length) x7Mail(`ret-${L.season}`, 'FRONT OFFICE', `${gone.length} player${gone.length > 1 ? 's' : ''} retired`, `Hanging up the cleats: ${gone.map(p => `${p.pos} ${x7Name(p)} (${p.age})`).join(' · ')}.`);
    const aged = u2.roster.filter(p => p.age >= 32 && p.ovr >= 75 && !p.ageless && p.dAge != null && p.age + 1 === p.dAge);
    if (aged.length) x7Mail(`agew-${L.season}`, 'HEAD TRAINER', 'Decline watch', `These starters could start slowing down next year: ${aged.map(p => `${p.pos} ${x7Name(p)} (${p.age})`).join(' · ')}.`);
  } catch (e) { console.warn(e); }
  return r;
};
const _x7Finish = finishDraft;
finishDraft = function () {
  const L = x7L(), u = userTeam(), had = new Set(u.roster.concat(psOf(u)).map(p => p.id));
  const r = _x7Finish.apply(this, arguments);
  try {
    const rooks = u.roster.concat(psOf(u)).filter(p => !had.has(p.id) && x7Tr(p).length);
    if (rooks.length) x7Mail(`dtr-${L.season}`, 'SCOUTING DEPARTMENT', 'Your rookies have traits', rooks.map(p => `${p.pos} ${x7Name(p)}: ${x7Tr(p).map(k => X7_TR[k].n).join(', ')}`).join(' · '), [{ l: 'ROSTER', act: 'tab', tab: 'roster' }]);
  } catch (e) { }
  return r;
};

// ---------------------------------------------------------------------
// UI hooks
// ---------------------------------------------------------------------
const _x7Roster = Hub.r_roster;
Hub.r_roster = function () {
  const sub = this.rosterSub || 'list';
  const nav = `<div class="fonav x7rnav"><button class="pchip ${sub === 'list' ? 'on' : ''}" data-act="x7Sub" data-s="list">PLAYERS</button><button class="pchip ${sub === 'lineup' ? 'on' : ''}" data-act="x7Sub" data-s="lineup">STARTING LINEUP</button></div>`;
  if (sub === 'lineup') return nav + x7LineupHtml();
  let h = _x7Roster.apply(this, arguments);
  const t = userTeam();
  h = h.replace(/(data-act="player" data-id="(\d+)"><td>\d+<\/td><td>)([^<]*)/g, (all, pre, id, name) => {
    const p = t.roster.find(x => x.id === +id);
    return pre + name + (p && x7Tr(p).length ? ' ' + x7TrBadges(p) : '');
  });
  return nav + h;
};
const _x7Scout = Hub.r_scout;
if (_x7Scout) Hub.r_scout = function () {
  const h = _x7Scout.apply(this, arguments), k = x7ClassStr(), S = k && X7_STR[k];
  return (S ? `<p class="x7str">THIS DRAFT CLASS: <b style="color:${S.c}">${S.n}</b> <small class="muted">${esc(S.d)}</small></p>` : '') + h;
};
const _x7PM = playerModal;
playerModal = function (id) {
  _x7PM.apply(this, arguments);
  try {
    const f = findPlayer(id); if (!f) return;
    const p = f.p; x7Give(p);
    const top = $('#modal .pm-top'); if (!top) return;
    const tr = x7Tr(p).map(k => `<div class="x7trrow">${x7TrBadges({ tr: [k] }, true)}<small>${esc(X7_TR[k].d)}</small></div>`).join('');
    top.insertAdjacentHTML('afterend', `${tr ? `<div class="x7trs">${tr}</div>` : '<p class="small muted">TRAITS: none</p>'}${f.t && f.t.id === LEAGUE.user ? x7IncHtml(p) : ''}`);
  } catch (e) { console.warn(e); }
};
const _x7Todo = x6Todo;
x6Todo = function () {
  const out = _x7Todo.apply(this, arguments);
  try {
    const L = x7L(), sm = x7Inbox().filter(m => !m.done && m.acts.some(a => a.act === 'x7Smax'));
    if (sm.length) out.unshift({ lvl: 3, txt: `${sm.length} supermax decision${sm.length > 1 ? 's' : ''} waiting in your inbox.`, tab: 'inbox', btn: 'INBOX' });
    const n = x7Unread();
    if (n && !sm.length) out.push({ lvl: 1, txt: `${n} unread inbox message${n > 1 ? 's' : ''}.`, tab: 'inbox', btn: 'INBOX' });
    out.sort((a, b) => b.lvl - a.lvl);
  } catch (e) { }
  return out;
};
// team names next to a team logo open the team page too, not just the logo
function x7LinkNames(root) {
  if (!root) return;
  root.querySelectorAll('[data-xteam].chip').forEach(chip => {
    const n = chip.nextSibling;
    if (!n || n.nodeType !== 3) return;
    const m = n.textContent.match(/^(\s*)([A-Z][A-Za-z0-9.'&\- ]*[A-Za-z.])/);
    if (!m || m[2].length < 3) return;
    const span = document.createElement('span');
    span.className = 'x7tname'; span.dataset.xteam = chip.dataset.xteam; span.title = 'View team';
    span.textContent = m[2];
    const rest = n.textContent.slice(m[0].length);
    n.textContent = m[1];
    n.after(span);
    if (rest) span.after(document.createTextNode(rest));
  });
}
const _x7Render = Hub.render;
Hub.render = function () {
  try { x7EnsureTraits(); x7EnsureInc(); if (this.tab !== 'inbox') x7ScanInbox(); } catch (e) { console.warn(e); }
  _x7Render.apply(this, arguments);
  try { x7LinkNames($('#hubBody')); } catch (e) { }
  try {
    const nav = $('#hubNav'), n = x7Unread();
    if (nav && !nav.querySelector('[data-tab="inbox"]')) {
      const home = nav.querySelector('[data-tab="home"]');
      const b = `<button class="tab ${this.tab === 'inbox' ? 'on' : ''} x7inTab" data-act="tab" data-tab="inbox">INBOX${n ? ` <span class="x7cnt">${n}</span>` : ''}</button>`;
      if (home) home.insertAdjacentHTML('afterend', b); else nav.insertAdjacentHTML('afterbegin', b);
    }
    const L = x7L();
    if (L.draftClass && L.draftClass.length && !x7ClassStr() && L.phase !== 'draft' && !window._x8Touring && !window._x8Asking) {
      if (window._x7Ask && !x7ModalOn()) x7PickStr('random', true);
      else if (!window._x7Ask) setTimeout(() => { if (!x7ModalOn() && !x7ClassStr() && $('#hubNav')) x7DraftModal(); }, 450);
    }
  } catch (e) { console.warn(e); }
};

// ---------------------------------------------------------------------
// input
// ---------------------------------------------------------------------
window.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act="closeModal"]');
  if (b && $('#x7draft') && window.LEAGUE && !x7ClassStr()) setTimeout(() => x7PickStr('random', true), 0);
}, true);
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b || !window.LEAGUE) return;
  const d = b.dataset;
  if (d.mid) { const m = x7Inbox().find(x => x.id === +d.mid); if (m) m.read = true; }
  const acts = {
    x7Sub: () => { Hub.rosterSub = d.s; Hub.render(); },
    x7Lineup: () => { Hub.tab = 'roster'; Hub.rosterSub = 'lineup'; closeModal(); Hub.render(); },
    x7Mv: () => x7Move(d.pos, +d.id, +d.d),
    x7Start: () => x7MakeStarter(d.pos, +d.id),
    x7Auto: () => { const t = userTeam(); if (t.xAuto === false) { t.xAuto = true; x7Optimize(t); toast('Auto-optimize ON: best healthy players start.'); } else { if (!t.xDepth) x7Optimize(t); t.xAuto = false; toast('Auto-optimize OFF: you set the lineup.'); } x7Save(); Hub.render(); },
    x7Opt: () => { const t = userTeam(); x7Optimize(t); x7Save(); toast('Lineup optimized: highest overalls are starting.'); Hub.render(); },
    x7Draft: () => x7PickStr(d.k),
    x7Smax: () => x7Supermax(+d.id, d.y === '1', +d.mid),
    x7Del: () => { const L = x7L(); L.xInbox = x7Inbox().filter(m => m.id !== +d.mid); x7Save(); Hub.render(); },
    x7Clear: () => { const L = x7L(); L.xInbox = x7Inbox().filter(m => !m.read || (m.acts.some(a => a.act === 'x7Smax') && !m.done)); x7Save(); Hub.render(); },
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); acts[d.act](); }
}, true);

TIPS.push(
  'TIP: Players have TRAITS. A BALL HAWK corner picks off more passes, a PASS PRO tackle buys your QB time.',
  'TIP: Roster > STARTING LINEUP lets you pick your starters, or leave AUTO-OPTIMIZE on.',
  'TIP: Hit every contract incentive and a player earns a SUPERMAX. Check the INBOX after the season.',
  'TIP: Not every veteran falls off at 33. Some last until 36 or 37, and a few seem ageless.',
);
const _x7Help = showHelp;
showHelp = function () {
  _x7Help();
  const h = $('#modal .help'); if (!h) return;
  h.insertAdjacentHTML('afterbegin', `<h3>PLAYERS & CONTRACTS</h3>
  <p><b>Traits:</b> many players have a trait for their position (better players more often). Traits boost them in games you play: BALL HAWKS intercept more, PASS PRO linemen hold blocks longer, BALL SECURITY backs rarely fumble, and so on.</p>
  <p><b>Aging:</b> decline starts at 33 for many players, but others hold on until 34-37, and a few age gracefully.</p>
  <p><b>Starting lineup:</b> Roster > STARTING LINEUP. Use ▲ ▼ or START to choose starters, or AUTO-OPTIMIZE to start your highest overalls.</p>
  <p><b>Inbox:</b> contract talks, injuries, trade calls, incentives and draft news.</p>
  <p><b>Draft class strength:</b> each year pick WEAK, NORMAL, STRONG or GENERATIONAL for the upcoming class. Close the pop-up and it's random.</p>
  <p><b>Incentives & supermax:</b> every new contract for a superstar (85+ OVR) has season incentives. Hit all of them and the player is owed a SUPERMAX extension at the amount set when he signed.</p>`);
};
(function x7Css() {
  const s = document.createElement('style');
  s.textContent = `
  .badge.x7t{background:#3a2463;color:#e2c8ff;border-color:#8a5cd6}
  .badge.x7t.big{font-size:10px;padding:4px 7px}
  .x7trs{display:flex;flex-direction:column;gap:4px;margin:8px 0}
  .x7trrow{display:flex;gap:8px;align-items:center}
  .x7trrow small{opacity:.8}
  .x7rnav{margin-bottom:10px}
  .x7lhead{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
  .x7lbtns{display:flex;gap:8px;flex-wrap:wrap}
  .x7grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(440px,1fr));gap:10px}
  .x7grp .tbl td{padding:4px 6px}
  .x7grp tr.x7st td{background:rgba(98,255,138,.06)}
  .x7grp tr.x7bn td{opacity:.82}
  .x7slot{font-size:10px;color:#ffd000;white-space:nowrap}
  .x7mv{white-space:nowrap;text-align:right}
  .x7mv .btn{margin-left:3px}
  .x7inTab .x7cnt{display:inline-block;background:#ff3b4e;color:#fff;border-radius:9px;padding:1px 6px;margin-left:4px;font-size:9px}
  .x7inhead{display:flex;justify-content:space-between;align-items:center}
  .x7msg{border-left:4px solid #444}
  .x7msg.unread{border-left-color:#ffd000;background:rgba(255,208,0,.05)}
  .x7msg.hot{border-left-color:#c48cff}
  .x7mh{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
  .x7ma{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .x7ma .x7del{margin-left:auto;opacity:.6}
  .x7dgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}
  .x7dbtn{background:#141820;border:2px solid var(--c);color:#fff;padding:14px 10px;cursor:pointer;font-family:inherit;text-align:left;display:flex;flex-direction:column;gap:6px}
  .x7dbtn b{color:var(--c);font-size:13px}
  .x7dbtn small{font-size:9px;line-height:1.5;opacity:.85}
  .x7dbtn:hover{background:#1f2633;transform:translateY(-1px)}
  .x7str{margin:0 0 10px}
  .x7inc .goal{padding:3px 0}
  .x7tname,[data-xteam].chip{cursor:pointer}
  .x7tname:hover{text-decoration:underline;color:#ffd000}
  .x7tname,[data-xteam].chip{cursor:pointer}
  .x7bk{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;align-items:center}
  .x7bk.fin{grid-template-columns:1fr}
  .x7col{display:flex;flex-direction:column;justify-content:space-around;gap:8px;height:100%}
  .x7col h4{font-size:9px;color:#9fb0d0;margin:0 0 2px;text-align:center}
  .x7g{background:#121726;border:2px solid #2c3550;padding:3px 5px}
  .x7g.me{border-color:#ffd000}
  .x7g .tl{display:flex;align-items:center;gap:6px;font-size:10px;padding:2px 0;opacity:.75}
  .x7g .tl.w{opacity:1;font-weight:bold}
  .x7g .tl .sd{width:14px;color:#9fb0d0;font-size:9px}
  .x7g .tl .nm{flex:1;cursor:pointer}
  .x7g .tl .nm:hover{color:#ffd000;text-decoration:underline}
  .x7g .tl b{min-width:18px;text-align:right}
  .x7g .tbd{font-size:9px;color:#6d7896;padding:3px 0}
  .x7champ{text-align:center;padding:10px}
  .x7wants{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}
  .x7want{font-size:9px;padding:3px 6px;border:2px solid #444}
  .x7want.ok{border-color:#62ff8a;color:#62ff8a}
  .x7want.no{border-color:#ff5a6a;color:#ff8a96}
  .x7bad{color:#ff5a6a}
  `;
  document.head.appendChild(s);
})();

// =====================================================================
// round 2: clickable standings, playoff bracket, superstar-only supermax,
// ball carrier outline, owner patience, contract discounts
// =====================================================================

// ---------- clickable team names on the standings page ----------
const _x7LinkNames = x7LinkNames;
x7LinkNames = function (root) {
  _x7LinkNames(root);
  if (!root || !window.LEAGUE) return;
  root.querySelectorAll('td > [data-xteam].chip').forEach(chip => {
    const td = chip.parentElement; if (td.childNodes.length !== 1) return;
    const next = td.nextElementSibling, t = LEAGUE.teams[+chip.dataset.xteam];
    if (!next || !t || next.querySelector('[data-xteam]')) return;
    const txt = next.textContent.trim();
    if (txt !== t.city && txt !== `${t.city} ${t.name}`) return;
    next.innerHTML = `<span class="x7tname" data-xteam="${t.id}" title="${esc(t.city)} ${esc(t.name)}">${esc(txt)}</span>`;
  });
};

// ---------- playoff bracket (Standings tab, after the trade deadline) ----------
const _x7Build = buildPlayoffRound;
buildPlayoffRound = function () {
  const P = LEAGUE.playoffs;
  if (P && P.games && P.games.length && P.games.every(g => g.played)) { P.xHist = P.xHist || []; P.xHist[P.round - 1] = P.games.map(g => Object.assign({}, g)); }
  return _x7Build.apply(this, arguments);
};
function x7Bracket() {
  const L = x7L(), P = L.playoffs, live = !!P;
  const seeds = live ? P.seeds : [confSeeds(0), confSeeds(1)];
  const seedOf = id => { for (let c = 0; c < 2; c++) { const i = seeds[c].indexOf(id); if (i >= 0) return i + 1; } return ''; };
  const roundGames = r => { if (!live) return null; if (P.xHist && P.xHist[r]) return P.xHist[r]; if (P.round === r || (r === 3 && P.round > 3)) return P.games; return null; };
  const line = (id, sc, win) => { const t = L.teams[id]; return `<div class="tl ${win ? 'w' : ''}"><span class="sd">${seedOf(id)}</span>${teamChip(t)}<span class="nm" data-xteam="${id}">${esc(t.city)}</span><b>${sc == null ? '' : sc}</b></div>`; };
  const box = (h, a, g) => {
    const played = g && g.played, hw = played && g.hs > g.as, aw = played && g.as > g.hs;
    return `<div class="x7g ${h === L.user || a === L.user ? 'me' : ''}">${line(h, played ? g.hs : null, hw)}${line(a, played ? g.as : null, aw)}</div>`;
  };
  const tbd = (txt) => `<div class="x7g"><div class="tbd">${txt}</div><div class="tbd">&nbsp;</div></div>`;
  const conf = c => {
    const s = seeds[c];
    const wcG = roundGames(0), dvG = roundGames(1), ccG = roundGames(2);
    const mine = (gs) => (gs || []).filter(g => L.teams[g.h].conf === c);
    const wc = wcG ? mine(wcG).map(g => box(g.h, g.a, g)) : [[1, 6], [2, 5], [3, 4]].map(([h, a]) => box(s[h], s[a], null));
    const dv = dvG ? mine(dvG).map(g => box(g.h, g.a, g)) : [`<div class="x7g"><div class="tl w"><span class="sd">1</span>${teamChip(L.teams[s[0]])}<span class="nm" data-xteam="${s[0]}">${esc(L.teams[s[0]].city)}</span><b></b></div><div class="tbd">VS LOWEST SEED LEFT</div></div>`, tbd('WILD CARD WINNERS')];
    const cc = ccG ? mine(ccG).map(g => box(g.h, g.a, g)) : [tbd('DIVISIONAL WINNERS')];
    return `<div class="panel"><h3>${CONFS[c].toUpperCase()} CONFERENCE <small class="muted">#1 seed gets a bye</small></h3>
      <div class="x7bk"><div class="x7col"><h4>WILD CARD</h4>${wc.join('')}</div><div class="x7col"><h4>DIVISIONAL</h4>${dv.join('')}</div><div class="x7col"><h4>CONF. CHAMPIONSHIP</h4>${cc.join('')}</div></div></div>`;
  };
  const fg = roundGames(3);
  const fin = fg && fg[0] ? box(fg[0].h, fg[0].a, fg[0]) : tbd('CONFERENCE CHAMPIONS');
  const champ = L.champions[0] && L.champions[0].season === L.season ? L.teams[L.champions[0].team] : null;
  const inNow = seeds.flat().includes(L.user);
  return `<h3 class="sect">PLAYOFF BRACKET <small class="muted">${live ? '' : 'IF THE SEASON ENDED TODAY'}</small></h3>
    ${!live ? `<p class="small ${inNow ? 'pos' : 'x7bad'}">${inNow ? `You're in as the #${seedOf(L.user)} seed right now.` : "You're on the outside looking in right now."}</p>` : ''}
    ${conf(0)}${conf(1)}
    <div class="panel"><h3>CHAMPIONSHIP BOWL</h3><div class="x7bk fin"><div class="x7col">${fin}</div></div>
    ${champ ? `<div class="x7champ">${teamChip(champ, true)} <b class="pos">${esc(champ.city)} ${esc(champ.name)} ARE ${L.season} CHAMPIONS</b></div>` : ''}</div>`;
}
const _x7Stand = Hub.r_standings;
Hub.r_standings = function () {
  const L = x7L(), h = _x7Stand.apply(this, arguments);
  const show = L && (L.phase === 'playoffs' || (L.phase === 'regular' && L.week > TRADE_DEADLINE) || (L.phase === 'resign' && L.playoffs));
  if (!show) return h + `<p class="small muted">The playoff bracket appears here after the trade deadline (week ${TRADE_DEADLINE}).</p>`;
  try { return x7Bracket() + h; } catch (e) { console.warn(e); return h; }
};

// ---------- supermax is for superstars only (85+ OVR) ----------
const X7_STAR = 85;
const _x7Attach = x7AttachInc;
x7AttachInc = function (p, c) { if (!p || p.ovr < X7_STAR) return; return _x7Attach(p, c); };
function x7StarOnly() {
  const L = x7L(); if (!L || L.xIncV2) return;
  L.xIncV2 = 1;
  const u = userTeam();
  for (const p of u.roster.concat(psOf(u), u.ir || [])) for (const c of [p.contract, p.ext]) if (c && c.inc && !c.smaxed && p.ovr < X7_STAR) { delete c.inc; delete c.smax; }
}
const _x7Eval = x7EvalInc;
x7EvalInc = function () {
  // a player who fell below superstar level during the season loses his shot
  const L = x7L(), u = userTeam(), fell = [];
  for (const p of u.roster.concat(psOf(u), u.ir || [])) { const c = p.contract; if (c && c.inc && c.incEv !== L.season && p.ovr < X7_STAR - 2) { c.incEv = L.season; fell.push(`${p.pos} ${x7Name(p)} (${p.ovr})`); } }
  if (fell.length) x7Mail(`incf-${L.season}`, 'CAP MANAGER', 'Supermax off the table', `Supermax deals are for superstars only. These players dropped below that level and can't claim one this year: ${fell.join(' · ')}.`);
  return _x7Eval.apply(this, arguments);
};

// ---------- outline the player with the ball ----------
const _x7DP = drawPlayer;
let _x7OC = null, _x7OS = null;
drawPlayer = function (ctx, X, Y, pl, t) {
  const B = typeof M !== 'undefined' && M && M.ball;
  if (!B || B.holder !== pl || (B.state !== 'held' && B.state !== 'snap') || !pl.team) return _x7DP.apply(this, arguments);
  try {
    if (!_x7OC) { _x7OC = document.createElement('canvas'); _x7OC.width = 64; _x7OC.height = 64; _x7OS = document.createElement('canvas'); _x7OS.width = 64; _x7OS.height = 64; }
    const a = _x7OC.getContext('2d'), s = _x7OS.getContext('2d'), ox = 32, oy = 46;
    a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, 64, 64); a.imageSmoothingEnabled = false;
    _x7DP.call(this, a, ox + (X - Math.round(X)), oy + (Y - Math.round(Y)), pl, t);
    s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, 64, 64);
    s.drawImage(_x7OC, 0, 0); s.globalCompositeOperation = 'source-in';
    s.fillStyle = pl.team.isUser ? '#ffe14a' : '#ffffff'; s.fillRect(0, 0, 64, 64); s.globalCompositeOperation = 'source-over';
    const bx = Math.round(X) - ox, by = Math.round(Y) - oy, sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(_x7OS, bx + dx, by + dy);
    ctx.drawImage(_x7OC, bx, by);
    ctx.imageSmoothingEnabled = sm;
  } catch (e) { return _x7DP.apply(this, arguments); }
};

// ---------- owner patience: 3 unhappy seasons in a row and you're fired ----------
const X7_PATIENCE = 3;
const _x7Review = ownerReview;
ownerReview = function () {
  const L = x7L(), O = L.owner, n = O && O.hist ? O.hist.length : 0;
  const r = _x7Review.apply(this, arguments);
  try {
    if (!O || !O.hist || O.hist.length === n) return r;
    const h = O.hist[0];
    O.xBad = h.d < 0 ? (O.xBad || 0) + 1 : 0;
    if (!O.fired && O.xBad >= X7_PATIENCE) {
      O.fired = true;
      if (L._owner) L._owner.msg = 'fired';
      L.news.unshift(`OWNER: ${X7_PATIENCE} disappointing seasons in a row. You have been FIRED.`);
    } else if (!O.fired && O.xBad === X7_PATIENCE - 1) {
      x7Mail(`own-${L.season}`, 'THE OWNER', 'Final warning', `That's ${O.xBad} seasons in a row I've been unhappy. One more and you're gone, no matter what your job security says.`, [{ l: 'OWNER & FANS', act: 'tab', tab: 'owner' }], 3);
    } else if (!O.fired && O.xBad === 1) {
      x7Mail(`own-${L.season}`, 'THE OWNER', 'I expected more', `This season was a disappointment. I'll give you time, but ${X7_PATIENCE} bad seasons in a row and I'll find someone else.`, [{ l: 'OWNER & FANS', act: 'tab', tab: 'owner' }], 1);
    }
  } catch (e) { console.warn(e); }
  return r;
};
const _x7TakeJob = takeJob;
takeJob = function () { const r = _x7TakeJob.apply(this, arguments); try { if (LEAGUE.owner) LEAGUE.owner.xBad = 0; } catch (e) { } return r; };
const _x7Owner = Hub.r_owner;
Hub.r_owner = function () {
  let h = _x7Owner.apply(this, arguments);
  const O = x7L().owner, b = (O && O.xBad) || 0;
  const pips = Array.from({ length: X7_PATIENCE }, (_, i) => `<i style="display:inline-block;width:12px;height:12px;margin-right:3px;background:${i < b ? '#ff5a6a' : '#2c3550'}"></i>`).join('');
  h = h.replace("If it hits 0 you're fired", `If it hits 0 you're fired. You're also fired after ${X7_PATIENCE} unhappy seasons in a row (a review that lowers your job security)`);
  return h.replace('<h3>' + x7L().season + ' GOALS</h3>', `<p class="small">UNHAPPY SEASONS IN A ROW ${pips} <b class="${b >= X7_PATIENCE - 1 ? 'x7bad' : ''}">${b}/${X7_PATIENCE}</b></p><h3>${x7L().season} GOALS</h3>`);
};

// ---------- contract discounts: winning teams and teams that fit what he wants ----------
const X7_BIG = ['Boston', 'Toronto', 'Brooklyn', 'Philadelphia', 'Baltimore', 'Charlotte', 'Orlando', 'Nashville', 'Portland', 'San Antonio', 'Austin', 'San Diego', 'Las Vegas', 'Phoenix', 'Oakland'];
const X7_WANTS = {
  win: { n: 'CONTENDER', d: 'a team that wins' },
  warm: { n: 'WARM WEATHER', d: 'a warm-weather city' },
  big: { n: 'BIG MARKET', d: 'a big-market city' },
  start: { n: 'STARTING ROLE', d: 'to be a starter' },
  coach: { n: 'GREAT COACH', d: 'a top head coach' },
  fans: { n: 'PASSIONATE FANS', d: 'a happy, loud fan base' },
  stad: { n: 'NICE STADIUM', d: 'a nice stadium' },
};
function x7Wants(p) {
  if (!p.xW) {
    const k = Object.keys(X7_WANTS).filter(x => !(x === 'start' && (p.pos === 'K' || p.pos === 'P')));
    if (p.pers === 'Competitor') p.xW = ['win', pick(k.filter(x => x !== 'win'))];
    else { const a = pick(k); p.xW = [a, pick(k.filter(x => x !== a))]; }
  }
  return p.xW;
}
function x7WinPct(t) {
  const g = t.w + t.l + t.t;
  const cur = g ? (t.w + t.t / 2) / g : 0.5, prev = t.xPrevWp != null ? t.xPrevWp : 0.5;
  return g >= 4 ? cur : (cur * g + prev * (4 - g)) / 4;
}
function x7WantMet(k, p, t) {
  switch (k) {
    case 'win': return x7WinPct(t) >= 0.6;
    case 'warm': return !COLD_CITIES.includes(t.abbr);
    case 'big': return X7_BIG.includes(t.city);
    case 'start': { const n = STARTERS[p.pos] || 1; return t.roster.filter(x => x.pos === p.pos && x !== p && x.ovr > p.ovr).length < n; }
    case 'coach': return !!(t.coaches && t.coaches.HC && t.coaches.HC.ovr >= 76);
    case 'fans': return (t.fans == null ? 50 : t.fans) >= 62;
    case 'stad': return typeof STADIUM_UP !== 'undefined' && Object.keys(STADIUM_UP).reduce((s, x) => s + stadLvl(t, x), 0) >= 3;
  }
  return false;
}
function x7Disc(p, t) {
  if (!p || !t) return { rec: 0, fit: 0, met: [], tot: 0 };
  const rec = clamp((x7WinPct(t) - 0.5) * 2, 0, 1) * 0.16; // + the base game's small record bump = up to 20%
  const met = x7Wants(p).map(k => ({ k, ok: x7WantMet(k, p, t) }));
  const n = met.filter(x => x.ok).length, fit = n === met.length ? 0.12 : n * 0.04;
  return { rec, fit, met, tot: 1 - (1 - rec) * (1 - fit) };
}
const _x7Ask = askFor;
askFor = function (p, team, kind) {
  const r = _x7Ask.apply(this, arguments);
  try {
    if (team && (kind === 'fa' || kind === 'ext')) {
      const D = x7Disc(p, team);
      if (D.tot > 0) { r.aav = round2(Math.max(MIN_SALARY + Math.min(p.exp, 7) * 0.07, r.aav * (1 - D.tot))); r.x7d = D.tot; }
    }
  } catch (e) { }
  return r;
};
function x7WantsHtml(p, t) {
  const D = x7Disc(p, t), pct = v => Math.round(v * 100) + '%';
  return `<div class="x7wants"><span class="small">HE WANTS:</span>${D.met.map(m => `<span class="x7want ${m.ok ? 'ok' : 'no'}" title="${esc(X7_WANTS[m.k].d)}">${m.ok ? '✓' : '✕'} ${X7_WANTS[m.k].n}</span>`).join('')}</div>
    <p class="small muted">Discount for you: <b class="${D.tot > 0 ? 'pos' : ''}">${pct(D.tot)}</b> off his asking price (winning record ${pct(D.rec)}, fit ${pct(D.fit)}${D.met.every(m => m.ok) ? ', all his wishes met' : ''}).</p>`;
}
const _x7Roll2 = rolloverSeason;
rolloverSeason = function () {
  try { for (const t of x7L().teams) { const g = t.w + t.l + t.t; t.xPrevWp = g ? (t.w + t.t / 2) / g : 0.5; } } catch (e) { }
  return _x7Roll2.apply(this, arguments);
};
const _x7PM2 = playerModal;
playerModal = function (id) {
  _x7PM2.apply(this, arguments);
  try {
    const f = findPlayer(id); if (!f) return;
    const mine = f.t && f.t.id === LEAGUE.user;
    if (!mine && f.t) return;
    const anchor = $('#modal .x7trs') || $('#modal .pm-top'); if (!anchor) return;
    anchor.insertAdjacentHTML('afterend', `<div class="panel">${x7WantsHtml(f.p, userTeam())}</div>`);
  } catch (e) { console.warn(e); }
};
const _x7Neg2 = negotiate;
negotiate = function (id, kind) {
  const r = _x7Neg2.apply(this, arguments);
  try {
    const f = findPlayer(id); const h = $('#modal h2');
    if (f && h && !$('#modal .x7wants')) h.insertAdjacentHTML('afterend', x7WantsHtml(f.p, userTeam()));
  } catch (e) { }
  return r;
};
const _x7Render2 = Hub.render;
Hub.render = function () { try { x7StarOnly(); } catch (e) { } return _x7Render2.apply(this, arguments); };
const _x7Help2 = showHelp;
showHelp = function () {
  _x7Help2();
  const h = $('#modal .help'); if (!h) return;
  h.insertAdjacentHTML('afterbegin', `<h3>MORE FRANCHISE RULES</h3>
  <p><b>Supermax:</b> only superstars (${X7_STAR}+ OVR) get incentives and a supermax in their contracts.</p>
  <p><b>Contract discounts:</b> players ask up to 20% less from teams with winning records, and less again if your team meets what they want (contender, warm weather, big market, a starting role, a great coach, passionate fans or a nice stadium). Their wishes show on the player card and in negotiations.</p>
  <p><b>Owner patience:</b> you're fired if job security hits 0, or after ${X7_PATIENCE} unhappy seasons in a row.</p>
  <p><b>Playoff bracket:</b> after the trade deadline, the Standings tab shows the bracket as it stands.</p>
  <p><b>Hall of Fame difficulty:</b> the hardest setting. Tougher tackles, tighter coverage and smarter CPU players.</p>`);
};
