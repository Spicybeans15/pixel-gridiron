// Renders a contact sheet of player face cards through the real game code, so the
// portrait renderer can be eyeballed without launching the full UI.
// Usage: node tools/portrait-sheet.mjs [--port=8770] [--out=tools/portrait-sheet.png]
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const args = process.argv.slice(2);
const opt = k => (args.find(a => a.startsWith('--' + k + '=')) || '').split('=').slice(1).join('=');
const PORT = +(opt('port') || 8770);
const CDP = PORT + 600;
const CHROME = opt('chrome') || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = process.cwd();
const OUT = opt('out') || join(ROOT, 'tools', 'portrait-sheet.png');
const URL_ = `http://localhost:${PORT}/index.html`;
const profile = join(ROOT, `.chrome-portrait-profile-${PORT}`);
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
const sleep = ms => new Promise(r => setTimeout(r, ms));
try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
mkdirSync(profile, { recursive: true });

try {
  chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--mute-audio', '--no-first-run', '--disable-breakpad',
    '--no-sandbox', '--remote-debugging-address=127.0.0.1', `--remote-debugging-port=${CDP}`,
    `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

  async function json(path) {
    for (let i = 0; i < 80; i++) {
      try { const r = await fetch(`http://127.0.0.1:${CDP}${path}`); if (r.ok) return await r.json(); } catch (e) { }
      await sleep(250);
    }
    throw new Error('Chrome did not start');
  }

  const pages = await json('/json/list');
  const page = pages.find(p => p.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id; pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const evaluate = async expression => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result?.value;
  };

  await send('Page.enable'); await send('Runtime.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Page.navigate', { url: URL_ });
  for (let i = 0; i < 150; i++) {
    const ok = await evaluate('document.readyState === "complete"').catch(() => false);
    if (ok) break;
    await sleep(100);
  }
  // every feature file must have run before the portrait override exists
  await evaluate(`Promise.race([
    (window.FEATURES_READY || Promise.resolve()).then(() => 'ok'),
    new Promise(r => setTimeout(() => r('timeout'), 30000))
  ])`);

  const dataUrl = await evaluate(`(() => {
    const HAIR = X4_HAIR.map(h => h.k), BEARD = X4_BEARD.map(b => b.k);
    const SKIN = ['#f2d3b3', '#e0b48a', '#c98a5a', '#a2683f', '#7c4a2a', '#5a3420'];
    const TEAM = [
      { c1: '#8c1d2b', c2: '#f1e5c6', name: 'TIDE', abbr: 'TIDE' },
      { c1: '#123a73', c2: '#e9e9e9', name: 'BLUE', abbr: 'BLUE' },
      { c1: '#1f5c38', c2: '#d9d2a8', name: 'GREEN', abbr: 'GRN' },
    ];
    const looks = [];
    // one per hair style
    for (let i = 0; i < HAIR.length; i++) looks.push({ hair: HAIR[i], beard: BEARD[i % BEARD.length], hc: ['#17110d', '#3b2414', '#8a5a2b', '#c99a4e', '#ececec'][i % 5], skin: SKIN[i % SKIN.length] });
    // one per beard style
    for (let i = 0; i < BEARD.length; i++) looks.push({ hair: HAIR[(i * 5 + 3) % HAIR.length], beard: BEARD[i], hc: ['#17110d', '#4a2c16', '#e8d5a8', '#8a2b2b'][i % 4], skin: SKIN[(i * 2 + 1) % SKIN.length] });
    const Z = ${JSON.stringify(+(opt('zoom') || 1))};
    const pick = ${JSON.stringify(opt('pick'))};
    const chosen = pick ? pick.split(',').map(Number).filter(n => n >= 0 && n < looks.length).map(n => [looks[n], n]) : looks.map((lk, n) => [lk, n]);
    const cols = Math.min(${JSON.stringify(+(opt('cols') || 6))}, chosen.length), rows = Math.ceil(chosen.length / cols);
    const cw = 120 * Z, ch = 132 * Z;
    const sheet = document.createElement('canvas');
    sheet.width = cw * cols; sheet.height = ch * rows;
    const g = sheet.getContext('2d');
    g.imageSmoothingEnabled = true;
    const tmp = document.createElement('canvas'); tmp.width = cw; tmp.height = ch;
    chosen.forEach(([lk, n], at) => {
      x4Portrait(tmp, { id: 'sheet' + n, fn: 'Face', ln: 'Card' + n, skin: lk.skin, look: lk }, x4ColFor(TEAM[n % TEAM.length]));
      g.drawImage(tmp, (at % cols) * cw, Math.floor(at / cols) * ch);
    });
    return sheet.toDataURL('image/png');
  })()`);

  const b64 = String(dataUrl).replace(/^data:image\/png;base64,/, '');
  await writeFile(OUT, Buffer.from(b64, 'base64'));
  console.log('wrote', OUT);
} finally {
  try { ws && ws.close(); } catch (e) { }
  try { chrome && chrome.kill(); } catch (e) { }
  try { server.close(); } catch (e) { }
  try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
  process.exit(0);
}
