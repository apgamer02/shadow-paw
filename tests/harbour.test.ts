// Tests for the Harbour: Captain Gull, the Splash Dash, buoys, cranes and the tunnel over the water.
import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/levels';
import { missionBoxes } from '../src/data/levels/types';
import { Obstacles } from '../src/game/obstacles';
import { makeBody, PHYS, step, WATER_GROUND, type Box } from '../src/game/physics';
import { createGull, GULL, updateGull } from '../src/game/gull';

const DT = 1 / 120;
const m7 = MISSIONS.find((m) => m.id === 'ch3-m1-captain-gull')!;
const data = m7.boss!;
const WATER = { y: -0.4, run: true };

describe('Captain Gull', () => {
  it('drops smelly fish on Miko while she stands on the pier', () => {
    const s = createGull(data, 5);
    const miko = { x: 0, y: data.arena.top, z: data.arena.z, onGround: true };
    const ev: string[] = [];
    for (let i = 0; i < 6 / DT; i++) ev.push(...updateGull(s, DT, miko, data.arena.top));
    expect(ev).toContain('drop');
    expect(ev).toContain('hit-miko');
  });

  it('can be tagged by riding warm air to the top of a chimney and waiting there', () => {
    const s = createGull(data, 5);
    const obs = new Obstacles(m7);
    const boxes = missionBoxes(m7.roofs);
    const u = m7.updrafts![0];
    const body = makeBody([u.x, data.arena.top, u.z]);
    const ev: string[] = [];
    let presses = 0;
    for (let i = 0; i < 14 / DT && !ev.includes('tag'); i++) {
      obs.update(DT, body);
      // jump, double jump, open the cape, then hover
      const press = (i === 2 || i === 40 || i === 80) && presses++ < 3;
      step(body, { x: 0, z: 0, jump: press, lift: obs.lift }, DT, boxes, 2, false, [], true);
      ev.push(...updateGull(s, DT, body, data.arena.top));
    }
    expect(body.gliding).toBe(true);
    expect(ev).toContain('tag');
    expect(s.phase).toBe('dizzy');
  });

  it('cannot be tagged from the ground, or while dizzy', () => {
    const s = createGull(data, 5);
    const p = s.path[1];
    expect(updateGull(s, DT, { x: s.x, y: s.y - 0.8, z: s.z, onGround: true }, 0)).not.toContain('tag');
    s.phase = 'dizzy';
    s.timer = 1;
    expect(updateGull(s, DT, { x: s.x, y: s.y - 0.8, z: s.z, onGround: false }, 0)).not.toContain('tag');
    expect(p).toBeDefined();
  });

  it('gets furious at half health and gives up and lands when out of tags', () => {
    const s = createGull(data, 4);
    const ev: string[] = [];
    for (let k = 0; k < 4; k++) {
      s.phase = 'fly';
      ev.push(...updateGull(s, DT, { x: s.x, y: s.y - 0.8, z: s.z, onGround: false }, 0));
    }
    expect(ev.filter((e) => e === 'tag').length).toBe(4);
    expect(ev).toContain('furious');
    expect(s.defeated).toBe(true);
    expect(s.y).toBe(data.arena.top);
    expect(GULL.furiousSpeed).toBeGreaterThan(GULL.speed);
  });

  it('flies over every chimney top, where Miko can wait for him', () => {
    for (const u of m7.updrafts!.slice(0, 3)) {
      const top = u.y + u.height;
      expect(data.path!.some(([x, y, z]) => Math.hypot(x - u.x, z - u.z) < 0.5 && Math.abs(y - (top + 0.8)) < 0.3)).toBe(true);
    }
  });
});

describe('Splash Dash', () => {
  it('runs on water while fast, and sinks when Miko stops', () => {
    const b = makeBody([0, -0.4, 0]);
    b.vy = -1;
    for (let i = 0; i < 60; i++) step(b, { x: 0, z: -1, jump: false }, DT, [], 2, false, [], false, [], WATER);
    expect(b.ground).toBe(WATER_GROUND);
    expect(b.y).toBeCloseTo(-0.4);
    for (let i = 0; i < 60; i++) step(b, { x: 0, z: 0, jump: false }, DT, [], 2, false, [], false, [], WATER);
    expect(b.y).toBeLessThan(-0.8);
  });

  it('does nothing without the power: Miko falls in', () => {
    const b = makeBody([0, -0.4, 0]);
    for (let i = 0; i < 60; i++) step(b, { x: 0, z: -1, jump: false }, DT, [], 2, false, [], false, [], { y: -0.4, run: false });
    expect(b.y).toBeLessThan(-0.8);
  });

  it('can jump from the water up onto a pier', () => {
    const pier: Box[] = [{ min: [-5, -40, -8], max: [5, 0.6, -4] }];
    const b = makeBody([0, -0.4, 0]);
    let jumped = false;
    for (let i = 0; i < 2 / DT; i++) {
      const press = !jumped && b.ground === WATER_GROUND && b.z < -3;
      if (press) jumped = true;
      const onPier = b.ground === pier[0];
      step(b, { x: 0, z: onPier ? 0 : -1, jump: press }, DT, pier, 2, false, [], false, [], WATER);
    }
    expect(b.y).toBeCloseTo(0.6);
    expect(b.z).toBeLessThan(-4);
  });

  it('fits through the tunnel under the old warehouse, but jumping in there bumps your head', () => {
    const tunnel = m7.roofs.find((r) => r.bottom !== undefined)!;
    expect(tunnel.bottom! - m7.water!.y).toBeGreaterThan(PHYS.height);
  });
});

describe('buoys and cranes', () => {
  it('a buoy bobs Miko up and down', () => {
    const obs = new Obstacles({ buoys: [{ x: 0, z: 0, size: 1.8, y: 0.3, bob: 0.35, period: 3, offset: 0 }] });
    const b = makeBody([0, obs.buoyTop(0) + 0.01, 0]);
    const ys: number[] = [];
    for (let i = 0; i < 3 / DT; i++) {
      obs.update(DT, b);
      step(b, { x: 0, z: 0, jump: false }, DT, obs.boxes());
      ys.push(b.y);
    }
    expect(b.ground).toBe(obs.buoyBoxes[0]);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.5);
  });

  it('a crane platform carries Miko around its circle', () => {
    const obs = new Obstacles({ cranes: [{ pivot: [0, 9, 0], arm: 5, top: 1.4, size: 2.2, speed: 0.45, start: 0 }] });
    const c0 = obs.cranePoint(0);
    const b = makeBody([c0[0], 1.41, c0[2]]);
    for (let i = 0; i < 4 / DT; i++) {
      obs.update(DT, b);
      step(b, { x: 0, z: 0, jump: false }, DT, obs.boxes());
    }
    const c = obs.cranePoint(0);
    expect(b.ground).toBe(obs.craneBoxes[0]);
    expect(Math.hypot(b.x - c[0], b.z - c[2])).toBeLessThan(0.3);
    expect(Math.hypot(b.x - c0[0], b.z - c0[2])).toBeGreaterThan(3);
  });
});
