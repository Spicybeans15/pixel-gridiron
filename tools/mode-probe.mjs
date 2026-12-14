// Multi-mode frame-pacing probe. Reproduces "open franchise, then college" and reports
// per-stage frame timing plus every requestAnimationFrame / setInterval that is still
// firing, with the stack of whatever started it.
// Usage: node tools/mode-probe.mjs [--port=8791] [--cdp=9451] [--match=5000] [--title-only]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const args = process.argv.slice(2);
const opt = k => (args.find(a => a.startsWith('--' + k + '=')) || '').split('=').slice(1).join('=');
const has = k => args.includes('--' + k) || args.some(a => a.startsWith('--' + k + '='));
const PORT = +(opt('port') || 8791);
const CDP = +(opt('cdp') || 9451);
const CHROME = opt('chrome') || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = process.cwd();
const URL_ = opt('url') || `http://localhost:${PORT}/index.html`;
const profile = join(ROOT, `.chrome-mode-profile-${PORT}`);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const file = normalize(join(ROOT, p));
    if (!file.startsWith(ROOT)) throw new Error('outside root');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch (e) { res.writeHead(404); res.end('not found'); }
});
await new Promise(r => server.listen(PORT, r));

let chrome = null;
try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
mkdirSync(profile, { recursive: true });
chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--mute-audio', '--no-first-run',
  '--disable-breakpad', '--no-sandbox', '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding', '--remote-debugging-address=127.0.0.1',
  `--remote-debugging-port=${CDP}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function json(path) {
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${CDP}${path}`); if (r.ok) return await r.json(); } catch (e) { }
    await sleep(250);
  }
  throw new Error('Chrome did not start');
}
let id = 0, ws; const pending = new Map();
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const n = ++id; pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result?.value;
}

// Instrument rAF + timers before any game script runs.
const INIT = `
window.__errs = [];
addEventListener('error', e => { window.__errs.push(String(e.message || e.error)); });
addEventListener('unhandledrejection', e => { window.__errs.push('rej: ' + String(e.reason)); });
window.__rafN = 0; window.__rafT = []; window.__traceRaf = 0;
window.__rafStacks = new Map();
const _raf = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = function (cb) {
  if (window.__traceRaf) {
    // the stack here points at the code asking for the next frame, i.e. the loop itself
    const st = (new Error().stack || '').split('\\n').slice(2, 6).join(' | ');
    window.__rafStacks.set(st, (window.__rafStacks.get(st) || 0) + 1);
  }
  return _raf(function (ts) {
    window.__rafN++;
    return cb(ts);
  });
};
window.__ints = new Map(); window.__intN = 0;
const _si = window.setInterval.bind(window), _ci = window.clearInterval.bind(window);
window.setInterval = function (fn, ms, ...a) {
  const st = (new Error().stack || '').split('\\n').slice(2, 5).join(' | ');
  const rec = { ms, ticks: 0, started: 0, st };
  const wid = _si(function () { rec.ticks++; window.__intN++; return typeof fn === 'function' ? fn.apply(this, a) : undefined; }, ms);
  window.__ints.set(wid, rec);
  return wid;
};
window.clearInterval = function (wid) { window.__ints.delete(wid); return _ci(wid); };
window.__snap = () => ({
  rafN: window.__rafN, intN: window.__intN,
  ints: [...window.__ints.entries()].map(([i, r]) => ({ i, ms: r.ms, ticks: r.ticks, st: r.st })),
});
window.__resetTrace = () => { window.__rafStacks = new Map(); window.__traceRaf = 1; window.__rafN = 0; window.__intN = 0; window.__ints.forEach(r => r.ticks = 0); };
window.__readTrace = () => {
  window.__traceRaf = 0;
  return { raf: [...window.__rafStacks.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([st, n]) => ({ n, st })),
    ints: [...window.__ints.values()].map(r => ({ ms: r.ms, ticks: r.ticks, st: r.st })).sort((a, b) => b.ticks - a.ticks) };
};
`;

