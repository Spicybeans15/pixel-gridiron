// Live alert-stack probe: loads the deployed game, starts a franchise match and
// measures #galerts behavior against the real shipped scripts (extras96):
// stack cap, repeat folding, suppression on blocking screens, and clearing at
// halftime.
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PORT = 9343;
const URL = process.env.ALERT_URL || 'https://spicybeans15.github.io/pixel-gridiron/index.html';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = join(process.cwd(), '.alert-probe-chrome-profile');
rmSync(profile, { recursive: true, force: true }); mkdirSync(profile, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));
let chrome, ws, id = 0; const pending = new Map();

async function json(path) {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}${path}`); if (r.ok) return await r.json(); } catch (e) { }
    await sleep(250);
  }
  throw new Error('Chrome did not start');
}
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const n = ++id; pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
}
async function ev(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, allowUnsafeEvalBlockedByCSP: true });
  if (r.exceptionDetails) {
    const d = r.exceptionDetails;
    throw new Error((d.exception && (d.exception.description || d.exception.value)) || d.text);
  }
  return r.result ? r.result.value : undefined;
}

const count = `document.getElementById('galerts').children.length`;

try {
  chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--mute-audio', '--no-first-run', '--no-default-browser-check',
    '--disable-breakpad', '--disable-crash-reporter', '--no-sandbox', '--window-size=1280,800',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--remote-debugging-address=127.0.0.1', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  await json('/json/version');
  const pages = await json('/json/list');
  const page = pages.find(p => p.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); if (m.error) p.reject(new Error(m.error.message)); else p.resolve(m.result); }
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: URL + '?t=' + Date.now() });
  await sleep(1500);
  const ready = await ev(`Promise.race([(window.FEATURES_READY || Promise.resolve()).then(() => 'ok'), new Promise(r => setTimeout(() => r('timeout'), 30000))])`);
  const version = await ev(`typeof GAME_VERSION !== 'undefined' ? GAME_VERSION.n : null`);
  const harness = readFileSync(join(process.cwd(), 'tests/_harness.js'), 'utf8');
  await ev(harness + '\n; "harness-ok"');
  await ev(`hx.stubSaves(); 'ok'`);
  // Start a short franchise game (2-minute quarters) so the probe reaches the
  // halftime panel and the final whistle quickly; the shipped path is the same.
  await ev(`(() => { hx.newLeague(); LEAGUE.settings = Object.assign({}, LEAGUE.settings, { qlen: 120 }); playFranchiseGame(); return 'ok'; })()`);
  await sleep(400);
  await ev(`hx.clickThrough(); 'ok'`);
  await sleep(120);

  const out = { ready, version, maxDuringPlay: 0, samples: 0, halfMax: 0 };

  // Play with the same input mix as the full-game driver: random snaps on user
  // plays, occasional keys, clickThrough each chunk.
  const playChunk = (n) => ev(`(() => {
    for (let i = 0; i < ${n}; i++) {
      // Tick through halftime so the timed show finishes, matching the full-game
      // driver; the outer loop samples the stack and waits for the half2 button.
      if (M.phase === 'final') break;
      if (M.phase === 'presnap' && M.opts && !M.opts.lockPid && offC && offC().isUser && Math.random() < 0.05) { try { snapBall(); } catch (e) { } }
      if (M.phase === 'live' && M.play) {
        if (Math.random() < 0.05) {
          const ks = ['ArrowRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft'];
          if (window._fk) KEYS[window._fk] = false;
          window._fk = ks[Math.random() < 0.55 ? 0 : Math.floor(Math.random() * 4)];
          KEYS[window._fk] = true;
        }
        if (Math.random() < 0.03) KEYS[' '] = true;
      }
      try { hx.tick(1); } catch (e) { hx.errs.push('UPD ' + e.message); break; }
    }
    return [M.phase, document.getElementById('galerts').children.length];
  })()`);

  out.forced = await ev(`(() => {
    const box = document.getElementById('galerts');
    box.innerHTML = '';
    for (let i = 0; i < 10; i++) gameAlert({ good: true, txt: 'PROBE ' + i });
    const afterTen = box.children.length;
    const keepsNewest = box.textContent.indexOf('PROBE 0') < 0 && box.textContent.indexOf('PROBE 9') >= 0;
    gameAlert({ good: true, txt: 'PROBE 9' });
    const repeatsFolded = (box.textContent.match(/PROBE 9/g) || []).length === 1;
    return { afterTen, keepsNewest, repeatsFolded };
  })()`);

  out.suppression = await ev(`(() => {
    const box = document.getElementById('galerts');
    const fin = document.getElementById('final'), pause = document.getElementById('pauseOv');
    const wasFin = fin.classList.contains('on'), wasPause = pause.classList.contains('on');
    const phase = M.phase;
    const res = {};
    box.innerHTML = ''; fin.classList.add('on');
    gameAlert({ good: true, txt: 'OVER FINAL' });
    res.final = box.children.length;
    fin.classList.remove('on');
    pause.classList.add('on');
    gameAlert({ good: true, txt: 'OVER PAUSE' });
    res.pause = box.children.length;
    pause.classList.remove('on');
    M.phase = 'halftime';
    gameAlert({ good: true, txt: 'OVER HALFTIME' });
    res.halftime = box.children.length;
    M.phase = phase;
    if (wasFin) fin.classList.add('on');
    if (wasPause) pause.classList.add('on');
    box.innerHTML = '';
    return res;
  })()`);

  out.strings = await ev(`(() => {
    const box = document.getElementById('galerts');
    box.innerHTML = '';
    gameAlert('NO PAUSES LEFT');
    const txt = box.textContent;
    return { renders: txt.indexOf('NO PAUSES LEFT') >= 0, noUndefined: txt.indexOf('undefined') < 0 };
  })()`);

  out.queueClear = await ev(`(() => {
    M.alerts = [{ txt: 'STALE 1' }, { txt: 'STALE 2' }];
    x96ClearAlerts();
    return document.getElementById('galerts').children.length === 0 && M.alerts.length === 0;
  })()`);

  // Play from kickoff to the final whistle. The halftime show is timed by
  // updates, so keep ticking through it and only touch the panel once the
  // second-half button appears.
  const phaseCounts = {};
  const note = p => { phaseCounts[p] = (phaseCounts[p] || 0) + 1; };
  let phase = await ev(`M.phase`);
  let halfSeen = false, panelSeen = false;
  out.halftime = { panel: false, stack: null, queued: null };

  for (let i = 0; i < 3000 && phase !== 'final'; i++) {
    const st = await playChunk(30);
    phase = st[0]; note(phase);
    out.samples++; out.maxDuringPlay = Math.max(out.maxDuringPlay, st[1]);

    if (phase === 'halftime') {
      halfSeen = true;
      out.halfMax = Math.max(out.halfMax, st[1]);
      if (!panelSeen && await ev(`!!document.querySelector('[data-act="half2"]')`)) {
        panelSeen = true;
        out.halftime = await ev(`(() => {
          const panel = !!document.querySelector('[data-act="half2"]');
          const box = document.getElementById('galerts');
          gameAlert({ good: true, txt: 'DURING HALFTIME' });
          return { panel, stack: box.children.length, queued: M.alerts.length };
        })()`);
        await ev(`(() => { const b = document.querySelector('[data-act="half2"]'); if (b) b.click(); return !!b; })()`);
        await sleep(250);
      }
      continue; // leave the halftime panel alone; no clickThrough
    }
    await ev(`hx.clickThrough(); 'ok'`);
  }
  out.reachedHalf = halfSeen ? 'halftime' : phase;
  out.reachedFinal = phase;
  out.phaseCounts = phaseCounts;
  out.lastStatus = await ev(`(() => ({ phase: M.phase, qtr: M.qtr, clock: Math.round(M.clock || 0), home: M.score.home, away: M.score.away, qlen: M.opts && M.opts.qlen }))()`);

  // Final panel: no stale toast, and fresh alerts must be ignored.
  await sleep(700);
  out.final = await ev(`(() => {
    const box = document.getElementById('galerts');
    const on = document.getElementById('final').classList.contains('on');
    const before = box.children.length;
    gameAlert({ good: true, txt: 'AFTER FINAL' });
    return { finalOn: on, stack: before, suppressed: box.children.length === 0 };
  })()`);
  out.resumedPhase = await ev(`M.phase`);
  out.errs = await ev(`hx.errs.slice(0, 10)`);
  console.log('ALERTPROBE ' + JSON.stringify(out, null, 1));
} catch (e) {
  console.error(e.stack || e);
  process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch (e) { }
  try { chrome && chrome.kill(); } catch (e) { }
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
}
