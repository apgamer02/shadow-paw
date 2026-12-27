# Art style: Blocky + night glow

![Style reference](style-reference.png)

The owner chose this look on 2026-12-27.

## The rules
- **Everything is made of boxes.** Characters, buildings and props are built from boxes with `block()` in `src/game/style.ts`. No round, smooth or high-detail models.
- **It is always night** (until the sunrise at the end of a mission). Dark blue and purple buildings, a big blocky moon, stars.
- **Light comes from glowing things:** yellow windows, pink, cyan and green neon signs, glowing eyes, coins. Use `mat(color, glow)` with glow above 0 to make something light up. The bloom effect makes it shine.
- **Colors come from `PALETTE`** in `src/game/style.ts`. Add new colors there, not inline.
- **Miko** is a dark gray cat with a red ninja headband, a red scarf with a silver paw badge, yellow glowing eyes and a white muzzle.
- **The Rat Gang** are gray rats with purple bandanas and glowing red eyes.
- **Friendly characters** use warmer colors (orange, cream, soft green). Danger uses `PALETTE.danger` red, such as the ring around a lookout.
- **Readable on a phone:** important things glow or have strong contrast. Keep the number of lights small so phones stay smooth.
