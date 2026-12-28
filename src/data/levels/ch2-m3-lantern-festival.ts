import type { Mission } from './types';

// Chapter 2, Mission 3: the Lantern Festival, the last mission of Chapter 2. No boss: a race over the canal
// using every Chapter 2 power, and the first look at Shade.
// Miko has the Double Jump, the Wall Run, the Grappling Yarn and the Glide Cape.
// New in this mission:
//   - floating lanterns (ride one up out of the canal, hop off before it drifts away)
//   - zip lines (jump to grab a festival wire and slide down)
//   - fireworks (rockets whoosh up and pop: don't glide or slide through a burst)
// Part 1: floating lanterns up to a high roof, a lookout, a long zip line down over the canal.
// Part 2: warm air up, a long glide past two fireworks, a zip line with a firework on it,
//         a yarn swing, and a last glide past a firework to the kitten.

export const ch2LanternFestival: Mission = {
  id: 'ch2-m3-lantern-festival',
  chapter: 2,
  title: 'The Lantern Festival',
  setting: 'market',
  intro:
    'Grandma Owl hoots: "Tonight is the Lantern Festival over the canal! Big Cheese told us something strange: a masked cat paid him to keep the scrolls busy... A sixth kitten floated away on a lantern string and is stuck on the far side. Use EVERY power you have!"',
  outro:
    'You rescued the sixth kitten! Far away, on a tall roof by the harbour, a masked cat watches you... then is gone in a puff of smoke. Grandma Owl whispers: "Shade. He is heading for the harbour." Chapter 2 complete!',
  objective: 'Cross the Lantern Festival and rescue the kitten on the far side of the canal.',
  hint: 'Ride a floating lantern up, then hop off. Jump to grab a zip line. Open your Glide Cape over the warm air, and stay away from fireworks when they pop!',
  tips: [
    { at: [0, -2], radius: 1.8, text: '🏮 Floating lanterns! Jump onto one when it comes up, ride it, and hop off onto the high roof before it drifts away.' },
    { at: [0, -16.2], radius: 1.4, text: '🎢 A zip line! Jump off the edge and grab the wire. Press jump to let go early.' },
    { at: [0, -36.2], radius: 1.4, text: '🎆 Warm air, then fireworks! Rise up, glide, and steer around the pops. Press jump again to close your cape and drop onto a roof.' },
    { at: [0, -65.6], radius: 1.4, text: '🎆🎢 A firework pops right over the zip line. Wait for the BOOM, then go!' },
    { at: [0, -85.6], radius: 1.4, text: '🧶 A yarn hook! Jump, then press jump near it to swing up.' },
    { at: [0, -96.2], radius: 1.4, text: '🐱 The kitten is across the canal! One more long glide. Watch the firework!' },
  ],
  start: [0, 0, 2],
  roofs: [
    { x: 0, z: 0, w: 7, d: 7, top: 0, decor: ['neonSign'] },
    { x: 0, z: -15, w: 5, d: 6, top: 5.6, decor: ['chimney'] },
    { x: 0, z: -37, w: 5, d: 6, top: 0.6 },
    { x: 0, z: -64, w: 5, d: 6, top: 3.6, decor: ['antenna'] },
    { x: 0, z: -84, w: 5, d: 6, top: 0.6, decor: ['neonSign'] },
    { x: 0, z: -94, w: 5, d: 7, top: 5.6, decor: ['chimney'] },
    { x: 0, z: -118, w: 5, d: 6, top: 3.6, decor: ['waterTower'] },
    // the far roof by the harbour, where Shade watches
    { x: 3, z: -136, w: 4, d: 4, top: 9.6, decor: ['antenna'] },
  ],
  lanterns: [{ x: 0, z: -7.6, size: 1.8, from: -6, to: 8, period: 9, count: 3 }],
  ziplines: [
    [
      [0, 7.6, -18.3],
      [0, 2.8, -33.5],
    ],
    [
      [0, 5.6, -67.3],
      [0, 2.8, -80.5],
    ],
  ],
  updrafts: [{ x: 0, z: -38.5, radius: 1.8, y: 0.6, height: 11, lift: 7 }],
  fireworks: [
    { x: -1.5, y: 9.5, z: -47, radius: 2, period: 3, offset: 0 },
    { x: 1.5, y: 7.5, z: -55, radius: 2, period: 3, offset: 1.5 },
    { x: 0, y: 3.4, z: -74, radius: 1.6, period: 3.4, offset: 0.4 },
    { x: 0, y: 7.5, z: -106, radius: 2, period: 2.8, offset: 0.9 },
  ],
  hooks: [[0, 7.8, -89]],
  shade: [3, 9.6, -136],
  coins: [
    [1.5, 0.8, -0.5],
    [0, 3.5, -7.6],
    [-1.5, 6.4, -15],
    [0, 4.2, -26],
    [1.5, 1.4, -37],
    [0, 11, -38.5],
    [-1.5, 4.4, -64],
    [0, 3.2, -74],
    [1.5, 1.4, -84],
    [-1.5, 6.4, -94],
    [2.6, 7.4, -106],
    [-0.5, 4.4, -119.5],
  ],
  guards: [
    { from: [-2, -15.6], to: [2, -15.6], speed: 1.8 },
    { from: [-2, -64.6], to: [2, -64.6], speed: 1.9 },
    { from: [-2, -94.6], to: [2, -94.6], speed: 2 },
  ],
  checkpoints: [
    [0, 0, 2],
    [0, 5.6, -13],
    [0, 0.6, -35.5],
    [0, 3.6, -62],
    [0, 0.6, -82],
    [0, 5.6, -92],
  ],
  goal: [0, 3.6, -119],
  startPowers: ['doubleJump', 'wallRun', 'grapplingYarn', 'glideCape'],
  route: [
    { to: [0, 0, -3] },
    { lantern: 0, until: 5.5 },
    { to: [0, 5.6, -13.5] },
    { to: [0, 5.6, -17.4] },
    { to: [0, 0.6, -36] },
    { to: [0, 0.6, -38.5] },
    { to: [0, 3.6, -64], glide: true, jumpAt: 99, rise: 11.3, via: [[2.5, -47], [-2, -55]] },
    { to: [0, 3.6, -66.4] },
    { wait: 'firework', index: 2 },
    { to: [0, 0.6, -84] },
    { to: [0, 0.6, -86.5] },
    { to: [0, 5.6, -94], yarn: true },
    { to: [0, 5.6, -97] },
    { to: [0, 3.6, -119], glide: true, via: [[2.6, -106]] },
  ],
};
