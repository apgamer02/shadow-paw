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
  hint: 'Run toward the edge and press jump just before it to clear the gaps. Wait until a lookout walks away before you sneak past.',
  start: [0, 0, 2],
  roofs: [
    { x: 0, z: 0, w: 8, d: 8, top: 0, decor: ['waterTower', 'chimney'] },
    { x: 1, z: -8.5, w: 6, d: 5, top: 0.8, decor: ['antenna'] },
    { x: -1, z: -16, w: 6, d: 6, top: 0.2, decor: ['chimney'] },
    { x: 3, z: -23, w: 5, d: 4, top: 1.2 },
    { x: 0, z: -31, w: 10, d: 8, top: 0.6, decor: ['neonSign', 'chimney'] },
    { x: 0, z: -40, w: 5, d: 5, top: 1.4, decor: ['antenna'] },
    { x: 0, z: -48, w: 6, d: 6, top: 0.8, decor: ['waterTower'] },
  ],
  coins: [
    [2, 0.8, -1],
    [1, 1.6, -8.5],
    [3, 1.6, -9.5],
    [-2.5, 1.0, -16],
    [3, 2.0, -23],
    [-3.5, 1.4, -29],
    [3.5, 1.4, -33],
    [0, 2.2, -40],
  ],
  guards: [
    { from: [-3.2, -16], to: [1.5, -16], speed: 1.8 },
    { from: [-4, -31], to: [4, -31], speed: 2.4 },
  ],
  checkpoints: [
    [0, 0, 2],
    [0, 0.6, -28.5],
  ],
  goal: [0, 0.8, -49.5],
};
