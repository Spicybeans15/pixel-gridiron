# Title Screen Framed Logo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the title-screen logo on a navy framed scoreboard card, turn the two tilted signs into straight framed banners, and give the small buttons and corner buttons white frames, leaving the gold menu buttons untouched.

**Architecture:** One DOM step in `js/extras83.js` wraps the existing `.logo`, `.subtitle` and `.verline` (inside `#title .title-in`) in a `div.fl-board` with a border title; all styling lives in `css/franchise.css` under `body.flook.fl-title`, so turning the look off (`x83On()` false) restores the original screen.

**Tech Stack:** Plain JS and CSS, in-browser test harness (`tests/_harness.js`, `runTest`).

**Spec:** docs/superpowers/specs/2026-12-12-title-screen-framed-logo-design.md

## Global Constraints

- Only the symbols ◀ ▶ ▲ ▼ ✕ ✓ ★ · in HTML.
- Gold menu buttons (`#title .menu .btn`): no style change, no card behind them, all 13 plus the 6 small ones stay.
- The live stadium (`#titleCv`) stays unchanged and visible around the menu.
- Must work on narrow (mobile) screens.
- Look off (`x83On()` false) restores the original title screen.
- Test tab always muted (pgMute); tests use `hx.stubSaves()`.
- Publish: run `tools\bump-version.ps1`, add a patch note, commit, push to main.

## Review Focus

- Another add-on re-renders the title menu or logo (title shown again after a game): the card must still be there, never doubled. Covered by Task 1's "decorate twice" assertion.
- Look switched off: the wrapper is removed and the original markup order is back. Covered by Task 1's off-switch assertion.
- Narrow screen (375px wide): the card and banners must not overflow sideways. Covered by Task 2's visual check at the mobile preset.
- The trophy stays above the card, not inside it. Covered by Task 1.
- Splash banners still show their current text (it changes with releases). Covered by Task 2's visual check.

---

### Task 1: Logo card wrapper

**Files:**
- Modify: `js/extras83.js` (`x83Decorate`)
- Test: `tests/z14.js` (new `test(...)` block)

**Interfaces:**
- Produces: `x83TitleBoard(on: boolean): void` — when `on`, wraps `.logo`, `.subtitle` (the first one, right after `.logo`) and `.verline` of `#title .title-in` in `<div class="fl-board"><h4>★ WELCOME TO THE STADIUM</h4>…</div>` placed where `.logo` was (after `#trophyCv`); idempotent. When `!on`, unwraps them back in the same order and removes the div. `x83Decorate` calls `x83TitleBoard(on && cur === 'title')` before its early returns.

- [ ] **Step 1: Write the failing test** in `tests/z14.js`:

```js
test('title logo sits on a framed board; once; off restores it', async t => {
  screen('title'); x83Decorate(); x83Decorate();
  const tin = document.querySelector('#title .title-in'), b = tin.querySelectorAll('.fl-board');
  t.ok(b.length === 1, 'one board');
  t.ok(b[0] && b[0].querySelector('.logo') && b[0].querySelector('.verline'), 'logo and version inside');
  t.ok(b[0] && /WELCOME TO THE STADIUM/.test(b[0].querySelector('h4').textContent), 'border title');
  t.ok(tin.querySelector('#trophyCv').nextElementSibling === b[0], 'trophy above the board');
  const keep = x83On; x83On = () => false; x83Decorate();
  t.ok(!tin.querySelector('.fl-board') && tin.querySelector('#trophyCv').nextElementSibling.classList.contains('logo'), 'off restores');
  x83On = keep; x83Decorate();
});
```

- [ ] **Step 2: Run it, expect FAIL** — in the muted test tab: `await runTest('tests/z14.js')` → fails on "one board".
- [ ] **Step 3: Implement `x83TitleBoard`** in `js/extras83.js` and call it from `x83Decorate`.
- [ ] **Step 4: Run `tests/z14.js`, expect PASS.**
- [ ] **Step 5: Commit** `js/extras83.js tests/z14.js` (local, no push yet).

### Task 2: Styling, check and publish

**Files:**
- Modify: `css/franchise.css` (append a block scoped to `body.flook.fl-title`)
- Modify: `js/patchnotes.js`, `js/version.js`, `index.html` (via bump script)

**Interfaces:**
- Consumes: `div.fl-board` and its `h4` from Task 1.

- [ ] **Step 1: Add CSS** — `.fl-board`: navy card, double white frame (same box-shadow recipe as `.panel`), `h4` as the border legend; `.splash` and `.splash.right`: no rotation, navy background, white frame, gold text, pinned to the top corners; `#title .x5util .btn`: white-framed navy tab look (as `.tab`), gold text; `.pnBtn`, `.titleMusic`, `.x28acct`, `.x24tBtn`: white frame. A `max-width: 760px` block shrinks banners and the board so nothing overflows.
- [ ] **Step 2: Visual check** in the muted test tab at 1344x880 and the mobile preset: screenshot shows the board, straight banners, framed small row, gold buttons unchanged, stadium visible; no horizontal scroll at 375px (`document.documentElement.scrollWidth <= innerWidth`).
- [ ] **Step 3: Run the full suite** (31 files, muted). Expect all pass (a1/a4 are known random flakes: re-run alone).
- [ ] **Step 4: Publish** — `tools\bump-version.ps1`, update the `franchise.css?v=` query to the new number, add a patch note "Title screen gets a scoreboard", commit, push to main.
