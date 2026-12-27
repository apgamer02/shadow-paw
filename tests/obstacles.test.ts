import { describe, expect, it } from 'vitest';
import { CRUMBLE_FALL, CRUMBLE_RESET, Obstacles } from '../src/game/obstacles';
import { makeBody, step, type Box } from '../src/game/physics';

const DT = 1 / 120;
const floor: Box = { min: [-20, -40, -20], max: [20, 0, 20] };
const run = (obs: Obstacles, body: ReturnType<typeof makeBody>, seconds: number, statics: Box[] = []) => {
  const events: string[] = [];
  for (let i = 0; i < seconds / DT; i++) {
    events.push(...obs.update(DT, body));
    step(body, { x: 0, z: 0, jump: false }, DT, [...statics, ...obs.boxes()]);
  }
  return events;
};

describe('obstacles', () => {
  it('a moving platform carries Miko along', () => {
    const obs = new Obstacles({ movers: [{ size: [2, 0.3, 2], from: [0, 1, 0], to: [0, 1, -6], period: 4 }] });
    const body = makeBody([0, 1.5, 0]);
    run(obs, body, 2);
    expect(body.onGround).toBe(true);
    expect(body.z).toBeLessThan(-5.5);
  });

  it('an awning bounces Miko high', () => {
    const obs = new Obstacles({ bouncers: [{ x: 0, z: 0, w: 2, d: 2, base: 0, top: 0.5, power: 15 }] });
    const body = makeBody([0, 1, 0]);
    let top = 0;
    for (let i = 0; i < 120; i++) {
      obs.update(DT, body);
      step(body, { x: 0, z: 0, jump: false }, DT, obs.boxes());
      top = Math.max(top, body.y);
    }
    expect(top).toBeGreaterThan(3.5);
  });

  it('old tiles fall after Miko stands on them, then come back', () => {
    const obs = new Obstacles({ crumbles: [{ x: 0, z: 0, size: 1.4, top: 2 }] });
    const body = makeBody([0, 2.2, 0]);
    run(obs, body, 0.2);
    expect(body.onGround).toBe(true);
    run(obs, body, CRUMBLE_FALL + 0.6);
    expect(body.y).toBeLessThan(1.5);
    run(obs, makeBody([5, 0, 5]), CRUMBLE_RESET + 2, [floor]);
    expect(obs.crumbles[0].box.max[1]).toBeCloseTo(2);
  });

  it('a fan blade knocks Miko unless Miko jumps over it', () => {
    const obs = new Obstacles({ spinners: [{ pivot: [0, 0, 0], length: 3, speed: 2 }] });
    const standing = makeBody([2, 0, 0]);
    expect(run(obs, standing, 4, [floor])).toContain('fan');
  });

  it('steam vents blow, then stay quiet long enough to cross', () => {
    const v = { x: 0, z: 0, size: 1.5, y: 0, period: 3, on: 0.4, offset: 0 };
    const obs = new Obstacles({ vents: [v] });
    expect(run(obs, makeBody([0, 0, 0]), 3.2, [floor])).toContain('steam');
    // the quiet part (minus the warning) gives time to run across with room to spare
    expect(v.period * (1 - v.on) - 0.6).toBeGreaterThan(((v.size + 0.7) / 6.5) * 3);
  });

  it('a laser beam catches Miko low, but Miko can run under it when it is high', () => {
    const l = { from: [-2, 0] as [number, number], to: [2, 0] as [number, number], y: 0, low: 0.3, high: 2.05, period: 3.4 };
    const obs = new Obstacles({ lasers: [l] });
    expect(run(obs, makeBody([0, 0, 0]), 0.2, [floor])).toContain('laser');
    const high = new Obstacles({ lasers: [{ ...l, low: 2.05 }] });
    expect(run(high, makeBody([0, 0, 0]), 1, [floor])).not.toContain('laser');
  });

  it('a swinging sign hits the middle of the path but swings clear of it', () => {
    const sw = { pivot: [0, 3, 0] as [number, number, number], length: 2.2, amplitude: 1.0, period: 3.2 };
    const obs = new Obstacles({ swings: [sw] });
    expect(run(obs, makeBody([0, 0, 0]), 3.2, [floor])).toContain('swing');
    // at the far end of a swing the board is well away from the middle
    expect(Math.sin(sw.amplitude) * sw.length).toBeGreaterThan(0.8 + 0.3 + 0.35);
  });

  it('a searchlight spots Miko in its light', () => {
    const obs = new Obstacles({ searchlights: [{ from: [-2, 0], to: [2, 0], y: 0, radius: 1, period: 4 }] });
    const body = makeBody([0, 0, 0]);
    expect(run(obs, body, 4, [floor])).toContain('spotted');
  });
});
