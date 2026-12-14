// Live probe for the 1.57 patch-notes rewrite: loads the deployed game in a
// throwaway Chrome profile, dismisses the beta heads-up, clicks the real
// PATCH NOTES button on the title screen, and reads what the modal shows.
// The latest entry must be framed as a bug fix ("a winning team could still
// say a player wants out") with the "Bug fix" bullet, and the old title must
// be gone. A screenshot is saved so the entry can be checked visually.
// The profile is deleted afterwards and never sees the player's real saves.
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PORT = 9347;
const URL = process.env.PN_URL || 'https://spicybeans15.github.io/pixel-gridiron/index.html';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = join(process.cwd(), '.pn-live-chrome-profile');
const shots = join(process.cwd(), '.pn-shots');
rmSync(profile, { recursive: true, force: true }); mkdirSync(profile, { recursive: true });
mkdirSync(shots, { recursive: true });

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
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(shots, name), Buffer.from(r.data, 'base64'));
}
async function boot() {
  await sleep(1200);
  const ready = await ev(`Promise.race([(window.FEATURES_READY || Promise.resolve()).then(() => 'ok'), new Promise(r => setTimeout(() => r('timeout'), 30000))])`);
  if (ready !== 'ok') throw new Error('features did not boot: ' + ready);
  await ev(`(async () => { try { await LS.ready; } catch (e) { } return 'ok'; })()`);
}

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
  try { await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); } catch (e) { }
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: URL + '?t=' + Date.now() });
  await boot();

  const out = {};
  out.version = await ev(`GAME_VERSION.n`);
  out.notesSrc = await ev(`(document.querySelector('script[src*="patchnotes.js"]') || {}).src || ''`);
  out.servedHasNewTitle = await ev(`(async () => {
    const s = (document.querySelector('script[src*="patchnotes.js"]') || {}).src || '';
    const t = await (await fetch(s)).text();
    return t.indexOf('Fixed: a winning team could still say a player wants out') >= 0;
  })()`);

  // the beta heads-up can sit over the title screen; close it first
  out.noticeDismissed = await ev(`(() => { const b = document.querySelector('[data-act="x34NoticeOk"]'); if (b) b.click(); return !!b; })()`);
  await sleep(250);

  out.buttonThere = await ev(`!!document.querySelector('[data-act="pnShow"]')`);
  out.clicked = await ev(`(() => { const b = document.querySelector('[data-act="pnShow"]'); if (!b) return false; b.click(); return true; })()`);
  await sleep(400);

  const latestSel = `#modal .pnList .pnEntry.latest`;
  out.shown = await ev(`(() => {
    const m = document.getElementById('modal');
    const e = document.querySelector('${latestSel}');
    if (!m || !m.classList.contains('on') || !e) return { open: false };
    const txt = e.innerText;
    const items = [...e.querySelectorAll('li')].map(li => li.textContent.trim());
    return {
      open: true,
      header: (document.querySelector('#modal h2') || {}).textContent || '',
      versionLine: (document.querySelector('#modal .small.muted') || {}).textContent || '',
      title: (e.querySelector('h3') || {}).textContent || '',
      latestBadge: /LATEST/.test((e.querySelector('h3') || {}).textContent || ''),
      text: txt,
      items,
      saysBugFix: /Bug fix:/.test(txt),
      oldTitleGone: txt.indexOf('The player card stops saying a 2-0 team wants out') < 0,
      namesWinningTeam: /winning team/i.test(txt) && /wants out/i.test(txt),
    };
  })()`);

  // the beta heads-up is scheduled 700ms after its script loads, so it can
  // arrive after the first check; close it again so the screenshot is clean
  out.noticeDismissed2 = await ev(`(() => { const b = document.querySelector('[data-act="x34NoticeOk"]'); if (b) b.click(); return !!b; })()`);
  await sleep(300);

  await ev(`(() => { const l = document.querySelector('#modal .pnList'); if (l) l.scrollTop = 0; return 'ok'; })()`);
  await sleep(200);
  await shot('patchnotes.png');

  out.errs = await ev(`(window.hx && hx.errs ? hx.errs.slice(0, 8) : [])`);
  console.log('PNPROBE ' + JSON.stringify(out, null, 1));
} catch (e) {
  console.error(e.stack || e);
  process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch (e) { }
  try { chrome && chrome.kill(); } catch (e) { }
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
}
