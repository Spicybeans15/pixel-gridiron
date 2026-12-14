// Live probe for 1.56: loads the deployed game in a throwaway Chrome profile,
// writes a franchise save with a stale "wants out" request on a 2-0 team, then
// reloads so the real loadLeague path heals it. Checks the home LOCKER ROOM
// card, the news feed and the inbox badge. A 0-3 control save proves losing
// teams keep their request. The profile is deleted afterwards and never sees
// the player's real saves.
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const PORT = 9344;
const URL = process.env.TREQ_URL || 'https://spicybeans15.github.io/pixel-gridiron/index.html';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = join(process.cwd(), '.treq-live-chrome-profile');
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
  out.leagueSrc = await ev(`(document.querySelector('script[src*="league.js"]')||{}).src || ''`);
  out.hasSettle = await ev(`(async () => { const s = (document.querySelector('script[src*="league.js"]') || {}).src || ''; const t = await (await fetch(s)).text(); return t.indexOf('settleTradeRequests') >= 0; })()`);

  // --- seed a 2-0 save with a stale request and an open inbox message ---
  const seed = `(async () => {
    const L = newLeague(4, 'West Coast', '4-3 Over');
    L.slot = 1; window.LEAGUE = L;
    const u = L.teams[L.user];
    u.w = 2; u.l = 0; u.t = 0; L.week = 3;
    for (const p of u.roster) p.mor = 70;
    const p = u.roster[3] || u.roster[0];
    p.tradeReq = { reason: 'Old story from week 2', kind: 'money', season: L.season, week: 2 };
    L.xInbox = [{ id: 1, s: L.season, wk: 2, from: 'AGENT', subj: p.pos + ' ' + p.fn + ' ' + p.ln + ' has requested a trade', body: 'Old story from week 2', acts: [{ l: 'VIEW PLAYER', act: 'player', id: p.id }], read: false, prio: 2 }];
    L.xInK = [];
    saveLeague();
    for (let i = 0; i < 40 && !LS.get(slotKey(1)); i++) await new Promise(r => setTimeout(r, 100));
    return { saved: !!LS.get(slotKey(1)), pid: p.id, pos: p.pos, name: p.fn + ' ' + p.ln };
  })()`;
  out.seedWinning = await ev(seed);
  await reload();

  out.winningOnLoad = await ev(`(async () => {
    const L = await loadLeague(1);
    if (!L) return { loaded: false };
    try { closeModal(); } catch (e) { }
    Hub.tab = 'home'; Hub.show();
    await new Promise(r => setTimeout(r, 200));
    const u = L.teams[L.user];
    const mail = (L.xInbox || []).find(m => /requested a trade/i.test(m.subj || ''));
    const inboxHtml = typeof x7InboxHtml === 'function' ? x7InboxHtml() : '';
    return {
      loaded: true, rec: u.w + '-' + u.l,
      reqsLeft: u.roster.filter(p => p.tradeReq).length,
      treqCards: document.querySelectorAll('.treq').length,
      lockerSaysGood: /The locker room is in good shape/.test(document.getElementById('hubBody').innerHTML),
      newsWithdrawn: (L.news || []).some(n => /withdrawn his trade request/.test(n)),
      mailDone: mail ? mail.done : null,
      inboxShowsWithdrawn: /WITHDRAWN/.test(inboxHtml),
      inboxButtonsStillLive: /has requested a trade/.test(inboxHtml) && /data-act="player"/.test(inboxHtml),
    };
  })()`);

  // --- control: a 0-3 save keeps its live request on load ---
  out.seedLosing = await ev(`(async () => {
    const L = LEAGUE, u = L.teams[L.user];
    u.w = 0; u.l = 3; u.t = 0; L.week = 4;
    for (const p of u.roster) p.mor = 70;
    const p = u.roster[3] || u.roster[0];
    p.tradeReq = { reason: 'Still unhappy', kind: 'role', season: L.season, week: 4 };
    L.xInbox = [{ id: 2, s: L.season, wk: 4, from: 'AGENT', subj: p.pos + ' ' + p.fn + ' ' + p.ln + ' has requested a trade', body: 'Still unhappy', acts: [{ l: 'VIEW PLAYER', act: 'player', id: p.id }], read: false, prio: 2 }];
    saveLeague();
    for (let i = 0; i < 40 && !LS.get(slotKey(1)); i++) await new Promise(r => setTimeout(r, 100));
    return { pid: p.id, saved: !!LS.get(slotKey(1)) };
  })()`);
  await reload();

  out.losingOnLoad = await ev(`(async () => {
    const L = await loadLeague(1);
    if (!L) return { loaded: false };
    try { closeModal(); } catch (e) { }
    Hub.tab = 'home'; Hub.show();
    await new Promise(r => setTimeout(r, 200));
    const u = L.teams[L.user];
    return {
      loaded: true, rec: u.w + '-' + u.l,
      reqsLeft: u.roster.filter(p => p.tradeReq).length,
      treqCards: document.querySelectorAll('.treq').length,
    };
  })()`);

  out.errs = await ev(`(window.hx && hx.errs ? hx.errs.slice(0, 8) : [])`);
  console.log('TREQPROBE ' + JSON.stringify(out, null, 1));
} catch (e) {
  console.error(e.stack || e);
  process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch (e) { }
  try { chrome && chrome.kill(); } catch (e) { }
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
}
