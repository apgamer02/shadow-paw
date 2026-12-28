// Boss rules (no graphics) for the Cheese Twins, Cheddar and Brie, the first boss of Chapter 2 (the Night Market).
// The twins sit on two tall lookout towers at the sides of the market square.
//  - One twin is ROLLING: every couple of seconds a giant cheese wheel rolls off their tower at Miko. Jump over it!
//  - The towers are too high even for a double jump. Wall Run along the glowing paw-mark wall next to a tower,
//    then jump off the wall onto the top: that twin is CORNERED ("EEK!") and Miko can claw them.
//  - While Miko corners one twin, the other one lobs stinky cheese balls at her. A red ring shows where they land.
//  - After three hits (or when time runs out) the cornered twin slides down their pole and the twins swap jobs.
//  - When one twin gives up, the other one gets FURIOUS and rolls two wheels at a time.
// Nobody gets hurt for real: each twin gives up and sits down, sharing cheese, and they drop the stolen scroll.
import type { BossData, Perch } from './boss';

export type TwinPhase = 'rolling' | 'watching' | 'cornered' | 'sliding' | 'beaten';
export type TwinsEvent = 'roll' | 'lob' | 'splat' | 'hit-miko' | 'eek' | 'swap' | 'gave-up' | 'furious' | 'defeated';

export interface Wheel {
  x: number;
  z: number;
  /** Rolling direction (flat, length 1). */
  dx: number;
  dz: number;
  /** Seconds since it started rolling. */
  t: number;
}

export interface Lob {
  fx: number;
  fy: number;
  fz: number;
  tx: number;
  ty: number;
  tz: number;
  t: number;
  flight: number;
}

export interface Twin {
  name: string;
  phase: TwinPhase;
  /** What the twin was doing before being cornered. */
  job: 'rolling' | 'watching';
  timer: number;
  hp: number;
  maxHp: number;
  hitsThisCorner: number;
  flash: number;
  /** Where they look. */
  dirX: number;
  dirZ: number;
}

export const TWINS = {
  rollEvery: 2.2,
  furiousRollEvery: 1.6,
  wheelSpeed: 5.5,
  /** A cheese wheel is this big (it rolls on its edge). Jump higher than its top to get over it. */
  wheelRadius: 0.5,
  lobEvery: 1.7,
  lobFlight: 1.1,
  lobSplash: 0.8,
  cornerTime: 2.8,
  hitsPerCorner: 3,
  slideTime: 1.0,
  /** Miko this close to a tower's middle, on its top, corners that twin. */
  cornerRange: 2.7,
};

export interface TwinsState {
  data: BossData;
  towers: Perch[];
  twins: Twin[];
  /** Index of the twin who rolls cheese wheels. */
  active: number;
  rollTimer: number;
  lobTimer: number;
  wheels: Wheel[];
  lobs: Lob[];
  furious: boolean;
  defeated: boolean;
}

export const towerTop = (s: { data: BossData }, p: Perch): number => s.data.arena.top + p.height;

/** Both twins share one health bar on screen: the total of the two. */
export const twinsHp = (s: TwinsState): number => s.twins.reduce((n, t) => n + t.hp, 0);
export const twinsMaxHp = (s: TwinsState): number => s.twins.reduce((n, t) => n + t.maxHp, 0);

export function createTwins(data: BossData, health: number): TwinsState {
  const towers = data.perches ?? [];
  if (towers.length !== 2) throw new Error('The Cheese Twins need exactly two towers');
  const each = Math.max(2, Math.round(health / 2));
  const twin = (name: string, job: 'rolling' | 'watching'): Twin => ({ name, phase: job, job, timer: 0, hp: each, maxHp: each, hitsThisCorner: 0, flash: 0, dirX: 0, dirZ: 1 });
  return {
    data,
    towers,
    twins: [twin('Cheddar', 'rolling'), twin('Brie', 'watching')],
    active: 0,
    rollTimer: 1.6,
    lobTimer: TWINS.lobEvery,
    wheels: [],
    lobs: [],
    furious: false,
    defeated: false,
  };
}

