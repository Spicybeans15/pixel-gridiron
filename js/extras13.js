// ===================== extras13: sponsorships and TV deals =====================
// Two sponsor slots (sportswear, fast food) and a TV deal, signed and built up like stadium upgrades.
// Level 1 puts posters on the ad wall, level 2 hangs banners in the stands, level 3 paints logos on the field.
// They pay team funds every week, make free agents and trade partners friendlier, and the TV partner's
// logo rides on the score bug in your games.
'use strict';

const X13_SLOTS = {
  wear: { n: 'SPORTSWEAR SPONSOR', cost: [6, 14, 26], pay: 0.4, lvl: ['POSTERS', 'BANNERS', 'FIELD LOGOS'] },
  food: { n: 'FAST FOOD SPONSOR', cost: [6, 14, 26], pay: 0.35, lvl: ['POSTERS', 'BANNERS', 'FIELD LOGOS'] },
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
function x13Deals(t, make) { if (!t || !t.biz) return null; return t.biz.x13 || (make ? (t.biz.x13 = {}) : null); }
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
  } catch (e) { console.warn(e); }
};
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
  return `<div class="panel x13panel"><h3>SPONSORS & TV</h3>
    <p class="small">Income <b class="pos">${money(wk)}/week</b> · this season ${money(u.biz.x13rev || 0)} · appeal to free agents and trade partners <b>+${ap}</b></p>
    ${rows}
    <p class="small muted">Sponsors pay team funds every week, more with happier fans. Each level puts more of them in your stadium: posters on the wall, banners in the stands, then logos on the field. Your TV partner's logo shows on the score bug in your games. Every level makes players more willing to sign with you or be traded to you.</p></div>`;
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
function x13Logo(ctx, B, cx, y, h, minW) {
  const w = Math.max(minW || 0, textWidth(B.logo, 1) + 6);
  const x = Math.round(cx - w / 2);
  ctx.fillStyle = B.c2; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = B.c1; ctx.fillRect(x, y, w, h);
  drawText(ctx, B.logo, x + w / 2, y + Math.round((h - 5) / 2), 1, B.c2, 'center');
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
    const lv3 = ['wear', 'food', 'tv'].map(s => x13Deal(home, s)).filter(d => d && d.lv >= 3).map(d => X13_BRANDS[d.b]);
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
    // level 3 logos painted on the field between the 20 and 30 yard lines, both sides of midfield
    if (lv3.length) {
      const spots = [[25, 0], [75, 1]];
      ctx.globalAlpha = 0.8;
      for (const [yd, k] of spots) {
        const X = sx(yd, camX); if (X < -60 || X > VIEW_W + 60) continue;
        const B = lv3[k % lv3.length];
        x13Logo(ctx, B, X, sy(FIELD_W * 0.72), 11, 64);
      }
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

// ---------- help, tips, style ----------
TIPS.push('TIP: Sign sponsors and a TV deal on the OWNER page. They pay every week and help you land free agents and trades.');
const _x13Help = showHelp;
showHelp = function () {
  _x13Help.apply(this, arguments);
  try { const h = $('#modal .help'); if (h) h.insertAdjacentHTML('beforeend', `<h3>SPONSORS & TV DEALS</h3><p>On the <b>OWNER</b> page, sign a <b>sportswear</b> sponsor, a <b>fast food</b> sponsor and a <b>TV deal</b>, then expand them like stadium upgrades. Each pays team funds every week (more with happier fans). Level 1 puts posters on the ad wall, level 2 hangs banners in the stands, level 3 paints logos on the field, and your TV partner's logo shows on the score bug. Every level makes free agents ask for less and trade partners more willing to deal with you. Each brand has a perk: more money, more appeal to players, or happier fans.</p>`); } catch (e) { }
};
(function () {
  const css = `
  .x13panel .x13slot{border-top:1px solid #2a2650;padding:6px 0}
  .x13offer{display:flex;align-items:center;gap:8px;margin:4px 0}.x13offer small{flex:1}
  .x13logo{display:inline-block;padding:2px 6px;border:2px solid;font-size:10px;letter-spacing:1px;white-space:nowrap}
  `;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();
