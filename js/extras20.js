// ===================== extras20: arcade hub + a cleaner title screen =====================
//  ARCADE MODES is now the home of every fun mode and challenge, in three groups:
//    CHALLENGES   scenarios, two-minute drill, RED ZONE RUSH (new), HAIL MARY (new)
//    SKILLS       kicking challenge, QB accuracy, 40-yard dash
//    CUPS & MORE  tournament, fantasy draft, classic games, my teams, leaderboard, records
//  The title screen keeps franchise, the main play modes and one row of small buttons.
'use strict';

// ---------------------------------------------------------------------
// RED ZONE RUSH: 3:00 on the clock, ball at their 20, score as much as you can.
// Every score, turnover or stop puts the ball back at the 20. Touchdowns count 7 (no extra point to kick).
// HAIL MARY: one shot from midfield, down 4 with 0:05 left. Win and the streak grows.
// ---------------------------------------------------------------------
const X20_MODES = {
  rz: { n: 'RED ZONE RUSH', d: '3:00 on the clock. Ball at their 20. Score as many points as you can.' },
  hail: { n: 'HAIL MARY', d: 'Down 4. 0:05 left. One last heave from midfield.' },
};
const x20Mode = () => M && M.opts && M.opts.scenario && M.opts.scenario.x20;
function x20ModeModal(kind) {
  const teams = xExTeams(), K = X20_MODES[kind];
  const R = x5Load('x20rz', { best: 0, plays: 0 }), H = x5Load('x20hail', { streak: 0, best: 0, made: 0, tries: 0 });
  const stats = kind === 'rz'
    ? `<div><b>BEST</b>${R.best ? R.best + ' PTS' : '—'}</div><div><b>PLAYED</b>${R.plays}</div>`
    : `<div><b>STREAK</b>${H.streak}</div><div><b>BEST STREAK</b>${H.best}</div><div><b>COMPLETED</b>${H.made} / ${H.tries}</div>`;
  const rules = kind === 'rz'
    ? 'You start at their 20 with 3:00 left. Touchdowns are worth 7 (the extra point is automatic), field goals 3. After every score, turnover or turnover on downs the ball goes back to the 20 and the clock keeps running. A pick-six counts against you. Use the hurry-up!'
    : 'You are down 4 with 0:05 on the clock and the ball near midfield. Score a touchdown to win. Every win adds to your streak; one miss and it starts over. Tip: hold a number key for a lob, and press J to high-point the catch.';
  modal(`<h2>${K.n}</h2><p class="small muted">${rules}</p>
    <div class="awcard">${stats}</div>
    <label>Your team</label><select id="x20T"><option value="-1">Random team</option>${teams.map(t => `<option value="${t.id}" ${window._x20Last && window._x20Last.tid === t.id ? 'selected' : ''}>${esc(t.city + ' ' + t.name)}</option>`).join('')}</select>
    <div class="center"><button class="btn" data-act="x5Arcade">◀ ARCADE</button><button class="btn big" data-act="x20Go" data-k="${kind}">START ▶</button></div>`, true);
}
function x20Start(kind, tid) {
  const teams = xExTeams(), u = tid >= 0 && teams[tid] ? teams[tid] : pick(teams);
  let o = pick(teams); while (o === u) o = pick(teams);
  const S = kind === 'rz'
    ? { id: 'x20rz', x20: 'rz', n: X20_MODES.rz.n, d: X20_MODES.rz.d, side: 'off', us: 0, them: 0, clock: 180, los: 80, togo: 10, to: 1 }
    : { id: 'x20hail', x20: 'hail', n: X20_MODES.hail.n, d: X20_MODES.hail.d, side: 'off', us: 20, them: 24, clock: 5, los: rint(44, 52), to: 0 };
  window._x20Last = { kind, tid };
  closeModal(); window.LEAGUE = null; SFX.init();
  startMatch({ home: u, away: o, userSide: 'home', qlen: 180, difficulty: 0, exhibition: true, scenario: S, light: kind === 'hail' ? 'night' : 'day',
    weather: { k: 'clear', wind: kind === 'hail' ? rint(2, 8) : 3, dir: rnd() < 0.5 ? 1 : -1 },
    homeOff: u.offPB, homeDef: u.defPB, awayOff: o.offPB, awayDef: o.defPB, onEnd: () => { showTitle(); setTimeout(x5ArcadeModal, 150); } });
}
// red zone: the ball goes back to their 20 for you
function x20Reset(title, sub, col) {
  const us = userSide();
  M.poss = us; M.los = 80; M.down = 1; M.togo = 10; M.ballY = MID_Y; M.twoPt = null;
  M.phase = 'post'; M.ents = []; M.ball = null; M.play = null;
  if (title) queueBanner(title, sub || '', 1.3, col || '#ffd000');
  queueBanner(null, null, 0, null, () => { if (M.clock <= 0) endGame(); else toPlaycall(); });
}
const x20Pts = () => { const us = userSide(); return Math.max(0, M.score[us] - M.score[other(us)]); };
const _x20Pat = patThenKick;
patThenKick = function (scorer) {
  try {
    const m = x20Mode(), us = userSide();
    if (m === 'rz') {
      if (scorer === us) { M.score[us] += 1; M.qs[us][3] = (M.qs[us][3] || 0) + 1; return x20Reset('TOUCHDOWN! +7', x20Pts() + ' POINTS', '#ffd000'); }
      M.score[scorer] += 1; return x20Reset('PICK SIX!', 'MINUS 7', '#ff4f6d');
    }
    if (m === 'hail' && scorer === us) { M.x20Won = true; return endGame(); }
  } catch (e) { console.warn(e); }
  return _x20Pat.apply(this, arguments);
};
const _x20After = afterScore;
afterScore = function (recv) {
  try {
    if (x20Mode() === 'rz' && M.phase !== 'final') return x20Reset('FIELD GOAL +3', x20Pts() + ' POINTS', '#7dff7d');
  } catch (e) { console.warn(e); }
  return _x20After.apply(this, arguments);
};
const _x20Poss = changePoss;
changePoss = function () {
  const r = _x20Poss.apply(this, arguments);
  try {
    const m = x20Mode(), us = userSide();
    if (m === 'rz' && M.poss !== us && M.phase !== 'final') {
      M.poss = us; M.los = 80; M.down = 1; M.togo = 10; M.ballY = MID_Y;
      queueBanner('NO POINTS', 'BACK TO THE 20', 1.1, '#9a9ab0');
    }
    if (m === 'hail' && M.poss !== us && M.phase !== 'final') queueBanner('NO MIRACLE', 'THEY GOT IT', 1.4, '#ff4f6d', () => endGame());
  } catch (e) { console.warn(e); }
  return r;
};
const _x20CheckQ = checkQuarter;
checkQuarter = function () {
  if (x20Mode() && M.clock <= 0 && M.phase !== 'final') { endGame(); return true; }
  return _x20CheckQ.apply(this, arguments);
};
const _x20End = endGame;
endGame = function () {
  try {
    const m = x20Mode();
    if (m && !M._x20done) {
      M._x20done = true;
      if (m === 'rz') {
        const pts = x20Pts(), R = x5Load('x20rz', { best: 0, plays: 0 });
        R.plays++; M.x20New = pts > R.best; if (M.x20New) R.best = pts;
        x5Save('x20rz', R); M.x20Res = { pts, best: R.best };
      } else {
        const us = userSide(), won = M.score[us] > M.score[other(us)], H = x5Load('x20hail', { streak: 0, best: 0, made: 0, tries: 0 });
        H.tries++; if (won) { H.made++; H.streak++; } else H.streak = 0;
        M.x20New = won && H.streak > H.best; if (M.x20New) H.best = H.streak;
        x5Save('x20hail', H); M.x20Res = { won, streak: H.streak, best: H.best };
      }
    }
  } catch (e) { console.warn(e); }
  return _x20End.apply(this, arguments);
};
const _x20Final = xRefreshFinal;
xRefreshFinal = function () {
  _x20Final.apply(this, arguments);
  try {
    const m = x20Mode(), box = $('#final .mbox'); if (!m || !box || !M.x20Res) return;
    const R = M.x20Res, el = box.querySelector('.xscres');
    const txt = m === 'rz'
      ? `RED ZONE RUSH: ${R.pts} POINTS${M.x20New ? ' · NEW BEST!' : ' · BEST ' + R.best}`
      : R.won ? `HAIL MARY! STREAK: ${R.streak}${M.x20New ? ' · NEW BEST!' : ' · BEST ' + R.best}` : `HAIL MARY: NO LUCK THIS TIME · BEST STREAK ${R.best}`;
    const good = m === 'rz' ? R.pts > 0 : R.won;
    if (el) { el.textContent = txt; el.className = `xextra xscres ${good ? 'pos' : 'neg'}`; }
    const rb = box.querySelector('[data-act="xScRetry"]'); if (rb) { rb.dataset.act = 'x20Retry'; rb.textContent = m === 'hail' && R.won ? '▶ NEXT HAIL MARY' : '↻ TRY AGAIN'; }
  } catch (e) { }
};

