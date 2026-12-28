// Moving and dangerous things on the rooftops. No graphics code here, so tests can run them.
//  - Movers: window-washer platforms that carry Miko across wide gaps.
//  - Bouncers: striped shop awnings that launch Miko high up.
//  - Crumbles: old roof tiles that break a moment after Miko steps on them.
//  - Spinners: big rooftop fans with a spinning blade to jump over.
//  - Searchlights: Rat Gang lights sweeping the roof. Don't get caught in the light.
//  - Steam vents: roof grates that puff hot steam every few seconds. Cross between puffs.
//  - Laser tripwires: Rat Gang alarm beams that slide up and down. Run under or jump over.
//  - Swinging signs: an old shop sign on a chain swinging across the path. Time your run.
//  - Neon tiles: glowing tiles over a gap that switch on and off. They blink before they go out.
//  - Conveyor belts: moving walkways over a gap that push Miko sideways or backwards.
//  - Wind blowers: big fans that blow Miko sideways while the leaves fly. Cross when the wind stops.
//  - Flower pots: a sleepy pigeon knocks pots off a high shelf. A shadow grows where one will land.
//  - Rolling barrels: Rat Gang barrels roll across the roof. Jump over them.
//  - Spinning stall tops: round market-stall roofs that turn and carry Miko around with them.
//  - Cheese presses: heavy blocks in a cheese factory that slam down. They shake before they drop.
//  - Pulley lanterns: yarn hooks that slide back and forth on a line. Time your swing.
//  - Warm-air vents: hot air rising from food stalls. Open the Glide Cape over one and it lifts Miko up.
//  - Floating lanterns: big paper lanterns drifting up from the canal. Ride one up, hop off before it floats away.
//  - Fireworks: rockets whoosh up and pop in the sky. Don't glide through a burst.
//  - Zip lines: festival wires from a high roof down to a low one. Jump up to grab one and slide down.
//  - Buoys: round floats in the harbour that bob up and down on the waves. Hop from one to the next.
//  - Harbour cranes: a crane arm swings a hanging platform around in a big circle. Ride it across.
//  - Waves: walls of water rolling across the harbour. Jump over them while you run on the water.
//  - Whirlpools: swirling water that pulls Miko toward the middle. Don't get pulled in!
//  - Hidden stones: secret stepping stones nobody can see... except with Cat-Sense.
//  - The tide: the water slowly rises and falls. Low docks go under at high tide.
//  - River currents: fast water that pushes Miko sideways while she runs on it.
//  - Leaping fish: big friendly river fish jumping across in arcs. Don't get bumped!
//  - Fake stones: they look like stepping stones, but they are only reflections. Cat-Sense shows them in red.
import type { Body, Box, Vec3, ZipLine } from './physics';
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

export interface Blink {
  x: number;
  z: number;
  size: number;
  top: number;
  period: number;
  /** Part of the cycle (0..1) the tile is lit, starting at the beginning of the cycle. */
  on: number;
  /** Shift in seconds, so tiles can take turns. */
  offset: number;
}

export interface Belt {
  x: number;
  z: number;
  w: number;
  d: number;
  top: number;
  /** How fast it carries Miko (x, z). */
  push: [number, number];
}

export interface Gust {
  /** The area the wind blows through. */
  x: number;
  z: number;
  w: number;
  d: number;
  /** Bottom and top of the windy area. */
  y: number;
  height: number;
  /** Wind speed (x, z). */
  push: [number, number];
  period: number;
  /** Part of the cycle (0..1) the wind blows, at the start of the cycle. */
  on: number;
  offset: number;
}

export interface Pot {
  /** Where it lands. */
  x: number;
  z: number;
  /** The roof (or belt) height it lands on. */
  y: number;
  period: number;
  offset: number;
}

export interface Barrel {
  /** The barrels roll from here to there, again and again. */
  from: [number, number];
  to: [number, number];
  /** Roof height. */
  y: number;
  /** Seconds for one barrel to roll across. */
  period: number;
  /** How many barrels are rolling at once, evenly spaced. */
  count: number;
}

export interface Turntable {
  x: number;
  z: number;
  radius: number;
  top: number;
  /** Turning speed in radians per second (negative turns the other way). */
  speed: number;
}

export interface Press {
  x: number;
  z: number;
  size: number;
  /** Roof height under the press. */
  y: number;
  period: number;
  offset: number;
}

