// Moving and dangerous things on the rooftops. No graphics code here, so tests can run them.
//  - Movers: window-washer platforms that carry Miko across wide gaps.
//  - Bouncers: striped shop awnings that launch Miko high up.
//  - Crumbles: old roof tiles that break a moment after Miko steps on them.
//  - Spinners: big rooftop fans with a spinning blade to jump over.
//  - Searchlights: Rat Gang lights sweeping the roof. Don't get caught in the light.
//  - Steam vents: roof grates that puff hot steam every few seconds. Cross between puffs.
//  - Laser tripwires: Rat Gang alarm beams that slide up and down. Run under or jump over.
//  - Swinging signs: an old shop sign on a chain swinging across the path. Time your run.
import type { Body, Box, Vec3 } from './physics';
import { PHYS } from './physics';

export interface Mover {
  /** Size of the platform. */
  size: Vec3;
  /** Center of the top surface at each end of the ride. */
  from: Vec3;
  to: Vec3;
  /** Seconds for a full trip there and back. */
  period: number;
}

export interface Bouncer {
  x: number;
  z: number;
  w: number;
  d: number;
  /** Roof height under the awning. */
  base: number;
  /** Height of the awning's top. */
  top: number;
  /** Launch speed. 15 lifts Miko about 3.7 above the awning. */
  power: number;
}

export interface Crumble {
  x: number;
  z: number;
  size: number;
  top: number;
}

export interface Spinner {
  /** The fan's hub, on the roof surface. */
  pivot: Vec3;
  length: number;
  /** Radians per second. */
  speed: number;
}

export interface Searchlight {
  from: [number, number];
  to: [number, number];
  /** Roof height the light shines on. */
  y: number;
  radius: number;
  period: number;
}

export interface Vent {
  x: number;
  z: number;
  size: number;
  /** Roof height. */
  y: number;
  /** Seconds for one off-and-on cycle. */
  period: number;
  /** Part of the cycle (0..1) when steam is blowing. */
  on: number;
  /** Shift in seconds, so neighboring vents take turns. */
  offset: number;
}

export interface Laser {
  /** The two posts. */
  from: [number, number];
  to: [number, number];
  /** Roof height. */
  y: number;
  /** Lowest and highest beam height above the roof. */
  low: number;
  high: number;
  period: number;
}

export interface Swing {
  /** Where the chain hangs from. */
  pivot: Vec3;
  length: number;
  /** Swing angle either side, in radians. */
  amplitude: number;
  period: number;
}

export interface ObstacleData {
  vents?: Vent[];
  lasers?: Laser[];
  swings?: Swing[];
  movers?: Mover[];
  bouncers?: Bouncer[];
  crumbles?: Crumble[];
  spinners?: Spinner[];
  searchlights?: Searchlight[];
}

export type ObstacleEvent = 'fan' | 'spotted' | 'steam' | 'laser' | 'swing';

/** Seconds of warning hiss before a vent blows. */
export const VENT_WARN = 0.6;
/** Size of the swinging sign board. */
export const SIGN_SIZE: Vec3 = [1.6, 0.9, 0.16];

/** A crumbling tile starts to shake after this long, and falls after CRUMBLE_FALL. */
export const CRUMBLE_SHAKE = 0.25;
export const CRUMBLE_FALL = 0.55;
/** Seconds before a fallen tile comes back. */
export const CRUMBLE_RESET = 3;
/** The fan blade sits this high above the roof. Jump higher than this to clear it. */
export const BLADE_HEIGHT = 0.45;

/** 0 at "from", 1 at "to", slowing down at both ends so it is easy to get on and off. */
export const moverPhase = (time: number, period: number): number => (1 - Math.cos((2 * Math.PI * time) / period)) / 2;

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function topBox(center: Vec3, size: Vec3, box: Box): void {
  box.min[0] = center[0] - size[0] / 2;
  box.max[0] = center[0] + size[0] / 2;
  box.min[1] = center[1] - size[1];
  box.max[1] = center[1];
  box.min[2] = center[2] - size[2] / 2;
  box.max[2] = center[2] + size[2] / 2;
}

/** Shortest distance from point p to the segment a-b, in the flat x-z plane. */
export function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

export interface CrumbleState {
  data: Crumble;
  box: Box;
  /** Seconds Miko has been standing on it (0 = untouched). */
  stood: number;
  /** How far it has fallen. */
  drop: number;
  /** Seconds since it fell away. */
  gone: number;
}

export class Obstacles {
  time = 0;
  readonly moverBoxes: Box[];
  readonly bouncerBoxes: Box[];
  readonly crumbles: CrumbleState[];
  /** Seconds since each bouncer last launched Miko (for the squash animation). */
  readonly bounceAge: number[];

  constructor(readonly data: ObstacleData) {
    this.moverBoxes = (data.movers ?? []).map(() => ({ min: [0, 0, 0], max: [0, 0, 0] }));
    this.bouncerBoxes = (data.bouncers ?? []).map((b) => ({
      min: [b.x - b.w / 2, b.base, b.z - b.d / 2],
      max: [b.x + b.w / 2, b.top, b.z + b.d / 2],
      bounce: b.power,
    }));
    this.bounceAge = (data.bouncers ?? []).map(() => 99);
    this.crumbles = (data.crumbles ?? []).map((c) => ({ data: c, box: { min: [0, 0, 0], max: [0, 0, 0] }, stood: 0, drop: 0, gone: 0 }));
    this.reset();
  }

  reset(): void {
    this.time = 0;
    this.crumbles.forEach((c) => Object.assign(c, { stood: 0, drop: 0, gone: 0 }));
    this.place();
  }

  moverCenter(i: number): Vec3 {
    const m = this.data.movers![i];
    return lerp3(m.from, m.to, moverPhase(this.time, m.period));
  }

