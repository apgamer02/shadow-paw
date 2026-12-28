// Boss rules (no graphics) for Squeaks the Rat Scout, the second boss of Chapter 1.
// Squeaks sits on top of tall crate towers and flings acorns with his slingshot.
//  - PERCHED: every couple of seconds he aims at Miko. A red target ring shows where the acorn will land.
//      Keep moving and the acorn misses.
//  - The towers are too high for one jump. DOUBLE JUMP up to his tower and he PANICS ("EEK!"): claw him!
//  - After a few hits, or when the panic wears off, he LEAPS to another tower.
//  - Acorns can't go through crates: they bonk off the towers. Hide behind a tower!
//  - FRANTIC below half health: he throws faster and flings three acorns at once.
// He is never hurt for real: when his health runs out he gives up, waves a white flag and drops the scroll.
import type { BossData, Crate, Perch } from './boss';

export type SqueaksPhase = 'perched' | 'panic' | 'leap' | 'defeated';
export type SqueaksEvent = 'throw' | 'splat' | 'blocked' | 'hit-miko' | 'eek' | 'flee' | 'land' | 'frantic';

export interface Acorn {
  /** Where it was thrown from. */
  fx: number;
  fy: number;
  fz: number;
  /** Where it will land (the red ring). */
  tx: number;
  ty: number;
  tz: number;
  /** Seconds since it was thrown, and its full flight time. */
  t: number;
  flight: number;
}

export const SQUEAKS = {
  /** Seconds between throws (before the difficulty speed). */
  throwEvery: 2.0,
  /** Faster throws when frantic. */
  franticEvery: 1.35,
  /** Flight time of an acorn: the warning time to step out of the ring. */
  flight: 1.05,
  /** An acorn hits Miko if she is this close to where it lands. */
  splash: 0.85,
  /** Miko this close to him on his tower makes him panic. */
  panicRange: 1.6,
  panicTime: 2.4,
  /** Hits he can take in one panic before he escapes. */
  hitsPerPanic: 3,
  leapTime: 0.9,
  /** How high above the towers his leap goes. */
  leapHeight: 2.2,
  radius: 0.45,
  height: 1.3,
  /** Little wait after landing before the first throw. */
  settle: 0.8,
};

export interface SqueaksState {
  data: BossData;
  perches: Perch[];
  /** The tower he is on (or leaping to). */
  perch: number;
  /** The tower he is leaping from. */
  from: number;
  x: number;
  y: number;
  z: number;
  /** Where he looks. */
  dirX: number;
  dirZ: number;
  phase: SqueaksPhase;
  timer: number;
  throwTimer: number;
  hp: number;
  maxHp: number;
  frantic: boolean;
  hitsThisPanic: number;
  flash: number;
  acorns: Acorn[];
  /** Counts throws, so frantic spreads alternate sides. */
  throws: number;
  /** Where the last acorn bonked off a crate (for the dust puff). */
  lastBlock: [number, number, number] | null;
}

export const perchTop = (s: { data: BossData }, p: Perch): number => s.data.arena.top + p.height;

export function createSqueaks(data: BossData, health: number): SqueaksState {
  const perches = data.perches ?? [];
  if (!perches.length) throw new Error('Squeaks needs crate towers (perches)');
  const p = perches[0];
  const s: SqueaksState = {
    data,
    perches,
    perch: 0,
    from: 0,
    x: p.x,
    y: 0,
    z: p.z,
    dirX: 0,
    dirZ: 1,
    phase: 'perched',
    timer: 0,
    throwTimer: SQUEAKS.settle * 2,
    hp: health,
    maxHp: health,
    frantic: false,
    hitsThisPanic: 0,
    flash: 0,
    acorns: [],
    throws: 0,
    lastBlock: null,
  };
  s.y = perchTop(s, p);
  return s;
}

/** The tower farthest from Miko (that is not the one he is on). */
function escapeTo(s: SqueaksState, mx: number, mz: number): number {
  let best = -1;
  let bestD = -1;
  s.perches.forEach((p, i) => {
    if (i === s.perch) return;
    const d = Math.hypot(p.x - mx, p.z - mz);
    if (d > bestD) {
      bestD = d;
      best = i;
    }
  });
  return best < 0 ? s.perch : best;
}

function startLeap(s: SqueaksState, to: number): void {
  s.from = s.perch;
  s.perch = to;
  s.phase = 'leap';
  s.timer = SQUEAKS.leapTime;
  s.hitsThisPanic = 0;
}

/** Where Squeaks is during a leap, t from 0 to 1. A nice high arc. */
export function leapPoint(s: SqueaksState, t: number): [number, number, number] {
  const a = s.perches[s.from];
  const b = s.perches[s.perch];
  const ya = perchTop(s, a);
  const yb = perchTop(s, b);
  return [a.x + (b.x - a.x) * t, ya + (yb - ya) * t + Math.sin(Math.PI * t) * SQUEAKS.leapHeight, a.z + (b.z - a.z) * t];
}

/** Where an acorn is, t from 0 to 1 of its flight. */
export function acornPoint(a: Acorn): [number, number, number] {
  const t = Math.min(1, a.t / a.flight);
  return [a.fx + (a.tx - a.fx) * t, a.fy + (a.ty - a.fy) * t + Math.sin(Math.PI * t) * 2.5, a.fz + (a.tz - a.fz) * t];
}

/** Is this point inside a crate (or a crate tower)? */
export function insideCrate(x: number, y: number, z: number, crates: Crate[], base: number): boolean {
  return crates.some((c) => Math.abs(x - c.x) < c.size / 2 && Math.abs(z - c.z) < c.size / 2 && y > base && y < base + (c.height ?? c.size) - 0.05);
}

