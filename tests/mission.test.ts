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
      it('cannot be finished without beating the boss (if it has one)', () => {
        if (!m.boss) return;
        if (m.boss.kind === 'ship') {
          // the ship sails on open water; the way on after it is up hidden stones only Cat-Sense shows
          expect(m.boss.reward).toBe('catSense');
          expect((m.hidden ?? []).length).toBeGreaterThan(2);
          return;
        }
        // the first roof after the boss roof that is not at the same height must be too high for a single jump
        const i = m.roofs.findIndex((r) => r.x === m.boss!.arena.x && r.z === m.boss!.arena.z);
        expect(i).toBeGreaterThanOrEqual(0);
        if (m.boss.reward === 'splashDash') {
          // the way on is a tunnel just above the water: too low to walk in, too tall to fly over
          const tunnel = m.roofs[i + 1];
          expect(tunnel.bottom! - m.water!.y, 'tunnel height over the water').toBeLessThan(PHYS.height + 0.6);
          expect(tunnel.bottom! - m.roofs[i].top, 'too low to walk in from the pier').toBeLessThan(PHYS.height);
          expect(tunnel.top).toBeGreaterThan(Math.max(...(m.updrafts ?? []).map((u) => u.y + u.height)) + 5);
          return;
        }
        const next = m.roofs.slice(i + 1).find((r) => Math.abs(r.top - m.roofs[i].top) > 0.01)!;
        expect(next.top - m.roofs[i].top).toBeGreaterThan(maxJumpHeight());
      });
      it('starts, saves and ends on a roof', () => {
        expect(onRoof(m.start)).toBe(true);
        expect(onRoof(m.goal)).toBe(true);
        m.checkpoints.forEach((c) => expect(onRoof(c)).toBe(true));
      });
      it('puts coins above a roof, within jump reach', () => {
        for (const [x, y, z] of m.coins) {
          const tile = (m.crumbles ?? []).find((c) => Math.abs(x - c.x) <= c.size / 2 && Math.abs(z - c.z) <= c.size / 2);
          const tower = (m.crates ?? []).find((c) => Math.abs(x - c.x) <= c.size / 2 && Math.abs(z - c.z) <= c.size / 2);
          const towerTop = tower ? (roofUnder(m.roofs, tower.x, tower.z)?.top ?? 0) + (tower.height ?? tower.size) : undefined;
          // a coin floating beside a Wall Run wall is collected while running along the wall
          const wall = m.roofs.find((r) => r.kind === 'wall' && Math.abs(x - r.x) < r.w / 2 + 1 && Math.abs(z - r.z) <= r.d / 2);
          if (wall) {
            expect(y, `wall coin at ${x},${z}`).toBeLessThan(wall.top - 0.4);
            continue;
          }
          // with the Glide Cape, coins float over gaps: in warm air, or along a glide
          const updraft = (m.updrafts ?? []).find((u) => Math.hypot(x - u.x, z - u.z) < u.radius);
          if (updraft) {
            expect(y, `warm-air coin at ${x},${z}`).toBeLessThan(updraft.y + updraft.height + 0.5);
            continue;
          }
          if ((m.boss?.reward === 'glideCape' || m.startPowers?.includes('glideCape')) && !roofUnder(m.roofs, x, z) && !tile && !tower) {
            expect(y, `glide coin at ${x},${z}`).toBeLessThan(Math.max(...m.roofs.map((r) => r.top)) + 4);
            continue;
          }
          // in the harbour, coins float just over the water (to grab while running on it), even under a tunnel
          const over = roofUnder(m.roofs, x, z);
          if (m.water && (!over || (over.bottom !== undefined && y < over.bottom))) {
            expect(y, `water coin at ${x},${z}`).toBeGreaterThan(m.water.y);
            if (y < m.water.y + 3) continue;
          }
          const top = tile?.top ?? towerTop ?? roofUnder(m.roofs, x, z)?.top;
          expect(top, `coin at ${x},${z}`).toBeDefined();
          expect(y).toBeGreaterThan(top!);
          expect(y - top!).toBeLessThan(maxJumpHeight() + 1);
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
