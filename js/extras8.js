// =====================================================================
// extras8.js — guided tutorial. A new franchise asks if you want a tour;
// a veteran from your own roster walks you through every screen of the
// franchise hub and then the game-day controls.
// =====================================================================

window._x8Touring = false; window._x8Asking = false;
const X8 = { i: 0, steps: [], guide: null, typing: null };

function x8Guide() {
  const u = userTeam();
  const vets = u.roster.filter(p => p.age >= 27 && !p.inj);
  const pool = vets.length ? vets : u.roster;
  return pool.slice().sort((a, b) => (b.pos === 'QB' ? 6 : 0) + b.ovr - ((a.pos === 'QB' ? 6 : 0) + a.ovr))[0];
}
function x8Face(p, size) {
  const c = document.createElement('canvas'); c.width = 40; c.height = 44;
  try { const src = x5FaceCanvas(p, userTeam()); if (src) c.getContext('2d').drawImage(src, 0, 0); } catch (e) { }
  c.className = 'x8face'; c.style.width = (size || 80) + 'px'; c.style.height = Math.round((size || 80) * 1.1) + 'px';
  return c;
}
const x8K = k => `<span class="x8key">${k}</span>`;

function x8Steps() {
  const L = LEAGUE, u = userTeam(), g = X8.guide, me = `${g.fn}`;
  const star = u.roster.filter(p => p !== g).sort((a, b) => b.ovr - a.ovr)[0];
  const goals = (L.owner && L.owner.goals || []).filter(x => !x.stretch).map(x => x.txt.toLowerCase()).join(' and ');
  const capTxt = money(capSpace(u));
  return [
    { t: 'WELCOME', say: `Hey Coach! ${g.fn} ${g.ln}, ${g.pos}, number ${g.num}. I've been with the ${u.name} a while, so the front office asked me to show you around. It'll only take a few minutes, and you can skip any time.` },
    { t: 'YOUR TEAM', sel: '#hubTop .ht-team', tab: 'home', say: `Up top is us: the ${u.city} ${u.name}. It shows our record, the season and what week it is. Right now it's week 1 and we're 0-0, so nobody's mad at you yet.` },
    { t: 'THE SALARY CAP', sel: '#hubTop .ht-cap', say: `This is the money. You've got ${capTxt} in cap space. Every contract counts against the cap, so if that bar fills up you can't sign anybody. Spend it smart. Some of us would like raises, you know.` },
    { t: 'QUICK BUTTONS', sel: '#hubTop .ht-btns', say: `Music on or off, the ${x8K('?')} button for the full rulebook (you can replay this tour from there), your save slots, and SAVE & EXIT. The game saves on its own after every big move too.` },
    { t: 'THE MENU', sel: '#hubNav', say: `Every part of the franchise lives in these tabs. I'll walk you through them one by one, left to right.` },
    { t: 'GAME DAY', sel: '.nextgame', tab: 'home', say: `HOME is where game day starts. PLAY GAME puts you on the field and you call every snap. SIM GAME plays it out instantly if you'd rather just manage. Either way the week moves on after.` },
    { t: 'TO DO LIST', sel: '.x6todo', tab: 'home', say: `This list tells you what needs your attention: unhappy players, cap trouble, unspent skill points, open coaching jobs. Each button jumps straight to the right screen. When it's empty, go win football games.` },
    { t: 'THE REST OF HOME', sel: '#hubBody', tab: 'home', say: `Scroll down HOME and you'll find the season calendar, your captains and team chemistry, the practice plan for the week, the locker room, league news and the fan feed. Name a captain early, we play better for it.` },
    { t: 'INBOX', sel: '[data-tab="inbox"]', tab: 'home', say: `Your INBOX. Agents asking about extensions, the doctor with injury news, GMs calling with trade offers, Supermax talks and draft updates all land here. The red number is unread mail.` },
    { t: 'ROSTER', sel: '#hubBody tr[data-act="player"]', tab: 'roster', sub: 'list', say: `The ROSTER is all 53 of us. Click any player to open his card: ratings, contract, traits, morale and his look. ${star ? `${star.fn} ${star.ln} is one of our best at ${star.ovr} OVR, so keep him happy.` : ''}` },
    { t: 'TRAITS', sel: '#hubBody tr[data-act="player"]:has(.x7t)', tab: 'roster', sub: 'list', say: `See the purple badges? Those are TRAITS. A BALL HAWK corner picks off more passes, a PASS PRO tackle keeps the pocket clean longer, a BALL SECURITY back almost never fumbles. Better players have them more often.` },
    { t: 'STARTING LINEUP', sel: '.x7lhead', tab: 'roster', sub: 'lineup', say: `STARTING LINEUP lets you pick who starts at every spot with the up and down arrows or START. Leave AUTO-OPTIMIZE on and the best healthy guys start every week automatically.` },
    { t: 'PRACTICE SQUAD', sel: '#hubBody', tab: 'ps', say: `The PRACTICE SQUAD holds young guys who practice with us but don't suit up on Sundays. They don't count toward the 53. Promote one when somebody gets hurt.` },
    { t: 'FREE AGENCY', sel: '#hubBody', tab: 'fa', say: `FREE AGENCY is everyone without a team. Make an offer and he decides at the end of the week (or the day, in the offseason). Players ask for less if we're winning and if we have what they want: a contender, warm weather, a big city, a starting job, a great coach and so on.` },
    { t: 'FRONT OFFICE', sel: '.fonav', tab: 'front', say: `The FRONT OFFICE is your desk. COACHING STAFF to hire coaches whose abilities boost us, CONTRACTS to extend players, DEVELOPMENT to spend skill points, the TRADE HUB, SCOUTING for the draft and your PLAYBOOK.` },
    { t: 'CONTRACTS', sel: '#hubBody', tab: 'contracts', say: `In CONTRACTS you extend guys before they hit free agency. Superstars, 85 OVR and up, get incentives in their deals. Hit every incentive and they're owed a SUPERMAX. Don't make promises you can't keep, Coach.` },
    { t: 'DEVELOPMENT', sel: '#hubBody', tab: 'dev', say: `We earn XP every week and turn it into skill points. Spend them here, or let the coaches auto-spend. A player can't go past his potential. Young guys grow fast. Guys my age... we start slowing down somewhere after 33.` },
    { t: 'SCOUTING & DRAFT', sel: '#hubBody', tab: 'scout', say: `SCOUTING shows next year's draft class. Spend scouting points to sharpen a prospect's rating range and reveal his potential. Each season you also pick how strong the class is, from WEAK up to GENERATIONAL.` },
    { t: 'OWNER & FANS', sel: '#hubBody', tab: 'owner', say: `The OWNER signs your checks. This year he wants us to ${goals || 'win'}. Hit goals and he pays bonuses. If your job security hits 0, or he's unhappy 3 seasons in a row, you're fired. Fans, tickets and stadium upgrades live here too.` },
    { t: 'STANDINGS', sel: '#hubBody', tab: 'standings', say: `STANDINGS for both conferences. 7 teams per conference make the playoffs, and the #1 seed gets a bye. After the trade deadline a playoff bracket shows up here. Click any team to scout them.` },
    { t: 'SCHEDULE', sel: '#hubBody', tab: 'schedule', say: `Our SCHEDULE and the season calendar: 18 weeks with one bye, the trade deadline after week 10, then playoffs, re-signing, the draft and free agency.` },
    { t: 'LEAGUE HISTORY', sel: '#hubBody', tab: 'history', say: `LEAGUE HISTORY keeps champions, awards, records and the Hall of Fame, plus OUR HISTORY, season by season. Let's put some banners in there.` },
    { t: 'GAME DAY: CALLING PLAYS', tab: 'home', game: 'call', say: `Now the fun part. When you PLAY GAME, every snap starts on the play-call screen. Pick a play card. Yellow lines are routes. The coach's pick has a star. RUN plays hand it off, PASS plays put the ball in my hands.` },
    { t: 'BEFORE THE SNAP', game: 'pre', say: `At the line you can still change things. ${x8K('Q')} audible, ${x8K('F')} flip the play, ${x8K('E')} send a man in motion, ${x8K('R')} hot route a receiver. Then hit ${x8K('SPACE')} to snap it. Watch the play clock.` },
    { t: 'THROWING', game: 'throw', say: `To throw, press ${x8K('1')}-${x8K('5')} or click the receiver. A quick TAP is a bullet: fast and flat. HOLD it for a lob over the top. ${x8K('X')} throws it away. The guy with the ball always has a glowing outline, so you never lose track of him.` },
    { t: 'RUNNING', game: 'run', say: `With the ball, steer with the ${x8K('ARROWS')} or ${x8K('WASD')}. ${x8K('SPACE')} juke, ${x8K('SHIFT')} spin, ${x8K('F')} stiff arm, ${x8K('H')} hurdle, ${x8K('V')} dive. Hold ${x8K('Z')} to sprint, but it tires your runner out.` },
    { t: 'DEFENSE', game: 'def', say: `On defense, pick a front and a coverage. You control the man with the yellow ring. ${x8K('SPACE')} switches to whoever's closest to the ball, ${x8K('V')} dives at the carrier. Run into him to make the tackle. Don't feel like it? SIM DRIVE.` },
    { t: 'KICKING', game: 'kick', say: `You kick everything. ${x8K('SPACE')} once to stop the AIM marker in the green, then again for POWER. On field goals the white tick shows how much leg you need. Press ${x8K('O')} on a kickoff to try an onside kick.` },
    { t: 'THE LITTLE THINGS', game: 'misc', say: `Players get tired, so watch their energy and rest them. Refs throw flags and you choose to accept or decline. Weather matters. Late in a half use HURRY-UP, SPIKE and KNEEL. ${x8K('ESC')} pauses, ${x8K('M')} mutes.` },
    { t: "THAT'S THE TOUR", say: `That's everything, Coach. Before week 1 you'll pick the season's rules and how strong next year's draft class is. If you forget anything, hit ${x8K('?')} up top for the rulebook or to replay this tour. Now let's go win something!` },
  ];
}

