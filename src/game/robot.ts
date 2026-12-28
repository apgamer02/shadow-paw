// Boss rules (no graphics) for Big Cheese, the boss of the Night Market, in his giant cheese robot.
//  - WALK: the robot stomps slowly after Miko. It is too big to walk through.
//  - WIND-UP: it lifts one huge foot (the warning). Then it STOMPS: a shockwave ring rolls out across the floor.
//    Jump over the ring!
//  - After two stomps the robot OVERHEATS and is STUCK: steam hisses out and its glowing gears pop out of its sides.
//    The gears are too high to claw. Jump near the robot and press jump again: the Grappling Yarn yanks a gear out.
//  - Each gear pulled out makes the robot wobble. With half its gears gone it gets FURIOUS: it walks faster and
//    stomps three times in a row.
// When the last gear comes out the robot sits down with a clunk, Big Cheese climbs out, waves a white napkin
// and gives back the stolen scroll. Nobody gets hurt.
import type { BossData } from './boss';

export type RobotPhase = 'walk' | 'windup' | 'stomp' | 'stuck' | 'wobble' | 'defeated';
export type RobotEvent = 'windup' | 'stomp' | 'hit-miko' | 'stuck' | 'recover' | 'gear' | 'furious' | 'defeated';

export const ROBOT = {
  walkSpeed: 1.5,
  furiousWalkSpeed: 2.2,
  walkTime: 2.6,
  windupTime: 0.95,
  /** A shorter wind-up between stomps in a row. */
  againWindup: 0.6,
  /** Pause after each stomp. */
  stompPause: 0.45,
  stomps: 2,
  furiousStomps: 3,
  /** How fast the shockwave ring grows, and how far it goes. */
  waveSpeed: 6.5,
  waveMax: 12,
  /** Jump higher than this above the floor to clear a shockwave. */
  waveHeight: 0.55,
  /** Half the thickness of the shockwave ring. */
  waveBand: 0.35,
  stuckTime: 3.8,
  wobbleTime: 0.9,
  /** Miko cannot walk through the robot: it is a cylinder this wide and tall. */
  radius: 1.3,
  height: 3.8,
  /** Where the gears stick out when the robot overheats: height above the floor, and distance from its middle. */
  gearHeight: 3.2,
  gearOut: 1.35,
  /** The yarn reaches a gear this far away. */
  yankRange: 6,
};

export interface Wave {
  x: number;
  z: number;
  r: number;
  hit: boolean;
}

export interface RobotState {
  data: BossData;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  phase: RobotPhase;
  timer: number;
  /** Stomps done in this round. */
  stomps: number;
  waves: Wave[];
  /** true = this gear is still in the robot. */
  gears: boolean[];
  furious: boolean;
  defeated: boolean;
  flash: number;
}

export const robotHp = (s: RobotState): number => s.gears.filter(Boolean).length;
export const robotMaxHp = (s: RobotState): number => s.gears.length;

export function createRobot(data: BossData, health: number): RobotState {
  const n = Math.max(3, Math.min(6, Math.round(health)));
  return {
    data,
    x: data.start[0],
    z: data.start[1],
    dirX: 0,
    dirZ: 1,
    phase: 'walk',
    timer: ROBOT.walkTime,
    stomps: 0,
    waves: [],
    gears: Array.from({ length: n }, () => true),
    furious: false,
    defeated: false,
    flash: 0,
  };
}

/** Where gear k sticks out of the robot. The gears sit around its middle and turn with it. */
export function gearPoint(s: RobotState, k: number): [number, number, number] {
  const a = Math.atan2(s.dirX, s.dirZ) + (k / s.gears.length) * Math.PI * 2 + Math.PI / s.gears.length;
  return [s.x + Math.sin(a) * ROBOT.gearOut, s.data.arena.top + ROBOT.gearHeight, s.z + Math.cos(a) * ROBOT.gearOut];
}

/** The gear the yarn could yank right now (only while the robot is stuck), or -1. */
export function gearInReach(s: RobotState, miko: { x: number; y: number; z: number }): number {
  if (s.phase !== 'stuck') return -1;
  let best = -1;
  let bestD = ROBOT.yankRange;
  s.gears.forEach((inside, k) => {
    if (!inside) return;
    const [gx, gy, gz] = gearPoint(s, k);
    const d = Math.hypot(gx - miko.x, gy - miko.y, gz - miko.z);
    if (d < bestD) {
      best = k;
      bestD = d;
    }
  });
  return best;
}

export interface GearYank {
  ok: boolean;
  furious: boolean;
  defeated: boolean;
}

