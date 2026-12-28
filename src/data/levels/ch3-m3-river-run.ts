import type { Mission } from './types';

// Chapter 3, Mission 3: the River Run, the last mission of Chapter 3. No boss: a race up the river to the gate of
// Old Town, using every power so far, and a second look at Shade.
// Miko has the Double Jump, Wall Run, Grappling Yarn, Glide Cape, Splash Dash and Cat-Sense.
// New in this mission:
//   - the tide (the river rises and falls; the low dock goes under at high tide)
//   - river currents (fast water pushing you sideways, toward a whirlpool)
//   - leaping fish (big friendly fish jumping across a dock: time your run)
//   - fake stones (they look real but are only reflections; Cat-Sense shows them in red)
// Part 1: a water run across a current, a long dock with leaping fish, the low tide dock.
// Part 2: a stone path where some stones are fake and the real ones are hidden, then a yarn swing up to the Old Town gate.

export const ch3RiverRun: Mission = {
  id: 'ch3-m3-river-run',
  chapter: 3,
  title: 'The River Run',
  setting: 'harbour',
  intro:
    'Grandma Owl hoots: "That red scarf thread... Shade must have been on the Rat Ship. He is running up the river to Old Town! A ninth kitten is waiting at the Old Town gate. Use everything you have learned, Miko, and watch the tide!"',
  outro:
    'You rescued the ninth kitten! On the tower above the gate, Shade turns, runs straight up the wall and leaps over it: a real Shadow Paw move. Grandma Owl gasps: "Only a clan cat can do that..." Chapter 3 complete!',
  objective: 'Race up the river and rescue the kitten at the Old Town gate.',
  hint: 'Keep running on the water and lean against the current. Wait for the fish to splash down, then run. Use Cat-Sense (C) on the stone path: purple stones are real, red ones are fake!',
  tips: [
    { at: [0, -2.4], radius: 1.8, text: '🌊 A strong current pushes you toward the whirlpool! Lean against it and keep running.' },
    { at: [0, -20.6], radius: 1.4, text: '🐟 Big river fish leap over the dock! Wait until one splashes down, then run past.' },
    { at: [0, -30.2], radius: 1.2, text: '🌙 The tide is moving! At high tide the low dock goes under water. Keep running across it.' },
    { at: [0, -51.6], radius: 1.4, text: '👀 Some of these stones are fake, and some real ones are hidden. Press C to see which is which!' },
    { at: [0, -73.6], radius: 1.4, text: '🧶 Swing up to the Old Town gate! Jump, then press jump near the hook.' },
  ],
  start: [0, 0.6, 2],
  water: { y: -0.4, tide: { amp: 0.75, period: 9 } },
  roofs: [
    { x: 0, z: 0, w: 7, d: 7, top: 0.6, kind: 'dock' },
    // a long, narrow dock with fish leaping over it
    { x: 0, z: -25, w: 4, d: 12, top: 0.6, kind: 'dock' },
    // the low dock: under the water at high tide
    { x: 0, z: -40, w: 4, d: 6, top: -0.4, kind: 'dock' },
    { x: 0, z: -50, w: 5, d: 6, top: 0.6, kind: 'dock' },
    // real stepping stones you can see
    { x: 0, z: -56, w: 1.8, d: 1.8, top: 1.6, kind: 'dock' },
    { x: 0, z: -63.2, w: 1.8, d: 1.8, top: 4, kind: 'dock' },
    { x: 0, z: -72, w: 5, d: 6, top: 5.6, decor: ['chimney'] },
    // the Old Town gate, and the tower where Shade watches
    { x: 0, z: -80.5, w: 8, d: 4, top: 10.6, decor: ['neonSign'] },
    { x: 4, z: -96, w: 4, d: 4, top: 14.6, decor: ['antenna'] },
  ],
  currents: [{ x: 0, z: -11, w: 14, d: 13, push: [2.4, 0] }],
  whirlpools: [{ x: 5.5, z: -11, radius: 2.4, y: -0.4, pull: 2.5 }],
  leapingFish: [
    { from: [-5, -23], to: [5, -23], height: 2.2, period: 2.6, offset: 0 },
    { from: [5, -28], to: [-5, -28], height: 2.2, period: 2.4, offset: 1.1 },
  ],
  hidden: [
    { x: 2, z: -59.6, size: 1.8, top: 2.8 },
    { x: -2, z: -66.6, size: 1.8, top: 5 },
  ],
  fakes: [
    { x: 0, z: -59.6, size: 1.8, top: 2.8 },
    { x: 0, z: -66.6, size: 1.8, top: 5 },
  ],
  hooks: [[0, 12.8, -77]],
  shade: [4, 14.6, -96],
  coins: [
    [1.5, 1.4, -0.5],
    [-2, 0.4, -8],
    [-2, 0.4, -14],
    [0, 1.4, -23],
    [0, 1.4, -28],
    [0, 0.4, -40],
    [1.5, 1.4, -50],
    [2, 3.6, -59.6],
    [-2, 5.8, -66.6],
    [1.5, 6.4, -72],
    [0, 13.4, -77.6],
    [-2.5, 11.4, -81],
  ],
  guards: [
    { from: [-2, -50.5], to: [2, -50.5], speed: 1.9 },
    { from: [-2, -72.5], to: [2, -72.5], speed: 2 },
  ],
  checkpoints: [
    [0, 0.6, 2],
    [0, 0.6, -20.5],
    [0, 0.6, -48.5],
    [0, 5.6, -70.5],
  ],
  goal: [0, 10.6, -81],
  startPowers: ['doubleJump', 'wallRun', 'grapplingYarn', 'glideCape', 'splashDash', 'catSense'],
  route: [
    { to: [0, 0.6, -3] },
    { to: [0, 0.6, -21.6], via: [[-2, -8], [-2, -14]] },
    { wait: 'fish', index: 0 },
    { to: [0, 0.6, -25.6] },
    { wait: 'fish', index: 1 },
    { to: [0, 0.6, -30.6] },
    { to: [0, 0.6, -48.5], via: [[0, -40]] },
    { to: [0, 0.6, -52.6] },
    { to: [0, 1.6, -56] },
    { to: [2, 2.8, -59.6] },
    { to: [0, 4, -63.2], double: true },
    { to: [-2, 5, -66.6] },
    { to: [0, 5.6, -70.5] },
    { to: [0, 5.6, -74.6] },
    { to: [0, 10.6, -81], yarn: true },
  ],
};
