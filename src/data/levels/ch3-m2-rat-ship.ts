import type { Mission } from './types';

// Chapter 3, Mission 2: the Rat Ship. Miko has the Double Jump, Wall Run, Grappling Yarn, Glide Cape and Splash Dash.
// New in this mission:
//   - rolling waves (walls of water to jump while running on the water)
//   - whirlpools (swirling water that pulls you toward the middle)
//   - the Rat Ship boss: dodge its cheese cannonballs, board it, cork its cannons, and jump when it rocks
//   - the Cat-Sense power: see hidden stepping stones for a few seconds
// Part 1: a water run over rolling waves, a lookout, a water run past two whirlpools.
// Part 2: the Rat Ship in the harbour basin.
// Part 3: hidden stones up the Sea Fort, and a hidden stone bridge up to the kitten on the watchtower.

const ARENA = { x: 0, z: -60, w: 26, d: 22, top: -0.4 };

export const ch3RatShip: Mission = {
  id: 'ch3-m2-rat-ship',
  chapter: 3,
  title: 'The Rat Ship',
  setting: 'harbour',
  intro:
    'Grandma Owl hoots: "Captain Gull told us the Rat Gang has a ship in the harbour basin, with cheese cannons and a Shadow Paw scroll! An eighth kitten is stuck on the old Sea Fort. Run on the water, Miko, and keep your paws moving!"',
  outro:
    'The Rat Captain waves a white flag and gives back the scroll. On the mast you find something strange: a torn thread of red scarf with a silver stitch... just like yours. Who else wears the Shadow Paw scarf? You rescued the eighth kitten and learned Cat-Sense!',
  objective: 'Stop the Rat Ship and rescue the kitten on the Sea Fort watchtower.',
  hint: 'Run on the water and dodge the red rings. Double jump onto the deck and claw a cannon to cork it. When the ship creaks, JUMP, or the big wave throws you off!',
  tips: [
    { at: [0, -2.4], radius: 1.8, text: '🌊 Waves are rolling at you! Keep running on the water and JUMP over each one.' },
    { at: [0, -22.6], radius: 1.4, text: '🌀 Whirlpools pull you toward the middle. Steer around them and keep running!' },
    { at: [0, -44.4], radius: 1.6, text: '🏴‍☠️ The Rat Ship! Dodge the cheese cannonballs, double jump onto the deck, and claw the cannons to cork them. When it creaks, JUMP!' },
    { at: [0, -87.6], radius: 1.4, text: '👀 The watchtower is too high. Press C (or SENSE) to see hidden stones!' },
  ],
  start: [0, 0.6, 2],
  water: { y: -0.4 },
  roofs: [
    { x: 0, z: 0, w: 7, d: 7, top: 0.6, kind: 'dock' },
    { x: 0, z: -21, w: 5, d: 6, top: 0.6, kind: 'dock' },
    { x: 0, z: -43, w: 5, d: 6, top: 0.6, kind: 'dock' },
    // the old Sea Fort and its watchtower
    { x: 0, z: -86, w: 6, d: 6, top: 7.6, decor: ['chimney'] },
    { x: 0, z: -104, w: 5, d: 5, top: 11.6, decor: ['antenna'] },
  ],
  boss: {
    kind: 'ship',
    name: 'The Rat Ship',
    arena: ARENA,
    start: [0, -60],
    health: 3,
    reward: 'catSense',
    path: [
      [-7, -0.4, -60],
      [7, -0.4, -60],
    ],
  },
  waves: [{ from: [0, -17.4], to: [0, -4.2], width: 9, y: -0.4, period: 3.4, count: 2 }],
  whirlpools: [
    { x: -1.2, z: -30, radius: 3, y: -0.4, pull: 3 },
    { x: 1.5, z: -35.5, radius: 3, y: -0.4, pull: 3 },
  ],
  hidden: [
    { x: 0, z: -73, size: 1.8, top: 1.2 },
    { x: 0, z: -76.5, size: 1.8, top: 2.8 },
    { x: 0, z: -80, size: 1.8, top: 4.4 },
    { x: 0, z: -92.6, size: 1.8, top: 8.8 },
    { x: 0, z: -96.2, size: 1.8, top: 10 },
    { x: 0, z: -99.8, size: 1.8, top: 11 },
  ],
  coins: [
    [1.5, 1.4, -0.5],
    [0, 0.4, -10],
    [-1.5, 1.4, -21],
    [3, 0.4, -30],
    [-3, 0.4, -35.5],
    [1.5, 1.4, -43],
    [-8, 0.4, -55],
    [8, 0.4, -65],
    [0, 3.6, -76.5],
    [1.5, 8.4, -86],
    [0, 10.8, -96.2],
    [-1, 12.4, -104.5],
  ],
  guards: [
    { from: [-2, -21.5], to: [2, -21.5], speed: 1.8 },
    { from: [-2, -43.5], to: [2, -43.5], speed: 1.9 },
    { from: [-2.4, -86.5], to: [2.4, -86.5], speed: 2 },
  ],
  checkpoints: [
    [0, 0.6, 2],
    [0, 0.6, -19],
    [0, 0.6, -41],
    [0, 7.6, -84],
  ],
  goal: [0, 11.6, -104.5],
  startPowers: ['doubleJump', 'wallRun', 'grapplingYarn', 'glideCape', 'splashDash'],
  route: [
    { to: [0, 0.6, -3] },
    { to: [0, 0.6, -20] },
    { to: [0, 0.6, -23.5] },
    { to: [0, 0.6, -42], via: [[2.6, -30], [-2.4, -35.5]] },
    { defeatBoss: true },
    { to: [0, 0.6, -45.5] },
    { to: [0, 1.2, -73], double: true },
    { to: [0, 2.8, -76.5], double: true },
    { to: [0, 4.4, -80], double: true },
    { to: [0, 7.6, -86], double: true },
    { to: [0, 7.6, -88.6] },
    { to: [0, 8.8, -92.6], double: true },
    { to: [0, 10, -96.2], double: true },
    { to: [0, 11, -99.8], double: true },
    { to: [0, 11.6, -104.5], double: true },
  ],
};
