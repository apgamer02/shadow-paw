import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/levels';
import { missionBoxes, roofUnder } from '../src/data/levels/types';
import { createSqueaks, hitSqueaks, perchTop, SQUEAKS, updateSqueaks, type SqueaksState } from '../src/game/squeaks';
import { hasFallen, makeBody, maxJumpHeight, PHYS, step } from '../src/game/physics';

const DT = 1 / 120;
const m3 = MISSIONS.find((m) => m.id === 'ch1-m3-squeaks')!;
const data = m3.boss!;

const run = (s: SqueaksState, miko: { x: number; y: number; z: number }, groundY: number, until: (s: SqueaksState) => boolean, seconds = 10) => {
  const events: string[] = [];
  for (let i = 0; i < seconds / DT && !until(s); i++) events.push(...updateSqueaks(s, DT, miko, groundY, 1, 1, m3.crates));
  return events;
};

describe('Squeaks the Rat Scout', () => {
  it('flings acorns that hit Miko if she stands still', () => {
    const s = createSqueaks(data, 8);
    const miko = { x: 0, y: data.arena.top, z: -36 };
    const ev = run(s, miko, data.arena.top, () => false, 5);
    expect(ev).toContain('throw');
    expect(ev).toContain('hit-miko');
  });

  it('misses when Miko keeps moving after she sees the red ring', () => {
    const s = createSqueaks(data, 8);
    const miko = { x: 0, y: data.arena.top, z: -36 };
    const ev: string[] = [];
    for (let i = 0; i < 6 / DT; i++) {
      const e = updateSqueaks(s, DT, miko, data.arena.top);
      // step out of any ring right away
      if (e.includes('throw')) miko.x = miko.x > 0 ? -2 : 2;
      ev.push(...e);
    }
    expect(ev).toContain('throw');
    expect(ev).not.toContain('hit-miko');
  });

  it('panics when Miko double jumps onto his tower, takes hits, then leaps to another tower', () => {
    const s = createSqueaks(data, 8);
    const p = s.perches[s.perch];
    const miko = { x: p.x + 0.8, y: perchTop(s, p), z: p.z };
    run(s, miko, miko.y, (x) => x.phase === 'panic', 1);
    expect(s.phase).toBe('panic');
    expect(hitSqueaks(s, 1).dealt).toBe(1);
    expect(hitSqueaks(s, 1).dealt).toBe(1);
    expect(hitSqueaks(s, 2).dealt).toBe(2);
    const ev = run(s, miko, miko.y, (x) => x.phase === 'perched' && x.perch !== 0, 3);
    expect(ev).toContain('flee');
    expect(ev).toContain('land');
    expect(s.perch).not.toBe(0);
    expect(s.hp).toBe(4);
    expect(s.frantic).toBe(true);
  });

  it('acorns bonk off crate towers instead of flying through them', () => {
    const s = createSqueaks(data, 8);
    const p = s.perches[s.perch];
    // stand right behind another tower, so it is between Squeaks and Miko
    const t = s.perches.find((q) => q !== p && q.x === p.x)!;
    const dz = Math.sign(t.z - p.z);
    const miko = { x: t.x, y: data.arena.top, z: t.z + dz * 1.4 };
    const ev = run(s, miko, data.arena.top, () => false, 5);
    expect(ev).toContain('throw');
    expect(ev).toContain('blocked');
    expect(ev).not.toContain('hit-miko');
  });

  it('cannot be hit while he is safe on his tower', () => {
    const s = createSqueaks(data, 8);
    expect(hitSqueaks(s, 2).dealt).toBe(0);
    expect(s.hp).toBe(8);
  });

  it('throws three acorns at once when frantic', () => {
    const s = createSqueaks(data, 8);
    s.frantic = true;
    const miko = { x: 0, y: data.arena.top, z: -36 };
    run(s, miko, data.arena.top, (x) => x.acorns.length > 0, 5);
    expect(s.acorns.length).toBe(3);
  });

  it('gives up and is defeated after enough hits', () => {
    const s = createSqueaks(data, 8);
    let rounds = 0;
    while (s.phase !== 'defeated' && rounds++ < 10) {
      const p = s.perches[s.perch];
      const miko = { x: p.x + 0.8, y: perchTop(s, p), z: p.z };
      run(s, miko, miko.y, (x) => x.phase === 'panic', 4);
      hitSqueaks(s, 1);
      hitSqueaks(s, 1);
      hitSqueaks(s, 2);
      run(s, miko, miko.y, (x) => x.phase === 'perched' || x.phase === 'defeated', 3);
    }
    expect(s.phase).toBe('defeated');
    expect(rounds).toBeLessThanOrEqual(3);
  });

  it('sits on towers that are too high for one jump but fine for a double jump', () => {
    for (const p of data.perches!) {
      expect(p.height).toBeGreaterThan(maxJumpHeight());
      expect(p.height).toBeLessThan(maxJumpHeight() * 1.9);
      // every tower is a solid crate stack on the arena
      expect(m3.crates!.some((c) => c.x === p.x && c.z === p.z && c.height === p.height)).toBe(true);
      expect(roofUnder(m3.roofs, p.x, p.z)).toBeDefined();
    }
  });
});

