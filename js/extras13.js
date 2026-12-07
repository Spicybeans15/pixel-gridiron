// ===================== extras13: sponsorships and TV deals =====================
// Two sponsor slots (sportswear, fast food) and a TV deal, signed and built up like stadium upgrades.
// Every sponsor's logo is painted on the field; level 1 adds posters on the ad wall, level 2 banners in the
// stands, level 3 makes the field logo big. CPU teams sign deals too. They pay team funds every week, make
// free agents and trade partners friendlier, and the TV partner's logo rides on the score bug in your games.
// Franchise games break for commercials at timeouts and quarter breaks.
'use strict';

const X13_SLOTS = {
  wear: { n: 'SPORTSWEAR SPONSOR', cost: [6, 14, 26], pay: 0.4, lvl: ['POSTERS', 'BANNERS', 'BIG FIELD LOGO'] },
  food: { n: 'FAST FOOD SPONSOR', cost: [6, 14, 26], pay: 0.35, lvl: ['POSTERS', 'BANNERS', 'BIG FIELD LOGO'] },
  tv: { n: 'TV DEAL', cost: [10, 24, 42], pay: 0.7, lvl: ['LOCAL', 'REGIONAL', 'NATIONAL'] },
};
// perk: cash = pays 30% more · appeal = free agents and trade partners like you more · fans = fans happier
const X13_BRANDS = {
  stryde: { s: 'wear', n: 'STRYDE', logo: 'STRYDE', c1: '#111111', c2: '#ff3b3b', perk: 'appeal', d: 'Star athletes want to wear it: free agents like you more.' },
  ironclad: { s: 'wear', n: 'IRONCLAD ATHLETIC', logo: 'IRONCLAD', c1: '#2b2f3a', c2: '#c8ccd6', perk: 'cash', d: 'Deepest pockets: pays 30% more.' },
  volta: { s: 'wear', n: 'VOLTA SPORT', logo: 'VOLTA', c1: '#0c7cff', c2: '#ffffff', perk: 'fans', d: 'Free gear giveaways: fans are happier.' },
  blaze: { s: 'food', n: 'BLAZE BURGER', logo: 'BLAZE BURGER', c1: '#d62828', c2: '#ffd000', perk: 'cash', d: 'Every stadium combo meal pays: 30% more.' },
  cluck: { s: 'food', n: 'CLUCK SHACK', logo: 'CLUCK SHACK', c1: '#ffcc33', c2: '#7a2e00', perk: 'fans', d: 'Free wings after every home win: fans are happier.' },
  taco: { s: 'food', n: 'TACO TWISTER', logo: 'TACO TWISTER', c1: '#2a9d4b', c2: '#ffe066', perk: 'appeal', d: 'Players love the catering: free agents like you more.' },
  gridcast: { s: 'tv', n: 'GRIDCAST', logo: 'GRIDCAST', c1: '#1b1464', c2: '#38e1ff', perk: 'cash', d: 'Biggest rights fee: pays 30% more.' },
  ace: { s: 'tv', n: 'ACE SPORTS TV', logo: 'ACE TV', c1: '#ffffff', c2: '#e4002b', perk: 'appeal', d: 'Prime-time exposure: free agents and trade partners like you more.' },
  zone1: { s: 'tv', n: 'ZONE 1 SPORTS', logo: 'ZONE 1', c1: '#ff7a00', c2: '#111111', perk: 'fans', d: 'Every game on free TV: fans are happier.' },
};
function x13U() { return window.LEAGUE && LEAGUE.teams ? userTeam() : null; }
// your team keeps its deals with its business books; CPU teams keep theirs on the team
function x13Deals(t, make) {
  if (!t) return null;
  if (t.biz) return t.biz.x13 || (make ? (t.biz.x13 = {}) : null);
  return t.x13 || (make ? (t.x13 = {}) : null);
}
const X13_SLOGAN = {
  stryde: 'MOVE FIRST. FINISH FIRST.', ironclad: 'BUILT FOR THE TRENCHES.', volta: 'FEEL THE CHARGE.',
  blaze: 'FLAME GRILLED. GAME READY.', cluck: 'WINGS FOR THE WIN.', taco: 'TWIST UP GAME DAY.',
  gridcast: 'EVERY SNAP. EVERY WEEK.', ace: 'THE ACE OF GAME DAY.', zone1: 'FREE TV. ZERO MISSES.',
};
function x13Deal(t, s) { const D = x13Deals(t); return D && D[s] && D[s].lv ? D[s] : null; }
function x13Brand(t, s) { const d = x13Deal(t, s); return d ? X13_BRANDS[d.b] : null; }
function x13Levels(t, perk) { const D = x13Deals(t); if (!D) return 0; let n = 0; for (const s in D) { const d = D[s]; if (d && d.lv && (!perk || X13_BRANDS[d.b].perk === perk)) n += d.lv; } return n; }
function x13Weekly(t) {
  const D = x13Deals(t); if (!D) return 0; let v = 0;
  for (const s in X13_SLOTS) { const d = D[s]; if (!d || !d.lv) continue; v += X13_SLOTS[s].pay * d.lv * (X13_BRANDS[d.b].perk === 'cash' ? 1.3 : 1) * (0.85 + (t.fans || 50) * 0.003); }
  return round2(v);
}
// appeal: every deal level helps, appeal brands count double
function x13Appeal(t) { return x13Levels(t) + x13Levels(t, 'appeal'); }

