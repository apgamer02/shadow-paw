// The shape of a mission. Missions are plain data, so new missions can be added without touching game code.
import type { Box, Vec3 } from '../../game/physics';
import type { ObstacleData } from '../../game/obstacles';
import { crateBoxes, type BossData, type Crate, type Power } from '../../game/boss';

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
  /**
   * 'plank' is a narrow wooden board between roofs, not a building.
   * 'wall' is a tall, thin brick wall with glowing paw marks: with the Wall Run power Miko runs along its side.
   */
  kind?: 'building' | 'plank' | 'wall' | 'dock';
  /** A wet, shiny roof where Miko slides. */
  slippery?: boolean;
  /** A building that does not reach the ground: its bottom is at this height (a low bridge or tunnel over the water). */
  bottom?: number;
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

/**
 * The path a robot player follows in the tests, to prove the mission can be finished.
 * - to: run (and jump at edges) to this point and land on it.
 * - jumpAt: jump when this close to the point (for hopping onto something taller, like an awning).
 * - bounce: this point is a bouncer; the step is done when Miko is launched.
 * - ride: wait for moving platform number N, ride it to the far end.
 */
export type RouteStep =
  | {
      to: Vec3;
      jumpAt?: number;
      bounce?: boolean;
      /** press jump again in the air (double jump) */
      double?: boolean;
      /** jump off the end of a run-wall */
      wall?: boolean;
      /** points (x, z) to head for on the way, in the air or on the ground (for wall-to-wall runs) */
      via?: [number, number][];
      /** throw the yarn at hooks on the way */
      yarn?: boolean;
      /** open the Glide Cape when no jumps are left, and glide there */
      glide?: boolean;
      /** while in warm air, hold still and let it lift Miko up to this height */
      rise?: number;
    }
  | { ride: number }
  /** stand still until a neon tile just lit up, a wind gust just stopped, a cheese press just went up, or a pulley lantern is right in front */
  | { wait: 'blink' | 'gust' | 'press' | 'hook' | 'firework'; index: number }
  /** jump onto a floating lantern of column N as it comes up, and ride it until Miko is this high */
  | { lantern: number; until: number }
  /** wait for crane N's platform to swing close to (x, z), hop on, and ride it until it is near the second point */
  | { crane: number; at: [number, number]; until: [number, number] }
  | { defeatBoss: true };

export interface Mission extends ObstacleData {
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
  route: RouteStep[];
  /** Powers Miko already has when the mission starts. */
  startPowers?: Power[];
  boss?: BossData;
  /** Market look: paper lanterns and striped stall roofs instead of plain rooftops. */
  setting?: 'rooftops' | 'market' | 'harbour';
  /** Harbour water at this height. Falling in sends Miko back, unless she can run on it (Splash Dash). */
  water?: { y: number };
  /** Glowing yarn hooks. With the Grappling Yarn power, jump near one and press jump again to swing to it. */
  hooks?: Vec3[];
  /** Where Shade stands watching (a story moment at the end of a chapter). */
  shade?: Vec3;
  /** Wooden crates on the boss roof. Miko can stand on them; Brutus crashes into them. Tall stacks are Squeaks's perches. */
  crates?: Crate[];
}

/** Every roof is a solid building from its top down to deep below the street. */
export const roofToBox = (r: Roof): Box => ({
  min: [r.x - r.w / 2, r.kind === 'plank' ? r.top - 0.2 : (r.bottom ?? -40), r.z - r.d / 2],
  max: [r.x + r.w / 2, r.top, r.z + r.d / 2],
  ...(r.kind === 'wall' ? { runWall: true } : {}),
  ...(r.slippery ? { slippery: true } : {}),
});

/** Where solid decorations sit on a roof. Shared by the 3D world and the physics, so what you see is what you can stand on. */
export interface Prop {
  kind: 'chimney' | 'waterTank';
  center: Vec3;
  size: Vec3;
}

export function roofProps(r: Roof): Prop[] {
  const props: Prop[] = [];
  const backZ = r.z - r.d / 2 + 0.9;
  for (const kind of r.decor ?? []) {
    if (kind === 'chimney') props.push({ kind: 'chimney', center: [r.x + r.w / 2 - 0.8, r.top + 0.6, backZ], size: [0.9, 1.2, 0.9] });
    if (kind === 'waterTower') props.push({ kind: 'waterTank', center: [r.x - r.w / 2 + 1.3, r.top + 2.3, backZ + 0.4], size: [1.5, 1.4, 1.5] });
  }
  return props;
}

export const propToBox = (p: Prop): Box => ({
  min: [p.center[0] - p.size[0] / 2, p.center[1] - p.size[1] / 2, p.center[2] - p.size[2] / 2],
  max: [p.center[0] + p.size[0] / 2, p.center[1] + p.size[1] / 2, p.center[2] + p.size[2] / 2],
});

/** Everything solid in a mission: the buildings plus chimneys and water tanks. */
export const missionBoxes = (roofs: Roof[], crates: Crate[] = []): Box[] => [
  ...roofs.map(roofToBox),
  ...roofs.flatMap((r) => roofProps(r).map(propToBox)),
  ...crates.flatMap((c) => crateBoxes([c], roofUnder(roofs, c.x, c.z)?.top ?? 0)),
];

/** Find the roof under a point, if any. */
export function roofUnder(roofs: Roof[], x: number, z: number): Roof | undefined {
  return roofs.find((r) => Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.d / 2);
}
