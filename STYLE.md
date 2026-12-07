# Pixel Gridiron — art style guide

Everything is drawn in code, pixel by pixel, on a 480×270 canvas scaled up with no smoothing.
New art should follow these rules so it sits with what is already there.

## Look
- **Night game under stadium lights.** Deep indigo sky, warm white light from the towers, saturated turf.
- **Light comes from the upper left.** Highlights go on the top and the front side of a shape. Shade the back side and the bottom about 22–30% darker (`shade(color, -0.25)`).
- **Outlines.** Anything on the field, such as players, refs and coaches, gets a 1-pixel `#120e1e` outline so it stands out from the grass. Background art gets no outline. Farther layers are darker and lower in contrast.
- **No smoothing or anti-aliasing.** Use whole pixels only: round every coordinate. The only exceptions are soft alpha glows (light cones, haze), and they stay at or below 0.12 alpha.

## Palette
| Role | Colors |
|---|---|
| Sky | `#070620` → `#2a1d55` gradient, stars `#8f88c0` / `#ffffff` |
| Structure (steel, roof, poles) | `#1b1733`, `#2b2547`, `#3b3656`, `#4a4466` |
| Light | `#fff6c8` lamps, `rgba(255,246,200,≤0.08)` cones |
| Turf | `#3f9b3f` / `#47a847` stripes, grass noise ±10% |
| Seats / steps | `#1b1530`, `#241c3d`, `#2b2247`, aisles `#4a4466` |
| Outline | `#120e1e` |
| Text | `#ffffff`, `#ffd000` (LED and highlight yellow) |
| Team colors | Each team's own `c1` and `c2`, used on jerseys, the facade, fan shirts, ads and the midfield logo |

Skin tones come from `SKINS`. Fan shirts are about 50% home colors, about 10% away colors, and the rest from `FAN_COLS`.

## Sprite sizes
- **Players** are about 18 px tall. The skeleton runs from the feet at 0 to the head at −14. Body widths depend on position (`BUILDS`): linemen have a 6 px torso and 3 px limbs, skill players a 4 px torso and 2 px limbs.
- **Fans** come in two sizes. Near rows are 3×5 (a 2×2 head on a 3 px shirt); the upper deck is 2×3.
- **Fonts:** the 3×5 pixel font (`drawText`), at 1×, 2× or 3× scale.

## Depth layers (back to front)
Each layer moves sideways with the camera at its own rate (`hp`) and moves up and down at its own rate (`vp`). Everything in a layer is a separate sprite, placed by a seeded hash so it lands in the same spot every frame. No layer is a pre-drawn strip that repeats.

| # | Layer | hp | vp | Contents |
|---|---|---|---|---|
| 0 | Sky | 0.03 | 0.2 | Gradient, twinkling stars, moon |
| 1 | City skyline | 0.12 | 0.45 | Buildings with lit windows, each a different width and height, some with a blinking antenna light |
| 2 | Light towers | 0.3 | 0.75 | Towers with banks of lamps, soft light cones |
| 3 | Upper deck | 0.45 | 1 | Roof truss, small fans, LED ribbon on the facade, video boards with the live score |
| 4 | Lower bowl | 0.7 | 1 | Near fans, stair aisles, walking vendors |
| 5 | Field level | 1 | 1 | Ad wall, sidelines, benches, coaches, cheerleaders, photographers, players |
| 6 | Sky-cam | 1 | 1 | Cable camera over the field, with its cables |
| 7 | Front stands | 1.15 | 1 | Ad wall, near crowd |
| 8 | Foreground | 1.35 | 1 | Dark silhouettes of the nearest fans' heads and raised arms |

## Animation
- The crowd reacts through `hype` (0–3): fans bob, raise their arms, wave towels, and camera flashes go off.
- Players have poses for set, windup, throw, rush, stiff-arm, carry, catch, juke, kick and celebrate. Each pose comes from the skeleton, and the elbows bend naturally.
- Sideline people stand, clap and celebrate. Cheerleaders cheer constantly and jump on big plays. Photographers kneel and fire their flashes during big plays.
