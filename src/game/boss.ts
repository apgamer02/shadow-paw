// Boss rules (no graphics). Brutus the Guard Dog is a cat-vs-dog fight:
//  - PROWL: he follows Miko and gets angrier while he can see Miko.
//  - ANGRY: red eyes, steam from his nose, shaking. Then he CHARGES in a straight line.
//      * Hide behind a crate so he can't see you: he loses you (SEARCHING) and cools down.
//      * Pounce-dash into him while he is angry to COUNTER him: he gets dazed.
//  - CHARGE into a crate: he crashes and is DAZED (your hits do double damage).
//    Charge into nothing: he skids to a stop and is TIRED (panting, open to hits).
//  - SWAT: if Miko stays right next to him he raises a paw and swats. Step away when you see the paw go up.
//  - FURIOUS below half health: faster, and charges twice in a row.
// Miko hurts him with paw swipes (1, the third swipe of a combo does 2) and pounce-dashes (2).
import type { Box } from './physics';

export type BossPhase = 'prowl' | 'angry' | 'charge' | 'dazed' | 'tired' | 'swat' | 'searching' | 'defeated';
export type BossEvent = 'angry' | 'charge' | 'crash' | 'skid' | 'swat-windup' | 'hit-miko' | 'lost' | 'found' | 'calm' | 'furious';
export type Power = 'doubleJump' | 'wallRun' | 'grapplingYarn' | 'glideCape' | 'splashDash' | 'catSense';

/** A tall stack of crates Squeaks the Rat Scout sits on. Too high for one jump: you need the Double Jump. */
export interface Perch {
  x: number;
  z: number;
  /** Height of the stack above the arena roof. */
  height: number;
  /** Width of the tower (the Cheese Twins' towers are big). */
  size?: number;
}

export interface BossData {
  kind: 'brutus' | 'squeaks' | 'twins' | 'robot' | 'gull' | 'ship';
  name: string;
  /** The roof Brutus lives on. He never leaves it. */
  arena: { x: number; z: number; w: number; d: number; top: number };
  start: [number, number];
  /** Health on Medium. Easy and Hard scale it. */
  health: number;
  /** The power Miko learns from the scroll the boss gives back. */
  reward: Power;
  /** Squeaks: the crate towers he hops between. The Cheese Twins: their two lookout towers. */
  perches?: Perch[];
  /** Captain Gull: the loop he flies around the sky. The Rat Ship: the loop it sails around the harbour. */
  path?: [number, number, number][];
}

export interface Crate {
  x: number;
  z: number;
  size: number;
  /** A stack of crates this tall (default: one crate, as tall as it is wide). */
  height?: number;
}

export const BOSS = {
  prowlSpeed: 2.1,
  searchSpeed: 1.2,
  chargeSpeed: 11,
  /** How long he shows he is angry before charging (the warning). */
  angryTime: 1.15,
  chargeTime: 2.2,
  dazeTime: 3.2,
  tiredTime: 2.2,
  swatWindup: 0.6,
  swatRange: 1.9,
  swatCooldown: 1.6,
  /** Rage per second while he can see Miko (charges at 1). */
  rageRate: 0.42,
  /** Rage lost per second while searching. */
  coolRate: 0.5,
  searchTime: 3.2,
  radius: 0.85,
  /** How far his head (with jowls and nose) sticks out in front of his body. Matches the 3D model. */
  headReach: 1.55,
  height: 1.6,
};

export interface BossState {
  data: BossData;
  x: number;
  z: number;
  y: number;
  dirX: number;
  dirZ: number;
  phase: BossPhase;
  timer: number;
  hp: number;
  maxHp: number;
  /** 0 calm .. 1 charges. */
  rage: number;
  furious: boolean;
  /** Charges left in a furious chain. */
  chain: number;
  /** Seconds until he may swat again. */
  swatReady: number;
  /** Seconds of red hit flash. */
  flash: number;
  /** Knockback speed after a hit. */
  kx: number;
  kz: number;
  /** Where he last saw Miko (searches there). */
  lastX: number;
  lastZ: number;
}

