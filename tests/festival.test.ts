// Tests for the Lantern Festival: zip lines, floating lanterns and fireworks.
import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/levels';
import { FIREWORK_BURST, FIREWORK_RISE, Obstacles } from '../src/game/obstacles';
import { makeBody, PHYS, step, type Box, type ZipLine } from '../src/game/physics';

const DT = 1 / 120;
const line: ZipLine = [
  [0, 6, 0],
  [0, 2, -12],
];

describe('zip lines', () => {
  it('Miko grabs the wire when her paws pass close to it, slides down, and lets go at the bottom', () => {
    const b = makeBody([0, 6 - PHYS.zipHang - 0.3, 0.5]);
    b.vy = 3;
    let grabbed = false;
    for (let i = 0; i < 3 / DT; i++) {
      step(b, { x: 0, z: -1, jump: false }, DT, [], 2, false, [], false, [line]);
      if (b.zip) grabbed = true;
      if (grabbed && !b.zip) break;
    }
    expect(grabbed).toBe(true);
    expect(b.zip).toBeNull();
    expect(b.z).toBeLessThan(-11.5);
    expect(b.jumpsUsed).toBe(1);
  });

  it('jump lets go early, with a real jump', () => {
    const b = makeBody([0, 6 - PHYS.zipHang, 0]);
    step(b, { x: 0, z: 0, jump: false }, DT, [], 2, false, [], false, [line]);
    expect(b.zip).not.toBeNull();
    for (let i = 0; i < 20; i++) step(b, { x: 0, z: 0, jump: false }, DT, [], 2, false, [], false, [line]);
    step(b, { x: 0, z: 0, jump: true }, DT, [], 2, false, [], false, [line]);
    expect(b.zip).toBeNull();
    expect(b.vy).toBeGreaterThan(PHYS.jumpSpeed * 0.9);
  });

  it('is not grabbed from the ground, or when the paws are far from the wire', () => {
    const floor: Box[] = [{ min: [-5, -40, -5], max: [5, 6 - PHYS.zipHang, 5] }];
    const b = makeBody([0, 6 - PHYS.zipHang, 0.5]);
    b.onGround = true;
    for (let i = 0; i < 10; i++) step(b, { x: 0, z: 0, jump: false }, DT, floor, 2, false, [], false, [line]);
    expect(b.onGround).toBe(true);
    expect(b.zip).toBeNull();
    const far = makeBody([3, 3, -5]);
    step(far, { x: 0, z: 0, jump: false }, DT, [], 2, false, [], false, [line]);
    expect(far.zip).toBeNull();
  });
});

describe('floating lanterns', () => {
  it('carry Miko up while she stands on one', () => {
    const obs = new Obstacles({ lanterns: [{ x: 0, z: 0, size: 1.8, from: -6, to: 8, period: 9, count: 3 }] });
    const k = obs.lanternHeights(0).findIndex((y) => y < 0);
    const b = makeBody([0, obs.lanternHeights(0)[k] + 0.01, 0]);
    for (let i = 0; i < 5; i++) {
      obs.update(DT, b);
      step(b, { x: 0, z: 0, jump: false }, DT, obs.boxes());
    }
    expect(b.ground).toBe(obs.lanternBoxes[0][k]);
    const y0 = b.y;
    for (let i = 0; i < 1 / DT; i++) {
      obs.update(DT, b);
      step(b, { x: 0, z: 0, jump: false }, DT, obs.boxes());
    }
    expect(b.y - y0).toBeGreaterThan(1.2);
  });

  it('drift away at the top and new ones come up from below', () => {
    const obs = new Obstacles({ lanterns: [{ x: 0, z: 0, size: 1.8, from: -6, to: 8, period: 9, count: 3 }] });
    const ys: number[] = [];
    for (let i = 0; i < 9 / DT; i++) {
      obs.update(DT, makeBody([20, 0, 20]));
      ys.push(obs.lanternHeights(0)[0]);
    }
    expect(Math.min(...ys)).toBeLessThan(-5.8);
    expect(Math.max(...ys)).toBeGreaterThan(7.8);
  });
});

describe('fireworks', () => {
  it('a rocket flies up first (the warning), then the burst knocks Miko only if she is close', () => {
    const fw = { x: 0, y: 8, z: 0, radius: 2, period: 3, offset: 0 };
    const obs = new Obstacles({ fireworks: [fw] });
    const near = makeBody([0, 7.2, 0.5]);
    const far = makeBody([4, 7.2, 0]);
    let warned = false;
    let hitNear = false;
    let hitFar = false;
    for (let i = 0; i < 3 / DT; i++) {
      const s = obs.fireworkState(0);
      if (s > 0 && s < 1) warned = true;
      hitNear ||= obs.update(0, near).includes('firework');
      hitFar ||= obs.update(DT, far).includes('firework');
    }
    expect(warned).toBe(true);
    expect(hitNear).toBe(true);
    expect(hitFar).toBe(false);
    expect(fw.period).toBeGreaterThan(FIREWORK_RISE + FIREWORK_BURST + 1);
  });
});

describe('Chapter 2 is complete', () => {
  it('has three missions, two bosses in the power chain, and Shade watching at the end', () => {
    const ch2 = MISSIONS.filter((m) => m.chapter === 2);
    expect(ch2.map((m) => m.boss?.reward ?? null)).toEqual(['grapplingYarn', 'glideCape', null]);
    expect(ch2[2].startPowers).toEqual(['doubleJump', 'wallRun', 'grapplingYarn', 'glideCape']);
    expect(ch2[2].shade).toBeDefined();
  });
});
