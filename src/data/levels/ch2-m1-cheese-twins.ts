import type { Crate, Perch } from '../../game/boss';
import type { Mission } from './types';

// Chapter 2, Mission 1: the Night Market. Miko already has the Double Jump and the Wall Run.
// New in this mission:
//   - spinning stall tops (round market roofs that turn and carry you around)
//   - wall-to-wall runs (leap from one paw-mark wall to another)
//   - the Cheese Twins boss: cheese wheels to jump, towers you can only reach with a wall run
//   - the Grappling Yarn power: swing to glowing hooks over gaps too wide and too high to jump
// Part 1: a spinning stall, a lookout, a wall-to-wall run, a belt with a flower pot, a faster spinning stall.
// Part 2: the Cheese Twins in the market square.
// Part 3: yarn hooks, a chain of two hooks, a fast spinning stall with a pot, and one big swing up to the kitten.

const ARENA = { x: 0, z: -68.6, w: 14, d: 14, top: 0.6 };
const towers: Perch[] = [
  { x: -3.7, z: -70.1, height: 4.6, size: 4.6 },
  { x: 3.7, z: -70.1, height: 4.6, size: 4.6 },
];
const towerCrates: Crate[] = towers.map((t) => ({ x: t.x, z: t.z, size: t.size ?? 2, height: t.height }));