/** Is Miko on (or right over) the top of his tower, next to him? */
export function mikoOnHisTower(s: SqueaksState, miko: { x: number; y: number; z: number }): boolean {
  const p = s.perches[s.perch];
  return Math.hypot(miko.x - p.x, miko.z - p.z) < SQUEAKS.panicRange && Math.abs(miko.y - perchTop(s, p)) < 0.7;
}

/**
 * Move Squeaks forward in time.
 * @param miko where Miko is
 * @param groundY the height of whatever Miko is standing over (where an acorn aimed at her lands)
 * @param speedMul difficulty speed multiplier (throws come faster on Hard)
 * @param stunMul difficulty multiplier for how long he panics (your chance to hit)
 * @param crates crates and towers on his roof; acorns bonk off them
 */
export function updateSqueaks(
  s: SqueaksState,
  dt: number,
  miko: { x: number; y: number; z: number },
  groundY: number,
  speedMul = 1,
  stunMul = 1,
  crates: Crate[] = [],
): SqueaksEvent[] {
  const ev: SqueaksEvent[] = [];
  s.flash = Math.max(0, s.flash - dt);

  // acorns in flight
  for (let i = s.acorns.length - 1; i >= 0; i--) {
    const a = s.acorns[i];
    a.t += dt;
    const [ax, ay, az] = acornPoint(a);
    if (a.t < a.flight && insideCrate(ax, ay, az, crates, s.data.arena.top)) {
      // it hit a crate on the way: it bonks off and can't reach Miko
      s.acorns.splice(i, 1);
      s.lastBlock = [ax, ay, az];
      ev.push('blocked');
      continue;
    }
    if (a.t >= a.flight) {
      s.acorns.splice(i, 1);
      ev.push('splat');
      if (Math.hypot(miko.x - a.tx, miko.z - a.tz) < SQUEAKS.splash && miko.y < a.ty + 1.2 && miko.y > a.ty - 0.6) ev.push('hit-miko');
    }
  }

  if (s.phase === 'defeated') return ev;

  // look at Miko
  const dx = miko.x - s.x;
  const dz = miko.z - s.z;
  const d = Math.hypot(dx, dz) || 1;
  if (s.phase !== 'leap') {
    s.dirX = dx / d;
    s.dirZ = dz / d;
  }

  const a = s.data.arena;
  const nearArena = Math.abs(miko.x - a.x) < a.w / 2 + 1 && Math.abs(miko.z - a.z) < a.d / 2 + 1 && miko.y > a.top - 1;
  s.timer -= dt;

  switch (s.phase) {
    case 'perched': {
      if (mikoOnHisTower(s, miko)) {
        s.phase = 'panic';
        s.timer = SQUEAKS.panicTime * stunMul;
        s.hitsThisPanic = 0;
        s.acorns.length = 0;
        ev.push('eek');
        break;
      }
      if (!nearArena) break;
      s.throwTimer -= dt * speedMul;
      if (s.throwTimer <= 0) {
        s.throwTimer = s.frantic ? SQUEAKS.franticEvery : SQUEAKS.throwEvery;
        throwAt(s, miko.x, groundY, miko.z);
        if (s.frantic) {
          // two more, one to each side, so Miko must really move
          const side = s.throws % 2 ? 1 : -1;
          throwAt(s, miko.x - s.dirZ * 1.6 * side, groundY, miko.z + s.dirX * 1.6 * side);
          throwAt(s, miko.x + s.dirX * 1.6, groundY, miko.z + s.dirZ * 1.6);
        }
        s.throws++;
        ev.push('throw');
      }
      break;
    }
    case 'panic': {
      if (s.timer <= 0 || s.hitsThisPanic >= SQUEAKS.hitsPerPanic) {
        startLeap(s, escapeTo(s, miko.x, miko.z));
        ev.push('flee');
      }
      break;
    }
    case 'leap': {
      const t = 1 - Math.max(0, s.timer) / SQUEAKS.leapTime;
      [s.x, s.y, s.z] = leapPoint(s, t);
      const b = s.perches[s.perch];
      const ldx = b.x - s.perches[s.from].x;
      const ldz = b.z - s.perches[s.from].z;
      const l = Math.hypot(ldx, ldz) || 1;
      s.dirX = ldx / l;
      s.dirZ = ldz / l;
      if (s.timer <= 0) {
        s.phase = 'perched';
        s.x = b.x;
        s.z = b.z;
        s.y = perchTop(s, b);
        s.throwTimer = SQUEAKS.settle;
        ev.push('land');
      }
      break;
    }
  }
  return ev;
}

function throwAt(s: SqueaksState, x: number, y: number, z: number): void {
  s.acorns.push({ fx: s.x, fy: s.y + 1.1, fz: s.z, tx: x, ty: y, tz: z, t: 0, flight: SQUEAKS.flight });
}

export interface SqueaksHit {
  dealt: number;
  defeated: boolean;
  frantic: boolean;
}

/**
 * Miko hits Squeaks. Only works while he panics on his tower (he is too quick otherwise).
 * @param amount 1 for a swipe, 2 for the last swipe of a combo or a pounce
 */
export function hitSqueaks(s: SqueaksState, amount: number): SqueaksHit {
  const r: SqueaksHit = { dealt: 0, defeated: false, frantic: false };
  if (s.phase !== 'panic') return r;
  s.hp = Math.max(0, s.hp - amount);
  r.dealt = amount;
  s.flash = 0.25;
  s.hitsThisPanic++;
  if (!s.frantic && s.hp <= s.maxHp / 2 && s.hp > 0) {
    s.frantic = true;
    r.frantic = true;
  }
  if (s.hp <= 0) {
    s.phase = 'defeated';
    s.acorns.length = 0;
    r.defeated = true;
  }
  return r;
}
