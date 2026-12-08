// ===================== extras23: the salary cap stays at its set amount =====================
// The cap used to grow 6.5% a season, and every contract is priced off the cap, so salaries inflated too.
// CAP_GROWTH is now 0 (data.js). Saves that already grew are scaled back once: the cap returns to its set
// amount and every contract, dead-money figure and pending offer shrinks by the same ratio, so each team
// keeps the same cap room relative to the cap.
'use strict';
function x23Scale(c, f) {
  if (!c) return;
  const r = v => round2(v * f);
  if (c.sal != null) c.sal = Math.max(MIN_SALARY, r(c.sal));
  if (c.gtd != null) c.gtd = r(c.gtd);
  if (c.aav != null) c.aav = Math.max(MIN_SALARY, r(c.aav));
  if (c.smax != null) c.smax = r(c.smax);
  if (c.x18opt) c.x18opt = r(c.x18opt);
  if (c.x18rs) { c.x18rs.per = r(c.x18rs.per); if (c.x18rs.base != null) c.x18rs.base = r(c.x18rs.base); }
}
function x23CapFix() {
  const L = window.LEAGUE; if (!L || !L.teams || L.x23cap) return;
  L.x23cap = 1;
  const cap = L.cap || CAP_START;
  if (cap <= CAP_START + 0.01) { L.cap = CAP_START; return; }
  const f = CAP_START / cap;
  const fix = p => {
    if (!p) return;
    x23Scale(p.contract, f); x23Scale(p.ext, f); x23Scale(p.userBid, f);
    if (p.bids) for (const b of p.bids) x23Scale(b, f);
    if (p.x18w && p.x18w.c) x23Scale(p.x18w.c, f);
  };
  for (const t of L.teams) {
    for (const p of t.roster.concat(t.ps || [], t.ir || [])) fix(p);
    t.deadCap = round2((t.deadCap || 0) * f);
  }
  for (const p of L.fa || []) fix(p);
  L.cap = CAP_START;
  L.news.unshift(`LEAGUE OFFICE: the salary cap is fixed at ${money(CAP_START)} from now on. Every contract was adjusted to match.`);
  try { saveLeague(); } catch (e) { }
}
const _x23Render = Hub.render;
Hub.render = function () {
  try { x23CapFix(); } catch (e) { console.warn(e); }
  return _x23Render.apply(this, arguments);
};
