# Title screen: framed logo, open menu (design)

## Why
The title screen feels plain and doesn't match the other menus, which now use navy cards with double white frames, titles set into the border and white-framed tabs. The user picked direction C from three mockups.

## Goals
- The logo block (trophy stays above it; PIXEL GRIDIRON, version, BETA tag) sits on a navy scoreboard card with a double white frame and "★ WELCOME TO THE STADIUM" set into its top border.
- The two tilted yellow "MODE IS HERE!" signs become straight, framed navy banners in the top corners with gold text.
- The small SAVES / TEAMS / TROPHIES / SHOP / HELP / SETTINGS row becomes white-framed navy tabs (hub tab style).
- PATCH NOTES and MUSIC corner buttons get the same white frame.
- The live animated stadium stays behind everything, unchanged.

## Non-goals
- No change to the gold menu buttons: same colors, same order, same sizes, no card behind them (user asked for that on 2026-12-12).
- Every button stays (user approved keeping all 13 gold buttons plus the 6 small ones).
- No change to what any button does.

## Anti-goals
- The field and crowd must stay visible around the menu; nothing new covers the stadium beyond the logo card and the two banners.
- Must not touch the in-game screens.

## Approaches
1. **Style the existing title screen (chosen).** Scoped CSS in css/franchise.css under `body.fl-title`, plus a small DOM step in js/extras83.js that wraps the logo block in a card element. Reuses the look the other menus already have and its on/off switch (`x83On`).
2. Redraw the title screen markup from scratch: rejected, many add-ons (extras5, 20, 30, 34) rebuild and hook into the title menu, so new markup risks breaking them.
3. Draw the card and banners onto the stadium canvas: rejected, text on canvas is limited to the canvas charset and would not scale with the HTML menu.

## Constraints
- Only the symbols ◀ ▶ ▲ ▼ ✕ ✓ ★ · in HTML.
- Must still work on narrow (mobile) screens: banners may stack or shrink, the card must not overflow.
- Turning the look off (`x83On` false) restores the original title screen.

## Left to the builder
Exact spacing, banner size on mobile, how the wrapper is inserted so other add-ons that re-render the title still get decorated.
