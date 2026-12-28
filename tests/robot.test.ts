// Tests for Big Cheese's robot, the Glide Cape, warm air, cheese presses and pulley lanterns.
import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/levels';
import { missionBoxes } from '../src/data/levels/types';
import { Obstacles, PRESS_UP } from '../src/game/obstacles';
import { makeBody, PHYS, step, type Box } from '../src/game/physics';
import { createRobot, gearInReach, gearPoint, pushOut, ROBOT, robotHp, updateRobot, yankGear, type RobotState } from '../src/game/robot';

const DT = 1 / 120;
const m5 = MISSIONS.find((m) => m.id === 'ch2-m2-big-cheese')!;
const data = m5.boss!;
const floorY = data.arena.top;

const run = (s: RobotState, miko: { x: number; y: number; z: number }, until: (s: RobotState) => boolean, seconds = 15) => {
  const ev: string[] = [];
  for (let i = 0; i < seconds / DT && !until(s); i++) ev.push(...updateRobot(s, DT, miko));
  return ev;
};
const stuck = (s: RobotState) => s.phase === 'stuck';

describe('Big Cheese robot', () => {
  it('walks to Miko, winds up, and stomps a shockwave that knocks her if she stands still', () => {
    const s = createRobot(data, 4);
    const miko = { x: 0, y: floorY, z: data.arena.z + 6 };
    const z0 = s.z;
    const ev = run(s, miko, () => false, 6);
    expect(s.z).toBeGreaterThan(z0);
    expect(ev.indexOf('windup')).toBeLessThan(ev.indexOf('stomp'));
    expect(ev).toContain('hit-miko');
  });

  it('the shockwave passes under Miko when she jumps it', () => {
    const s = createRobot(data, 4);
    const boxes = missionBoxes(m5.roofs);
    const body = makeBody([0, floorY, data.arena.z + 6]);
    const ev: string[] = [];
    for (let i = 0; i < 8 / DT; i++) {
      const near = s.waves.some((w) => Math.abs(Math.hypot(body.x - w.x, body.z - w.z) - w.r) < 1.4);
      ev.push(...updateRobot(s, DT, body));
      step(body, { x: 0, z: 0, jump: near && body.onGround }, DT, boxes, 2);
    }
    expect(ev).toContain('stomp');
    expect(ev).not.toContain('hit-miko');
  });

  it('overheats after two stomps; only then can the yarn yank a gear', () => {
    const s = createRobot(data, 4);
    const far = { x: 6, y: floorY + 3, z: data.arena.z + 6 };
    const [gx, gy, gz] = gearPoint(s, 0);
    expect(gearInReach(s, { x: gx, y: gy - 1, z: gz })).toBe(-1);
    expect(yankGear(s, 0).ok).toBe(false);
    const ev = run(s, far, stuck);
    expect(ev.filter((e) => e === 'stomp').length).toBe(ROBOT.stomps);
    const k = gearInReach(s, { x: s.x + 2, y: floorY + 2.5, z: s.z });
    expect(k).toBeGreaterThanOrEqual(0);
    expect(yankGear(s, k).ok).toBe(true);
    expect(robotHp(s)).toBe(3);
    expect(s.phase).toBe('wobble');
  });

  it('gets furious at half its gears and stomps three times, and gives up when the last gear is out', () => {
    const s = createRobot(data, 4);
    const miko = { x: 6, y: floorY + 3, z: data.arena.z + 6 };
    for (let n = 0; n < 2; n++) {
      run(s, miko, stuck);
      const r = yankGear(s, s.gears.indexOf(true));
      if (n === 1) expect(r.furious).toBe(true);
    }
    expect(s.furious).toBe(true);
    run(s, miko, (x) => x.phase === 'walk');
    const ev = run(s, miko, stuck);
    expect(ev.filter((e) => e === 'stomp').length).toBe(ROBOT.furiousStomps);
    yankGear(s, s.gears.indexOf(true));
    run(s, miko, stuck);
    expect(yankGear(s, s.gears.indexOf(true)).defeated).toBe(true);
    expect(s.defeated).toBe(true);
  });

  it('goes back to walking if Miko does not pull a gear in time', () => {
    const s = createRobot(data, 4);
    const miko = { x: 6, y: floorY + 3, z: data.arena.z + 6 };
    run(s, miko, stuck);
    const ev = run(s, miko, (x) => x.phase === 'walk');
    expect(ev).toContain('recover');
    expect(robotHp(s)).toBe(4);
  });

  it('is solid: Miko is pushed out of its body', () => {
    const s = createRobot(data, 4);
    const miko = { x: s.x + 0.2, y: floorY, z: s.z };
    expect(pushOut(s, miko)).toBe(true);
    expect(Math.hypot(miko.x - s.x, miko.z - s.z)).toBeGreaterThan(ROBOT.radius);
  });

  it('has more gears on Hard than on Easy', () => {
    expect(createRobot(data, Math.round(4 * 0.7)).gears.length).toBeLessThan(createRobot(data, Math.round(4 * 1.3)).gears.length);
  });
});