// ---------- signing and building ----------
function x13Sign(s, b) {
  const u = x13U(), S = X13_SLOTS[s], B = X13_BRANDS[b]; if (!u || !S || !B || B.s !== s) return;
  const D = x13Deals(u, true); if (D[s] && D[s].lv) return toast('You already have a deal in that slot.', true);
  if (u.biz.cash < S.cost[0]) return toast(`Not enough team funds (${money(u.biz.cash)} of ${money(S.cost[0])}).`, true);
  u.biz.cash = round2(u.biz.cash - S.cost[0]);
  D[s] = { b, lv: 1, since: LEAGUE.season };
  if (B.perk === 'fans') u.fans = clamp((u.fans || 50) + 2, 0, 100);
  LEAGUE.news.unshift(`${u.abbr} signed a ${s === 'tv' ? 'TV deal with ' + B.n : 'sponsorship with ' + B.n}. ${s === 'tv' ? 'Games air on ' + B.n + ' starting this week.' : 'Look for ' + B.n + ' posters around the stadium.'}`);
  try { SFX.init(); SFX.td(); } catch (e) { }
  try { saveLeague(); } catch (e) { }
  Hub.render();
}
function x13Up(s) {
  const u = x13U(), S = X13_SLOTS[s], d = x13Deal(u, s); if (!d) return;
  if (d.lv >= S.cost.length) return toast('Already maxed.');
  const c = S.cost[d.lv]; if (u.biz.cash < c) return toast(`Not enough team funds (${money(u.biz.cash)} of ${money(c)}).`, true);
  u.biz.cash = round2(u.biz.cash - c); d.lv++;
  const B = X13_BRANDS[d.b];
  if (B.perk === 'fans') u.fans = clamp((u.fans || 50) + 2, 0, 100);
  LEAGUE.news.unshift(`${u.abbr} expanded the ${B.n} ${s === 'tv' ? 'TV deal to ' + S.lvl[d.lv - 1].toLowerCase() + ' coverage' : 'sponsorship: ' + S.lvl[d.lv - 1].toLowerCase() + ' are going up'}.`);
  try { SFX.init(); SFX.td(); } catch (e) { }
  try { saveLeague(); } catch (e) { }
  Hub.render();
}
function x13End(s, ok) {
  const u = x13U(), d = x13Deal(u, s); if (!d) return;
  if (!ok) return askYes(`End the ${X13_BRANDS[d.b].n} deal? The signage comes down and the money you spent on it is gone.`, () => x13End(s, true));
  x13Deals(u)[s] = null; LEAGUE.news.unshift(`${u.abbr} ended their deal with ${X13_BRANDS[d.b].n}.`);
  try { saveLeague(); } catch (e) { }
  Hub.render();
}

// ---------- money, fans, free agents, trades ----------
const _x13WB = weeklyBusiness;
weeklyBusiness = function () {
  _x13WB.apply(this, arguments);
  try {
    const u = x13U(), v = x13Weekly(u);
    if (v > 0) { u.biz.cash = round2(u.biz.cash + v); u.biz.x13rev = round2((u.biz.x13rev || 0) + v); }
    const f = x13Levels(u, 'fans'); if (f) u.fans = clamp(u.fans + (rnd() < f * 0.12 ? 1 : 0), 0, 100);
    x13CpuWeek();
  } catch (e) { console.warn(e); }
};

// ---------- CPU teams sign and grow deals too ----------
// Popular teams (more fans) land deals sooner and grow them faster.
function x13CpuDeal(t, seed) {
  const D = x13Deals(t, true), f = (t.fans == null ? 50 : t.fans) / 100;
  let news = null;
  for (const s in X13_SLOTS) {
    const d = D[s];
    if (!d || !d.lv) {
      if (rnd() < (seed ? 0.3 + f * 0.45 : 0.05 + f * 0.08)) {
        const ks = Object.keys(X13_BRANDS).filter(k => X13_BRANDS[k].s === s), b = ks[Math.floor(rnd() * ks.length)];
        D[s] = { b, lv: seed ? Math.min(3, 1 + (rnd() < f * 0.7 ? 1 : 0) + (rnd() < f * 0.25 ? 1 : 0)) : 1, since: LEAGUE.season };
        if (!seed) news = `${t.abbr} signed ${s === 'tv' ? 'a TV deal with ' : 'a sponsorship with '}${X13_BRANDS[b].n}.`;
      }
    } else if (!seed && d.lv < 3 && rnd() < 0.025 + f * 0.04) d.lv++;
  }
  return news;
}
function x13CpuSeed() {
  const L = window.LEAGUE; if (!L || !L.teams || L.x13seed) return;
  L.x13seed = 1;
  for (const t of L.teams) if (t.id !== L.user) x13CpuDeal(t, true);
}
function x13CpuWeek() {
  const L = window.LEAGUE; if (!L || !L.teams) return;
  x13CpuSeed();
  let shown = 0;
  for (const t of L.teams) {
    if (t.id === L.user) continue;
    const n = x13CpuDeal(t, false);
    if (n && shown < 1) { L.news.unshift(n); shown++; }
  }
}
const _x13HubRender = Hub.render;
Hub.render = function () { try { x13CpuSeed(); } catch (e) { } return _x13HubRender.apply(this, arguments); };
const _x13Appeal = faAppealBonus;
faAppealBonus = function (t) { return _x13Appeal.apply(this, arguments) + x13Appeal(t) * 0.006; };
const _x13Read = aiTradeRead;
aiTradeRead = function (t, theirs, mine) {
  let v = _x13Read.apply(this, arguments);
  try { const u = x13U(); if (u && mine && u.roster.includes(mine)) v += Math.min(2.5, x13Appeal(u) * 0.2); } catch (e) { }
  return v;
};
// players traded to you arrive happier when the team has big partners
const _x13Swap = swapPlayers;
swapPlayers = function (ta, p, tb, q) {
  const r = _x13Swap.apply(this, arguments);
  try { const u = x13U(), a = x13Appeal(u); if (a && u) { const inc = ta === u ? q : tb === u ? p : null; if (inc) inc.mor = clamp(inc.mor + Math.min(8, a), 0, 100); } } catch (e) { }
  return r;
};

