// One-off: open the franchise hub HOME tab, measure page height, dump the
// vertical stack of panels, and save a full-page screenshot.
// Usage: node tools/home-measure.mjs [--out=.home-shots] [--port=9340]
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = k => (args.find(a => a.startsWith('--' + k + '=')) || '').split('=').slice(1).join('=');
const URL = opt('url') || 'http://localhost:8765/index.html';
const PORT = +(opt('port') || 9340);
const OUT = opt('out') || '.home-shots';
const W = +(opt('w') || 1280), H = +(opt('h') || 820);
const CHROME = opt('chrome') || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = join(process.cwd(), '.chrome-home-profile');
try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
mkdirSync(profile, { recursive: true });
mkdirSync(OUT, { recursive: true });
let chrome = null;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function json(path) {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}${path}`); if (r.ok) return await r.json(); } catch (e) { }
    await sleep(250);
  }
  throw new Error('Chrome did not start');
}
try { await json('/json/version'); } catch (e) {
  chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--mute-audio', '--no-first-run', '--no-default-browser-check',
    '--disable-breakpad', '--disable-crash-reporter', '--no-sandbox', '--window-size=1280,820',
    '--remote-debugging-address=127.0.0.1', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
}
let id = 0, ws, pending = new Map();
function send(method, params = {}) {
  return new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); });
}
async function ev(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, allowUnsafeEvalBlockedByCSP: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
  return r.result ? r.result.value : undefined;
}
try {
  const pages = await json('/json/list');
  const page = pages.find(p => p.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: URL + '?t=' + Date.now() });
  await sleep(1800);
  await ev(`Promise.race([(window.FEATURES_READY||Promise.resolve()).then(()=> 'ok'), new Promise(r=>setTimeout(()=>r('timeout'),30000))])`);
  await ev(`(async()=>{ const s=document.createElement('script'); s.src='tests/_harness.js?'+Date.now(); document.head.appendChild(s); await new Promise(r=>s.onload=r); return 'ok'; })()`);
  await ev(`hx.stubSaves(); 'ok'`);
  if (opt('off')) await ev(`window._x97off = true; 'ok'`);
  await ev(`(()=>{ const L = hx.newLeague(); L.xSet = { season: L.season, vals: {} }; Hub.tab='home'; Hub.show(); return L.phase + ' wk' + L.week; })()`);
  await sleep(600);
  const m = await ev(`(()=>{
    const b = document.getElementById('hubBody');
    const out = { viewport: innerHeight, page: document.documentElement.scrollHeight, body: b ? b.scrollHeight : null, items: [] };
    if (b) for (const el of b.children) {
      const h = el.querySelector('h3');
      const r = el.getBoundingClientRect();
      out.items.push({ tag: el.tagName + '.' + (el.className || ''), h3: h ? h.innerText.split('\\n')[0].slice(0, 40) : '', top: Math.round(r.top + scrollY), h: Math.round(r.height) });
    }
    const g = b && b.querySelector('.homegrid');
    if (g) out.grid = [...g.children].map(c => ({ cls: c.className, h: Math.round(c.getBoundingClientRect().height), hs: [...c.querySelectorAll('h3')].map(x => x.innerText.slice(0, 30)) }));
    if (g) for (const [ci, col] of [...g.children].entries()) out['col' + ci] = [...col.children].map(c => { const h = c.querySelector('h3'); return { tag: c.tagName + '.' + c.className, h3: h ? h.innerText.split('\\n')[0].slice(0, 34) : (c.className || c.tagName), h: Math.round(c.getBoundingClientRect().height) }; });
    const ng = document.querySelector('.nextgame');
    if (ng) { const r = ng.getBoundingClientRect(); out.nextgame = { top: Math.round(r.top + scrollY), h: Math.round(r.height) }; }
    out.gate = ['sitehead', 'hubTop', 'hubNav'].map(k => { const el = document.getElementById(k); return [k, el ? Math.round(el.getBoundingClientRect().height) : null]; });
    out.alerts = (window.hx && hx.errs) ? hx.errs.slice(0, 5) : null;
    out.folds = [...document.querySelectorAll('#hubBody .x97fold')].map(el => { const h = el.querySelector('h3'); return [h ? h.innerText.split('\\n')[0] : el.className, Math.round(el.getBoundingClientRect().height)]; });
    out.chain = (()=>{const a=[];let e=b;while(e&&e!==document.body){const c=getComputedStyle(e);a.push([e.id||e.className||e.tagName,c.display,c.columnCount,c.columnFill,c.float,c.overflowY,c.height]);e=e.parentElement;}return a;})();
    out.cols = (() => { const g2 = b && b.querySelector('.homegrid'); if (!g2) return null; return { kids: [...g2.children].map(c => { const r = c.getBoundingClientRect(); return [c.className, Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height), c.children.length]; }) }; })();
    out.masonry = (() => { const g2 = b && b.querySelector('.x97m'); if (!g2) return null; const cs = getComputedStyle(g2); return { display: cs.display, cols: cs.columnCount, cw: cs.columnWidth, gap: cs.columnGap, box: [Math.round(g2.getBoundingClientRect().width), Math.round(g2.getBoundingClientRect().height)], kids: [...g2.children].slice(0, 8).map(c => { const r = c.getBoundingClientRect(); return [c.className, Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.height)]; }) }; })();
    return out;
  })()`);
  console.log(JSON.stringify(m, null, 1));
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  writeFileSync(join(OUT, 'home.png'), Buffer.from(shot.data, 'base64'));
  console.log('screenshot: ' + join(OUT, 'home.png'));
} catch (e) { console.error(e.stack || e); process.exitCode = 2; }
finally { try { ws && ws.close(); } catch (e) { } try { chrome && chrome.kill(); } catch (e) { } await sleep(300); try { rmSync(profile, { recursive: true, force: true }); } catch (e) { } }
