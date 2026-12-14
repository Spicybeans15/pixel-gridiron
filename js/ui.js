// ===================== Menus, franchise hub, in-game overlays =====================
'use strict';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DIFFS = [['Rookie', -8], ['Pro', 0], ['All-Pro', 5], ['Hall of Fame', 9]];
const QLENS = [[2, 'Short (2 min qtrs)'], [3, 'Standard (3 min qtrs)'], [5, 'Long (5 min qtrs)'], [8, 'Marathon (8 min qtrs)']];

function screen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  if (id === 'title') TitleAnim.start(); else TitleAnim.stop();
  if (id === 'game') MUSIC.stop(); else MUSIC.play(id === 'title' ? 'title' : 'menu');
  MUSIC.labels();
  window.scrollTo(0, 0);
}
function teamChip(t, big) {
  return `<span class="chip ${big ? 'big' : ''}" style="background:${t.c1};color:${lum(t.c1) > 0.55 ? '#111' : '#fff'};border-color:${t.c2}">${esc(t.abbr)}</span>`;
}
function ovrCls(v) { return v >= 85 ? 'o-elite' : v >= 75 ? 'o-good' : v >= 65 ? 'o-avg' : 'o-low'; }
function modal(html, wide) {
  const m = $('#modal');
  m.innerHTML = `<div class="mbox ${wide ? 'wide' : ''}"><button class="x" data-act="closeModal">✕</button>${html}</div>`;
  m.classList.add('on');
}
function closeModal() { $('#modal').classList.remove('on'); $('#modal').innerHTML = ''; }
function toast(msg, bad) {
  const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}

// ---------------- title animation ----------------
const TitleAnim = {
  on: false, t: 0, runners: [], gen: 0,
  start() {
    if (this.on) return; this.on = true;
    // A restart in the same tick (screen() stops it, extras83's look restarts it for the
    // next menu) leaves the previous frame already queued. `on` is true again by the time
    // it runs, so checking `on` alone would resurrect that loop and every menu visit would
    // add another 30 fps stadium redraw. The generation makes stale loops retire.
    const myGen = this.gen = (this.gen || 0) + 1;
    const cv = $('#titleCv'), ctx = cv.getContext('2d');
    const A = { c1: '#0d2c5a', c2: '#f2b632', abbr: 'PIX' }, B = { c1: '#c1440e', c2: '#1e1e1e', abbr: 'GRD' };
    this.runners = [];
    for (let i = 0; i < 9; i++) {
      const home = i % 2 === 0;
      this.runners.push({ x: -10 - rnd() * 40, y: 6 + rnd() * 41, v: 6 + rnd() * 3, pl: { pose: home && i === 0 ? 'carry' : 'run', hasBall: i === 0, phase: rnd(), face: 1, col: uniform(home ? A : B, home), skin: pick(SKINS), stride: 1 } });
    }
    for (const r of this.runners) r.y = 3 + rnd() * 15;
    const side = makeSideline(A, B, uniform(A, true), uniform(B, false));
    const stars = Array.from({ length: 70 }, () => [rint(0, 479), rint(0, 34), rnd()]);
    const tcv = $('#trophyCv'), tctx = tcv && tcv.getContext('2d');
    let fw = [], hypeV = 0, nextHype = 3;
    let last = performance.now(), lastDraw = 0;
    // The title scene is ambient (slow pan, drifting runners, crowd murmur): 30 fps
    // is visually identical to 60 and halves the per-second cost of redrawing the
    // whole stadium while the player sits on the menu.
    const MIN_FRAME = 1000 / 30 - 1;
    const loop = (now) => {
      if (!this.on || myGen !== this.gen) return;
      requestAnimationFrame(loop);
      if (now - lastDraw < MIN_FRAME) return;
      lastDraw = now;
      // dt spans any skipped frames, so the pan and the fireworks keep real-time speed
      const dt = Math.min(0.05, (now - last) / 1000); last = now; this.t += dt;
      const t = this.t;
      const cam = 30 + Math.sin(t * 0.1) * 18;
      // a big moment every few seconds: crowd erupts, fireworks go up
      nextHype -= dt; if (nextHype <= 0) { nextHype = 6 + rnd() * 4; hypeV = 3; for (let i = 0; i < 3; i++) fw.push({ x: rint(80, 400), y: rint(6, 26), t: -i * 0.35, c: pick(['#ffd000', '#ff4f6d', '#6fd3ff', '#ffffff', '#7dff7d']) }); }
      hypeV = Math.max(0, hypeV - dt);
      CAMY = 0;
      ctx.imageSmoothingEnabled = false;
      const stad = { hype: hypeV, home: A, away: B, ribbon: 'WELCOME TO PIXEL GRIDIRON STADIUM  -  FRANCHISE  -  EXHIBITION  -  ' };
      drawField(ctx, cam, A, B, t, stad); // includes the layered sky, skyline, light towers and upper deck
      for (const f of fw) {
        f.t += dt; if (f.t < 0) continue;
        const k = f.t / 1.3, R = 4 + k * 18;
        ctx.fillStyle = f.c; ctx.globalAlpha = Math.max(0, 1 - k);
        for (let a = 0; a < 14; a++) { const an = a / 14 * Math.PI * 2; ctx.fillRect(Math.round(f.x + Math.cos(an) * R), Math.round(f.y + Math.sin(an) * R * 0.8 + k * k * 6), 2, 2); }
        ctx.globalAlpha = 1;
      }
      fw = fw.filter(f => f.t < 1.3);
      // sideline + runners on the field
      updateSideline(side, { los: 40, fd: 50, down: 1, hype: hypeV, hypeTeam: hypeV > 0 ? A : null, t, dt, live: true });
      for (const r of this.runners) {
        r.x += r.v * dt; r.pl.phase += r.v * dt * 0.3;
        if (r.x > cam + VIEW_W / YDX + 5) { r.x = cam - 8 - rnd() * 20; r.y = 3 + rnd() * 15; }
      }
      const all = this.runners.map(r => ({ x: r.x, y: r.y, pl: r.pl })).concat(side.map(p => ({ x: p.x, y: p.y, pl: p })));
      for (const o of all.sort((a, b) => a.y - b.y)) { const X = sx(o.x, cam); if (X > -20 && X < VIEW_W + 20) { drawPlayer(ctx, X, sy(o.y), o.pl, t); if (o.pl.pole) drawPole(ctx, X, sy(o.y), o.pl, t); } }
      ctx.fillStyle = 'rgba(8,6,20,0.28)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      if (tctx) { tctx.clearRect(0, 0, tcv.width, tcv.height); drawTrophy(tctx, 20, 64, t, 1); }
    };
    requestAnimationFrame(loop);
  },
  stop() { this.on = false; },
};

