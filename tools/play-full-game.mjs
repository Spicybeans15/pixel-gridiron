// Full-game live-site driver: loads the deployed game, injects the local test
// harness, starts a franchise match and plays it from kickoff to the final
// whistle with random input, screenshotting quarter breaks and the postgame.
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PORT = 9342;
const URL = process.env.PLAY_URL || 'https://spicybeans15.github.io/pixel-gridiron/index.html';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = join(process.cwd(), process.env.PLAY_OUT || '.full-game-shots');
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const profile = join(process.cwd(), '.full-game-chrome-profile');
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
const statusExpr = `(() => ({ phase: M.phase, qtr: M.qtr, clock: Math.round((M.clock || 0) * 10) / 10, home: M.score.home, away: M.score.away, band: !!(M.xBand && M.xBand.done), half2: !!document.querySelector('[data-act="half2"]') }))()`;

const keys = ['ArrowRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft'];
let curKey = null;

async function chunk(n) {
  const st = await ev(`(() => {
    for (let i = 0; i < ${n}; i++) {
      if (M.phase === 'final') break;
      // Halftime is a timed show (8s of updates, or SPACE to skip). Keep ticking
      // so the panel with the second-half button can appear.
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
      try { hx.tick(1); } catch (e) { hx.errs.push('UPD full ' + e.message + ' ' + (e.stack || '').split('\\n')[1]); break; }
    }
    return (${statusExpr});
  })()`);
  // While the halftime panel is up, leave it alone so the driver can screenshot
  // it and choose when to start the second half.
  if (st && st.phase === 'halftime') return st;
  await ev(`hx.clickThrough(); 'ok'`);
  return st;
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
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: URL + '?t=' + Date.now() });
  await sleep(1500);
  const ready = await ev(`Promise.race([(window.FEATURES_READY || Promise.resolve()).then(() => 'ok'), new Promise(r => setTimeout(() => r('timeout'), 30000))])`);
  console.log('READY ' + ready);
  const harnessSrc = readFileSync(join(process.cwd(), 'tests/_harness.js'), 'utf8');
  await ev(harnessSrc + '\n; "harness-ok"');
  await ev(`hx.stubSaves(); 'ok'`);
  await ev(`hx.start('franchise')`);
  await sleep(400);
  await shot('00-kickoff');

  const team = await ev(`(() => { const t = userTeam(); return { abbr: t.abbr, qlen: (LEAGUE.settings && LEAGUE.settings.qlen) || 180, opp: M.T[M.userSide === 'home' ? 'away' : 'home'].team.abbr }; })()`).catch(() => null);
  console.log('GAME ' + JSON.stringify(team));

  let prevQtr = 0, prevPhase = null;
  const shots = new Set();
  const quarters = {};
  let actionQ2 = false, actionQ4 = false, htShow = false, htPanel = false;
  const t0 = Date.now();
  let iter = 0;

  for (; iter < 6000; iter++) {
    const st = await chunk(30);
    if (!st) break;

    if (st.phase === 'halftime') {
      if (!htShow) { htShow = true; await shot('04-halftime-show'); console.log('HALFTIME show ' + st.away + '-' + st.home); }
      if (st.half2 && !htPanel) {
        htPanel = true;
        await sleep(150);
        await shot('05-halftime-panel');
        await ev(`(() => { const b = document.querySelector('[data-act="half2"]'); if (b) b.click(); return !!b; })()`);
        console.log('HALF2 clicked');
      }
      prevPhase = st.phase;
      continue;
    }

    if (st.qtr !== prevQtr && st.qtr >= 1 && st.qtr <= 5 && !shots.has('q' + st.qtr)) {
      shots.add('q' + st.qtr);
      quarters['q' + st.qtr] = { home: st.home, away: st.away, clock: st.clock };
      const num = st.qtr === 1 ? '01' : st.qtr === 2 ? '02' : st.qtr === 3 ? '06' : st.qtr === 4 ? '07' : '08';
      await shot(num + '-q' + st.qtr);
      console.log('QTR ' + st.qtr + ' ' + st.away + '-' + st.home + ' clock ' + st.clock);
    }
    prevQtr = st.qtr;
    prevPhase = st.phase;

    if (!actionQ2 && st.qtr === 2 && st.phase === 'live') { actionQ2 = true; await shot('03-q2-action'); }
    if (!actionQ4 && st.qtr === 4 && st.phase === 'live') { actionQ4 = true; await shot('09-q4-action'); }

    if (st.phase === 'final') break;
  }
  console.log('LOOPDONE iter=' + iter + ' wallms=' + (Date.now() - t0));

  // Final state + leaders, plus the quarter line.
  const final = await ev(`(() => {
    const st = Object.values(M.stats).filter(x => x.p && !x.p._filler);
    const best = k => { const s = st.filter(x => x[k]).sort((a,b) => b[k] - a[k])[0]; return s ? s : null; };
    const grab = (k, f) => { const s = best(k); return s ? f(s) : null; };
    return {
      phase: M.phase, home: M.score.home, away: M.score.away,
      qs: JSON.parse(JSON.stringify(M.qs)),
      teams: { home: M.T.home.team.abbr, away: M.T.away.team.abbr },
      leaders: {
        pass: grab('pyds', s => ({ n: pname(s.p), cmp: s.cmp || 0, att: s.att || 0, yds: s.pyds, td: s.ptd || 0, int: s.int || 0 })),
        rush: grab('rush', s => ({ n: pname(s.p), car: s.car || 0, yds: s.rush, td: s.rutd || 0 })),
        rec: grab('ryds', s => ({ n: pname(s.p), rec: s.rec || 0, yds: s.ryds, td: s.rtd || 0 })),
        tkl: grab('tkl', s => ({ n: pname(s.p), tkl: s.tkl })),
        sack: grab('sack', s => ({ n: pname(s.p), sack: s.sack })),
        dint: grab('dint', s => ({ n: pname(s.p), dint: s.dint })),
      },
      injuries: M.injList.map(x => ({ team: M.T[x.side].team.abbr, pos: x.p.pos, name: pname(x.p), type: x.inj.type, wk: x.inj.season ? 'season' : x.inj.wk })),
      scoring: M.pbp.filter(x => /TOUCHDOWN|FIELD GOAL|SAFETY|2-PT|TWO/i.test(x.txt)).slice(-20).map(x => 'Q' + x.q + ' ' + x.clk + ' ' + x.txt + ' [' + x.sc + ']'),
      pbpN: M.pbp.length,
      errs: hx.errs.slice(0, 20),
    };
  })()`);
  console.log('FINAL ' + JSON.stringify(final, null, 1).slice(0, 4000));
  await sleep(300);
  await shot('10-final');

  // Box score from the final screen, then continue to the franchise hub.
  const boxClicked = await ev(`(() => { const b = document.querySelector('#final [data-act="boxScore"]'); if (b) b.click(); return !!b; })()`);
  await sleep(500);
  await shot('11-box-score');
  console.log('BOXCLICK ' + boxClicked);
  await ev(`closeModal(); 'ok'`);
  await sleep(250);
  const cont = await ev(`(() => { const b = document.querySelector('#final [data-act="finishGame"]'); if (b) b.click(); return !!b; })()`);
  await sleep(900);
  await shot('12-postgame-hub');
  const post = await ev(`(() => ({ phase: M ? M.phase : null, week: window.LEAGUE ? LEAGUE.week : null, tab: window.Hub ? Hub.tab : null, finalOn: !!document.querySelector('#final.on'), errs: hx.errs.slice(0, 20) }))()`);
  console.log('POST ' + JSON.stringify(post));
  console.log('DONE');
} catch (e) {
  console.error(e.stack || e);
} finally {
  try { ws && ws.close(); } catch (e) { }
  try { chrome && chrome.kill(); } catch (e) { }
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
}