  spinnerAngle(i: number): number {
    return this.time * this.data.spinners![i].speed;
  }

  /** 0 = off, between 0 and 1 = warning, 1 = blowing steam. */
  ventState(i: number): number {
    const v = this.data.vents![i];
    const t = (((this.time + v.offset) % v.period) + v.period) % v.period;
    const onStart = v.period * (1 - v.on);
    if (t >= onStart) return 1;
    if (t >= onStart - VENT_WARN) return (t - (onStart - VENT_WARN)) / VENT_WARN * 0.99;
    return 0;
  }

  /** Beam height above the roof. */
  laserHeight(i: number): number {
    const l = this.data.lasers![i];
    return l.low + (l.high - l.low) * moverPhase(this.time, l.period);
  }

  /** The swinging sign's center. */
  swingPoint(i: number): Vec3 {
    const s = this.data.swings![i];
    const a = Math.sin((2 * Math.PI * this.time) / s.period) * s.amplitude;
    return [s.pivot[0] + Math.sin(a) * s.length, s.pivot[1] - Math.cos(a) * s.length, s.pivot[2]];
  }

  swingAngle(i: number): number {
    const s = this.data.swings![i];
    return Math.sin((2 * Math.PI * this.time) / s.period) * s.amplitude;
  }

  searchlightCenter(i: number): [number, number] {
    const s = this.data.searchlights![i];
    const t = moverPhase(this.time, s.period);
    return [s.from[0] + (s.to[0] - s.from[0]) * t, s.from[1] + (s.to[1] - s.from[1]) * t];
  }

  private place(): void {
    (this.data.movers ?? []).forEach((m, i) => topBox(this.moverCenter(i), m.size, this.moverBoxes[i]));
    for (const c of this.crumbles) {
      const y = c.gone > 0 ? -100 : c.data.top - c.drop;
      topBox([c.data.x, y, c.data.z], [c.data.size, 0.35, c.data.size], c.box);
    }
  }

  /** Every solid box that moves or changes. Add these to the buildings when moving Miko. */
  boxes(): Box[] {
    return [...this.moverBoxes, ...this.bouncerBoxes, ...this.crumbles.map((c) => c.box)];
  }

  /**
   * Move everything forward in time. Carries Miko if Miko is riding a platform.
   * Call before physics step(). Returns anything that happened to Miko.
   */
  update(dt: number, body: Body): ObstacleEvent[] {
    const events: ObstacleEvent[] = [];
    const before = this.moverBoxes.map((b) => [b.max[0], b.max[1], b.max[2]]);
    this.time += dt;

    for (const c of this.crumbles) {
      if (c.gone > 0) {
        c.gone += dt;
        if (c.gone > CRUMBLE_RESET) Object.assign(c, { stood: 0, drop: 0, gone: 0 });
      } else if (c.stood > 0 || body.ground === c.box) {
        c.stood += dt;
        if (c.stood > CRUMBLE_FALL) {
          c.drop += dt * 9 * (c.stood - CRUMBLE_FALL + 0.2);
          if (c.drop > 8) c.gone = 0.001;
        }
      }
    }
    this.bounceAge.forEach((_, i) => (this.bounceAge[i] += dt));
    if (body.bounced) this.bouncerBoxes.forEach((b, i) => body.ground === null && Math.abs(body.y - b.max[1]) < 0.3 && (this.bounceAge[i] = 0));

    this.place();

    // ride a moving platform
    this.moverBoxes.forEach((b, i) => {
      if (body.ground === b) {
        body.x += b.max[0] - before[i][0];
        body.y += b.max[1] - before[i][1];
        body.z += b.max[2] - before[i][2];
      }
    });

    // fan blades
    (this.data.spinners ?? []).forEach((s, i) => {
      const a = this.spinnerAngle(i);
      const ex = s.pivot[0] + Math.cos(a) * s.length;
      const ez = s.pivot[2] + Math.sin(a) * s.length;
      const near = distToSegment(body.x, body.z, s.pivot[0], s.pivot[2], ex, ez) < 0.5;
      const bladeY = s.pivot[1] + BLADE_HEIGHT;
      if (near && body.y < bladeY + 0.2 && body.y + PHYS.height > bladeY - 0.2) events.push('fan');
    });

    // steam vents
    (this.data.vents ?? []).forEach((v, i) => {
      if (this.ventState(i) === 1 && Math.abs(body.x - v.x) < v.size / 2 + 0.1 && Math.abs(body.z - v.z) < v.size / 2 + 0.1 && body.y - v.y < 2.2 && body.y >= v.y - 0.1) events.push('steam');
    });

    // laser tripwires
    (this.data.lasers ?? []).forEach((l, i) => {
      const beam = l.y + this.laserHeight(i);
      const near = distToSegment(body.x, body.z, l.from[0], l.from[1], l.to[0], l.to[1]) < 0.3;
      if (near && beam > body.y + 0.1 && beam < body.y + PHYS.height - 0.25) events.push('laser');
    });

    // swinging signs
    (this.data.swings ?? []).forEach((_, i) => {
      const [sx, sy, sz] = this.swingPoint(i);
      if (Math.abs(body.x - sx) < SIGN_SIZE[0] / 2 + 0.3 && Math.abs(body.z - sz) < 0.45 && body.y < sy + SIGN_SIZE[1] / 2 && body.y + PHYS.height > sy - SIGN_SIZE[1] / 2) events.push('swing');
    });

    // searchlights
    (this.data.searchlights ?? []).forEach((s, i) => {
      const [cx, cz] = this.searchlightCenter(i);
      if (Math.hypot(body.x - cx, body.z - cz) < s.radius && Math.abs(body.y - s.y) < 0.6) events.push('spotted');
    });
    return events;
  }
}