try {
  const pages = await json('/json/list');
  const page = pages.find(p => p.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: INIT });
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  const cpu = +(opt('cpu') || 0);
  if (cpu) await send('Emulation.setCPUThrottlingRate', { rate: cpu });

  await send('Page.navigate', { url: URL_ });
  for (let i = 0; i < 200; i++) {
    const ok = await evaluate('document.readyState === "complete"').catch(() => false);
    if (ok) break;
    await sleep(100);
  }
  await evaluate(`Promise.race([(window.FEATURES_READY || Promise.resolve()).then(() => 'ok'), new Promise(r => setTimeout(() => r('timeout'), 45000))])`);
  await sleep(1200);

  const stage = async (name, ms = 2000) => {
    const before = await evaluate('window.__snap()');
    const frames = await evaluate(`(async () => {
      const d = []; let last = 0, stop = 0;
      await new Promise(r => {
        const f = ts => {
          if (!stop) { stop = ts + ${ms}; last = ts; requestAnimationFrame(f); return; }
          d.push(ts - last); last = ts;
          if (ts < stop) requestAnimationFrame(f); else r();
        };
        requestAnimationFrame(f);
      });
      return d;
    })()`);
    const after = await evaluate('window.__snap()');
    frames.sort((a, b) => a - b);
    return {
      name,
      screen: await evaluate(`(() => { const s = document.querySelector('.screen.on'); return s ? s.id : null; })()`),
      frames: frames.length,
      fps: +(frames.length / (ms / 1000)).toFixed(1),
      meanMs: +(frames.reduce((a, b) => a + b, 0) / frames.length).toFixed(2),
      p95Ms: +frames[Math.floor(frames.length * 0.95)].toFixed(2),
      maxMs: +frames[frames.length - 1].toFixed(2),
      rafPerSec: +(after.rafN - before.rafN).toFixed(0),
      intPerSec: +(after.intN - before.intN).toFixed(0),
      activeIntervals: after.ints.length,
      jsHeapMB: await evaluate('performance.memory ? +(performance.memory.usedJSHeapSize/1048576).toFixed(1) : null'),
    };
  };
  const trace = async (ms = 1000) => {
    await evaluate('window.__resetTrace()');
    await sleep(ms);
    return await evaluate('window.__readTrace()');
  };

  // entering modes through the real game functions a click would reach
  const enterFranchise = `(() => {
    const L = newLeague(0, Object.keys(OFF_PLAYBOOKS)[0], Object.keys(DEF_PLAYBOOKS)[0]);
    L.settings = { diff: 1, qlen: 120 }; L.slot = 1; window.LEAGUE = L; saveLeague();
    Hub.tab = 'home'; Hub.show(); return true;
  })()`;
  const enterCollege = `(() => {
    window.LEAGUE = null;
    const W = x30NewWorld(2026); X30UI.W = W; X30UI.mode = 'coach';
    x30StartCoach(W, 0, false); return true;
  })()`;
  const toTitle = `(() => { showTitle(); return true; })()`;

  const out = [];
  out.push(await stage('title-cold', 2000));
  const t0 = await trace(800);
  out.push({ traceAt: 'title-cold', ...t0 });

  await evaluate(enterFranchise); await sleep(600);
  out.push(await stage('franchise-hub', 2000));
  out.push({ traceAt: 'franchise-hub', ...(await trace(800)) });

  await evaluate(toTitle); await sleep(600);
  await evaluate(enterCollege); await sleep(700);
  out.push(await stage('college-home', 2000));
  out.push({ traceAt: 'college-home', ...(await trace(800)) });

  // leave college and go straight into a franchise match after having opened both modes
  await evaluate(toTitle); await sleep(400);
  await evaluate(enterFranchise); await sleep(600);
  out.push(await stage('franchise-hub-2nd', 2000));

  const matchMs = +(opt('match') || 5000);
  await evaluate(`(() => {
    const ts = xExTeams(); const h = ts[0], a = ts[1];
    window.LEAGUE = null;
    startMatch({ home: h, away: a, userSide: '', qlen: 180, difficulty: 0, exhibition: true,
      homeOff: h.offPB, homeDef: h.defPB, awayOff: a.offPB, awayDef: a.defPB });
    window.__auto = setInterval(() => { try { if (typeof M !== 'undefined' && M && M.phase === 'playcall') cpuOnlyContinue(); } catch (e) { window.__autoErr = (e && e.stack) || String(e); } }, 100);
    return true;
  })()`);
  await evaluate(`new Promise(r => { const t0 = performance.now(); (function chk() {
    if (typeof M !== 'undefined' && M && M.ents && M.ents.length > 0) return r('ready@' + Math.round(performance.now() - t0));
    if (performance.now() - t0 > 30000) return r('timeout'); setTimeout(chk, 100); })(); })`);
  out.push(await stage('match-after-both-modes', matchMs));
  out.push({ traceAt: 'match-after-both-modes', ...(await trace(800)) });

  const errors = await evaluate('(window.__errs||[]).slice(0,10)');
  console.log(JSON.stringify({ stages: out, errors }, null, 2));
} finally {
  try { ws && ws.close(); } catch (e) { }
  try { chrome && chrome.kill(); } catch (e) { }
  server.close();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
}
