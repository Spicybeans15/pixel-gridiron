// Minimal headless-Chrome test runner for Pixel Gridiron (no npm packages).
// Usage: node tools/browser-test.mjs [testfile ...] [--url=...] [--debug=...]
// Starts Chrome once, loads the in-page harness, and prints each test file's result.
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const files = args.filter(a => !a.startsWith('--'));
const opt = k => (args.find(a => a.startsWith('--' + k + '=')) || '').split('=').slice(1).join('=');
const URL = opt('url') || 'http://localhost:8766/index.html';
const PORT = +(opt('port') || 9333);
const CHROME = opt('chrome') || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const list = files.length ? files : ['tests/lint.js', 'tests/smoke.js'];
const profile = join(process.cwd(), '.chrome-test-profile');
let chrome = null;
try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
mkdirSync(profile, { recursive: true });

async function startChrome() {
  try { await json('/json/version'); return; } catch (e) { } // already running on this port
  chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--mute-audio', '--no-first-run', '--no-default-browser-check',
    '--disable-breakpad', '--disable-crash-reporter', '--no-sandbox',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    `--remote-debugging-address=127.0.0.1`, `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: 'ignore' });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function json(path) {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}${path}`); if (r.ok) return await r.json(); } catch (e) { }
    await sleep(250);
  }
  throw new Error('Chrome did not start');
}

let id = 0, ws, pending = new Map();
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const n = ++id; pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
}
async function evaluate(expression, awaitPromise = true) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true, allowUnsafeEvalBlockedByCSP: true });
  if (r.exceptionDetails) {
    const d = r.exceptionDetails;
    throw new Error((d.exception && (d.exception.description || d.exception.value)) || d.text);
  }
  return r.result ? r.result.value : undefined;
}

try {
  await startChrome();
  const pages = await json('/json/list');
  const page = pages.find(p => p.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      if (m.error) p.reject(new Error(m.error.message)); else p.resolve(m.result);
    }
  };
  await send('Page.enable'); await send('Runtime.enable');
  try { await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); } catch (e) { }
  await send('Page.navigate', { url: URL + (URL.includes('?') ? '&' : '?') + 't=' + Date.now() });
  await sleep(1800);
  // The feature tier now boots after first paint; wait for it explicitly so the
  // harness's save stubs are installed after every feature's top-level code has
  // run (several files re-assign the save helpers during boot).
  await evaluate(`Promise.race([
    (window.FEATURES_READY || Promise.resolve()).then(() => 'ok'),
    new Promise(r => setTimeout(() => r('timeout'), 30000))
  ])`);
  await evaluate(`(async()=>{ const s=document.createElement('script'); s.src='tests/_harness.js?'+Date.now(); document.head.appendChild(s); await new Promise(r=>s.onload=r); return 'ok'; })()`);
  let bad = 0;
  for (const f of list) {
    const r = await evaluate(`(async()=>{ try { return await runTest(${JSON.stringify(f)}); } catch(e) { return {pass:false,tests:0,fails:[String(e&&e.stack||e)],errs:[]}; } })()`);
    const line = `${f}: ${r.pass ? 'PASS' : 'FAIL'} (${r.tests} tests)`;
    console.log(line);
    if (!r.pass) {
      bad++;
      for (const x of (r.fails || []).slice(0, 30)) console.log('   FAIL ' + x);
      for (const x of (r.errs || []).slice(0, 12)) console.log('   ERR  ' + x);
    }
  }
  process.exitCode = bad ? 1 : 0;
} catch (e) {
  console.error(e.stack || e);
  process.exitCode = 2;
} finally {
  try { ws && ws.close(); } catch (e) { }
  try { chrome && chrome.kill(); } catch (e) { }
  await sleep(300);
  if (chrome) try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
}
