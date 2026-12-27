import { describe, expect, it } from 'vitest';
import { makeBody, step, hasFallen, type Box } from '../src/game/physics';

const roof: Box = { min: [-2, -40, -2], max: [2, 0, 2] };
const still = { x: 0, z: 0, jump: false };
const run = (body: ReturnType<typeof makeBody>, frames: number, input = still, boxes = [roof], maxJumps = 1) => {
  for (let i = 0; i < frames; i++) step(body, input, 1 / 60, boxes, maxJumps);
};

describe('physics', () => {
  it('lands on a roof and stays there', () => {
    const b = makeBody([0, 2, 0]);
    run(b, 120);
    expect(b.y).toBeCloseTo(0);
    expect(b.onGround).toBe(true);
  });

  it('falls when walking off the edge', () => {
    const b = makeBody([0, 0, 0]);
    run(b, 10);
    run(b, 120, { x: 1, z: 0, jump: false });
    expect(b.onGround).toBe(false);
    expect(b.y).toBeLessThan(-1);
  });

  it('cannot walk through the side of a building', () => {
    const b = makeBody([-4, -3, 0]);
    run(b, 120, { x: 1, z: 0, jump: false }, [roof, { min: [-10, -40, -10], max: [10, -3, 10] }]);
    expect(b.x).toBeLessThan(-2);
  });

  it('jumps once with a normal jump, twice with double jump', () => {
    const single = makeBody([0, 0, 0]);
    run(single, 5);
    step(single, { x: 0, z: 0, jump: true }, 1 / 60, [roof]);
    run(single, 10);
    const yBefore = single.y;
    step(single, { x: 0, z: 0, jump: true }, 1 / 60, [roof]);
    expect(single.vy).toBeLessThan(10);
    expect(single.y).toBeLessThanOrEqual(yBefore + 0.2);

    const double = makeBody([0, 0, 0]);
    run(double, 5, still, [roof], 2);
    step(double, { x: 0, z: 0, jump: true }, 1 / 60, [roof], 2);
    run(double, 10, still, [roof], 2);
    step(double, { x: 0, z: 0, jump: true }, 1 / 60, [roof], 2);
    expect(double.vy).toBeGreaterThan(9);
  });

  it('allows a jump just after the edge, but not long after', () => {
    const late = makeBody([1.9, 0, 0]);
    run(late, 5);
    run(late, 30, { x: 1, z: 0, jump: false });
    step(late, { x: 0, z: 0, jump: true }, 1 / 60, [roof]);
    expect(late.vy).toBeLessThan(0);

    const onTime = makeBody([1.9, 0, 0]);
    run(onTime, 5);
    run(onTime, 3, { x: 1, z: 0, jump: false });
    step(onTime, { x: 0, z: 0, jump: true }, 1 / 60, [roof]);
    expect(onTime.vy).toBeGreaterThan(9);
  });

  it('remembers a jump pressed just before landing', () => {
    const b = makeBody([0, 0.3, 0]);
    step(b, { x: 0, z: 0, jump: true }, 1 / 120, [roof]);
    for (let i = 0; i < 20 && b.vy <= 0; i++) step(b, still, 1 / 120, [roof]);
    expect(b.vy).toBeGreaterThan(9);
  });

  it('jumps the same height at any frame rate', () => {
    const peak = (dt: number) => {
      const b = makeBody([0, 0, 0]);
      step(b, still, dt, [roof]);
      step(b, { x: 0, z: 0, jump: true }, dt, [roof]);
      let top = 0;
      for (let i = 0; i < 2 / dt; i++) {
        step(b, still, dt, [roof]);
        top = Math.max(top, b.y);
      }
      return top;
    };
    expect(Math.abs(peak(1 / 120) - peak(1 / 100))).toBeLessThan(0.1);
  });

  it('sprints faster and jumps farther while sprint is held', () => {
    const far = (sprint: boolean) => {
      const b = makeBody([0, 0, 0]);
      run(b, 5);
      step(b, { x: 1, z: 0, jump: true, sprint }, 1 / 120, [roof]);
      for (let i = 0; i < 120 && b.y > -0.5; i++) step(b, { x: 1, z: 0, jump: false, sprint }, 1 / 120, []);
      return b.x;
    };
    expect(far(true)).toBeGreaterThan(far(false) * 1.4);
  });

  it('knows when Miko has fallen off the rooftops', () => {
    expect(hasFallen(makeBody([0, -20, 0]))).toBe(true);
    expect(hasFallen(makeBody([0, 0, 0]))).toBe(false);
  });
});
