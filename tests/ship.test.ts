// Tests for the Rat Ship, waves, whirlpools, hidden stones and Cat-Sense.
import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/levels';
import { Obstacles, WAVE_HEIGHT } from '../src/game/obstacles';
import { makeBody, maxJumpHeight, PHYS, step, WATER_GROUND } from '../src/game/physics';
import { cannonInReach, corkCannon, createShip, deckY, rockPush, SHIP, shipHp, updateShip } from '../src/game/ship';
import { makeSense, SENSE, senseGlow, startSense, updateSense } from '../src/game/sense';

const DT = 1 / 120;
const m8 = MISSIONS.find((m) => m.id === 'ch3-m2-rat-ship')!;
const data = m8.boss!;

describe('the Rat Ship', () => {
  it('sails back and forth across the basin', () => {
    const s = createShip(data, 3);
    const xs: number[] = [];
    for (let i = 0; i < SHIP.period / DT; i++) xs.push(updateShip(s, DT, { x: 0, y: 30, z: 0, ground: null }, 0) && s.x);
    expect(Math.min(...xs)).toBeLessThan(-6.5);
    expect(Math.max(...xs)).toBeGreaterThan(6.5);
  });

  it('fires cheese cannonballs at Miko out on the water, and they hit if she stands still', () => {
    const s = createShip(data, 3);
    const miko = { x: 0, y: -0.4, z: data.arena.z + 8, ground: WATER_GROUND };
    const ev: string[] = [];
    for (let i = 0; i < 5 / DT; i++) ev.push(...updateShip(s, DT, miko, -0.4).events);
    expect(ev).toContain('fire');
    expect(ev).toContain('hit-miko');
  });

  it('does not fire at Miko while she is on the deck, and carries her along', () => {
    const s = createShip(data, 3);
    const miko = { x: s.x, y: deckY(s), z: s.z, ground: s.box };
    let moved = 0;
    const ev: string[] = [];
    for (let i = 0; i < 3 / DT; i++) {
      const r = updateShip(s, DT, miko, deckY(s));
      ev.push(...r.events);
      moved += Math.abs(r.dx);
    }
    expect(ev).not.toContain('fire');
    expect(moved).toBeGreaterThan(1);
  });

  it('its deck is too high for one jump but fine for a double jump', () => {
    expect(SHIP.deck).toBeGreaterThan(maxJumpHeight());
    expect(SHIP.deck).toBeLessThan(maxJumpHeight() * 1.8);
  });

  it('creaks before it rocks, and a rock throws Miko over the side', () => {
    const s = createShip(data, 3);
    const ev: string[] = [];
    for (let i = 0; i < SHIP.rockEvery / DT + 2; i++) ev.push(...updateShip(s, DT, { x: 0, y: 30, z: 0, ground: null }, 0).events);
    expect(ev.indexOf('creak')).toBeGreaterThanOrEqual(0);
    expect(ev.indexOf('creak')).toBeLessThan(ev.indexOf('rock'));
    const p = rockPush(s, { z: s.z + 1 });
    expect(p.vz).toBeGreaterThan(PHYS.splashMin);
  });

  it('a claw corks a cannon; most corked = furious; all corked = the captain gives up', () => {
    const s = createShip(data, 3);
    const [x, y, z] = [s.x + s.cannons[0].at, deckY(s), s.z];
    expect(cannonInReach(s, { x, y, z })).toBe(0);
    expect(corkCannon(s, 0).ok).toBe(true);
    expect(corkCannon(s, 0).ok).toBe(false);
    expect(corkCannon(s, 1).furious).toBe(true);
    expect(corkCannon(s, 2).defeated).toBe(true);
    expect(shipHp(s)).toBe(0);
    const x0 = s.x;
    updateShip(s, 1, { x: 0, y: 30, z: 0, ground: null }, 0);
    expect(s.x).toBe(x0);
  });
});

describe('waves and whirlpools', () => {
  it('a wave knocks Miko over unless she jumps it', () => {
    const obs = new Obstacles({ waves: [{ from: [0, -10], to: [0, 10], width: 8, y: -0.4, period: 4, count: 1 }] });
    const low = makeBody([0, -0.4, 0]);
    const high = makeBody([0, -0.4 + WAVE_HEIGHT + 0.3, 0]);
    let hitLow = false;
    let hitHigh = false;
    for (let i = 0; i < 4 / DT; i++) {
      hitLow ||= obs.update(0, low).includes('wave');
      hitHigh ||= obs.update(DT, high).includes('wave');
    }
    expect(hitLow).toBe(true);
    expect(hitHigh).toBe(false);
  });

  it('a whirlpool pulls Miko in while she is on the water, and its middle pulls her under', () => {
    const obs = new Obstacles({ whirlpools: [{ x: 0, z: 0, radius: 3, y: -0.4, pull: 3 }] });
    const b = makeBody([2, -0.4, 0]);
    obs.update(DT, b);
    expect(obs.wind![0]).toBeLessThan(0);
    const eye = makeBody([0.3, -0.4, 0]);
    expect(obs.update(DT, eye)).toContain('whirlpool');
    expect(obs.update(DT, makeBody([0.3, 3, 0]))).not.toContain('whirlpool');
  });

  it('hidden stones are solid even when you cannot see them', () => {
    const obs = new Obstacles({ hidden: [{ x: 0, z: 0, size: 1.8, top: 2 }] });
    const b = makeBody([0, 2.01, 0]);
    for (let i = 0; i < 10; i++) step(b, { x: 0, z: 0, jump: false }, DT, obs.boxes());
    expect(b.onGround).toBe(true);
    expect(b.y).toBeCloseTo(2);
  });
});

describe('Cat-Sense', () => {
  it('shows hidden things for a few seconds, then needs a rest', () => {
    const s = makeSense();
    expect(senseGlow(s)).toBe(0);
    expect(startSense(s)).toBe(true);
    updateSense(s, 1);
    expect(senseGlow(s)).toBe(1);
    expect(startSense(s)).toBe(false);
    updateSense(s, SENSE.time);
    expect(senseGlow(s)).toBe(0);
    expect(startSense(s)).toBe(false);
    updateSense(s, SENSE.rest + 0.1);
    expect(startSense(s)).toBe(true);
  });
});
