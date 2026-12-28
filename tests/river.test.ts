// Tests for the River Run: the tide, currents, leaping fish, fake stones, and Chapter 3 as a whole.
import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/levels';
import { Obstacles } from '../src/game/obstacles';
import { makeBody, step, WATER_GROUND, type Box } from '../src/game/physics';

const DT = 1 / 120;
const m9 = MISSIONS.find((m) => m.id === 'ch3-m3-river-run')!;

describe('the tide', () => {
  it('rises and falls, and the low dock goes under at high tide', () => {
    const obs = new Obstacles(m9);
    const ys: number[] = [];
    for (let i = 0; i < 9 / DT; i++) {
      obs.update(DT, makeBody([50, 50, 50]));
      ys.push(obs.waterY());
    }
    const low = m9.roofs.find((r) => r.top < 0)!;
    expect(Math.max(...ys)).toBeGreaterThan(low.top + 0.5);
    expect(Math.min(...ys)).toBeLessThan(low.top - 0.5);
  });

  it('running Miko pops up onto the water when the tide covers the dock under her', () => {
    const dock: Box[] = [{ min: [-5, -40, -50], max: [5, -0.4, 5] }];
    const b = makeBody([0, -0.4, 0]);
    for (let i = 0; i < 30; i++) step(b, { x: 0, z: -1, jump: false }, DT, dock, 2, false, [], false, [], { y: -1, run: true });
    expect(b.ground).toBe(dock[0]);
    for (let i = 0; i < 30; i++) step(b, { x: 0, z: -1, jump: false }, DT, dock, 2, false, [], false, [], { y: 0.2, run: true });
    expect(b.ground).toBe(WATER_GROUND);
    expect(b.y).toBeCloseTo(0.2);
  });
});

describe('currents, fish and fake stones', () => {
  it('a current pushes Miko while she is on the water', () => {
    const obs = new Obstacles({ water: { y: -0.4 }, currents: [{ x: 0, z: 0, w: 10, d: 10, push: [2.4, 0] }] });
    obs.update(DT, makeBody([0, -0.4, 0]));
    expect(obs.wind?.[0]).toBeCloseTo(2.4);
    obs.update(DT, makeBody([0, 3, 0]));
    expect(obs.wind).toBeUndefined();
  });

  it('a leaping fish bumps Miko when it flies through her, then splashes back in', () => {
    const obs = new Obstacles({ water: { y: -0.4 }, leapingFish: [{ from: [-4, 0], to: [4, 0], height: 2.2, period: 2.6, offset: 0 }] });
    const b = makeBody([0, -0.4 + 2.2 - 0.8, 0]);
    let hit = false;
    let wentUnder = false;
    for (let i = 0; i < 2.6 / DT; i++) {
      if (obs.update(DT, b).includes('fish')) hit = true;
      if (!obs.fishPoint(0).out) wentUnder = true;
    }
    expect(hit).toBe(true);
    expect(wentUnder).toBe(true);
  });

  it('fake stones are not solid, and every fake has a real hidden stone beside it', () => {
    const obs = new Obstacles(m9);
    for (const f of m9.fakes!) {
      const b = makeBody([f.x, f.top + 0.01, f.z]);
      for (let i = 0; i < 20; i++) step(b, { x: 0, z: 0, jump: false }, DT, obs.boxes());
      expect(b.y).toBeLessThan(f.top - 0.1);
      expect(m9.hidden!.some((h) => Math.abs(h.z - f.z) < 0.1 && Math.abs(h.top - f.top) < 0.1)).toBe(true);
    }
  });
});

describe('Chapter 3 is complete', () => {
  it('has three missions, Captain Gull and the Rat Ship in the power chain, and Shade at the end', () => {
    const ch3 = MISSIONS.filter((m) => m.chapter === 3);
    expect(ch3.map((m) => m.boss?.reward ?? null)).toEqual(['splashDash', 'catSense', null]);
    expect(ch3.every((m) => m.water)).toBe(true);
    expect(ch3[2].shade).toBeDefined();
  });
});