export function createBoss(data: BossData, health: number): BossState {
  return {
    data,
    x: data.start[0],
    z: data.start[1],
    y: data.arena.top,
    dirX: 0,
    dirZ: 1,
    phase: 'prowl',
    timer: 0,
    hp: health,
    maxHp: health,
    rage: 0,
    furious: false,
    chain: 0,
    swatReady: 1,
    flash: 0,
    kx: 0,
    kz: 0,
    lastX: data.start[0],
    lastZ: data.start[1],
  };
}

/** Would Brutus (body or head) at (x, z) facing (dx, dz) touch a crate? */
export function touchesCrate(x: number, z: number, dx: number, dz: number, crates: Crate[]): Crate | null {
  const points: [number, number, number][] = [
    [x, z, BOSS.radius * 0.9],
    [x + dx * BOSS.headReach * 0.5, z + dz * BOSS.headReach * 0.5, 0.55],
    [x + dx * BOSS.headReach * 0.8, z + dz * BOSS.headReach * 0.8, 0.45],
    [x + dx * BOSS.headReach, z + dz * BOSS.headReach, 0.25],
  ];
  for (const c of crates)
    for (const [px, pz, r] of points) if (Math.abs(px - c.x) < c.size / 2 + r && Math.abs(pz - c.z) < c.size / 2 + r) return c;
  return null;
}

/** Can Brutus see Miko, or is a crate in the way? */
export function canSee(b: BossState, mx: number, mz: number, crates: Crate[]): boolean {
  const steps = 16;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = b.x + (mx - b.x) * t;
    const pz = b.z + (mz - b.z) * t;
    if (crates.some((c) => Math.abs(px - c.x) < c.size / 2 && Math.abs(pz - c.z) < c.size / 2)) return false;
  }
  return true;
}

/**
 * If any part of Brutus overlaps a crate (for example after he turned to look at Miko),
 * slide him backwards, away from where he faces, until he is clear. His face never goes inside a crate.
 */
export function unstick(b: BossState, crates: Crate[]): void {
  for (let i = 0; i < 40; i++) {
    const c = touchesCrate(b.x, b.z, b.dirX, b.dirZ, crates);
    if (!c) return;
    // step back from the crate: mostly opposite his facing, plus a little straight away from the crate
    let ax = b.x - c.x;
    let az = b.z - c.z;
    const al = Math.hypot(ax, az) || 1;
    ax /= al;
    az /= al;
    const px = -b.dirX * 0.7 + ax * 0.3;
    const pz = -b.dirZ * 0.7 + az * 0.3;
    const nx = b.x + px * 0.06;
    const nz = b.z + pz * 0.06;
    if (!inArena(b, nx, nz, BOSS.radius)) {
      // against the edge: turn away from the crate instead
      b.dirX = ax;
      b.dirZ = az;
      continue;
    }
    b.x = nx;
    b.z = nz;
  }
}

function inArena(b: BossState, x: number, z: number, margin: number): boolean {
  const a = b.data.arena;
  return Math.abs(x - a.x) < a.w / 2 - margin && Math.abs(z - a.z) < a.d / 2 - margin;
}

function move(b: BossState, speed: number, dt: number, crates: Crate[]): boolean {
  const nx = b.x + b.dirX * speed * dt;
  const nz = b.z + b.dirZ * speed * dt;
  if (!inArena(b, nx, nz, BOSS.radius) || touchesCrate(nx, nz, b.dirX, b.dirZ, crates)) return false;
  b.x = nx;
  b.z = nz;
  return true;
}

function face(b: BossState, x: number, z: number): number {
  const dx = x - b.x;
  const dz = z - b.z;
  const d = Math.hypot(dx, dz) || 1;
  b.dirX = dx / d;
  b.dirZ = dz / d;
  return d;
}