describe('Glide Cape', () => {
  const floor: Box[] = [{ min: [-50, -40, -50], max: [50, 0, 50] }];
  const flight = (glide: boolean) => {
    const b = makeBody([0, 10, 0]);
    let t = 0;
    let f = 0;
    while (!b.onGround && t < 20) {
      step(b, { x: 0, z: -1, jump: f % 40 === 0 && f < 80 }, DT, floor, 2, false, [], glide);
      f++;
      t += DT;
    }
    return { t, dist: -b.z, opened: b };
  };

  it('opens when jump is pressed in the air with no jumps left, and makes Miko fall slowly and fly far', () => {
    const b = makeBody([0, 10, 0]);
    b.jumpsUsed = 2;
    step(b, { x: 0, z: -1, jump: true }, DT, floor, 2, false, [], true);
    expect(b.gliding).toBe(true);
    for (let i = 0; i < 120; i++) step(b, { x: 0, z: -1, jump: false }, DT, floor, 2, false, [], true);
    expect(b.vy).toBeGreaterThanOrEqual(-PHYS.glideFall - 0.01);
    const plain = flight(false);
    const caped = flight(true);
    expect(caped.t).toBeGreaterThan(plain.t * 1.5);
    expect(caped.dist).toBeGreaterThan(plain.dist * 1.5);
  });

  it('does not open without the power, and closes on landing', () => {
    const b = makeBody([0, 3, 0]);
    b.jumpsUsed = 2;
    step(b, { x: 0, z: 0, jump: true }, DT, floor, 2, false, [], false);
    expect(b.gliding).toBe(false);
    step(b, { x: 0, z: 0, jump: true }, DT, floor, 2, false, [], true);
    expect(b.gliding).toBe(true);
    for (let i = 0; i < 400 && !b.onGround; i++) step(b, { x: 0, z: 0, jump: false }, DT, floor, 2, false, [], true);
    expect(b.onGround).toBe(true);
    expect(b.gliding).toBe(false);
  });

  it('a jump press while gliding closes the cape, so Miko drops onto a roof', () => {
    const b = makeBody([0, 8, 0]);
    b.jumpsUsed = 2;
    step(b, { x: 0, z: -1, jump: true }, DT, floor, 2, false, [], true);
    expect(b.gliding).toBe(true);
    step(b, { x: 0, z: -1, jump: true }, DT, floor, 2, false, [], true);
    expect(b.gliding).toBe(false);
  });

  it('the double jump still comes first: the cape opens on the press after it', () => {
    const b = makeBody([0, 0, 0]);
    step(b, { x: 0, z: 0, jump: false }, DT, floor, 2, false, [], true);
    expect(b.onGround).toBe(true);
    step(b, { x: 0, z: 0, jump: true }, DT, floor, 2, false, [], true);
    for (let i = 0; i < 30; i++) step(b, { x: 0, z: 0, jump: false }, DT, floor, 2, false, [], true);
    step(b, { x: 0, z: 0, jump: true }, DT, floor, 2, false, [], true);
    expect(b.jumpsUsed).toBe(2);
    expect(b.gliding).toBe(false);
    for (let i = 0; i < 30; i++) step(b, { x: 0, z: 0, jump: false }, DT, floor, 2, false, [], true);
    step(b, { x: 0, z: 0, jump: true }, DT, floor, 2, false, [], true);
    expect(b.gliding).toBe(true);
  });

  it('the long gaps in Big Cheese mission are too wide for a sprinting double jump', () => {
    const glideGaps = [
      [-66, -82],
      [-111, -126],
    ];
    const b = makeBody([0, 0, 0]);
    let used = 1;
    b.vy = PHYS.jumpSpeed;
    let x = 0;
    while (b.y > 0 || b.vy > 0) {
      if (used === 1 && b.vy < 1.5) {
        b.vy = PHYS.jumpSpeed;
        used = 2;
      }
      b.vy += PHYS.gravity * DT;
      b.y += b.vy * DT;
      x += PHYS.speed * PHYS.sprintBoost * DT;
    }
    for (const [a, c] of glideGaps) expect(a - c).toBeGreaterThan(x + 1);
  });
});

