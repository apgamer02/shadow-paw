// The shape of a mission. Missions are plain data, so new missions can be added without touching game code.
import type { Box, Vec3 } from '../../game/physics';

export interface Roof {
  /** Center of the roof */
  x: number;
  z: number;
  /** Width (left to right) and depth (front to back) */
  w: number;
  d: number;
  /** Height of the roof's top surface */
  top: number;
  /** Optional decorations on this roof */
  decor?: ('chimney' | 'waterTower' | 'antenna' | 'neonSign')[];
}

export interface Guard {
  /** A Rat Gang lookout walks back and forth between these two points on its roof. */
  from: [number, number];
  to: [number, number];
  /** Walking speed before the difficulty multiplier. */
  speed: number;
}

export interface Tip {
  /** Show this tip once when Miko comes within radius of this point. */
  at: [number, number];
  radius: number;
  text: string;
}

export interface Mission {
  id: string;
  chapter: number;
  title: string;
  /** Short story text shown before the mission starts. */
  intro: string;
  /** Text shown when the mission is completed. */
  outro: string;
  /** The goal in a few words, always shown on screen. */
  objective: string;
  /** One tip from Grandma Owl (shown on Easy and Medium). */
  hint: string;
  /** Short tips that pop up at the right place the first time. */
  tips: Tip[];
  start: Vec3;
  roofs: Roof[];
  coins: Vec3[];
  guards: Guard[];
  checkpoints: Vec3[];
  /** Where the lost kitten is waiting. Reaching it completes the mission. */
  goal: Vec3;
}

/** Every roof is a solid building from its top down to deep below the street. */
export const roofToBox = (r: Roof): Box => ({
  min: [r.x - r.w / 2, -40, r.z - r.d / 2],
  max: [r.x + r.w / 2, r.top, r.z + r.d / 2],
});

/** Find the roof under a point, if any. */
export function roofUnder(roofs: Roof[], x: number, z: number): Roof | undefined {
  return roofs.find((r) => Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.d / 2);
}