// ---------- the OWNER page panel ----------
function x13Panel() {
  const u = x13U(); if (!u || !u.biz) return '';
  const D = x13Deals(u), wk = x13Weekly(u), ap = x13Appeal(u);
  const pk = { cash: '+30% PAY', appeal: 'FA & TRADE APPEAL', fans: 'HAPPIER FANS' };
  const chip = B => `<span class="x13logo" style="background:${B.c1};color:${B.c2};border-color:${B.c2}">${esc(B.logo)}</span>`;
  const rows = Object.entries(X13_SLOTS).map(([s, S]) => {
    const d = x13Deal(u, s);
    if (!d) {
      const offers = Object.entries(X13_BRANDS).filter(([, B]) => B.s === s).map(([k, B]) => `<div class="x13offer">${chip(B)}<small><b>${pk[B.perk]}</b> · ${esc(B.d)}</small><button class="btn xs" data-act="x13Sign" data-s="${s}" data-b="${k}" ${u.biz.cash < S.cost[0] ? 'disabled' : ''}>SIGN ${money(S.cost[0])}</button></div>`).join('');
      return `<div class="x13slot"><b>${S.n}</b> <small class="muted">· pays about ${money(S.pay)}/week per level · pick one</small>${offers}</div>`;
    }
    const B = X13_BRANDS[d.b], max = d.lv >= S.cost.length, c = S.cost[d.lv];
    return `<div class="x13slot"><div class="upg"><div><b>${S.n}</b> ${chip(B)} <span class="lvl">${S.cost.map((_, i) => `<i class="${i < d.lv ? 'on' : ''}"></i>`).join('')}</span>
      <small>${S.lvl.slice(0, d.lv).join(' · ')} · <b>${pk[B.perk]}</b>${max ? '' : ` · next: ${S.lvl[d.lv].toLowerCase()}`}</small></div>
      <span><button class="btn xs" data-act="x13Up" data-s="${s}" ${max || u.biz.cash < c ? 'disabled' : ''}>${max ? 'MAXED' : 'EXPAND ' + money(c)}</button> <button class="btn xs" data-act="x13End" data-s="${s}" title="End the deal">✕</button></span></div></div>`;
  }).join('');
  // around the league: how many rival teams carry each brand
  const cnt = {}; let tv = 0;
  for (const t of LEAGUE.teams) { if (t === u) continue; const T = x13Deals(t); if (!T) continue; for (const s in T) if (T[s] && T[s].lv) { cnt[T[s].b] = (cnt[T[s].b] || 0) + 1; if (s === 'tv') tv++; } }
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${esc(X13_BRANDS[k].n)} (${n})`).join(' · ');
  return `<div class="panel x13panel"><h3>SPONSORS & TV</h3>
    <p class="small">Income <b class="pos">${money(wk)}/week</b> · this season ${money(u.biz.x13rev || 0)} · appeal to free agents and trade partners <b>+${ap}</b></p>
    ${rows}
    ${top ? `<p class="small">Around the league: ${tv} other teams have a TV deal. Biggest brands: ${top}.</p>` : ''}
    <p class="small muted">Sponsors pay team funds every week, more with happier fans. Every sponsor's logo is painted on your field; each level adds more: posters on the wall, banners in the stands, then a big field logo. Your TV partner's logo shows on the score bug in your games, and your sponsors run the commercials at timeouts and quarter breaks. Every level makes players more willing to sign with you or be traded to you.</p></div>`;
}
const _x13Owner = Hub.r_owner;
Hub.r_owner = function () {
  let h = _x13Owner.apply(this, arguments);
  try {
    const p = x13Panel(), i = h.indexOf('<div class="panel"><h3>STADIUM UPGRADES</h3>');
    if (p) h = i >= 0 ? h.slice(0, i) + p + h.slice(i) : h + p;
  } catch (e) { console.warn(e); }
  return h;
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const d = b.dataset, acts = { x13Sign: () => x13Sign(d.s, d.b), x13Up: () => x13Up(d.s), x13End: () => x13End(d.s) };
  if (acts[d.act]) { ev.stopPropagation(); ev.preventDefault(); try { SFX.init(); SFX.click(); } catch (e) { } acts[d.act](); }
}, true);

// ---------- in the stadium ----------
function x13Logo(ctx, B, cx, y, h, minW, s) {
  s = s || 1;
  const w = Math.max(minW || 0, textWidth(B.logo, s) + 6 * s);
  const x = Math.round(cx - w / 2); y = Math.round(y);
  ctx.fillStyle = B.c2; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = B.c1; ctx.fillRect(x, y, w, h);
  drawText(ctx, B.logo, x + Math.round(w / 2), y + Math.round((h - 5 * s) / 2), s, B.c2, 'center');
}
// level 1 posters: the dark ad-wall panels carry your sponsors
const _x13Wall = drawAdWall;
drawAdWall = function (ctx, y, camX, home, away) {
  _x13Wall.apply(this, arguments);
  try {
    if (!home || !x13Deals(home)) return;
    const Bs = ['wear', 'food', 'tv'].map(s => x13Brand(home, s)).filter(Boolean); if (!Bs.length) return;
    const segW = 15, s0 = Math.floor((camX - 20) / segW);
    for (let s = s0; s < s0 + 7; s++) {
      if (((s % 3) + 3) % 3 !== 1) continue;
      const B = Bs[((s % Bs.length) + Bs.length) % Bs.length], X = sx(s * segW, camX), W = segW * YDX;
      ctx.fillStyle = B.c1; ctx.fillRect(X + 1, y, W - 1, WALL_H);
      ctx.fillStyle = B.c2; ctx.fillRect(X + 1, y, W - 1, 1);
      drawText(ctx, B.logo, X + W / 2, y + 1, 1, B.c2, 'center');
    }
  } catch (e) { }
};
const _x13Field = drawField;
drawField = function (ctx, camX, offT, defT, t, opts) {
  try { // the ribbon board thanks your sponsors
    const h = opts && opts.home, D = h && x13Deals(h);
    if (D) { const Bs = ['tv', 'wear', 'food'].map(s => x13Brand(h, s)).filter(Boolean); if (Bs.length) opts.ribbon = (opts.ribbon || (h.abbr + ' FOOTBALL    +    ')) + 'PRESENTED BY ' + Bs.map(B => B.n).join('  +  ') + '    +    '; }
  } catch (e) { }
  _x13Field.apply(this, arguments);
  try {
    const home = opts && opts.home; if (!home || !x13Deals(home)) return;
    const lv2 = ['wear', 'food', 'tv'].map(s => x13Deal(home, s)).filter(d => d && d.lv >= 2).map(d => X13_BRANDS[d.b]);
    const FT = sy(0), standTop = FT - SIDE_TOP - WALL_H - STAND_H;
    // level 2 banners hanging off the lower-bowl railing, moving with the crowd
    if (lv2.length && standTop + STAND_H > 0 && standTop < VIEW_H) {
      const par = 0.7, sp = 150, o = camX * YDX * par;
      for (let i = Math.floor(o / sp) - 1; i < Math.floor(o / sp) + VIEW_W / sp + 2; i++) {
        const B = lv2[((i % lv2.length) + lv2.length) % lv2.length], X = Math.round(i * sp - o + 40), y = standTop + STAND_H - 14;
        x13Logo(ctx, B, X, y, 9, 56);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(X - 28, y + 10, 57, 1);
      }
    }
    // every sponsor's logo is painted on the turf around the 25s, near both sidelines; level 3 paints it big
    const all = ['wear', 'food', 'tv'].map(s => x13Deal(home, s)).filter(Boolean);
    if (all.length) {
      const spots = [[25, 0.8], [75, 0.8], [25, 0.2], [75, 0.2]];
      ctx.globalAlpha = 0.78;
      spots.forEach(([yd, fy], i) => {
        const X = sx(yd, camX); if (X < -90 || X > VIEW_W + 90) return;
        const d = all[i % all.length], B = X13_BRANDS[d.b], big = d.lv >= 3, h = big ? 15 : 9;
        x13Logo(ctx, B, X, sy(FIELD_W * fy) - h / 2, h, big ? 80 : 52, big ? 2 : 1);
      });
      ctx.globalAlpha = 1;
    }
  } catch (e) { }
};
// the TV partner's logo on the score bug, in games your team plays
const _x13Bug = drawScoreBug;
drawScoreBug = function (ctx) {
  _x13Bug.apply(this, arguments);
  try {
    if (!M || M.phase === 'final' || M.replay || M.phase === 'halftime' || M.x12photo || !M.opts.franchise) return;
    const u = x13U(); if (!u || (M.T.home.team !== u && M.T.away.team !== u)) return;
    const B = x13Brand(u, 'tv'); if (!B) return;
    const wk = M.wx && M.wx.k !== 'clear' && typeof WX !== 'undefined' && WX[M.wx.k] ? String(WX[M.wx.k].n).toUpperCase() : '';
    const wind = M.wx && M.wx.wind >= 8 ? 'WIND ' + Math.round(M.wx.wind) : '';
    const wxW = (wk || wind) ? Math.max(textWidth(wk, 1), textWidth(wind, 1)) + 9 : 0;
    const x = 4 + 178 + wxW + 2, y = VIEW_H - 21, w = textWidth(B.logo, 1) + 8;
    ctx.fillStyle = B.c2; ctx.fillRect(x, y, w, 17);
    ctx.fillStyle = B.c1; ctx.fillRect(x + 1, y + 1, w - 2, 15);
    drawText(ctx, B.logo, x + w / 2, y + 3, 1, B.c2, 'center');
    drawText(ctx, x13Deal(u, 'tv').lv >= 3 ? 'LIVE' : 'HD', x + w / 2, y + 10, 1, B.c2, 'center');
  } catch (e) { }
};

// ---------- commercial breaks: every timeout and quarter break in franchise games ----------
// The camera glides up to the stands and the sponsor signage, a commercial from one of the team's
// sponsors plays, then the camera comes back down. Space, Enter or a tap skips the commercial.
for (const k in X13_BRANDS) X13_BRANDS[k].k = k;
if (GSET.x13ads == null) GSET.x13ads = 1;
SETTING_ROWS.push(['x13ads', 'COMMERCIAL BREAKS', [[1, 'ON'], [0, 'OFF']], 'Franchise games cut to a sponsor commercial at timeouts and quarter breaks. Space or a tap skips one.']);
try { X3_FREE.push('x13ads'); } catch (e) { }
const X13_PAN = 2.4, X13_AD = 6, X13_BACK = 1.1;
function x13AdsOn() { return GSET.x13ads !== 0 && M && M.opts && M.opts.franchise && !M.replay && !M.x5two && !M.x12photo && M.phase !== 'final'; }
function x13List(t) { return t && x13Deals(t) ? ['tv', 'wear', 'food'].map(s => x13Brand(t, s)).filter(Boolean) : []; }
function x13Break(kind, label, team) {
  if (!M || M.x13ad || !x13AdsOn()) return false;
  const H = M.T.home.team, A = M.T.away.team, pri = team || H;
  let list = x13List(pri); if (!list.length) list = x13List(pri === H ? A : H);
  M.x13n = (M.x13n || 0) + 1;
  const B = list.length ? list[M.x13n % list.length] : null;
  const pcEl = document.getElementById('pc'), pc = !!(pcEl && pcEl.classList.contains('on'));
  if (pc) GameUI.hidePlaycall();
  M.x13ad = { k: kind, label, B, team: B ? (x13List(pri).includes(B) ? pri : (pri === H ? A : H)) : pri, t: 0, cam: { x: M.camX, y: M.camY, z: M.zoom || 1 }, pc };
  if (kind === 'q') M.banner = { text: '', sub: '', dur: 1e9, t: 0, x13: true }; // holds the rest of the banner queue
  return true;
}
function x13BreakEnd() {
  const A = M && M.x13ad; if (!A) return;
  M.camX = A.cam.x; M.camY = A.cam.y; M.zoom = A.cam.z;
  M.x13ad = null;
  if (M.banner && M.banner.x13) M.banner.dur = 0;
  if (A.pc && M.phase === 'playcall') try { GameUI.showPlaycall(); } catch (e) { }
}
function x13Skip() { const A = M && M.x13ad; if (A && A.t < X13_PAN + X13_AD) A.t = X13_PAN + X13_AD; }
// timeouts (yours) and the end of Q1, the half and Q3
const _x13TO = callTimeout;
callTimeout = function () {
  const r = _x13TO.apply(this, arguments);
  try { if (r) x13Break('to', 'TIMEOUT ' + M.T[userSide()].team.abbr, M.T[userSide()].team); } catch (e) { }
  return r;
};
const _x13QB = queueBanner;
queueBanner = function (text) {
  const r = _x13QB.apply(this, arguments);
  try { if (text && /^(END OF Q1|END OF Q3|HALFTIME)$/.test(text) && x13AdsOn()) _x13QB(null, null, 0, null, () => x13Break('q', text)); } catch (e) { }
  return r;
};
const _x13PC = GameUI.showPlaycall;
GameUI.showPlaycall = function () { if (M && M.x13ad) { M.x13ad.pc = true; return; } return _x13PC.apply(this, arguments); };
const _x13Update = update;
update = function () { if (M && M.x13ad) return; return _x13Update.apply(this, arguments); };
window.addEventListener('keydown', e => {
  if (!M || !M.x13ad || M.paused) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); x13Skip(); }
}, true);
document.addEventListener('pointerdown', e => {
  if (M && M.x13ad && !M.paused && e.target && e.target.id === 'cv') { e.stopImmediatePropagation(); e.preventDefault(); x13Skip(); }
}, true);

// pixel art for the commercials
const X13_ART = {
  shoe: ['aaaa............', 'aaaaa...........', 'aaaaaa.b.b......', 'aaaaaaaaaaaa....', 'abbbbbbbbbbbaa..', 'aaaaaaaaaaaaaaaa', 'wwwwwwwwwwwwwwww', '.kk.kk.kk.kk.kk.'],
  burger: ['...yyyyyy...', '.yysyyyysyy.', 'yyyyyysyyyyy', 'gggggggggggg', 'cccccccccccc', 'mmmmmmmmmmmm', '.mmmmmmmmmm.', 'yyyyyyyyyyyy', '.yyyyyyyyyy.'],
  wing: ['...OOOO.....', '..OOOOOOO...', '.OOOoOOOOo..', '.OoOOOOoOO..', '.OOOOoOOOO..', '..OOOOOOO...', '....oOO.....', '.....ww.....', '....wwww....'],
  taco: ['..g.r.g.r.g...', '.gmgmrgmgmrg..', 'yyggmmrrmmggyy', 'yYyyyyyyyyyyYy', '.yYyyyyyyyyYy.', '..yYyyyyyyYy..', '....yyyyyy....'],
  tv: ['....a......a....', '.....a....a.....', '......a..a......', 'kkkkkkkkkkkkkkkk', 'kssssssssssssssk', 'kssssssssssssssk', 'kssssssssssssssk', 'kssssssssssssssk', 'kssssssssssssssk', 'kssssssssssssssk', 'kkkkkkkkkkkkkkkk', '..kk........kk..'],
  ball: ['..bbbb..', '.bbbbbb.', 'bbwbwbwb', '.bbbbbb.', '..bbbb..'],
};
function x13Spr(ctx, rows, pal, x, y, k) {
  x = Math.round(x); y = Math.round(y);
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
    const ch = rows[r][c]; if (ch === '.' || !pal[ch]) continue;
    ctx.fillStyle = pal[ch]; ctx.fillRect(x + c * k, y + r * k, k, k);
  }
}
const x13Ease = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
function x13DrawAd(ctx, B, t, A) {
  const W = VIEW_W, H = VIEW_H, team = A.team;
  const c1 = B ? B.c1 : '#120e22', c2 = B ? B.c2 : '#ffd000', dark = lum(c1) > 0.55;
  ctx.fillStyle = c1; ctx.fillRect(0, 0, W, H);
  // drifting stripes
  ctx.save(); ctx.globalAlpha = 0.13; ctx.fillStyle = c2;
  const off = (t * 36) % 48;
  for (let x = -H - 48 + off; x < W + 48; x += 48) { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); ctx.lineTo(x + H + 16, 0); ctx.lineTo(x + 16, H); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  const tx = dark ? '#111111' : '#ffffff';
  if (!B) { // the league's own promo when nobody has a sponsor
    const k = x13Ease(t / 0.7);
    x13Spr(ctx, X13_ART.ball, { b: '#7a3e12', w: '#ffffff' }, 240 - 32 + (1 - k) * -260, 70 + Math.sin(t * 6) * 4, 8);
    drawText(ctx, 'PIXEL GRIDIRON', W / 2, 140, 4, '#ffd000', 'center', '#000');
    if (t > 1) drawText(ctx, 'EVERY SNAP COUNTS.', W / 2, 172, 2, '#ffffff', 'center', '#000');
  } else {
    const art = B.s === 'tv' ? 'tv' : B.s === 'wear' ? 'shoe' : B.k === 'cluck' ? 'wing' : B.k === 'taco' ? 'taco' : 'burger';
    const rows = X13_ART[art], k = art === 'tv' ? 8 : art === 'shoe' ? 9 : 10;
    const aw = rows[0].length * k, ah = rows.length * k, cx = 128, cy = 128;
    let x = cx - aw / 2, y = cy - ah / 2;
    const pal = { a: c2, b: lum(c2) > 0.55 ? '#111111' : '#ffffff', w: '#f4f4f4', k: '#2a2a33', y: '#e8a33c', s: '#fff3c4', g: '#4caf50', c: '#ffd000', m: '#6b3a1f', o: '#b8621a', O: '#e89a3c', r: '#e23b3b', Y: '#c98a22' };
    if (art === 'shoe') { // slides in with speed lines, then taps the ground
      const k2 = x13Ease(t / 0.6); x = -aw + (x + aw) * k2; y += k2 >= 1 ? -Math.abs(Math.sin(t * 5)) * 6 : 0;
      if (k2 < 1 || Math.sin(t * 5) > 0.6) { ctx.fillStyle = tx; for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(x - 30 - i * 10), Math.round(y + 12 + i * 12), 22, 2); }
    } else if (art === 'tv') { pal.a = '#9a9aa6'; pal.s = Math.floor(t * 12) % 7 === 0 && t < 1 ? '#c8c8d0' : '#0a0a14'; }
    else { // food drops in and bounces
      const d = clamp(t / 0.55, 0, 1); y = -ah + (y + ah) * d * d; if (d >= 1) y -= Math.abs(Math.sin((t - 0.55) * 6)) * 8 * Math.max(0, 1 - (t - 0.55) / 2);
      if (t > 1) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 3; i++) { const sy0 = y - 10 - ((t * 20 + i * 9) % 26); ctx.fillRect(Math.round(x + aw * (0.3 + i * 0.2)), Math.round(sy0), 2, 6); } }
    }
    x13Spr(ctx, rows, pal, x, y, k);
    if (art === 'tv' && t >= 0.5) { // the network's logo on the screen, a little football crossing it
      drawText(ctx, B.logo, Math.round(x + aw / 2), Math.round(y + 4 * k + 4), textWidth(B.logo, 2) < 14 * k - 8 ? 2 : 1, B.c2 === '#111111' ? '#ff7a00' : B.c2, 'center');
      const bx = x + k + ((t * 60) % (13 * k)); x13Spr(ctx, X13_ART.ball, { b: '#7a3e12', w: '#ffffff' }, bx, y + 7 * k + 2, 2);
    }
    // the words
    const R = 352, big = textWidth(B.logo, 4) <= 220 ? 4 : 3, ks = x13Ease((t - 0.3) / 0.5);
    if (t > 0.3) drawText(ctx, B.logo, Math.round(R + (1 - ks) * 260), 78, big, c2, 'center');
    if (t > 1.1) { const sl = X13_SLOGAN[B.k] || ''; drawText(ctx, sl, R, 118, textWidth(sl, 2) <= 236 ? 2 : 1, tx, 'center'); }
    if (t > 2) {
      const who = ('OFFICIAL ' + (B.s === 'tv' ? 'TV HOME' : B.s === 'wear' ? 'GEAR' : 'GAME DAY EATS') + ' OF THE').toUpperCase();
      drawText(ctx, who, R, 148, 1, tx, 'center');
      drawText(ctx, String(team.name || team.abbr).toUpperCase(), R, 158, 2, c2, 'center');
    }
    if (t > 3.2 && B.s === 'food') drawText(ctx, 'TRY THE GAME DAY COMBO', R, 190, 1, tx, 'center');
    if (t > 3.2 && B.s === 'wear') drawText(ctx, 'NEW COLORS IN STORES NOW', R, 190, 1, tx, 'center');
    if (t > 3.2 && B.s === 'tv') drawText(ctx, 'ALL GAMES  ALL SEASON', R, 190, 1, tx, 'center');
  }
  // chrome: commercial tag, skip hint and the time left
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(6, 6, 74, 11);
  drawText(ctx, 'COMMERCIAL', 10, 9, 1, '#ffd000', 'left');
  drawText(ctx, 'SPACE / TAP: SKIP', W - 8, H - 14, 1, tx, 'right');
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, H - 3, W, 3);
  ctx.fillStyle = c2; ctx.fillRect(0, H - 3, Math.round(W * clamp(t / X13_AD, 0, 1)), 3);
}
function x13LowerThird(ctx, a, b, B) {
  const y = VIEW_H - 60; // sits above the score bug
  ctx.fillStyle = 'rgba(6,5,16,0.86)'; ctx.fillRect(0, y, VIEW_W, 30);
  ctx.fillStyle = B ? B.c2 : '#ffd000'; ctx.fillRect(0, y, VIEW_W, 1);
  drawText(ctx, a, 10, y + 5, 2, '#ffffff', 'left', '#000');
  if (b) drawText(ctx, b, 10, y + 19, 1, '#cfcfe0', 'left');
  if (B) { const w = textWidth(B.logo, 1) + 10; ctx.fillStyle = B.c1; ctx.fillRect(VIEW_W - w - 8, y + 9, w, 11); ctx.fillStyle = B.c2; ctx.fillRect(VIEW_W - w - 8, y + 9, w, 1); drawText(ctx, B.logo, VIEW_W - 8 - w / 2, y + 12, 1, B.c2, 'center'); }
}
const _x13RM = renderMatch;
renderMatch = function (ctx) {
  const A = M && M.x13ad;
  if (!A) return _x13RM.apply(this, arguments);
  if (!M.paused) { const dt = Math.min(0.1, M._rdt || 1 / 60); A.t += dt; M.time += dt; } // the crowd keeps moving
  const T = A.t, END = X13_PAN + X13_AD + X13_BACK;
  if (T >= END) { x13BreakEnd(); return _x13RM.apply(this, arguments); }
  // the camera rises to the stands and glides along the sponsor signage, and comes back after the ad
  const k = T < X13_PAN ? x13Ease(T / X13_PAN) : T < X13_PAN + X13_AD ? 1 : 1 - x13Ease((T - X13_PAN - X13_AD) / X13_BACK);
  M.camY = A.cam.y * (1 - k); M.zoom = A.cam.z + (1 - A.cam.z) * k;
  M.camX = A.cam.x + k * 10;
  const r = _x13RM.apply(this, arguments);
  try {
    if (T < X13_PAN) x13LowerThird(ctx, A.label, A.B ? 'THIS BREAK IS BROUGHT TO YOU BY ' + A.B.n : 'WE WILL BE RIGHT BACK', A.B);
    else if (T < X13_PAN + X13_AD) x13DrawAd(ctx, A.B, T - X13_PAN, A);
    else x13LowerThird(ctx, 'BACK TO THE GAME', `${M.T.away.team.abbr} ${M.score.away}  -  ${M.T.home.team.abbr} ${M.score.home}`, null);
    if (M.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); drawText(ctx, 'PAUSED', VIEW_W / 2, VIEW_H / 2 - 12, 5, '#fff', 'center', '#000'); }
  } catch (e) { console.warn(e); }
  return r;
};

// ---------- CPU teams use supermax contracts too ----------
// CPU stars get the same position-based incentives your players do. Hit every one and the CPU team
// decides after the playoffs: pay him (if the cap allows and he's worth it) or say no, and a snubbed
// star may demand a trade and land on the trade block.
function x13CpuIncSweep() {
  const L = window.LEAGUE; if (!L || !L.teams || typeof x7AttachInc !== 'function') return;
  const key = L.season + ':' + L.phase; if (L.x13incK === key) return; L.x13incK = key;
  for (const t of L.teams) {
    if (t.id === L.user) continue;
    for (const p of t.roster.concat(psOf(t), t.ir || [])) {
      const c = p.contract;
      if (!c || c.inc || c.smaxed || c.yrs < 1 || p.ovr < 75 || (p.rookie && p.exp === 0)) continue;
      x7AttachInc(p, c);
    }
  }
}
// new deals CPU teams sign come with incentives, like yours
const _x13Sign2 = signPlayer;
signPlayer = function (t, p, contract) {
  const r = _x13Sign2.apply(this, arguments);
  try { const L = window.LEAGUE; if (L && t && t.id !== L.user && contract && !(p.rookie && p.exp === 0)) x7AttachInc(p, contract); } catch (e) { }
  return r;
};
function x13CpuEvalInc() {
  const L = window.LEAGUE; if (!L || !L.teams) return;
  const signed = [], snub = [];
  for (const t of L.teams) {
    if (t.id === L.user) continue;
    for (const p of t.roster.concat(psOf(t), t.ir || [])) {
      const c = p.contract; if (!c || !c.inc || c.smaxed || c.incEv === L.season) continue;
      c.incEv = L.season;
      const r = x7IncRes(p, c); if (!r.length || !r.every(x => x.ok)) continue;
      ensureMor(p);
      const amt = c.smax, now = p.ext ? p.ext.sal : (c.yrs > 1 ? c.sal : 0);
      const fits = nextYearCommit(t, amt) - now <= capFor(L.season + 1);
      const worth = p.age <= 31 || p.ovr >= 82;
      if (fits && worth && rnd() < 0.85) {
        const x = makeContract(amt, 5, 0.8); x.smaxed = true;
        p.ext = x; p.noNeg = false; p.mor = Math.min(100, p.mor + 25);
        if (p.tradeReq && p.tradeReq.kind === 'money') delete p.tradeReq;
        signed.push(p); L.news.unshift(`${t.abbr} gave ${p.pos} ${p.fn} ${p.ln} a SUPERMAX after he hit every incentive: 5 yrs, ${money(amt)}/yr.`);
      } else {
        p.mor = Math.max(0, p.mor - 28);
        if (!p.tradeReq && rnd() < 0.45) {
          p.tradeReq = { reason: 'They promised me a supermax if I hit my numbers. I did.', kind: 'money', season: L.season, week: L.week };
          t.block = [...new Set([p.id].concat(t.block || []))].slice(0, 4);
          L.news.unshift(`${t.abbr} ${p.pos} ${p.fn} ${p.ln} demands a trade after the team refused his earned SUPERMAX (${money(amt)}/yr).`);
        } else L.news.unshift(`${t.abbr} said no to ${p.pos} ${p.fn} ${p.ln}'s earned SUPERMAX (${money(amt)}/yr). He is not happy.`);
        snub.push(p);
      }
    }
  }
  return { signed, snub };
}
const _x13Adv = advancePlayoffRound;
advancePlayoffRound = function () {
  const L = window.LEAGUE, before = L && L.phase;
  const r = _x13Adv.apply(this, arguments);
  try { if (before === 'playoffs' && L.phase === 'resign') x13CpuEvalInc(); } catch (e) { console.warn(e); }
  return r;
};
const _x13HubRender2 = Hub.render;
Hub.render = function () { try { x13CpuIncSweep(); } catch (e) { } return _x13HubRender2.apply(this, arguments); };
// CPU players' cards show their incentives and supermax too
const _x13PM = playerModal;
playerModal = function (id) {
  _x13PM.apply(this, arguments);
  try {
    const f = findPlayer(id); if (!f || !f.t || f.t.id === LEAGUE.user) return;
    const c = f.p.contract, top = $('#modal .pm-top');
    if (top && c && (c.inc || c.smaxed || (f.p.ext && f.p.ext.smaxed))) top.insertAdjacentHTML('afterend', x7IncHtml(f.p));
  } catch (e) { }
};

