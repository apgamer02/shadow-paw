import { describe, expect, it } from 'vitest';
import { BOSS, createBoss, onBossHead, stompBoss, updateBoss, type BossData, type Crate } from '../src/game/boss';
import { MISSIONS } from '../src/data/levels';

const DT = 1 / 120;
const data: BossData = { kind: 'brutus', name: 'Brutus', arena: { x: 0, z: 0, w: 14, d: 12, top: 0 }, start: [0, -3], hits: 3, reward: 'doubleJump' };

const until = (b: ReturnType<typeof createBoss>, miko: { x: number; y: number; z: number }, crates: Crate[], phase: string, seconds = 8) => {
  const events: string[] = [];
  for (let i = 0; i < seconds / DT && b.phase !== phase; i++) events.push(...updateBoss(b, DT, miko, crates));
  return events;
};

describe('Brutus the Guard Dog', () => {
  it('winds up, charges, and gets dizzy when he crashes into a crate', () => {
    const b = createBoss(data, 3);
    const crate: Crate = { x: 0, z: 1.5, size: 1.3 };
    const behindCrate = { x: 0, y: 0, z: 3.2 };
    until(b, behindCrate, [crate], 'charge');
    expect(b.phase).toBe('charge');
    const ev = until(b, behindCrate, [crate], 'stunned');
    expect(ev).toContain('crash');
    expect(b.z).toBeLessThan(crate.z);
    expect(behindCrate.z - b.z).toBeGreaterThan(BOSS.radius);
  });

  it('gets dizzy at the edge of his roof too', () => {
    const b = createBoss(data, 3);
    const miko = { x: 6.5, y: 0, z: -3 };
    until(b, miko, [], 'charge');
    until(b, { x: 99, y: 0, z: -3 }, [], 'stunned');
    expect(b.phase).toBe('stunned');
    expect(b.x).toBeLessThanOrEqual(data.arena.w / 2);
  });

  it('only takes a hit while dizzy, and is beaten after enough hits', () => {
    const b = createBoss(data, 2);
    expect(stompBoss(b)).toBe('bounce');
    b.phase = 'stunned';
    expect(stompBoss(b)).toBe('hit');
    b.phase = 'stunned';
    expect(stompBoss(b)).toBe('defeated');
    expect(b.phase).toBe('defeated');
  });

  it('knows when Miko lands on his head', () => {
    const b = createBoss(data, 3);
    expect(onBossHead(b, { x: b.x + 0.3, y: b.y + BOSS.height + 0.2, z: b.z }, -4)).toBe(true);
    expect(onBossHead(b, { x: b.x + 0.3, y: b.y + BOSS.height + 0.2, z: b.z }, 4)).toBe(false);
    expect(onBossHead(b, { x: b.x + 3, y: b.y + BOSS.height, z: b.z }, -4)).toBe(false);
  });

  it('bumps Miko when Miko walks into him awake', () => {
    const b = createBoss(data, 3);
    const ev = updateBoss(b, DT, { x: b.x + 0.5, y: 0, z: b.z }, []);
    expect(ev).toContain('hit-miko');
  });

  it('the boss in Mission 2 can be beaten from behind its crates', () => {
    const m = MISSIONS.find((x) => x.boss)!;
    const crates = m.crates!;
    // stand behind each crate (away from Brutus) and check that a charge ends at the crate
    for (const c of crates) {
      const b = createBoss(m.boss!, 3);
      const dx = c.x - b.x;
      const dz = c.z - b.z;
      const len = Math.hypot(dx, dz);
      const miko = { x: c.x + (dx / len) * 1.4, y: m.boss!.arena.top, z: c.z + (dz / len) * 1.4 };
      until(b, miko, crates, 'charge', 10);
      const ev = until(b, miko, crates, 'stunned', 4);
      expect(ev, `crate at ${c.x},${c.z}`).toContain('crash');
      expect(ev, `crate at ${c.x},${c.z}`).not.toContain('hit-miko');
    }
  });
});