// little pictures for the game-day steps
function x8GamePic(k) {
  const fld = (inner) => `<div class="x8fld">${inner}</div>`;
  if (k === 'call') return `<div class="x8cards">${['GHOST', 'POWER O', 'SLANTS'].map((n, i) => `<div class="x8card ${i === 0 ? 'on' : ''}"><div class="x8mini"><i style="left:${20 + i * 15}%;top:30%"></i><i style="left:${50 + i * 8}%;top:20%"></i></div><b>${n}</b><small>${i === 1 ? 'RUN' : 'PASS'}</small></div>`).join('')}</div>`;
  if (k === 'pre') return `<div class="x8keys">${['Q AUDIBLE', 'F FLIP', 'E MOTION', 'R HOT ROUTE', 'SPACE SNAP'].map(s => { const [a, ...b] = s.split(' '); return `<div>${x8K(a)}<small>${b.join(' ')}</small></div>`; }).join('')}</div>`;
  if (k === 'throw') return fld(`<span class="x8p qb">QB</span><span class="x8p wr" style="left:70%;top:18%">1</span><span class="x8p wr" style="left:78%;top:62%">2</span><span class="x8p wr" style="left:58%;top:42%">3</span><span class="x8arc"></span><span class="x8hint">TAP = BULLET · HOLD = LOB</span>`);
  if (k === 'run') return `<div class="x8keys">${['SPACE JUKE', 'SHIFT SPIN', 'F STIFF ARM', 'H HURDLE', 'V DIVE', 'Z SPRINT'].map(s => { const [a, ...b] = s.split(' '); return `<div>${x8K(a)}<small>${b.join(' ')}</small></div>`; }).join('')}</div>`;
  if (k === 'def') return fld(`<span class="x8p df on" style="left:46%;top:45%">YOU</span><span class="x8p car" style="left:72%;top:40%">BALL</span><span class="x8ring"></span><span class="x8hint">SPACE SWITCH · V DIVE · RUN INTO HIM</span>`);
  if (k === 'kick') return `<div class="x8meter"><div><small>AIM</small><div class="bar aim"><i></i></div></div><div><small>POWER</small><div class="bar pow"><i></i></div></div></div>`;
  if (k === 'misc') return `<div class="x8keys">${['ESC PAUSE', 'M MUTE', 'C CAMERA'].map(s => { const [a, ...b] = s.split(' '); return `<div>${x8K(a)}<small>${b.join(' ')}</small></div>`; }).join('')}</div>`;
  return '';
}

