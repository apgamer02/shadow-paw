// Tests for the Cheese Twins boss, the Grappling Yarn, wall-to-wall runs and spinning stall tops.
import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/levels';
import { missionBoxes } from '../src/data/levels/types';
import { Obstacles } from '../src/game/obstacles';
import { hasFallen, makeBody, step, type Box, type Vec3 } from '../src/game/physics';
import { createTwins, hitTwin, towerTop, TWINS, twinsHp, updateTwins, type TwinsState } from '../src/game/twins';

const DT = 1 / 120;
const m4 = MISSIONS.find((m) => m.id === 'ch2-m1-cheese-twins')!;
const data = m4.boss!;
const floorY = data.arena.top;

const run = (s: TwinsState, miko: { x: number; y: number; z: number }, groundY: number, until: (s: TwinsState) => boolean, seconds = 10) => {
  const ev: string[] = [];
  for (let i = 0; i < seconds / DT && !until(s); i++) ev.push(...updateTwins(s, DT, miko, groundY));
  return ev;
};
const onTop = (s: TwinsState, i: number) => ({ x: s.towers[i].x, y: towerTop(s, s.towers[i]), z: s.towers[i].z + 0.5 });

describe('the Cheese Twins', () => {
  it('roll cheese wheels that bump Miko if she stands still on the market floor', () => {
    const s = createTwins(data, 10);
    const ev = run(s, { x: 0, y: floorY, z: data.arena.z + 5 }, floorY, () => false, 5);
    expect(ev).toContain('roll');
    expect(ev).toContain('hit-miko');
  });

  it('a cheese wheel rolls under Miko when she jumps it', () => {
    const s = createTwins(data, 10);
    const boxes = missionBoxes(m4.roofs, m4.crates);
    const body = makeBody([0, floorY, data.arena.z + 5]);
    const ev: string[] = [];
    for (let i = 0; i < 6 / DT; i++) {
      const near = s.wheels.some((w) => Math.hypot(w.x - body.x, w.z - body.z) < 1.9);
      ev.push(...updateTwins(s, DT, body, floorY));
      step(body, { x: 0, z: 0, jump: near && body.onGround }, DT, boxes, 2);
    }
    expect(ev).toContain('roll');
    expect(ev).not.toContain('hit-miko');
  });

  it('a twin is cornered on their tower, takes three hits, then slides down and the twins swap jobs', () => {
    const s = createTwins(data, 10);
    const miko = onTop(s, 0);
    run(s, miko, miko.y, (x) => x.twins[0].phase === 'cornered', 1);
    expect(s.twins[0].phase).toBe('cornered');
    for (let k = 0; k < 3; k++) expect(hitTwin(s, 0, 1).dealt).toBe(1);
    const ev = run(s, miko, miko.y, (x) => x.twins[0].phase === 'sliding', 1);
    expect(ev).toContain('swap');
    expect(s.active).toBe(1);
  });

  it('the other twin lobs stinky cheese at Miko while she corners their sibling', () => {
    const s = createTwins(data, 10);
    const miko = onTop(s, 0);
    const ev = run(s, miko, miko.y, () => false, 2.5);
    expect(ev).toContain('lob');
  });

  it('never rolls a wheel right on top of Miko', () => {
    const s = createTwins(data, 10);
    const p = s.towers[0];
    const ev = run(s, { x: p.x + 2.7, y: floorY, z: p.z }, floorY, () => false, 4);
    expect(ev).not.toContain('roll');
  });

  it('cannot be clawed unless cornered', () => {
    const s = createTwins(data, 10);
    expect(hitTwin(s, 0, 2).dealt).toBe(0);
  });

  it('when one twin gives up the other gets furious, and beating both wins', () => {
    const s = createTwins(data, 10);
    let rounds = 0;
    while (!s.defeated && rounds++ < 12) {
      const i = s.twins[0].phase !== 'beaten' ? 0 : 1;
      const miko = onTop(s, i);
      run(s, miko, miko.y, (x) => x.twins[i].phase === 'cornered', 3);
      hitTwin(s, i, 2);
      hitTwin(s, i, 2);
      hitTwin(s, i, 1);
      if (s.twins[0].phase === 'beaten' && !s.defeated) expect(s.furious).toBe(true);
      run(s, { x: 0, y: floorY, z: data.arena.z }, floorY, (x) => x.twins[i].phase !== 'cornered', 2);
    }
    expect(s.defeated).toBe(true);
    expect(twinsHp(s)).toBe(0);
  });

  it('their towers are too high for a double jump, but a wall run gets Miko on top', () => {
    const boxes = missionBoxes(m4.roofs, m4.crates);
    const tower = data.perches![0];
    const top = towerTop({ data }, tower);
    // double jump straight up next to the tower: not high enough
    const b1 = makeBody([tower.x, floorY, tower.z + 1.8]);
    let peak = 0;
    for (let i = 0; i < 2 / DT; i++) {
      const second = !b1.onGround && b1.jumpsUsed === 1 && b1.vy < 0.5;
      step(b1, { x: 0, z: 0, jump: i === 0 || second }, DT, boxes, 2, true);
      peak = Math.max(peak, b1.y);
    }
    expect(peak).toBeLessThan(top);
    // wall run along the paw wall, jump off at its end, double jump: lands on top
    const b2 = makeBody([tower.x - 0.2, floorY, data.arena.z + data.arena.d / 2 - 0.6]);
    let wasOnWall = false;
    let ranOnWall = false;
    for (let i = 0; i < 3 / DT; i++) {
      const offWall = wasOnWall && !b2.onWall && !b2.onGround;
      wasOnWall = b2.onWall;
      ranOnWall ||= b2.onWall;
      const second = !b2.onGround && b2.jumpsUsed === 1 && b2.vy < 0.5 && !b2.onWall;
      const dz = tower.z - b2.z;
      step(b2, { x: 0, z: Math.abs(dz) > 0.3 ? Math.sign(dz) : 0, jump: i === 6 || offWall || second }, DT, boxes, 2, true);
      if (b2.onGround && b2.y > top - 0.1) break;
    }
    expect(ranOnWall).toBe(true);
    expect(b2.y).toBeCloseTo(top, 1);
    expect(TWINS.cornerRange).toBeGreaterThan(1);
  });
});

