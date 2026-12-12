// =====================================================================
// extras78 (v1.30) Career Mode: only the coach makes substitutions
// - the REST / PUT IN buttons leave the play-call energy panel in career games
// - before each snap the coach rests tired starters (never your own athlete)
//   and puts them back once they've caught their breath
// =====================================================================
'use strict';
function x78Career() { return !!(M && M.opts && M.opts.x30 && typeof X30UI !== 'undefined' && X30UI.mode === 'career' && window.X31C && (M.x77pid || M.opts.lockPid)); }
// the coach's substitutions for your team
function x78CoachSubs() {
  if (!x78Career() || !M.T) return 0;
  const u = M.T[userSide()], subs = [];
  if (!u || !u.Lfull) return 0;
  for (const pos in STARTERS) {
    const all = u.Lfull[pos] || [], n = STARTERS[pos] || 1;
    for (const p of all.slice(0, n)) {
      if (p.x31me || u.sub[p.id] || (M.inj && M.inj[p.id])) continue;
      // only if there's a fresh backup to bring in
      const fresh = all.slice(n).some(b => !u.sub[b.id] && !(M.inj && M.inj[b.id]) && energy(b) >= 70);
      if (energy(p) < 55 && fresh) { subOut(u, p, 3); subs.push(p); }
    }
  }
  if (subs.length) M.alerts.push({ txt: `COACH SUBS: ${subs.slice(0, 2).map(p => p.pos + ' ' + pname(p)).join(', ')}${subs.length > 2 ? ` +${subs.length - 2} MORE` : ''} TAKE A BREATHER`, good: true });
  return subs.length;
}
const _x78ToPlay = toPlaycall;
toPlaycall = function () {
  try {
    if (x78Career()) {
      x78CoachSubs();
      // the coach handles tired legs, so no "sub him out" nags
      if (M.alerts) M.alerts = M.alerts.filter(a => !/sub him out/i.test(a.txt || ''));
    }
  } catch (e) { console.warn('x78 subs', e); }
  return _x78ToPlay.apply(this, arguments);
};
if (typeof GameUI !== 'undefined') {
  const _x78Call = GameUI.showPlaycall;
  GameUI.showPlaycall = function () {
    const r = _x78Call.apply(this, arguments);
    try {
      if (x78Career()) {
        const u = M.T[userSide()];
        document.querySelectorAll('#pc [data-act="subOut"], #pc [data-act="subIn"]').forEach(b => {
          const out = u.sub[b.dataset.id];
          b.outerHTML = `<small class="muted">${out ? `RESTING · ${out}` : "COACH'S CALL"}</small>`;
        });
      }
    } catch (e) { }
    return r;
  };
}