/**
 * Move Brutus forward in time.
 * @param speedMul difficulty speed multiplier
 * @param dazeMul difficulty multiplier for how long he stays dazed or tired
 */
export function updateBoss(b: BossState, dt: number, miko: { x: number; y: number; z: number }, crates: Crate[], speedMul = 1, dazeMul = 1): BossEvent[] {
  const ev: BossEvent[] = [];
  b.flash = Math.max(0, b.flash - dt);
  b.swatReady = Math.max(0, b.swatReady - dt);
  if (b.phase === 'defeated') {
    // a friend now: he turns to look at Miko (but never puts his face in a crate)
    face(b, miko.x, miko.z);
    unstick(b, crates);
    return ev;
  }
  const fast = speedMul * (b.furious ? 1.25 : 1);

  // knockback slide
  if (Math.hypot(b.kx, b.kz) > 0.05) {
    const nx = b.x + b.kx * dt;
    const nz = b.z + b.kz * dt;
    if (inArena(b, nx, nz, BOSS.radius) && !touchesCrate(nx, nz, b.dirX, b.dirZ, crates)) {
      b.x = nx;
      b.z = nz;
    }
    b.kx *= Math.exp(-dt * 8);
    b.kz *= Math.exp(-dt * 8);
  }

  const a = b.data.arena;
  const onArena = Math.abs(miko.x - a.x) < a.w / 2 + 0.3 && Math.abs(miko.z - a.z) < a.d / 2 + 0.3 && miko.y > a.top - 1 && miko.y < a.top + 4;
  const sees = onArena && canSee(b, miko.x, miko.z, crates);
  if (sees) {
    b.lastX = miko.x;
    b.lastZ = miko.z;
  }
  const dist = Math.hypot(miko.x - b.x, miko.z - b.z);
  b.timer -= dt;

  switch (b.phase) {
    case 'prowl': {
      if (!onArena) break;
      if (!sees) {
        b.phase = 'searching';
        b.timer = BOSS.searchTime;
        ev.push('lost');
        break;
      }
      face(b, miko.x, miko.z);
      if (dist > 1.7) move(b, BOSS.prowlSpeed * fast, dt, crates);
      b.rage = Math.min(1, b.rage + BOSS.rageRate * fast * dt);
      if (dist < BOSS.swatRange && b.swatReady === 0) {
        b.phase = 'swat';
        b.timer = BOSS.swatWindup / Math.sqrt(speedMul);
        ev.push('swat-windup');
      } else if (b.rage >= 1) {
        b.phase = 'angry';
        b.timer = BOSS.angryTime / Math.sqrt(fast);
        b.chain = b.furious ? 2 : 1;
        ev.push('angry');
      }
      break;
    }
    case 'searching': {
      b.rage = Math.max(0, b.rage - BOSS.coolRate * dt);
      if (sees) {
        b.phase = 'prowl';
        ev.push('found');
        break;
      }
      const d = face(b, b.lastX, b.lastZ);
      if (d > 0.5) move(b, BOSS.searchSpeed * speedMul, dt, crates);
      if (b.timer <= 0) {
        b.rage = 0;
        b.phase = 'prowl';
        ev.push('calm');
      }
      break;
    }
    case 'angry': {
      if (sees) face(b, miko.x, miko.z);
      if (b.timer <= 0) {
        if (!sees && onArena) {
          // he lost you right before charging
          b.phase = 'searching';
          b.timer = BOSS.searchTime;
          ev.push('lost');
          break;
        }
        b.phase = 'charge';
        b.timer = BOSS.chargeTime;
        ev.push('charge');
      }
      break;
    }
    case 'charge': {
      const nx = b.x + b.dirX * BOSS.chargeSpeed * fast * dt;
      const nz = b.z + b.dirZ * BOSS.chargeSpeed * fast * dt;
      const crate = touchesCrate(nx, nz, b.dirX, b.dirZ, crates);
      if (crate) {
        // bounce back a little so his face never ends up inside the crate
        b.x -= b.dirX * 0.35;
        b.z -= b.dirZ * 0.35;
        b.phase = 'dazed';
        b.timer = BOSS.dazeTime * dazeMul;
        b.rage = 0;
        b.chain = 0;
        ev.push('crash');
      } else if (!inArena(b, nx, nz, BOSS.radius) || b.timer <= 0) {
        b.chain -= 1;
        if (b.chain > 0) {
          b.phase = 'angry';
          b.timer = 0.45;
        } else {
          b.phase = 'tired';
          b.timer = BOSS.tiredTime * dazeMul;
          b.rage = 0;
          ev.push('skid');
        }
      } else {
        b.x = nx;
        b.z = nz;
      }
      const sameLevel = miko.y < b.y + BOSS.height && miko.y > b.y - 0.5;
      if (b.phase === 'charge' && sameLevel && Math.hypot(miko.x - b.x, miko.z - b.z) < BOSS.radius + 0.5) {
        ev.push('hit-miko');
        b.phase = 'prowl';
        b.rage = 0.35;
        b.chain = 0;
      }
      break;
    }
    case 'swat': {
      if (b.timer <= 0) {
        const fx = (miko.x - b.x) / (dist || 1);
        const fz = (miko.z - b.z) / (dist || 1);
        const inFront = fx * b.dirX + fz * b.dirZ > 0.3;
        if (dist < BOSS.swatRange && inFront && miko.y < b.y + 1.4) ev.push('hit-miko');
        b.phase = 'prowl';
        b.swatReady = BOSS.swatCooldown;
      }
      break;
    }
    case 'dazed':
    case 'tired': {
      if (b.timer <= 0) b.phase = 'prowl';
      break;
    }
  }
  unstick(b, crates);
  return ev;
}

