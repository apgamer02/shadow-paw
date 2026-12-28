// Tests for the newer obstacles: neon tiles, conveyor belts, wind blowers, flower pots, rolling barrels and slippery roofs.
import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/levels';
import { BLINK_WARN, GUST_WARN, Obstacles, POT_FALL } from '../src/game/obstacles';
import { makeBody, PHYS, step, type Box } from '../src/game/physics';

const DT = 1 / 120;
const floor: Box = { min: [-20, -40, -20], max: [20, 0, 20] };

describe('neon tiles', () => {
  const obs = () => new Obstacles({ blinks: [{ x: 0, z: 0, size: 1.4, top: 1, period: 4, on: 0.5, offset: 0 }] });
  it('hold Miko while lit, blink as a warning, then drop her', () => {
    const o = obs();
    const body = makeBody([0, 1, 0]);
    const states: number[] = [];
    for (let i = 0; i < 2.5 / DT; i++) {
      o.update(DT, body);
      step(body, { x: 0, z: 0, jump: false }, DT, o.boxes());
      states.push(o.blinkState(0));
      if (o.time < 2 - BLINK_WARN - 0.05) expect(body.onGround).toBe(true);
    }
    expect(states).toContain(0.5);
    expect(states.at(-1)).toBe(0);
    expect(body.y).toBeLessThan(0.5);
  });
  it('come back after a while', () => {
    const o = obs();
    for (let i = 0; i < 4.1 / DT; i++) o.update(DT, makeBody([9, 9, 9]));
    expect(o.blinkState(0)).toBe(1);
  });
});

describe('conveyor belts', () => {
  it('carry Miko along when she stands still', () => {
    const o = new Obstacles({ belts: [{ x: 0, z: 0, w: 4, d: 4, top: 1, push: [2, 0] }] });
    const body = makeBody([-1, 1, 0]);
    for (let i = 0; i < 1 / DT; i++) {
      o.update(DT, body);
      step(body, { x: 0, z: 0, jump: false }, DT, o.boxes());
    }
    expect(body.x).toBeGreaterThan(0.8);
  });
});

describe('wind blowers', () => {
  const o = () => new Obstacles({ gusts: [{ x: 0, z: 0, w: 6, d: 6, y: 0, height: 4, push: [5, 0], period: 3, on: 0.4, offset: 0 }] });
  it('blow Miko sideways while on, and warn before they start', () => {
    const obs = o();
    const body = makeBody([0, 0, 0]);
    const states: number[] = [];
    for (let i = 0; i < 1 / DT; i++) {
      obs.update(DT, body);
      step(body, { x: 0, z: 0, jump: false, wind: obs.wind }, DT, [floor, ...obs.boxes()]);
    }
    // blown all the way to the edge of the windy area
    expect(body.x).toBeGreaterThan(2.5);
    for (let i = 0; i < 2 / DT; i++) {
      obs.update(DT, body);
      states.push(obs.gustState(0));
    }
    expect(states.some((s) => s > 0 && s < 1)).toBe(true);
    expect(GUST_WARN).toBeGreaterThan(0.5);
  });
  it('do nothing outside their area', () => {
    const obs = o();
    obs.update(DT, makeBody([10, 0, 0]));
    expect(obs.wind).toBeUndefined();
  });
});

describe('flower pots', () => {
  const data = { pots: [{ x: 0, z: 0, y: 0, period: 2, offset: 0 }] };
  it('bonk Miko if she stands where the shadow is', () => {
    const obs = new Obstacles(data);
    const ev: string[] = [];
    for (let i = 0; i < 2.2 / DT; i++) ev.push(...obs.update(DT, makeBody([0, 0, 0])));
    expect(ev).toContain('pot');
  });
  it('miss her if she steps aside', () => {
    const obs = new Obstacles(data);
    const ev: string[] = [];
    for (let i = 0; i < 2.2 / DT; i++) ev.push(...obs.update(DT, makeBody([1.2, 0, 0])));
    expect(ev).not.toContain('pot');
  });
  it('give enough warning to step aside', () => {
    expect(POT_FALL).toBeGreaterThanOrEqual(1);
    expect(POT_FALL * PHYS.speed).toBeGreaterThan(3);
  });
});

describe('rolling barrels', () => {
  const data = { barrels: [{ from: [-4, 0] as [number, number], to: [4, 0] as [number, number], y: 0, period: 2, count: 1 }] };
  it('bump Miko when they roll into her', () => {
    const obs = new Obstacles(data);
    const ev: string[] = [];
    for (let i = 0; i < 2 / DT; i++) ev.push(...obs.update(DT, makeBody([0, 0, 0])));
    expect(ev).toContain('barrel');
  });
  it('roll under her when she jumps', () => {
    const obs = new Obstacles(data);
    const body = makeBody([0, 0, 0]);
    const ev: string[] = [];
    for (let i = 0; i < 2 / DT; i++) {
      const [[x]] = obs.barrelPoints(0);
      const jump = body.onGround && Math.abs(x) < 1.2 && x < 0;
      ev.push(...obs.update(DT, body));
      step(body, { x: 0, z: 0, jump }, DT, [floor]);
    }
    expect(ev).not.toContain('barrel');
  });
});

describe('slippery roofs', () => {
  it('make Miko slide on after she lets go', () => {
    const roof: Box = { ...floor, slippery: true };
    const body = makeBody([0, 0, 0]);
    for (let i = 0; i < 1.5 / DT; i++) step(body, { x: 0, z: -1, jump: false }, DT, [roof]);
    const z = body.z;
    for (let i = 0; i < 0.5 / DT; i++) step(body, { x: 0, z: 0, jump: false }, DT, [roof]);
    expect(z - body.z).toBeGreaterThan(1);
    const dry = makeBody([0, 0, 0]);
    for (let i = 0; i < 0.2 / DT; i++) step(dry, { x: 0, z: -1, jump: false }, DT, [floor]);
    const z2 = dry.z;
    for (let i = 0; i < 0.5 / DT; i++) step(dry, { x: 0, z: 0, jump: false }, DT, [floor]);
    expect(dry.z).toBeCloseTo(z2);
  });
});

describe('every level brings something new', () => {
  const kinds = ['blinks', 'belts', 'gusts', 'pots', 'barrels', 'turntables', 'hooks', 'presses', 'slideHooks', 'updrafts', 'lanterns', 'fireworks', 'ziplines', 'buoys', 'cranes', 'waves', 'whirlpools', 'hidden', 'currents', 'leapingFish', 'fakes'] as const;
  it('later levels use obstacle kinds the earlier levels did not have', () => {
    const seen = new Set<string>();
    MISSIONS.forEach((m, i) => {
      const here = new Set<string>(kinds.filter((k) => (m[k] ?? []).length));
      if (m.roofs.some((r) => r.slippery)) here.add('slippery');
      if (m.water) here.add('water');
      if (m.water?.tide) here.add('tide');
      const fresh = [...here].filter((k) => !seen.has(k));
      if (i > 0) expect(fresh.length, `${m.id} should add new obstacles`).toBeGreaterThan(0);
      here.forEach((k) => seen.add(k));
    });
  });
});
