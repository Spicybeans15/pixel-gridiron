// One-off play-through driver: launches headless Chrome against the local server,
// sets up real franchise state, walks the new v153 screens and plays a match,
// capturing screenshots at each step.
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PORT = 9341;
const URL = process.env.PLAY_URL || 'http://localhost:8766/index.html';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = join(process.cwd(), process.env.PLAY_OUT || '.play-shots');
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const profile = join(process.cwd(), '.play-chrome-profile');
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
async function ev(expression, awaitPromise = true) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true, allowUnsafeEvalBlockedByCSP: true });
  if (r.exceptionDetails) {
    const d = r.exceptionDetails;
    throw new Error((d.exception && (d.exception.description || d.exception.value)) || d.text);
  }
  return r.result ? r.result.value : undefined;
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
  console.log('SHOT ' + name);
}

const steps = [];
function step(name, fn) { steps.push({ name, fn }); }

step('title', async () => {
  await sleep(1200);
  await shot('01-title');
});

step('hub', async () => {
  await ev(`(() => { hx.stubSaves(); const L = hx.newLeague(); L.week = 5; L.phase = 'regular';
    L.news = ['GRIDIRON GIANTS HOLD OFF A LATE RALLY IN SEATTLE', 'ROOKIE RECEIVER NAMED PLAYER OF THE WEEK', 'STAR LINEBACKER SIGNS A FOUR-YEAR EXTENSION'];
    try { x95Recap(); } catch (e) { }
    Hub.tab = 'home'; Hub.show(); return 'ok'; })()`);
  await sleep(700);
  await ev(`(() => { if (window._x3SeasonOpen && typeof x3LockIn === 'function') x3LockIn(); Hub.show(); return 'ok'; })()`);
  await sleep(700);
  const dbg = await ev(`(() => { if (window._x7Ask && typeof x7PickStr === 'function') x7PickStr('random', true);
    closeModal(); Hub.show();
    const L = window.LEAGUE;
    return 'ask=' + window._x7Ask + ' str=' + x7ClassStr() + ' n=' + (L.draftClass || []).length + ' sc0=' + !!(L.draftClass && L.draftClass[0] && L.draftClass[0].sc); })()`);
  console.log('DBG ' + dbg);
  await sleep(600);
  await ev(`(() => { if (window._x7Ask && typeof x7PickStr === 'function') x7PickStr('random', true); Hub.show(); return 'ok'; })()`);
  await sleep(400);
  await sleep(500);
  await shot('02-hub-home');
});

step('player-card', async () => {
  const r = await ev(`(() => { const t = userTeam(); const p = t.roster.slice().sort((a,b)=>calcOvr(b.pos,b.a)-calcOvr(a.pos,a.a))[0];
    playerModal(p.id); return p.pos + ' ' + calcOvr(p.pos, p.a) + ' tag=' + xA4Tag(p) + ' tier=' + x95Tier(calcOvr(p.pos,p.a)).k; })()`);
  console.log('PLAYER ' + r);
  await sleep(400);
  await shot('03-player-card');
  await ev(`closeModal(); 'ok'`);
});

step('free-agency', async () => {
  await ev(`(() => { const L = LEAGUE; L.phase = 'fa'; L.faDay = 0; Hub.tab = 'fa'; Hub.show(); return 'ok'; })()`);
  await sleep(700);
  await ev(`(() => { if (window._x7Ask && typeof x7PickStr === 'function') x7PickStr('random', true);
    Hub.render(); return 'ask=' + window._x7Ask; })()`);
  await sleep(500);
  await shot('04-free-agency-frenzy');
  await ev(`(() => { const b = document.querySelector('[data-act="xA4Round"]'); if (b) b.click(); return 'clicked=' + !!b; })()`);
  await sleep(700);
  await shot('05-free-agency-round2');
});

step('draft-ticker', async () => {
  await ev(`(() => { const L = LEAGUE;
    startDraft(L.teams.slice());
    L.draft.pick = 4;
    L.draft.log = [
      { pick: 4, round: 1, tid: 0, txt: 'R1 #4 BUF: WR JOE SMITH (Alabama)' },
      { pick: 3, round: 1, tid: 1, txt: 'R1 #3 MIA: CB CARL JONES (LSU)' },
      { pick: 2, round: 1, tid: 2, txt: 'R1 #2 SF: QB DANTE HILL (Ohio State)' },
      { pick: 1, round: 1, tid: 3, txt: 'R1 #1 TEN: EDGE MARCUS LEE (Georgia)' },
    ];
    Hub.tab = 'scout'; Hub.show(); return 'ok'; })()`);
  await sleep(500);
  await shot('06-draft-ticker');
});

step('camp-battles', async () => {
  await ev(`(() => { const L = LEAGUE; L.phase = 'regular'; L.week = 1; delete L.x12camp;
    const t = userTeam(); const qbs = t.roster.filter(p => p.pos === 'QB'); if (qbs.length > 1) qbs[1].ovr = qbs[0].ovr;
    x12CampModal(); return 'ok'; })()`);
  await sleep(500);
  await shot('07-camp-battles');
  await ev(`closeModal(); 'ok'`);
});

step('match-start', async () => {
  await ev(`hx.start('franchise')`);
  await sleep(800);
  await shot('08-match-playcall');
});

step('match-live', async () => {
  await ev(`hx.clickThrough(); 'ok'`);
  await sleep(300);
  for (let i = 0; i < 40; i++) {
    const live = await ev(`(async () => { hx.tick(30); hx.clickThrough(); return M && M.phase; })()`);
    if (live === 'live') break;
    await sleep(80);
  }
  await ev(`hx.tick(24); 'ok'`);
  await sleep(200);
  await shot('09-match-live');
});

step('replay', async () => {
  const r = await ev(`hx.tick(70); const fr = M.rec ? M.rec.frames.length : 0; startReplay(); 'frames=' + fr + ' phase=' + M.phase`);
  console.log('REPLAY ' + r);
  await sleep(300);
  await shot('10-replay-hud');
  await ev(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', bubbles: true })); 'ok'`);
  await sleep(250);
  await shot('11-replay-paused');
  await ev(`for (let i = 0; i < 5; i++) window.dispatchEvent(new KeyboardEvent('keydown', { key: ']', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', bubbles: true })); 'ok'`);
  await sleep(250);
  await shot('12-replay-noted');
});

step('errors', async () => {
  const r = await ev(`JSON.stringify(hx.errs.slice(0, 20))`);
  console.log('HARNESS ERRS ' + r);
});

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
  await ev(`Promise.race([(window.FEATURES_READY || Promise.resolve()).then(() => 'ok'), new Promise(r => setTimeout(() => r('timeout'), 30000))])`);
  // The harness is not published on the live site (Jekyll skips underscore files),
  // so read it from disk and evaluate it in the page instead of loading a script tag.
  const harnessSrc = readFileSync(join(process.cwd(), 'tests/_harness.js'), 'utf8');
  await ev(harnessSrc + '\n; "harness-ok"');
  for (const s of steps) {
    try { await s.fn(); }
    catch (e) { console.log('STEP FAIL ' + s.name + ': ' + (e.message || e)); }
  }
  console.log('DONE');
} catch (e) {
  console.error(e.stack || e);
} finally {
  try { ws && ws.close(); } catch (e) { }
  try { chrome && chrome.kill(); } catch (e) { }
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
}