describe('Grappling Yarn', () => {
  const hook: Vec3 = [0, 6, -6];
  it('pulls Miko to a hook when she jumps and presses jump again near it, then flings her on', () => {
    const b = makeBody([0, 0, 0]);
    const ground: Box = { min: [-2, -40, -2], max: [2, 0, 2] };
    let swung = false;
    let maxY = 0;
    for (let i = 0; i < 2 / DT; i++) {
      step(b, { x: 0, z: -1, jump: i === 0 || i === 30 }, DT, [ground], 2, false, [hook]);
      swung ||= b.grapple !== null;
      maxY = Math.max(maxY, b.y);
    }
    expect(swung).toBe(true);
    expect(maxY).toBeGreaterThan(hook[1]);
    expect(b.z).toBeLessThan(-6);
  });
  it('does nothing without the power (no hooks passed)', () => {
    const b = makeBody([0, 0, 0]);
    const ground: Box = { min: [-2, -40, -2], max: [2, 0, 2] };
    for (let i = 0; i < 1 / DT; i++) step(b, { x: 0, z: -1, jump: i === 0 || i === 30 }, DT, [ground], 2, false, []);
    expect(b.grapple).toBeNull();
  });
  it('the roof after the twins really needs the yarn: a sprint double jump falls short', () => {
    const boxes = missionBoxes(m4.roofs, m4.crates);
    const b = makeBody([0, floorY, data.arena.z - data.arena.d / 2 + 0.5]);
    let jumped = 0;
    for (let i = 0; i < 3 / DT && !hasFallen(b); i++) {
      const atEdge = b.onGround && b.z < data.arena.z - data.arena.d / 2 + 0.3;
      const second = !b.onGround && b.jumpsUsed === 1 && b.vy < 1 && jumped === 1;
      const jump = (atEdge && jumped === 0) || second;
      if (jump) jumped++;
      step(b, { x: 0, z: -1, jump, sprint: true }, DT, boxes, 2, true);
      expect(b.onGround && b.y > 5).toBe(false);
    }
  });
});

describe('wall to wall', () => {
  it('jumping to a different wall gives a fresh wall run', () => {
    const left: Box = { min: [-1, -40, -100], max: [-0.6, 20, 100], runWall: true };
    const right: Box = { min: [0.6, -40, -100], max: [1, 20, 100], runWall: true };
    const b = makeBody([-0.1, 5, 0]);
    b.vy = 0;
    let total = 0;
    for (let i = 0; i < 1.4 / DT; i++) {
      step(b, { x: 0, z: -1, jump: false }, DT, [left, right], 2, true);
      if (b.onWall) total += DT;
    }
    // only touching one wall... now hop across to the other one
    const first = b.lastWall;
    b.x = 0.1;
    for (let i = 0; i < 1 / DT; i++) {
      step(b, { x: 0, z: -1, jump: false }, DT, [left, right], 2, true);
      if (b.onWall) total += DT;
    }
    expect(b.lastWall).not.toBe(first);
    expect(total).toBeGreaterThan(2);
  });
});

describe('spinning stall tops', () => {
  it('carry Miko around their middle', () => {
    const obs = new Obstacles({ turntables: [{ x: 0, z: 0, radius: 2.5, top: 1, speed: 1 }] });
    const b = makeBody([1.5, 1, 0]);
    for (let i = 0; i < 1 / DT; i++) {
      obs.update(DT, b);
      step(b, { x: 0, z: 0, jump: false }, DT, obs.boxes());
    }
    expect(b.onGround).toBe(true);
    expect(Math.hypot(b.x, b.z)).toBeCloseTo(1.5, 1);
    expect(b.z).toBeGreaterThan(1);
  });
  it('are round: Miko falls off past the edge, even in the corner of the square around it', () => {
    const obs = new Obstacles({ turntables: [{ x: 0, z: 0, radius: 2.5, top: 1, speed: 0 }] });
    const b = makeBody([2.3, 1, 2.3]);
    for (let i = 0; i < 0.5 / DT; i++) {
      obs.update(DT, b);
      step(b, { x: 0, z: 0, jump: false }, DT, obs.boxes());
    }
    expect(b.y).toBeLessThan(0.5);
  });
});
