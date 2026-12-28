// Boss rules (no graphics) for the Rat Ship, the second boss of Chapter 3 (the Harbour).
// The Rat Gang's ship sails back and forth across the harbour basin. Its captain, a rat in a pirate hat, has a scroll.
//  - Its cheese cannons fire at Miko while she is out on the water. A red ring shows where each ball lands.
//  - Splash Dash across the water and double jump up onto the deck.
//  - On deck, claw a cannon to CORK it (it can never fire again).
//  - Every few seconds the ship creaks (the warning), then ROCKS on a big wave: if Miko is standing on the deck she
//    slides off into the water. Jump right when it rocks to stay on board!
//  - With most cannons corked the crew panics (FURIOUS): the ship sails faster and rocks more often.
// When every cannon is corked the captain waves a white flag and the ship stops. Nobody gets hurt.
import type { BossData } from './boss';
import type { Box } from './physics';

export type ShipEvent = 'fire' | 'splat' | 'hit-miko' | 'creak' | 'rock' | 'cork' | 'furious' | 'defeated';

export const SHIP = {
  length: 9,
  width: 3.6,
  /** The deck is this far above the water: too high for one jump, fine for a double jump. */
  deck: 2.4,
  period: 14,
  furiousPeriod: 10,
  fireEvery: 2.1,
  furiousFireEvery: 1.5,
  ballFlight: 1.3,
  splash: 0.9,
  /** Cannons only fire at Miko when she is this close. */
  range: 20,
  rockEvery: 6,
  furiousRockEvery: 4.4,
  /** The ship creaks for this long before it rocks. */
  rockWarn: 1.2,
  /** How hard a rock throws Miko off the deck. */
  rockPush: 9,
  /** Claw range to a cannon. */
  corkRange: 1.7,
};

export interface Ball {
  fx: number;
  fy: number;
  fz: number;
  tx: number;
  ty: number;
  tz: number;
  t: number;
  flight: number;
}

export interface ShipState {
  data: BossData;
  /** Middle of the deck. */
  x: number;
  z: number;
  /** Seconds the ship has been sailing (its place on the back-and-forth trip). */
  sail: number;
  /** Cannons along the deck: their spot (from the middle, along the ship) and whether they are corked. */
  cannons: { at: number; corked: boolean }[];
  balls: Ball[];
  fireTimer: number;
  nextCannon: number;
  rockTimer: number;
  creaked: boolean;
  furious: boolean;
  defeated: boolean;
  /** The deck, as a solid box (it moves with the ship). */
  box: Box;
}

export const deckY = (s: { data: BossData }): number => s.data.arena.top + SHIP.deck;
export const shipHp = (s: ShipState): number => s.cannons.filter((c) => !c.corked).length;

/** The ship sails between the first two points of its path (x, z), slowing down at each end. */
function placeShip(s: ShipState): void {
  const [a, b] = s.data.path!;
  const period = s.furious ? SHIP.furiousPeriod : SHIP.period;
  const k = (1 - Math.cos((2 * Math.PI * s.sail) / period)) / 2;
  s.x = a[0] + (b[0] - a[0]) * k;
  s.z = a[2] + (b[2] - a[2]) * k;
  const top = deckY(s);
  s.box.min[0] = s.x - SHIP.length / 2;
  s.box.max[0] = s.x + SHIP.length / 2;
  s.box.min[1] = s.data.arena.top - 1.2;
  s.box.max[1] = top;
  s.box.min[2] = s.z - SHIP.width / 2;
  s.box.max[2] = s.z + SHIP.width / 2;
}

export function createShip(data: BossData, health: number): ShipState {
  if (!data.path || data.path.length < 2) throw new Error('The Rat Ship needs a path with two points');
  const n = Math.max(2, Math.min(5, Math.round(health)));
  const spread = SHIP.length * 0.7;
  const s: ShipState = {
    data,
    x: 0,
    z: 0,
    sail: 0,
    cannons: Array.from({ length: n }, (_, k) => ({ at: -spread / 2 + (n === 1 ? 0 : (k / (n - 1)) * spread), corked: false })),
    balls: [],
    fireTimer: 1.5,
    nextCannon: 0,
    rockTimer: SHIP.rockEvery,
    creaked: false,
    furious: false,
    defeated: false,
    box: { min: [0, 0, 0], max: [0, 0, 0] },
  };
  placeShip(s);
  return s;
}