// ---------- overlay ----------
function x8Overlay() {
  let o = $('#x8tour');
  if (!o) {
    o = document.createElement('div'); o.id = 'x8tour';
    o.innerHTML = `<i class="x8dim"></i><i class="x8dim"></i><i class="x8dim"></i><i class="x8dim"></i><div class="x8spot"></div><div class="x8box"><div class="x8head"><div class="x8fw"></div><div><b class="x8who"></b><small class="x8role"></small></div><span class="x8cnt"></span></div>
      <h3 class="x8t"></h3><p class="x8say"></p><div class="x8pic"></div>
      <div class="x8btns"><button class="btn xs" data-x8="skip">SKIP TOUR</button><span></span><button class="btn" data-x8="back">◀ BACK</button><button class="btn on" data-x8="next">NEXT ▶</button></div></div>`;
    document.body.appendChild(o);
    o.addEventListener('click', ev => {
      const b = ev.target.closest('[data-x8]'); ev.stopPropagation();
      if (!b) { if (ev.target.closest('.x8box')) x8Finish(); return; }
      ev.preventDefault();
      if (b.dataset.x8 === 'next') x8Next(); else if (b.dataset.x8 === 'back') x8Go(X8.i - 1); else x8End(true);
    });
  }
  return o;
}
function x8Finish() { if (X8.typing) { clearInterval(X8.typing); X8.typing = null; const s = X8.steps[X8.i]; $('#x8tour .x8say').innerHTML = s.say; } }
function x8Next() { if (X8.typing) return x8Finish(); if (X8.i >= X8.steps.length - 1) return x8End(false); x8Go(X8.i + 1); }
function x8Type(el, html) {
  if (X8.typing) clearInterval(X8.typing);
  // type the plain text out, then swap in the formatted version
  const tmp = document.createElement('div'); tmp.innerHTML = html; const txt = tmp.textContent;
  let n = 0; el.textContent = '';
  X8.typing = setInterval(() => {
    n += 2; el.textContent = txt.slice(0, n);
    if (n % 6 === 0) try { SFX.init(); SFX.tone(820 + (n % 12) * 20, 0.015, 'square', 0.008); } catch (e) { }
    if (n >= txt.length) { clearInterval(X8.typing); X8.typing = null; el.innerHTML = html; }
  }, 16);
}
function x8Go(i) {
  if (i < 0 || i >= X8.steps.length) return;
  X8.i = i;
  const s = X8.steps[i], o = x8Overlay();
  if (s.tab) {
    const need = Hub.tab !== s.tab || (s.sub && Hub.rosterSub !== s.sub);
    Hub.tab = s.tab; if (s.sub) Hub.rosterSub = s.sub;
    if (need) { closeModal(); Hub.render(); }
  }
  const g = X8.guide;
  o.querySelector('.x8fw').innerHTML = ''; o.querySelector('.x8fw').appendChild(x8Face(g, 56));
  o.querySelector('.x8who').textContent = `${g.fn} ${g.ln}`;
  o.querySelector('.x8role').textContent = `${g.pos} #${g.num} · ${g.ovr} OVR · ${userTeam().abbr}`;
  o.querySelector('.x8cnt').textContent = `${i + 1}/${X8.steps.length}`;
  o.querySelector('.x8t').textContent = s.t;
  o.querySelector('.x8pic').innerHTML = s.game ? x8GamePic(s.game) : '';
  o.querySelector('[data-x8="back"]').disabled = i === 0;
  o.querySelector('[data-x8="next"]').textContent = i === X8.steps.length - 1 ? "LET'S PLAY ▶" : 'NEXT ▶';
  x8Type(o.querySelector('.x8say'), s.say);
  const el = s.sel ? document.querySelector(s.sel) : null;
  if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' });
  else window.scrollTo(0, 0);
  X8.el = el;
  x8Place();
}
function x8Dim(x, y, w, h) {
  const d = document.querySelectorAll('#x8tour .x8dim'), W = window.innerWidth, H = window.innerHeight;
  if (!d.length) return;
  if (!w) { d[0].style.cssText = `left:0;top:0;width:${W}px;height:${H}px`; for (let i = 1; i < 4; i++) d[i].style.cssText = 'width:0;height:0'; return; }
  d[0].style.cssText = `left:0;top:0;width:${W}px;height:${Math.max(0, y)}px`;
  d[1].style.cssText = `left:0;top:${y + h}px;width:${W}px;height:${Math.max(0, H - y - h)}px`;
  d[2].style.cssText = `left:0;top:${y}px;width:${Math.max(0, x)}px;height:${h}px`;
  d[3].style.cssText = `left:${x + w}px;top:${y}px;width:${Math.max(0, W - x - w)}px;height:${h}px`;
}
function x8Place() {
  const o = $('#x8tour'); if (!o) return;
  const spot = o.querySelector('.x8spot'), box = o.querySelector('.x8box'), el = X8.el;
  const W = window.innerWidth, H = window.innerHeight;
  if (!el || !el.getClientRects().length) {
    spot.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:0;height:0;border:0`; x8Dim(0, 0, 0, 0);
    box.style.left = Math.max(10, (W - box.offsetWidth) / 2) + 'px'; box.style.top = Math.max(10, (H - box.offsetHeight) / 2) + 'px';
    return;
  }
  const r = el.getBoundingClientRect(), pad = 6;
  const top = Math.max(4, r.top - pad), bot = Math.min(H - 4, r.bottom + pad);
  spot.style.cssText = `left:${r.left - pad}px;top:${top}px;width:${r.width + pad * 2}px;height:${bot - top}px`; x8Dim(r.left - pad, top, r.width + pad * 2, bot - top);
  const bh = box.offsetHeight, bw = box.offsetWidth;
  let y = bot + 12; if (y + bh > H - 8) y = top - bh - 12; if (y < 8) y = H - bh - 12;
  const x = clamp(r.left + r.width / 2 - bw / 2, 10, W - bw - 10);
  box.style.left = x + 'px'; box.style.top = y + 'px';
}
window.addEventListener('resize', () => { if (window._x8Touring) x8Place(); });
window.addEventListener('scroll', () => { if (window._x8Touring) x8Place(); }, true);
document.addEventListener('keydown', ev => {
  if (!window._x8Touring) return;
  if (ev.key === 'ArrowRight' || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); x8Next(); }
  else if (ev.key === 'ArrowLeft') { ev.preventDefault(); ev.stopPropagation(); x8Go(X8.i - 1); }
  else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); x8End(true); }
}, true);

function x8Start() {
  if (!window.LEAGUE) return;
  closeModal();
  X8.guide = x8Guide(); X8.steps = x8Steps();
  window._x8Touring = true; window._x8Asking = false;
  document.body.classList.add('x8on');
  x8Go(0);
}
function x8End(skipped) {
  window._x8Touring = false;
  if (X8.typing) { clearInterval(X8.typing); X8.typing = null; }
  const o = $('#x8tour'); if (o) o.remove();
  document.body.classList.remove('x8on');
  const L = window.LEAGUE; if (L) { L.xTut = skipped ? 'skipped' : 'done'; try { saveLeague(); } catch (e) { } }
  Hub.tab = 'home'; Hub.render(); window.scrollTo(0, 0);
  toast(skipped ? 'Tour skipped. Replay it any time from the ? button.' : "Tour complete. Let's go, Coach!");
}
function x8Ask() {
  const L = window.LEAGUE; if (!L) return;
  window._x8Asking = true;
  const g = x8Guide(), u = userTeam();
  modal(`<div id="x8ask"><h2>WELCOME TO ${esc(u.city.toUpperCase())}, COACH</h2>
    <div class="x8askrow"><div class="x8askface"></div><div><p>"${esc(g.fn)} ${esc(g.ln)} here, ${g.pos} #${g.num}. First day on the job? I can show you around: the front office, the roster, contracts, the draft, and how to actually play on game day."</p>
    <p class="small muted">The tour takes a few minutes. You can skip it at any point, and replay it later from the ? button.</p></div></div>
    <div class="center"><button class="btn big" data-act="x8Yes">YES, SHOW ME AROUND ▶</button><button class="btn" data-act="x8No">NO THANKS, I KNOW THE GAME</button></div></div>`);
  const f = $('#x8ask .x8askface'); if (f) f.appendChild(x8Face(g, 96));
}

// a brand-new franchise asks first
const _x8Start = startFranchise;
startFranchise = function () {
  const r = _x8Start.apply(this, arguments);
  try { const L = window.LEAGUE; if (L) { L.xTut = 'ask'; window._x8Asking = true; setTimeout(() => { closeModal(); x8Ask(); }, 120); } } catch (e) { }
  return r;
};
// keep the season-settings and draft pop-ups away until the tour question is answered
const _x8Prompt = x3MaybePrompt;
x3MaybePrompt = function () {
  if (window._x8Touring || window._x8Asking) return setTimeout(x3MaybePrompt, 700);
  return _x8Prompt.apply(this, arguments);
};
const _x8Render = Hub.render;
Hub.render = function () {
  const r = _x8Render.apply(this, arguments);
  try {
    const L = window.LEAGUE;
    // reloaded before answering: ask again
    if (L && L.xTut === 'ask' && !window._x8Asking && !window._x8Touring && !$('#x8ask')) setTimeout(() => { if (!$('#modal').classList.contains('on')) x8Ask(); }, 200);
  } catch (e) { }
  return r;
};
// the help screen can replay the tour
const _x8Help = showHelp;
showHelp = function () {
  _x8Help();
  const h = $('#modal .help'); if (!h || !window.LEAGUE || !$('#hub') || !$('#hub').classList.contains('on')) return;
  h.insertAdjacentHTML('beforebegin', '<div class="center" style="margin-bottom:10px"><button class="btn" data-act="x8Replay">▶ REPLAY THE FRANCHISE TOUR</button></div>');
};
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'x8Yes' || a === 'x8Replay') { ev.stopPropagation(); ev.preventDefault(); x8Start(); }
  else if (a === 'x8No') { ev.stopPropagation(); ev.preventDefault(); window._x8Asking = false; const L = window.LEAGUE; if (L) L.xTut = 'skipped'; try { saveLeague(); } catch (e) { } closeModal(); toast('No problem. The tour is under the ? button if you want it.'); Hub.render(); }
  else if (a === 'closeModal' && $('#x8ask')) { window._x8Asking = false; const L = window.LEAGUE; if (L) L.xTut = 'skipped'; setTimeout(() => Hub.render(), 50); }
}, true);

(function x8Css() {
  const s = document.createElement('style');
  s.textContent = `
  #x8tour{position:fixed;inset:0;z-index:9000}
  #x8tour .x8spot{position:fixed;border:3px solid #ffd000;box-shadow:0 0 18px #ffd000;pointer-events:none}
  #x8tour .x8box{position:fixed;width:min(520px,92vw);background:#10142a;border:3px solid #ffd000;box-shadow:6px 6px 0 #000;padding:12px 14px;transition:top .25s ease,left .25s ease}
  #x8tour .x8dim{position:fixed;background:rgba(4,6,16,.74);display:block}
  .x8head{display:flex;align-items:center;gap:10px;margin-bottom:6px}
  .x8head b{display:block;color:#ffd000;font-size:12px}
  .x8head small{font-size:9px;opacity:.75}
  .x8cnt{margin-left:auto;font-size:9px;opacity:.7}
  .x8fw canvas,.x8face{image-rendering:pixelated;background:#1c2340;border:2px solid #3a4470;display:block}
  #x8tour .x8t{margin:4px 0;color:#62e0ff;font-size:12px}
  #x8tour .x8say{font-size:11px;line-height:1.75;min-height:76px;margin:4px 0 8px}
  .x8btns{display:flex;gap:8px;align-items:center}
  .x8btns span{flex:1}
  .x8key{display:inline-block;background:#e8e8e8;color:#111;border-bottom:3px solid #888;padding:1px 5px;margin:0 1px;font-size:9px;line-height:1.4}
  .x8keys{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 10px}
  .x8keys div{display:flex;flex-direction:column;align-items:center;gap:4px}
  .x8keys small{font-size:8px;opacity:.8}
  .x8cards{display:flex;gap:8px;margin:6px 0 10px}
  .x8card{flex:1;background:#1a2040;border:2px solid #333c66;padding:4px;font-size:9px}
  .x8card.on{border-color:#ffd000}
  .x8card small{display:block;opacity:.7;font-size:8px}
  .x8mini{position:relative;height:32px;background:#2f7a3a;margin-bottom:4px}
  .x8mini i{position:absolute;width:20px;height:2px;background:#ffd000;transform:rotate(-30deg)}
  .x8fld{position:relative;height:90px;background:repeating-linear-gradient(90deg,#2f7a3a 0 30px,#2b7035 30px 60px);border:2px solid #1b4a22;margin:6px 0 10px;overflow:hidden}
  .x8p{position:absolute;font-size:8px;padding:3px 4px;background:#0a5d8f;color:#fff;border:1px solid #000}
  .x8p.qb{left:18%;top:42%;outline:2px solid #ffe14a}
  .x8p.wr{background:#0a5d8f}
  .x8p.df{background:#c8102e}
  .x8p.df.on{outline:2px solid #ffd000;outline-offset:2px}
  .x8p.car{background:#0a5d8f;outline:2px solid #fff}
  .x8arc{position:absolute;left:24%;top:20%;width:46%;height:40%;border-top:2px dashed #ffd000;border-radius:50% 50% 0 0}
  .x8hint{position:absolute;left:6px;bottom:4px;font-size:8px;color:#fff;text-shadow:1px 1px 0 #000}
  .x8meter{display:flex;flex-direction:column;gap:8px;margin:6px 0 10px}
  .x8meter small{font-size:8px}
  .x8meter .bar{position:relative;height:12px;border:2px solid #fff;background:linear-gradient(90deg,#c8102e,#ffd000 40%,#62ff8a 50%,#ffd000 60%,#c8102e)}
  .x8meter .bar.pow{background:linear-gradient(90deg,#62ff8a,#ffd000,#c8102e)}
  .x8meter .bar i{position:absolute;top:-4px;width:3px;height:16px;background:#fff;animation:x8swing 1.4s ease-in-out infinite alternate}
  .x8meter .bar.pow i{animation-duration:1s}
  @keyframes x8swing{from{left:2%}to{left:96%}}
  .x8askrow{display:flex;gap:14px;align-items:center;margin:10px 0}
  .x8askrow p{line-height:1.7}
  #x8ask .center{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
  `;
  document.head.appendChild(s);
})();
