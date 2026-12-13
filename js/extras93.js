// =====================================================================
// extras93 (v1.52) - calendar skins, alternate uniforms, Guardian Caps
// - NFL cause weeks drive field stencils, sideline ribbons and a banner:
//   Crucial Catch, Salute to Service, My Cause My Cleats, Inspire Change
// - alternate / throwback uniforms up to four games a year
// - Guardian Caps: padded helmet shells for pro practices and early games
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// settings
// ---------------------------------------------------------------------
if (GSET.x93cause == null) GSET.x93cause = 'auto';
if (GSET.x93alt == null) GSET.x93alt = true;
if (GSET.x93caps == null) GSET.x93caps = true;
SETTING_ROWS.push(['x93cause', 'CAUSE WEEK SKINS', [
  ['auto', 'AUTO (CALENDAR)'],
  ['catch', 'CRUCIAL CATCH'],
  ['salute', 'SALUTE TO SERVICE'],
  ['cleats', 'MY CAUSE MY CLEATS'],
  ['inspire', 'INSPIRE CHANGE'],
  ['off', 'OFF'],
], 'NFL cause weeks repaint the field: pink ribbons in October, military camouflage in November, custom cleats in December and Inspire Change in January. AUTO follows the real calendar; pick one to wear it all season.']);
SETTING_ROWS.push(['x93alt', 'ALTERNATE UNIFORMS', [[true, 'ON'], [false, 'OFF']], 'Wear color rush or throwback kits for up to four games a year: college weeks 3, 7 and 11 plus the bowl game, and pro throwbacks during My Cause My Cleats week. A uniform you pick yourself in the pregame screen always wins.']);
SETTING_ROWS.push(['x93caps', 'GUARDIAN CAPS', [[true, 'ON'], [false, 'OFF']], 'Pro teams wear padded Guardian Caps over their helmets, painted to match the team shell. College teams never wear them in games.']);

// ---------------------------------------------------------------------
// cause weeks
// ---------------------------------------------------------------------
const X93_CAUSES = {
  catch: { n: 'CRUCIAL CATCH', sub: 'BREAST CANCER AWARENESS', c1: '#ff2e88', c2: '#7a1f5e', stencil: 'CRUCIAL CATCH' },
  salute: { n: 'SALUTE TO SERVICE', sub: 'HONORING THOSE WHO SERVE', c1: '#6b7f3a', c2: '#39421f', stencil: 'SALUTE TO SERVICE' },
  cleats: { n: 'MY CAUSE MY CLEATS', sub: 'PLAYERS WEAR WHAT THEY BELIEVE IN', c1: '#ffd000', c2: '#7a5f00', stencil: 'MY CAUSE MY CLEATS' },
  inspire: { n: 'INSPIRE CHANGE', sub: 'SOCIAL JUSTICE AWARENESS', c1: '#2b6cff', c2: '#173c8c', stencil: 'INSPIRE CHANGE' },
};
// which real-world cause week is it right now? (the game has no calendar of
// its own, so the host calendar picks the palette)
function x93Calendar() {
  const d = new Date(), m = d.getMonth() + 1, day = d.getDate();
  if (m === 1) return 'inspire';
  if (m === 10 && day >= 7) return 'catch';
  if (m === 11) return 'salute';
  if (m === 12 && day <= 14) return 'cleats';
  return null;
}
function x93Cause() {
  const s = GSET.x93cause;
  if (s === 'off') return null;
  if (s && s !== 'auto' && X93_CAUSES[s]) return s;
  return x93Calendar();
}
function x93CauseName() { const k = x93Cause(); return k ? X93_CAUSES[k].n : null; }

// ---------------------------------------------------------------------
// alternate uniforms
// college: weeks 3, 7 and 11 plus every postseason game
// pro: throwbacks during My Cause My Cleats week (the real NFL throwback slot)
// an explicit pregame kit choice (extras3) still overrides us downstream
// ---------------------------------------------------------------------
function x93KitFor(opts) {
  if (!GSET.x93alt) return null;
  if (opts && opts.x30) {
    let W = null;
    try { W = window.X30UI && X30UI.W; } catch (e) { }
    if (!W) return null;
    if (W.phase === 'regular') return (W.week === 3 || W.week === 7 || W.week === 11) ? 'throwback' : null;
    if (W.phase === 'ccg' || W.phase === 'post' || W.phase === 'final') return 'throwback';
    return null;
  }
  return x93Cause() === 'cleats' ? 'throwback' : null;
}
function x93KitName(k) { return k === 'throwback' ? 'THROWBACK' : k === 'alt' ? 'COLOR RUSH' : k === 'home' ? 'HOME' : k === 'away' ? 'AWAY' : null; }

