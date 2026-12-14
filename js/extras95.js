// EXTRAS 95 — PRESENTATION
// Weekly studio host, trophy unlock grid, frame-steppable/annotatable replay, seasonal
// broadcast packages, ability tier badges and the coach trust weekly energy agenda.
'use strict';

(function () {
  // ---------- settings ----------
  if (GSET.x95host == null) GSET.x95host = true;
  if (GSET.x95trophy == null) GSET.x95trophy = true;
  if (GSET.x95replay == null) GSET.x95replay = true;
  if (GSET.x95pkg == null) GSET.x95pkg = true;
  if (GSET.x95tier == null) GSET.x95tier = true;
  if (GSET.x95agenda == null) GSET.x95agenda = true;
  if (typeof SETTING_ROWS !== 'undefined') {
    SETTING_ROWS.push(['x95host', 'STUDIO RECAP', [[true, 'ON'], [false, 'OFF']], 'A studio host recaps the week on your hub.']);
    SETTING_ROWS.push(['x95trophy', 'TROPHY GRID', [[true, 'ON'], [false, 'OFF']], 'A milestone grid in the trophy room.']);
    SETTING_ROWS.push(['x95replay', 'REPLAY FRAME STEP', [[true, 'ON'], [false, 'OFF']], 'Pause, step and annotate instant replays.']);
    SETTING_ROWS.push(['x95pkg', 'BROADCAST PACKAGES', [[true, 'ON'], [false, 'OFF']], 'Seasonal broadcast branding on big weeks.']);
    SETTING_ROWS.push(['x95tier', 'ABILITY TIERS', [[true, 'ON'], [false, 'OFF']], 'Bronze, Silver, Gold and Elite badges on player cards.']);
    SETTING_ROWS.push(['x95agenda', 'COACH AGENDA', [[true, 'ON'], [false, 'OFF']], 'Spend weekly staff energy on film, recovery or media.']);
  }

  // ---------- style ----------
  (function () {
    const st = document.createElement('style');
    st.textContent = `
.x95studio{margin:8px 0;padding:10px;border:1px solid #6b5a2a;border-radius:8px;background:linear-gradient(180deg,#241f14,#1a1a26)}
.x95studio h3{margin:0 0 6px;color:#ffd67a;letter-spacing:1px}
.x95studio .host{display:flex;gap:10px;align-items:flex-start}
.x95studio .face{flex:0 0 auto;width:42px;height:42px;border-radius:50%;background:#3a3358;border:2px solid #ffd67a;display:flex;align-items:center;justify-content:center;font:700 13px monospace;color:#ffd67a}
.x95studio .lines{flex:1 1 auto}
.x95studio .lines p{margin:2px 0;font:12px/1.45 monospace;color:#e7e1d2}
.x95studio .bar{display:flex;justify-content:space-between;align-items:center;margin-top:6px}
.x95tier{display:inline-block;font:700 9px/1.4 monospace;letter-spacing:1px;padding:2px 6px;border-radius:3px;vertical-align:middle;margin-right:6px}
.x95tier.bronze{background:#3a2a1e;color:#d89a6a;border:1px solid #6b4a2a}
.x95tier.silver{background:#262a33;color:#d6dde8;border:1px solid #6b7482}
.x95tier.gold{background:#332b10;color:#ffd760;border:1px solid #8a6d1f}
.x95tier.elite{background:#30141e;color:#ff8ad0;border:1px solid #8a2a5f}
.x95ag{margin:8px 0;padding:10px;border:1px solid #2a4a7a;border-radius:8px;background:#141c2b}
.x95ag h3{margin:0 0 6px;color:#9fc7ff;letter-spacing:1px}
.x95ag .trust{height:8px;background:#22304a;border-radius:4px;overflow:hidden;margin-bottom:6px}
.x95ag .trust b{display:block;height:100%;background:#5a9cff}
.x95ag .pips{display:flex;gap:4px;align-items:center;font:700 9px monospace;letter-spacing:1px;color:#9fc7ff;margin-bottom:6px}
.x95ag .pip{width:10px;height:10px;border-radius:2px;background:#2b3d5e;border:1px solid #4a6da0}
.x95ag .pip.on{background:#5a9cff;border-color:#8ab8ff}
.x95ag .acts{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}
`;
    document.head.appendChild(st);
  })();

  // ================= WEEKLY STUDIO HOST =================
  const X95_HOSTS = ['MARCUS REED', 'TASHA BRIGHT', 'COACH DALE HOBBS', 'JULIE MARSH', 'ANTOINE KERR'];
  function x95HostFor(L) { return X95_HOSTS[((L.season | 0) * 7 + 3) % X95_HOSTS.length]; }
  function x95Initials(n) { return n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(); }

  function x95Recap() {
    const L = LEAGUE; if (!L) return;
    const host = x95HostFor(L);
    L.x95recap = { host, season: L.season, week: L.week - 1, lines: (L.news || []).slice(0, 3) };
    saveLeague();
  }

  const _x95Advance = advanceWeek;
  advanceWeek = function () {
    const r = _x95Advance.apply(this, arguments);
    try { x95Recap(); } catch (e) { }
    return r;
  };

  function x95StudioHtml() {
    try {
      const L = LEAGUE; if (!GSET.x95host || !L || !L.x95recap) return '';
      if (L.phase !== 'regular' && L.phase !== 'playoffs') return '';
      const R = L.x95recap;
      if (L.x95hide === R.season + '-' + R.week) return '';
      const lines = (R.lines && R.lines.length ? R.lines : ['Quiet week around the league.']).map(s => `<p>${esc(String(s))}</p>`).join('');
      return `<div class="x95studio"><h3>STUDIO · WEEK ${R.week}</h3><div class="host"><div class="face">${x95Initials(R.host)}</div>
        <div class="lines"><p style="color:#ffd67a;font-weight:700">${esc(R.host)}</p>${lines}</div></div>
        <div class="bar"><small class="muted">SEASON ${R.season}</small><button class="btn xs" data-act="xA5Dismiss">DISMISS</button></div></div>`;
    } catch (e) { return ''; }
  }

  function x95Dismiss() {
    const L = LEAGUE; if (!L || !L.x95recap) return;
    L.x95hide = L.x95recap.season + '-' + L.x95recap.week;
    saveLeague(); try { Hub.render(); } catch (e) { }
  }

  // ================= COACH TRUST ENERGY AGENDA =================
  function x95AgendaEnsure() {
    try {
      const L = LEAGUE, t = userTeam();
      if (!L || !t) return null;
      if (L.phase !== 'regular' && L.phase !== 'playoffs') return null;
      let A = L.x95ag;
      if (!A || A.season !== L.season || A.week !== L.week) {
        const trust = clamp(Math.round(45 + (t.w | 0) * 5 - (t.l | 0) * 4), 0, 100);
        A = L.x95ag = { season: L.season, week: L.week, trust, pool: 2 + Math.floor(trust / 40), used: 0 };
      }
      return A;
    } catch (e) { return null; }
  }

  function x95AgendaHtml() {
    try {
      const A = x95AgendaEnsure();
      if (!GSET.x95agenda || !A) return '';
      let pips = '';
      for (let i = 0; i < A.pool; i++) pips += `<span class="pip${i < A.pool - A.used ? ' on' : ''}"></span>`;
      const left = A.pool - A.used;
      const dis = left <= 0 ? ' disabled' : '';
      return `<div class="x95ag"><h3>COACHING AGENDA · TRUST ${A.trust}</h3>
        <div class="trust"><b style="width:${A.trust}%"></b></div>
        <div class="pips">${pips}&nbsp;${left} ACTION${left === 1 ? '' : 'S'} LEFT THIS WEEK</div>
        <div class="acts">
          <button class="btn xs" data-act="xA5Agenda" data-k="film"${dis}>FILM STUDY</button>
          <button class="btn xs" data-act="xA5Agenda" data-k="recover"${dis}>RECOVERY DAY</button>
          <button class="btn xs" data-act="xA5Agenda" data-k="media"${dis}>MEDIA DAY</button>
        </div>
        <p class="small muted" style="margin:6px 0 0">Film study builds a young player. Recovery cuts wear. Media day lifts the locker room. Trust grows with wins.</p></div>`;
    } catch (e) { return ''; }
  }

  function x95AgendaDo(k) {
    const A = x95AgendaEnsure(); if (!A) return;
    if (A.used >= A.pool) return toast('The staff is out of energy this week.', true);
    const t = userTeam(); if (!t) return;
    let msg = '';
    if (k === 'film') {
      const pool = t.roster.filter(p => !p.onPS && !p.onIR && !p.inj);
      const p = pool.sort((a, b) => (a.age | 0) - (b.age | 0))[0];
      if (p) {
        try { if (typeof x12XP === 'function') x12XP(30, 'film study'); else if (typeof x10XP === 'function') x10XP(30, 'film study'); } catch (e) { }
        msg = `${p.fn} ${p.ln} picked up extra film work this week.`;
      } else msg = 'The film room was empty.';
    } else if (k === 'recover') {
      for (const p of t.roster) { if (!p.inj && !p.onIR) p.wear = Math.max(0, Math.round((p.wear || 0) - 15)); }
      msg = 'Recovery day. The whole roster is fresher.';
    } else if (k === 'media') {
      for (const p of t.roster) { ensureMor(p); p.mor = Math.min(100, Math.round((p.mor || 0) + 5)); }
      msg = 'Media day went well. The locker room is buzzing.';
    } else return;
    A.used++;
    LEAGUE.news.unshift('COACHING AGENDA: ' + msg);
    saveLeague(); try { Hub.render(); } catch (e) { }
    toast(msg);
  }

  // ================= HUB HOME INJECTION =================
  const _x95Home = Hub.r_home;
  Hub.r_home = function () {
    const h = _x95Home.apply(this, arguments);
    try {
      const pre = x95StudioHtml() + x95AgendaHtml();
      if (pre && typeof h === 'string') return pre + h;
    } catch (e) { }
    return h;
  };

  // ================= ABILITY TIERS =================
  function x95Tier(ovr) {
    const o = ovr | 0;
    if (o >= 90) return { k: 'ELITE', c: 'elite' };
    if (o >= 80) return { k: 'GOLD', c: 'gold' };
    if (o >= 70) return { k: 'SILVER', c: 'silver' };
    return { k: 'BRONZE', c: 'bronze' };
  }

  const _x95PlayerModal = playerModal;
  playerModal = function (id) {
    _x95PlayerModal.apply(this, arguments);
    try {
      if (!GSET.x95tier) return;
      const f = findPlayer(id); if (!f || !f.p) return;
      const m = $('#modal'); const h2 = m && m.querySelector('h2');
      if (!h2 || h2.querySelector('.x95tier')) return;
      const T = x95Tier(f.p.ovr);
      h2.insertAdjacentHTML('afterbegin', `<span class="x95tier ${T.c}">${T.k}</span>`);
    } catch (e) { }
  };

  // ================= TROPHY UNLOCK GRID =================
  const X95_TROPHY = [
    ['FIRST WIN', c => (c.w | 0) >= 1],
    ['TEN WINS', c => (c.w | 0) >= 10],
    ['HUNDRED WINS', c => (c.w | 0) >= 100],
    ['FIRST TITLE', c => (c.titles | 0) >= 1],
    ['DYNASTY', c => (c.titles | 0) >= 3],
    ['5,000 PASS YDS', c => (c.pyds | 0) >= 5000],
    ['10,000 PASS YDS', c => (c.pyds | 0) >= 10000],
    ['3,000 RUSH YDS', c => (c.ryds | 0) >= 3000],
    ['5,000 RUSH YDS', c => (c.ryds | 0) >= 5000],
    ['100 SACKS', c => (c.sacks | 0) >= 100],
    ['75 PICKS', c => (c.ints | 0) >= 75],
    ['200 TDS', c => (c.td | 0) >= 200],
    ['DAILY CHAMP', c => (c.daily | 0) >= 1],
    ['BIG WIN', c => (c.best | 0) >= 30],
  ];

  function x95TrophyGrid(c) {
    let n = 0;
    const items = X95_TROPHY.map(([nm, fn]) => {
      let on = false; try { on = !!fn(c); } catch (e) { }
      if (on) n++;
      return `<div class="ach ${on ? 'on' : ''}"><b>${on ? '🏆' : '🔒'} ${nm}</b><small>${on ? 'UNLOCKED' : 'LOCKED'}</small></div>`;
    }).join('');
    return `<h3>TROPHY GRID ${n}/${X95_TROPHY.length}</h3><div class="achgrid">${items}</div>`;
  }

  const _x95Trophy = xTrophyRoom;
  xTrophyRoom = function () {
    _x95Trophy.apply(this, arguments);
    try {
      if (!GSET.x95trophy) return;
      const m = $('#modal'); if (!m) return;
      const ag = m.querySelector('.achgrid'); if (!ag) return;
      ag.insertAdjacentHTML('afterend', x95TrophyGrid(xCareer()));
    } catch (e) { }
  };

  // ================= REPLAY: PAUSE, FRAME STEP, NOTES =================
  function x95ApplyFrame(R) {
    const f = R.frames[clamp(Math.floor(R.i), 0, R.frames.length - 1)]; if (!f) return;
    M.ents = f.ents; M.ball = f.ball; M.camX = f.camX; M.camY = f.camY;
  }

  function x95ExitReplay(R) {
    KEYS[' '] = false; KEYS.Enter = false; PTR.clickQueue.length = 0;
    Object.assign(M, R.saved); M.replay = null;
    M.bannerQ = R.rest.concat(M.bannerQ); if (!M.banner) nextBanner();
    if (R.x5man && M.phase === 'playcall') { try { GameUI.showPlaycall(); } catch (e) { } }
  }

  const _x95ReplayTick = replayTick;
  replayTick = function (dt) {
    const R = M.replay;
    try {
      if (GSET.x95replay && R && R.frames && R.x95p) {
        R.t += dt;
        if (R.x95step) { R.i = clamp(R.i + R.x95step, 0, R.frames.length - 1); R.x95step = 0; }
        const skip = R.t > 0.4 && (KEYS[' '] || KEYS.Enter || PTR.clickQueue.length);
        if (skip) { x95ExitReplay(R); return; }
        x95ApplyFrame(R);
        return;
      }
    } catch (e) { }
    _x95ReplayTick.apply(this, arguments);
  };

  function x95ReplayKey(ev) {
    try {
      if (!GSET.x95replay) return;
      const R = M && M.replay; if (!R || !R.frames || M.phase !== 'replay') return;
      const k = ev.key;
      if (k === 'p' || k === 'P') {
        ev.stopPropagation(); ev.preventDefault();
        if (ev.repeat) return;
        R.x95p = !R.x95p; R.t = 0; R.x95step = 0;
        if (!R.x95p) R.t = 0;
        return;
      }
      if (!R.x95p) return;
      let step = 0;
      if (k === ']' || k === '.') step = 2;
      else if (k === '[' || k === ',') step = -2;
      if (step) {
        ev.stopPropagation(); ev.preventDefault();
        R.x95step = (R.x95step || 0) + step;
        R.t = 0.5;
        return;
      }
      if (k === 'n' || k === 'N') {
        ev.stopPropagation(); ev.preventDefault();
        if (ev.repeat) return;
        R.x95marks = R.x95marks || [];
        if (R.x95marks.length >= 12) R.x95marks.shift();
        R.x95marks.push(Math.floor(R.i));
        toast('Replay note added.');
      }
    } catch (e) { }
  }
  window.addEventListener('keydown', x95ReplayKey, true);

  // ================= BROADCAST PACKAGES =================
  function x95PackageFor(o) {
    try {
      if (o && o.x30) {
        const W = (typeof X30UI !== 'undefined' && X30UI) ? X30UI.W : null;
        if (!W) return 'COLLEGE FOOTBALL';
        const ph = String(W.phase || '');
        if (ph === 'bowl' || ph === 'cfp' || ph === 'playoff' || ph === 'post' || W.cfpOn) return 'COLLEGE FOOTBALL PLAYOFF';
        const wk = W.week | 0;
        if (wk >= 13) return 'RIVALRY WEEK';
        if (wk <= 1) return 'KICKOFF WEEKEND';
        if (wk >= 9) return 'CONFERENCE SHOWDOWN';
        return 'SATURDAY PRIMETIME';
      }
      if (o && o.franchise) {
        const L = LEAGUE; if (!L) return null;
        if (L.phase === 'superbowl' || L.week >= 21) return 'SUPER BOWL SUNDAY';
        if (L.phase === 'playoffs') return 'PLAYOFF FOOTBALL';
        const wk = L.week | 0;
        if (wk === 1) return 'KICKOFF CLASSIC';
        if (wk === 12) return 'THANKSGIVING WEEK';
        if (wk === 18) return 'WEEK 18 SHOWDOWN';
        if (wk % 6 === 0) return 'SUNDAY NIGHT FOOTBALL';
      }
    } catch (e) { }
    return null;
  }

  const _x95Start = startMatch;
  startMatch = function (opts) {
    const r = _x95Start.apply(this, arguments);
    try { if (GSET.x95pkg && M) M.x95pkg = x95PackageFor(opts); } catch (e) { }
    return r;
  };

  const _x95Render = renderMatch;
  renderMatch = function (ctx) {
    _x95Render.apply(this, arguments);
    try {
      if (!M) return;
      // Game-clock alert toasts are HTML and sit over the top of the canvas, exactly
      // where the replay HUD lives. They are stale while reviewing a play, so clear
      // them for the duration of the replay and restore them afterwards.
      const ga = $('#galerts');
      if (ga) { const hide = !!(M.replay && GSET.x95replay); const want = hide ? 'none' : ''; if (ga.style.display !== want) ga.style.display = want; }
      if (M.x95pkg && GSET.x95pkg && !M.replay) drawText(ctx, M.x95pkg, 6, 4, 1, '#ffd000', 'left', '#000');
      const R = M.replay;
      if (GSET.x95replay && R && R.frames && R.frames.length) {
        const n = Math.min(R.frames.length, Math.floor(R.i) + 1);
        const marks = R.x95marks || [];
        // Center the frame counter: the base replay HUD already prints the title at the left.
        const lbl = 'FRAME ' + n + '/' + R.frames.length + (R.x95p ? ' - PAUSED' : '') + (R.x95p && marks.length ? '  ·  NOTES ' + marks.length : '');
        drawText(ctx, lbl, Math.round(VIEW_W / 2), 4, 1, '#cfcfe0', 'center', '#000');
        if (R.x95p) {
          drawText(ctx, 'P RESUME - < STEP  > STEP - N NOTE', 6, 14, 1, '#ffd760', 'left', '#000');
          for (const mk of marks) {
            const x = Math.round(VIEW_W * clamp(mk, 0, R.frames.length - 1) / Math.max(1, R.frames.length - 1));
            ctx.fillStyle = '#ffd000'; ctx.fillRect(x, VIEW_H - 6, 2, 4);
          }
        }
      }
    } catch (e) { }
  };

  // ================= CLICK ROUTER =================
  document.addEventListener('click', function (ev) {
    let el = null;
    try { el = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null; } catch (e) { }
    if (!el) return;
    const a = el.dataset.act;
    if (a === 'xA5Dismiss') { ev.stopPropagation(); ev.preventDefault(); x95Dismiss(); }
    else if (a === 'xA5Agenda') { ev.stopPropagation(); ev.preventDefault(); x95AgendaDo(el.dataset.k); }
  }, true);

  // expose for tests
  window.x95Tier = x95Tier;
  window.x95PackageFor = x95PackageFor;
  window.x95StudioHtml = x95StudioHtml;
  window.x95AgendaEnsure = x95AgendaEnsure;
  window.x95AgendaHtml = x95AgendaHtml;
  window.x95TrophyGrid = x95TrophyGrid;
  window.x95Recap = x95Recap;
  window.x95AgendaDo = x95AgendaDo;
})();
