import type { Crate, Perch } from '../../game/boss';
import type { Mission } from './types';

// Chapter 1, Mission 3: the second boss. Miko runs toward negative z and already has the Double Jump.
// Part 1 uses the Double Jump right away: a tall roof, crumbling tiles, a spinning fan, a laser and a lookout.
// Part 2 is Squeaks the Rat Scout on his crate towers. The towers are too high for one jump: double jump up to him!
// Part 3: the gaps are too wide even for a sprint double jump, but each has a tall wall with glowing paw marks.
// Win Wall Run from Squeaks and run along the walls.
// New in this mission: rolling barrels (part 1) and a wet, slippery roof (part 4).
// Part 4 mixes everything: barrels on the slippery roof, sliding into a wall run,
// a backwards belt with falling flower pots, and wind over the last double jump.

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
    { at: [0, -15], radius: 1.4, text: '🛢 Rolling barrels! The Rat Gang rolls them across the roof. Jump over them!' },
    { at: [1, -21.6], radius: 1.6, text: '🔴 A Rat Gang laser! Run under it when it goes up, or jump over it when it is low.' },
    { at: [0, -31], radius: 2.4, text: '🐀 Squeaks! When you see a red ring under you, MOVE: an acorn is coming. Double jump onto his tower to scare him!' },
    { at: [-0.85, -42], radius: 1.8, text: 'That gap is too wide to jump! Beat Squeaks to win the scroll he is hiding.' },
    { at: [-0.85, -42.2], radius: 1.2, text: '🧱🐾 With Wall Run: jump next to the glowing wall and keep running along it!' },
    { at: [0.85, -60.6], radius: 1.4, text: '🐾 Another wall! Jump, hug the wall and run. Press jump at the end to leap off.' },
    { at: [0, -75], radius: 1.6, text: '🔦 A searchlight! Wait for it, then double jump up.' },
    { at: [0, -84], radius: 1.2, text: '💧 A wet, SLIPPERY roof with barrels! You slide, so start turning and stopping early.' },
    { at: [-0.85, -95], radius: 1.1, text: '🐾 Slide right into a wall run!' },
    { at: [0, -111.4], radius: 1.4, text: '🛤🪴 A backwards belt AND falling flower pots! Watch the shadows.' },
    { at: [0, -124.3], radius: 1.4, text: '💨 Wind! Wait for it to stop, then double jump to the kitten.' },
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
    { x: 0, z: -91, w: 5, d: 9, top: 4, slippery: true },
    // the third run-wall, on the left again
    { x: -1.6, z: -101.5, w: 0.6, d: 10.6, top: 9, kind: 'wall' },
    { x: 0, z: -109.5, w: 5, d: 5, top: 4, decor: ['antenna'] },
    { x: 0, z: -121.5, w: 6, d: 7, top: 4, decor: ['neonSign'] },
    { x: 0, z: -131, w: 5, d: 5, top: 6.8, decor: ['waterTower'] },
  ],
  barrels: [
    { from: [-3.2, -17.4], to: [3.2, -17.4], y: 2.6, period: 2.6, count: 2 },
    { from: [-2.7, -90.2], to: [2.7, -90.2], y: 4, period: 2.3, count: 2 },
    { from: [2.7, -92.4], to: [-2.7, -92.4], y: 4, period: 2.1, count: 2 },
  ],
  belts: [{ x: 0, z: -115, w: 2.4, d: 6, top: 4, push: [0, 2.4] }],
  pots: [
    { x: 0, z: -113.6, y: 4, period: 2.6, offset: 0 },
    { x: 0, z: -116.6, y: 4, period: 2.6, offset: 1.3 },
  ],
  gusts: [{ x: 0, z: -126.8, w: 7, d: 3.6, y: 3.5, height: 6, push: [4.5, 0], period: 3.4, on: 0.4, offset: 0 }],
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
    [-0.85, 6.4, -101],
    [1.5, 4.8, -110],
    [2, 4.8, -122],
    [-0.5, 7.6, -131.5],
  ],
  guards: [
    { from: [-1, -24.4], to: [3, -24.4], speed: 1.5 },
    { from: [-2.5, -121], to: [2.5, -121], speed: 1.8 },
  ],
  checkpoints: [
    [0, 0, 2],
    [0, 2.6, -15.5],
    [0, 0.4, -31],
    [0, 0.4, -58.5],
    [0, 1.6, -74.5],
    [0, 4, -88],
    [0, 4, -109],
    [0, 4, -119.6],
  ],
  goal: [0.8, 6.8, -131.5],
  startPowers: ['doubleJump'],
  route: [
    { to: [0, 2.6, -7.5], double: true },
    { to: [0, 2.6, -15.2] },
    { to: [1, 1.6, -23] },
    { to: [0, 0.4, -31] },
    { to: [-4.3, 3.4, -32.5], jumpAt: 1.4, double: true },
    { defeatBoss: true },
    { to: [-0.85, 0.4, -41.6] },
    { to: [-0.85, 0.4, -58.5], wall: true },
    { to: [0.85, 0.4, -60.4] },
    { to: [0.85, 1.6, -75], wall: true },
    { to: [0.8, 4, -82.5], double: true },
    { to: [-0.85, 4, -87.6] },
    { to: [-0.85, 4, -109.5], wall: true },
    { to: [0, 4, -119.6] },
    { to: [0, 4, -124.4] },
    { wait: 'gust', index: 0 },
    { to: [0.8, 6.8, -131.5], double: true },
  ],
};