// ---------------------------------------------------------------------
// Guardian Caps: padded shells painted to match the team helmet
// ---------------------------------------------------------------------
function x93Shade(hex, f) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return hex;
  const n = parseInt(m[1], 16), r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
const _x93Uniform = uniform;
uniform = function (team, home) {
  const u = _x93Uniform.apply(this, arguments);
  try {
    if (window._x93capsOn && u && u.helmet) {
      const cap = { helmet: u.helmet, stripe: u.stripe, jersey: u.jersey, trim: u.trim, pants: u.pants, sock: u.sock, glove: u.glove };
      // padded shell painted in a darker team shade, pale padding stripe
      cap.helmet = x93Shade(u.helmet, 0.62);
      cap.stripe = '#cfd5de';
      return cap;
    }
  } catch (e) { console.warn('x93 caps', e); }
  return u;
};

// ---------------------------------------------------------------------
// match start: cause, kits, caps banner
// ---------------------------------------------------------------------
const _x93Start = startMatch;
startMatch = function (opts) {
  // kits must be merged before extras.js / extras3 read opts.kits
  try {
    const kit = x93KitFor(opts);
    if (kit && opts && (GSET.kit == null || GSET.kit === 'auto')) {
      const side = opts.userSide === 'away' ? 'away' : 'home';
      opts.kits = Object.assign({}, opts.kits);
      if (!opts.kits[side]) opts.kits[side] = kit;
    }
  } catch (e) { console.warn('x93 kits', e); }
  // caps only in pro games (never college, never practice)
  window._x93capsOn = !!(GSET.x93caps && opts && !opts.x30 && !opts.practice);
  let ret;
  try { ret = _x93Start.apply(this, arguments); }
  finally { window._x93capsOn = false; }
  try {
    const ck = x93Cause();
    if (ck && M) {
      M.x93cause = ck;
      const c = X93_CAUSES[ck];
      queueBanner(c.n, c.sub, 3, c.c1);
      if (ck === 'cleats') SFX.swell && SFX.swell(0.8, 2);
    }
  } catch (e) { console.warn('x93 start', e); }
  return ret;
};

// ---------------------------------------------------------------------
// field paint
// ---------------------------------------------------------------------
const _x93Cam = camPost;
camPost = function (ctx) {
  try { x93Draw(ctx); } catch (e) { console.warn('x93 draw', e); }
  return _x93Cam.apply(this, arguments);
};
function x93Draw(ctx) {
  if (!M || !M.x93cause) return;
  const c = X93_CAUSES[M.x93cause]; if (!c) return;
  const top = sy(0), bot = sy(FIELD_W);
  if (bot < -4 || top > VIEW_H + 4) return;
  // painted band along the near sideline
  ctx.fillStyle = c.c2; ctx.fillRect(0, bot - 4, VIEW_W, 2);
  ctx.fillStyle = c.c1; ctx.fillRect(0, bot - 2, VIEW_W, 2);
  // ribbon markers along the far sideline
  for (let x = 10; x <= 110; x += 20) {
    const X = sx(x, M.camX);
    if (X < -8 || X > VIEW_W + 8) continue;
    ctx.fillStyle = c.c1; ctx.fillRect(X - 4, top - 3, 8, 2);
    ctx.fillStyle = c.c2; ctx.fillRect(X - 2, top - 2, 4, 1);
  }
  // big midfield stencils, low alpha so the play stays readable
  ctx.save(); ctx.globalAlpha = 0.15;
  for (const x of [20, 50, 80]) {
    const X = sx(x, M.camX);
    if (X < -70 || X > VIEW_W + 70) continue;
    drawText(ctx, c.stencil, X, sy(FIELD_W / 2) - 3, 2, '#ffffff', 'center');
  }
  ctx.restore();
}

// ---------------------------------------------------------------------
// the college game card tells you what the team is wearing
// ---------------------------------------------------------------------
const _x93Card = x30GameCard;
x30GameCard = function (W, g) {
  let h = _x93Card.apply(this, arguments);
  try {
    if (!h || !W || W.phase !== 'regular') return h;
    const k = W.week === 3 || W.week === 7 || W.week === 11 ? 'throwback' : null;
    if (!k) return h;
    const line = `<div class="small x93uni"><b class="y">UNIFORMS:</b> ${x93KitName(k)} — the alternates come out under the lights</div>`;
    h = h.replace('<div class="center">', line + '<div class="center">');
  } catch (e) { console.warn('x93 card', e); }
  return h;
};

// ---------------------------------------------------------------------
// css
// ---------------------------------------------------------------------
try {
  const st = document.createElement('style');
  st.textContent = '.x93uni{color:#9fd8ff;margin:3px 0}';
  document.head.appendChild(st);
} catch (e) { }
