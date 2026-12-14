// ===================== tiered loading =====================
// The core engine above (version → ui) is enough to build the textures and run
// the title screen. The feature files below patch the engine in place, so they
// must still execute in the original order and before any mode can start — but
// they no longer have to delay the first frame. They are injected here, fetched
// in parallel, executed in order, and gameplay waits for FEATURES_READY.
'use strict';
(function () {
  const FILES = [
    'extras', 'extras2', 'extras3', 'extras4', 'extras5', 'extras6', 'extras7', 'extras8', 'extras9', 'extras10',
    'extras11', 'extras12', 'extras13', 'extras14', 'extras15', 'extras16', 'online-config', 'extras17', 'extras18', 'extras19',
    'extras20', 'extras21', 'extras22', 'extras23', 'extras24', 'extras25', 'extras26', 'extras27', 'extras28', 'extras29',
    'extras30', 'extras31', 'extras32', 'extras33', 'extras34', 'extras35', 'extras36', 'extras37', 'extras38', 'extras39',
    'extras40', 'extras41', 'extras42', 'extras43', 'extras44', 'extras45', 'extras46', 'extras47', 'extras48', 'extras49',
    'extras50', 'extras51', 'extras52', 'rosters26', 'extras53', 'college26', 'extras54', 'extras55', 'extras56', 'extras57',
    'extras58', 'extras59', 'extras60', 'extras61', 'extras62', 'extras63', 'extras64', 'extras65', 'extras66', 'extras67',
    'extras68', 'extras69', 'extras70', 'extras71', 'extras72', 'extras73', 'extras74', 'extras75', 'extras76', 'extras77',
    'extras78', 'extras79', 'extras80', 'extras81', 'extras82', 'extras83', 'extras84', 'extras85', 'extras86', 'extras87',
    'extras88', 'extras91', 'extras93', 'extras94', 'extras95', 'extras96', 'extras97', 'patchnotes',
  ];
  const V = '158';
  const N = FILES.length;
  let injected = false, settled = 0, finished = false, ready = false, pending = null, noteEl = null;
  let resolveReady;
  window.FEATURES_READY = new Promise(r => { resolveReady = r; });

  function finish() {
    if (finished) return;
    finished = true;
    try { resolveReady(); } catch (e) { }
    onReady();
  }
  function settle() { if (++settled >= N) finish(); }
  function inject() {
    if (injected) return; injected = true;
    for (const f of FILES) {
      const s = document.createElement('script');
      s.src = 'js/' + f + '.js?v=' + V;
      s.async = false; // in-order dynamic script: downloads in parallel, runs in this order
      s.onload = settle;
      s.onerror = settle; // one missing file must not wedge the whole game
      document.head.appendChild(s);
    }
    setTimeout(finish, 30000); // last resort: never lock the player out forever
  }
  function showNote() {
    if (noteEl || !document.body) return;
    noteEl = document.createElement('div');
    noteEl.id = 'bootNote';
    noteEl.textContent = 'LOADING…';
    noteEl.style.cssText = 'position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:9999;background:#111;color:#f2b632;font:700 10px/1 monospace;letter-spacing:1px;padding:8px 12px;border:2px solid #f2b632;pointer-events:none';
    document.body.appendChild(noteEl);
  }
  function onReady() {
    ready = true;
    if (noteEl) { noteEl.remove(); noteEl = null; }
    // The feature tier wraps showTitle (career line, account chip, cloud sync).
    // If the player is still on the title, run the wrapped version once now —
    // this can rebuild the title markup, so the held click is replayed by its
    // action name below rather than by the (now detached) element.
    try {
      const title = document.getElementById('title');
      const modal = document.getElementById('modal');
      if (title && title.classList.contains('on') && modal && !modal.classList.contains('on')) window.showTitle();
    } catch (e) { }
    const p = pending; pending = null;
    if (p) {
      const same = [...document.querySelectorAll('[data-act]')].filter(x => x.dataset.act === p.act && x.isConnected);
      const el = same[p.idx] || same[0];
      if (el) setTimeout(() => { try { el.click(); } catch (e) { } }, 0);
    }
  }

  function actOf(el) { return el && el.dataset ? el.dataset.act : null; }
  function actIndex(el) {
    const act = actOf(el);
    return [...document.querySelectorAll('[data-act]')].filter(x => x.dataset.act === act).indexOf(el);
  }

  // No mode may run unpatched: hold any data-act click until the tier is in,
  // then replay that click. Capture phase runs before every feature listener.
  document.addEventListener('click', ev => {
    if (ready) return;
    const el = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!el) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    pending = { act: actOf(el), idx: Math.max(0, actIndex(el)) };
    showNote();
  }, true);

  // Wait for the title to have painted (and the textures to exist) before the
  // feature scripts execute, so the ordering matches the old blocking load.
  if (document.readyState === 'loading') window.addEventListener('pixboot', inject, { once: true });
  else inject();
  setTimeout(inject, 2500); // safety: if boot threw, still fetch the feature tier
})();
