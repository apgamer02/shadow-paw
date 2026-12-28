import type { Mission } from './types';

// Chapter 2, Mission 2: Big Cheese's cheese factory, at the back of the Night Market.
// Miko already has the Double Jump, the Wall Run and the Grappling Yarn.
// New in this mission:
//   - cheese presses (heavy blocks that shake, then slam down)
//   - pulley lanterns (yarn hooks that slide back and forth: time your swing)
//   - the Big Cheese robot boss: jump its shockwaves, then yank its gears out with the yarn
//   - the Glide Cape power, and warm-air vents that lift Miko up while her cape is open
// Part 1: a lane of three cheese presses, a pulley lantern swing up to a high stall, a lookout.
// Part 2: the Big Cheese robot on the factory floor.
// Part 3: ride warm air up, one very long glide, warm air in the middle of a huge gap, and a last long glide to the kitten.

const ARENA = { x: 0, z: -45, w: 16, d: 16, top: 0.6 };

export const ch2BigCheese: Mission = {
  id: 'ch2-m2-big-cheese',
  chapter: 2,
  title: "Big Cheese's Robot",
  setting: 'market',
  intro:
    'Grandma Owl hoots: "The Cheese Twins told us who sent them: Big Cheese, the boss of the market rats! He built a giant cheese robot in his factory and took another Shadow Paw scroll. A fifth kitten is stuck on the far roofs. The robot is too tall to claw... but your yarn can reach its gears!"',
  outro:
    'The robot sits down with a CLUNK. Big Cheese climbs out, waves a white napkin and gives back the scroll. "Fine, fine! The robot was too hot anyway." You rescued the fifth kitten and learned the Glide Cape!',
  objective: 'Stop the Big Cheese robot and rescue the kitten across the big gaps.',
  hint: 'Jump over the shockwave rings when the robot stomps. When it overheats, its gears pop out: jump near the robot and press jump again to yank a gear out with your yarn!',
  tips: [
    { at: [0, -3.2], radius: 1.8, text: '🧀 Cheese presses! They SHAKE before they slam down. Wait for one to go up, then run under it.' },
    { at: [0, -22.4], radius: 1.4, text: '🏮 That lantern hook slides on a line. Jump when it comes close, then press jump to swing!' },
    { at: [0, -38.4], radius: 2, text: '🤖 The Big Cheese robot! JUMP over the shockwave rings. When it overheats and steams, its gears pop out: jump near it and press jump to yank one!' },
    { at: [0, -55.2], radius: 1.6, text: 'Those roofs are much too high. Stop the robot to win the scroll it guards!' },
    { at: [0, -65.5], radius: 1.4, text: '🦇 A very long gap! Jump, double jump, then press jump ONE more time to open your cape and glide. Press jump again to close it and drop.' },
    { at: [0, -87], radius: 1.4, text: '♨ The gap is too wide even for gliding. Open your cape over the warm air in the middle and let it lift you up!' },
    { at: [0, -110], radius: 1.4, text: '🐱 The kitten is across one last long glide!' },
  ],
  start: [0, 0, 2],
  roofs: [
    { x: 0, z: 0, w: 7, d: 7, top: 0, decor: ['neonSign'] },
    // the press lane: narrow, so you have to go under the presses
    { x: 0, z: -13.8, w: 2.8, d: 18.4, top: 0.6 },
    { x: 0, z: -30.8, w: 5, d: 7, top: 5.6, decor: ['chimney'] },
    { ...ARENA },
    // a little noodle stall, with warm air rising from it
    { x: 0, z: -56, w: 4, d: 4, top: 0.6 },
    { x: 0, z: -63, w: 5, d: 6, top: 7.6, decor: ['antenna'] },
    { x: 0, z: -85, w: 5, d: 6, top: 5.6, decor: ['chimney'] },
    { x: 0, z: -108, w: 5, d: 6, top: 6.6, decor: ['neonSign'] },
    { x: 0.5, z: -129, w: 5, d: 6, top: 3.6, decor: ['waterTower'] },
  ],
  boss: {
    kind: 'robot',
    name: 'Big Cheese',
    arena: ARENA,
    start: [0, -49],
    health: 4,
    reward: 'glideCape',
  },
  presses: [
    { x: 0, z: -8, size: 2.6, y: 0.6, period: 2.6, offset: 0 },
    { x: 0, z: -12.4, size: 2.6, y: 0.6, period: 2.6, offset: 0.9 },
    { x: 0, z: -16.8, size: 2.6, y: 0.6, period: 2.2, offset: 1.6 },
  ],
  slideHooks: [{ from: [-2.4, 7.8, -25.8], to: [2.4, 7.8, -25.8], period: 5 }],
  updrafts: [
    { x: 0, z: -56, radius: 1.8, y: 0.6, height: 9, lift: 7 },
    { x: 0, z: -96.5, radius: 2, y: -8, height: 19, lift: 7 },
  ],
  coins: [
    [1.5, 0.8, -0.5],
    [0, 1.4, -5.8],
    [0, 1.4, -10.2],
    [0, 1.4, -14.6],
    [1.5, 6.4, -30.8],
    [-5, 1.4, -40],
    [5, 1.4, -50],
    [0, 9.6, -59],
    [0, 11, -74],
    [0, 11, -96.5],
    [1.5, 7.4, -108],
    [-0.5, 4.4, -129.5],
  ],
  guards: [
    { from: [-1.8, -31.5], to: [1.8, -31.5], speed: 1.7 },
    { from: [-2, -85.5], to: [2, -85.5], speed: 1.8 },
    { from: [-2, -108.5], to: [2, -108.5], speed: 2 },
  ],
  checkpoints: [
    [0, 0, 2],
    [0, 0.6, -5.2],
    [0, 5.6, -29.2],
    [0, 0.6, -38.5],
    [0, 0.6, -56],
    [0, 5.6, -83.6],
    [0, 6.6, -106.6],
  ],
  goal: [0.5, 3.6, -130],
  startPowers: ['doubleJump', 'wallRun', 'grapplingYarn'],
  route: [
    { to: [0, 0.6, -5.2] },
    { wait: 'press', index: 0 },
    { to: [0, 0.6, -10.2] },
    { wait: 'press', index: 1 },
    { to: [0, 0.6, -14.6] },
    { wait: 'press', index: 2 },
    { to: [0, 0.6, -22.8] },
    { wait: 'hook', index: 0 },
    { to: [0, 5.6, -30.8], yarn: true },
    { to: [0, 0.6, -38.5] },
    { defeatBoss: true },
    { to: [0, 0.6, -56] },
    { to: [0, 7.6, -63], glide: true, jumpAt: 99, rise: 9.4 },
    { to: [0, 5.6, -85], glide: true },
    { to: [0, 6.6, -108], glide: true, via: [[0, -96.5]], rise: 10.5 },
    { to: [0.5, 3.6, -130], glide: true },
  ],
};