export interface SlideHook {
  /** The hook slides between these two points, slowing down at each end. */
  from: Vec3;
  to: Vec3;
  /** Seconds for a trip there and back. */
  period: number;
}

export interface Updraft {
  x: number;
  z: number;
  radius: number;
  /** Bottom and height of the rising warm air. */
  y: number;
  height: number;
  /** How fast it lifts Miko while her cape is open. */
  lift: number;
}

export interface LanternColumn {
  x: number;
  z: number;
  size: number;
  /** Lanterns float up from this height to this height, then drift away and new ones come from below. */
  from: number;
  to: number;
  /** Seconds for one lantern to float all the way up. */
  period: number;
  count: number;
}

export interface Firework {
  /** Where it pops in the sky. */
  x: number;
  y: number;
  z: number;
  radius: number;
  period: number;
  offset: number;
}

export interface Buoy {
  x: number;
  z: number;
  size: number;
  /** Height of its top when the water is calm. */
  y: number;
  /** How far it bobs up and down. */
  bob: number;
  period: number;
  offset: number;
}

export interface Crane {
  /** The top of the crane tower; the arm turns around it. */
  pivot: Vec3;
  /** Length of the arm (the radius of the circle the platform rides on). */
  arm: number;
  /** Height of the hanging platform's top. */
  top: number;
  size: number;
  /** Radians per second. */
  speed: number;
  /** Where the arm points at the start (radians; 0 points to +x). */
  start: number;
}

export interface Wave {
  /** A wave is a straight wall of water that rolls from "from" to "to" (x, z), again and again. */
  from: [number, number];
  to: [number, number];
  /** How long the wall is (side to side). */
  width: number;
  /** The water height. */
  y: number;
  period: number;
  /** How many waves roll at once, evenly spaced. */
  count: number;
}

export interface Whirlpool {
  x: number;
  z: number;
  radius: number;
  /** The water height. */
  y: number;
  /** How hard it pulls toward the middle. */
  pull: number;
}

export interface HiddenStone {
  x: number;
  z: number;
  size: number;
  top: number;
}

export interface Current {
  x: number;
  z: number;
  w: number;
  d: number;
  /** How fast the water pushes (x, z). */
  push: [number, number];
}

export interface LeapingFish {
  /** The fish leaps out of the water at "from" and splashes back in at "to" (x, z). */
  from: [number, number];
  to: [number, number];
  /** How high above the water it leaps. */
  height: number;
  period: number;
  offset: number;
}

export interface ObstacleData {
  /** Water at this height (the harbour or the river). With a tide it rises and falls by "amp" every "period" seconds. */
  water?: { y: number; tide?: { amp: number; period: number } };
  currents?: Current[];
  leapingFish?: LeapingFish[];
  fakes?: HiddenStone[];
  waves?: Wave[];
  whirlpools?: Whirlpool[];
  hidden?: HiddenStone[];
  buoys?: Buoy[];
  cranes?: Crane[];
  lanterns?: LanternColumn[];
  fireworks?: Firework[];
  ziplines?: ZipLine[];
  presses?: Press[];
  slideHooks?: SlideHook[];
  updrafts?: Updraft[];
  turntables?: Turntable[];
  blinks?: Blink[];
  belts?: Belt[];
  gusts?: Gust[];
  pots?: Pot[];
  barrels?: Barrel[];
  vents?: Vent[];
  lasers?: Laser[];
  swings?: Swing[];
  movers?: Mover[];
  bouncers?: Bouncer[];
  crumbles?: Crumble[];
  spinners?: Spinner[];
  searchlights?: Searchlight[];
}

export type ObstacleEvent = 'fan' | 'spotted' | 'steam' | 'laser' | 'swing' | 'pot' | 'barrel' | 'press' | 'firework' | 'wave' | 'whirlpool' | 'fish';

/** A leaping fish bumps Miko when it passes this close to her middle. */
export const FISH_RADIUS = 0.65;

/** A rolling wave is this tall above the water. Jump higher than this. */
export const WAVE_HEIGHT = 0.8;
/** The middle of a whirlpool: get this close and Miko is pulled under. */
export const WHIRL_EYE = 0.7;

/** A rocket flies up for this long (its sparkly trail is the warning), then the burst lasts FIREWORK_BURST. */
export const FIREWORK_RISE = 0.9;
export const FIREWORK_BURST = 0.6;