/** The yarn yanks gear k out of the robot. Only works while it is stuck. */
export function yankGear(s: RobotState, k: number): GearYank {
  const r: GearYank = { ok: false, furious: false, defeated: false };
  if (s.phase !== 'stuck' || !s.gears[k]) return r;
  s.gears[k] = false;
  r.ok = true;
  s.flash = 0.3;
  const left = robotHp(s);
  if (left === 0) {
    s.phase = 'defeated';
    s.defeated = true;
    s.waves.length = 0;
    r.defeated = true;
    return r;
  }
  if (!s.furious && left <= s.gears.length / 2) {
    s.furious = true;
    r.furious = true;
  }
  s.phase = 'wobble';
  s.timer = ROBOT.wobbleTime;
  s.stomps = 0;
  return r;
}

/**
 * Move the robot forward in time.
 * @param speedMul difficulty speed multiplier
 * @param stunMul difficulty multiplier for how long the robot stays stuck (your chance to pull gears)
 */
export function updateRobot(s: RobotState, dt: number, miko: { x: number; y: number; z: number }, speedMul = 1, stunMul = 1): RobotEvent[] {
  const ev: RobotEvent[] = [];
  const a = s.data.arena;
  s.flash = Math.max(0, s.flash - dt);

  // shockwave rings roll out across the floor
  for (let i = s.waves.length - 1; i >= 0; i--) {
    const w = s.waves[i];
    w.r += ROBOT.waveSpeed * speedMul * dt;
    if (w.r > ROBOT.waveMax) {
      s.waves.splice(i, 1);
      continue;
    }
    const d = Math.hypot(miko.x - w.x, miko.z - w.z);
    const low = miko.y < a.top + ROBOT.waveHeight && miko.y > a.top - 0.3;
    const onFloor = Math.abs(miko.x - a.x) < a.w / 2 + 0.3 && Math.abs(miko.z - a.z) < a.d / 2 + 0.3;
    if (!w.hit && low && onFloor && Math.abs(d - w.r) < ROBOT.waveBand) {
      w.hit = true;
      ev.push('hit-miko');
    }
  }
  if (s.defeated) return ev;

  const dx = miko.x - s.x;
  const dz = miko.z - s.z;
  const dist = Math.hypot(dx, dz) || 1;
  if (s.phase === 'walk' || s.phase === 'windup') {
    // turn to face Miko
    s.dirX = dx / dist;
    s.dirZ = dz / dist;
  }
  s.timer -= dt * (s.phase === 'stuck' ? 1 / stunMul : speedMul);

  if (s.phase === 'walk') {
    if (dist > ROBOT.radius + 1.4) {
      const sp = (s.furious ? ROBOT.furiousWalkSpeed : ROBOT.walkSpeed) * speedMul * dt;
      s.x += s.dirX * sp;
      s.z += s.dirZ * sp;
      // stay on the factory floor
      const m = ROBOT.radius + 0.4;
      s.x = Math.max(a.x - a.w / 2 + m, Math.min(a.x + a.w / 2 - m, s.x));
      s.z = Math.max(a.z - a.d / 2 + m, Math.min(a.z + a.d / 2 - m, s.z));
    }
    if (s.timer <= 0) {
      s.phase = 'windup';
      s.timer = ROBOT.windupTime;
      ev.push('windup');
    }
  } else if (s.phase === 'windup') {
    if (s.timer <= 0) {
      s.phase = 'stomp';
      s.timer = ROBOT.stompPause;
      s.stomps++;
      s.waves.push({ x: s.x, z: s.z, r: ROBOT.radius * 0.8, hit: false });
      ev.push('stomp');
    }
  } else if (s.phase === 'stomp') {
    if (s.timer <= 0) {
      if (s.stomps < (s.furious ? ROBOT.furiousStomps : ROBOT.stomps)) {
        s.phase = 'windup';
        s.timer = ROBOT.againWindup;
        ev.push('windup');
      } else {
        // all that stomping made it overheat: gears out!
        s.phase = 'stuck';
        s.timer = ROBOT.stuckTime;
        s.stomps = 0;
        ev.push('stuck');
      }
    }
  } else if (s.phase === 'stuck') {
    if (s.timer <= 0) {
      s.phase = 'walk';
      s.timer = ROBOT.walkTime;
      ev.push('recover');
    }
  } else if (s.phase === 'wobble') {
    if (s.timer <= 0) {
      s.phase = 'walk';
      s.timer = ROBOT.walkTime * 0.6;
    }
  }
  return ev;
}

/** Push Miko out of the robot's body (she cannot walk through it). Returns true if she was pushed. */
export function pushOut(s: RobotState, miko: { x: number; y: number; z: number }): boolean {
  const top = s.data.arena.top;
  if (miko.y > top + ROBOT.height || miko.y < top - 0.5) return false;
  const dx = miko.x - s.x;
  const dz = miko.z - s.z;
  const d = Math.hypot(dx, dz);
  const min = ROBOT.radius + 0.35;
  if (d >= min) return false;
  const ux = d > 0.001 ? dx / d : 0;
  const uz = d > 0.001 ? dz / d : 1;
  miko.x = s.x + ux * min;
  miko.z = s.z + uz * min;
  return true;
}