// ---------------------------------------------------------------------
// the arcade hub
// ---------------------------------------------------------------------
x5ArcadeModal = function () {
  const dr = x5Load('x5drill', { best: 0 }), kk = x5Load('x5kick', { long: 0 });
  const R = x5Load('x20rz', { best: 0 }), H = x5Load('x20hail', { best: 0 });
  let S = { skills: {} }; try { S = x16S(); } catch (e) { }
  const sc = xLoad(XK_SCEN, {}) || {}, stars = SCEN.reduce((a, s) => a + (sc[s.id] || 0), 0);
  const card = (act, ic, name, desc, best, isNew) => `<button class="x5arc x20arc" data-act="${act}"><span class="x20ic">${ic}</span><b>${name}${isNew ? ' <i class="x20new">NEW</i>' : ''}</b><small>${desc}</small>${best ? `<em>${best}</em>` : ''}</button>`;
  modal(`<h2>ARCADE MODES</h2><p class="small muted">Quick games, challenges and cups. Nothing here touches your franchise.</p>
    <h3 class="x20sec">CHALLENGES</h3><div class="x5arcs x20grid x20g4">
      ${card('xScen', '★', 'SCENARIOS', 'The last minutes of a big game. Earn up to 3 stars.', stars ? `${stars}/${SCEN.length * 3} ★` : '')}
      ${card('x5Drill', '2:00', 'TWO-MINUTE DRILL', 'Down 4-6, 2:00 left. Win fast for a high score.', dr.best ? 'BEST ' + dr.best.toLocaleString() : '')}
      ${card('x20Rz', 'RZ', 'RED ZONE RUSH', '3:00 on the clock, ball at their 20. Rack up points.', R.best ? 'BEST ' + R.best + ' PTS' : '', true)}
      ${card('x20Hail', '0:05', 'HAIL MARY', 'One heave from midfield. Keep the streak alive.', H.best ? 'BEST STREAK ' + H.best : '', true)}
    </div>
    <h3 class="x20sec">SKILLS</h3><div class="x5arcs x20grid">
      ${card('x5Kick', 'FG', 'KICKING CHALLENGE', 'Longer and longer field goals in the wind.', kk.long ? 'LONG ' + kk.long + ' YDS' : '')}
      ${card('x16SkQB', 'QB', 'QB ACCURACY', '8 throws. Time the crosshair on the target.', S.skills.qb != null ? 'BEST ' + S.skills.qb + ' PTS' : '')}
      ${card('x16SkDash', '40', '40-YARD DASH', 'Alternate ◀ ▶ as fast as you can.', S.skills.dash ? 'BEST ' + S.skills.dash.toFixed(2) + 's' : '')}
    </div>
    <h3 class="x20sec">CUPS &amp; MORE</h3><div class="x5arcs x20grid">
      ${card('x16Cup', 'CUP', 'TOURNAMENT', '4 or 8 teams, one bracket. Lose once and you\'re out.')}
      ${card('x16Fan', 'DRAFT', 'FANTASY DRAFT', 'Draft starters from every team, then play the CPU.')}
      ${card('x16Classic', 'REPLAY', 'CLASSIC GAMES', 'Replay big franchise games, or just the 4th quarter.')}
      ${card('x16My', 'MY', 'MY TEAMS', 'Build your own teams for cups and quick games.')}
      ${card('x17Board', '#1', 'LEADERBOARD', 'Post your daily challenge score online.')}
      ${card('x16Recs', 'REC', 'RECORDS', 'Your best single games in every mode.')}
    </div>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
};
// the skills games go back to the arcade when you're done
x16SkQuit = function () { if (X16SK) cancelAnimationFrame(X16SK.raf); X16SK = null; x5ArcadeModal(); };

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset, acts = {
    x20Rz: () => x20ModeModal('rz'), x20Hail: () => x20ModeModal('hail'),
    x20Go: () => x20Start(d.k, +(($('#x20T') || {}).value || -1)),
    x20Retry: () => { const L = window._x20Last; $('#final') && $('#final').classList.remove('on'); try { stopMatch(); } catch (e) { } if (L) x20Start(L.kind, L.tid); else showTitle(); },
  };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { SFX.init(); SFX.click(); } catch (e) { } acts[d.act](); }
}, true);

// ---------------------------------------------------------------------
// a cleaner title screen: the extra mode rows move into the arcade, one row of small buttons
// ---------------------------------------------------------------------
(function () {
  const menu = document.querySelector('#title .menu'); if (!menu) return;
  menu.querySelectorAll('[data-act="x16Cup"], [data-act="x16My"]').forEach(b => { if (b.parentElement !== menu) b.parentElement.remove(); });
  const u = menu.querySelector('.x5util');
  if (u) {
    u.innerHTML = [['saves', 'SAVES'], ['xBrowse', 'TEAMS'], ['xTrophy', 'TROPHIES'], ['x16Shop', 'SHOP'], ['help', 'HELP'], ['settings', 'SETTINGS']]
      .map(([a, n]) => `<button class="btn sm" data-act="${a}">${n}</button>`).join('');
    u.classList.add('x20util');
  }
  const arc = menu.querySelector('[data-act="x5Arcade"]'); if (arc) arc.classList.add('x20arcBtn');
})();

TIPS.push('TIP: ARCADE MODES has every challenge and cup: try RED ZONE RUSH and HAIL MARY.',
  'TIP: In HAIL MARY, hold a number key for a lob and press J to high-point the catch.');
const _x20Help = showHelp;
showHelp = function () {
  _x20Help.apply(this, arguments);
  try {
    const h = $('#modal .help'); if (!h) return;
    h.insertAdjacentHTML('afterbegin', `<h3>ARCADE MODES</h3>
    <p>Every quick game and challenge lives in <b>ARCADE MODES</b> on the title screen: scenarios, the two-minute drill, the skills games (kicking, QB accuracy, 40-yard dash), tournaments, the fantasy draft, classic games, your own teams and your records. The online leaderboards (and making an account) are on the button in the bottom-right corner of the title screen.</p>
    <p><b>Red Zone Rush (new):</b> 3:00 on the clock with the ball at their 20. Touchdowns are 7, field goals 3. After every score or stop the ball goes back to the 20. A pick-six counts against you.</p>
    <p><b>Hail Mary (new):</b> down 4 with 0:05 left near midfield. Score to win and build a streak. One miss and it starts over.</p>`);
  } catch (e) { }
};
(function () {
  const st = document.createElement('style');
  st.textContent = `.x20sec{margin:12px 0 0;font-size:10px;color:#8f88c0;letter-spacing:1px;border-bottom:2px solid var(--line,#3a3656);padding-bottom:4px}
  .x20grid{margin:8px 0 4px}.x5arcs.x20g4{grid-template-columns:repeat(4,1fr)}.x20arc{padding:10px 8px;gap:5px}
  .x20ic{display:inline-block;min-width:44px;padding:5px 6px;font-size:11px;color:#120e1e;background:#ffd000;border:2px solid #000;box-shadow:0 3px 0 #000}
  .x20new{font-style:normal;font-size:7px;color:#120e1e;background:#62ff8a;padding:1px 3px;margin-left:3px;vertical-align:middle}
  .x5menu .x5util.x20util{grid-template-columns:repeat(6,1fr)}
  .x5menu .x20arcBtn{color:#120e1e;background:#ffd000;border-color:#000}
  @media (max-width:640px){.x5menu .x5util.x20util{grid-template-columns:repeat(3,1fr)}.x5arcs.x20g4{grid-template-columns:1fr}}`;
  document.head.appendChild(st);
})();
