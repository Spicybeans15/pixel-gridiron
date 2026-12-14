// One-shot load/frame probe for Pixel Gridiron. Serves the project on a local port,
// loads index.html in headless Chrome with the cache disabled, and prints timing numbers.
// Usage: node tools/perf-probe.mjs [--port=8767] [--url=...] [--net=slow4g] [--cpu=4]
//        [--settle=2000] [--match=6000] [--profile=1]
//   --match=ms   start a CPU-vs-CPU exhibition game and sample that many ms of it
//   --profile    collect a V8 CPU profile during the frame sample and print the hot functions
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const args = process.argv.slice(2);
const opt = k => (args.find(a => a.startsWith('--' + k + '=')) || '').split('=').slice(1).join('=');
const has = k => args.includes('--' + k) || args.some(a => a.startsWith('--' + k + '='));
const PORT = +(opt('port') || 8767);
const CDP = +(opt('cdp') || 9334);
const CHROME = opt('chrome') || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = process.cwd();
const URL_ = opt('url') || `http://localhost:${PORT}/index.html`;
const profile = join(ROOT, `.chrome-perf-profile-${PORT}`);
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
if (opt('url')) server.close();

let chrome = null;
try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
mkdirSync(profile, { recursive: true });
chrome = spawn(CHROME, ['--headless=new', ...(has('gpu') ? [] : ['--disable-gpu']), '--mute-audio', '--no-first-run',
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

// turn a V8 CPU profile into self-time per function, top N
function hotFunctions(prof, limit = 12) {
  const byId = new Map(prof.nodes.map(n => [n.id, n]));
  const self = new Map(); let total = 0;
  prof.samples.forEach((sid, i) => {
    const us = prof.timeDeltas[i] || 0;
    total += us;
    self.set(sid, (self.get(sid) || 0) + us);
  });
  const agg = new Map();
  for (const [sid, us] of self) {
    const cf = (byId.get(sid) || {}).callFrame || {};
    const url = (cf.url || '').replace(/^.*\//, '').replace(/\?.*$/, '') || 'native';
    const key = `${cf.functionName || '(anon)'} · ${url}:${(cf.lineNumber || 0) + 1}`;
    agg.set(key, (agg.get(key) || 0) + us);
  }
  return [...agg.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit)
    .map(([fn, us]) => ({ fn, ms: +(us / 1000).toFixed(1), pct: +(us / total * 100).toFixed(1) }));
}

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
  await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__errs=[];addEventListener("error",e=>{window.__errs.push(String(e.message||e.error));});addEventListener("unhandledrejection",e=>{window.__errs.push("rej: "+String(e.reason));});' });
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  const cpu = +(opt('cpu') || 0);
  if (cpu) await send('Emulation.setCPUThrottlingRate', { rate: cpu });
  if (opt('net') === 'slow4g') await send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });

  const t0 = Date.now();
  await send('Page.navigate', { url: URL_ });
  for (let i = 0; i < 120; i++) {
    const ok = await evaluate('document.readyState === "complete"').catch(() => false);
    if (ok) break;
    await sleep(100);
  }
  const wall = Date.now() - t0;
  await sleep(+(opt('settle') || 2000));

  const load = await evaluate(`(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const res = performance.getEntriesByType('resource');
    const fcp = (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || null;
    return {
      scripts: res.filter(r => /\\.js(\\?|$)/.test(r.name)).length,
      resources: res.length,
      transferKB: Math.round(res.reduce((s, r) => s + (r.transferSize || 0), 0) / 1024),
      decodedKB: Math.round(res.reduce((s, r) => s + (r.decodedBodySize || 0), 0) / 1024),
      fcpMs: fcp && Math.round(fcp),
      dclMs: Math.round(nav.domContentLoadedEventEnd || 0),
      loadMs: Math.round(nav.loadEventEnd || 0),
      jsHeapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    };
  })()`);
  if (has('resources')) {
    const names = await evaluate(`performance.getEntriesByType('resource').map(r => r.name).filter(n => /\\.js(\\?|$)/.test(n))`);
    const counts = new Map();
    for (const n of names) counts.set(n, (counts.get(n) || 0) + 1);
    for (const [n, c] of [...counts].sort()) console.error(`${c > 1 ? c + 'x ' : '   '}${n}`);
  }

  // optional: start a CPU-vs-CPU exhibition game and let the plays run themselves
  const matchMs = +(opt('match') || 0);
  if (matchMs) {
    // The feature tier boots after first paint; start the match only once every
    // feature script's top-level code has run, so the probe measures the same game
    // a player sees and no late load can tear down the match it just started.
    await evaluate(`Promise.race([
      (window.FEATURES_READY || Promise.resolve()).then(() => 'ok'),
      new Promise(r => setTimeout(() => r('timeout'), 30000))
    ])`);
    await evaluate(`(() => {
      const ts = xExTeams(); const h = ts[0], a = ts[1];
      window.LEAGUE = null;
      startMatch({ home: h, away: a, userSide: '', qlen: 180, difficulty: 0, exhibition: true,
        homeOff: h.offPB, homeDef: h.defPB, awayOff: a.offPB, awayDef: a.defPB });
      window.__auto = setInterval(() => { try { if (typeof M !== 'undefined' && M && M.phase === 'playcall') cpuOnlyContinue(); } catch (e) { window.__autoErr = (e && e.stack) || String(e); } }, 100);
      return true;
    })()`);
    // The pregame rituals (anthem, coin toss, kickoff) play through M.bannerQ and can
    // run 10 s+ depending on which features are loaded. Sample the match itself, not
    // the cold open: wait until the kickoff has actually built the players on the field.
    await evaluate(`new Promise(r => {
      const t0 = performance.now();
      (function chk() {
        if (typeof M !== 'undefined' && M && M.ents && M.ents.length > 0) return r('ready@' + Math.round(performance.now() - t0));
        if (performance.now() - t0 > 30000) return r('timeout');
        setTimeout(chk, 100);
      })();
    })`);
  }

  if (has('profile')) { await send('Profiler.enable'); await send('Profiler.start'); }
  const sampleMs = matchMs || 2000;
  const verbose = has('verbose');
  const state = async tag => {
    if (!verbose) return;
    try {
      const s = await evaluate(`(() => { try { const t = document.getElementById('titleCv'); return { phase: M && M.phase, clock: window.M && Math.round(M.clock), loop: window.M && M._loop, gmTime: M && +M.time.toFixed(1), clock: M && Math.round(M.clock), score: M ? (M.score && (M.score.home + '-' + M.score.away)) : null, ents: M && M.ents ? M.ents.length : 0, titleOn: !!(t && t.offsetParent !== null) }; } catch (e) { return { err: String(e) }; } })()`);
      console.error(tag, JSON.stringify(s));
    } catch (e) { console.error(tag, 'state failed', e.message); }
  };
  await state('before');
  // sample in 1s slices so verbose runs can report state between them
  const slices = [];
  for (let s = 0; s < sampleMs; s += 1000) {
    const n = Math.min(1000, sampleMs - s);
    slices.push(...await evaluate(`(async () => {
      const d = []; let last = 0, stop = 0;
      await new Promise(r => {
        const f = ts => {
          if (!stop) { stop = ts + ${n}; last = ts; requestAnimationFrame(f); return; }
          d.push(ts - last); last = ts;
          if (ts < stop) requestAnimationFrame(f); else r();
        };
        requestAnimationFrame(f);
      });
      return d;
    })()`));
    await state('t+' + (s + n) + 'ms');
  }
  slices.sort((a, b) => a - b);
  const frames = { frames: slices.length, fps: +(slices.length / (sampleMs / 1000)).toFixed(1), meanMs: +(slices.reduce((a, b) => a + b, 0) / slices.length).toFixed(2), p95Ms: +slices[Math.floor(slices.length * 0.95)].toFixed(2), maxMs: +slices[slices.length - 1].toFixed(2) };
  let hot = null;
  if (has('profile')) {
    const { profile: prof } = await send('Profiler.stop');
    hot = hotFunctions(prof);
  }
  const matchState = matchMs ? await evaluate(`(() => { try { window.__auto && clearInterval(window.__auto); return { phase: M && M.phase, loop: M && M._loop, banner: M && M.banner ? M.banner.text : null, bq: M && M.bannerQ ? M.bannerQ.length : -1, paused: M && M.paused, gmTime: M && +M.time.toFixed(1), clock: M && Math.round(M.clock), ents: M && M.ents ? M.ents.length : 0, autoErr: window.__autoErr || null, errs: (window.__errs||[]).slice(0,3) }; } catch (e) { return null; } })()`) : null;

  console.log(JSON.stringify({ mode: matchMs ? 'match' : 'title', wallMsToLoad: wall, ...load, frames, matchState, hot }, null, 2));
} finally {
  try { ws && ws.close(); } catch (e) { }
  try { chrome && chrome.kill(); } catch (e) { }
  server.close();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
}