// ---------------- title ----------------
function showTitle() {
  stopMatch();
  $('#btnContinue').style.display = hasSave() ? '' : 'none';
  screen('title');
}
function settingsModal() {
  const rows = SETTING_ROWS.map(([k, label, opts, note]) => `<div class="setrow"><b>${label}</b><div class="pchips">${opts.map(([v, l]) => `<button class="pchip ${GSET[k] === v ? 'on' : ''}" data-act="gset" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>${note ? `<small>${esc(note)}</small>` : ''}</div>`).join('');
  modal(`<h2>GAME SETTINGS</h2><p class="small muted">Saved on this device. Changes apply right away, even mid-game.</p>${rows}<div class="center"><button class="btn" data-act="closeModal">DONE</button></div>`);
}
function showHelp() {
  modal(`<h2>HOW TO PLAY</h2>
  <div class="help">
  <h3>OFFENSE</h3>
  <p><b>Call a play</b> from your playbook. Yellow dashed lines show your routes before the snap.</p>
  <p><b>SPACE / tap field</b> — snap the ball.</p>
  <p><b>Before the snap:</b> <b>Q</b> audible to another play, <b>F</b> flip the play to the other side, <b>E</b> send a receiver in motion (if a defender runs across with him, it's man coverage), <b>R</b> hot route a receiver (then pick him and a route with the number keys). The same buttons sit under the field. Watch the <b>play clock</b> — let it hit :00 and it's a delay of game.</p>
  <p><b>Throw:</b> click / tap a receiver, or press <b>1–5</b> (numbers float over their helmets). A quick <b>tap</b> fires a <b>bullet</b> (fast and flat — beats underneath defenders but can be tipped at the line); <b>hold</b> the key or the mouse a moment for a <b>lob</b> (soft and high — drops over coverage, and gives your receiver a jump ball). <b>X</b> throws it away.</p>
  <p>Receivers make diving catches, toe-tap along the sideline and fight for 50/50 balls. Low throws can be <b>tipped</b> — anybody can catch a tipped ball. Fumbles bounce around <b>live</b> until someone falls on it.</p>
  <p><b>Arrows / WASD</b> (or hold the mouse / finger on the field) — scramble with the QB, or run after the catch / handoff. If you don't steer, your runner follows the designed path.</p>
  <p>With the ball: <b>SPACE</b> juke, <b>SHIFT</b> spin, <b>F</b> stiff arm, <b>H</b> hurdle (great against a diving tackler), <b>V</b> dive forward for the extra yard, hold <b>Z</b> to <b>sprint</b> (the blue bar under him drains, and sprinting tires him out).</p>
  <p><b>Open receivers:</b> the 1–5 tags turn <b>green</b> (open), <b>yellow</b> (tight) or <b>red</b> (covered). Field Generals and Pocket Passers see it right off the snap.</p>
  <p><b>Read option:</b> on shotgun / pistol runs the QB reads the end marked <b>READ</b>. Press <b>K</b> to keep it, then <b>P</b> to pitch to the trailing back. <b>RPO</b> plays: press <b>G</b> to give it to the back, or throw.</p>
  <p><b>Ball security:</b> hold <b>T</b> to tuck the ball (much harder to fumble, a little slower). A running QB can press <b>L</b> to slide and end the play safely. Strong backs, and especially Power Backs, shed the first tackler.</p>
  <p><b>Custom plays:</b> Playbook tab → <b>MY PLAYS</b> → CREATE A PLAY. Draw routes for up to 5 receivers; saved plays appear on the play-call screen.</p>
  <h3>GAME FLOW</h3>
  <p><b>Momentum:</b> big plays, sacks and turnovers fill the bar above the score. When it's full, that team gets a ratings boost for 6 plays. <b>Clutch:</b> a game-winning drive late in the 4th gets a banner, a heartbeat and slow motion on the deciding play. <b>Scouting you:</b> call the same play 3 times in a short stretch and the CPU gets keyed on it (+3 on defense that play). Players also talk on the field: play calls and trash talk.</p>
  <h3>TWO-MINUTE DRILL</h3>
  <p>The scoreboard shows whether the clock is <b>RUNNING</b> or <b>STOPPED</b>. On the play-call screen: <b>HURRY-UP</b> (much less time off between plays), <b>NO-HUDDLE</b> (run the same play again right away), <b>SPIKE</b> (costs a down, stops the clock) and <b>KNEEL</b> (run out the clock with a lead). The CPU hurries when it's behind late and milks the clock when it's ahead.</p>
  <h3>KICKING</h3>
  <p>You kick every kickoff, punt, field goal and extra point. <b>SPACE / tap once</b> to stop the swinging <b>AIM</b> marker (green = on target), then <b>again</b> to stop the <b>POWER</b> bar. On a field goal the white tick shows the power needed to reach the posts. Better kickers swing slower.</p>
  <p><b>Returns are live:</b> when the other team kicks, you take control of your returner as soon as he catches it. Kicks deep in the end zone are touchbacks.</p>
  <h3>FREE AGENCY</h3>
  <p>Offers aren't accepted on the spot. Click a free agent to see every team's offer and your chance of landing him. Each player picks a deal at the end of the free agency day (in the offseason) or the week (in season). More money, more guaranteed money and the contract length he wants all raise your odds. He may also turn everyone down to wait for more, which raises his price.</p>
  <h3>PLAYER DEVELOPMENT</h3>
  <p>Players earn XP every week: starters the most, backups less, the practice squad least. Every few weeks that adds up to a <b>skill point (SP)</b>. Click any player to open his card and press <b>+</b> next to an attribute to spend it. A player's OVR can't go past his potential; once it gets there he's <b>MAXED</b> and stops earning points. The <b>Development</b> tab lists your whole roster and practice squad, with <b>auto-develop</b> buttons that let the coaches spend points at random for one player, for everyone at once, or every week.</p>
  <p><b>Practice squad:</b> up to ${PS_MAX} young or fringe players who practise but don't dress for games or count toward the ${ROSTER_MAX}-man roster. Send players down or promote them from the Practice Squad tab or the player card.</p>
  <h3>DEFENSE</h3>
  <p>Pick a front + coverage. Blue rings are deep zones, yellow are underneath zones, pink lines are man assignments, red are blitzers.</p>
  <p>You control the defender with the yellow ring: <b>arrows / WASD / hold mouse</b> to move, <b>SPACE</b> switches to the defender nearest the ball, <b>V</b> dives at the carrier (longer reach — but miss and you're on the ground), hold <b>Z</b> to sprint. Run into the ball carrier to tackle.</p>
  <p><b>Ball skills:</b> with the ball in the air, get under it and press <b>J</b> to jump the route (best interception chance) or <b>K</b> to swat it down; jump too early and you land flat-footed. Near the carrier, <b>B</b> tries to strip the ball, but a whiff means no tackle. A second defender close by makes it a <b>gang tackle</b>.</p>
  <p><b>Beat the block:</b> when a blocker locks you up, a meter appears over your player. Press <b>SPACE</b> when the white mark is in the green to swim or bull rush past. Pass Rushers and Blitzers get a bigger green zone.</p>
  <p><b>Before the snap:</b> <b>Q / E</b> shift the defensive line, <b>R</b> press coverage (corners jam receivers at the line — win and he's slowed, lose and he's gone), <b>F</b> put a linebacker on the QB as a <b>spy</b>, <b>G</b> crowd the box against the run.</p>
  <p>CPU defenders take real pursuit angles, the edge man keeps contain, the front seven fill their gaps on runs and deep safeties stay over the top.</p>
  <p>Don't want to play defense? Press <b>SIM DRIVE</b> on the play-call screen.</p>
  <p><b>Timeouts:</b> press <b>T</b> at any time. Between plays the clock stops right away; during a play it stops at the whistle. CPU teams use their timeouts late in each half too.</p>
  <h3>OTHER</h3>
  <p><b>ESC</b> pause · <b>M</b> mute · FG / PUNT buttons appear on the play-call screen.</p>
  <h3>FRANCHISE</h3>
  <p>18-week season (17 games + 1 bye), 7-team playoffs per conference. Manage a real-world sized salary cap, extend players in <b>Contracts</b>, sign players in <b>Free Agency</b> and hire coaches whose abilities affect your team in <b>Front Office</b>.</p>
  <p><b>Scouting</b> lists the whole upcoming draft class. Spend scouting points to narrow each prospect's rating range and reveal his potential, and star players for your board. After the season the 7-round <b>Draft</b> runs live: sim to your pick, then choose from the board.</p>
  <p><b>Fatigue:</b> players tire with every snap (more on long runs and in the trenches) and recover on the sideline. Tired players play worse; you'll get an alert and an orange/red meter over their heads. Rest them for 3 snaps from the ENERGY bar on the play-call screen.</p>
  <p><b>Morale:</b> playing time, winning, pay, contract talks, coaching and personality all matter. A badly unhappy player will request a trade — meet with him from the Home screen to trade him, make a promise, or deny it. Very low morale hurts his play.</p>
  <p><b>4th down:</b> you'll choose to go for it, punt or kick a field goal before picking a play.</p>
  <p>Your offensive line's overall sets how long the pocket holds. Throwing into tight coverage risks an interception.</p>
  <h3>GAME DAY</h3>
  <p><b>Penalties:</b> refs call holding, pass interference, false starts and offsides. When a flag goes against the other team (or yours, when you're on defense) you choose <b>ACCEPT</b> or <b>DECLINE</b>. Road teams false-start more in a loud stadium.</p>
  <p><b>After a touchdown</b> you choose: kick the extra point or <b>go for two</b> from the 2. <b>Onside kicks:</b> press <b>O</b> on the kickoff meter, or pick it when you're trailing in the second half.</p>
  <p><b>Weather:</b> rain and snow make passing, catching and kicking harder and the ball slippery; snow slows everyone down; wind hurts long kicks. Late-season games in cold cities can snow.</p>
  <p><b>Game settings</b> (title screen or pause menu): difficulty (Rookie / Pro / All-Pro / Hall of Fame), game speed, pass lead assist, how often fumbles and penalties happen, camera zoom and angle (C switches angles in a game), screen shake and slow-mo.</p>
  <p><b>The stadium:</b> games kick off in the day, at dusk or under the lights. The home crowd stands and waves towels on 3rd down and gets louder in the red zone; the band plays on first downs and scores. The turf tears up as the game goes on and snow piles up in cold-weather games.</p>
  <p><b>Broadcast:</b> the camera zooms in at the line, follows the runner and pulls back for passes; big hits shake the screen and touchdowns and interceptions go to slow motion. A score bug, a "3RD &amp; 4" marker on the line and player stat cards for big plays sit on screen; a play-by-play ticker runs under the field, big plays get an <b>instant replay</b> (SPACE skips it; turn replays off in the pause menu), halftime shows the stats, and <b>BOX SCORE</b> gives the full line score, team stats, player stats and play-by-play.</p>
  <h3>INJURIES</h3>
  <p>Every hit carries a little injury risk, and <b>exhausted players get hurt far more often</b>, so rest your tired starters. Injured players sit out until healthy and their backups start. Players out ${IR_MIN}+ weeks can go on <b>injured reserve</b> from their player card: that frees a spot on the 53, and you activate them on the Roster tab when they're healthy. Everyone heals in the offseason.</p>
  <h3>OWNER & FANS</h3>
  <p>The owner sets goals every season and grades you after the playoffs. Hit them to raise your <b>job security</b>. If it reaches 0 you're fired, but you can take a job with another team and keep playing. <b>Fans</b> love winning and stars and hate high prices. Set ticket prices and build <b>stadium upgrades</b> with team funds (separate from the cap) for more revenue, a bigger home-field edge, appeal to free agents and faster player development.</p>
  <h3>LEAGUE HISTORY</h3>
  <p>Stat leaders, season awards (MVP, Offensive and Defensive Player of the Year, Rookie of the Year, All-Pro), champions, a record book and a Hall of Fame. Players who retire after a long run with your team become legends, and you can retire their numbers.</p>
  <h3>SAVES</h3>
  <p>Three save slots, plus an automatic backup taken before every week. <b>Export</b> a save to a file or code to keep it safe or move it to another browser, and <b>import</b> it back from the SAVES menu.</p>
  </div>`, true);
}

// ---------------- exhibition setup ----------------
let EX_TEAMS = null;
function showExhibition() {
  if (!EX_TEAMS) { window.LEAGUE = null; EX_TEAMS = TEAM_DATA.map((_, i) => makeTeam(i)); }
  const opts = EX_TEAMS.map(t => `<option value="${t.id}">${esc(t.city + ' ' + t.name)} (${teamRatings(t).ovr})</option>`).join('');
  const offO = Object.keys(OFF_PLAYBOOKS).map(k => `<option>${esc(k)}</option>`).join('');
  const defO = Object.keys(DEF_PLAYBOOKS).map(k => `<option>${esc(k)}</option>`).join('');
  $('#exBody').innerHTML = `
  <div class="exgrid">
    <div class="panel"><h3>YOUR TEAM</h3><select id="exUser">${opts}</select>
      <label>Offensive playbook</label><select id="exOff">${offO}</select><div class="tag" id="exOffTag"></div>
      <label>Defensive playbook</label><select id="exDef">${defO}</select><div class="tag" id="exDefTag"></div>
      <div id="exUserPrev" class="prev"></div>
    </div>
    <div class="vs">VS</div>
    <div class="panel"><h3>OPPONENT (CPU)</h3><select id="exOpp">${opts}</select>
      <div class="tag" id="exOppPB"></div><div id="exOppPrev" class="prev"></div>
      <label>Location</label><select id="exHome"><option value="home">You are home</option><option value="away">You are away</option></select>
      <label>Difficulty</label><select id="exDiff">${DIFFS.map((d, i) => `<option value="${d[1]}" ${i === 1 ? 'selected' : ''}>${d[0]}</option>`).join('')}</select>
      <label>Game length</label><select id="exQ">${QLENS.map((q, i) => `<option value="${q[0]}" ${i === 1 ? 'selected' : ''}>${q[1]}</option>`).join('')}</select>
    </div>
  </div>
  <div class="center"><button class="btn big" data-act="exStart">KICK OFF ▶</button></div>`;
  $('#exOpp').value = String(rint(1, 31));
  const upd = () => {
    const u = EX_TEAMS[+$('#exUser').value], o = EX_TEAMS[+$('#exOpp').value];
    $('#exOffTag').textContent = OFF_PLAYBOOKS[$('#exOff').value].tag;
    $('#exDefTag').textContent = DEF_PLAYBOOKS[$('#exDef').value].tag;
    $('#exOppPB').textContent = `Runs ${o.offPB} offense · ${o.defPB} defense`;
    $('#exUserPrev').innerHTML = teamPreview(u); $('#exOppPrev').innerHTML = teamPreview(o);
  };
  ['#exUser', '#exOpp', '#exOff', '#exDef'].forEach(s => $(s).addEventListener('change', upd));
  $('#exOff').value = EX_TEAMS[0].offPB; $('#exDef').value = EX_TEAMS[0].defPB;
  $('#exUser').addEventListener('change', () => { const u = EX_TEAMS[+$('#exUser').value]; $('#exOff').value = u.offPB; $('#exDef').value = u.defPB; upd(); });
  upd();
  screen('exhibition');
}
function teamPreview(t) {
  const r = teamRatings(t), L = lineup(t);
  const star = (pos) => { const p = L[pos][0]; return p ? `${pos} ${esc(pname(p))} <span class="${ovrCls(p.ovr)}">${p.ovr}</span>` : ''; };
  return `<div class="tprev" style="border-color:${t.c1}">${teamChip(t, true)}<div><b>${esc(t.city)} ${esc(t.name)}</b><br>OVR <span class="${ovrCls(r.ovr)}">${r.ovr}</span> · OFF ${r.off} · DEF ${r.def}<br><small>${star('QB')} · ${star('WR')} · ${star('DL')}</small></div></div>`;
}
function exStart() {
  const u = EX_TEAMS[+$('#exUser').value], o = EX_TEAMS[+$('#exOpp').value];
  if (u === o) return toast('Pick two different teams', true);
  const home = $('#exHome').value === 'home';
  const off = $('#exOff').value, def = $('#exDef').value;
  SFX.init();
  const cfg = {
    home: home ? u : o, away: home ? o : u, userSide: home ? 'home' : 'away',
    qlen: +$('#exQ').value * 60, difficulty: +$('#exDiff').value, exhibition: true,
    homeOff: home ? off : o.offPB, homeDef: home ? def : o.defPB, awayOff: home ? o.offPB : off, awayDef: home ? o.defPB : def,
  };
  cfg.onEnd = () => showExhibition();
  window.LEAGUE = null;
  startMatch(cfg);
}

// ---------------- franchise: new ----------------
function prospectModal(id) {
  const L = LEAGUE, p = L.draftClass.find(x => x.id === id);
  if (!p) return;
  const v = scoutView(p), D = L.draft, myPick = D && draftOnClock() === L.user;
  const attrs = ATTRS.filter(k => OVR_W[p.pos][k]).map(k => {
    const val = v.lv === 3 ? p.a[k] : v.lv === 2 && KEY_ATTRS[p.pos].includes(k) ? Math.round(p.a[k] / 5) * 5 + '~' : '??';
    return `<div><small>${esc(ATTR_NAMES[k] || k)}</small><b>${val}</b></div>`;
  }).join('');
  const cost = SCOUT_COST[v.lv];
  modal(`<h2>${esc(p.fn)} ${esc(p.ln)} · ${p.pos}</h2>
    <p>${esc(p.sc.college)} · Age ${p.age} · ${Math.floor(p.sc.ht / 12)}'${p.sc.ht % 12}" ${p.sc.wt} lb · 40-yd ${p.sc.forty.toFixed(2)}</p>
    <p>Consensus rank <b>#${p.sc.rank}</b> · Projected round ${p.sc.proj} · Scouting level ${['NONE', 'LOOK', 'FILM', 'WORKOUT'][v.lv]}</p>
    <div class="ratings"><div><small>OVR</small><b class="${v.lv === 3 ? ovrCls(p.ovr) : 'rng'}">${v.lv === 3 ? p.ovr : v.lo + '-' + v.hi}</b></div><div><small>POTENTIAL</small><b>${v.pot}</b></div>${attrs}</div>
    <div class="panel"><h3>SCOUTING REPORT</h3><p>${esc(scoutReport(p))}</p></div>
    <div class="center">${myPick ? `<button class="btn big" data-act="draftPick" data-id="${p.id}">DRAFT ${esc(p.ln.toUpperCase())}</button>` : !D && v.lv < 3 ? `<button class="btn" data-act="scout" data-id="${p.id}" ${L.scoutPts < cost ? 'disabled' : ''}>${['LOOK', 'FILM', 'WORKOUT'][v.lv]} (${cost} PTS)</button>` : ''}
    <button class="btn" data-act="scStarP" data-id="${p.id}">${p.sc.star ? '★ ON MY BOARD' : '☆ ADD TO BOARD'}</button></div>`, true);
}
function showTeamPick(confirmed) {
  if (!confirmed) {
    const free = firstFreeSlot();
    if (!free) return savesModal('new'); // every slot is used: pick one to overwrite
    window._newSlot = free;
  }
  window.LEAGUE = null;
  const preview = TEAM_DATA.map((_, i) => makeTeam(i));
  window._pickTeams = preview;
  let html = '';
  for (let c = 0; c < 2; c++) {
    html += `<h3 class="conf">${CONFS[c]} Conference</h3><div class="pickgrid">`;
    for (const t of preview.filter(t => t.conf === c)) {
      const r = teamRatings(t);
      html += `<button class="pickteam" data-act="pickTeam" data-id="${t.id}" style="--c1:${t.c1};--c2:${t.c2}">
        ${teamChip(t, true)}<span class="pt-name">${esc(t.city)}<br><b>${esc(t.name)}</b></span><span class="pt-ovr ${ovrCls(r.ovr)}">${r.ovr}</span>
        <small>${DIVS[t.div]} · Cap space ${money(capSpace(t))}</small></button>`;
    }
    html += '</div>';
  }
  $('#pickBody').innerHTML = html;
  screen('teamPick');
}
function pickTeam(id) {
  const t = window._pickTeams[id];
  const offCards = Object.keys(OFF_PLAYBOOKS).map(k => `<label class="pbopt"><input type="radio" name="npOff" value="${esc(k)}" ${k === t.offPB ? 'checked' : ''}><b>${esc(k)}</b><small>${esc(OFF_PLAYBOOKS[k].tag)}</small></label>`).join('');
  const defCards = Object.keys(DEF_PLAYBOOKS).map(k => `<label class="pbopt"><input type="radio" name="npDef" value="${esc(k)}" ${k === t.defPB ? 'checked' : ''}><b>${esc(k)}</b><small>${esc(DEF_PLAYBOOKS[k].tag)}</small></label>`).join('');
  modal(`<h2>${teamChip(t, true)} ${esc(t.city)} ${esc(t.name)}</h2>
   ${teamPreview(t)}
   <div class="two"><div><h3>OFFENSIVE PLAYBOOK</h3>${offCards}</div><div><h3>DEFENSIVE PLAYBOOK</h3>${defCards}</div></div>
   <div class="two"><div><label>Difficulty</label><select id="npDiff">${DIFFS.map((d, i) => `<option value="${d[1]}" ${i === 1 ? 'selected' : ''}>${d[0]}</option>`).join('')}</select></div>
   <div><label>Game length</label><select id="npQ">${QLENS.map((q, i) => `<option value="${q[0]}" ${i === 1 ? 'selected' : ''}>${q[1]}</option>`).join('')}</select></div></div>
   <div class="center"><button class="btn big" data-act="startFranchise" data-id="${id}">START FRANCHISE ▶</button></div>`, true);
}
function startFranchise(id) {
  const off = document.querySelector('input[name=npOff]:checked').value, def = document.querySelector('input[name=npDef]:checked').value;
  const diff = +$('#npDiff').value, q = +$('#npQ').value;
  const L = newLeague(id, off, def);
  L.settings = { diff, qlen: q * 60 };
  L.slot = window._newSlot || firstFreeSlot() || 1;
  if (LS.get(slotKey(L.slot))) deleteSlot(L.slot); // overwriting a chosen slot
  saveLeague();
  closeModal();
  Hub.tab = 'home';
  Hub.show();
}
// continue the most recently played franchise
async function continueFranchise() {
  const m = slotsMeta(), used = Object.keys(m).map(Number).filter(n => LS.get(slotKey(n)));
  if (!used.length) return toast('No save found', true);
  const n = used.sort((a, b) => ((m[b] && m[b].saved) || 0) - ((m[a] && m[a].saved) || 0))[0];
  await playSlot(n);
}
async function playSlot(n, fromBackup) {
  const L = await loadLeague(n, fromBackup);
  if (!L) return toast(fromBackup ? 'That backup could not be loaded.' : 'That save could not be loaded. Try its backup.', true);
  saveLeague(); // re-save compressed and refresh the slot's details card
  closeModal(); Hub.tab = 'home'; Hub.show();
  if (fromBackup) toast('Backup restored.');
}

// ---------------- save slots: load, new, backup, export / import ----------------
function savesModal(mode) {
  const m = slotsMeta(), ago = t => { if (!t) return ''; const s = (Date.now() - t) / 1000; return s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' min ago' : s < 129600 ? Math.round(s / 3600) + ' hr ago' : Math.round(s / 86400) + ' days ago'; };
  const phaseTxt = x => x.phase === 'regular' ? `Week ${x.week}` : ({ playoffs: 'Playoffs', resign: 'Re-sign phase', draft: 'Draft', fa: 'Free agency' }[x.phase] || '');
  const inGame = window.LEAGUE && LEAGUE.slot;
  const cards = [];
  for (let n = 1; n <= SAVE_SLOTS; n++) {
    const has = !!LS.get(slotKey(n)), x = m[n] || {}, bak = !!LS.get(bakKey(n));
    if (!has) { cards.push(`<div class="slot empty"><small>SLOT ${n}</small><h3>EMPTY</h3><div class="ng-btns"><button class="btn" data-act="slotNew" data-n="${n}">NEW FRANCHISE HERE</button><button class="btn" data-act="slotImport" data-n="${n}">IMPORT A SAVE</button></div></div>`); continue; }
    const cur = inGame === n;
    cards.push(`<div class="slot ${cur ? 'cur' : ''}" style="--c1:${x.c1 || '#333'};--c2:${x.c2 || '#999'}"><small>SLOT ${n}${cur ? ' · PLAYING NOW' : ''}</small>
      ${x.legacy ? '<h3>SAVED FRANCHISE</h3><p class="small muted">Saved before slots existed. Load it once to see details.</p>' : `<h3><span class="chip big" style="background:${x.c1};border-color:${x.c2}">${esc(x.abbr)}</span> ${esc(x.city)} ${esc(x.name)}</h3>
      <p class="small">${x.season} · ${phaseTxt(x)} · ${esc(x.rec)}${x.titles ? ` · 🏆×${x.titles}` : ''}</p><p class="small muted">Saved ${ago(x.saved)}${bak ? ` · backup from ${ago(x.bak) || 'last week'}` : ''}</p>`}
      <div class="ng-btns">${mode === 'new' ? `<button class="btn danger" data-act="slotNew" data-n="${n}">OVERWRITE WITH NEW</button>` : `${cur ? '' : `<button class="btn big" data-act="slotPlay" data-n="${n}">PLAY ▶</button>`}`}
      ${bak && mode !== 'new' ? `<button class="btn" data-act="slotBak" data-n="${n}">RESTORE BACKUP</button>` : ''}<button class="btn" data-act="slotExport" data-n="${n}">EXPORT</button>${mode !== 'new' ? `<button class="btn" data-act="slotImport" data-n="${n}">IMPORT</button>${cur ? '' : `<button class="btn danger" data-act="slotDel" data-n="${n}">DELETE</button>`}` : ''}</div></div>`);
  }
  modal(`<h2>${mode === 'new' ? 'ALL SLOTS ARE FULL' : 'SAVE SLOTS'}</h2>
    <p class="small muted">${mode === 'new' ? 'Pick a slot to overwrite with your new franchise, or export one first to keep a copy.' : `You have ${SAVE_SLOTS} save slots. The game saves automatically and keeps a backup of each slot from the previous week. <b>Export</b> a save to keep a copy outside this browser; clearing browser data deletes saves.`}</p>
    <div class="slots">${cards.join('')}</div>`, true);
}
async function exportModal(n) {
  const code = await exportSave(n); if (!code) return toast('Nothing to export.', true);
  const x = slotsMeta()[n] || {}, fname = `pixel-gridiron-${(x.abbr || 'save').toLowerCase()}-${x.season || ''}.pgsave`;
  modal(`<h2>EXPORT SAVE · SLOT ${n}</h2>
    <p class="small">Download the save file, or copy the save code and keep it somewhere safe (a note, an email to yourself). Import it later on any browser.</p>
    <textarea id="saveCode" class="savecode" readonly>${esc(code)}</textarea>
    <p class="small muted">${Math.round(code.length / 1024)} KB</p>
    <div class="center"><button class="btn big" data-act="saveDl" data-f="${esc(fname)}">DOWNLOAD FILE</button><button class="btn" data-act="saveCopy">COPY CODE</button><button class="btn" data-act="saves">◀ BACK</button></div>`, true);
}
function importModal(n) {
  modal(`<h2>IMPORT SAVE INTO SLOT ${n}</h2>
    ${LS.get(slotKey(n)) ? '<p class="warn">This replaces the franchise in this slot.</p>' : ''}
    <p class="small">Choose a <b>.pgsave</b> file, or paste a save code.</p>
    <input type="file" id="saveFile" accept=".pgsave,.txt,.json">
    <textarea id="saveCode" class="savecode" placeholder="…or paste the save code here"></textarea>
    <div id="impMsg" class="ngmsg"></div>
    <div class="center"><button class="btn big" data-act="saveImp" data-n="${n}">IMPORT</button><button class="btn" data-act="saves">◀ BACK</button></div>`, true);
  $('#saveFile').addEventListener('change', async e => { const f = e.target.files[0]; if (f) $('#saveCode').value = await f.text(); });
}

// ---------------- franchise hub ----------------
const Hub = {
  tab: 'home', posFilter: 'ALL', faFilter: 'ALL', scFilter: 'ALL', scSort: 'rank', scStar: false, scAll: false, sorts: {}, flt: {},
  show() { screen('hub'); this.render(); },
  render() {
    const L = LEAGUE, t = userTeam();
    ensureDraftClass();
    const dp = L.draft ? L.draft.pick + 1 : 0;
    const phaseTxt = { regular: `WEEK ${L.week} OF 18`, playoffs: (PO_ROUNDS[L.playoffs ? L.playoffs.round : 0] || '').toUpperCase(), resign: 'OFFSEASON · RE-SIGN PHASE', draft: `OFFSEASON · DRAFT · ROUND ${Math.ceil(dp / 32)} · PICK ${dp}`, fa: `OFFSEASON · FREE AGENCY DAY ${L.faDay + 1}/3` }[L.phase];
    const space = capSpace(t);
    $('#hubTop').style.setProperty('--tc1', shade(t.c1, -0.35));
    $('#hubTop').innerHTML = `
      <div class="ht-team">${teamChip(t, true)}<div><div class="ht-name">${esc(t.city)} ${esc(t.name)}</div><div class="ht-sub">${record(t)} · ${L.season} SEASON · ${phaseTxt}</div></div></div>
      <div class="ht-cap"><div>CAP SPACE</div><b class="${space < 0 ? 'neg' : ''}">${money(space)}</b><div class="capbar"><i style="width:${clamp(capUsed(t) / L.cap * 100, 0, 100)}%"></i></div><small>${money(capUsed(t))} / ${money(L.cap)}</small></div>
      <div class="ht-btns"><button class="btn sm musicBtn ${MUSIC.on ? '' : 'off'}" data-act="music">${MUSIC.on ? 'MUSIC ON' : 'MUSIC OFF'}</button><button class="btn sm" data-act="help">?</button><button class="btn sm" data-act="saves">SAVES</button><button class="btn sm" data-act="saveExit">SAVE & EXIT</button></div>`;
    const tabs = [['home', 'HOME'], ['roster', 'ROSTER'], ['ps', `PRACTICE SQUAD`], ['fa', 'FREE AGENCY'], ['front', L.phase === 'draft' ? 'FRONT OFFICE · DRAFT' : 'FRONT OFFICE'], ['owner', 'OWNER & FANS'], ['standings', 'STANDINGS'], ['schedule', 'SCHEDULE'], ['history', 'LEAGUE HISTORY']];
    // the front office groups the GM's desk: staff, contracts, development, trades, scouting and the playbook
    const foTabs = [['front', 'COACHING STAFF'], ['contracts', 'CONTRACTS'], ['dev', 'DEVELOPMENT'], ['trade', 'TRADE HUB'], ['scout', L.phase === 'draft' ? 'DRAFT ROOM' : 'SCOUTING'], ['playbook', 'PLAYBOOK']];
    const inFO = foTabs.some(([k]) => k === this.tab);
    ensureBiz();
    $('#hubNav').innerHTML = tabs.map(([k, n]) => `<button class="tab ${this.tab === k || (k === 'front' && inFO) ? 'on' : ''}" data-act="tab" data-tab="${k}">${n}</button>`).join('');
    const f = this['r_' + this.tab];
    const sub = inFO ? `<div class="fonav">${foTabs.map(([k, n]) => `<button class="pchip ${this.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${n}</button>`).join('')}</div>` : '';
    $('#hubBody').innerHTML = sub + (f ? f.call(this) : '');
    if (this.tab === 'playbook') drawAllDiagrams();
    document.querySelectorAll('canvas.trophy').forEach((c, i) => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); drawTrophy(x, 20, 64, i * 0.37, 1); });
    if (L._faRes && L._faRes.length) { const r = L._faRes; L._faRes = null; saveLeague(); faResultsModal(r); }
    else if (L.owner && L.owner.fired) firedModal();
    else if (L._owner) { const o = L._owner; L._owner = null; saveLeague(); ownerModal(o); }
    else if (L._awards) { const s = L._awards; L._awards = null; saveLeague(); awardsModal(s); }
  },
  r_owner() {
    const L = LEAGUE, t = userTeam(), O = L.owner, B = t.biz;
    const secC = O.sec >= 60 ? '#62ff8a' : O.sec >= 30 ? '#ffd000' : '#ff5a6a';
    const fanC = t.fans >= 65 ? '#62ff8a' : t.fans >= 40 ? '#ffd000' : '#ff5a6a';
    const g = gateFor(t), fair = fairPrice(t);
    const goals = O.goals.map(gl => { const met = goalMet(gl); return `<div class="goal"><span>${esc(gl.txt)}</span><b class="${met ? 'pos' : 'muted'}">${met ? '✓ MET' : esc(goalStatus(gl))}</b></div>`; }).join('');
    const ups = Object.entries(STADIUM_UP).map(([k, u]) => {
      const lv = stadLvl(t, k), max = lv >= u.cost.length, c = u.cost[lv];
      return `<div class="upg"><div><b>${u.n}</b> <span class="lvl">${u.cost.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span><small>${esc(u.d)}</small></div>
        <button class="btn xs" data-act="buyUp" data-k="${k}" ${max || B.cash < c ? 'disabled' : ''}>${max ? 'MAXED' : 'BUILD ' + money(c)}</button></div>`;
    }).join('');
    const hist = O.hist.slice(0, 5).map(h => `<p class="small">${h.season} (${h.rec}): ${h.res.filter(r => r.met).length}/${h.res.length} goals · <span class="${h.d >= 0 ? 'pos' : 'neg'}">${h.d >= 0 ? '+' : ''}${h.d}</span> → ${h.sec}</p>`).join('');
    return `<div class="homegrid"><div>
      <div class="panel ${O.sec < 30 ? 'alertp' : ''}"><h3>THE OWNER</h3>
        <p class="small">JOB SECURITY <b style="color:${secC}">${O.sec}/100</b></p><div class="gauge"><b style="width:${O.sec}%;background:${secC}"></b></div>
        <p class="small muted">${O.sec >= 70 ? 'The owner trusts you completely.' : O.sec >= 45 ? 'The owner is watching, but patient.' : O.sec >= 25 ? 'You are on the hot seat. Hit your goals this year.' : 'One more bad season and you are gone.'}</p>
        <h3>${L.season} GOALS</h3>${goals}
        <p class="small muted">Goals are graded after the Championship Bowl. Met goals raise job security, missed ones cost you. A title helps a lot. If it hits 0 you're fired, but you can take a job with another team.</p>
        ${hist ? `<h3>PAST REVIEWS</h3>${hist}` : ''}</div>
      <div class="panel"><h3>FANS</h3>
        <p class="small">FAN HAPPINESS <b style="color:${fanC}">${t.fans}/100</b></p><div class="gauge"><b style="width:${t.fans}%;background:${fanC}"></b></div>
        <p class="small muted">Fans love winning, star players and a nice stadium, and hate getting gouged on tickets. Happy fans fill the seats, make your home crowd louder (a bigger home-field edge) and make free agents more interested.</p></div>
    </div><div>
      <div class="panel"><h3>TICKETS & REVENUE</h3>
        <div class="goal"><span>TICKET PRICE</span><span><button class="btn xs" data-act="tix" data-d="-10">−</button> <b>$${B.price}</b> <button class="btn xs" data-act="tix" data-d="10">+</button></span></div>
        <div class="goal"><span>WHAT FANS THINK IS FAIR</span><b>$${fair}</b></div>
        <div class="goal"><span>PROJECTED CROWD</span><b>${g.att.toLocaleString()} / ${capacity(t).toLocaleString()} (${Math.round(g.att / capacity(t) * 100)}%)</b></div>
        <div class="goal"><span>PROJECTED GATE PER HOME GAME</span><b>${money(g.rev)}</b></div>
        <div class="goal"><span>TICKET REVENUE THIS SEASON</span><b>${money(B.rev || 0)}</b></div>
        <div class="goal"><span>TEAM FUNDS (for stadium projects)</span><b class="pos">${money(B.cash)}</b></div>
        <p class="small muted">Team funds are separate from the salary cap. They grow every week from TV and merchandise money, plus your home gates.</p></div>
      <div class="panel"><h3>STADIUM UPGRADES</h3>${ups}</div>
    </div></div>`;
  },
  r_history() {
    const L = LEAGUE, t = userTeam(), sub = this.histTab || 'leaders';
    ensureHistory();
    const tabs = [['leaders', `${L.season} LEADERS`], ['awards', 'AWARDS & CHAMPIONS'], ['records', 'RECORD BOOK'], ['hof', 'HALL OF FAME'], ['ring', 'RETIRED NUMBERS']];
    const nav = `<div class="filters">${tabs.map(([k, n]) => `<button class="pchip ${sub === k ? 'on' : ''}" data-act="histTab" data-t="${k}">${n}</button>`).join('')}</div>`;
    let body = '';
    if (sub === 'leaders') {
      const cats = [['pyds', 'PASSING YARDS'], ['ptd', 'PASSING TD'], ['rush', 'RUSHING YARDS'], ['rutd', 'RUSHING TD'], ['ryds', 'RECEIVING YARDS'], ['rec', 'RECEPTIONS'], ['rtd', 'RECEIVING TD'], ['tkl', 'TACKLES'], ['sack', 'SACKS'], ['dint', 'INTERCEPTIONS']];
      body = `<p class="small muted">Regular-season stats across the league (games you play and simulated games).</p><div class="awcard">${cats.map(([k, n]) => `<div><b>${n}</b>${seasonLeaders(k, 5).map((x, i) => `<p class="link ${x.t.id === L.user ? 'pos' : ''}" data-act="player" data-id="${x.p.id}">${i + 1}. ${esc(pname(x.p))} <small>${esc(x.t.abbr)}</small> — ${x.p.stats[k]}</p>`).join('') || '<p class="muted">No stats yet.</p>'}</div>`).join('')}</div>`;
    } else if (sub === 'awards') {
      const seasons = new Set(L.champions.map(c => c.season).concat(L.history.map(h => h.season)));
      const nm = r => r ? `${r.pos} ${esc(r.n)} <small>${esc(r.tm)}</small>` : '<span class="muted">—</span>';
      body = [...seasons].sort((a, b) => b - a).map(s => {
        const h = L.history.find(x => x.season === s) || {}, c = L.champions.find(x => x.season === s);
        return `<div class="panel"><h3>${s} SEASON</h3><p>🏆 CHAMPION: ${c ? `${teamChip(L.teams[c.team])} ${esc(L.teams[c.team].city)} ${esc(L.teams[c.team].name)}` : '<span class="muted">TBD</span>'}${h.runner != null ? ` <small class="muted">def. ${esc(L.teams[h.runner].abbr)}</small>` : ''}</p>
          ${h.mvp ? `<div class="awcard"><div><b>MVP</b>${nm(h.mvp)}<br><small>${esc(h.mvp.line)}</small></div><div><b>OFFENSIVE POY</b>${nm(h.opoy)}<br><small>${h.opoy ? esc(h.opoy.line) : ''}</small></div><div><b>DEFENSIVE POY</b>${nm(h.dpoy)}<br><small>${h.dpoy ? esc(h.dpoy.line) : ''}</small></div><div><b>ROOKIE OF THE YEAR</b>${nm(h.roy)}<br><small>${h.roy ? esc(h.roy.line) : ''}</small></div></div>
          <p class="small"><b>ALL-PRO:</b> ${h.allPro.map(r => `<span class="${r.tid === L.user ? 'pos' : ''}">${r.pos} ${esc(r.n)} (${esc(r.tm)})</span>`).join(' · ')}</p>` : '<p class="muted small">Awards are handed out when the regular season ends.</p>'}</div>`;
      }).join('') || '<p class="muted">No seasons completed yet.</p>';
    } else if (sub === 'records') {
      const R = L.records, blk = (list, career) => (list || []).map((e, i) => `<p>${i + 1}. ${esc(e.n)} <small>${e.pos} · ${esc(e.tm)}${career ? '' : ' · ' + e.yr}</small> — <b>${e.v}</b></p>`).join('') || '<p class="muted">—</p>';
      body = `<p class="small muted">Records are written into the book at the end of each season.</p><h3>SINGLE SEASON</h3><div class="awcard">${REC_KEYS.map(([k, n]) => `<div><b>${n}</b>${blk(R.season[k])}</div>`).join('')}</div>
        <h3>CAREER (SINCE THE LEAGUE BEGAN)</h3><div class="awcard">${REC_KEYS.map(([k, n]) => `<div><b>${n}</b>${blk(R.career[k], true)}</div>`).join('')}</div>`;
    } else if (sub === 'hof') {
      body = L.hof.length ? `<div class="awcard">${L.hof.map(h => `<div><b>${h.pos} ${esc(h.n)}</b>${esc(h.tm)} · #${h.num} · inducted ${h.yr}<br><small>Peak ${h.peak} OVR · ${h.yrs} seasons${h.ap ? ` · ${h.ap}× All-Pro` : ''}${h.rings ? ` · ${h.rings}× champ` : ''}</small><br><small>${h.aw.map(esc).join(', ')}</small><br><small class="muted">${esc(h.line)}</small></div>`).join('')}</div>` : '<p class="muted">The Hall of Fame is empty. Great players who retire with big careers, awards, All-Pro nods and titles get voted in.</p>';
    } else {
      const lg = t.legends || [], rn = t.retiredNums || [];
      body = `<div class="panel"><h3>${esc(t.abbr)} RING OF HONOR</h3>${rn.length ? rn.map(r => `<span class="ringnum">${r.num}<small>${esc(r.n)}</small></span>`).join('') : '<p class="muted small">No numbers retired yet.</p>'}</div>
        <div class="panel"><h3>TEAM LEGENDS</h3><p class="small muted">Players who retire after 3+ seasons with your team (or as Hall of Famers) appear here. Retire a number and nobody on your team wears it again.</p>
        ${lg.length ? `<table class="tbl">${lg.map(x => `<tr><td>#${x.num}</td><td>${x.pos} ${esc(x.n)}${x.hof ? ' <span class="badge g">HOF</span>' : ''}</td><td class="small">${x.yrs} seasons · retired ${x.yr}</td><td class="small">${esc(x.line)}</td><td>${x.retired || rn.some(r => r.num === x.num) ? '<span class="muted small">RETIRED</span>' : `<button class="btn xs" data-act="retireNum" data-id="${x.id}">RETIRE #${x.num}</button>`}</td></tr>`).join('')}</table>` : '<p class="muted small">No legends yet.</p>'}</div>`;
    }
    return nav + body;
  },
  r_home() {
    const L = LEAGUE, t = userTeam(), r = teamRatings(t);
    let next = '';
    if (L.phase === 'regular') {
      const g = gameForTeam(L.week, L.user);
      if (g) {
        const home = g.h === L.user, o = L.teams[home ? g.a : g.h], orr = teamRatings(o);
        next = `<div class="nextgame"><div class="ng-lbl">WEEK ${L.week}</div>
          <div class="ng-teams">${teamChip(t, true)}<span class="ng-vs">${home ? 'VS' : '@'}</span>${teamChip(o, true)}</div>
          <div>${esc(o.city)} ${esc(o.name)} (${record(o)}) · OVR <span class="${ovrCls(orr.ovr)}">${orr.ovr}</span> vs your <span class="${ovrCls(r.ovr)}">${r.ovr}</span></div>
          <div class="ng-btns"><button class="btn big" data-act="playGame">PLAY GAME ▶</button><button class="btn" data-act="simGame">SIM GAME</button></div></div>`;
      } else next = `<div class="nextgame"><div class="ng-lbl">WEEK ${L.week}</div><h2>BYE WEEK</h2><button class="btn big" data-act="simGame">ADVANCE ▶</button></div>`;
    } else if (L.phase === 'playoffs') {
      const g = userPlayoffGame();
      const rn = PO_ROUNDS[L.playoffs.round];
      if (g) {
        const home = g.h === L.user, o = L.teams[home ? g.a : g.h];
        next = `<div class="nextgame po"><div class="ng-lbl">${rn.toUpperCase()}</div><div class="ng-teams">${teamChip(t, true)}<span class="ng-vs">${home ? 'VS' : '@'}</span>${teamChip(o, true)}</div>
        <div>${esc(o.city)} ${esc(o.name)} (${record(o)})</div><div class="ng-btns"><button class="btn big" data-act="playGame">PLAY GAME ▶</button><button class="btn" data-act="simGame">SIM GAME</button></div></div>`;
      } else next = `<div class="nextgame"><div class="ng-lbl">${rn.toUpperCase()}</div><p>${L.playoffs.seeds.flat().includes(L.user) ? 'Your season is over.' : 'You missed the playoffs.'}</p><button class="btn big" data-act="simGame">SIM ${rn.toUpperCase()} ▶</button></div>`;
    } else if (L.phase === 'resign') {
      const exp = t.roster.filter(p => p.contract.yrs === 1 && !p.ext);
      next = `<div class="nextgame"><div class="ng-lbl">OFFSEASON</div><h2>RE-SIGN PHASE</h2>
        <p>${exp.length} of your players have expiring contracts. Extend the ones you want to keep in <b>Contracts</b> — everyone else hits free agency.</p>
        <div class="ng-btns"><button class="btn" data-act="tab" data-tab="contracts">GO TO CONTRACTS</button><button class="btn" data-act="tab" data-tab="scout">SCOUT THE DRAFT</button><button class="btn big" data-act="toFA">ADVANCE TO THE DRAFT ▶</button></div></div>`;
    } else if (L.phase === 'draft') {
      const D = L.draft, oc = L.teams[draftOnClock()], mine = D.order.slice(D.pick).filter(x => x === L.user).length;
      next = `<div class="nextgame po"><div class="ng-lbl">OFFSEASON</div><h2>${L.season} DRAFT · ROUND ${Math.ceil((D.pick + 1) / 32)}</h2>
        <p>Pick #${D.pick + 1} · On the clock: ${teamChip(oc)} ${esc(oc.city)} ${esc(oc.name)}. You have ${mine} pick${mine === 1 ? '' : 's'} left.</p>
        <div class="ng-btns"><button class="btn big" data-act="tab" data-tab="scout">ENTER DRAFT ROOM ▶</button></div></div>`;
    } else if (L.phase === 'fa') {
      next = `<div class="nextgame"><div class="ng-lbl">OFFSEASON</div><h2>FREE AGENCY · DAY ${L.faDay + 1}/3</h2>
        <p>Rookies from the draft have joined your roster. Make offers to free agents. Other teams are bidding too, and players pick their deals at the end of each day. Pending offers: ${pendingUserBids().length}. Roster: ${t.roster.length}/${ROSTER_MAX}.</p>
        <div class="ng-btns"><button class="btn" data-act="tab" data-tab="fa">FREE AGENTS</button>${L.faDay < 2 ? '<button class="btn" data-act="faDay">ADVANCE DAY</button>' : ''}<button class="btn big" data-act="startSeason">START ${L.season} SEASON ▶</button></div></div>`;
    }
    const div = standingsSort(L.teams.filter(x => x.conf === t.conf && x.div === t.div));
    const titles = L.champions.filter(c => c.team === L.user);
    const champ = `<div class="panel"><h3>TROPHY CASE</h3>${titles.length ? `<div class="trophycase">${titles.map(c => `<div class="center"><canvas class="trophy" width="40" height="66"></canvas><br><small>${c.season}</small></div>`).join('')}</div>` : '<p class="muted">No championships yet. Win the Championship Bowl to put a trophy here.</p>'}
      ${L.champions[0] ? `<p class="muted">Last champion: ${teamChip(L.teams[L.champions[0].team])} ${esc(L.teams[L.champions[0].team].city)} (${L.champions[0].season})</p>` : ''}</div>`;
    t.roster.forEach(ensureMor);
    const reqs = t.roster.filter(p => p.tradeReq);
    const unhappy = t.roster.filter(p => !p.tradeReq && p.mor < 40).sort((a, b) => a.mor - b.mor).slice(0, 4);
    const lockerRoom = `<div class="panel ${reqs.length ? 'alertp' : ''}"><h3>LOCKER ROOM</h3>
      ${reqs.map(p => `<div class="treq"><span class="badge r">TRADE REQUEST</span> <b>${p.pos} ${esc(p.fn)} ${esc(p.ln)}</b> (${p.ovr})${p.tradeReq.denied ? ' <small>denied</small>' : ''}<p class="small">${esc(p.tradeReq.reason)}</p><button class="btn xs" data-act="meet" data-id="${p.id}">MEET WITH PLAYER</button></div>`).join('')}
      ${unhappy.map(p => { const m = moodLabel(p.mor); const w = moraleFactors(p, t).sort((a, b) => a.d - b.d)[0]; return `<p class="small link" data-act="player" data-id="${p.id}"><span class="${m[1]}">${m[0]}</span> ${p.pos} ${esc(pname(p))}${w && w.d < 0 ? ` — ${esc(w.txt)}` : ''}</p>`; }).join('')}
      ${!reqs.length && !unhappy.length ? '<p class="muted">The locker room is in good shape.</p>' : ''}
      <p class="small muted">Team morale: ${Math.round(t.roster.reduce((s, p) => s + p.mor, 0) / Math.max(1, t.roster.length))}/100</p></div>`;
    const injs = injuryReport(t);
    const injPanel = `<div class="panel"><h3>INJURY REPORT</h3>${injs.length ? injs.map(p => `<p class="small link" data-act="player" data-id="${p.id}">${injBadge(p)} ${p.pos} ${esc(pname(p))} <span class="muted">— ${p.inj ? esc(p.inj.type) : 'healthy, activate from IR'}</span></p>`).join('') : '<p class="muted small">Everyone is healthy.</p>'}</div>`;
    const O = L.owner, secC = O.sec >= 60 ? 'pos' : O.sec >= 30 ? '' : 'neg';
    const ownerPanel = `<div class="panel"><h3>OWNER & FANS</h3><p class="small">Job security <b class="${secC}">${O.sec}/100</b> · Fans <b>${t.fans}/100</b> · Team funds <b>${money(t.biz.cash)}</b></p>
      ${O.goals.map(gl => `<p class="small">${goalMet(gl) ? '<span class="pos">✓</span>' : '○'} ${esc(gl.txt)}</p>`).join('')}
      <div class="center"><button class="btn xs" data-act="tab" data-tab="owner">OWNER & FANS</button>${L.lastBox ? '<button class="btn xs" data-act="boxScore">LAST GAME BOX SCORE</button>' : ''}</div></div>`;
    return `<div class="homegrid">
      <div>${next}${lockerRoom}${injPanel}${ownerPanel}
        <div class="panel"><h3>TEAM RATINGS</h3>
        <div class="ratings">${[['OVR', r.ovr], ['OFF', r.off], ['DEF', r.def], ['PASS', Math.round(r.pass)], ['RUN', Math.round(r.run)], ['PASS D', Math.round(r.pdef)], ['RUN D', Math.round(r.rdef)]].map(([k, v]) => `<div><small>${k}</small><b class="${ovrCls(v)}">${v}</b></div>`).join('')}</div>
        <p class="muted">Playbooks: ${esc(t.offPB)} / ${esc(t.defPB)} · Roster ${t.roster.length}/${ROSTER_MAX}</p></div>
        <div class="panel"><h3>${CONFS[t.conf].toUpperCase()} ${DIVS[t.div].toUpperCase()}</h3><table class="tbl">${div.map(x => `<tr class="${x.id === L.user ? 'me' : ''}"><td>${teamChip(x)}</td><td>${esc(x.city)}</td><td>${record(x)}</td><td>${x.pf - x.pa >= 0 ? '+' : ''}${x.pf - x.pa}</td></tr>`).join('')}</table></div>
        ${champ}
      </div>
      <div class="panel news"><h3>LEAGUE NEWS</h3>${L.news.slice(0, 26).map(n => `<p>${esc(n)}</p>`).join('')}</div>
    </div>`;
  },
  r_roster() {
    const t = userTeam();
    const chips = ['ALL'].concat(POS_LIST).map(p => `<button class="pchip ${this.posFilter === p ? 'on' : ''}" data-act="posFilter" data-pos="${p}">${p}</button>`).join('');
    t.roster.forEach(ensureMor);
    const list = applyListTools('roster', t.roster.filter(p => this.posFilter === 'ALL' || p.pos === this.posFilter), { by: 'pos', dir: 1 });
    const spTot = t.roster.concat(psOf(t)).reduce((s, p) => s + (p.sp || 0), 0);
    return `<div class="filters">${chips}<span class="muted">${t.roster.length}/${ROSTER_MAX} players · showing ${list.length}</span></div>
     ${spTot ? `<p class="spnote"><span class="badge sp">${spTot} SP</span> Your players have <b>${spTot}</b> unspent skill point${spTot === 1 ? '' : 's'}. <button class="btn xs" data-act="tab" data-tab="dev">GO TO DEVELOPMENT</button></p>` : ''}
     ${listTools('roster', ['pos', 'ovr', 'pot', 'sp', 'age', 'mor', 'sal', 'yrs', 'name'])}
     <table class="tbl rows"><tr><th>#</th><th>NAME</th><th>POS</th><th>AGE</th><th>OVR</th><th>POT</th><th>MORALE</th><th>KEY RATINGS</th><th>CONTRACT</th><th>SEASON</th></tr>
     ${list.map(p => { const m = moodLabel(p.mor); return `<tr data-act="player" data-id="${p.id}"><td>${p.num}</td><td>${esc(p.fn)} ${esc(p.ln)}${p.rookie && p.exp === 0 ? ' <span class="badge">R</span>' : ''}${p.sp ? ` <span class="badge sp">${p.sp} SP</span>` : ''}${isMaxed(p) ? ' <span class="badge g">MAX</span>' : ''}${p.tradeReq ? ' <span class="badge r">TRADE REQ</span>' : ''}${injBadge(p)}</td><td>${p.pos}</td><td>${p.age}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td class="${ovrCls(p.pot)}">${p.pot}</td>
       <td class="${m[1]}">${m[0]} <small>${p.mor}</small></td>
       <td class="small">${KEY_ATTRS[p.pos].map(k => `${k.toUpperCase()} ${p.a[k]}`).join(' · ')}</td><td>${money(p.contract.sal)} × ${p.contract.yrs}${p.ext ? ' <span class="badge g">EXT</span>' : ''}</td><td class="small">${statLine(p)}</td></tr>`; }).join('')}</table>
     <div class="panel"><h3>INJURED RESERVE (${irOf(t).length}) <small class="muted">· doesn't count toward the 53 · salary still counts against the cap</small></h3>
     ${irOf(t).length ? `<table class="tbl">${irOf(t).map(p => `<tr class="irrow"><td>${p.num}</td><td class="link" data-act="player" data-id="${p.id}">${p.pos} ${esc(p.fn)} ${esc(p.ln)}${injBadge(p)}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td class="small">${p.inj ? esc(p.inj.type) : 'Healthy'}</td><td>${p.inj ? '' : `<button class="btn xs" data-act="fromIR" data-id="${p.id}">ACTIVATE</button>`}</td></tr>`).join('')}</table>` : '<p class="muted small">Nobody on IR. Players hurt for ' + IR_MIN + '+ weeks can be moved here from their player card to free a roster spot.</p>'}
     ${t.roster.filter(p => p.inj && p.inj.wk >= IR_MIN).map(p => `<p class="small">${p.pos} ${esc(pname(p))} is ${injLabel(p).toLowerCase()} <button class="btn xs" data-act="toIR" data-id="${p.id}">PLACE ON IR</button></p>`).join('')}</div>`;
  },
  r_contracts() {
    const L = LEAGUE, t = userTeam();
    const nextCap = L.phase === 'fa' ? L.cap : capFor(L.season + 1);
    const commit = nextYearCommit(t);
    const list = applyListTools('contracts', t.roster.concat(psOf(t)), { by: 'sal', dir: -1 });
    return `${listTools('contracts', ['sal', 'yrs', 'ovr', 'pot', 'age', 'mor', 'pos', 'name'])}<div class="capcards">
      <div class="panel"><small>${L.season} CAP</small><b>${money(L.cap)}</b></div>
      <div class="panel"><small>ACTIVE CONTRACTS</small><b>${money(capUsed(t) - (t.deadCap || 0))}</b></div>
      <div class="panel"><small>DEAD MONEY</small><b class="neg">${money(t.deadCap || 0)}</b></div>
      <div class="panel"><small>CAP SPACE</small><b class="${capSpace(t) < 0 ? 'neg' : 'pos'}">${money(capSpace(t))}</b></div>
      ${L.phase !== 'fa' ? `<div class="panel"><small>${L.season + 1} PROJECTED</small><b>${money(commit)} / ${money(nextCap)}</b></div>` : ''}
    </div>
    <p class="muted">Players with 2 or fewer years left can be extended. Extensions take effect next season and replace the remaining years. Releasing a player costs his remaining guaranteed money as dead cap this season.</p>
    <table class="tbl rows"><tr><th>NAME</th><th>POS</th><th>AGE</th><th>OVR</th><th>CAP HIT</th><th>YRS</th><th>GTD LEFT</th><th>STATUS</th><th></th></tr>
    ${list.map(p => {
      const exp = p.contract.yrs === 1;
      let status = p.ext ? `<span class="badge g">EXT ${money(p.ext.sal)}×${p.ext.yrs}</span>` : p.noNeg ? '<span class="badge r">WON\'T NEGOTIATE</span>' : exp ? '<span class="badge y">EXPIRING</span>' : '';
      const can = !p.ext && !p.noNeg && p.contract.yrs <= 2 && L.phase !== 'fa';
      return `<tr><td data-act="player" data-id="${p.id}" class="link">${esc(p.fn)} ${esc(p.ln)}${p.onPS ? ' <span class="badge y">PS</span>' : ''}</td><td>${p.pos}</td><td>${p.age}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td>${money(p.contract.sal)}</td><td>${p.contract.yrs}</td><td>${money(p.contract.gtd)}</td><td>${status}</td>
      <td>${can ? `<button class="btn xs" data-act="negotiate" data-id="${p.id}" data-kind="ext">EXTEND</button>` : ''}</td></tr>`;
    }).join('')}</table>`;
  },
  r_fa() {
    const L = LEAGUE, t = userTeam();
    const chips = ['ALL'].concat(POS_LIST).map(p => `<button class="pchip ${this.faFilter === p ? 'on' : ''}" data-act="faFilter" data-pos="${p}">${p}</button>`).join('');
    const list = applyListTools('fa', L.fa.filter(p => this.faFilter === 'ALL' || p.pos === this.faFilter), { by: 'ovr', dir: -1 }).slice(0, 150);
    const closed = L.phase === 'resign';
    if (!closed) ensureBids();
    const mine = pendingUserBids();
    const committed = round2(mine.reduce((s, p) => s + p.userBid.aav, 0));
    const when = L.phase === 'fa' ? 'when you advance the day (or start the season)' : L.phase === 'regular' || L.phase === 'playoffs' ? 'when the week ends' : 'on the first day of free agency';
    const pending = mine.length ? `<div class="panel offers"><h3>YOUR PENDING OFFERS <small>${money(committed)} of cap space promised · players decide ${when}</small></h3><table class="tbl">
      ${mine.map(p => { const me = faChances(p, p.userBid).find(o => o.tid === L.user), c = Math.round(me.pct * 100); return `<tr class="link" data-act="player" data-id="${p.id}"><td>${p.pos} <b>${esc(p.fn)} ${esc(p.ln)}</b> (${p.ovr})</td><td>${money(p.userBid.aav)} × ${p.userBid.yrs} · ${Math.round(p.userBid.gpct * 100)}% gtd</td><td>${(p.bids || []).length} rival offer${(p.bids || []).length === 1 ? '' : 's'}</td><td class="pct"><span class="chbar"><b class="mine" style="width:${c}%"></b></span><b class="${c >= 60 ? 'pos' : c >= 35 ? '' : 'neg'}">${c}%</b></td></tr>`; }).join('')}</table></div>` : '';
    return `<div class="filters">${chips}<span class="muted">Cap space ${money(capSpace(t))}${committed ? ` (${money(round2(capSpace(t) - committed))} after offers)` : ''} · Roster ${t.roster.length}/${ROSTER_MAX}</span></div>
    ${closed ? '<p class="warn">Free agency opens after the re-sign phase.</p>' : `<p class="small muted">Offers aren't accepted on the spot. Other teams bid too, and each player picks a deal ${when}. Click a player to see who else has offered.</p>`}
    ${pending}
    ${listTools('fa', ['ovr', 'pot', 'age', 'sal', 'pos', 'name'])}
    <table class="tbl rows"><tr><th>NAME</th><th>POS</th><th>AGE</th><th>OVR</th><th>POT</th><th>KEY RATINGS</th><th>ASKING</th><th>OFFERS</th><th></th></tr>
    ${list.map(p => { const a = askFor(p, t, 'fa'), nb = (p.bids || []).length; return `<tr class="${p.userBid ? 'me' : ''}"><td data-act="player" data-id="${p.id}" class="link">${esc(p.fn)} ${esc(p.ln)}</td><td>${p.pos}</td><td>${p.age}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td class="${ovrCls(p.pot)}">${p.pot}</td>
      <td class="small">${KEY_ATTRS[p.pos].map(k => `${k.toUpperCase()} ${p.a[k]}`).join(' · ')}</td><td>${money(a.aav)} × ${a.yrs} yrs · ${Math.round(a.gpct * 100)}% gtd</td>
      <td class="link" data-act="player" data-id="${p.id}">${closed ? '' : nb ? `<span class="badge r">${nb} TEAM${nb === 1 ? '' : 'S'}</span>` : '<span class="muted">—</span>'}${p.userBid ? ' <span class="badge sp">YOURS</span>' : ''}</td>
      <td>${closed ? '' : `<button class="btn xs" data-act="negotiate" data-id="${p.id}" data-kind="fa">${p.userBid ? 'EDIT' : 'OFFER'}</button>${psEligible(p) && !nb ? ` <button class="btn xs" data-act="signPS" data-id="${p.id}" title="Sign to the practice squad for ${money(PS_SAL)}">PS</button>` : ''}`}</td></tr>`; }).join('')}</table>`;
  },
  r_trade() {
    const L = LEAGUE, me = userTeam();
    ensureTradeMarket();
    const open = tradeWindowOpen(), sub = this.trTab || 'mine';
    const mine = me.roster;
    const nb = mine.filter(p => p.tradeStatus === 'block').length, nu = mine.filter(p => p.tradeStatus === 'untouchable').length, ni = mine.filter(p => tradeIneligible(p)).length;
    ensurePicks();
    const inc = (L.incoming || []).map((o, i) => ({ o, i, p: mine.find(x => x.id === o.pid), t: L.teams[o.tid] }))
      .map(x => ({ ...x, q: x.o.qid != null ? x.t.roster.find(y => y.id === x.o.qid) : null, ks: (x.o.kids || []).map(id => L.picks.find(k => k.id === id && k.own === x.t.id)) }))
      .filter(x => x.p && (x.q || (x.ks.length && x.ks.every(Boolean))));
    const pl = (p, extra) => `<b class="link" data-act="player" data-id="${p.id}">${p.pos} ${esc(p.fn)} ${esc(p.ln)}</b> <span class="${ovrCls(p.ovr)}">${p.ovr}</span> <small class="muted">${p.age}y · ${money(p.contract.sal)}×${p.contract.yrs}</small>${extra || ''}`;
    const head = `<div class="capcards">
      <div class="panel ${open ? '' : 'alertp'}"><small>TRADE WINDOW</small><b class="${open ? 'pos' : 'neg'}">${open ? 'OPEN' : 'CLOSED'}</b><small>${esc(tradeWindowTxt())}</small></div>
      <div class="panel"><small>YOUR TRADE BLOCK</small><b>${nb}</b><small>${nu} untouchable · ${ni} ineligible</small></div>
      <div class="panel"><small>OFFERS FOR YOUR PLAYERS</small><b class="${inc.length ? 'o-elite' : ''}">${inc.length}</b><small>new offers every week</small></div>
      <div class="panel"><small>CAP SPACE</small><b>${money(capSpace(me))}</b><small>both teams must fit under the cap</small></div></div>
      <div class="filters">${[['mine', 'MY TEAM'], ['build', 'TRADE BUILDER'], ['league', 'LEAGUE TRADE BLOCKS'], ['wire', 'TRADE WIRE']].map(([k, n]) => `<button class="pchip ${sub === k ? 'on' : ''}" data-act="trTab" data-k="${k}">${n}</button>`).join('')}</div>`;
    if (sub === 'build') return head + this.tradeBuilder();
    if (sub === 'league') {
      const rows = [];
      for (const t of L.teams) { if (t.id === L.user) continue; for (const id of t.block || []) { const p = t.roster.find(x => x.id === id); if (p && (this.posFilter === 'ALL' || p.pos === this.posFilter)) rows.push({ t, p }); } }
      rows.sort((a, b) => b.p.ovr - a.p.ovr);
      const chips = ['ALL'].concat(POS_LIST).map(p => `<button class="pchip ${this.posFilter === p ? 'on' : ''}" data-act="posFilter" data-pos="${p}">${p}</button>`).join('');
      return head + `<p class="small muted">Players other teams are shopping right now. Blocks change every week. Offer one of your players straight up; they accept if the value works for them.</p><div class="filters">${chips}</div>
        <table class="tbl rows"><tr><th>TEAM</th><th>PLAYER</th><th>POS</th><th>AGE</th><th>OVR</th><th>POT</th><th>CONTRACT</th><th>WHY</th><th></th></tr>
        ${rows.map(({ t, p }) => `<tr><td>${teamChip(t)} <small>${t.w}-${t.l}</small></td><td class="link" data-act="player" data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}</td><td>${p.pos}</td><td>${p.age}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td class="${ovrCls(p.pot)}">${p.pot}</td><td>${money(p.contract.sal)} × ${p.contract.yrs}</td><td class="small">${esc((t.blockWhy || {})[p.id] || 'Open to offers')}</td>
          <td><button class="btn xs" data-act="propose" data-tid="${t.id}" data-qid="${p.id}" ${open ? '' : 'disabled'}>MAKE OFFER</button></td></tr>`).join('') || '<tr><td colspan="9" class="muted">No players on the block right now.</td></tr>'}</table>`;
    }
    if (sub === 'wire') {
      const log = (L.tradeLog || []).filter(x => !this.trMine || x.user);
      return head + `<div class="filters"><button class="pchip ${!this.trMine ? 'on' : ''}" data-act="trMine" data-v="0">ALL TRADES</button><button class="pchip ${this.trMine ? 'on' : ''}" data-act="trMine" data-v="1">MY TRADES</button></div>
        ${log.length ? `<table class="tbl rows"><tr><th>WHEN</th><th>TEAM</th><th>SENDS</th><th></th><th>TEAM</th><th>SENDS</th></tr>${log.map(x => `<tr class="${x.user ? 'me' : ''}"><td class="small">${x.season} ${esc(x.when)}</td><td>${teamChip(L.teams[x.a])}</td><td class="small">${esc(x.pa.n)}${x.pa.ovr != null ? ` <span class="${ovrCls(x.pa.ovr)}">${x.pa.ovr}</span>` : ''}</td><td>⇄</td><td>${teamChip(L.teams[x.b])}</td><td class="small">${esc(x.pb.n)}${x.pb.ovr != null ? ` <span class="${ovrCls(x.pb.ovr)}">${x.pb.ovr}</span>` : ''}</td></tr>`).join('')}</table>` : '<p class="muted">No trades yet. CPU teams make deals as the weeks and free agency days go by.</p>'}`;
    }
    const myPicks = picksOf(me);
    const st = p => {
      const ie = tradeIneligible(p);
      if (ie) return `<span class="badge r" title="${esc(ie)}">INELIGIBLE</span> <small class="muted">${esc(ie)}</small>`;
      return `<button class="pchip ${p.tradeStatus === 'block' ? 'on' : ''}" data-act="trStatus" data-id="${p.id}" data-s="block">ON BLOCK</button><button class="pchip ${p.tradeStatus === 'untouchable' ? 'on untouch' : ''}" data-act="trStatus" data-id="${p.id}" data-s="untouchable">UNTOUCHABLE</button>`;
    };
    const chips = ['ALL'].concat(POS_LIST).map(p => `<button class="pchip ${this.posFilter === p ? 'on' : ''}" data-act="posFilter" data-pos="${p}">${p}</button>`).join('');
    const list = applyListTools('trade', mine.filter(p => this.posFilter === 'ALL' || p.pos === this.posFilter), { by: 'ovr', dir: -1 });
    return head + `<div class="panel"><h3>YOUR DRAFT PICKS <small class="muted">${myPicks.length} picks over the next two drafts · trade them in the Trade Builder</small></h3><div class="pickchips">${myPicks.map(k => `<span class="pickchip r${k.rd}" title="Projected value ${Math.round(pickValue(k))}">${esc(pickLabel(k))}</span>`).join('') || '<span class="muted">No picks. You traded them all!</span>'}</div></div>
      ${inc.length ? `<div class="panel offers"><h3>OFFERS FOR YOUR PLAYERS</h3><table class="tbl">${inc.map(({ o, i, p, t, q, ks }) => `<tr><td>${teamChip(t)} ${esc(t.city)}${o.block ? '' : ' <small class="muted">(unsolicited)</small>'}</td><td>wants ${pl(p)}</td><td>offers ${q ? pl(q) : `<b class="o-elite">${ks.map(k => esc(pickLabel(k))).join(' + ')}</b> <small class="muted">draft pick${ks.length > 1 ? 's' : ''}</small>`}</td>
        <td class="devbtns"><button class="btn xs" data-act="incAccept" data-i="${i}" ${open ? '' : 'disabled'}>ACCEPT</button><button class="btn xs danger" data-act="trDecline" data-id="${p.id}" data-tid="${t.id}">DECLINE</button></td></tr>`).join('')}</table></div>`
        : `<p class="small muted">${nb ? 'No offers for your block yet this week. Check back after the next game or free agency day.' : 'Put players ON BLOCK to get offers from CPU teams each week.'}</p>`}
      <p class="small muted">ON BLOCK: CPU teams send offers every week. UNTOUCHABLE: nobody can ask about him and you can't trade him. INELIGIBLE: players who just signed an extension can't be traded until Week 7 of the season it starts.</p>
      <div class="filters">${chips}</div>${listTools('trade', ['ovr', 'pot', 'age', 'sal', 'pos', 'name'])}
      <table class="tbl rows"><tr><th>NAME</th><th>POS</th><th>AGE</th><th>OVR</th><th>CONTRACT</th><th>MORALE</th><th>STATUS</th><th></th></tr>
      ${list.map(p => { const m = moodLabel(p.mor); return `<tr class="${p.tradeStatus === 'block' ? 'blockrow' : p.tradeStatus === 'untouchable' ? 'untrow' : ''}"><td class="link" data-act="player" data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}${p.tradeReq ? ' <span class="badge r">TRADE REQ</span>' : ''}</td><td>${p.pos}</td><td>${p.age}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td>${money(p.contract.sal)} × ${p.contract.yrs}</td><td class="${m[1]} small">${m[0]}</td>
        <td class="trst">${st(p)}</td><td>${!tradeIneligible(p) && p.tradeStatus !== 'untouchable' && open ? `<button class="btn xs" data-act="tradeLook" data-id="${p.id}">SHOP</button>` : ''}</td></tr>`; }).join('')}</table>`;
  },
  // build a multi-player / draft-pick trade with any CPU team
  tradeBuilder() {
    const L = LEAGUE, me = userTeam();
    const B = this.tb || (this.tb = { tid: null, myP: [], myK: [], thP: [], thK: [] });
    const others = L.teams.filter(t => t.id !== L.user).sort((a, b) => a.city.localeCompare(b.city));
    if (B.tid == null) B.tid = others[0].id;
    const t = L.teams[B.tid];
    const keep = aiUntouchables(t);
    const myP = me.roster.filter(p => B.myP.includes(p.id)), thP = t.roster.filter(p => B.thP.includes(p.id));
    const myK = L.picks.filter(k => B.myK.includes(k.id) && k.own === me.id), thK = L.picks.filter(k => B.thK.includes(k.id) && k.own === t.id);
    const prob = (myP.length || myK.length || thP.length || thK.length) ? pkgProblem(me, myP, myK, t, thP, thK) : null;
    const r = aiPkgRead(t, myP, myK, thP, thK);
    const ready = (myP.length || myK.length) && (thP.length || thK.length);
    const pct = ready ? clamp(Math.round(r.get / Math.max(1, r.give * 1.04) * 50), 0, 100) : 0;
    const verdict = !ready ? ['Add players or picks to both sides.', 'muted'] : prob ? [prob, 'neg'] : r.margin >= 0 ? [`${t.abbr} WOULD ACCEPT`, 'pos'] : r.margin > -r.give * 0.12 ? [`CLOSE: ${t.abbr} wants a little more`, 'o-avg'] : [`${t.abbr} SAYS NO: not enough value`, 'neg'];
    const row = (p, side, on, dis, why) => `<tr class="${on ? 'sel' : ''}"><td><input type="checkbox" data-act="tbTog" data-side="${side}" data-id="${p.id}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}></td><td class="link" data-act="player" data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}</td><td>${p.pos}</td><td>${p.age}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td class="small">${money(p.contract.sal)}×${p.contract.yrs}</td><td class="small muted">${why || ''}</td></tr>`;
    const krow = (k, side, on) => `<tr class="${on ? 'sel' : ''}"><td><input type="checkbox" data-act="tbTog" data-side="${side}" data-id="${k.id}" ${on ? 'checked' : ''}></td><td colspan="4"><span class="pickchip r${k.rd}">${esc(pickLabel(k))}</span></td><td class="small muted" colspan="2">value ${Math.round(pickValue(k))}</td></tr>`;
    const pos = this.tbPos || 'ALL', fpos = p => pos === 'ALL' || p.pos === pos;
    const mineRows = me.roster.filter(fpos).sort((a, b) => b.ovr - a.ovr).map(p => { const ie = tradeIneligible(p), un = p.tradeStatus === 'untouchable'; return row(p, 'myP', B.myP.includes(p.id), ie || un, ie ? 'ineligible' : un ? 'untouchable' : p.tradeStatus === 'block' ? 'on block' : ''); }).join('');
    const theirRows = t.roster.filter(fpos).sort((a, b) => b.ovr - a.ovr).map(p => { const ie = tradeIneligible(p), un = keep.has(p.id); return row(p, 'thP', B.thP.includes(p.id), ie || un, ie ? 'ineligible' : un ? 'untouchable' : (t.block || []).includes(p.id) ? 'on block' : ''); }).join('');
    return `<div class="tbhead"><label>TRADE WITH <select id="tbTeam">${others.map(x => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>${esc(x.city)} ${esc(x.name)} (${record(x)})</option>`).join('')}</select></label>
        <span class="filters">${['ALL'].concat(POS_LIST).map(p => `<button class="pchip ${pos === p ? 'on' : ''}" data-act="tbPos" data-pos="${p}">${p}</button>`).join('')}</span></div>
      <div class="panel tbsum"><div class="two"><div><small>YOU SEND</small><p>${myP.map(p => `${p.pos} ${esc(pname(p))} (${p.ovr})`).concat(myK.map(pickLabel)).join(' + ') || '<span class="muted">nothing yet</span>'}</p><small>${money(pkgSal(myP))} salary out</small></div>
        <div><small>YOU GET</small><p>${thP.map(p => `${p.pos} ${esc(pname(p))} (${p.ovr})`).concat(thK.map(pickLabel)).join(' + ') || '<span class="muted">nothing yet</span>'}</p><small>${money(pkgSal(thP))} salary in · cap after: ${money(round2(capSpace(me) + pkgSal(myP) - pkgSal(thP)))}</small></div></div>
        <div class="tbmeter"><span>THEIR VIEW</span><i><b style="width:${pct}%" class="${r.margin >= 0 && !prob ? 'ok' : ''}"></b><em></em></i><span class="${verdict[1]}">${esc(verdict[0])}</span></div>
        <div class="center"><button class="btn big" data-act="tbSend" ${ready && !prob && open() ? '' : 'disabled'}>PROPOSE TRADE</button><button class="btn" data-act="tbClear">CLEAR</button></div></div>
      <div class="two tbcols"><div><h3>${teamChip(me)} YOUR ASSETS</h3><table class="tbl">${picksOf(me).map(k => krow(k, 'myK', B.myK.includes(k.id))).join('')}${mineRows}</table></div>
        <div><h3>${teamChip(t)} ${esc(t.abbr)} ASSETS</h3><table class="tbl">${picksOf(t).map(k => krow(k, 'thK', B.thK.includes(k.id))).join('')}${theirRows}</table></div></div>`;
    function open() { return tradeWindowOpen(); }
  },
  r_dev() {
    const t = userTeam(), all = t.roster.concat(psOf(t));
    const spTot = all.reduce((s, p) => s + (p.sp || 0), 0), withSp = all.filter(p => p.sp > 0).length, maxed = all.filter(isMaxed).length;
    const chips = ['ALL'].concat(POS_LIST).map(p => `<button class="pchip ${this.posFilter === p ? 'on' : ''}" data-act="posFilter" data-pos="${p}">${p}</button>`).join('');
    let list = all.filter(p => (this.posFilter === 'ALL' || p.pos === this.posFilter) && (!this.devSP || p.sp > 0));
    list = applyListTools('dev', list, { by: 'sp', dir: -1 });
    const short = { spd: 'SPD', str: 'STR', agi: 'AGI', awr: 'AWR', cth: 'CTH', thp: 'THP', tha: 'THA', blk: 'BLK', tck: 'TCK', cov: 'COV', prs: 'PRS', kpw: 'KPW', kac: 'KAC' };
    const rows = list.map(p => {
      const room = Math.max(0, p.pot - p.ovr), mx = isMaxed(p), xp = Math.round((p.xp || 0) / SP_XP * 100);
      const last = p.lastAuto ? Object.entries(p.lastAuto).sort((a, b) => b[1] - a[1]).map(([k, n]) => `+${n} ${short[k]}`).join(' ') : '';
      return `<tr><td>${p.num}</td><td class="link" data-act="player" data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}${p.onPS ? ' <span class="badge y">PS</span>' : ''}</td><td>${p.pos}</td><td>${p.age}</td>
        <td class="${ovrCls(p.ovr)}">${p.ovr}</td><td class="${ovrCls(p.pot)}">${p.pot}</td>
        <td>${mx ? '<span class="badge g">MAXED</span>' : `<span class="small">+${room} left</span>`}</td>
        <td>${p.sp ? `<span class="badge sp">${p.sp} SP</span>` : '<span class="muted">0</span>'}</td>
        <td>${mx ? '<small class="muted">—</small>' : `<div class="morbar mini"><b style="width:${xp}%"></b></div>`}</td>
        <td class="small">${KEY_ATTRS[p.pos].map(k => `${k.toUpperCase()} ${p.a[k]}`).join(' · ')}${last ? `<br><span class="pos">last auto: ${last}</span>` : ''}</td>
        <td class="devbtns"><button class="btn xs" data-act="player" data-id="${p.id}">UPGRADE</button><button class="btn xs" data-act="devAuto" data-id="${p.id}" ${p.sp ? '' : 'disabled'}>AUTO</button>
          <label class="devchk" title="Spend his new points automatically every week"><input type="checkbox" data-act="devFlag" data-id="${p.id}" ${p.autoDev || t.autoDev ? 'checked' : ''} ${t.autoDev ? 'disabled' : ''}> WEEKLY</label></td></tr>`;
    }).join('');
    return `<div class="capcards">
      <div class="panel"><small>UNSPENT SKILL POINTS</small><b class="${spTot ? 'o-elite' : ''}">${spTot}</b><small>${withSp} player${withSp === 1 ? '' : 's'} with points</small></div>
      <div class="panel"><small>MAXED OUT</small><b>${maxed} / ${all.length}</b><small>reached their potential</small></div>
      <div class="panel wide"><small>AUTO-DEVELOP</small>
        <p class="small">The coaches spend skill points for you at random, favouring the attributes that count toward each player's position rating. Once those hit his potential, leftover points go to other traits that help his position.</p>
        <div class="ng-btns"><button class="btn" data-act="devAll" ${spTot ? '' : 'disabled'}>AUTO-DEVELOP EVERYONE NOW (${spTot} SP)</button>
        <button class="btn ${t.autoDev ? 'on' : ''}" data-act="devWeekly">EVERY WEEK: ${t.autoDev ? 'ON' : 'OFF'}</button></div></div></div>
      <div class="filters">${chips}<button class="pchip ${this.devSP ? 'on' : ''}" data-act="devSP">HAS SP ONLY</button><span class="muted">showing ${list.length} of ${all.length} (roster + practice squad)</span></div>
      ${listTools('dev', ['sp', 'ovr', 'pot', 'age', 'pos', 'name'])}
      <table class="tbl rows"><tr><th>#</th><th>NAME</th><th>POS</th><th>AGE</th><th>OVR</th><th>POT</th><th>ROOM</th><th>SP</th><th>NEXT SP</th><th>KEY RATINGS</th><th></th></tr>${rows}</table>`;
  },
  r_ps() {
    const L = LEAGUE, t = userTeam(), ps = psOf(t);
    const row = (p, btn) => `<tr><td>${p.num}</td><td class="link" data-act="player" data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}${p.sp ? ` <span class="badge sp">${p.sp} SP</span>` : ''}${isMaxed(p) ? ' <span class="badge g">MAX</span>' : ''}</td><td>${p.pos}</td><td>${p.age}</td><td>${p.exp}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td class="${ovrCls(p.pot)}">${p.pot}</td>
      <td>${isMaxed(p) ? '<small class="muted">maxed</small>' : `<div class="morbar mini"><b style="width:${Math.round((p.xp || 0) / SP_XP * 100)}%"></b></div>`}</td><td>${money(p.contract.sal)}</td><td>${btn}</td></tr>`;
    const head = '<tr><th>#</th><th>NAME</th><th>POS</th><th>AGE</th><th>EXP</th><th>OVR</th><th>POT</th><th>NEXT SP</th><th>SALARY</th><th></th></tr>';
    const elig = applyListTools('ps', t.roster.filter(p => psEligible(p) && (this.posFilter === 'ALL' || p.pos === this.posFilter)), { by: 'ovr', dir: 1 });
    const chips = ['ALL'].concat(POS_LIST).map(p => `<button class="pchip ${this.posFilter === p ? 'on' : ''}" data-act="posFilter" data-pos="${p}">${p}</button>`).join('');
    return `<div class="capcards"><div class="panel"><small>PRACTICE SQUAD</small><b>${ps.length} / ${PS_MAX}</b><div class="capbar"><i style="width:${ps.length / PS_MAX * 100}%"></i></div></div>
      <div class="panel"><small>ACTIVE ROSTER</small><b>${t.roster.length} / ${ROSTER_MAX}</b></div>
      <div class="panel wide"><small>HOW IT WORKS</small><p class="small">Practice squad players don't play in games and don't count toward the ${ROSTER_MAX}-man roster, but their salary still counts against the cap. They keep developing in practice, more slowly than players who see the field: they earn skill points at about a third of a starter's rate, and gain less in the offseason. Eligible: 2 or fewer years in the league, or veterans under 68 OVR. Sign undrafted free agents straight to the squad from Free Agency for ${money(PS_SAL)}.</p></div></div>
      <h3 class="sect">ON THE PRACTICE SQUAD</h3>
      ${ps.length ? `<table class="tbl rows">${head}${ps.slice().sort((a, b) => b.ovr - a.ovr).map(p => row(p, `<button class="btn xs" data-act="fromPS" data-id="${p.id}" ${t.roster.length >= ROSTER_MAX ? 'disabled title="Active roster is full"' : ''}>PROMOTE ▲</button> <button class="btn xs danger" data-act="release" data-id="${p.id}">CUT</button>`)).join('')}</table>`
        : '<p class="muted">Nobody on the practice squad yet. Send down young players below, or sign free agents to it.</p>'}
      <h3 class="sect">ELIGIBLE ON THE ACTIVE ROSTER</h3>
      <div class="filters">${chips}</div>
      ${listTools('ps', ['ovr', 'pot', 'age', 'pos', 'name'])}
      <table class="tbl rows">${head}${elig.map(p => row(p, `<button class="btn xs" data-act="toPS" data-id="${p.id}" ${ps.length >= PS_MAX || p.tradeReq ? 'disabled' : ''}>SEND DOWN ▼</button>`)).join('')}</table>`;
  },
  r_scout() {
    const L = LEAGUE, t = userTeam(), D = L.draft;
    ensureDraftClass();
    const chips = ['ALL'].concat(POS_LIST).map(p => `<button class="pchip ${this.scFilter === p ? 'on' : ''}" data-act="scFilter" data-pos="${p}">${p}</button>`).join('');
    let list = L.draftClass.filter(p => (this.scFilter === 'ALL' || p.pos === this.scFilter) && (!this.scStar || p.sc.star));
    if (this.scSort === 'mine') list.sort((a, b) => { const x = scoutView(a), y = scoutView(b); return (y.mid + (y.lv ? 3 : 0)) - (x.mid + (x.lv ? 3 : 0)); });
    else list.sort((a, b) => a.sc.rank - b.sc.rank);
    const shown = list.slice(0, this.scAll ? 400 : 64);
    const onClock = D ? draftOnClock() : null, myPick = onClock === L.user;
    const ft = i => `${Math.floor(i / 12)}'${i % 12}"`;
    let head = '';
    if (D) {
      const oc = L.teams[onClock], rd = Math.ceil((D.pick + 1) / 32);
      const nextMine = D.order.indexOf(L.user, D.pick);
      const myClass = D.log.filter(x => x.tid === L.user);
      head = `<div class="onclock"><h3>${L.season} DRAFT · ROUND ${rd} · PICK ${D.pick + 1} OF ${D.order.length}</h3>
        <p>${myPick ? '<b class="pos">YOU ARE ON THE CLOCK!</b> Pick a prospect from the board below.' : `On the clock: ${teamChip(oc)} ${esc(oc.city)} ${esc(oc.name)}${nextMine >= 0 ? ` · Your next pick: #${nextMine + 1} (round ${Math.ceil((nextMine + 1) / 32)})` : ' · You have no picks left.'}`}</p>
        <div class="ng-btns">${!myPick && nextMine >= 0 ? '<button class="btn" data-act="simDraft">SIM TO MY PICK ▶</button>' : ''}<button class="btn" data-act="autoDraft">AUTO-DRAFT THE REST</button></div>
        <div class="two"><div><h3>RECENT PICKS</h3>${D.log.slice(0, 10).map(x => `<p class="small">${teamChip(L.teams[x.tid])} ${esc(x.txt.replace(/^R\d #\d+ \w+: /, '#' + x.pick + ' '))}</p>`).join('') || '<p class="muted">The commissioner steps to the podium…</p>'}</div>
        <div><h3>YOUR CLASS</h3>${myClass.map(x => `<p class="small">${esc(x.txt.replace(/ \w+: /, ' '))}</p>`).join('') || '<p class="muted">No picks yet.</p>'}</div></div></div>`;
    } else {
      head = `<div class="capcards"><div class="panel"><small>SCOUTING POINTS</small><b>${L.scoutPts} / ${SCOUT_BUDGET}</b><small>Resets after each draft.</small></div>
        <div class="panel wide"><small>${L.season + (L.phase === 'regular' || L.phase === 'playoffs' ? 1 : 0)} DRAFT CLASS · ${L.draftClass.length} PROSPECTS · ${DRAFT_ROUNDS} ROUNDS</small>
        <p class="small">Every prospect starts as a rough guess. Spend points to scout: <b>Look</b> (${SCOUT_COST[0]}) narrows the OVR range and shows a potential grade, <b>Film</b> (${SCOUT_COST[1]}) reveals key ratings, <b>Workout</b> (${SCOUT_COST[2]}) gives exact ratings. Star prospects to build your board — auto-picks favour starred players.</p></div></div>`;
    }
    return `${head}
      <div class="filters">${chips}</div>
      <div class="scoutbar"><button class="pchip ${this.scSort !== 'mine' ? 'on' : ''}" data-act="scSort" data-s="rank">CONSENSUS RANK</button><button class="pchip ${this.scSort === 'mine' ? 'on' : ''}" data-act="scSort" data-s="mine">MY GRADES</button>
        <button class="pchip ${this.scStar ? 'on' : ''}" data-act="scStar">★ MY BOARD</button><span class="muted">Points left: ${L.scoutPts}</span></div>
      <table class="tbl rows"><tr><th>RK</th><th>NAME</th><th>POS</th><th>COLLEGE</th><th>AGE</th><th>HT / WT</th><th>40</th><th>PROJ</th><th>OVR</th><th>POT</th><th>KEY RATINGS</th><th></th></tr>
      ${shown.map(p => {
        const v = scoutView(p);
        const ovr = v.lv === 3 ? `<span class="${ovrCls(p.ovr)}">${p.ovr}</span>` : `<span class="rng">${v.lo}-${v.hi}</span>`;
        const keys = v.keys ? KEY_ATTRS[p.pos].map(k => `${k.toUpperCase()} ${v.lv === 3 ? p.a[k] : Math.round(p.a[k] / 5) * 5 + '~'}`).join(' · ') : '<span class="muted">scout to reveal</span>';
        const cost = SCOUT_COST[v.lv];
        const btn = myPick ? `<button class="btn xs" data-act="draftPick" data-id="${p.id}">DRAFT</button>`
          : v.lv < 3 && !D ? `<button class="btn xs" data-act="scout" data-id="${p.id}" ${L.scoutPts < cost ? 'disabled' : ''}>${['LOOK', 'FILM', 'WORKOUT'][v.lv]} ${cost}</button>` : '';
        return `<tr class="${p.sc.star ? 'star' : ''}"><td>${p.sc.rank}</td><td class="link" data-act="prospect" data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}</td><td>${p.pos}</td><td class="small">${esc(p.sc.college)}</td><td>${p.age}</td><td class="small">${ft(p.sc.ht)} ${p.sc.wt}</td><td>${p.sc.forty.toFixed(2)}</td><td>R${p.sc.proj}</td>
          <td>${ovr}</td><td><span class="grade">${v.pot}</span></td><td class="small">${keys}</td>
          <td><button class="btn xs" data-act="scStarP" data-id="${p.id}">${p.sc.star ? '★' : '☆'}</button> ${btn}</td></tr>`;
      }).join('')}</table>
      ${list.length > shown.length ? `<div class="center"><button class="btn" data-act="scAll">SHOW ALL ${list.length} PROSPECTS</button></div>` : ''}`;
  },
  r_front() {
    const L = LEAGUE, t = userTeam(), mods = getMods(t);
    const spend = coachSpend(t);
    const card = (r) => {
      const c = t.coaches[r];
      if (!c) return `<div class="coach empty"><small>${COACH_ROLES[r].toUpperCase()}</small><h3>VACANT</h3><p class="muted">Hire from the coaching market below.</p></div>`;
      return `<div class="coach"><small>${COACH_ROLES[r].toUpperCase()}</small><h3>${esc(c.fn)} ${esc(c.ln)}</h3>
        <div class="crow"><span>AGE ${c.age}</span><span>OVR <b class="${ovrCls(c.ovr)}">${c.ovr}</b></span><span>${money(c.sal)}/yr × ${Math.max(c.yrs, 0)}</span></div>
        <div class="abils">${c.abil.length ? c.abil.map(a => `<div class="abil"><b>★ ${esc(a)}</b><small>${esc(ABILITIES[a].desc)}</small></div>`).join('') : '<p class="muted">No special abilities.</p>'}</div>
        <button class="btn xs danger" data-act="fireCoach" data-role="${r}">FIRE</button></div>`;
    };
    const effects = [];
    const lab = { acc: 'QB accuracy', cth: 'Catching', blk: 'Pass blocking', rblk: 'Run blocking', elu: 'Elusiveness', prs: 'Pass rush', cov: 'Coverage', tck: 'Tackling', kick: 'Kick accuracy', punt: 'Punt distance', str: 'Strength', youth: 'Young player progression', vet: 'Veteran decline slowed', qbprog: 'QB progression', sim: 'Sim rating', simOff: 'Sim offense', simDef: 'Sim defense' };
    for (const k in mods) {
      const v = mods[k];
      if (k === 'spd' || k === 'rspd' || k === 'blitz') effects.push(`${{ spd: 'Team speed', rspd: 'Receiver speed', blitz: 'Blitz speed' }[k]} +${Math.round(v * 100)}%`);
      else if (k === 'int') effects.push(`Interceptions +${Math.round(v * 100)}%`);
      else if (k === 'extDisc' || k === 'signDisc' || k === 'faAppeal') effects.push(`${{ extDisc: 'Extension asks', signDisc: 'All contract asks', faAppeal: 'FA asks' }[k]} -${Math.round(v * 100)}%`);
      else effects.push(`${lab[k] || k} +${v}`);
    }
    const market = L.coachPool.slice().sort((a, b) => b.ovr - a.ovr);
    return `<div class="capcards"><div class="panel"><small>COACHING BUDGET</small><b>${money(spend)} / ${money(COACH_BUDGET)}</b><div class="capbar"><i style="width:${clamp(spend / COACH_BUDGET * 100, 0, 100)}%"></i></div><small>Coach salaries don't count against the player cap.</small></div>
      <div class="panel wide"><small>ACTIVE STAFF EFFECTS</small><div class="effects">${effects.length ? effects.map(e => `<span class="badge g">${esc(e)}</span>`).join(' ') : '<span class="muted">None</span>'}</div></div></div>
      <div class="coaches">${['HC', 'OC', 'DC', 'ST'].map(card).join('')}</div>
      <h3 class="sect">COACHING MARKET</h3>
      <table class="tbl rows"><tr><th>NAME</th><th>ROLE</th><th>AGE</th><th>OVR</th><th>ABILITIES</th><th>SALARY</th><th></th></tr>
      ${market.map(c => `<tr><td>${esc(c.fn)} ${esc(c.ln)}</td><td>${c.role}</td><td>${c.age}</td><td class="${ovrCls(c.ovr)}">${c.ovr}</td><td class="small">${c.abil.map(a => `<span title="${esc(ABILITIES[a].desc)}">★ ${esc(a)}</span>`).join('<br>') || '—'}</td><td>${money(c.sal)} × ${c.yrs}</td>
        <td><button class="btn xs" data-act="hireCoach" data-id="${c.id}">HIRE</button></td></tr>`).join('')}</table>`;
  },
  r_playbook() {
    const t = userTeam();
    const sel = (obj, cur, act) => Object.keys(obj).map(k => `<button class="pbsel ${k === cur ? 'on' : ''}" data-act="${act}" data-pb="${esc(k)}"><b>${esc(k)}</b><small>${esc(obj[k].tag)}</small></button>`).join('');
    const op = OFF_PLAYBOOKS[t.offPB].plays, dp = DEF_PLAYBOOKS[t.defPB].plays;
    return `<h3 class="sect">OFFENSIVE PLAYBOOK</h3><div class="pbrow">${sel(OFF_PLAYBOOKS, t.offPB, 'setOff')}</div>
      <div class="pcgrid">${op.map((p, i) => `<div class="pcard static"><canvas class="diag" width="120" height="66" data-kind="off" data-pb="${esc(t.offPB)}" data-i="${i}"></canvas><b>${esc(p.n)}</b><small>${esc(FORMS[p.f].name)} · ${p.t === 'run' ? 'RUN' : 'PASS'}</small></div>`).join('')}</div>
      <h3 class="sect">DEFENSIVE PLAYBOOK</h3><div class="pbrow">${sel(DEF_PLAYBOOKS, t.defPB, 'setDef')}</div>
      <div class="pcgrid">${dp.map((p, i) => `<div class="pcard static"><canvas class="diag" width="120" height="66" data-kind="def" data-pb="${esc(t.defPB)}" data-i="${i}"></canvas><b>${esc(p.n)}</b><small>${FRONTS[p.fr].name} · ${COVERAGES[p.cov].name}</small></div>`).join('')}</div>`;
  },
  r_standings() {
    const L = LEAGUE;
    let html = '';
    const seeds = L.playoffs ? L.playoffs.seeds : [confSeeds(0), confSeeds(1)];
    for (let c = 0; c < 2; c++) {
      html += `<h3 class="sect">${CONFS[c].toUpperCase()} CONFERENCE</h3><div class="divgrid">`;
      for (let d = 0; d < 4; d++) {
        const tms = standingsSort(L.teams.filter(t => t.conf === c && t.div === d));
        html += `<div class="panel"><h3>${DIVS[d].toUpperCase()}</h3><table class="tbl"><tr><th></th><th>TEAM</th><th>W-L-T</th><th>PF</th><th>PA</th><th>SEED</th></tr>${tms.map(t => { const s = seeds[c].indexOf(t.id); return `<tr class="${t.id === L.user ? 'me' : ''}"><td>${teamChip(t)}</td><td>${esc(t.city)}</td><td>${record(t)}</td><td>${t.pf}</td><td>${t.pa}</td><td>${s >= 0 ? s + 1 : ''}</td></tr>`; }).join('')}</table></div>`;
      }
      html += '</div>';
    }
    return html;
  },
  r_schedule() {
    const L = LEAGUE;
    let html = '';
    if (L.playoffs) {
      html += `<div class="panel"><h3>PLAYOFFS · ${PO_ROUNDS[L.playoffs.round].toUpperCase()}</h3>${L.playoffs.games.map(g => `<p>${teamChip(L.teams[g.a])} @ ${teamChip(L.teams[g.h])} ${g.played ? `<b>${g.as}-${g.hs}</b>` : ''}</p>`).join('')}</div>`;
    }
    if (L.phase === 'regular' || L.phase === 'playoffs') {
      html += '<div class="panel"><h3>YOUR SCHEDULE</h3><table class="tbl">';
      for (let w = 1; w <= 18; w++) {
        const g = gameForTeam(w, L.user);
        if (!g) { html += `<tr><td>WK ${w}</td><td colspan="3" class="muted">BYE</td></tr>`; continue; }
        const home = g.h === L.user, o = L.teams[home ? g.a : g.h];
        let res = '';
        if (g.played) { const us = home ? g.hs : g.as, os = home ? g.as : g.hs; res = `<b class="${us > os ? 'pos' : us < os ? 'neg' : ''}">${us > os ? 'W' : us < os ? 'L' : 'T'} ${us}-${os}</b>`; }
        html += `<tr class="${w === L.week ? 'me' : ''}"><td>WK ${w}</td><td>${home ? 'VS' : '@'}</td><td>${teamChip(o)} ${esc(o.city)} ${esc(o.name)}</td><td>${res}</td></tr>`;
      }
      html += '</table></div>';
      const lw = L.phase === 'regular' ? L.week - 1 : 18;
      if (lw >= 1) html += `<div class="panel"><h3>WEEK ${lw} SCORES</h3><div class="scores">${L.schedule[lw - 1].map(g => `<span>${L.teams[g.a].abbr} ${g.as} @ ${L.teams[g.h].abbr} ${g.hs}</span>`).join('')}</div></div>`;
    } else html += '<p class="muted">The schedule is released when the season starts.</p>';
    return html;
  },
};
function statLine(p) {
  const s = p.stats || {};
  const parts = [];
  if (s.att) parts.push(`${s.cmp || 0}/${s.att} ${s.pyds || 0}y ${s.ptd || 0}TD ${s.int || 0}INT`);
  if (s.car) parts.push(`${s.car}car ${s.rush || 0}y ${s.rutd || 0}TD`);
  if (s.rec) parts.push(`${s.rec}rec ${s.ryds || 0}y ${s.rtd || 0}TD`);
  if (s.tkl || s.sack || s.dint) parts.push(`${s.tkl || 0}tkl ${s.sack || 0}sk ${s.dint || 0}int`);
  if (s.fgm || s.fgx) parts.push(`FG ${s.fgm || 0}/${(s.fgm || 0) + (s.fgx || 0)}`);
  return parts.join(' · ') || '<span class="muted">—</span>';
}
// ---------------- sort / filter tools for player lists ----------------
const SORT_KEYS = {
  ovr: ['OVR', p => p.ovr], pot: ['POTENTIAL', p => p.pot], age: ['AGE', p => p.age], mor: ['MORALE', p => p.mor == null ? 60 : p.mor],
  sal: ['SALARY', p => p.contract ? p.contract.sal : marketValue(p, LEAGUE.cap)], yrs: ['YEARS LEFT', p => p.contract ? p.contract.yrs : 0],
  pos: ['POSITION', p => POS_LIST.indexOf(p.pos) * 1000 - p.ovr], name: ['NAME', p => p.ln + ' ' + p.fn], sp: ['SKILL PTS', p => p.sp || 0],
};
const FILTERS = {
  age: ['AGE', [['all', 'ALL'], ['y', 'UNDER 26'], ['m', '26-29'], ['v', '30+']], (p, v) => v === 'y' ? p.age <= 25 : v === 'm' ? p.age >= 26 && p.age <= 29 : v === 'v' ? p.age >= 30 : true],
  ovr: ['OVR', [['0', 'ANY'], ['60', '60+'], ['70', '70+'], ['80', '80+'], ['90', '90+']], (p, v) => p.ovr >= +v],
  pot: ['POT', [['0', 'ANY'], ['70', '70+'], ['80', '80+'], ['90', '90+']], (p, v) => p.pot >= +v],
};
function listTools(tab, keys) {
  const s = Hub.sorts[tab] || {}, f = Hub.flt[tab] || {};
  const sortBtns = keys.map(k => `<button class="pchip ${s.by === k ? 'on' : ''}" data-act="sort" data-k="${k}">${SORT_KEYS[k][0]}${s.by === k ? (s.dir > 0 ? ' ▲' : ' ▼') : ''}</button>`).join('');
  const fl = Object.keys(FILTERS).map(fk => `<span class="fgroup"><small>${FILTERS[fk][0]}</small>${FILTERS[fk][1].map(([v, lab]) => `<button class="pchip ${(f[fk] || FILTERS[fk][1][0][0]) === v ? 'on' : ''}" data-act="flt" data-f="${fk}" data-v="${v}">${lab}</button>`).join('')}</span>`).join('');
  return `<div class="listtools"><div class="filters"><small>SORT BY</small>${sortBtns}</div><div class="filters">${fl}</div></div>`;
}
function applyListTools(tab, list, def) {
  const s = Hub.sorts[tab] || (Hub.sorts[tab] = Object.assign({}, def)), f = Hub.flt[tab] || {};
  for (const fk in f) list = list.filter(p => FILTERS[fk][2](p, f[fk]));
  const g = SORT_KEYS[s.by][1];
  return list.sort((a, b) => { const x = g(a), y = g(b); return (x < y ? -1 : x > y ? 1 : 0) * s.dir || b.ovr - a.ovr; });
}

// ---------------- morale & trade requests ----------------
function moraleHtml(p, t) {
  ensureMor(p);
  const m = moodLabel(p.mor), fs = moraleFactors(p, t).sort((a, b) => a.d - b.d);
  return `<div class="panel morale"><h3>MORALE: <span class="${m[1]}">${m[0]} (${p.mor})</span></h3>
    <div class="morbar"><b style="width:${p.mor}%"></b></div>
    <p class="small">Personality: <b>${esc(p.pers)}</b> — ${esc(PERS[p.pers] || '')}</p>
    ${fs.map(x => `<p class="small"><b class="${x.d >= 0 ? 'pos' : 'neg'}">${x.d >= 0 ? '+' : ''}${x.d}</b> ${esc(x.txt)}</p>`).join('')}
    ${p.tradeReq ? `<p class="warn">TRADE REQUESTED${p.tradeReq.denied ? ' (DENIED)' : ''}: ${esc(p.tradeReq.reason)}</p>` : ''}</div>`;
}
function meetPlayer(id) {
  const f = findPlayer(id); if (!f || !f.p.tradeReq) return;
  const p = f.p, r = p.tradeReq, t = userTeam();
  const kindBtn = r.kind === 'role' ? `<button class="btn" data-act="promise" data-id="${p.id}">PROMISE A STARTING ROLE</button>`
    : r.kind === 'money' ? (p.contract.yrs <= 2 && !p.noNeg && LEAGUE.phase !== 'fa' ? `<button class="btn" data-act="negotiate" data-id="${p.id}" data-kind="ext">OPEN EXTENSION TALKS</button>` : `<button class="btn" data-act="persuade" data-id="${p.id}">MAKE YOUR CASE</button>`)
    : `<button class="btn" data-act="persuade" data-id="${p.id}">MAKE YOUR CASE</button>`;
  modal(`<h2>MEETING: ${p.pos} ${esc(p.fn)} ${esc(p.ln)}</h2>
    <div class="quote">"${esc(r.reason)}"<small>— statement from his agent, Week ${r.week}, ${r.season}</small></div>
    ${moraleHtml(p, t)}
    <p class="small">You can shop him to other teams, try to fix the problem, or tell him he isn't going anywhere (he'll play, but his morale and effort will suffer).</p>
    <div class="center"><button class="btn" data-act="tradeLook" data-id="${p.id}">EXPLORE TRADES</button>${r.denied ? '' : kindBtn}${r.denied ? '' : `<button class="btn danger" data-act="denyTrade" data-id="${p.id}">DENY REQUEST</button>`}</div>`, true);
}
function tradeLook(id) {
  const f = findPlayer(id); if (!f) return;
  const p = f.p, offers = tradeOffers(p), L = LEAGUE;
  modal(`<h2>TRADE MARKET: ${p.pos} ${esc(p.fn)} ${esc(p.ln)} (${p.ovr})</h2>
    <p class="small">${p.tradeReq ? 'Teams know he wants out, which lowers his price. ' : ''}Offers must fit both teams' salary caps.</p>
    ${offers.length ? `<table class="tbl"><tr><th>TEAM</th><th>THEY SEND</th><th>POS</th><th>AGE</th><th>OVR</th><th>POT</th><th>CONTRACT</th><th></th></tr>${offers.map(o => {
      const t = L.teams[o.tid], q = t.roster.find(x => x.id === o.qid);
      return `<tr><td>${teamChip(t)} ${esc(t.city)}</td><td>${esc(q.fn)} ${esc(q.ln)}</td><td>${q.pos}</td><td>${q.age}</td><td class="${ovrCls(q.ovr)}">${q.ovr}</td><td>${q.pot}</td><td>${money(q.contract.sal)} × ${q.contract.yrs}</td>
        <td><button class="btn xs" data-act="tradeDo" data-id="${p.id}" data-tid="${o.tid}" data-qid="${o.qid}">ACCEPT</button></td></tr>`;
    }).join('')}</table>` : '<p class="warn">No team is willing to meet your price right now. Try again next week.</p>'}
    <div class="center">${p.tradeReq ? `<button class="btn" data-act="meet" data-id="${p.id}">◀ BACK</button>` : ''}</div>`, true);
}
// offer one of your players for a player on a CPU team's trade block
function proposeModal(tid, qid) {
  const L = LEAGUE, me = userTeam(), t = L.teams[tid], q = t.roster.find(x => x.id === qid); if (!q) return;
  const qv = playerValue(q);
  const cands = me.roster.filter(p => p.tradeStatus !== 'untouchable' && !tradeIneligible(p))
    .map(p => ({ p, d: aiTradeRead(t, q, p), fits: tradeFits(me, p, t, q) }))
    .filter(x => x.d >= -8).sort((a, b) => Math.abs(a.d - 1) - Math.abs(b.d - 1)).slice(0, 14);
  modal(`<h2>TRADE FOR ${q.pos} ${esc(q.fn)} ${esc(q.ln)}</h2>
    <p>${teamChip(t)} ${esc(t.city)} ${esc(t.name)} (${record(t)}) · OVR <b class="${ovrCls(q.ovr)}">${q.ovr}</b> · POT ${q.pot} · AGE ${q.age} · ${money(q.contract.sal)} × ${q.contract.yrs} yrs</p>
    <p class="small muted">Pick one of your players to send back. They want fair value; a player who would start for them counts for more. Untouchable and ineligible players aren't listed.</p>
    ${cands.length ? `<table class="tbl rows"><tr><th>YOU SEND</th><th>POS</th><th>AGE</th><th>OVR</th><th>CONTRACT</th><th>THEIR READ</th><th></th></tr>${cands.map(({ p, d, fits }) => {
      const read = !fits ? ['CAP / DEPTH ISSUE', 'neg'] : d >= 3 ? ['WOULD ACCEPT', 'pos'] : d >= 0 ? ['WOULD ACCEPT (FAIR)', 'pos'] : d >= -3 ? ['CLOSE, NOT ENOUGH', 'o-avg'] : ['NOT INTERESTED', 'neg'];
      return `<tr><td class="link" data-act="player" data-id="${p.id}">${esc(p.fn)} ${esc(p.ln)}${p.tradeStatus === 'block' ? ' <span class="badge y">BLOCK</span>' : ''}</td><td>${p.pos}</td><td>${p.age}</td><td class="${ovrCls(p.ovr)}">${p.ovr}</td><td>${money(p.contract.sal)} × ${p.contract.yrs}</td><td class="${read[1]} small">${read[0]}</td>
        <td><button class="btn xs" data-act="proposeDo" data-id="${p.id}" data-tid="${t.id}" data-qid="${q.id}" ${fits && d >= 0 ? '' : 'disabled'}>OFFER</button></td></tr>`;
    }).join('')}</table>` : '<p class="warn">None of your tradable players is close in value.</p>'}
    <div class="center"><button class="btn" data-act="closeModal">CANCEL</button></div>`, true);
}
function promisePlayer(id) {
  const f = findPlayer(id); if (!f) return;
  const p = f.p;
  p.promise = { kind: 'role', what: 'a starting role', until: LEAGUE.week + 3 };
  delete p.tradeReq; p.mor = Math.min(100, p.mor + 15);
  saveLeague(); closeModal(); Hub.render();
  toast(`You promised ${p.fn} a starting role within 3 weeks. Keep your word.`);
}
function persuadePlayer(id) {
  const f = findPlayer(id); if (!f) return;
  const p = f.p, t = userTeam(), hc = t.coaches.HC;
  const chance = clamp(0.3 + (hc ? (hc.ovr - 70) * 0.01 : -0.1) + (p.pers === 'Team First' ? 0.2 : p.pers === 'Diva' ? -0.15 : 0) - (p.tradeReq.kind === 'promise' ? 0.2 : 0), 0.08, 0.7);
  if (rnd() < chance) { delete p.tradeReq; p.mor = Math.min(100, p.mor + 14); toast(`${p.fn} ${p.ln} agreed to give it another shot.`); }
  else { p.mor = Math.max(0, p.mor - 5); p.persuaded = true; toast(`${p.fn} ${p.ln} wasn't convinced. He still wants out.`, true); }
  saveLeague(); closeModal(); Hub.render();
}
function awardsModal(season) {
  const L = LEAGUE, h = L.history.find(x => x.season === season); if (!h || !h.mvp) return;
  const nm = r => r ? `<b class="${r.tid === L.user ? 'pos' : ''}">${r.pos} ${esc(r.n)}</b> (${esc(r.tm)})<br><small>${esc(r.line)}</small>` : '—';
  const mine = h.allPro.filter(r => r.tid === L.user);
  modal(`<h2>${season} LEAGUE AWARDS</h2><div class="awcard"><div><b>MVP</b>${nm(h.mvp)}</div><div><b>OFFENSIVE PLAYER OF THE YEAR</b>${nm(h.opoy)}</div><div><b>DEFENSIVE PLAYER OF THE YEAR</b>${nm(h.dpoy)}</div><div><b>ROOKIE OF THE YEAR</b>${nm(h.roy)}</div></div>
    <p class="small"><b>YOUR ALL-PROS:</b> ${mine.length ? mine.map(r => `${r.pos} ${esc(r.n)}`).join(' · ') : 'none this year'}</p>
    <div class="center"><button class="btn" data-act="closeModal">CLOSE</button><button class="btn" data-act="histGo" data-t="awards">SEE ALL-PRO TEAM</button></div>`, true);
}
function ownerModal(o) {
  const head = o.champ ? 'THE OWNER IS THRILLED' : o.msg === 'fired' ? 'YOU\'RE FIRED' : o.msg === 'hot' ? 'YOU\'RE ON THE HOT SEAT' : o.msg === 'good' ? 'THE OWNER IS PLEASED' : 'THE OWNER IS NOT HAPPY';
  modal(`<h2>${o.season} OWNER REVIEW</h2><h3 class="${o.d >= 0 ? 'pos' : 'neg'}">${head}</h3>
    ${o.res.map(r => `<div class="goal"><span>${esc(r.txt)}</span><b class="${r.met ? 'pos' : 'neg'}">${r.met ? '✓ MET' : '✗ MISSED'}</b></div>`).join('')}
    ${o.champ ? '<p class="pos small">Championship bonus: +30</p>' : ''}
    <p>Job security: <b>${o.sec}/100</b> (${o.d >= 0 ? '+' : ''}${o.d})</p>
    <div class="center"><button class="btn" data-act="closeModal">OK</button></div>`);
}
function firedModal() {
  const offers = jobOffers();
  modal(`<h2 class="neg">YOU'VE BEEN FIRED</h2><p>The owner has seen enough. But other teams are calling. Pick your next job: you keep this save and start over with a new team, a new owner and new goals.</p>
    <table class="tbl">${offers.map(t => `<tr><td>${teamChip(t)}</td><td>${esc(t.city)} ${esc(t.name)}</td><td>${record(t)}</td><td>OVR ${teamRatings(t).ovr}</td><td><button class="btn xs" data-act="takeJob" data-tid="${t.id}">TAKE THE JOB</button></td></tr>`).join('')}</table>
    <div class="center"><button class="btn" data-act="toTitle">QUIT TO TITLE</button></div>`, true);
}
function findPlayer(id) {
  const L = LEAGUE;
  for (const t of L.teams) { const p = t.roster.find(x => x.id === id) || psOf(t).find(x => x.id === id) || irOf(t).find(x => x.id === id); if (p) return { p, t }; }
  const p = L.fa.find(x => x.id === id);
  return p ? { p, t: null } : null;
}
function faResultsModal(res) {
  const L = LEAGUE;
  const won = res.filter(r => r.out === 'won');
  const line = r => {
    const p = r.p, nm = `${p.pos} ${esc(p.fn)} ${esc(p.ln)} (${p.ovr})`, c = r.pct != null ? ` <small class="muted">(you had a ${Math.round(r.pct * 100)}% chance)</small>` : '';
    if (r.out === 'won') return `<p class="fares won"><b class="pos">SIGNED</b> ${nm}: ${money(r.offer.aav)} × ${r.offer.yrs} yrs${c}</p>`;
    if (r.out === 'lost') { const t = L.teams[r.to]; return `<p class="fares"><b class="neg">LOST</b> ${nm} chose ${teamChip(t)} ${esc(t.city)}: ${money(r.offer.aav)} × ${r.offer.yrs} yrs${c}</p>`; }
    if (r.out === 'wait') return `<p class="fares"><b class="o-avg">NO DEAL</b> ${nm} turned everyone down to wait for a better offer. His asking price went up.${c}</p>`;
    return `<p class="fares"><b class="neg">OFFER VOID</b> ${nm}: ${esc(r.why)}.</p>`;
  };
  modal(`<h2>FREE AGENCY DECISIONS</h2>${res.map(line).join('')}
    <div class="center"><button class="btn big" data-act="closeModal">${won.length ? 'WELCOME ABOARD' : 'OK'}</button>${res.some(r => r.out === 'wait') ? '<button class="btn" data-act="tab" data-tab="fa">BACK TO FREE AGENCY</button>' : ''}</div>`);
  if (won.length) { SFX.init(); SFX.td(); }
}
// the offers a free agent has on the table, and the chance each team lands him
function offersHtml(p, userOffer, live) {
  const L = LEAGUE;
  ensureBids();
  const opts = faChances(p, userOffer).sort((a, b) => b.pct - a.pct);
  const pc = o => `${Math.round(o.pct * 100)}%`;
  const when = L.phase === 'fa' ? 'at the end of this free agency day' : L.phase === 'regular' || L.phase === 'playoffs' ? 'when the week ends' : 'once free agency opens';
  const rows = opts.map(o => {
    if (o.tid === 'wait') return `<tr class="muted"><td colspan="2">KEEP WAITING FOR A BETTER DEAL</td><td></td><td class="pct">${pc(o)}</td></tr>`;
    const t = L.teams[o.tid], me = o.tid === L.user;
    return `<tr class="${me ? 'me' : ''}"><td>${teamChip(t)}</td><td>${me ? '<b>YOUR OFFER</b>' : esc(t.city)}</td><td>${money(o.offer.aav)} × ${o.offer.yrs} yrs · ${Math.round(o.offer.gpct * 100)}% gtd${o.w === 0 ? ' <small class="neg">too low</small>' : ''}</td><td class="pct"><span class="chbar"><b style="width:${Math.round(o.pct * 100)}%" class="${me ? 'mine' : ''}"></b></span>${pc(o)}</td></tr>`;
  }).join('');
  const nOther = (p.bids || []).length;
  return `<div class="panel offers ${live ? 'live' : ''}"><h3>OFFERS ON THE TABLE <small>${nOther ? `${nOther} other team${nOther === 1 ? '' : 's'}` : 'no other offers yet'}</small></h3>
    <table class="tbl">${rows}</table>
    <p class="small muted">He decides ${when}. More money, more guaranteed money and his preferred length (${wantYears(p)} yrs) all raise your odds.${p.pers === 'Money Motivated' ? ' He is <b>Money Motivated</b>: the highest offer usually wins.' : p.pers === 'Competitor' ? ' He is a <b>Competitor</b>: winning teams get a boost.' : p.pers === 'Team First' ? ' He is <b>Team First</b>: money matters a little less to him.' : ''}</p></div>`;
}
function playerModal(id) {
  const f = findPlayer(id); if (!f) return;
  const { p, t } = f;
  const mine = t && t.id === LEAGUE.user;
  const sp = p.sp || 0, maxed = isMaxed(p), w = OVR_W[p.pos];
  const order = ATTRS.slice().sort((a, b) => (w[b] || 0) - (w[a] || 0));
  const bars = order.map(k => {
    const up = mine && sp > 0 && spCanRaise(p, k);
    return `<div class="attr ${w[k] ? 'key' : ''}"><span>${ATTR_NAMES[k]}${w[k] ? ' <small class="kw">★</small>' : ''}</span><i><b style="width:${p.a[k]}%" class="${ovrCls(p.a[k])}bg"></b></i><em>${p.a[k]}</em>${mine ? `<button class="spup" data-act="spUp" data-id="${p.id}" data-k="${k}" ${up ? '' : 'disabled'} title="Spend 1 skill point: +1 ${ATTR_NAMES[k]}">+</button>` : ''}</div>`;
  }).join('');
  const xpPct = Math.round(((p.xp || 0) / SP_XP) * 100);
  const devBox = mine ? `<div class="panel spbox"><h3>DEVELOPMENT ${p.onPS ? '<span class="badge y">PRACTICE SQUAD</span>' : ''}</h3>
    <div class="sprow"><div class="spcount"><b>${sp}</b><small>SKILL POINT${sp === 1 ? '' : 'S'}</small></div>
    <div class="spxp">${maxed ? `<p class="small"><b class="o-elite">MAXED OUT</b> — he has reached his potential (${p.pot}). He no longer earns skill points${sp ? ', but you can still spend the ones he has on secondary traits' : ''}.</p>`
      : `<small>NEXT SKILL POINT</small><div class="morbar"><b style="width:${xpPct}%"></b></div><p class="small muted">${p.onPS ? 'Practice squad: earns XP slowly from practice only.' : 'Starters earn the most XP each week, backups less. Getting stats in games you play adds a bonus.'} Young players learn faster.</p>`}</div></div>
    ${sp ? `<p class="small">Press <b>+</b> next to an attribute to raise it by 1. ★ attributes count toward his ${p.pos} OVR, which can't go past his potential (${p.pot}).</p><div class="center"><button class="btn xs" data-act="spAuto" data-id="${p.id}">AUTO-SPEND</button></div>` : ''}</div>` : '';
  const c = p.contract;
  modal(`<h2>${p.pos} #${p.num} ${esc(p.fn)} ${esc(p.ln)}${p.onPS ? ' <span class="badge y">PS</span>' : ''}</h2>
    <div class="pm-top"><div class="pm-ovr ${ovrCls(p.ovr)}">${p.ovr}<small>OVR</small></div><div>AGE ${p.age} · ${p.exp} YRS EXP${p.draft ? ` · DRAFTED ${p.draft.season} R${p.draft.round} #${p.draft.pick}` : ''}<br>
    ${c ? `CONTRACT: ${money(c.sal)}/yr · ${c.yrs} yrs left · ${money(c.gtd)} guaranteed left` : 'FREE AGENT'}${p.ext ? `<br>EXTENSION: ${money(p.ext.sal)}/yr × ${p.ext.yrs} (starts next season)` : ''}<br>
    MARKET VALUE: ${money(marketValue(p, LEAGUE.cap))}/yr</div></div>
    <p class="small">POTENTIAL <b class="${ovrCls(p.pot)}">${p.pot}</b>${maxed ? ' · <b class="o-elite">MAXED</b>' : ''}</p>
    ${p.inj ? `<p class="flagbox">INJURED: ${esc(p.inj.type)} · ${injLabel(p)}${p.onIR ? ' · ON INJURED RESERVE' : ''}</p>` : p.onIR ? '<p class="small pos">Healthy and ready to come off injured reserve.</p>' : ''}
    ${(p.aw && p.aw.length) || p.ap || p.rings ? `<p class="small">HONORS: ${(p.aw || []).map(esc).join(' · ')}${p.ap ? ` · ${p.ap}× ALL-PRO` : ''}${p.rings ? ` · ${p.rings}× CHAMPION` : ''}</p>` : ''}
    ${p.cs ? `<p class="small muted">CAREER (${p.yrs || 0} SEASONS): ${esc(statTxt(p.cs))}</p>` : ''}
    ${!t && LEAGUE.phase !== 'resign' ? offersHtml(p, p.userBid) : ''}
    ${devBox}
    <div class="attrs">${bars}</div><p>SEASON: ${statLine(p)}</p>
    ${mine ? moraleHtml(p, t) : ''}
    <div class="center">${mine && p.tradeReq ? `<button class="btn" data-act="meet" data-id="${p.id}">ADDRESS TRADE REQUEST</button>` : ''}${mine && !p.onPS ? (tradeIneligible(p) ? `<span class="badge r">TRADE INELIGIBLE: ${esc(tradeIneligible(p))}</span>` : `${p.tradeStatus !== 'untouchable' && tradeWindowOpen() ? `<button class="btn" data-act="tradeLook" data-id="${p.id}">SHOP IN A TRADE</button>` : ''}<button class="btn ${p.tradeStatus === 'block' ? 'on' : ''}" data-act="trStatus" data-id="${p.id}" data-s="block">${p.tradeStatus === 'block' ? 'ON TRADE BLOCK ✓' : 'ADD TO TRADE BLOCK'}</button><button class="btn ${p.tradeStatus === 'untouchable' ? 'on' : ''}" data-act="trStatus" data-id="${p.id}" data-s="untouchable">${p.tradeStatus === 'untouchable' ? 'UNTOUCHABLE ✓' : 'MAKE UNTOUCHABLE'}</button>`) : ''}${!mine && t && t.id !== LEAGUE.user && (t.block || []).includes(p.id) && tradeWindowOpen() ? `<button class="btn" data-act="propose" data-tid="${t.id}" data-qid="${p.id}">ON ${t.abbr}'S TRADE BLOCK · MAKE OFFER</button>` : ''}
    ${mine && p.onIR && !p.inj ? `<button class="btn" data-act="fromIR" data-id="${p.id}">ACTIVATE FROM IR</button>` : ''}${mine && !p.onIR && !p.onPS && p.inj && p.inj.wk >= IR_MIN ? `<button class="btn" data-act="toIR" data-id="${p.id}">PLACE ON INJURED RESERVE</button>` : ''}
    ${mine && !p.onIR ? (p.onPS ? `<button class="btn" data-act="fromPS" data-id="${p.id}">PROMOTE TO ACTIVE ROSTER</button>` : psEligible(p) ? `<button class="btn" data-act="toPS" data-id="${p.id}">SEND TO PRACTICE SQUAD</button>` : '') : ''}
    ${!t && psEligible(p) && LEAGUE.phase !== 'resign' ? `<button class="btn" data-act="signPS" data-id="${p.id}">SIGN TO PRACTICE SQUAD (${money(PS_SAL)})</button>` : ''}${mine ? `${!p.ext && !p.noNeg && c.yrs <= 2 && LEAGUE.phase !== 'fa' ? `<button class="btn" data-act="negotiate" data-id="${p.id}" data-kind="ext">NEGOTIATE EXTENSION</button>` : ''}<button class="btn danger" data-act="release" data-id="${p.id}">RELEASE (${money(c.gtd + (p.ext ? p.ext.gtd : 0))} DEAD)</button>` : ''}
    ${!t && LEAGUE.phase !== 'resign' ? `<button class="btn" data-act="negotiate" data-id="${p.id}" data-kind="fa">${p.userBid ? 'CHANGE YOUR OFFER' : 'MAKE OFFER'}</button>${p.userBid ? `<button class="btn danger" data-act="withdraw" data-id="${p.id}">WITHDRAW OFFER</button>` : ''}` : ''}</div>`, true);
}
function negotiate(id, kind) {
  const f = findPlayer(id); if (!f) return;
  const p = f.p, t = userTeam(), L = LEAGUE;
  const ask = askFor(p, t, kind);
  const fa = kind === 'fa';
  if (fa) ensureBids();
  const ub = fa && p.userBid;
  const st = ub ? { yrs: ub.yrs, aav: ub.aav, g: Math.round(ub.gpct * 100) } : { yrs: ask.yrs, aav: ask.aav, g: Math.round(ask.gpct * 100) };
  const topBid = fa ? Math.max(0, ...(p.bids || []).map(b => b.aav)) : 0;
  const maxA = Math.max(ask.aav * 1.6, ask.aav + 3, topBid * 1.35);
  const others = fa ? round2(pendingUserBids().filter(x => x !== p).reduce((s, x) => s + x.userBid.aav, 0)) : 0;
  modal(`<h2>${kind === 'ext' ? 'CONTRACT EXTENSION' : 'FREE AGENT OFFER'}</h2>
    <p><b>${p.pos} ${esc(p.fn)} ${esc(p.ln)}</b> · AGE ${p.age} · OVR <span class="${ovrCls(p.ovr)}">${p.ovr}</span></p>
    <div class="ask"><small>AGENT'S DEMAND</small><b>${money(ask.aav)}/yr · ${ask.yrs} yrs · ${Math.round(ask.gpct * 100)}% guaranteed</b>
    <small>${kind === 'ext' ? 'Deal begins next season.' : (L.phase === 'fa' ? `Counts against the ${L.season} cap.` : 'Counts against the cap immediately.')} ${p.refusals ? `Rejected offers: ${p.refusals} — asking price has risen.` : ''}</small></div>
    <label>YEARS: <b id="ngY">${st.yrs}</b></label><input type="range" id="ngYr" min="1" max="5" step="1" value="${st.yrs}">
    <label>SALARY / YEAR: <b id="ngA">${money(st.aav)}</b></label><input type="range" id="ngAr" min="${MIN_SALARY}" max="${maxA.toFixed(2)}" step="0.05" value="${st.aav}">
    <label>GUARANTEED: <b id="ngG">${st.g}%</b></label><input type="range" id="ngGr" min="0" max="100" step="5" value="${st.g}">
    <div class="ngsum" id="ngSum"></div>${fa ? '<div id="ngOffers"></div>' : ''}<div id="ngMsg" class="ngmsg"></div>
    <div class="center"><button class="btn big" data-act="submitOffer" data-id="${p.id}" data-kind="${kind}">${fa ? (ub ? 'UPDATE OFFER' : 'SUBMIT OFFER') : 'SUBMIT OFFER'}</button></div>`, fa);
  const upd = () => {
    st.yrs = +$('#ngYr').value; st.aav = round2(+$('#ngAr').value); st.g = +$('#ngGr').value;
    $('#ngY').textContent = st.yrs; $('#ngA').textContent = money(st.aav); $('#ngG').textContent = st.g + '%';
    const total = st.aav * st.yrs;
    const space = kind === 'ext' ? round2(capFor(L.season + 1) - nextYearCommit(t) + (p.contract && p.contract.yrs > 1 ? p.contract.sal : 0)) : round2(capSpace(t) - others);
    const offer = { aav: st.aav, yrs: st.yrs, gpct: st.g / 100 };
    const score = evalOffer(p, offer, ask);
    let read;
    if (fa) {
      const me = faChances(p, offer).find(o => o.tid === L.user), c = Math.round(me.pct * 100);
      read = score < 0.85 ? ['😠 Insulting. He won\'t consider it.', 'neg'] : c >= 60 ? [`😀 Strong offer · ${c}% chance`, 'pos'] : c >= 35 ? [`🤔 In the mix · ${c}% chance`, ''] : [`😐 Long shot · ${c}% chance`, 'neg'];
      $('#ngOffers').innerHTML = offersHtml(p, offer, true);
    } else read = score >= 0.985 ? ['😀 Likely to accept', 'pos'] : score >= 0.93 ? ['🤔 Close', ''] : score >= 0.85 ? ['😐 Not enough', 'neg'] : ['😠 Insulting', 'neg'];
    $('#ngSum').innerHTML = `TOTAL ${money(total)} · GUARANTEED ${money(total * st.g / 100)}<br>${kind === 'ext' ? 'NEXT YEAR' : 'CURRENT'} CAP ROOM${others ? ' (after your other offers)' : ''}: <b class="${space - st.aav < 0 ? 'neg' : 'pos'}">${money(space)}</b> → ${money(space - st.aav)}<br>${fa ? 'YOUR ODDS' : 'AGENT READ'}: <b class="${read[1]}">${read[0]}</b>`;
    Hub._ng = { st, ask, space };
  };
  ['#ngYr', '#ngAr', '#ngGr'].forEach(s => $(s).addEventListener('input', upd));
  upd();
}
function submitOffer(id, kind) {
  const f = findPlayer(id); if (!f) return;
  const p = f.p, t = userTeam(), L = LEAGUE, { st, ask } = Hub._ng;
  const offer = { aav: st.aav, yrs: st.yrs, gpct: st.g / 100 };
  const msg = (m, bad) => { const el = $('#ngMsg'); el.textContent = m; el.className = 'ngmsg ' + (bad ? 'neg' : 'pos'); };
  if (kind === 'fa') {
    if (t.roster.length >= ROSTER_MAX) return msg('Roster is full (53). Release someone first.', true);
    if (offer.aav > Hub._ng.space) return msg(Hub._ng.space < capSpace(t) ? 'Not enough cap space once your other pending offers are counted.' : 'Not enough cap space for this salary.', true);
    const r = placeUserBid(p, offer);
    if (r.err) return msg('"Are you serious? He won\'t even consider that." Raise the offer.', true);
    const me = faChances(p, p.userBid).find(o => o.tid === L.user);
    saveLeague(); closeModal(); Hub.render(); SFX.init(); SFX.tone(520, 0.08, 'square', 0.03);
    toast(`Offer sent to ${p.fn} ${p.ln} · ${Math.round(me.pct * 100)}% chance. He decides ${L.phase === 'fa' ? 'when you advance the day' : 'when the week ends'}.`);
    return;
  } else {
    const room = capFor(L.season + 1) - nextYearCommit(t) + (p.contract.yrs > 1 ? p.contract.sal : 0);
    if (offer.aav > room) return msg("This deal would put you over next season's projected cap.", true);
  }
  const score = evalOffer(p, offer, ask);
  if (score >= 0.985 - rnd() * 0.02) {
    const c = makeContract(offer.aav, offer.yrs, offer.gpct);
    if (kind === 'ext') { p.ext = c; ensureMor(p); p.mor = Math.min(100, p.mor + 18); if (p.tradeReq && p.tradeReq.kind === 'money') { delete p.tradeReq; toast(`${p.fn} ${p.ln} has withdrawn his trade request.`); } L.news.unshift(`${t.abbr} extended ${p.pos} ${p.fn} ${p.ln}: ${c.yrs} yrs, ${money(c.sal)}/yr (${money(c.gtd)} gtd).`); }
    else signPlayer(t, p, c);
    saveLeague();
    closeModal(); toast(`${p.fn} ${p.ln} signed! ${c.yrs} yrs / ${money(c.sal * c.yrs)}`);
    SFX.init(); SFX.td();
    Hub.render();
    return;
  }
  if (score < 0.93) p.refusals++;
  if (kind === 'ext' && p.refusals >= 3) { p.noNeg = true; saveLeague(); closeModal(); toast(`${p.fn} ${p.ln} has broken off talks and will test free agency.`, true); Hub.render(); return; }
  saveLeague();
  msg(score >= 0.93 ? "\"We're close. Bump it up a little.\"" : score >= 0.85 ? '"That\'s not going to get it done."' : '"Are you serious? That\'s an insult."', true);
}
// in-page yes/no dialog (browser confirm() is blocked when the game is embedded)
function askYes(msg, fn) {
  window._pendingYes = fn;
  modal(`<h2>ARE YOU SURE?</h2><p>${esc(msg)}</p><div class="center"><button class="btn danger" data-act="yes">YES</button><button class="btn" data-act="closeModal">CANCEL</button></div>`);
}
function fireCoach(role, ok) {
  const t = userTeam(), c = t.coaches[role];
  if (!c) return;
  if (!ok) return askYes(`Fire ${c.fn} ${c.ln}? His remaining ${money(c.sal)} this season stays on your coaching budget.`, () => fireCoach(role, true));
  t.coachDead = round2((t.coachDead || 0) + c.sal);
  c.yrs = rint(1, 3);
  LEAGUE.coachPool.push(c);
  t.coaches[role] = null;
  LEAGUE.news.unshift(`${t.abbr} fired ${COACH_ROLES[role]} ${c.fn} ${c.ln}.`);
  saveLeague(); Hub.render();
}
function hireCoach(id, ok) {
  const L = LEAGUE, t = userTeam();
  const c = L.coachPool.find(x => x.id === id); if (!c) return;
  const role = c.role;
  const cur = t.coaches[role];
  const spendAfter = coachSpend(t) - (cur ? cur.sal : 0) + c.sal + (cur ? cur.sal : 0);
  if (cur && !ok) return askYes(`Replace ${cur.fn} ${cur.ln}? You'll still owe his ${money(cur.sal)} this season.`, () => hireCoach(id, true));
  if (spendAfter > COACH_BUDGET) return toast('Over coaching budget — fire someone cheaper first.', true);
  if (cur) { t.coachDead = round2((t.coachDead || 0) + cur.sal); cur.yrs = rint(1, 3); L.coachPool.push(cur); }
  t.coaches[role] = c; L.coachPool = L.coachPool.filter(x => x !== c);
  L.news.unshift(`${t.abbr} hired ${COACH_ROLES[role]} ${c.fn} ${c.ln} (${c.ovr} OVR).`);
  saveLeague(); Hub.render(); toast(`Hired ${c.fn} ${c.ln}`);
}

// ---------------- franchise game flow ----------------
function playFranchiseGame() {
  const L = LEAGUE;
  const g = L.phase === 'playoffs' ? userPlayoffGame() : gameForTeam(L.week, L.user);
  if (!g) return;
  const h = L.teams[g.h], a = L.teams[g.a];
  SFX.init();
  startMatch({
    home: h, away: a, userSide: g.h === L.user ? 'home' : 'away', qlen: (L.settings && L.settings.qlen) || 180,
    difficulty: (L.settings && L.settings.diff) || 0, playoff: L.phase === 'playoffs', franchise: true,
    onEnd: (res) => {
      L._gamers = [];
      const reg = L.phase !== 'playoffs';
      for (const id in res.stats) {
        const s = res.stats[id]; if (!s.p || s.p._filler) continue; L._gamers.push(s.p.id);
        if (!reg) continue; // season stats and records are regular season only
        s.p.stats = s.p.stats || {}; for (const k in s) if (k !== 'p' && k !== 'tm') s.p.stats[k] = (s.p.stats[k] || 0) + s[k];
      }
      if (reg) for (const t of [h, a]) for (const pos of POS_LIST) for (const p of depth(t, pos).slice(0, STARTERS[pos])) addPS(p, 'gp', 1);
      // injuries suffered in the game carry into the season
      for (const x of res.injuries || []) { const t = x.side === 'home' ? h : a; injurePlayer(t, x.p, x.inj, true); }
      L.lastBox = res.box; L._liveIds = [h.id, a.id];
      if (L.phase === 'playoffs') {
        let hs = res.home, as = res.away;
        if (hs === as) { if (rnd() < 0.5) hs += 3; else as += 3; }
        g.hs = hs; g.as = as; g.played = true;
        advancePlayoffRound();
      } else { applyResult(g, res.home, res.away); advanceWeek(); }
      Hub.tab = 'home'; Hub.show();
    },
  });
}
function simFranchiseGame() {
  const L = LEAGUE;
  if (L.phase === 'playoffs') { advancePlayoffRound(); Hub.render(); return; }
  const g = gameForTeam(L.week, L.user);
  if (g) { const r = simGame(L.teams[g.h], L.teams[g.a]); applyResult(g, r.hs, r.as); }
  advanceWeek();
  Hub.render();
}

// ---------------- in-game UI ----------------
const GameUI = {
  _hudT: 0, bound: false,
  open() {
    screen('game');
    $('#pc').classList.remove('on'); $('#final').classList.remove('on'); $('#pauseOv').classList.remove('on');
    if (!this.bound) { bindCanvasInput(); this.bound = true; }
    const h = M.T.home.team, a = M.T.away.team;
    $('#hudHome .ab').innerHTML = teamChip(h); $('#hudAway .ab').innerHTML = teamChip(a);
    const el = $('#pbpT'); if (el) { el.className = 'pbpT'; el.innerHTML = `<b>PREGAME</b>${esc(a.abbr)} @ ${esc(h.abbr)} · ${esc(wxLabel())}`; }
  },
  hud() {
    if (++this._hudT % 5) return;
    const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    $('#hudHome .sc').textContent = M.score.home; $('#hudAway .sc').textContent = M.score.away;
    const tos = n => [0, 1, 2].map(i => `<i class="tod ${i < n ? 'on' : ''}"></i>`).join('');
    const th = tos(M.T.home.to), ta = tos(M.T.away.to);
    if (this._th !== th) { $('#hudHome .to').innerHTML = th; this._th = th; }
    if (this._ta !== ta) { $('#hudAway .to').innerHTML = ta; this._ta = ta; }
    $('#hudHome').classList.toggle('poss', M.poss === 'home'); $('#hudAway').classList.toggle('poss', M.poss === 'away');
    const running = M.phase === 'live' ? !!(M.play && !M.play.over && !M.play.kick) : M.phase === 'presnap' ? !!M.clkRun : (M.phase === 'playcall' || M.phase === 'banner' || M.phase === 'post') && M.lastRunoff > 0;
    const ck = (M.qtr <= 4 ? 'Q' + M.qtr : 'OT') + ' ' + fmt(M.clock) + (M.phase === 'final' ? '' : running ? '<span class="clk run">● RUNNING</span>' : '<span class="clk stop">■ STOPPED</span>');
    if (this._ck !== ck) { $('#hudClock').innerHTML = ck; this._ck = ck; }
    const pc = (M.phase === 'presnap' || M.phase === 'huddle') && M.pclk != null && !M.twoPt ? ` · PLAY CLOCK :${String(Math.max(0, Math.ceil(M.pclk))).padStart(2, '0')}` : '';
    $('#hudDown').textContent = M.phase === 'final' ? 'FINAL' : M.phase === 'halftime' ? 'HALFTIME' : `${downStr()} · ${fieldPosStr(M.los)}${pc}${M.wx && M.wx.k !== 'clear' ? ' · ' + WX[M.wx.k].n : M.wx && M.wx.wind >= 14 ? ' · WIND' : ''}`;
    const us = userSide();
    let hint = '';
    if (M.phase === 'presnap') hint = offC().isUser ? 'SPACE / TAP: SNAP · Q AUDIBLE · F FLIP · E MOTION · R HOT ROUTE' : 'GET SET… Q/E SHIFT LINE · R PRESS · F SPY · G CROWD THE BOX';
    else if (M.phase === 'live') {
      const P = M.play;
      if (offC().isUser && M.ball.holder === P.qb && P.qb.role === 'qb') hint = 'TAP 1-5 / CLICK: BULLET · HOLD: LOB · X THROW AWAY · ARROWS SCRAMBLE';
      else if (M.ball.holder && M.ball.holder.team.isUser) hint = 'ARROWS: RUN · Z SPRINT · SPACE JUKE · SHIFT SPIN · F STIFF ARM · H HURDLE · V DIVE';
      else if (M.ball.state === 'loose') hint = 'FUMBLE! RUN TO THE BALL TO SCOOP IT UP';
      else if (M.ctrlEnt) hint = 'ARROWS: MOVE · Z SPRINT · SPACE SWITCH · V DIVE TACKLE · RUN INTO THE CARRIER TO TACKLE';
    }
    if (typeof x9Hint === 'function') hint = x9Hint(hint);
    $('#hint').textContent = hint;
    if (M.phase !== 'presnap' && $('#psbar').classList.contains('on')) this.hidePresnap();
    if (M.alerts && M.alerts.length) gameAlert(M.alerts.shift());
  },
  showPlaycall() {
    const off = offC(), us = userSide(), user = M.T[us];
    const onOff = M.poss === us;
    const pb = onOff ? OFF_PLAYBOOKS[user.offPB] : DEF_PLAYBOOKS[user.defPB];
    const pbName = onOff ? user.offPB : user.defPB;
    const fgDist = Math.round(100 - M.los + 17);
    const k = user.L.K[0];
    const fgP = k ? Math.round(fgProb(fgDist, k.a.kac + (user.mods.kick || 0) - wxKick(), k.a.kpw) * 100) : 0;
    const canTO = user.to > 0 && M.lastRunoff > 0;
    // 4th down: decide first — go for it, punt, or kick
    if (onOff && M.down === 4 && !M.fourthGo) {
      const rec = cpuFourthDown();
      const recTxt = { go: 'GO FOR IT', punt: 'PUNT', fg: 'KICK THE FIELD GOAL' }[rec];
      const canFG = fgDist <= 66;
      $('#pc').innerHTML = `<div class="fourth">
        <div class="f-down">4TH &amp; ${M.los + M.togo >= 100 ? 'GOAL' : Math.max(1, Math.round(M.togo))}</div>
        <div class="f-spot">${fieldPosStr(M.los)} · ${(M.qtr <= 4 ? 'Q' + M.qtr : 'OT')} ${Math.floor(M.clock / 60)}:${String(Math.ceil(M.clock % 60)).padStart(2, '0')} · ${M.score[us]}-${M.score[other(us)]}</div>
        <div class="f-opts">
          <button class="fopt go" data-act="fourthGo"><b>GO FOR IT</b><small>Pick an offensive play</small></button>
          <button class="fopt" data-act="callSpecial" data-s="punt"><b>PUNT</b><small>Flip the field · ~${Math.round(40 + ((user.L.P[0] || { a: { kpw: 60 } }).a.kpw - 60) * 0.25)} yd avg</small></button>
          <button class="fopt" data-act="callSpecial" data-s="fg" ${canFG ? '' : 'disabled'}><b>FIELD GOAL</b><small>${canFG ? `${fgDist} yards · ${fgP}% chance` : 'Out of range'}</small></button>
        </div>
        <p class="f-rec">COACH'S CALL: <b>${recTxt}</b></p>
        <div class="pc-btns"><button class="btn" data-act="timeout" ${canTO ? '' : 'disabled'}>TIMEOUT (${user.to})</button><button class="btn" data-act="callSpecial" data-s="sim">SIM DRIVE</button></div></div>`;
      $('#pc').classList.add('on');
      return;
    }
    // fatigue: who on this unit needs a breather
    const unit = onOff ? OFF_POS : DEF_POS;
    const starters = [];
    for (const pos of unit) { const n = { QB: 1, RB: 1, WR: 3, TE: 1, OL: 5, DL: 4, LB: 3, CB: 3, S: 2 }[pos]; for (const p of user.Lfull[pos].slice(0, n + 1)) starters.push(p); }
    const tired = starters.filter(p => energy(p) < 80 || user.sub[p.id]).sort((a, b) => energy(a) - energy(b)).slice(0, 6);
    const fat = tired.length ? `<div class="fatigue"><b>ENERGY</b>${tired.map(p => {
      const e = Math.round(energy(p)), out = user.sub[p.id];
      return `<div class="fp ${e < 55 ? 'low' : ''}"><span>${p.pos} ${esc(pname(p))}</span><i><b style="width:${e}%;background:${e < 55 ? '#ff5a6a' : e < 72 ? '#ffd000' : '#62ff8a'}"></b></i><em>${e}%</em>
        ${out ? `<button class="btn xs" data-act="subIn" data-id="${p.id}">OUT ${out} · PUT IN</button>` : `<button class="btn xs" data-act="subOut" data-id="${p.id}">REST 3 SNAPS</button>`}</div>`;
    }).join('')}</div>` : '';
    // two-minute tools: hurry-up, no-huddle, spike, kneel
    const clockTxt = M.lastRunoff > 0 ? '<span class="clk run">● CLOCK RUNNING</span>' : '<span class="clk stop">■ CLOCK STOPPED</span>';
    const two = onOff && !M.twoPt ? `<div class="pc-two">${clockTxt}
        <button class="btn sm ${M.hurry ? 'on' : ''}" data-act="hurry">HURRY-UP: ${M.hurry ? 'ON' : 'OFF'}</button>
        ${M.lastOp ? `<button class="btn sm" data-act="noHuddle">NO-HUDDLE: RUN ${esc(M.lastOp.n)} AGAIN</button>` : ''}
        <button class="btn sm" data-act="spike" ${canSpike() ? '' : 'disabled'}>SPIKE (STOP CLOCK)</button>
        <button class="btn sm" data-act="kneel" ${M.score[us] >= M.score[other(us)] ? '' : 'disabled'}>KNEEL</button></div>` : `<div class="pc-two">${clockTxt}</div>`;
    const plays = pb.plays.map((p, i) => `<button class="pcard" data-act="callPlay" data-i="${i}"><canvas class="diag" width="120" height="66" data-kind="${onOff ? 'off' : 'def'}" data-pb="${esc(pbName)}" data-i="${i}"></canvas><b>${esc(p.n)}</b><small>${onOff ? esc(FORMS[p.f].name) + ' · ' + (p.t === 'run' ? 'RUN' : 'PASS') : FRONTS[p.fr].name + ' · ' + COVERAGES[p.cov].name}</small></button>`).join('');
    $('#pc').innerHTML = `<div class="pc-head"><div><b>${onOff ? 'OFFENSE' : 'DEFENSE'}</b> · ${esc(pbName)}</div><div>${esc(M.T.away.team.abbr)} ${M.score.away} · ${esc(M.T.home.team.abbr)} ${M.score.home} · ${M.qtr <= 4 ? 'Q' + M.qtr : 'OT'} ${Math.floor(Math.max(0, Math.ceil(M.clock)) / 60)}:${String(Math.max(0, Math.ceil(M.clock)) % 60).padStart(2, '0')} · ${downStr()} · ${fieldPosStr(M.los)}</div></div>
      ${fat}
      ${two}
      <div class="pcgrid">${plays}</div>
      <div class="pc-btns">
        ${onOff && !M.twoPt ? `<button class="btn" data-act="callSpecial" data-s="punt">PUNT</button>
        <button class="btn" data-act="callSpecial" data-s="fg" ${fgDist > 66 ? 'disabled' : ''}>FIELD GOAL ${fgDist}y${fgDist <= 66 ? ' · ' + fgP + '%' : ''}</button>` : ''}
        ${M.twoPt ? '' : `<button class="btn" data-act="timeout" ${canTO ? '' : 'disabled'}>TIMEOUT (${user.to})</button>
        <button class="btn" data-act="callSpecial" data-s="sim">SIM DRIVE</button>`}
      </div>`;
    $('#pc').classList.add('on');
    drawAllDiagrams($('#pc'));
  },
  hidePlaycall() { $('#pc').classList.remove('on'); },
  // pre-snap tools bar (under the field)
  psMode: '',
  presnap() {
    const el = $('#psbar'); if (!el) return;
    if (!M || M.phase !== 'presnap' || !M.play || M.play.kick || !(offC().isUser || defC().isUser)) { this.hidePresnap(); return; }
    const P = M.play, mode = this.psMode || '';
    const back = '<button class="pchip" data-act="psMode" data-m="">✕ BACK</button>';
    let h;
    if (offC().isUser) {
      if (mode === 'aud') h = '<b>AUDIBLE TO:</b>' + audibleList().map((p, i) => `<button class="pchip" data-act="psAud" data-i="${i}">${i + 1} · ${esc(p.n)} <small>${p.t === 'run' ? 'RUN' : 'PASS'}</small></button>`).join('') + back;
      else if (mode === 'hot') h = '<b>HOT ROUTE — WHO?</b>' + P.labels.map(s => `<button class="pchip" data-act="psMode" data-m="hot:${s.num}">${s.num} · ${s.pos} ${esc(pname(s.p))}</button>`).join('') + back;
      else if (mode.startsWith('hot:')) { const n = +mode.slice(4); h = `<b>#${n} RUNS:</b>` + HOT_ROUTES.map(([k, l], i) => `<button class="pchip" data-act="psHot" data-n="${n}" data-r="${k}">${i + 1} · ${l}</button>`).join('') + back; }
      else h = `<b>PRE-SNAP</b><button class="pchip" data-act="psMode" data-m="aud">Q · AUDIBLE</button><button class="pchip ${P.op.flip ? 'on' : ''}" data-act="psFlip">F · FLIP PLAY</button><button class="pchip" data-act="psMotion">E · MOTION</button>${P.isRun ? '' : '<button class="pchip" data-act="psMode" data-m="hot">R · HOT ROUTE</button>'}`;
    } else {
      h = `<b>DEFENSE</b><button class="pchip" data-act="psShift" data-d="-1">Q · SHIFT LINE ▲</button><button class="pchip" data-act="psShift" data-d="1">E · SHIFT LINE ▼</button>
        <button class="pchip ${P.press ? 'on' : ''}" data-act="psPress">R · ${P.press ? 'PRESS (ON)' : 'PRESS COVERAGE'}</button><button class="pchip ${P.spy ? 'on' : ''}" data-act="psSpy">F · SPY THE QB</button><button class="pchip ${P.box ? 'on' : ''}" data-act="psBox">G · CROWD THE BOX</button>`;
    }
    el.innerHTML = h; el.classList.add('on');
  },
  hidePresnap() { const el = $('#psbar'); if (el) { el.classList.remove('on'); el.innerHTML = ''; } this.psMode = ''; },
  choice(html) { $('#pc').innerHTML = `<div class="choice">${html}</div>`; $('#pc').classList.add('on'); },
  showPenalty(pen, acc, dec) {
    const on = M.T[pen.on], mineOn = on.isUser;
    this.choice(`<h2>FLAG ON THE PLAY</h2>
      <div class="flagbox">${esc(pen.txt)} · ${esc(on.team.abbr)}${pen.who ? ` · #${pen.who.p.num} ${esc(pname(pen.who.p))}` : ''}</div>
      <p>${mineOn ? 'The flag is on your team. ' : ''}The ${esc(M.T[other(pen.on)].team.abbr)} (you) choose whether to take the penalty.</p>
      <div class="f-opts"><button class="fopt go" data-act="penAcc"><b>ACCEPT</b><small>${Math.abs(acc.y)} YARDS · ${esc(stateTxt(acc))}${pen.k !== 'hold' ? ' · AUTOMATIC FIRST DOWN' : ''}</small></button>
      <button class="fopt" data-act="penDec"><b>DECLINE</b><small>PLAY STANDS · ${esc(dec)}</small></button></div>`);
  },
  showPatChoice() {
    const us = userSide(), diff = M.score[us] - M.score[other(us)];
    const k = M.T[us].L.K[0], xp = k ? Math.round(fgProb(32, k.a.kac + (M.T[us].mods.kick || 0) - wxKick(), k.a.kpw) * 100) : 90;
    this.choice(`<h2>TOUCHDOWN! WHAT NOW?</h2><p>You lead by ${diff} · ${M.qtr <= 4 ? 'Q' + M.qtr : 'OT'} ${clockStr()}${M.wx && M.wx.k !== 'clear' ? ' · <span class="wxtag">' + esc(wxLabel()) + '</span>' : ''}</p>
      <div class="f-opts"><button class="fopt" data-act="goPat"><b>KICK EXTRA POINT</b><small>1 POINT · ~${xp}% CHANCE</small></button>
      <button class="fopt go" data-act="go2"><b>GO FOR TWO</b><small>2 POINTS · ONE PLAY FROM THE 2</small></button></div>
      <p class="f-rec">COACH'S CALL: <b>${cpuGoesForTwo(us) ? 'GO FOR TWO' : 'KICK IT'}</b></p>`);
  },
  showKickChoice() {
    const us = userSide();
    this.choice(`<h2>KICKOFF</h2><p>You trail by ${M.score[other(us)] - M.score[us]} · ${M.qtr <= 4 ? 'Q' + M.qtr : 'OT'} ${clockStr()}</p>
      <div class="f-opts"><button class="fopt" data-act="regKick"><b>REGULAR KICKOFF</b><small>Pin them deep</small></button>
      <button class="fopt go" data-act="onside"><b>ONSIDE KICK</b><small>~20% chance to keep the ball · fail and they start near midfield</small></button></div>`);
  },
  showHalftime() {
    this.choice(`<h2>HALFTIME</h2>${boxSummaryHtml(makeBox(), true)}
      <div class="pc-btns"><button class="btn big" data-act="half2">START 2ND HALF ▶</button><button class="btn" data-act="boxScore">FULL BOX SCORE</button></div>`);
  },
  ticker(txt, kind) {
    const el = $('#pbpT'); if (!el) return;
    el.className = 'pbpT ' + (kind || '');
    el.innerHTML = `<b>${M.qtr <= 4 ? 'Q' + M.qtr : 'OT'} ${clockStr()}</b>${esc(txt)}`;
  },
  pause(on) {
    $('#pauseOv').classList.toggle('on', on);
    $('#pauseOv').innerHTML = `<div class="mbox"><h2>PAUSED</h2><div class="center col"><button class="btn big" data-act="resume">RESUME</button><button class="btn" data-act="boxScore">BOX SCORE & PLAY-BY-PLAY</button><button class="btn" data-act="replayTog">INSTANT REPLAYS: ${replaysOn() ? 'ON' : 'OFF'}</button><button class="btn" data-act="settings">GAME SETTINGS</button><button class="btn" data-act="help">HOW TO PLAY</button>
      ${M.opts.franchise ? '<button class="btn" data-act="simToEnd">SIM REST OF GAME</button>' : '<button class="btn" data-act="quitGame">QUIT TO MENU</button>'}</div></div>`;
  },
  showFinal() {
    const h = M.T.home.team, a = M.T.away.team, us = userSide();
    const won = M.score[us] > M.score[other(us)], tie = M.score.home === M.score.away;
    const st = Object.values(M.stats);
    const leaders = [];
    const best = (k, f) => { const s = st.filter(x => x[k]).sort((a, b) => b[k] - a[k])[0]; if (s) leaders.push(f(s)); };
    best('pyds', s => `PASS: ${pname(s.p)} ${s.cmp || 0}/${s.att || 0}, ${s.pyds} yds, ${s.ptd || 0} TD, ${s.int || 0} INT`);
    best('rush', s => `RUSH: ${pname(s.p)} ${s.car} car, ${s.rush} yds, ${s.rutd || 0} TD`);
    best('ryds', s => `REC: ${pname(s.p)} ${s.rec} rec, ${s.ryds} yds, ${s.rtd || 0} TD`);
    best('tkl', s => `TACKLES: ${pname(s.p)} ${s.tkl}`);
    best('sack', s => `SACKS: ${pname(s.p)} ${s.sack}`);
    best('dint', s => `INT: ${pname(s.p)} ${s.dint}`);
    $('#final').innerHTML = `<div class="mbox"><h2 class="${won ? 'pos' : tie ? '' : 'neg'}">${won ? 'VICTORY!' : tie ? 'TIE GAME' : 'DEFEAT'}</h2>
      <div class="finalsc">${teamChip(a, true)} <b>${M.score.away}</b> <span>@</span> <b>${M.score.home}</b> ${teamChip(h, true)}</div>
      <div class="leaders">${leaders.map(l => `<p>${esc(l)}</p>`).join('') || '<p class="muted">No stats recorded.</p>'}</div>
      ${M.injList.length ? `<p class="small neg">INJURIES: ${M.injList.map(x => `${esc(M.T[x.side].team.abbr)} ${x.p.pos} ${esc(pname(x.p))} (${esc(x.inj.type)}, ${x.inj.season ? 'season' : x.inj.wk + ' wk'})`).join(' · ')}</p>` : ''}
      <div class="center"><button class="btn" data-act="boxScore">BOX SCORE</button>${M.opts.franchise ? '<button class="btn big" data-act="finishGame">CONTINUE ▶</button>' : '<button class="btn big" data-act="finishGame">NEW EXHIBITION</button><button class="btn" data-act="quitGame">MAIN MENU</button>'}</div></div>`;
    $('#final').classList.add('on');
    if (won) SFX.td();
  },
};
function gameAlert(a) {
  const box = $('#galerts'); if (!box) return;
  const el = document.createElement('div'); el.className = 'galert' + (a.good ? ' good' : '');
  el.textContent = (a.good ? '↺ ' : '⚠ ') + a.txt;
  box.appendChild(el);
  if (!a.good) SFX.tone(880, 0.08, 'square', 0.03);
  setTimeout(() => el.remove(), 4200);
}
function simToEnd() {
  const scale = M.qlen / 900;
  const remainingQ = Math.max(0, 4 - M.qtr) * M.qlen + M.clock;
  const frac = clamp(remainingQ / (4 * M.qlen), 0, 1);
  const r = simGame(M.T.home.team, M.T.away.team, M.opts.playoff, true);
  pbpLog(`Rest of game simulated (${Math.round(r.hs * frac)}-${Math.round(r.as * frac)} the rest of the way, home-away)`, 'q');
  M.score.home += Math.round(r.hs * frac); M.score.away += Math.round(r.as * frac);
  if (M.score.home === M.score.away && M.opts.playoff) M.score[rnd() < 0.5 ? 'home' : 'away'] += 3;
  M.paused = false; GameUI.pause(false);
  endGame();
}

// ---------------- box score ----------------
function makeBox() {
  const side = s => { const T = M.T[s]; return { abbr: T.team.abbr, city: T.team.city, name: T.team.name, c1: T.team.c1, c2: T.team.c2, sc: M.score[s], qs: M.qs[s].slice(), ts: Object.assign({}, M.ts[s]) }; };
  const players = Object.values(M.stats).filter(s => s.p && !s.p._filler && M.pside[s.p.id]).map(s => {
    const o = { n: pname(s.p), pos: s.p.pos, num: s.p.num, side: M.pside[s.p.id] };
    for (const k in s) if (k !== 'p' && k !== 'tm') o[k] = s[k];
    return o;
  });
  return { home: side('home'), away: side('away'), players, pbp: M.pbp.slice(), qtr: M.qtr, wx: wxLabel(), final: M.phase === 'final',
    inj: M.injList.map(x => ({ n: pname(x.p), pos: x.p.pos, side: x.side, type: x.inj.type, wk: x.inj.season ? 'season' : x.inj.wk + ' wk' })),
    season: window.LEAGUE && M.opts.franchise ? LEAGUE.season : null, week: window.LEAGUE && M.opts.franchise ? (LEAGUE.phase === 'playoffs' ? PO_ROUNDS[LEAGUE.playoffs.round] : 'Week ' + LEAGUE.week) : 'Exhibition' };
}
const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
function boxSummaryHtml(B, compact) {
  const ot = B.home.qs[4] || B.away.qs[4];
  const qh = ['1', '2', '3', '4'].concat(ot ? ['OT'] : []);
  const row = s => `<tr><td>${esc(s.abbr)}</td>${s.qs.slice(0, ot ? 5 : 4).map(v => `<td>${v}</td>`).join('')}<td><b>${s.sc}</b></td></tr>`;
  const line = `<table class="tbl linesc"><tr><th></th>${qh.map(q => `<th>${q}</th>`).join('')}<th>T</th></tr>${row(B.away)}${row(B.home)}</table>`;
  const a = B.away.ts, h = B.home.ts;
  const st = [['FIRST DOWNS', a.fd, h.fd], ['TOTAL YARDS', a.yds, h.yds], ['PASSING', a.pyds, h.pyds], ['RUSHING', a.ryds, h.ryds], ['PLAYS', a.plays, h.plays], ['TURNOVERS', a.to, h.to], ['SACKS ALLOWED', a.sacks, h.sacks], ['PENALTIES', `${a.pen}-${a.peny}`, `${h.pen}-${h.peny}`], ['POSSESSION', mmss(a.top), mmss(h.top)]];
  const tst = `<table class="tbl tstats"><tr><th>${esc(B.away.abbr)}</th><th></th><th>${esc(B.home.abbr)}</th></tr>${st.map(([k, x, y]) => `<tr><td>${x}</td><td>${k}</td><td>${y}</td></tr>`).join('')}</table>`;
  const lead = side => {
    const P = B.players.filter(p => p.side === side), top = k => P.filter(p => p[k]).sort((x, y) => y[k] - x[k])[0], out = [];
    let p = top('pyds'); if (p) out.push(`PASS ${esc(p.n)} ${p.cmp || 0}/${p.att || 0} ${p.pyds}y ${p.ptd || 0}TD`);
    p = top('rush'); if (p) out.push(`RUSH ${esc(p.n)} ${p.car}-${p.rush}y`);
    p = top('ryds'); if (p) out.push(`REC ${esc(p.n)} ${p.rec}-${p.ryds}y`);
    p = top('tkl'); if (p) out.push(`TKL ${esc(p.n)} ${p.tkl}`);
    return out.map(x => `<p class="small">${x}</p>`).join('') || '<p class="muted small">—</p>';
  };
  return `<div class="box">${line}<div class="halfgrid">${tst}<div><h3>${esc(B.away.abbr)} LEADERS</h3>${lead('away')}<h3>${esc(B.home.abbr)} LEADERS</h3>${lead('home')}</div></div>
    ${compact ? '' : `<p class="small muted">${esc(B.wx || '')}</p>`}${B.inj && B.inj.length ? `<p class="small neg">INJURIES: ${B.inj.map(x => `${esc(B[x.side].abbr)} ${x.pos} ${esc(x.n)} (${esc(x.type)}, ${esc(x.wk)})`).join(' · ')}</p>` : ''}</div>`;
}
function boxPlayersHtml(B) {
  const sect = (title, keys, hdr, filt, fmt) => {
    let h = `<h3>${title}</h3><table class="tbl"><tr><th>TEAM</th><th>PLAYER</th>${hdr.map(x => `<th>${x}</th>`).join('')}</tr>`;
    for (const s of ['away', 'home']) for (const p of B.players.filter(p => p.side === s && filt(p)).sort((x, y) => (y[keys] || 0) - (x[keys] || 0)))
      h += `<tr><td>${esc(B[s].abbr)}</td><td>${p.pos} ${esc(p.n)}</td>${fmt(p).map(v => `<td>${v}</td>`).join('')}</tr>`;
    return h + '</table>';
  };
  const z = v => v || 0;
  return `<div class="box">${sect('PASSING', 'pyds', ['C/ATT', 'YDS', 'TD', 'INT'], p => p.att, p => [`${z(p.cmp)}/${z(p.att)}`, z(p.pyds), z(p.ptd), z(p.int)])}
    ${sect('RUSHING', 'rush', ['CAR', 'YDS', 'AVG', 'TD'], p => p.car, p => [p.car, z(p.rush), (z(p.rush) / p.car).toFixed(1), z(p.rutd)])}
    ${sect('RECEIVING', 'ryds', ['REC', 'YDS', 'TD'], p => p.rec, p => [p.rec, z(p.ryds), z(p.rtd)])}
    ${sect('DEFENSE', 'tkl', ['TKL', 'SACK', 'INT'], p => p.tkl || p.sack || p.dint, p => [z(p.tkl), z(p.sack), z(p.dint)])}
    ${sect('KICKING', 'fgm', ['FG', 'XP'], p => p.fgm || p.fgx || p.xp, p => [`${z(p.fgm)}/${z(p.fgm) + z(p.fgx)}`, z(p.xp)])}</div>`;
}
function boxPbpHtml(B, onlyScores) {
  let q = 0, h = '';
  for (const e of B.pbp) {
    if (onlyScores && e.kind !== 'score') continue;
    if (e.q !== q) { q = e.q; h += `<p class="q">— ${q <= 4 ? 'QUARTER ' + q : 'OVERTIME'} —</p>`; }
    h += `<p class="${e.kind}"><small>${e.clk} ${esc(e.tm)}</small>${esc(e.txt)}${e.kind === 'score' ? ` <small>(${esc(e.sc)})</small>` : ''}</p>`;
  }
  return `<div class="pbplist box">${h || '<p class="muted">Nothing yet.</p>'}</div>`;
}
function boxScoreModal(B, tab) {
  window._box = B; tab = tab || 'sum';
  const tabs = [['sum', 'SUMMARY'], ['ply', 'PLAYERS'], ['scr', 'SCORING'], ['pbp', 'PLAY-BY-PLAY']];
  const body = tab === 'sum' ? boxSummaryHtml(B) : tab === 'ply' ? boxPlayersHtml(B) : boxPbpHtml(B, tab === 'scr');
  modal(`<h2>${B.final ? 'FINAL' : 'BOX SCORE'} · ${esc(B.away.abbr)} ${B.away.sc} @ ${esc(B.home.abbr)} ${B.home.sc}</h2><p class="small muted">${B.season ? B.season + ' · ' : ''}${esc(B.week || '')}</p>
    <div class="filters">${tabs.map(([k, n]) => `<button class="pchip ${k === tab ? 'on' : ''}" data-act="boxTab" data-t="${k}">${n}</button>`).join('')}</div>
    ${body}<div class="center"><button class="btn" data-act="closeModal">CLOSE</button></div>`, true);
}

// ---------------- play diagrams ----------------
function drawAllDiagrams(root) {
  (root || document).querySelectorAll('canvas.diag').forEach(cv => {
    const kind = cv.dataset.kind, pb = cv.dataset.pb, i = +cv.dataset.i;
    const play = kind === 'off' ? OFF_PLAYBOOKS[pb].plays[i] : DEF_PLAYBOOKS[pb].plays[i];
    drawDiagram(cv, play, kind);
  });
}
function drawDiagram(cv, play, kind) {
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#2f7d32'; c.fillRect(0, 0, 120, 66);
  c.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < 66; i += 11) c.fillRect(0, i, 120, 1);
  const LOSY = 44, K = 2.2;
  const P = (fy, fx) => [Math.round(60 + fy * K), Math.round(LOSY - fx * K)]; // fy: lateral yards from ball, fx: yards downfield
  c.fillStyle = '#9ec5ff'; c.fillRect(0, LOSY, 120, 1);
  const dot = (x, y, col, s) => { c.fillStyle = col; c.fillRect(x - 1, y - 1, s || 3, s || 3); };
  const line = (pts, col) => {
    c.fillStyle = col;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
      for (let k = 0; k <= n; k++) c.fillRect(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), 1, 1);
    }
    const [xa, ya] = pts[pts.length - 2] || pts[0], [xb, yb] = pts[pts.length - 1];
    const a = Math.atan2(yb - ya, xb - xa);
    for (const d of [2.5, -2.5]) { const x = xb - Math.cos(a + d * 0.3) * 3, y = yb - Math.sin(a + d * 0.3) * 3; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
  };
  if (kind === 'off') {
    const f = FORMS[play.f];
    for (const y of [-5.6, -2.8, 0, 2.8, 5.6]) { const [x, yy] = P(y, -0.6); c.fillStyle = '#ddd'; c.fillRect(x - 1, yy, 3, 2); }
    const [qx, qy] = P(f.qb[1], f.qb[0]); dot(qx, qy, '#ffffff');
    const isRun = play.t === 'run';
    let k = 0;
    f.skill.forEach(([pos, dx, dy], i) => {
      const [x, y] = P(dy, dx);
      dot(x, y, pos === 'WR' ? '#ffd000' : pos === 'TE' || pos === 'FB' ? '#ff9a3c' : '#7dff7d');
      let r;
      if (isRun) { if (play.c === i) return; r = play.r[k++]; } else r = play.r[i];
      if (!r) return;
      if (r === 'pp') { c.fillStyle = '#aaa'; c.fillRect(x - 1, y - 3, 3, 1); return; }
      if (r === 'blk') { c.fillStyle = '#aaa'; c.fillRect(x, y - 4, 1, 3); c.fillRect(x - 1, y - 4, 3, 1); return; }
      const R = ROUTES[r]; if (!R) return;
      const out = Math.abs(dy) < 0.5 ? 1 : Math.sign(dy);
      const pts = [[x, y]].concat(R.p.map(([ax, ay]) => P(clamp(dy + ay * out, -24, 24), Math.min(dx + ax, 9.5))));
      line(pts, '#ffe866');
    });
    if (isRun) {
      const start = play.c === 'QB' ? [f.qb[0], f.qb[1]] : [f.skill[play.c][1], f.skill[play.c][2]];
      const pts = [P(start[1], start[0])].concat(play.path.map(([dx, dy]) => P(clamp(dy, -24, 24), Math.min(dx, 9.5))));
      line(pts, '#ff5a5a');
    }
  } else {
    const fr = FRONTS[play.fr], cov = COVERAGES[play.cov];
    const X = (x, y, col) => { c.fillStyle = col; c.fillRect(x - 1, y - 1, 1, 1); c.fillRect(x + 1, y - 1, 1, 1); c.fillRect(x, y, 1, 1); c.fillRect(x - 1, y + 1, 1, 1); c.fillRect(x + 1, y + 1, 1, 1); };
    for (const y of [-5.6, -2.8, 0, 2.8, 5.6]) { const [x, yy] = P(y, -0.6); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x - 1, yy, 3, 2); }
    const ids = [];
    fr.DL.forEach((p, i) => ids.push(['DL' + (i + 1), p[1], p[0]]));
    fr.LB.forEach((p, i) => ids.push(['LB' + (i + 1), p[1], p[0]]));
    const cbY = [-19, 19, -10, 10];
    for (let i = 0; i < fr.ids.CB; i++) ids.push(['CB' + (i + 1), cbY[i], 6]);
    ids.push(['S1', -8, 12]); ids.push(['S2', play.fr === '46' ? 4.5 : 8, play.fr === '46' ? 5 : 12]);
    const rush = new Set(ids.filter(d => d[0].startsWith('DL') && !(play.drop || []).includes(d[0])).map(d => d[0]).concat(play.rush || []));
    // zones
    const zfill = (z, col) => { const Z = ZONES[z]; const [x, y] = P(Z[1] - MID_Y, Math.min(Z[0], 18)); c.fillStyle = col; const rx = Z[2] ? 11 : 7, ry = Z[2] ? 4 : 3; for (let a = 0; a < 30; a++) { const t = a / 30 * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(t) * rx), Math.round(y + Math.sin(t) * ry), 1, 1); } };
    const nCov = ids.length - rush.size;
    cov.deep.forEach(([z]) => zfill(z, '#5fb0ff'));
    if (!cov.man) cov.under.slice(0, Math.max(0, nCov - cov.deep.length)).forEach(z => zfill(z, '#ffe866'));
    else if (cov.under[0] && nCov > cov.deep.length + 4) zfill(cov.under[0], '#ffe866');
    for (const [id, y, x] of ids) {
      const [px, py] = P(y, x);
      const isR = rush.has(id);
      X(px, py, isR ? '#ff5a5a' : '#ffffff');
      if (isR) line([[px, py], [px + (y < 0 ? 2 : y > 0 ? -2 : 0), LOSY + 6]], '#ff5a5a');
      else if (cov.man && id.startsWith('CB')) { c.fillStyle = '#ff9de0'; c.fillRect(px, py + 2, 1, 4); }
    }
  }
}

// ---------------- global click delegation ----------------
document.addEventListener('change', ev => {
  if (ev.target.id === 'tbTeam') { Hub.tb = { tid: +ev.target.value, myP: (Hub.tb || {}).myP || [], myK: (Hub.tb || {}).myK || [], thP: [], thK: [] }; Hub.render(); }
});
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, d = el.dataset;
  SFX.init(); SFX.click();
  switch (act) {
    case 'franchise': showTeamPick(); break;
    case 'continue': continueFranchise(); break;
    case 'exhibition': showExhibition(); break;
    case 'help': showHelp(); break;
    case 'music': MUSIC.setOn(!MUSIC.on); break;
    case 'saves': savesModal(); break;
    case 'slotNew': window._newSlot = +d.n; closeModal(); showTeamPick(true); break;
    case 'slotPlay': playSlot(+d.n); break;
    case 'slotBak': askYes(`Restore slot ${d.n} to its backup from last week? Progress since then is lost.`, () => playSlot(+d.n, true)); break;
    case 'slotExport': exportModal(+d.n); break;
    case 'slotImport': importModal(+d.n); break;
    case 'slotDel': askYes(`Delete the franchise in slot ${d.n} and its backup? This can't be undone. Export it first if you might want it back.`, () => { deleteSlot(+d.n); $('#btnContinue').style.display = hasSave() ? '' : 'none'; savesModal(); }); break;
    case 'saveDl': { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('#saveCode').value], { type: 'text/plain' })); a.download = d.f; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast('Download started. If nothing downloads, use COPY CODE instead.'); break; }
    case 'saveCopy': { const ta = $('#saveCode'); ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(() => toast('Save code copied.')).catch(() => { try { document.execCommand('copy'); toast('Save code copied.'); } catch (e) { toast('Select the code and copy it by hand.', true); } }); break; }
    case 'saveImp': { const code = $('#saveCode').value.trim(), msg = $('#impMsg'); if (!code) { msg.textContent = 'Choose a file or paste a code first.'; msg.className = 'ngmsg neg'; break; }
      importSave(code, +d.n).then(L => { toast(`Imported ${L.teams[L.user].city} ${L.teams[L.user].name} (${L.season}) into slot ${d.n}.`); $('#btnContinue').style.display = ''; savesModal(); })
        .catch(e => { msg.textContent = 'That isn\'t a valid save: ' + e.message; msg.className = 'ngmsg neg'; }); break; }
    case 'toTitle': closeModal(); showTitle(); break;
    case 'closeModal': closeModal(); break;
    case 'exStart': exStart(); break;
    case 'pickTeam': pickTeam(+d.id); break;
    case 'startFranchise': startFranchise(+d.id); break;
    case 'tab': Hub.tab = d.tab; closeModal(); Hub.render(); break;
    case 'posFilter': Hub.posFilter = d.pos; Hub.render(); break;
    case 'faFilter': Hub.faFilter = d.pos; Hub.render(); break;
    case 'player': playerModal(+d.id); break;
    case 'spUp': { const f = findPlayer(+d.id); if (f && spendSP(f.p, d.k)) { saveLeague(); SFX.init(); SFX.tone(660 + f.p.a[d.k] * 4, 0.06, 'square', 0.03); } playerModal(+d.id); Hub.render(); break; }
    case 'spAuto': { const f = findPlayer(+d.id); if (f) { autoSpendSP(f.p); saveLeague(); } playerModal(+d.id); Hub.render(); break; }
    case 'toPS': { const t = userTeam(), f = findPlayer(+d.id); if (!f) break; const err = sendToPS(t, f.p); if (err) { toast(err, true); break; } saveLeague(); closeModal(); Hub.render(); toast(`${f.p.fn} ${f.p.ln} sent to the practice squad.`); break; }
    case 'fromPS': { const t = userTeam(), f = findPlayer(+d.id); if (!f) break; const err = promoteFromPS(t, f.p); if (err) { toast(err, true); break; } saveLeague(); closeModal(); Hub.render(); toast(`${f.p.fn} ${f.p.ln} promoted to the active roster.`); break; }
    case 'trTab': Hub.trTab = d.k; Hub.posFilter = 'ALL'; Hub.render(); break;
    case 'trMine': Hub.trMine = d.v === '1'; Hub.render(); break;
    case 'trStatus': { const f = findPlayer(+d.id); if (!f) break; const p = f.p; if (tradeIneligible(p)) { toast(tradeIneligible(p), true); break; }
      p.tradeStatus = p.tradeStatus === d.s ? undefined : d.s;
      if (p.tradeStatus === 'block') { ensureTradeMarket(); const L = LEAGUE; if (tradeWindowOpen() && !L.incoming.some(o => o.pid === p.id)) for (const o of tradeOffers(p).slice(0, rint(0, 2))) L.incoming.push({ pid: p.id, tid: o.tid, qid: o.qid, block: true }); const n = L.incoming.filter(o => o.pid === p.id).length; toast(`${p.fn} ${p.ln} is on the trade block.${n ? ` ${n} team${n === 1 ? '' : 's'} already called!` : ' Offers arrive each week.'}`); }
      else if (p.tradeStatus === 'untouchable') { LEAGUE.incoming = (LEAGUE.incoming || []).filter(o => o.pid !== p.id); toast(`${p.fn} ${p.ln} is untouchable.`); }
      else LEAGUE.incoming = (LEAGUE.incoming || []).filter(o => o.pid !== p.id || !o.block);
      saveLeague(); if ($('#modal').classList.contains('on')) playerModal(p.id); Hub.render(); break; }
    case 'trDecline': LEAGUE.incoming = (LEAGUE.incoming || []).filter(o => !(o.pid === +d.id && o.tid === +d.tid)); saveLeague(); Hub.render(); break;
    case 'propose': Hub.tb = { tid: +d.tid, myP: [], myK: [], thP: [+d.qid], thK: [] }; Hub.tab = 'trade'; Hub.trTab = 'build'; closeModal(); Hub.render(); break;
    case 'tbTog': { const B = Hub.tb, arr = B[d.side], v = d.side.endsWith('K') ? d.id : +d.id; const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); Hub.render(); break; }
    case 'tbPos': Hub.tbPos = d.pos; Hub.render(); break;
    case 'tbClear': Hub.tb = { tid: Hub.tb.tid, myP: [], myK: [], thP: [], thK: [] }; Hub.render(); break;
    case 'tbSend': { const L = LEAGUE, B = Hub.tb, me = userTeam(), t = L.teams[B.tid];
      const myP = me.roster.filter(p => B.myP.includes(p.id)), thP = t.roster.filter(p => B.thP.includes(p.id)), myK = L.picks.filter(k => B.myK.includes(k.id) && k.own === me.id), thK = L.picks.filter(k => B.thK.includes(k.id) && k.own === t.id);
      askYes(`Propose this trade to ${t.city}?`, () => { const r = userProposePackage(t.id, myP, myK, thP, thK); if (r.ok) { Hub.tb = { tid: t.id, myP: [], myK: [], thP: [], thK: [] }; saveLeague(); SFX.init(); SFX.td(); toast('Trade accepted!'); } else toast(r.err || `${t.abbr} turned it down. Add more value.`, true); Hub.tab = 'trade'; Hub.render(); });
      break; }
    case 'incAccept': { const L = LEAGUE, o = (L.incoming || [])[+d.i]; if (!o) break; const me = userTeam(), t = L.teams[o.tid], p = me.roster.find(x => x.id === o.pid);
      const q = o.qid != null ? t.roster.find(x => x.id === o.qid) : null, ks = (o.kids || []).map(id => L.picks.find(k => k.id === id && k.own === t.id)).filter(Boolean);
      if (!p || (!q && !ks.length)) { toast('That offer is no longer available.', true); break; }
      askYes(`Trade ${p.fn} ${p.ln} to ${t.abbr} for ${q ? q.fn + ' ' + q.ln : ks.map(pickLabel).join(' + ')}?`, () => { const err = pkgProblem(me, [p], [], t, q ? [q] : [], ks); if (err) { toast(err, true); Hub.render(); return; } doPackage(me, [p], [], t, q ? [q] : [], ks); L.incoming = L.incoming.filter(x => x.pid !== p.id); saveLeague(); SFX.init(); SFX.td(); toast('Trade complete!'); Hub.render(); });
      break; }
    case 'proposeDo': { const f = findPlayer(+d.id); if (!f) break; const t = LEAGUE.teams[+d.tid], q = t.roster.find(x => x.id === +d.qid);
      askYes(`Trade ${f.p.fn} ${f.p.ln} to ${t.abbr} for ${q ? q.fn + ' ' + q.ln : 'their player'}?`, () => { const r = userProposeTrade(f.p, +d.tid, +d.qid); if (r.ok) { saveLeague(); SFX.init(); SFX.td(); toast('Trade complete!'); } else toast(r.err || `${t.abbr} turned it down.`, true); Hub.render(); });
      break; }
    case 'devAll': { const r = autoDevelopTeam(userTeam(), false); saveLeague(); Hub.render(); if (r.pts) { SFX.init(); SFX.td(); toast(`Auto-developed ${r.players} player${r.players === 1 ? '' : 's'} with ${r.pts} skill points.`); } else toast('No points could be spent.', true); break; }
    case 'devAuto': { const f = findPlayer(+d.id); if (f) { const b = f.p.sp; f.p.lastAuto = autoSpendSP(f.p); saveLeague(); toast(`${f.p.fn} ${f.p.ln}: spent ${b - f.p.sp} SP · OVR ${f.p.ovr}`); } Hub.render(); break; }
    case 'devWeekly': { const t = userTeam(); t.autoDev = !t.autoDev; if (t.autoDev) autoDevelopTeam(t, false); saveLeague(); Hub.render(); toast(t.autoDev ? 'Auto-develop is on: points are spent every week.' : 'Auto-develop is off.'); break; }
    case 'devFlag': { const f = findPlayer(+d.id); if (f) { f.p.autoDev = !f.p.autoDev; if (f.p.autoDev && f.p.sp) f.p.lastAuto = autoSpendSP(f.p); saveLeague(); } Hub.render(); break; }
    case 'devSP': Hub.devSP = !Hub.devSP; Hub.render(); break;
    case 'withdraw': { const p = LEAGUE.fa.find(x => x.id === +d.id); if (p) { p.userBid = null; saveLeague(); } closeModal(); Hub.render(); toast('Offer withdrawn.'); break; }
    case 'signPS': { const t = userTeam(), p = LEAGUE.fa.find(x => x.id === +d.id); if (!p) break; const err = signToPS(t, p); if (err) { toast(err, true); break; } saveLeague(); closeModal(); Hub.render(); toast(`${p.fn} ${p.ln} signed to the practice squad.`); break; }
    case 'negotiate': negotiate(+d.id, d.kind); break;
    case 'submitOffer': submitOffer(+d.id, d.kind); break;
    case 'release': {
      const f = findPlayer(+d.id); if (!f) break;
      askYes(`Release ${f.p.fn} ${f.p.ln}? Dead money: ${money(f.p.contract.gtd + (f.p.ext ? f.p.ext.gtd : 0))}`, () => { releasePlayer(userTeam(), f.p); saveLeague(); closeModal(); Hub.render(); });
      break;
    }
    case 'yes': { const fn = window._pendingYes; window._pendingYes = null; closeModal(); if (fn) fn(); break; }
    case 'fireCoach': fireCoach(d.role); break;
    case 'hireCoach': hireCoach(+d.id); break;
    case 'setOff': userTeam().offPB = d.pb; saveLeague(); Hub.render(); break;
    case 'setDef': userTeam().defPB = d.pb; saveLeague(); Hub.render(); break;
    case 'playGame': playFranchiseGame(); break;
    case 'simGame': simFranchiseGame(); break;
    case 'toFA': rolloverSeason(); Hub.tab = 'scout'; Hub.scStar = false; Hub.render(); toast('Welcome to the Draft! 7 rounds — you pick when on the clock.'); break;
    case 'scFilter': Hub.scFilter = d.pos; Hub.render(); break;
    case 'scSort': Hub.scSort = d.s; Hub.render(); break;
    case 'scStar': Hub.scStar = !Hub.scStar; Hub.render(); break;
    case 'scAll': Hub.scAll = true; Hub.render(); break;
    case 'scStarP': { const p = LEAGUE.draftClass.find(x => x.id === +d.id); if (p) { p.sc.star = !p.sc.star; saveLeague(); } Hub.render(); break; }
    case 'scout': { const err = scoutProspect(+d.id); if (err) toast(err, true); Hub.render(); break; }
    case 'prospect': prospectModal(+d.id); break;
    case 'draftPick': {
      const p = LEAGUE.draftClass.find(x => x.id === +d.id);
      if (p && userDraftPick(p.id)) { SFX.init(); SFX.cheer(); toast(`You drafted ${p.pos} ${p.fn} ${p.ln}!`); }
      closeModal(); Hub.render(); if (LEAGUE.phase === 'fa') { Hub.tab = 'home'; Hub.render(); toast('Draft complete! Free agency is open.'); }
      break;
    }
    case 'simDraft': simDraft(false); Hub.render(); if (LEAGUE.phase === 'fa') { Hub.tab = 'home'; Hub.render(); } break;
    case 'autoDraft': simDraft(true); Hub.tab = 'home'; Hub.render(); toast('Draft complete! Free agency is open.'); break;
    case 'confirmNew': closeModal(); showTeamPick(true); break;
    case 'faDay': aiFreeAgencyDay(); Hub.render(); break;
    case 'startSeason': {
      const t = userTeam();
      if (t.roster.length > ROSTER_MAX) { toast(`Cut your roster to ${ROSTER_MAX} first (${t.roster.length}).`, true); break; }
      if (capSpace(t) < 0) { toast('You are over the salary cap. Release players first.', true); break; }
      for (const r of ['HC', 'OC', 'DC', 'ST']) if (!t.coaches[r]) { toast(`Hire a ${COACH_ROLES[r]} before the season.`, true); Hub.tab = 'front'; Hub.render(); return; }
      startNewSeason(); Hub.render(); break;
    }
    case 'saveExit': saveLeague(); showTitle(); break;
    case 'callPlay': {
      const us = userSide(), user = M.T[us];
      const onOff = M.poss === us;
      const play = onOff ? OFF_PLAYBOOKS[user.offPB].plays[+d.i] : DEF_PLAYBOOKS[user.defPB].plays[+d.i];
      callPlay(play); break;
    }
    case 'callSpecial': callPlay(d.s); break;
    case 'fourthGo': M.fourthGo = true; GameUI.showPlaycall(); break;
    case 'subOut': case 'subIn': {
      const u = M.T[userSide()]; let p = null;
      for (const pos in u.Lfull) { p = u.Lfull[pos].find(x => x.id === +d.id); if (p) break; }
      if (!p) break;
      if (d.act === 'subOut') { subOut(u, p, 3); toast(`${p.pos} ${pname(p)} heads to the sideline for 3 snaps`); }
      else { delete u.sub[p.id]; toast(`${p.pos} ${pname(p)} is back in`); }
      GameUI.showPlaycall(); break;
    }
    case 'meet': meetPlayer(+d.id); break;
    case 'tradeLook': tradeLook(+d.id); break;
    case 'tradeDo': {
      const f = findPlayer(+d.id); if (!f) break;
      askYes(`Trade ${f.p.fn} ${f.p.ln}?`, () => { if (executeTrade(f.p, +d.tid, +d.qid)) { saveLeague(); toast('Trade complete!'); } else toast('Trade fell through', true); Hub.render(); });
      break;
    }
    case 'promise': promisePlayer(+d.id); break;
    case 'persuade': persuadePlayer(+d.id); break;
    case 'denyTrade': {
      const f = findPlayer(+d.id); if (!f || !f.p.tradeReq) break;
      f.p.tradeReq.denied = true; f.p.mor = Math.max(0, f.p.mor - 8); saveLeague(); closeModal(); Hub.render();
      toast(`${f.p.fn} ${f.p.ln} will report, but he isn't happy about it.`, true); break;
    }
    case 'flt': { const f = Hub.flt[Hub.tab] || (Hub.flt[Hub.tab] = {}); f[d.f] = d.v; Hub.render(); break; }
    case 'sort': { const k = Hub.tab; const s = Hub.sorts[k] || (Hub.sorts[k] = { by: 'ovr', dir: -1 }); if (s.by === d.k) s.dir *= -1; else { s.by = d.k; s.dir = d.k === 'name' || d.k === 'pos' ? 1 : -1; } Hub.render(); break; }
    case 'timeout': if (callTimeout()) { GameUI.showPlaycall(); toast('Timeout — clock stopped'); } break;
    // two-minute drill
    case 'hurry': setHurry(!M.hurry); GameUI.showPlaycall(); toast(M.hurry ? 'Hurry-up offense: quick snaps, less clock off between plays' : 'Back to a normal huddle'); break;
    case 'noHuddle': if (M.lastOp) { GameUI.hidePlaycall(); callPlay(M.lastOp); } break;
    case 'spike': doSpike(); break;
    case 'kneel': doKneel(); break;
    // pre-snap tools
    case 'psMode': GameUI.psMode = d.m || ''; GameUI.presnap(); el.blur(); break;
    case 'psAud': psAudible(+d.i); el.blur(); break;
    case 'psFlip': psFlip(); el.blur(); break;
    case 'psMotion': psMotion(); el.blur(); break;
    case 'psHot': psHot(+d.n, d.r); el.blur(); break;
    case 'psShift': if (psActive()) psShift(+d.d); el.blur(); break;
    case 'psPress': if (psActive()) { psPress(); GameUI.presnap(); } el.blur(); break;
    case 'psSpy': if (psActive()) { psSpy(); GameUI.presnap(); } el.blur(); break;
    case 'psBox': if (psActive()) { psBox(); GameUI.presnap(); } el.blur(); break;
    // settings
    case 'settings': settingsModal(); break;
    case 'gset': {
      let v = d.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (v !== '' && !isNaN(+v)) v = +v;
      GSET[d.k] = v; saveGset(); settingsModal(); break;
    }
    case 'toIR': case 'fromIR': {
      const f = findPlayer(+d.id); if (!f) break;
      const err = act === 'toIR' ? placeOnIR(f.t, f.p) : activateIR(f.t, f.p);
      if (err) { toast(err, true); break; }
      saveLeague(); closeModal(); Hub.render(); toast(act === 'toIR' ? 'Placed on injured reserve' : 'Activated to the 53-man roster'); break;
    }
    case 'buyUp': { const err = buyUpgrade(d.k); if (err) toast(err, true); else { saveLeague(); toast('Upgrade complete!'); } Hub.render(); break; }
    case 'tix': setTicketPrice(userTeam().biz.price + +d.d); saveLeague(); Hub.render(); break;
    case 'histTab': Hub.histTab = d.t; Hub.render(); break;
    case 'histGo': closeModal(); Hub.histTab = d.t; Hub.tab = 'history'; Hub.render(); break;
    case 'retireNum': { const err = retireNumber(+d.id); if (err) toast(err, true); else { saveLeague(); toast('Number retired'); } Hub.render(); break; }
    case 'takeJob': takeJob(+d.tid); closeModal(); saveLeague(); Hub.tab = 'home'; Hub.render(); toast('Welcome to your new team!'); break;
    case 'penAcc': resolvePenalty(true); break;
    case 'penDec': resolvePenalty(false); break;
    case 'goPat': GameUI.hidePlaycall(); startKick('pat'); break;
    case 'go2': startTwoPt(userSide()); break;
    case 'onside': onsideKick(); break;
    case 'regKick': GameUI.hidePlaycall(); startKick('kickoff'); break;
    case 'half2': GameUI.hidePlaycall(); kickoffTo(other(M.recvFirst)); break;
    case 'boxScore': {
      if (M && M._loop) { if (!['final', 'halftime', 'decide', 'playcall'].includes(M.phase) && !M.paused) { M.paused = true; GameUI.pause(true); } boxScoreModal(makeBox()); }
      else if (window.LEAGUE && LEAGUE.lastBox) boxScoreModal(LEAGUE.lastBox);
      break;
    }
    case 'boxTab': boxScoreModal(window._box, d.t); break;
    case 'replayTog': { try { localStorage.setItem('pixelGridiron.replay', replaysOn() ? 'off' : 'on'); } catch (e) { } GameUI.pause(true); break; }
    case 'resume': M.paused = false; GameUI.pause(false); break;
    case 'simToEnd': simToEnd(); break;
    case 'quitGame': stopMatch(); showTitle(); break;
    case 'finishGame': {
      $('#final').classList.remove('on');
      if (!M || M.finished) break;
      M.finished = true;
      stopMatch();
      const res = { home: M.score.home, away: M.score.away, stats: M.stats, injuries: M.injList, box: makeBox() };
      if (M.opts.onEnd) M.opts.onEnd(res); else showTitle();
      break;
    }
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal').classList.contains('on')) closeModal(); });

// Paint the title as soon as the DOM is parsed. js/loader.js then injects the
// feature tier (which patches the engine in place); FEATURES_READY gates every
// mode, so nothing can start against a half-patched build.
function bootGame() {
  buildTextures();
  showTitle();
  try { window.dispatchEvent(new Event('pixboot')); } catch (e) { }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootGame, { once: true });
else bootGame();
