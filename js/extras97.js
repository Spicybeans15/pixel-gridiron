// EXTRAS 97 — HOME SCREEN DENSITY
// Reflow the franchise home tab so the next game and its buttons sit at the top
// of the screen and the remaining panels flow into balanced columns instead of
// one long scroll. Everything keeps working through the normal data-act
// handlers; this file only moves the rendered DOM around.
'use strict';

(function () {
  const st = document.createElement('style');
  st.textContent = `
#hubBody .x97top{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:14px;margin-bottom:12px;align-items:start}
#hubBody .x97main,#hubBody .x97side{display:flex;flex-direction:column;gap:12px;min-width:0}
#hubBody .x97top .panel,#hubBody .x97top .x95studio,#hubBody .x97top .x95ag{margin-bottom:0}
#hubBody .x97m{display:flex;gap:14px;align-items:flex-start}
#hubBody .x97m > .x97c{flex:1 1 0;min-width:0}
#hubBody .x97m > .x97c > *{margin:0 0 12px;min-width:0}
#hubBody .x97m .news{max-height:220px;overflow:auto}
#hubBody .x97m .fl-scene{max-height:300px;overflow:hidden}
#hubBody .x97m .x6cal{margin-bottom:0}
#hubBody .x97fold > .x97fx{max-height:132px;overflow:hidden;mask-image:linear-gradient(#000 65%,transparent)}
#hubBody .x97fold.x97open > .x97fx{max-height:none;mask-image:none}
#hubBody .x97fold > .x97more{display:block;width:100%;margin-top:8px}
#hubBody .x97fold.x97open > .x97more{display:none}
@media (max-width:800px){#hubBody .x97top{grid-template-columns:1fr}}
`;
  document.head.appendChild(st);

  function x97Weight(el) {
    try {
      const h = el.querySelector('h3');
      const t = (h ? h.textContent : '').trim().toUpperCase();
      const c = el.className || '';
      const u = typeof userTeam === 'function' ? userTeam() : null;
      const divName = u && typeof CONFS !== 'undefined' ? (CONFS[u.conf] + ' ' + DIVS[u.div]).toUpperCase() : '';
      if (c.indexOf('x95ag') >= 0) return 5;
      if (c.indexOf('fl-opp') >= 0) return 12;
      if (c.indexOf('x6prac') >= 0) return 10;
      if (t.indexOf('CAPTAINS') === 0) return 15;
      if (t.indexOf('LOCKER ROOM') === 0) return 20;
      if (t.indexOf('TEAM RATINGS') === 0) return 25;
      if (divName && t.indexOf(divName) === 0) return 30;
      if (t.indexOf('INJURY') === 0) return 35;
      if (t.indexOf('OWNER') === 0) return 40;
      if (t.indexOf('AROUND THE LEAGUE') === 0) return 45;
      if (t.indexOf('TRAINING CAMP') === 0) return 50;
      if (t.indexOf('TROPHY') === 0) return 55;
      if (c.indexOf('x6feed') >= 0 || t.indexOf('FAN FEED') === 0) return 60;
      if (t.indexOf('LEAGUE NEWS') === 0) return 70;
    } catch (e) { }
    return 65;
  }

  function x97Split(items, n, host) {
    const cols = [];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'x97c';
      host.appendChild(c); // live in the document, so item heights measure correctly
      cols.push(c);
    }
    // measure at their final column width, then place biggest-first so the
    // columns end up close to the same height
    const heights = new Map();
    for (const it of items) { cols[0].appendChild(it); heights.set(it, it.getBoundingClientRect().height + 12); }
    const order = [...items].sort((a, b) => heights.get(b) - heights.get(a) || x97Weight(a) - x97Weight(b));
    const sums = new Array(n).fill(0);
    const bucket = Array.from({ length: n }, () => []);
    for (const it of order) {
      let best = 0;
      for (let i = 1; i < n; i++) if (sums[i] < sums[best]) best = i;
      bucket[best].push(it);
      sums[best] += heights.get(it);
    }
    // keep the priority order inside each column so the actionable panels read first
    for (let i = 0; i < n; i++) {
      bucket[i].sort((a, b) => x97Weight(a) - x97Weight(b));
      for (const it of bucket[i]) cols[i].appendChild(it);
    }
    return cols;
  }

  // On a phone everything is one column, so trim the quiet reference panels to a
  // peekable stub. SHOW ALL expands one in place; a re-render resets them.
  const x97Quiet = /^(INJURY REPORT|OWNER|AROUND THE LEAGUE|TRAINING CAMP|TROPHY|FAN FEED|LEAGUE NEWS|COMING UP|FRONT OFFICE)/;
  function x97Fold(items) {
    for (const it of items) {
      if (!it || it.nodeType !== 1) continue;
      const h = it.querySelector('h3');
      const t = (h ? h.textContent : '').trim().toUpperCase();
      if (!x97Quiet.test(t)) continue;
      if (it.getBoundingClientRect().height <= 240) continue;
      // clip the body only, so the heading and the button stay whole
      const fx = document.createElement('div');
      fx.className = 'x97fx';
      for (const k of [...it.children]) if (k !== h) fx.appendChild(k);
      it.appendChild(fx);
      const b = document.createElement('button');
      b.className = 'btn xs x97more';
      b.setAttribute('data-x97more', '1');
      b.textContent = 'SHOW ALL ▾';
      it.appendChild(b);
      it.classList.add('x97fold');
    }
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-x97more]');
    if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    const p = b.parentElement;
    if (p) p.classList.toggle('x97open');
  }, true);

  function x97Home() {
    if (window._x97off) return; // measurement escape hatch: render the untouched layout
    if (typeof Hub === 'undefined' || !Hub || Hub.tab !== 'home') return;
    const body = document.getElementById('hubBody');
    if (!body) return;
    const g = body.querySelector('.homegrid');
    if (!g || g.dataset.x97) return;
    // only the franchise home has a game card; leave any other layout alone
    const ng = g.querySelector('.nextgame');
    if (!ng) return;
    const direct = cls => { for (const el of body.children) if (el.classList && el.classList.contains(cls)) return el; return null; };
    const opp = direct('fl-opp');
    const studio = direct('x95studio');
    const ag = direct('x95ag');
    const x6top = direct('x6top');
    const todo = x6top ? x6top.querySelector('.x6todo') : null;
    const cal = x6top ? x6top.querySelector('.x6cal') : null;
    const fo = direct('x65fo');

    // --- flatten both homegrid columns into one list ---
    const items = [];
    for (const col of [...g.children]) {
      if (!col || col.nodeType !== 1) continue;
      for (const ch of [...col.children]) {
        if (ch.classList.contains('nextgame')) continue;
        if (ch.classList.contains('x6right')) { for (const k of [...ch.children]) items.push(k); continue; }
        items.push(ch);
      }
    }
    if (cal) items.push(cal);
    if (fo) items.push(fo);
    if (opp) items.push(opp);
    if (ag) items.push(ag);
    items.sort((a, b) => x97Weight(a) - x97Weight(b));

    g.textContent = '';
    g.dataset.x97 = '1';
    g.classList.add('x97m');
    const n = g.clientWidth >= 1020 ? 3 : g.clientWidth >= 700 ? 2 : 1;
    x97Split(items, n, g);
    if (n === 1) x97Fold(items);
    if (x6top) x6top.remove();
    for (const nn of g.querySelectorAll('.news')) { nn.style.maxHeight = ''; nn.style.overflowY = ''; }

    // --- top row: next game + opponent on the left, weekly tasks on the right ---
    const row = document.createElement('div'); row.className = 'x97top';
    const main = document.createElement('div'); main.className = 'x97main';
    const side = document.createElement('div'); side.className = 'x97side';
    if (ng) main.appendChild(ng);
    if (studio) side.appendChild(studio);
    if (todo) side.appendChild(todo);
    if (main.children.length) row.appendChild(main);
    if (side.children.length) row.appendChild(side);
    if (row.children.length) body.insertBefore(row, g);
  }

  const _x97Render = Hub.render;
  Hub.render = function () {
    const r = _x97Render.apply(this, arguments);
    try { x97Home(); } catch (e) { console.warn('home layout', e); }
    return r;
  };
  // re-flow when the window crosses a column breakpoint (phone rotation, resize)
  let x97rz = 0;
  window.addEventListener('resize', () => {
    clearTimeout(x97rz);
    x97rz = setTimeout(() => {
      try {
        const g = document.querySelector('#hubBody .homegrid');
        if (!g || !g.dataset.x97 || typeof Hub === 'undefined' || Hub.tab !== 'home') return;
        const n = g.clientWidth >= 1020 ? 3 : g.clientWidth >= 700 ? 2 : 1;
        if (n !== g.children.length) Hub.render();
      } catch (e) { }
    }, 350);
  });
  window.x97Home = x97Home;
})();