export interface HitResult {
  dealt: number;
  defeated: boolean;
  /** A pounce while he was angry: his charge is cancelled and he is dazed. */
  countered: boolean;
  /** He just became furious (half health). */
  furious: boolean;
}

/**
 * Miko hits Brutus.
 * @param amount 1 for a swipe, 2 for the last swipe of a combo or a pounce
 * @param pounce true for a pounce-dash (can counter a charge)
 */
export function hitBoss(b: BossState, amount: number, fromX: number, fromZ: number, pounce: boolean): HitResult {
  const r: HitResult = { dealt: 0, defeated: false, countered: false, furious: false };
  if (b.phase === 'defeated') return r;
  let dmg = amount;
  if (b.phase === 'dazed') dmg *= 2;
  if (pounce && b.phase === 'angry') {
    r.countered = true;
    dmg += 1;
    b.phase = 'dazed';
    b.timer = 1.8;
    b.rage = 0;
    b.chain = 0;
  }
  b.hp = Math.max(0, b.hp - dmg);
  r.dealt = dmg;
  b.flash = 0.25;
  const dx = b.x - fromX;
  const dz = b.z - fromZ;
  const d = Math.hypot(dx, dz) || 1;
  b.kx = (dx / d) * (pounce ? 6 : 1.2);
  b.kz = (dz / d) * (pounce ? 6 : 1.2);
  if (b.phase === 'prowl' || b.phase === 'searching') b.rage = Math.min(1, b.rage + 0.18);
  if (!b.furious && b.hp <= b.maxHp / 2 && b.hp > 0) {
    b.furious = true;
    r.furious = true;
  }
  if (b.hp <= 0) {
    b.phase = 'defeated';
    r.defeated = true;
  }
  return r;
}

/** Solid boxes for the crates (Miko can stand on them). */
export const crateBoxes = (crates: Crate[], top: number): Box[] =>
  crates.map((c) => ({ min: [c.x - c.size / 2, top, c.z - c.size / 2], max: [c.x + c.size / 2, top + (c.height ?? c.size), c.z + c.size / 2] }));
