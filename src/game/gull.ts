// Boss rules (no graphics) for Captain Gull, the first boss of Chapter 3 (the Harbour).
// A big, proud seagull with a captain's hat who stole a Shadow Paw scroll and will not come down.
//  - He flies a loop high over the harbour pier, right over the tops of the warm-air chimneys.
//  - While Miko is down on the pier he drops smelly fish at her. A red ring shows where each lands.
//  - To catch him, Miko rides the warm air up with her Glide Cape and waits at the top.
//    When he flies through, she TAGS him: feathers fly and he is DIZZY for a moment.
//  - After half his tags he is FURIOUS: he flies faster and drops two fish at a time.
// When he is out of tags he lands on the pier, out of breath, laughs, and gives back the scroll. Nobody gets hurt.
import type { BossData } from './boss';

export type GullPhase = 'fly' | 'dizzy' | 'beaten';
export type GullEvent = 'drop' | 'splat' | 'hit-miko' | 'tag' | 'furious' | 'defeated';

export const GULL = {
  speed: 5.2,
  furiousSpeed: 6.6,
  /** Miko this close (her middle to his body), in the air, tags him. */
  tagRange: 1.6,
  dizzyTime: 1.8,
  dizzySpeed: 1.6,
  dropEvery: 2.3,
  furiousDropEvery: 1.7,
  fishFlight: 1.1,
  fishSplash: 0.8,
};

export interface Fish {
  fx: number;
  fy: number;
  fz: number;
  tx: number;
  ty: number;
  tz: number;
  t: number;
  flight: number;
}

export interface GullState {
  data: BossData;
  path: [number, number, number][];
  /** Index of the path point he is flying toward. */
  next: number;
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirZ: number;
  phase: GullPhase;
  timer: number;
  hp: number;
  maxHp: number;
  fish: Fish[];
  dropTimer: number;
  furious: boolean;
  defeated: boolean;
  flash: number;
}

export function createGull(data: BossData, health: number): GullState {
  const path = data.path ?? [];
  if (path.length < 3) throw new Error('Captain Gull needs a flight path of at least three points');
  const hp = Math.max(3, Math.round(health));
  return { data, path, next: 1, x: path[0][0], y: path[0][1], z: path[0][2], dirX: 0, dirZ: -1, phase: 'fly', timer: 0, hp, maxHp: hp, fish: [], dropTimer: 1.5, furious: false, defeated: false, flash: 0 };
}

/** Where a fish is, t from 0 to 1 of its fall. */
export function fishPoint(f: Fish): [number, number, number] {
  const t = Math.min(1, f.t / f.flight);
  return [f.fx + (f.tx - f.fx) * t, f.fy + (f.ty - f.fy) * t * t, f.fz + (f.tz - f.fz) * t];
}

/** Miko's middle is this far above her feet. */
const MIDDLE = 0.8;

/**
 * Move Captain Gull forward in time.
 * @param miko Miko's feet, and whether she is in the air
 * @param groundY height of whatever Miko is over (where a fish aimed at her lands)
 */
export function updateGull(s: GullState, dt: number, miko: { x: number; y: number; z: number; onGround: boolean }, groundY: number, speedMul = 1): GullEvent[] {
  const ev: GullEvent[] = [];
  s.flash = Math.max(0, s.flash - dt);
  for (let i = s.fish.length - 1; i >= 0; i--) {
    const f = s.fish[i];
    f.t += dt;
    if (f.t >= f.flight) {
      s.fish.splice(i, 1);
      ev.push('splat');
      if (Math.hypot(miko.x - f.tx, miko.z - f.tz) < GULL.fishSplash && miko.y < f.ty + 1.2 && miko.y > f.ty - 0.6) ev.push('hit-miko');
    }
  }
  if (s.defeated) return ev;

  // fly along the loop
  const speed = (s.phase === 'dizzy' ? GULL.dizzySpeed : s.furious ? GULL.furiousSpeed : GULL.speed) * speedMul;
  let move = speed * dt;
  while (move > 0) {
    const [tx, ty, tz] = s.path[s.next];
    const dx = tx - s.x;
    const dy = ty - s.y;
    const dz = tz - s.z;
    const d = Math.hypot(dx, dy, dz);
    if (d <= move) {
      s.x = tx;
      s.y = ty;
      s.z = tz;
      move -= d;
      s.next = (s.next + 1) % s.path.length;
    } else {
      s.x += (dx / d) * move;
      s.y += (dy / d) * move;
      s.z += (dz / d) * move;
      const flat = Math.hypot(dx, dz) || 1;
      s.dirX = dx / flat;
      s.dirZ = dz / flat;
      move = 0;
    }
  }
  if (s.phase === 'dizzy' && (s.timer -= dt) <= 0) s.phase = 'fly';

  // TAG: Miko in the air, right where he flies
  if (s.phase === 'fly' && !miko.onGround && Math.hypot(miko.x - s.x, miko.y + MIDDLE - s.y, miko.z - s.z) < GULL.tagRange) {
    s.hp--;
    s.flash = 0.3;
    ev.push('tag');
    if (s.hp <= 0) {
      s.phase = 'beaten';
      s.defeated = true;
      s.fish.length = 0;
      // he glides down and lands on the pier
      s.x = s.data.start[0];
      s.z = s.data.start[1];
      s.y = s.data.arena.top;
      ev.push('defeated');
      return ev;
    }
    s.phase = 'dizzy';
    s.timer = GULL.dizzyTime;
    if (!s.furious && s.hp <= s.maxHp / 2) {
      s.furious = true;
      ev.push('furious');
    }
  }

  // drop smelly fish on Miko while she is down on the pier
  const a = s.data.arena;
  const onPier = miko.onGround && Math.abs(miko.x - a.x) < a.w / 2 && Math.abs(miko.z - a.z) < a.d / 2;
  if (onPier && s.phase === 'fly') {
    s.dropTimer -= dt * speedMul;
    if (s.dropTimer <= 0) {
      s.dropTimer = s.furious ? GULL.furiousDropEvery : GULL.dropEvery;
      const aims = s.furious ? [-1.2, 1.2] : [0];
      for (const off of aims) s.fish.push({ fx: s.x, fy: s.y - 0.3, fz: s.z, tx: miko.x + off, ty: groundY, tz: miko.z, t: 0, flight: GULL.fishFlight });
      ev.push('drop');
    }
  }
  return ev;
}
