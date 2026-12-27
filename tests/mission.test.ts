import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/levels';
import { missionBoxes, roofProps, roofUnder } from '../src/data/levels/types';
import { makeBody, step } from '../src/game/physics';
import { DIFFICULTY } from '../src/game/difficulty';
import { collectCoin, hitLookout, lookoutContact, loseHeart, patrol, startMission, tick, win } from '../src/game/mission-state';
import { maxJumpHeight, PHYS } from '../src/game/physics';
import { loadProgress, saveResult } from '../src/game/progress';

const mission = MISSIONS[0];

describe('difficulty', () => {
  it('gets harder from easy to hard', () => {
    expect(DIFFICULTY.easy.hearts).toBeGreaterThan(DIFFICULTY.medium.hearts);
    expect(DIFFICULTY.medium.hearts).toBeGreaterThan(DIFFICULTY.hard.hearts);
    expect(DIFFICULTY.easy.sunriseSeconds).toBeGreaterThan(DIFFICULTY.hard.sunriseSeconds);
    expect(DIFFICULTY.easy.guardSpeed).toBeLessThan(DIFFICULTY.hard.guardSpeed);
  });
});

describe('mission rules', () => {
  it('runs out of hearts', () => {
    const s = startMission(mission, 'hard');
    for (let i = 0; i < DIFFICULTY.hard.hearts; i++) loseHeart(s);
    expect(s.status).toBe('out-of-hearts');
  });

  it('ends at sunrise', () => {
    const s = startMission(mission, 'easy');
    tick(s, DIFFICULTY.easy.sunriseSeconds + 1);
    expect(s.status).toBe('sunrise');
  });

  it('counts coins and wins', () => {
    const s = startMission(mission, 'medium');
    collectCoin(s);
    win(s);
    expect(s.coins).toBe(1);
    expect(s.status).toBe('won');
  });

  it('makes a lookout dizzy when Miko lands on its head, and catches Miko from the side', () => {
    expect(lookoutContact(0.2, 1.2, 0.1, -3)).toBe('stomp');
    expect(lookoutContact(0.6, 0, 0.2, 0)).toBe('caught');
    expect(lookoutContact(2.5, 0, 0, 0)).toBeNull();
    expect(lookoutContact(0.2, 1.2, 0.1, 3)).toBeNull();
  });

  it('chases a lookout away with two hits: first dizzy, then gone', () => {
    const s = startMission(mission, 'medium');
    const first = hitLookout(s, 0);
    expect(first).toEqual({ dizzy: DIFFICULTY.medium.dizzySeconds, chasedAway: false });
    const second = hitLookout(s, first.dizzy);
    expect(second.chasedAway).toBe(true);
    expect(s.chased).toBe(1);
  });

  it('patrols back and forth', () => {
    let p = { t: 0, dir: 1 as 1 | -1 };
    for (let i = 0; i < 100; i++) p = patrol(p.t, p.dir, 2, 4, 0.05);
    expect(p.t).toBeGreaterThanOrEqual(0);
    expect(p.t).toBeLessThanOrEqual(1);
  });
});

describe('every mission can be played', () => {
  for (const m of MISSIONS) {
    describe(m.id, () => {
      const onRoof = ([x, y, z]: [number, number, number]) => {
        const r = roofUnder(m.roofs, x, z);
        return !!r && Math.abs(r.top - y) < 0.01;
      };
      it('starts, saves and ends on a roof', () => {
        expect(onRoof(m.start)).toBe(true);
        expect(onRoof(m.goal)).toBe(true);
        m.checkpoints.forEach((c) => expect(onRoof(c)).toBe(true));
      });
      it('puts coins above a roof, within jump reach', () => {
        for (const [x, y, z] of m.coins) {
          const r = roofUnder(m.roofs, x, z);
          expect(r, `coin at ${x},${z}`).toBeDefined();
          expect(y).toBeGreaterThan(r!.top);
          expect(y - r!.top).toBeLessThan(maxJumpHeight() + 1);
        }
      });
      it('has an objective and tips placed on roofs', () => {
        expect(m.objective.length).toBeGreaterThan(5);
        for (const t of m.tips) expect(roofUnder(m.roofs, ...t.at), t.text).toBeDefined();
      });
      it('has guards walking on a roof', () => {
        for (const g of m.guards) {
          expect(roofUnder(m.roofs, ...g.from)).toBeDefined();
          expect(roofUnder(m.roofs, ...g.to)).toBeDefined();
        }
      });
      it('never asks for a jump higher than Miko can make', () => {
        const sorted = [...m.roofs];
        for (let i = 1; i < sorted.length; i++) {
          expect(sorted[i].top - sorted[i - 1].top).toBeLessThan(maxJumpHeight() - 0.2);
        }
      });
      it('has gaps Miko can jump across', () => {
        // straight-line distance between the edges of consecutive roofs along the running direction
        for (let i = 1; i < m.roofs.length; i++) {
          const a = m.roofs[i - 1];
          const b = m.roofs[i];
          const gap = a.z - a.d / 2 - (b.z + b.d / 2);
          const airTime = (2 * PHYS.jumpSpeed) / -PHYS.gravity;
          expect(gap).toBeLessThan(airTime * PHYS.speed * 0.8);
        }
      });
    });
  }
});

describe('solid props', () => {
  const roofs = [{ x: 0, z: 0, w: 8, d: 8, top: 0, decor: ['chimney', 'waterTower'] as ('chimney' | 'waterTower')[] }];
  const boxes = missionBoxes(roofs);
  const [chimney, tank] = roofProps(roofs[0]);
  it('lets Miko stand on a chimney', () => {
    const b = makeBody([chimney.center[0], 3, chimney.center[2]]);
    for (let i = 0; i < 240; i++) step(b, { x: 0, z: 0, jump: false }, 1 / 120, boxes);
    expect(b.onGround).toBe(true);
    expect(b.y).toBeCloseTo(chimney.center[1] + chimney.size[1] / 2);
  });
  it('does not let Miko walk through a chimney or under a water tank', () => {
    for (const prop of [chimney, tank]) {
      const b = makeBody([prop.center[0], 0, prop.center[2] + 3]);
      for (let i = 0; i < 360; i++) step(b, { x: 0, z: -1, jump: false }, 1 / 120, boxes);
      expect(b.z, prop.kind).toBeGreaterThan(prop.center[2] + prop.size[2] / 2);
    }
  });
});

describe('progress', () => {
  it('saves the best coin count on this device', () => {
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    saveResult('m1', 'easy', 3, storage);
    saveResult('m1', 'easy', 1, storage);
    expect(loadProgress(storage).m1?.easy).toEqual({ completed: true, bestCoins: 3 });
  });
});
