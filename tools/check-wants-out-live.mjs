// Live probe for 1.57: loads the deployed game in a throwaway Chrome profile,
// writes a franchise save where an AI team's star has a stale "wants out" flag
// from when it was losing, then reloads so the real loadLeague path heals it and
// opens that player's card. A 2-0 team must lose the flag and the card must not
// say WANTS OUT. A 0-5 control team keeps the story, repriced from its record,
// and the card must name the team ("The Breakers are 0-5"), not its abbr.
// The profile is deleted afterwards and never sees the player's real saves.
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const PORT = 9345;
const URL = process.env.WOUT_URL || 'https://spicybeans15.github.io/pixel-gridiron/index.html';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = join(process.cwd(), '.wout-live-chrome-profile');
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
async function boot() {
  await sleep(1200);
  const ready = await ev(`Promise.race([(window.FEATURES_READY || Promise.resolve()).then(() => 'ok'), new Promise(r => setTimeout(() => r('timeout'), 30000))])`);
  if (ready !== 'ok') throw new Error('features did not boot: ' + ready);
  await ev(`(async () => { try { await LS.ready; } catch (e) { } return 'ok'; })()`);
}
async function reload() {
  await send('Page.reload', { ignoreCache: true });
  await boot();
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
  await send('Page.navigate', { url: URL + '?t=' + Date.now() });
  await boot();

  const out = {};
  out.version = await ev(`GAME_VERSION.n`);
  out.extrasSrc = await ev(`(document.querySelector('script[src*="extras12.js"]')||{}).src || ''`);
  out.hasSettle = await ev(`(async () => { const s = (document.querySelector('script[src*="extras12.js"]') || {}).src || ''; const t = await (await fetch(s)).text(); return t.indexOf('x12OutSettle') >= 0; })()`);

  // pick the best non-user team and give its top star a stale request while it is 2-0
  const seed = `(async () => {
    const L = newLeague(4, 'West Coast', '4-3 Over');
    L.slot = 1; window.LEAGUE = L;
    const t = L.teams.find(x => x.id !== L.user);
    t.w = 2; t.l = 0; t.t = 0;
    const p = t.roster.slice().sort((a, b) => b.ovr - a.ovr)[0];
    p.x12out = { tid: t.id, d: 0.21, s: L.season, w: 2 };
    t.block = [p.id]; t.blockWhy = {}; t.blockWhy[p.id] = 'Wants out · 21% off his usual price';
    saveLeague();
    for (let i = 0; i < 40 && !LS.get(slotKey(1)); i++) await new Promise(r => setTimeout(r, 100));
    return { saved: !!LS.get(slotKey(1)), tid: t.id, name: t.name, rec: t.w + '-' + t.l, pid: p.id, pos: p.pos };
  })()`;
  out.seedWinning = await ev(seed);
  await reload();

  out.winningOnLoad = await ev(`(async () => {
    const L = await loadLeague(1);
    if (!L) return { loaded: false };
    const s = ${JSON.stringify('')}, seed = ${JSON.stringify(out.seedWinning)};
    const t = L.teams.find(x => x.id === seed.tid);
    const p = t.roster.find(x => x.id === seed.pid);
    try { closeModal(); } catch (e) { }
    playerModal(p.id);
    await new Promise(r => setTimeout(r, 250));
    const html = (document.getElementById('modal') || {}).innerHTML || '';
    return {
      loaded: true, rec: t.w + '-' + t.l,
      stillFlagged: !!p.x12out,
      onBlock: (t.block || []).indexOf(p.id) >= 0,
      whyLeft: !!(t.blockWhy && t.blockWhy[p.id]),
      cardSaysOut: /WANTS OUT/.test(html),
      cardSaysPercent: /% less/.test(html),
    };
  })()`);

  // control: same star on a 0-5 team keeps the story, and the price must be current
  out.seedLosing = await ev(`(async () => {
    const L = LEAGUE, seed = ${JSON.stringify(out.seedWinning)};
    const t = L.teams.find(x => x.id === seed.tid);
    const p = t.roster.find(x => x.id === seed.pid);
    t.w = 0; t.l = 5; t.t = 0;
    p.x12out = { tid: t.id, d: 0.10, s: L.season, w: 2 };
    saveLeague();
    for (let i = 0; i < 40 && !LS.get(slotKey(1)); i++) await new Promise(r => setTimeout(r, 100));
    return { pid: p.id, name: t.name, saved: !!LS.get(slotKey(1)) };
  })()`);
  await reload();

  out.losingOnLoad = await ev(`(async () => {
    const L = await loadLeague(1);
    if (!L) return { loaded: false };
    const seed = ${JSON.stringify(out.seedWinning)};
    const t = L.teams.find(x => x.id === seed.tid);
    const p = t.roster.find(x => x.id === seed.pid);
    try { closeModal(); } catch (e) { }
    playerModal(p.id);
    await new Promise(r => setTimeout(r, 250));
    const html = (document.getElementById('modal') || {}).innerHTML || '';
    return {
      loaded: true, rec: t.w + '-' + t.l,
      stillFlagged: !!p.x12out,
      cardSaysOut: /WANTS OUT/.test(html),
      namesTeam: html.indexOf('The ' + t.name + ' are ' + t.w + '-' + t.l) >= 0,
      abbrAre: html.indexOf(t.abbr + ' are ') >= 0,
      stalePercent: /10% less/.test(html),
      currentPercent: /38% less/.test(html),
    };
  })()`);

  out.errs = await ev(`(window.hx && hx.errs ? hx.errs.slice(0, 8) : [])`);
  console.log('WOUTPROBE ' + JSON.stringify(out, null, 1));
} catch (e) {
  console.error(e.stack || e);
  process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch (e) { }
  try { chrome && chrome.kill(); } catch (e) { }
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
}