describe('Wall Run', () => {
  const boxes = missionBoxes(m3.roofs, m3.crates);
  // jump from the arena's far edge along the first wall, holding forward (and sprinting)
  const tryGap = (wallRun: boolean, sprint: boolean) => {
    const body = makeBody([-0.85, data.arena.top, -41.8]);
    let jumped = 0;
    for (let i = 0; i < 4 / DT; i++) {
      const atEdge = body.onGround && body.z < -42.2;
      const second = !body.onGround && body.jumpsUsed === 1 && body.vy < 1.5 && jumped === 1;
      const jump = (atEdge && jumped === 0) || second;
      if (jump) jumped++;
      step(body, { x: 0, z: -1, jump, sprint }, DT, boxes, 2, wallRun);
      if (body.onGround && body.z < -55) return 'made it';
      if (hasFallen(body)) return 'fell';
    }
    return 'stuck';
  };

  it('the big gaps are too wide even for a sprint double jump', () => {
    expect(tryGap(false, true)).toBe('fell');
  });

  it('with Wall Run Miko runs along the glowing wall and makes it across', () => {
    expect(tryGap(true, false)).toBe('made it');
  });

  it('holds Miko up only for a short time', () => {
    const wall = { min: [-1, -40, -100] as [number, number, number], max: [-0.4, 20, 100] as [number, number, number], runWall: true };
    const body = makeBody([0, 5, 0]);
    body.vy = 0;
    let onWallTime = 0;
    for (let i = 0; i < 4 / DT; i++) {
      step(body, { x: 0, z: -1, jump: false }, DT, [wall], 1, true);
      if (body.onWall) onWallTime += DT;
    }
    expect(onWallTime).toBeGreaterThan(PHYS.wallRunTime - 0.05);
    expect(onWallTime).toBeLessThan(PHYS.wallRunTime + 0.05);
    expect(body.y).toBeLessThan(0);
  });

  it('only works next to walls with paw marks, and only with the power', () => {
    const wall = { min: [-1, -40, -100] as [number, number, number], max: [-0.4, 20, 100] as [number, number, number] };
    const body = makeBody([0, 5, 0]);
    step(body, { x: 0, z: -1, jump: false }, DT, [wall], 1, true);
    expect(body.onWall).toBe(false);
    const b2 = makeBody([0, 5, 0]);
    step(b2, { x: 0, z: -1, jump: false }, DT, [{ ...wall, runWall: true }], 1, false);
    expect(b2.onWall).toBe(false);
  });

  it('keeps the Squeaks numbers sensible', () => {
    expect(SQUEAKS.flight).toBeGreaterThan(0.8);
    expect(SQUEAKS.splash).toBeLessThan(1.2);
  });
});
