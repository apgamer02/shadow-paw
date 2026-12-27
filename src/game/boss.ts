// Boss rules (no graphics). Brutus the Guard Dog:
//  - walks toward Miko, then crouches and CHARGES in a straight line
//  - if he crashes into a crate or skids to the edge of his roof, he gets dizzy
//  - pounce on his head while he is dizzy to score a hit; pouncing when he is awake just bounces you off
//  - bumping into him while he is awake (or getting charged) costs a heart
// When he runs out of hits he gives back the stolen Clan Scroll, which teaches Miko a new power.
import type { Box } from './physics';

export type BossPhase = 'idle' | 'windup' | 'charge' | 'stunned' | 'defeated';
export type BossEvent = 'windup' | 'charge' | 'crash' | 'hit-miko';
export type Power = 'doubleJump' | 'wallRun';

export interface BossData {
  kind: 'brutus';
  name: string;
  /** The roof Brutus lives on. He never leaves it. */
  arena: { x: number; z: number; w: number; d: number; top: number };
  start: [number, number];
  /** Hits needed on Medium. Easy needs one fewer, Hard one more. */
  hits: number;
  /** The power Miko learns from the scroll Brutus gives back. */
  reward: Power;
}

export interface Crate {
  x: number;
  z: number;
  size: number;
}

export const BOSS = {
  walkSpeed: 1.8,
  chargeSpeed: 11,
  windup: 0.9,
  stun: 2.8,
  cooldown: 1.4,
  radius: 0.85,
  /** Height of Brutus's head. Land on it from above. */
  height: 1.5,
  sight: 11,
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
  /** Seconds left of the red flash after a hit. */
  flash: number;
}

export function createBoss(data: BossData, hits: number): BossState {
  return { data, x: data.start[0], z: data.start[1], y: data.arena.top, dirX: 0, dirZ: 1, phase: 'idle', timer: BOSS.cooldown, hp: hits, maxHp: hits, flash: 0 };
}

function hitsCrate(x: number, z: number, crates: Crate[]): boolean {
  return crates.some((c) => Math.abs(x - c.x) < c.size / 2 + BOSS.radius * 0.8 && Math.abs(z - c.z) < c.size / 2 + BOSS.radius * 0.8);
}

/**
 * Move Brutus forward in time.
 * @param miko where Miko is
 * @param speedMul difficulty speed multiplier
 * @param stunMul difficulty dizzy-time multiplier
 */
export function updateBoss(b: BossState, dt: number, miko: { x: number; y: number; z: number }, crates: Crate[], speedMul = 1, stunMul = 1): BossEvent[] {
  const ev: BossEvent[] = [];
  b.flash = Math.max(0, b.flash - dt);
  if (b.phase === 'defeated') return ev;
  const a = b.data.arena;
  const dx = miko.x - b.x;
  const dz = miko.z - b.z;
  const dist = Math.hypot(dx, dz) || 1;
  const mikoOnArena = Math.abs(miko.x - a.x) < a.w / 2 + 0.5 && Math.abs(miko.z - a.z) < a.d / 2 + 0.5 && miko.y > a.top - 1;
  b.timer -= dt;

  if (b.phase === 'idle') {
    if (mikoOnArena) {
      b.dirX = dx / dist;
      b.dirZ = dz / dist;
      const nx = b.x + b.dirX * BOSS.walkSpeed * speedMul * dt;
      const nz = b.z + b.dirZ * BOSS.walkSpeed * speedMul * dt;
      if (!hitsCrate(nx, nz, crates) && dist > 1.6) {
        b.x = nx;
        b.z = nz;
      }
      if (b.timer <= 0 && dist < BOSS.sight) {
        b.phase = 'windup';
        b.timer = BOSS.windup / Math.sqrt(speedMul);
        ev.push('windup');
      }
    }
  } else if (b.phase === 'windup') {
    b.dirX = dx / dist;
    b.dirZ = dz / dist;
    if (b.timer <= 0) {
      b.phase = 'charge';
      b.timer = 3;
      ev.push('charge');
    }
  } else if (b.phase === 'charge') {
    const nx = b.x + b.dirX * BOSS.chargeSpeed * speedMul * dt;
    const nz = b.z + b.dirZ * BOSS.chargeSpeed * speedMul * dt;
    const minX = a.x - a.w / 2 + BOSS.radius;
    const maxX = a.x + a.w / 2 - BOSS.radius;
    const minZ = a.z - a.d / 2 + BOSS.radius;
    const maxZ = a.z + a.d / 2 - BOSS.radius;
    const offEdge = nx < minX || nx > maxX || nz < minZ || nz > maxZ;
    if (hitsCrate(nx, nz, crates) || offEdge || b.timer <= 0) {
      b.x = Math.min(maxX, Math.max(minX, b.x));
      b.z = Math.min(maxZ, Math.max(minZ, b.z));
      b.phase = 'stunned';
      b.timer = BOSS.stun * stunMul;
      ev.push('crash');
    } else {
      b.x = nx;
      b.z = nz;
    }
  } else if (b.phase === 'stunned') {
    if (b.timer <= 0) {
      b.phase = 'idle';
      b.timer = BOSS.cooldown;
    }
  }

  // bumping into Brutus while he is awake
  const close = Math.hypot(miko.x - b.x, miko.z - b.z) < BOSS.radius + 0.35;
  const sameLevel = miko.y < b.y + BOSS.height - 0.3 && miko.y > b.y - 1;
  if (close && sameLevel && b.phase !== 'stunned') {
    ev.push('hit-miko');
    if (b.phase === 'charge') {
      b.phase = 'idle';
      b.timer = BOSS.cooldown;
    }
  }
  return ev;
}

/** Is Miko landing on Brutus's head right now? */
export function onBossHead(b: BossState, miko: { x: number; y: number; z: number }, vy: number): boolean {
  if (b.phase === 'defeated' || vy >= 0) return false;
  const flat = Math.hypot(miko.x - b.x, miko.z - b.z);
  const dy = miko.y - b.y;
  return flat < BOSS.radius + 0.2 && dy > BOSS.height - 0.5 && dy < BOSS.height + 0.7;
}

/** Miko pounced on Brutus's head. Only counts while he is dizzy. */
export function stompBoss(b: BossState): 'hit' | 'defeated' | 'bounce' {
  if (b.phase !== 'stunned') return 'bounce';
  b.hp -= 1;
  b.flash = 0.4;
  if (b.hp <= 0) {
    b.phase = 'defeated';
    return 'defeated';
  }
  b.phase = 'idle';
  b.timer = BOSS.cooldown * 0.7;
  return 'hit';
}

/** Solid boxes for the crates (Miko can stand on them). */
export const crateBoxes = (crates: Crate[], top: number): Box[] =>
  crates.map((c) => ({ min: [c.x - c.size / 2, top, c.z - c.size / 2], max: [c.x + c.size / 2, top + c.size, c.z + c.size / 2] }));