/** Is Miko standing on top of tower i? */
export function onTower(s: TwinsState, i: number, miko: { x: number; y: number; z: number }): boolean {
  const p = s.towers[i];
  return Math.hypot(miko.x - p.x, miko.z - p.z) < TWINS.cornerRange && Math.abs(miko.y - towerTop(s, p)) < 0.7;
}

/** Where a stinky cheese ball is, t from 0 to 1 of its flight. */
export function lobPoint(l: Lob): [number, number, number] {
  const t = Math.min(1, l.t / l.flight);
  return [l.fx + (l.tx - l.fx) * t, l.fy + (l.ty - l.fy) * t + Math.sin(Math.PI * t) * 2.4, l.fz + (l.tz - l.fz) * t];
}

function inArena(s: TwinsState, x: number, z: number): boolean {
  const a = s.data.arena;
  return Math.abs(x - a.x) < a.w / 2 + 0.5 && Math.abs(z - a.z) < a.d / 2 + 0.5;
}

/** Hand the cheese wheels to the other twin (if that twin has not given up). */
function swapJobs(s: TwinsState, from: number): void {
  const other = 1 - from;
  if (s.twins[other].phase === 'beaten') {
    s.active = from;
    s.twins[from].job = 'rolling';
    return;
  }
  s.active = other;
  s.twins[other].job = 'rolling';
  if (s.twins[other].phase !== 'cornered') s.twins[other].phase = 'rolling';
  s.twins[from].job = 'watching';
  s.rollTimer = 1.2;
}

/**
 * Move the twins forward in time.
 * @param groundY height of whatever Miko is standing over (where a stinky cheese ball aimed at her lands)
 * @param speedMul difficulty speed multiplier
 * @param stunMul difficulty multiplier for how long a twin stays cornered (your chance to hit)
 */