export function cannonPoint(s: ShipState, k: number): [number, number, number] {
  return [s.x + s.cannons[k].at, deckY(s), s.z];
}

/** Is Miko standing on the deck? */
export const onDeck = (s: ShipState, miko: { ground: Box | null }): boolean => miko.ground === s.box;

/** The cannon Miko could claw right now, or -1. */
export function cannonInReach(s: ShipState, miko: { x: number; y: number; z: number }): number {
  let best = -1;
  let bestD = SHIP.corkRange;
  s.cannons.forEach((c, k) => {
    if (c.corked) return;
    const [x, y, z] = cannonPoint(s, k);
    const d = Math.hypot(miko.x - x, miko.z - z);
    if (d < bestD && Math.abs(miko.y - y) < 1.3) {
      best = k;
      bestD = d;
    }
  });
  return best;
}

/** Cork cannon k. */
export function corkCannon(s: ShipState, k: number): { ok: boolean; furious: boolean; defeated: boolean } {
  const r = { ok: false, furious: false, defeated: false };
  if (s.defeated || !s.cannons[k] || s.cannons[k].corked) return r;
  s.cannons[k].corked = true;
  r.ok = true;
  const left = shipHp(s);
  if (left === 0) {
    s.defeated = true;
    s.balls.length = 0;
    r.defeated = true;
  } else if (!s.furious && left <= s.cannons.length / 3) {
    // same place on the trip, just faster from now on
    s.furious = true;
    s.sail *= SHIP.furiousPeriod / SHIP.period;
    r.furious = true;
  }
  return r;
}

/**
 * Move the ship forward in time.
 * @param miko Miko's feet and what she stands on
 * @param groundY height of whatever Miko is over (where a cannonball aimed at her lands)
 * @returns events, and how far the ship moved (to carry Miko along if she is on deck)
 */
export function updateShip(s: ShipState, dt: number, miko: { x: number; y: number; z: number; ground: Box | null }, groundY: number, speedMul = 1): { events: ShipEvent[]; dx: number; dz: number } {
  const ev: ShipEvent[] = [];
  const x0 = s.x;
  const z0 = s.z;
  for (let i = s.balls.length - 1; i >= 0; i--) {
    const b = s.balls[i];
    b.t += dt;
    if (b.t >= b.flight) {
      s.balls.splice(i, 1);
      ev.push('splat');
      if (Math.hypot(miko.x - b.tx, miko.z - b.tz) < SHIP.splash && miko.y < b.ty + 1.2 && miko.y > b.ty - 0.6) ev.push('hit-miko');
    }
  }
  if (s.defeated) return { events: ev, dx: 0, dz: 0 };
  s.sail += dt * speedMul;
  placeShip(s);
  const aboard = onDeck(s, miko);

  // cannons fire at Miko while she is off the ship and close enough
  const d = Math.hypot(miko.x - s.x, miko.z - s.z);
  if (!aboard && d < SHIP.range && miko.y < deckY(s)) {
    s.fireTimer -= dt * speedMul;
    if (s.fireTimer <= 0) {
      s.fireTimer = s.furious ? SHIP.furiousFireEvery : SHIP.fireEvery;
      for (let tries = 0; tries < s.cannons.length; tries++) {
        const k = (s.nextCannon + tries) % s.cannons.length;
        if (s.cannons[k].corked) continue;
        s.nextCannon = k + 1;
        const [cx, cy, cz] = cannonPoint(s, k);
        s.balls.push({ fx: cx, fy: cy + 0.6, fz: cz, tx: miko.x, ty: groundY, tz: miko.z, t: 0, flight: SHIP.ballFlight });
        ev.push('fire');
        break;
      }
    }
  }

  // the ship creaks, then rocks on a big wave
  s.rockTimer -= dt * speedMul;
  if (!s.creaked && s.rockTimer <= SHIP.rockWarn) {
    s.creaked = true;
    ev.push('creak');
  }
  if (s.rockTimer <= 0) {
    s.rockTimer = s.furious ? SHIP.furiousRockEvery : SHIP.rockEvery;
    s.creaked = false;
    ev.push('rock');
  }
  return { events: ev, dx: s.x - x0, dz: s.z - z0 };
}

/** The push a rock gives Miko if she is standing on the deck: over the side, into the water. */
export function rockPush(s: ShipState, miko: { z: number }): { vx: number; vy: number; vz: number } {
  const side = miko.z >= s.z ? 1 : -1;
  return { vx: 0, vy: 6, vz: side * SHIP.rockPush };
}