// ---------- help, tips, style ----------
TIPS.push('TIP: Sign sponsors and a TV deal on the OWNER page. They pay every week and help you land free agents and trades.',
  'TIP: CPU stars earn supermax deals too. When a team refuses one, the player may demand a trade. Watch the trade block.');
const _x13Help = showHelp;
showHelp = function () {
  _x13Help.apply(this, arguments);
  try { const h = $('#modal .help'); if (h) h.insertAdjacentHTML('beforeend', `<h3>SPONSORS & TV DEALS</h3><p>On the <b>OWNER</b> page, sign a <b>sportswear</b> sponsor, a <b>fast food</b> sponsor and a <b>TV deal</b>, then expand them like stadium upgrades. Each pays team funds every week (more with happier fans). Every sponsor's logo is painted on the field. Level 1 adds posters on the ad wall, level 2 hangs banners in the stands, level 3 paints the field logo big, and your TV partner's logo shows on the score bug. CPU teams sign their own deals, so every stadium looks different. In franchise games, timeouts and quarter breaks cut to a <b>commercial</b> from one of the team's sponsors (Space or a tap skips it; turn them off in SETTINGS). Every level makes free agents ask for less and trade partners more willing to deal with you. Each brand has a perk: more money, more appeal to players, or happier fans.</p>`); } catch (e) { }
};
(function () {
  const css = `
  .x13panel .x13slot{border-top:1px solid #2a2650;padding:6px 0}
  .x13offer{display:flex;align-items:center;gap:8px;margin:4px 0}.x13offer small{flex:1}
  .x13logo{display:inline-block;padding:2px 6px;border:2px solid;font-size:10px;letter-spacing:1px;white-space:nowrap}
  `;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();
