import type { Mission } from './types';

// Chapter 1, Mission 1. A first, short mission to learn running, jumping and sneaking.
// Miko runs "forward" toward negative z.
export const ch1LostKitten: Mission = {
  id: 'ch1-m1-lost-kitten',
  chapter: 1,
  title: 'The Lost Kitten',
  intro:
    "A tiny kitten is crying somewhere across the rooftops. Grandma Owl says: \"A Shadow Paw never leaves anyone behind. Bring the kitten home before sunrise, and don't let the Rat Gang lookouts see you!\"",
  outro: 'You found the kitten! It purrs and snuggles into your scarf. Grandma Owl hoots proudly: "That is the first step of a true Shadow Paw."',
  objective: 'Find the lost kitten. Follow the blue light!',
  hint: 'Run toward the edge and press jump just before it. Watch your shadow to see where you will land.',
  tips: [
    { at: [0, -2.5], radius: 2, text: 'Press SPACE (or tap JUMP) near the edge to jump to the next roof!' },
    { at: [-1, -11.5], radius: 2.5, text: '🐀 A Rat Gang lookout! Sneak past, or fight: pounce on its head or press F (SWIPE) to swipe. Hit it twice to chase it away!' },
    { at: [0, -31.5], radius: 2, text: 'Almost there! The kitten is under the blue light.' },
  ],
  start: [0, 0, 2],
  roofs: [
    { x: 0, z: 0, w: 8, d: 8, top: 0, decor: ['waterTower', 'chimney'] },
    { x: 1, z: -7.5, w: 6, d: 5, top: 0.6, decor: ['antenna'] },
    { x: -1, z: -14, w: 6, d: 6, top: 0.2, decor: ['chimney'] },
    { x: 2.5, z: -20.5, w: 5, d: 4, top: 1.0 },
    { x: 0, z: -28.5, w: 10, d: 8, top: 0.6, decor: ['neonSign', 'chimney'] },
    { x: 0, z: -37, w: 5, d: 5, top: 1.4, decor: ['antenna'] },
    { x: 0, z: -45, w: 6, d: 6, top: 0.8, decor: ['waterTower'] },
  ],
  coins: [
    [2, 0.8, -1],
    [1, 1.4, -7.5],
    [3, 1.4, -8.5],
    [-2.5, 1.0, -14],
    [2.5, 1.8, -20.5],
    [-3.5, 1.4, -26.5],
    [3.5, 1.4, -30.5],
    [0, 2.2, -37],
    [4.2, 2.6, -31.6],
  ],
  guards: [
    { from: [-3.2, -14], to: [1.5, -14], speed: 1.6 },
    { from: [-4, -28.5], to: [4, -28.5], speed: 2.2 },
  ],
  checkpoints: [
    [0, 0, 2],
    [0, 0.6, -25.5],
  ],
  goal: [0, 0.8, -46.5],
};