export function updateTwins(s: TwinsState, dt: number, miko: { x: number; y: number; z: number }, groundY: number, speedMul = 1, stunMul = 1): TwinsEvent[] {
  const ev: TwinsEvent[] = [];
  const a = s.data.arena;
  const onFloor = inArena(s, miko.x, miko.z) && miko.y < a.top + 1.6 && miko.y > a.top - 0.5;

  // cheese wheels roll on and bump Miko if she does not jump over them
  for (let i = s.wheels.length - 1; i >= 0; i--) {
    const w = s.wheels[i];
    w.t += dt;
    w.x += w.dx * TWINS.wheelSpeed * speedMul * dt;
    w.z += w.dz * TWINS.wheelSpeed * speedMul * dt;
    if (!inArena(s, w.x, w.z)) {
      s.wheels.splice(i, 1);
      continue;
    }
    if (Math.hypot(miko.x - w.x, miko.z - w.z) < TWINS.wheelRadius + 0.3 && miko.y < a.top + TWINS.wheelRadius * 2 - 0.1 && miko.y > a.top - 0.3) {
      s.wheels.splice(i, 1);
      ev.push('hit-miko');
    }
  }
  // stinky cheese balls land
  for (let i = s.lobs.length - 1; i >= 0; i--) {
    const l = s.lobs[i];
    l.t += dt;
    if (l.t >= l.flight) {
      s.lobs.splice(i, 1);
      ev.push('splat');
      if (Math.hypot(miko.x - l.tx, miko.z - l.tz) < TWINS.lobSplash && miko.y < l.ty + 1.2 && miko.y > l.ty - 0.6) ev.push('hit-miko');
    }
  }
  if (s.defeated) return ev;

  s.twins.forEach((t, i) => {
    t.flash = Math.max(0, t.flash - dt);
    const p = s.towers[i];
    const dx = miko.x - p.x;
    const dz = miko.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    t.dirX = dx / d;
    t.dirZ = dz / d;
    if (t.phase === 'beaten') return;
    t.timer -= dt;
    if (t.phase === 'sliding') {
      if (t.timer <= 0) t.phase = t.job;
      return;
    }
    const here = onTower(s, i, miko);
    if (t.phase === 'cornered') {
      if (!here) t.phase = t.job;
      else if (t.timer <= 0 || t.hitsThisCorner >= TWINS.hitsPerCorner) {
        // slides down the pole to get away, and the twins swap jobs
        t.phase = 'sliding';
        t.timer = TWINS.slideTime;
        if (s.active === i) swapJobs(s, i);
        ev.push('swap');
      }
      return;
    }
    if (here) {
      t.phase = 'cornered';
      t.timer = TWINS.cornerTime * stunMul;
      t.hitsThisCorner = 0;
      ev.push('eek');
    }
  });

  // the rolling twin sends cheese wheels at Miko while she is down on the market floor
  const roller = s.twins[s.active];
  if (roller.phase === 'rolling' && onFloor) {
    s.rollTimer -= dt * speedMul;
    const p = s.towers[s.active];
    const out = (p.size ?? 2) / 2 + 0.7;
    // never roll a wheel right on top of Miko: wait until she is a fair distance away
    const tooClose = Math.hypot(miko.x - p.x, miko.z - p.z) < out + 2.2;
    if (s.rollTimer <= 0 && tooClose) s.rollTimer = 0.3;
    else if (s.rollTimer <= 0) {
      s.rollTimer = s.furious ? TWINS.furiousRollEvery : TWINS.rollEvery;
      const aims = s.furious ? [-1.4, 1.4] : [0];
      for (const off of aims) {
        let dx = miko.x - p.x;
        let dz = miko.z - p.z;
        const l = Math.hypot(dx, dz) || 1;
        dx /= l;
        dz /= l;
        // aim a little to each side when there are two
        const ax = miko.x - dz * off - p.x;
        const az = miko.z + dx * off - p.z;
        const al = Math.hypot(ax, az) || 1;
        s.wheels.push({ x: p.x + (ax / al) * out, z: p.z + (az / al) * out, dx: ax / al, dz: az / al, t: 0 });
      }
      ev.push('roll');
    }
  }
  // the other twin throws stinky cheese while Miko corners their sibling
  const cornered = s.twins.findIndex((t) => t.phase === 'cornered');
  const helper = cornered >= 0 ? s.twins[1 - cornered] : null;
  if (helper && helper.phase !== 'beaten' && helper.phase !== 'sliding') {
    s.lobTimer -= dt * speedMul;
    if (s.lobTimer <= 0) {
      s.lobTimer = TWINS.lobEvery;
      const p = s.towers[1 - cornered];
      s.lobs.push({ fx: p.x, fy: towerTop(s, p) + 1.2, fz: p.z, tx: miko.x, ty: groundY, tz: miko.z, t: 0, flight: TWINS.lobFlight });
      ev.push('lob');
    }
  } else s.lobTimer = Math.min(s.lobTimer, 0.6);
  return ev;
}

export interface TwinsHit {
  dealt: number;
  /** This twin just gave up. */
  gaveUp: boolean;
  /** Both twins gave up: the fight is won. */
  defeated: boolean;
}

/** Miko claws the twin on tower i. Only works while that twin is cornered. */
export function hitTwin(s: TwinsState, i: number, amount: number): TwinsHit {
  const r: TwinsHit = { dealt: 0, gaveUp: false, defeated: false };
  const t = s.twins[i];
  if (t.phase !== 'cornered') return r;
  t.hp = Math.max(0, t.hp - amount);
  r.dealt = amount;
  t.flash = 0.25;
  t.hitsThisCorner++;
  if (t.hp <= 0) {
    t.phase = 'beaten';
    r.gaveUp = true;
    const other = s.twins[1 - i];
    if (other.phase === 'beaten') {
      s.defeated = true;
      s.wheels.length = 0;
      s.lobs.length = 0;
      r.defeated = true;
    } else {
      // the other twin gets FURIOUS and takes over the cheese wheels
      s.furious = true;
      s.active = 1 - i;
      other.job = 'rolling';
      if (other.phase !== 'cornered') other.phase = 'rolling';
      s.rollTimer = 1.0;
    }
  }
  return r;
}
