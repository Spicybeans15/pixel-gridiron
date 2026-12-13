// Pixel Gridiron in-page test harness. Load in a SEPARATE tab of the game:
//   eval(await (await fetch('tests/_harness.js?'+Date.now())).text());
//   await runTest('tests/a1.js')
// Never touches real saves: hx.stubSaves() runs first and turns every save path off.
(function () {
  const W = window;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = s => [...document.querySelectorAll(s)].filter(b => b.offsetParent && !b.disabled);
  const hx = W.hx = {};
  hx.errs = [];
  hx.mem = {};
  hx.stubSaves = function () {
    if (hx._stubbed) return; hx._stubbed = true;
    try { W.x17Sess = () => null; } catch (e) { }
    try { clearTimeout(W._x45Timer); clearTimeout(W._x27Timer); } catch (e) { }
    Storage.prototype.setItem = () => { }; Storage.prototype.removeItem = () => { };
    const _get = LS.get.bind(LS);
    LS.set = (k, v) => { hx.mem[k] = JSON.parse(JSON.stringify(v)); return true; };
    LS.get = (k, d) => k in hx.mem ? JSON.parse(JSON.stringify(hx.mem[k])) : _get(k, d);
    W.xSave = () => { }; W.x30Save = () => { }; W.x31Save = () => { }; W.saveLeague = () => { };
    if (typeof x5Save === 'function') W.x5Save = (k, v) => { hx.mem['x5:' + k] = v; };
    const _x5Load = W.x5Load; if (_x5Load) W.x5Load = (k, d) => ('x5:' + k) in hx.mem ? hx.mem['x5:' + k] : _x5Load(k, d);
    console.warn = (...a) => hx.errs.push('WARN ' + a.map(x => x && x.stack ? x.stack.split('\n').slice(0, 3).join(' ') : String(x)).join(' ').slice(0, 300));
    W.addEventListener('error', e => hx.errs.push('ERR ' + e.message + ' @' + e.lineno));
    try { W.x24Done = () => true; } catch (e) { }
    document.getElementById('x34notice')?.remove(); W.x34NoticeSession = true;
  };
  // canvas-text lint: every string argument of a drawing call stays in the charset
  W.X99_LINT_OK = /^[A-Z0-9\-.!:' \/?+#&%<>·—(),\n${}]*$/;
  W.x99Lint = function (src) {
    const bad = [], re = /\b(drawText|floatText|x9Flash|queueBanner|x62Card|x62Banner)\(/g;
    let m;
    while ((m = re.exec(src))) {
      const fn = m[1]; let i = re.lastIndex, depth = 1; const strs = [];
      while (i < src.length && depth > 0) {
        const c = src[i];
        if (c === '(' || c === '[' || c === '{') depth++;
        else if (c === ')' || c === ']' || c === '}') depth--;
        else if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
        else if (c === "'" || c === '"' || c === '`') {
          let j = i + 1, s = '';
          while (j < src.length && src[j] !== c) {
            if (src[j] === '\\') { s += src[j + 1]; j += 2; continue; }
            if (c === '`' && src[j] === '$' && src[j + 1] === '{') { let d = 1; j += 2; while (j < src.length && d) { if (src[j] === '{') d++; else if (src[j] === '}') d--; j++; } continue; }
            s += src[j]; j++;
          }
          const cmp = /[=!]==?\s*$/.test(src.slice(Math.max(0, i - 5), i)) || /^\s*[=!]==?/.test(src.slice(j + 1, j + 6));
          if (depth === 1 && !cmp) strs.push(s);
          i = j + 1; continue;
        }
        i++;
      }
      strs.forEach((s, k) => {
        if (/^#[0-9a-fA-F]{3,8}$/.test(s) || /^rgba?\(/.test(s) || s === '') return; // colours
        if (fn === 'x62Card' && k === 0 && /^[a-z0-9]+$/.test(s)) return; // the card kind, not shown
        if (/^(left|center|right)$/.test(s)) return; // alignment
        if (!X99_LINT_OK.test(s)) bad.push(`${fn} text outside charset: "${s}"`);
        if (fn === 'x9Flash' && k === 0) { if (s.length > 26) bad.push(`x9Flash over 26 chars: "${s}"`); if (s.includes('·')) bad.push(`x9Flash uses ·: "${s}"`); }
      });
    }
    return bad;
  };
  hx.close = function () { try { GameUI.close && GameUI.close(); } catch (e) { } try { closeModal(); } catch (e) { } };
  hx.clickThrough = function () {
    const h = vis('[data-act="half2"]')[0]; if (h) h.click();
    const pr = vis('[data-act="penAcc"],[data-act="regKick"],[data-act="x19Ice"],[data-act="goPat"]')[0]; if (pr) pr.click();
    if (xOn('#modal')) { const bs = vis('#modal button').filter(b => !/✕/.test(b.textContent)); const b = bs.find(b => /WITHOUT A PLAN/.test(b.textContent)) || bs.find(b => /▶|LOCK IN|CONTINUE|DONE|OK\b|START|CLOSE/.test(b.textContent)) || bs[0]; if (b) b.click(); else closeModal(); }
    if (M && M.phase === 'playcall' && document.getElementById('pc')?.classList.contains('on')) { let cs = vis('#pc .pcard:not(.static)'); if (!cs.length) cs = vis('#pc button').filter(b => /GO FOR IT|PUNT|FIELD GOAL/.test(b.textContent) && !/FAKE/.test(b.textContent)); if (cs.length) cs[Math.floor(Math.random() * cs.length)].click(); }
  };
  hx.autoSnap = true;
  hx.tick = function (n) {
    for (let i = 0; i < (n || 1); i++) {
      if (M.x13ad && typeof x13BreakEnd === 'function') x13BreakEnd();
      if (M.phase === 'kickaim') KEYS[' '] = true;
      // the user's offense snaps the ball itself after half a second
      if (hx.autoSnap && M.phase === 'presnap' && offC().isUser && !(M.opts && M.opts.lockPid)) { if ((M._hxPre = (M._hxPre || 0) + 1) > 30) { M._hxPre = 0; try { snapBall(); } catch (e) { } } } else M._hxPre = 0;
      update(1 / 60);
    }
  };
  hx.step = function (n, keys) { for (let i = 0; i < n; i++) { if (keys) for (const k of keys) KEYS[k] = true; hx.tick(1); } if (keys) for (const k of keys) KEYS[k] = false; };
  hx.newLeague = function () { const L = newLeague(4, 'West Coast', '4-3 Over'); W.LEAGUE = L; return L; };
  hx.stripFields = function (obj, keys) { const seen = new Set(); const walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); for (const k of Object.keys(o)) { if (keys.some(p => k.startsWith(p))) delete o[k]; else walk(o[k]); } }; walk(obj); return obj; };
  hx.mkCareer = async function (pos) {
    hx.close(); x31CreateModal(); await sleep(60);
    $('#x31link').value = '0'; $('#x31pos').value = pos; $('#x31pos').dispatchEvent(new Event('change')); await sleep(30);
    document.querySelector('[data-act="x31Create"]').click(); await sleep(60); closeModal(); clearInterval(W._x31TypeT);
    const C = X31C, t = C.W.schools[5], p = C.p; p.cls = 1; t.roster.push(p); C.school = t.id; C.stage = 'college'; C.W.user = t.id; C.p = null;
    C.season = x31NewSeasonLog(C); C.trust = 60; C.starter = true; C.x53set = { season: C.W.year, vals: {} };
    X30UI.mode = 'career'; X30UI.W = C.W; W.x31Starter = () => true; return C;
  };
  hx.toSnap = async function (wantOff, maxMs) {
    const t0 = performance.now();
    while (performance.now() - t0 < (maxMs || 20000)) {
      for (let i = 0; i < 10; i++) {
        try { hx.tick(1); } catch (e) { hx.errs.push('UPD ' + e.message + ' ' + (e.stack || '').split('\n')[1]); return null; }
        if (M.phase === 'live' && M.play && !M.play.kick && M.play.t < 0.05) {
          if (wantOff == null) return true;
          const me = M.ents.find(e => e.p && e.p.id === M.opts.lockPid); if (me && (me.side === 'off') === wantOff) return me;
        }
      }
      hx.clickThrough(); if (M.phase === 'final') return null; await sleep(4);
    }
    return null;
  };
  // start a game in a mode: quick, exhibition, two, daily, arcade, franchise, career, college
  hx.start = async function (mode) {
    hx.close(); const teams = xExTeams();
    if (mode === 'quick') { xQuickPlay(); return; }
    if (mode === 'daily') { xDailyModal(); await sleep(30); xDailyGo(); return; }
    if (mode === 'arcade') { x20Start('rz', -1); return; }
    if (mode === 'exhibition' || mode === 'two') {
      const u = teams[0], o = teams[1]; W.LEAGUE = null; SFX.init();
      startMatch({ home: u, away: o, userSide: 'home', qlen: 180, difficulty: 0, exhibition: true, two: mode === 'two' || undefined, homeOff: u.offPB, homeDef: u.defPB, awayOff: o.offPB, awayDef: o.defPB, onEnd: () => { } });
      return;
    }
    if (mode === 'franchise') { hx.newLeague(); playFranchiseGame(); await sleep(60); hx.clickThrough(); await sleep(60); return; }
    if (mode === 'career' || mode === 'college') {
      const C = await hx.mkCareer(mode === 'career' ? 'WR' : 'QB');
      if (mode === 'college') { X30UI.mode = 'college'; W.X31C = null; }
      x30Kickoff(C.W, x30UserGame(C.W), 'full', () => { }); return;
    }
    throw new Error('unknown mode ' + mode);
  };
  // play a mode for ms of wall time with random input; returns a summary line
  hx.playFull = async function (mode, ms) {
    await hx.start(mode); await sleep(30);
    const e0 = hx.errs.length, t0 = performance.now(); let snaps = 0, last = null, cur = null;
    const keys = ['ArrowRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft'];
    while (performance.now() - t0 < ms && M.phase !== 'final') {
      for (let i = 0; i < 30; i++) {
        if (M.phase === 'presnap' && M.opts && !M.opts.lockPid && offC && offC().isUser && Math.random() < 0.05) { try { snapBall(); } catch (e) { } }
        if (M.phase === 'live' && M.play) {
          if (M.play !== last) { last = M.play; snaps++; }
          if (Math.random() < 0.05) { if (cur) KEYS[cur] = false; cur = keys[Math.random() < 0.55 ? 0 : Math.floor(Math.random() * 4)]; KEYS[cur] = true; }
          if (Math.random() < 0.03) KEYS[' '] = true;
        }
        try { hx.tick(1); } catch (e) { hx.errs.push('UPD ' + mode + ' ' + e.message + ' ' + (e.stack || '').split('\n')[1]); break; }
      }
      hx.clickThrough(); await sleep(4);
    }
    if (cur) KEYS[cur] = false;
    return { mode, phase: M.phase, snaps, errs: hx.errs.slice(e0) };
  };
  // tiny test runner
  let _tests = [];
  W.test = (name, fn) => _tests.push({ name, fn });
  W.runTest = async function (path) {
    // Feature files boot after first paint and re-assign the save helpers at top
    // level, so wait for them before stubbing — otherwise a stub could be
    // overwritten and a test could reach the player's real saves.
    if (W.FEATURES_READY && W.FEATURES_READY.then) { try { await W.FEATURES_READY; } catch (e) { } }
    hx.stubSaves(); _tests = [];
    const src = await (await fetch(path + '?' + Date.now())).text();
    eval(src);
    const fails = [], e0 = hx.errs.length;
    for (const T of _tests) {
      const t = { ok: (c, m) => { if (!c) fails.push(T.name + ': ' + m); } };
      try { await T.fn(t); } catch (e) { fails.push(T.name + ': THREW ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
    }
    const errs = hx.errs.slice(e0);
    return { pass: !fails.length && !errs.length, tests: _tests.length, fails, errs: errs.slice(0, 8) };
  };
})();