export const ch2CheeseTwins: Mission = {
  id: 'ch2-m1-cheese-twins',
  chapter: 2,
  title: 'The Cheese Twins',
  setting: 'market',
  intro:
    'Grandma Owl hoots: "The Night Market! Lanterns, stalls and the smell of cheese. The Cheese Twins, Cheddar and Brie, stole a Shadow Paw scroll and hid on two tall towers in the market square. A fourth kitten is stuck on the highest stall roof. Use your Wall Run!"',
  outro:
    'Cheddar and Brie sit down and share a big slice of cheese with you. "Sorry! We only wanted the scroll because it looked like a cheese label." You rescued the fourth kitten and learned the Grappling Yarn!',
  objective: 'Beat the Cheese Twins and rescue the kitten on the highest stall.',
  hint: 'Jump over the rolling cheese wheels. Wall Run along a glowing paw wall, then jump off it onto a tower to corner a twin, and claw them with F!',
  tips: [
    { at: [0, -2.5], radius: 2, text: '🏮 Welcome to the Night Market! That round stall top SPINS and carries you around. Keep running straight.' },
    { at: [0, -16.3], radius: 1.4, text: '🐾🐾 Two walls! Run along the first one, leap across to the second, and run again.' },
    { at: [0, -40.6], radius: 1.4, text: '🛤🪴 A belt and a falling flower pot. Watch for the shadow!' },
    { at: [0, -53.6], radius: 1.4, text: '🌀 This stall spins faster, and the other way!' },
    { at: [0, -62.8], radius: 2.2, text: '🧀 The Cheese Twins! JUMP over the cheese wheels. Wall Run along a glowing wall, then jump off onto a tower to corner a twin. Claw them with F!' },
    { at: [0, -74.8], radius: 1.6, text: 'That roof is much too high and far. Beat the twins to win the scroll they stole!' },
    { at: [0, -85.3], radius: 1.4, text: '🧶 Two hooks in a row! Swing to the first, then press jump again near the second.' },
    { at: [0, -105.3], radius: 1.4, text: '🌀🪴 A fast spinning stall with a flower pot on it!' },
    { at: [0, -117.2], radius: 1.4, text: '🧶 One big swing up to the kitten! Jump, then press jump near the hook.' },
  ],
  start: [0, 0, 2],
  roofs: [
    { x: 0, z: 0, w: 7, d: 7, top: 0, decor: ['neonSign'] },
    { x: 0, z: -14.6, w: 6, d: 5, top: 0.6, decor: ['chimney'] },
    { x: -1.6, z: -22, w: 0.6, d: 8, top: 7, kind: 'wall' },
    { x: 1.6, z: -31.2, w: 0.6, d: 8, top: 7, kind: 'wall' },
    { x: 0, z: -38.6, w: 6, d: 6, top: 0.6, decor: ['antenna'] },
    { x: 0, z: -51.1, w: 6, d: 7, top: 0.6, decor: ['neonSign'] },
    { ...ARENA },
    // the tall paw-mark walls next to the twins' towers
    { x: -4.7, z: -64.7, w: 0.6, d: 4.6, top: 7, kind: 'wall' },
    { x: 4.7, z: -64.7, w: 0.6, d: 4.6, top: 7, kind: 'wall' },
    { x: 0, z: -82.6, w: 5, d: 7, top: 5.6, decor: ['antenna'] },
    { x: 0, z: -103.1, w: 5, d: 6, top: 5.4, decor: ['chimney'] },
    { x: 0, z: -115.6, w: 5, d: 5, top: 5.4 },
    { x: 0.5, z: -126, w: 5, d: 5, top: 10.6, decor: ['waterTower'] },
  ],
  crates: towerCrates,
  boss: {
    kind: 'twins',
    name: 'The Cheese Twins',
    arena: ARENA,
    start: [towers[0].x, towers[0].z],
    perches: towers,
    health: 10,
    reward: 'grapplingYarn',
  },
  turntables: [
    { x: 0, z: -8.4, radius: 2.5, top: 0.6, speed: 0.9 },
    { x: 0, z: -58.1, radius: 2.5, top: 0.6, speed: -1.3 },
    { x: 0, z: -109.6, radius: 2.4, top: 5.4, speed: 1.7 },
  ],
  belts: [{ x: 0, z: -44.6, w: 2.4, d: 6, top: 0.6, push: [-2.2, 0] }],
  pots: [
    { x: 0, z: -45.2, y: 0.6, period: 2.6, offset: 0 },
    { x: 0, z: -109.6, y: 5.4, period: 2.4, offset: 0.8 },
  ],
  hooks: [
    [0, 7.8, -77.6],
    [0, 8.6, -89.6],
    [0, 8.6, -96.6],
    [0, 12.8, -121],
  ],
  coins: [
    [1.5, 0.8, -0.5],
    [-1.5, 1.4, -14.6],
    [-0.85, 3.2, -22],
    [0.85, 3.2, -31.2],
    [2, 1.4, -38.6],
    [-2, 1.4, -51.1],
    [-3.7, 6.0, -70.1],
    [3.7, 6.0, -70.1],
    [1.5, 6.4, -82.6],
    [-1.5, 6.2, -103.1],
    [1.5, 6.2, -115.6],
    [-0.5, 11.4, -126.5],
  ],
  guards: [
    { from: [-2.5, -15], to: [2.5, -15], speed: 1.6 },
    { from: [-2.5, -51.6], to: [2.5, -51.6], speed: 1.8 },
    { from: [-2, -116], to: [2, -116], speed: 1.6 },
  ],
  checkpoints: [
    [0, 0, 2],
    [0, 0.6, -13.4],
    [0, 0.6, -37],
    [0, 0.6, -63],
    [0, 5.6, -80.6],
    [0, 5.4, -101.6],
  ],
  goal: [0.5, 10.6, -126.5],
  startPowers: ['doubleJump', 'wallRun'],
  route: [
    { to: [0, 0.6, -13] },
    { to: [-0.85, 0.6, -16.8] },
    { to: [0, 0.6, -38.6], wall: true, via: [[-0.85, -25.6], [0.85, -27.6], [0.85, -35.1]] },
    { to: [0, 0.6, -48.6] },
    { to: [0, 0.6, -63] },
    { defeatBoss: true },
    { to: [0, 0.6, -75.2] },
    { to: [0, 5.6, -82.6], yarn: true },
    { to: [0, 5.4, -103.1], yarn: true },
    { to: [0, 5.4, -115.6] },
    { to: [0.5, 10.6, -126.5], yarn: true },
  ],
};
