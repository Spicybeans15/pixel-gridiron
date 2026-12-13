// Two-tab end-to-end check of the online match in ?h2hlocal=1 mode.
// usage: node tools/h2h-local-test.mjs [--url=http://127.0.0.1:8777/index.html]
const args = process.argv.slice(2);
const opt = k => (args.find(a => a.startsWith('--' + k + '=')) || '').split('=').slice(1).join('=');
const URL = opt('url') || 'http://127.0.0.1:8777/index.html';
const PORT = 9333;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function newPage() {
  const r = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(URL + '?h2hlocal=1&t=' + Date.now())}`, { method: 'PUT' });
  return await r.json();
}
async function connect(page) {
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const n = ++id; pending.set(n, m => m.error ? rej(new Error(m.error.message)) : res(m.result));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const evalx = async (expression, awaitPromise = true) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && (r.exceptionDetails.exception.description || r.exceptionDetails.exception.value)) || r.exceptionDetails.text);
    return r.result ? r.result.value : undefined;
  };
  await send('Runtime.enable');
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try { if (await evalx('document.readyState') === 'complete' && await evalx('typeof startMatch') === 'function') { ready = true; break; } } catch (e) { }
    await sleep(200);
  }
  if (!ready) throw new Error('page did not load');
  return { ws, evalx, send };
}

const pages = [];
try {
  const pa = await newPage(), pb = await newPage();
  const A = await connect(pa), B = await connect(pb);
  pages.push(A, B);
  try { await A.send('Page.bringToFront'); } catch (e) { }
  const row = { id: 'LOCAL1', from_id: 'A', to_id: 'B', from_team: 2, to_team: 7, qlen: 120, status: 'accepted', created_at: new Date().toISOString() };
  await A.evalx(`localStorage.setItem('pg_x86row_${row.id}', ${JSON.stringify(JSON.stringify(row))}); 'ok'`);
  await B.evalx(`localStorage.setItem('pg_x86row_${row.id}', ${JSON.stringify(JSON.stringify(row))}); 'ok'`);
  const setup = `
    (async()=>{
      const row = JSON.parse(localStorage.getItem('pg_x86row_LOCAL1'));
      const link = await x86Connect(row, window.__role, ()=>{}, {name:'FRIEND'});
      await x87Begin(row, window.__side, 'FRIEND', link);
      return 'started';
    })()`;
  await A.evalx(`window.__role='ref'; window.__side='home'; ${setup}`);
  await B.evalx(`window.__role='guest'; window.__side='away'; ${setup}`);
  console.log('stateA', await A.evalx(`({role:X87.role,link:!!X87.link,ended:X87.ended,inStart:X87.inStart,M:!!M,local:x86Local()})`));
  console.log('stateB', await B.evalx(`({role:X87.role,link:!!X87.link,ended:X87.ended,inStart:X87.inStart,M:!!M,local:x86Local()})`));
  let ok = false;
  for (let i = 0; i < 100; i++) {
    const a = await A.evalx(`({has:!!M, started:X87.started, phase:M&&M.phase, tick:X87.tick, err:window.__e||''})`).catch(e => ({ err: e.message }));
    const b = await B.evalx(`({has:!!M, started:X87.started, phase:M&&M.phase, tick:X87.tick})`).catch(e => ({ err: e.message }));
    if (i % 10 === 0) console.log('wait', i, a, b);
    if (a.has && b.has && a.started && b.started) { ok = true; break; }
    await sleep(200);
  }
  if (!ok) throw new Error('matches did not start');
  console.log('started', await A.evalx(`({tick:X87.tick, phase:M.phase, score:M.score, qtr:M.qtr, clock:M.clock})`), await B.evalx(`({tick:X87.tick, phase:M.phase, score:M.score, qtr:M.qtr, clock:M.clock})`));
  await sleep(1200);
  const a1 = await A.evalx(`({tick:X87.tick, phase:M.phase, clock:M.clock, score:M.score, banner:M.banner, bq:(M.bannerQ||[]).length, paused:M.paused, time:M.time, loop:M._loop})`);
  const b1 = await B.evalx(`({tick:X87.tick, phase:M.phase, clock:M.clock, score:M.score, banner:M.banner, bq:(M.bannerQ||[]).length, paused:M.paused, time:M.time, loop:M._loop})`);
  console.log('after 1.2s', a1, b1);
  // run the pre-game banners and the kickoff (press the kicking side's action twice)
  for (let i = 0; i < 90; i++) {
    const st = await A.evalx(`({phase:M.phase, bs:(typeof x5BallSide==='function'?x5BallSide():M.poss), km:M.km&&M.km.stage})`);
    if (i % 10 === 0) console.log('play in', st);
    if (st.phase === 'playcall') break;
    if (st.phase === 'kickaim') {
      await A.evalx(`x87Queue([${st.bs === 'home' ? "'h'" : "'a'"} ,'act',true]); 'ok'`);
      await sleep(250);
    }
    await sleep(250);
  }
  console.log('playcall?', await A.evalx(`({phase:M.phase, cls:document.querySelector('#pc').className, disp:getComputedStyle(document.querySelector('#pc')).display, pc:document.querySelector('#pc').classList.contains('on'), txt:document.querySelector('#pc').textContent.slice(0,90), cards:document.querySelectorAll('#pc .pcard').length})`), await B.evalx(`({phase:M.phase, cls:document.querySelector('#pc').className, disp:getComputedStyle(document.querySelector('#pc')).display, pc:document.querySelector('#pc').classList.contains('on'), txt:document.querySelector('#pc').textContent.slice(0,90), cards:document.querySelectorAll('#pc .pcard').length})`));
  for (const P of [A, B]) {
    await P.evalx(`(()=>{ if (!M||M.phase!=='playcall') return 'no'; const b=document.querySelector('#pc .pcard'); if(b) { b.click(); return b.textContent.slice(0,40); } return 'no card'; })()`);
  }
  await sleep(800);
  const a2 = await A.evalx(`({tick:X87.tick, phase:M.phase, down:M.down, poss:M.poss})`);
  const b2 = await B.evalx(`({tick:X87.tick, phase:M.phase, down:M.down, poss:M.poss})`);
  console.log('after picks', a2, b2);
  // snap if waiting, then hold right for the offense
  for (let i = 0; i < 20; i++) {
    const st = await A.evalx(`({phase:M.phase, poss:M.poss})`);
    if (st.phase === 'live' || st.phase === 'post') break;
    if (st.phase === 'presnap') {
      await A.evalx(`x87Queue([${st.poss === 'home' ? "'h'" : "'a'"} ,'act',true]); 'ok'`);
    }
    await sleep(200);
  }
  console.log('live?', await A.evalx(`M.phase`), await B.evalx(`M.phase`));
  // send a held input from the host and compare positions after a second
  await A.evalx(`x87Queue(['h','right',true]); 'ok'`);
  await sleep(1000);
  await A.evalx(`x87Queue(['h','right',false]); 'ok'`);
  const a3 = await A.evalx(`({tick:X87.tick, x:(M.ctrlEnt&&M.ctrlEnt.x)||0, phase:M.phase})`);
  const b3 = await B.evalx(`({tick:X87.tick, x:(M.ctrlEnt&&M.ctrlEnt.x)||0, phase:M.phase})`);
  const dbg = `({tick:X87.tick, phase:M.phase, poss:M.poss, ctrl:M.ctrlEnt&&M.ctrlEnt.id, cx:M.ctrlEnt&&+M.ctrlEnt.x.toFixed(2), x5d:M.x5d&&M.x5d.id, dx:M.x5d&&+M.x5d.x.toFixed(2), holder:M.ball&&M.ball.holder&&M.ball.holder.id, ents:M.ents.length, hu:M.T.home.isUser, au:M.T.away.isUser, play:M.play&&M.play.op.n})`;
  console.log('dbgA', await A.evalx(dbg));
  console.log('dbgB', await B.evalx(dbg));
  console.log('after run', a3, b3);
  // the guest moves its defender; both games must agree
  await B.evalx(`x87Queue(['a','right',true]); 'ok'`);
  await sleep(900);
  await B.evalx(`x87Queue(['a','right',false]); 'ok'`);
  await sleep(600);
  console.log('guest input', await A.evalx(`({x:M.x5d?M.x5d.x:0, tick:X87.tick})`), await B.evalx(`({x:M.x5d?M.x5d.x:0, tick:X87.tick})`));
  // pause from the guest and check both
  await B.evalx(`x87PauseRequest(); 'ok'`);
  await sleep(300);
  console.log('paused?', await A.evalx(`({p:M.paused, ov:!!document.querySelector('#x87pause')})`), await B.evalx(`({p:M.paused, ov:!!document.querySelector('#x87pause')})`));
  await A.evalx(`x87Resume(); 'ok'`);
  await sleep(300);
  console.log('resumed?', await A.evalx(`M.paused`), await B.evalx(`M.paused`));
  // cut the guest link, then let both sides reconnect
  await B.evalx(`X87.link.close(); 'ok'`);
  await sleep(6500);
  console.log('lost?', await A.evalx(`({lost:X87.lost,p:M.paused,ov:!!document.querySelector('#x87pause')})`), await B.evalx(`({lost:X87.lost,p:M.paused,ov:!!document.querySelector('#x87pause')})`));
  await sleep(9000);
  console.log('reconnected?', await A.evalx(`({lost:X87.lost,p:M.paused,tick:X87.tick})`), await B.evalx(`({lost:X87.lost,p:M.paused,tick:X87.tick})`));
  // forfeit from the host
  await A.evalx(`x87Forfeit(); 'ok'`);
  await sleep(1200);
  console.log('results', await A.evalx(`JSON.parse(localStorage.getItem('pg_x87result_home')||'null')`), await B.evalx(`JSON.parse(localStorage.getItem('pg_x87result_away')||'null')`));
} catch (e) {
  console.error(e.stack || e);
  process.exitCode = 1;
} finally {
  for (const p of pages) { try { p.ws.close(); } catch (e) { } }
}
