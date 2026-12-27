import type { Mission } from './types';

// Chapter 1, Mission 2: the first boss. Miko runs toward negative z.
// Part 1: steam vents that take turns, then a laser tripwire and a lookout. Part 2 is Brutus's roof with crates to hide behind.
// The roof after Brutus is too high for a normal jump, so you must win the Double Jump to go on.
// Part 3 uses the Double Jump right away: high ledges, a swinging sign and a wide gap up to the kitten.
export const ch1Brutus: Mission = {
  id: 'ch1-m2-brutus',
  chapter: 1,
  title: 'Brutus the Guard Dog',
  intro:
    'Grandma Owl hoots: "The Rat Gang stole a Shadow Paw scroll and hired Brutus, a grumpy guard dog, to sit on it. Another kitten is stuck on the high roofs past his yard. A Shadow Paw never fights to hurt. Trick him!"',
  outro: 'Brutus wags his stubby tail. "Nobody ever played with me before!" He is your friend now. You rescued the second kitten and learned the Double Jump!',
  objective: 'Get past Brutus and rescue the kitten on the high roof.',
  hint: 'Claw Brutus with F. When he gets ANGRY (red eyes, steam), hide behind a crate, or make him crash into one. Pounce with SHIFT+F right when he is angry to COUNTER!',
  tips: [
    { at: [0, -3], radius: 2, text: '🏃 Hold SHIFT (or RUN) to sprint. You jump much farther when you sprint!' },
    { at: [0.5, -6], radius: 1.4, text: '♨️ Steam vents! They hiss and glow before they blow. Cross the one that is quiet.' },
    { at: [-1.5, -10.8], radius: 1.4, text: '🔴 A Rat Gang laser! Run under it when it goes up, or jump over it when it is low.' },
    { at: [0, -48.4], radius: 1.6, text: '🪧 A swinging sign! Wait until it swings to the side, then run.' },
    { at: [0, -19.4], radius: 2.2, text: '🐶 Brutus! Claw him with F (SWIPE). Watch his mood at the top of the screen and hide behind crates when he gets angry!' },
    { at: [0, -29.4], radius: 2.2, text: 'That roof is too high for a normal jump. Beat Brutus to win the scroll he is guarding!' },
    { at: [3, -43], radius: 1.6, text: 'A big gap! Sprint and double jump to get across.' },
  ],
  start: [0, 0, 2],
  roofs: [
    { x: 0, z: 0, w: 7, d: 7, top: 0, decor: ['waterTower'] },
    { x: 0.5, z: -7.5, w: 5, d: 4, top: 0.8, decor: ['antenna'] },
    { x: -1.5, z: -13, w: 6, d: 5, top: 0.4, decor: ['chimney'] },
    { x: 0, z: -24, w: 14, d: 12, top: 0.4, decor: ['neonSign'] },
    { x: 0, z: -35, w: 5, d: 5, top: 3.6, decor: ['antenna'] },
    { x: 3, z: -41.5, w: 4, d: 4, top: 4.8 },
    { x: 0, z: -51, w: 5, d: 6, top: 4.4, decor: ['chimney'] },
    { x: 0, z: -58.5, w: 5, d: 5, top: 7.4, decor: ['waterTower'] },
  ],
  crates: [
    { x: -4, z: -21.5, size: 1.3 },
    { x: 4, z: -21.5, size: 1.3 },
    { x: -3.5, z: -27, size: 1.3 },
    { x: 3.5, z: -27.5, size: 1.3 },
  ],
  boss: { kind: 'brutus', name: 'Brutus the Guard Dog', arena: { x: 0, z: -24, w: 14, d: 12, top: 0.4 }, start: [0, -26], health: 10, reward: 'doubleJump' },
  coins: [
    [1.5, 0.8, -0.5],
    [0.5, 1.6, -7.5],
    [-3.5, 1.2, -13],
    [-4, 2.5, -21.5],
    [4, 2.5, -21.5],
    [0, 4.4, -35],
    [3, 5.6, -41.5],
    [0, 5.4, -48.6],
    [0, 5.2, -51],
    [-1.5, 8.2, -58],
  ],
  guards: [{ from: [-4, -14.4], to: [1, -14.4], speed: 1.5 }],
  vents: [
    { x: -1.4, z: -7.5, size: 1.5, y: 0.8, period: 3, on: 0.4, offset: 0 },
    { x: 0.5, z: -7.5, size: 1.5, y: 0.8, period: 3, on: 0.4, offset: 1 },
    { x: 2.4, z: -7.5, size: 1.5, y: 0.8, period: 3, on: 0.4, offset: 2 },
  ],
  lasers: [{ from: [-4.4, -11.6], to: [1.4, -11.6], y: 0.4, low: 0.3, high: 2.05, period: 3.4 }],
  swings: [{ pivot: [0, 4.4 + 0.8 + 2.2, -50.6], length: 2.2, amplitude: 1.0, period: 3.2 }],
  checkpoints: [
    [0, 0, 2],
    [0, 0.4, -19.2],
    [0, 3.6, -34],
    [0, 4.4, -49],
  ],
  goal: [1, 7.4, -59],
  startPowers: [],
  route: [
    { to: [0.5, 0.8, -7.5] },
    { to: [-1.5, 0.4, -12] },
    { to: [0, 0.4, -19.5] },
    { defeatBoss: true },
    { to: [0, 0.4, -29.4] },
    { to: [0, 3.6, -35], double: true },
    { to: [3, 4.8, -41.5], double: true },
    { to: [0, 4.4, -51], double: true },
    { to: [1, 7.4, -59], double: true },
  ],
};