describe('warm air, cheese presses and pulley lanterns', () => {
  it('warm air lifts Miko only while her cape is open', () => {
    const obs = new Obstacles({ updrafts: [{ x: 0, z: 0, radius: 2, y: 0, height: 10, lift: 7 }] });
    const ground: Box[] = [{ min: [-5, -40, -5], max: [5, 0, 5] }];
    const caped = makeBody([0, 3, 0]);
    caped.jumpsUsed = 2;
    caped.gliding = true;
    const plain = makeBody([0, 3, 0]);
    plain.jumpsUsed = 2;
    for (let i = 0; i < 120; i++) {
      obs.update(DT, caped);
      step(caped, { x: 0, z: 0, jump: false, lift: obs.lift }, DT, ground, 2, false, [], true);
      obs.update(DT, plain);
      step(plain, { x: 0, z: 0, jump: false, lift: obs.lift }, DT, ground, 2, false, [], false);
    }
    expect(caped.y).toBeGreaterThan(6);
    expect(plain.onGround).toBe(true);
  });

  it('a cheese press shakes before it slams, and squashes Miko under it', () => {
    const obs = new Obstacles({ presses: [{ x: 0, z: 0, size: 2.6, y: 0, period: 2.6, offset: 0 }] });
    const body = makeBody([0, 0, 0]);
    body.onGround = true;
    let warned = false;
    let ev: string[] = [];
    for (let i = 0; i < 2.6 / DT && !ev.includes('press'); i++) {
      if (obs.pressWarning(0)) warned = true;
      ev = obs.update(DT, body);
    }
    expect(warned).toBe(true);
    expect(ev).toContain('press');
  });

  it('a cheese press is up, high over Miko, most of the time', () => {
    const obs = new Obstacles({ presses: [{ x: 0, z: 0, size: 2.6, y: 0, period: 2.6, offset: 0 }] });
    let up = 0;
    const n = 2.6 / DT;
    for (let i = 0; i < n; i++) {
      obs.update(DT, makeBody([9, 0, 9]));
      if (obs.pressHeight(0) === PRESS_UP) up++;
    }
    expect(up / n).toBeGreaterThan(0.55);
    expect(PRESS_UP).toBeGreaterThan(PHYS.height + 0.5);
  });

  it('a pulley lantern hook slides along its line', () => {
    const obs = new Obstacles({ slideHooks: [{ from: [-2, 7, 0], to: [2, 7, 0], period: 4 }] });
    const hook = obs.hookPoints[0];
    const xs: number[] = [];
    for (let i = 0; i < 4 / DT; i++) {
      obs.update(DT, makeBody([9, 0, 9]));
      xs.push(hook[0]);
    }
    expect(Math.min(...xs)).toBeLessThan(-1.9);
    expect(Math.max(...xs)).toBeGreaterThan(1.9);
    expect(obs.hookPoints[0]).toBe(hook);
  });
});