/** A cheese press waits this high above the roof (its bottom), well over Miko's head. */
export const PRESS_UP = 2.6;
/** Seconds a press shakes before it slams down. */
export const PRESS_WARN = 0.7;
/** Seconds a press is down (slam, rest, and rising back up). */
export const PRESS_DOWN = 1.0;

/** Seconds a neon tile blinks before it goes out. */
export const BLINK_WARN = 0.7;
/** Seconds the leaves fly before the wind starts. */
export const GUST_WARN = 0.7;
/** Seconds a flower pot falls (its shadow grows for this long). */
export const POT_FALL = 1.1;
/** A pot hits Miko this close to where it lands. */
export const POT_RADIUS = 0.75;
/** Barrel size (lying on its side). */
export const BARREL_RADIUS = 0.38;

/** Where in its cycle (0 up to 1) something with a period and an offset is. */
export const cyclePhase = (time: number, period: number, offset: number): number => ((((time + offset) % period) + period) % period) / period;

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
  readonly blinkBoxes: Box[];
  readonly beltBoxes: Box[];
  readonly turntableBoxes: Box[];
  readonly buoyBoxes: Box[];
  readonly hiddenBoxes: Box[];
  readonly craneBoxes: Box[];
  /** One box per floating lantern (column by column). */
  readonly lanternBoxes: Box[][];
  /** Where each pulley lantern hook is right now. The same arrays move, so they can be passed to step() as hooks. */
  readonly hookPoints: Vec3[];
  /** Warm air lifting Miko right now (only works with her cape open). Pass it to step(). */
  lift: number | undefined;
  /** The wind blowing on Miko right now, if any. Pass it to step(). */
  wind: [number, number] | undefined;
  private potPhase: number[];

  constructor(readonly data: ObstacleData) {
    this.blinkBoxes = (data.blinks ?? []).map(() => ({ min: [0, 0, 0], max: [0, 0, 0] }));
    this.beltBoxes = (data.belts ?? []).map((b) => ({ min: [b.x - b.w / 2, b.top - 0.3, b.z - b.d / 2], max: [b.x + b.w / 2, b.top, b.z + b.d / 2], push: b.push }));
    this.potPhase = (data.pots ?? []).map(() => 0);
    this.hookPoints = (data.slideHooks ?? []).map((h) => [...h.from] as Vec3);
    this.hiddenBoxes = (data.hidden ?? []).map((h) => ({ min: [h.x - h.size / 2, h.top - 0.5, h.z - h.size / 2], max: [h.x + h.size / 2, h.top, h.z + h.size / 2] }) as Box);
    this.buoyBoxes = (data.buoys ?? []).map((b) => ({ min: [0, 0, 0], max: [0, 0, 0], round: { cx: b.x, cz: b.z, r: b.size / 2 } }) as Box);
    this.craneBoxes = (data.cranes ?? []).map(() => ({ min: [0, 0, 0], max: [0, 0, 0] }) as Box);
    this.lanternBoxes = (data.lanterns ?? []).map((c) => Array.from({ length: c.count }, () => ({ min: [0, 0, 0], max: [0, 0, 0] }) as Box));
    this.lift = undefined;
    this.turntableBoxes = (data.turntables ?? []).map((t) => ({
      min: [t.x - t.radius, t.top - 0.4, t.z - t.radius],
      max: [t.x + t.radius, t.top, t.z + t.radius],
      round: { cx: t.x, cz: t.z, r: t.radius },
    }));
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
    this.wind = undefined;
    this.potPhase = (this.data.pots ?? []).map((p) => cyclePhase(0, p.period, p.offset));
    this.crumbles.forEach((c) => Object.assign(c, { stood: 0, drop: 0, gone: 0 }));
    this.place();
  }

  moverCenter(i: number): Vec3 {
    const m = this.data.movers![i];
    return lerp3(m.from, m.to, moverPhase(this.time, m.period));
  }

  /** The water height right now (it moves with the tide). */
  waterY(): number {
    const w = this.data.water;
    if (!w) return -1e9;
    return w.y + (w.tide ? Math.sin((this.time / w.tide.period) * Math.PI * 2) * w.tide.amp : 0);
  }

  /** Where leaping fish i is (it is under the water between leaps), and whether it is out of the water. */
  fishPoint(i: number): { x: number; y: number; z: number; out: boolean } {
    const f = this.data.leapingFish![i];
    const t = cyclePhase(this.time, f.period, f.offset) * 2;
    const k = Math.min(1, t);
    const y = this.waterY() + (t < 1 ? 4 * f.height * k * (1 - k) : -1);
    return { x: f.from[0] + (f.to[0] - f.from[0]) * k, y, z: f.from[1] + (f.to[1] - f.from[1]) * k, out: t < 1 };
  }

  /** Where each wave of lane i is: the middle of its wall (x, z), and how far along it is (0..1). */
  wavePoints(i: number): [number, number, number][] {
    const w = this.data.waves![i];
    return Array.from({ length: w.count }, (_, k) => {
      const t = cyclePhase(this.time, w.period, (k * w.period) / w.count);
      return [w.from[0] + (w.to[0] - w.from[0]) * t, w.from[1] + (w.to[1] - w.from[1]) * t, t] as [number, number, number];
    });
  }

  /** Height of buoy i's top right now. */
  buoyTop(i: number): number {
    const b = this.data.buoys![i];
    return b.y + Math.sin(((this.time + b.offset) / b.period) * Math.PI * 2) * b.bob;
  }

  /** Where crane i's platform is (center of its top). */
  cranePoint(i: number): Vec3 {
    const c = this.data.cranes![i];
    const a = c.start + this.time * c.speed;
    return [c.pivot[0] + Math.cos(a) * c.arm, c.top, c.pivot[2] + Math.sin(a) * c.arm];
  }

  /** Height of the top of each floating lantern in column i. */
  lanternHeights(i: number): number[] {
    const c = this.data.lanterns![i];
    return Array.from({ length: c.count }, (_, k) => c.from + cyclePhase(this.time, c.period, (k * c.period) / c.count) * (c.to - c.from));
  }

  /** 0 = quiet, 0..1 = the rocket is flying up (warning), 1 = BURST. */
  fireworkState(i: number): number {
    const f = this.data.fireworks![i];
    const t = cyclePhase(this.time, f.period, f.offset) * f.period;
    const burstAt = f.period - FIREWORK_BURST;
    if (t >= burstAt) return 1;
    if (t >= burstAt - FIREWORK_RISE) return ((t - (burstAt - FIREWORK_RISE)) / FIREWORK_RISE) * 0.99;
    return 0;
  }

  /** Height of the bottom of cheese press i above its roof. PRESS_UP when up, 0 when slammed down. */
  pressHeight(i: number): number {
    const p = this.data.presses![i];
    const t = cyclePhase(this.time, p.period, p.offset) * p.period;
    const down = p.period - PRESS_DOWN;
    if (t < down) return PRESS_UP;
    const u = t - down;
    if (u < 0.12) return PRESS_UP * (1 - u / 0.12);
    if (u < PRESS_DOWN - 0.45) return 0;
    return PRESS_UP * ((u - (PRESS_DOWN - 0.45)) / 0.45);
  }

  /** True while press i shakes, just before it slams. */
  pressWarning(i: number): boolean {
    const p = this.data.presses![i];
    const t = cyclePhase(this.time, p.period, p.offset) * p.period;
    const down = p.period - PRESS_DOWN;
    return t < down && t > down - PRESS_WARN;
  }

  turntableAngle(i: number): number {
    return this.time * this.data.turntables![i].speed;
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

  /** Where neon tile i is in its cycle: lit from 0 up to its "on" part. */
  blinkPhase(i: number): number {
    const b = this.data.blinks![i];
    return cyclePhase(this.time, b.period, b.offset);
  }

  /** 1 = lit and solid, between 0 and 1 = blinking (still solid), 0 = gone. */
  blinkState(i: number): number {
    const b = this.data.blinks![i];
    const t = this.blinkPhase(i) * b.period;
    const onFor = b.on * b.period;
    if (t >= onFor) return 0;
    if (t > onFor - BLINK_WARN) return 0.5;
    return 1;
  }

  gustPhase(i: number): number {
    const g = this.data.gusts![i];
    return cyclePhase(this.time, g.period, g.offset);
  }

  /** 1 = blowing, between 0 and 1 = leaves flying (wind coming), 0 = calm. */
  gustState(i: number): number {
    const g = this.data.gusts![i];
    const t = this.gustPhase(i) * g.period;
    if (t < g.on * g.period) return 1;
    if (t > g.period - GUST_WARN) return (t - (g.period - GUST_WARN)) / GUST_WARN * 0.99;
    return 0;
  }

  /** 0..1 while a flower pot falls (1 = landing), otherwise 0. */
  potFall(i: number): number {
    const p = this.data.pots![i];
    const left = (1 - cyclePhase(this.time, p.period, p.offset)) * p.period;
    return left < POT_FALL ? 1 - left / POT_FALL : 0;
  }

  /** Where every barrel of lane i is (x, z), and how far along it is (0..1). */
  barrelPoints(i: number): [number, number, number][] {
    const b = this.data.barrels![i];
    const pts: [number, number, number][] = [];
    for (let k = 0; k < b.count; k++) {
      const t = cyclePhase(this.time, b.period, (k * b.period) / b.count);
      pts.push([b.from[0] + (b.to[0] - b.from[0]) * t, b.from[1] + (b.to[1] - b.from[1]) * t, t]);
    }
    return pts;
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
    (this.data.buoys ?? []).forEach((b, i) => topBox([b.x, this.buoyTop(i), b.z], [b.size, 0.6, b.size], this.buoyBoxes[i]));
    (this.data.cranes ?? []).forEach((c, i) => topBox(this.cranePoint(i), [c.size, 0.3, c.size], this.craneBoxes[i]));
    (this.data.lanterns ?? []).forEach((c, i) => this.lanternHeights(i).forEach((y, k) => topBox([c.x, y, c.z], [c.size, 0.5, c.size], this.lanternBoxes[i][k])));
    (this.data.slideHooks ?? []).forEach((h, i) => {
      const k = moverPhase(this.time, h.period);
      for (let a = 0; a < 3; a++) this.hookPoints[i][a] = h.from[a] + (h.to[a] - h.from[a]) * k;
    });
    (this.data.blinks ?? []).forEach((b, i) => topBox([b.x, this.blinkState(i) > 0 ? b.top : -100, b.z], [b.size, 0.25, b.size], this.blinkBoxes[i]));
  }

  /** Every solid box that moves or changes. Add these to the buildings when moving Miko. */
  boxes(): Box[] {
    return [...this.moverBoxes, ...this.bouncerBoxes, ...this.crumbles.map((c) => c.box), ...this.blinkBoxes, ...this.beltBoxes, ...this.turntableBoxes, ...this.lanternBoxes.flat(), ...this.buoyBoxes, ...this.craneBoxes, ...this.hiddenBoxes];
  }

  /**
   * Move everything forward in time. Carries Miko if Miko is riding a platform.
   * Call before physics step(). Returns anything that happened to Miko.
   */
  update(dt: number, body: Body): ObstacleEvent[] {
    const events: ObstacleEvent[] = [];
    const before = this.moverBoxes.map((b) => [b.max[0], b.max[1], b.max[2]]);
    const lanternBefore = this.lanternBoxes.map((col) => col.map((b) => b.max[1]));
    const buoyBefore = this.buoyBoxes.map((b) => b.max[1]);
    const craneBefore = this.craneBoxes.map((b) => [b.max[0], b.max[2]]);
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

    // leaping fish bump Miko
    (this.data.leapingFish ?? []).forEach((_, i) => {
      const f = this.fishPoint(i);
      if (f.out && Math.hypot(body.x - f.x, body.y + 0.8 - f.y, body.z - f.z) < FISH_RADIUS + 0.35) events.push('fish');
    });

    // rolling waves knock Miko over if she does not jump them
    (this.data.waves ?? []).forEach((w, i) => {
      const dx = w.to[0] - w.from[0];
      const dz = w.to[1] - w.from[1];
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;
      for (const [x, z, t] of this.wavePoints(i)) {
        if (t < 0.04 || t > 0.96) continue;
        const along = (body.x - x) * ux + (body.z - z) * uz;
        const side = (body.x - x) * -uz + (body.z - z) * ux;
        if (Math.abs(along) < 0.45 && Math.abs(side) < w.width / 2 && body.y < w.y + WAVE_HEIGHT && body.y > w.y - 0.5) events.push('wave');
      }
    });

    // whirlpools pull Miko in while she runs on the water
    let pullX = 0;
    let pullZ = 0;
    (this.data.whirlpools ?? []).forEach((wp) => {
      const dx = wp.x - body.x;
      const dz = wp.z - body.z;
      const d = Math.hypot(dx, dz);
      if (d > wp.radius || Math.abs(body.y - (this.data.water ? this.waterY() : wp.y)) > 0.3) return;
      if (d < WHIRL_EYE) events.push('whirlpool');
      const k = wp.pull * (1 - d / wp.radius) + wp.pull * 0.3;
      pullX += (dx / (d || 1)) * k - (dz / (d || 1)) * k * 0.6;
      pullZ += (dz / (d || 1)) * k + (dx / (d || 1)) * k * 0.6;
    });

    // buoys bob Miko up and down; crane platforms carry her around
    this.buoyBoxes.forEach((b, i) => body.ground === b && (body.y += b.max[1] - buoyBefore[i]));
    this.craneBoxes.forEach((b, i) => {
      if (body.ground !== b) return;
      body.x += b.max[0] - craneBefore[i][0];
      body.z += b.max[2] - craneBefore[i][1];
    });

    // a floating lantern carries Miko up (when it drifts away at the top, she drops off)
    this.lanternBoxes.forEach((col, i) =>
      col.forEach((b, k) => {
        if (body.ground !== b) return;
        const dy = b.max[1] - lanternBefore[i][k];
        if (dy > 0) body.y += dy;
        else {
          body.ground = null;
          body.onGround = false;
        }
      }),
    );

    // fireworks: a burst knocks Miko out of the sky
    (this.data.fireworks ?? []).forEach((f, i) => {
      if (this.fireworkState(i) === 1 && Math.hypot(body.x - f.x, body.y + 0.8 - f.y, body.z - f.z) < f.radius) events.push('firework');
    });

    // spinning stall tops carry Miko around their middle
    (this.data.turntables ?? []).forEach((t, i) => {
      if (body.ground !== this.turntableBoxes[i]) return;
      const a = t.speed * dt;
      const dx = body.x - t.x;
      const dz = body.z - t.z;
      body.x = t.x + dx * Math.cos(a) - dz * Math.sin(a);
      body.z = t.z + dx * Math.sin(a) + dz * Math.cos(a);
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

    // wind blowers
    this.wind = undefined;
    (this.data.gusts ?? []).forEach((g, i) => {
      if (this.gustState(i) === 1 && Math.abs(body.x - g.x) < g.w / 2 && Math.abs(body.z - g.z) < g.d / 2 && body.y > g.y - 0.5 && body.y < g.y + g.height) this.wind = g.push;
    });

    // flower pots: hit when one lands right where Miko is
    (this.data.pots ?? []).forEach((p, i) => {
      const ph = cyclePhase(this.time, p.period, p.offset);
      const landed = ph < this.potPhase[i];
      this.potPhase[i] = ph;
      if (landed && Math.hypot(body.x - p.x, body.z - p.z) < POT_RADIUS && body.y < p.y + 1.6 && body.y > p.y - 0.5) events.push('pot');
    });

    // cheese presses: squashed if Miko is under one when it comes down
    (this.data.presses ?? []).forEach((p, i) => {
      const h = this.pressHeight(i);
      const inside = Math.abs(body.x - p.x) < p.size / 2 - 0.05 && Math.abs(body.z - p.z) < p.size / 2 - 0.05;
      if (inside && h < PHYS.height - 0.3 && body.y > p.y - 0.3 && body.y < p.y + h + 0.5) events.push('press');
    });

    // river currents push Miko while she runs on the water
    const wy = this.waterY();
    (this.data.currents ?? []).forEach((c) => {
      if (Math.abs(body.x - c.x) < c.w / 2 && Math.abs(body.z - c.z) < c.d / 2 && Math.abs(body.y - wy) < 0.3) {
        pullX += c.push[0];
        pullZ += c.push[1];
      }
    });
    if (pullX || pullZ) this.wind = [(this.wind?.[0] ?? 0) + pullX, (this.wind?.[1] ?? 0) + pullZ];

    // warm air from food stalls
    this.lift = undefined;
    (this.data.updrafts ?? []).forEach((u) => {
      if (Math.hypot(body.x - u.x, body.z - u.z) < u.radius && body.y > u.y - 1 && body.y < u.y + u.height) this.lift = u.lift;
    });

    // rolling barrels
    (this.data.barrels ?? []).forEach((b, i) => {
      for (const [x, z] of this.barrelPoints(i))
        if (Math.hypot(body.x - x, body.z - z) < BARREL_RADIUS + 0.3 && body.y < b.y + BARREL_RADIUS * 2 - 0.05 && body.y > b.y - 0.3) events.push('barrel');
    });
    return events;
  }
}
