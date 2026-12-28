import type { Mission } from './types';

// Chapter 3, Mission 1: the Harbour. Miko has the Double Jump, Wall Run, Grappling Yarn and Glide Cape.
// New in this mission:
//   - harbour water (falling in sends you back... until you learn the Splash Dash)
//   - bobbing buoys (hop across while they rise and fall)
//   - harbour cranes (a crane arm swings a hanging platform around: ride it across)
//   - the Captain Gull boss: ride warm air up, wait at the top, and tag him as he flies through
//   - the Splash Dash power: run on water, and through a low tunnel just above the waves
// Part 1: buoys, a crane ride, a lookout, one more buoy to the pier.
// Part 2: Captain Gull over the fish-market pier.
// Part 3: a run on water through the tunnel under the old warehouse, a water run around buoys, warm air up to the lighthouse.

const ARENA = { x: 0, z: -54.5, w: 16, d: 16, top: 0.6 };
const CHIMNEY_TOP = 9;

export const ch3CaptainGull: Mission = {
  id: 'ch3-m1-captain-gull',
  chapter: 3,
  title: 'Captain Gull',
  setting: 'harbour',
  intro:
    'Grandma Owl hoots: "The harbour! Shade was seen here, but first: Captain Gull, the proudest seagull on the docks, grabbed a Shadow Paw scroll and will not come down. A seventh kitten is stuck up the lighthouse. Cats do NOT like water, so watch your step!"',
  outro:
    'Captain Gull lands on the pier, out of breath, and laughs: "Ha! Nobody ever caught me in the sky before. Here, take your scroll, little sailor." You rescued the seventh kitten and learned the Splash Dash!',
  objective: 'Catch Captain Gull and rescue the kitten on the lighthouse.',
  hint: 'Captain Gull flies over the warm-air chimneys. Jump, double jump and open your cape over one, ride it to the top, and wait. When he flies through you, you TAG him!',
  tips: [
    { at: [0, -2.4], radius: 1.8, text: '🛟 Buoys bob up and down on the waves. Hop from one to the next. Don\'t fall in the water!' },
    { at: [0, -19.5], radius: 1.4, text: '🏗 A harbour crane! Wait for its platform to swing close, hop on, and ride it around to the next pier.' },
    { at: [0, -48], radius: 2, text: '🐦 Captain Gull! He flies over the warm-air chimneys. Open your cape over one, ride it up, and wait at the top to TAG him!' },
    { at: [0, -61.5], radius: 1.6, text: 'That tunnel is just above the water. Cats can\'t swim... Catch Captain Gull to win the scroll he took!' },
    { at: [0, -93.5], radius: 1.4, text: '💦 Keep running and you stay on top of the water. Stop, and you sink! Steer around the buoys.' },
    { at: [0, -110.5], radius: 1.4, text: '🗼 Warm air up to the lighthouse! Open your cape over it.' },
  ],
  start: [0, 0.6, 2],
  water: { y: -0.4 },
  roofs: [
    { x: 0, z: 0, w: 7, d: 7, top: 0.6, kind: 'dock' },
    { x: 0, z: -19, w: 5, d: 5.4, top: 0.6, kind: 'dock' },
    { x: 0, z: -37.5, w: 5, d: 6, top: 0.6, kind: 'dock' },
    { ...ARENA, kind: 'dock' },
    // the old warehouse over the water: a tunnel just above the waves
    { x: 0, z: -76, w: 44, d: 22, top: 20, bottom: 1.6, decor: ['neonSign'] },
    { x: 0, z: -91.5, w: 5, d: 6, top: 0.6, kind: 'dock' },
    { x: 0, z: -110, w: 5, d: 6, top: 0.6, kind: 'dock' },
    { x: 0, z: -124, w: 5, d: 5, top: 7.6, decor: ['antenna'] },
  ],
  boss: {
    kind: 'gull',
    name: 'Captain Gull',
    arena: ARENA,
    start: [0, -54.5],
    health: 5,
    reward: 'splashDash',
    path: [
      [-5, CHIMNEY_TOP + 0.8, -51],
      [0, CHIMNEY_TOP + 2, -48.5],
      [5, CHIMNEY_TOP + 0.8, -51],
      [7, CHIMNEY_TOP + 2, -56],
      [0, CHIMNEY_TOP + 0.8, -59.5],
      [-7, CHIMNEY_TOP + 2, -56],
    ],
  },
  buoys: [
    { x: 0, z: -7.9, size: 1.8, y: 0.3, bob: 0.3, period: 2.6, offset: 0 },
    { x: 0, z: -12.6, size: 1.8, y: 0.3, bob: 0.35, period: 3, offset: 0.9 },
    { x: 0, z: -44.6, size: 1.8, y: 0.3, bob: 0.35, period: 2.8, offset: 0.4 },
    { x: 0, z: -100, size: 1.8, y: 0.3, bob: 0.3, period: 2.4, offset: 0 },
    { x: -2.2, z: -103.5, size: 1.6, y: 0.3, bob: 0.3, period: 2.6, offset: 1.2 },
  ],
  cranes: [{ pivot: [0, 9, -28], arm: 5, top: 1.4, size: 2.2, speed: 0.45, start: Math.PI / 2 }],
  updrafts: [
    { x: -5, z: -51, radius: 1.4, y: 0.6, height: CHIMNEY_TOP - 0.6, lift: 7 },
    { x: 5, z: -51, radius: 1.4, y: 0.6, height: CHIMNEY_TOP - 0.6, lift: 7 },
    { x: 0, z: -59.5, radius: 1.4, y: 0.6, height: CHIMNEY_TOP - 0.6, lift: 7 },
    { x: 0, z: -111.5, radius: 1.6, y: 0.6, height: 10.6, lift: 7 },
  ],
  coins: [
    [1.5, 1.4, -0.5],
    [0, 1.3, -12.6],
    [-1.5, 1.4, -19],
    [-5, 2.2, -28],
    [1.5, 1.4, -37.5],
    [-5, 1.4, -58],
    [5, 9.4, -51],
    [0, 0.4, -76],
    [1.5, 1.4, -91.5],
    [2, 0.4, -100],
    [1.5, 1.4, -110],
    [-1, 8.4, -124.5],
  ],
  guards: [
    { from: [-2, -19.6], to: [2, -19.6], speed: 1.7 },
    { from: [-2, -38], to: [2, -38], speed: 1.9 },
    { from: [-2, -109.5], to: [2, -109.5], speed: 2 },
  ],
  checkpoints: [
    [0, 0.6, 2],
    [0, 0.6, -17],
    [0, 0.6, -35.5],
    [0, 0.6, -48],
    [0, 0.6, -89.5],
    [0, 0.6, -108],
  ],
  goal: [0, 7.6, -124.5],
  startPowers: ['doubleJump', 'wallRun', 'grapplingYarn', 'glideCape'],
  route: [
    { to: [0, 0.6, -3] },
    { to: [0, 0.6, -17], via: [[0, -7.9], [0, -12.6]] },
    { to: [0, 0.6, -21.2] },
    { crane: 0, at: [0, -23], until: [0, -33] },
    { to: [0, 0.6, -35.5] },
    { to: [0, 0.6, -48], via: [[0, -44.6]] },
    { defeatBoss: true },
    { to: [0, 0.6, -62] },
    { to: [0, 0.6, -90] },
    { to: [0, 0.6, -108], via: [[0, -96], [2, -100], [2, -104]] },
    { to: [0, 0.6, -111.5] },
    { to: [0, 7.6, -124.5], glide: true, jumpAt: 99, rise: 10.8 },
  ],
};
