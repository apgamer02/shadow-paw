import type { Crate, Perch } from '../../game/boss';
import type { Mission } from './types';

// Chapter 1, Mission 3: the second boss. Miko runs toward negative z and already has the Double Jump.
// Part 1 uses the Double Jump right away: a tall roof, crumbling tiles, a spinning fan, a laser and a lookout.
// Part 2 is Squeaks the Rat Scout on his crate towers. The towers are too high for one jump: double jump up to him!
// Part 3: the gaps are too wide even for a sprint double jump, but each has a tall wall with glowing paw marks.
// Win Wall Run from Squeaks and run along the walls.
// Part 4: a fan, one more paw-mark wall, a crumbling bridge, a lookout and a high roof with the kitten.

const ARENA = { x: 0, z: -36, w: 14, d: 13, top: 0.4 };
const TOWER = 1.8;
const towers: Perch[] = [
  { x: 4.3, z: -40, height: 3 },
  { x: -4.3, z: -32.5, height: 3 },
  { x: 4.3, z: -32.5, height: 3 },
  { x: -4.3, z: -40, height: 3 },
];
const towerCrates: Crate[] = towers.map((t) => ({ x: t.x, z: t.z, size: TOWER, height: t.height }));

export const ch1Squeaks: Mission = {
  id: 'ch1-m3-squeaks',
  chapter: 1,
  title: 'Squeaks the Rat Scout',
  intro:
    'Grandma Owl hoots: "Squeaks, the Rat Gang\'s sneakiest scout, has another Shadow Paw scroll. He hides on top of tall crate towers and flings acorns with his slingshot. A third kitten is stuck past the high walls. Use your Double Jump!"',
  outro:
    'Squeaks waves a tiny white flag. "Okay, okay! The Gang made me do it." You ran along the walls like a true ninja and rescued the third kitten. You learned the Wall Run!',
  objective: 'Get past Squeaks and rescue the kitten past the high walls.',
  hint: 'Squeaks flings acorns where you stand. Keep moving when you see the red ring! Double jump up to his tower and claw him with F while he panics.',
  tips: [
    { at: [0, -3], radius: 2, text: '🦘 That roof is high! Jump, then press jump AGAIN in the air to Double Jump.' },
    { at: [0, -9], radius: 1.6, text: '🧱 Old tiles! They break a moment after you step on them. Keep running!' },
    { at: [0, -15.5], radius: 1.8, text: '🌀 A rooftop fan! Jump over the blade as it swings around.' },
    { at: [1, -21.6], radius: 1.6, text: '🔴 A Rat Gang laser! Run under it when it goes up, or jump over it when it is low.' },
    { at: [0, -31], radius: 2.4, text: '🐀 Squeaks! When you see a red ring under you, MOVE: an acorn is coming. Double jump onto his tower to scare him!' },
    { at: [-0.85, -42], radius: 1.8, text: 'That gap is too wide to jump! Beat Squeaks to win the scroll he is hiding.' },
    { at: [-0.85, -42.2], radius: 1.2, text: '🧱🐾 With Wall Run: jump next to the glowing wall and keep running along it!' },
    { at: [0.85, -60.6], radius: 1.4, text: '🐾 Another wall! Jump, hug the wall and run. Press jump at the end to leap off.' },
    { at: [0, -75], radius: 1.6, text: '🔦 A searchlight! Wait for it, then double jump up.' },
    { at: [0, -88.6], radius: 1.4, text: '🌀 A fan! Jump over the blade.' },
    { at: [-0.85, -91.8], radius: 1.2, text: '🐾 The biggest wall yet! Jump next to it and keep running.' },
    { at: [0, -109], radius: 1.4, text: '🧱 Old tiles! Keep running!' },
    { at: [0, -125.6], radius: 1.6, text: 'Almost there! Double jump up to the kitten.' },
  ],
  start: [0, 0, 2],
  roofs: [
    { x: 0, z: 0, w: 7, d: 7, top: 0, decor: ['chimney'] },
    { x: 0, z: -7.5, w: 5, d: 4, top: 2.6, decor: ['antenna'] },
    { x: 0, z: -17, w: 6, d: 5, top: 2.6 },
    { x: 1, z: -23, w: 5, d: 4, top: 1.6, decor: ['neonSign'] },
    { ...ARENA, decor: ['neonSign'] },
    // the first run-wall, on the left side of the big gap
    { x: -1.6, z: -49.4, w: 0.6, d: 12.2, top: 7, kind: 'wall' },
    { x: 0, z: -58.5, w: 5, d: 5, top: 0.4, decor: ['antenna'] },
    // the second run-wall, on the right side
    { x: 1.6, z: -66.9, w: 0.6, d: 10.2, top: 8, kind: 'wall' },
    { x: 0, z: -75, w: 5, d: 5, top: 1.6, decor: ['chimney'] },
    { x: 0, z: -82, w: 5, d: 5, top: 4, decor: ['waterTower'] },
    { x: 0, z: -90, w: 5, d: 5, top: 4 },
    // the third run-wall, on the left again
    { x: -1.6, z: -98.4, w: 0.6, d: 10.2, top: 9, kind: 'wall' },
    { x: 0, z: -107, w: 5, d: 5, top: 4, decor: ['antenna'] },
    { x: 0, z: -118, w: 6, d: 6, top: 4, decor: ['neonSign'] },
    { x: 0, z: -127, w: 5, d: 5, top: 6.8, decor: ['waterTower'] },
  ],
  crates: towerCrates,
  boss: {
    kind: 'squeaks',
    name: 'Squeaks the Rat Scout',
    arena: ARENA,
    start: [towers[0].x, towers[0].z],
    perches: towers,
    health: 10,
    reward: 'wallRun',
  },
  crumbles: [
    { x: 0, z: -10.3, size: 1.4, top: 2.6 },
    { x: 0, z: -11.7, size: 1.4, top: 2.6 },
    { x: 0, z: -13.1, size: 1.4, top: 2.6 },
    { x: 0, z: -110.9, size: 1.4, top: 4 },
    { x: 0, z: -112.5, size: 1.4, top: 4 },
    { x: 0, z: -114.1, size: 1.4, top: 4 },
  ],
  spinners: [
    { pivot: [-3, 2.6, -17], length: 3, speed: 1.5 },
    { pivot: [2.5, 4, -90], length: 2.8, speed: -1.6 },
  ],
  lasers: [{ from: [-1.4, -23.6], to: [3.4, -23.6], y: 1.6, low: 0.3, high: 2.05, period: 3.4 }],
  searchlights: [{ from: [-2, -75], to: [2, -75], y: 1.6, radius: 1, period: 4.5 }],
  coins: [
    [1.5, 0.8, -0.5],
    [0, 3.4, -7.5],
    [0, 3.4, -11.7],
    [2, 3.4, -18],
    [-4.3, 4.2, -32.5],
    [4.3, 4.2, -40],
    [-0.85, 4.6, -49],
    [0.85, 4.6, -67],
    [-1.5, 2.4, -76],
    [-1.5, 4.8, -82],
    [1.5, 4.8, -91],
    [-0.85, 6.4, -98],
    [0, 4.8, -112.5],
    [2, 4.8, -119],
    [-0.5, 7.6, -128],
  ],
  guards: [
    { from: [-1, -24.4], to: [3, -24.4], speed: 1.5 },
    { from: [-2.5, -119], to: [2.5, -119], speed: 1.8 },
  ],
  checkpoints: [
    [0, 0, 2],
    [0, 2.6, -15.5],
    [0, 0.4, -31],
    [0, 0.4, -58.5],
    [0, 1.6, -74.5],
    [0, 4, -88.6],
    [0, 4, -106.5],
  ],
  goal: [0.8, 6.8, -127.5],
  startPowers: ['doubleJump'],
  route: [
    { to: [0, 2.6, -7.5], double: true },
    { to: [0, 2.6, -17] },
    { to: [1, 1.6, -23] },
    { to: [0, 0.4, -31] },
    { to: [-4.3, 3.4, -32.5], jumpAt: 1.4, double: true },
    { defeatBoss: true },
    { to: [-0.85, 0.4, -41.6] },
    { to: [-0.85, 0.4, -58.5], wall: true },
    { to: [0.85, 0.4, -60.4] },
    { to: [0.85, 1.6, -75], wall: true },
    { to: [0.8, 4, -82.5], double: true },
    { to: [0, 4, -90] },
    { to: [-0.85, 4, -92.3] },
    { to: [-0.85, 4, -107], wall: true },
    { to: [0, 4, -109.4] },
    { to: [0, 4, -118] },
    { to: [0.8, 6.8, -127.5], double: true },
  ],
};
