import { describe, expect, it } from 'vitest';
import { BOSS, canSee, createBoss, hitBoss, touchesCrate, updateBoss, type BossData, type Crate } from '../src/game/boss';
import { MISSIONS } from '../src/data/levels';

const DT = 1 / 120;
const data: BossData = { kind: 'brutus', name: 'Brutus', arena: { x: 0, z: 0, w: 14, d: 12, top: 0 }, start: [0, -3], health: 10, reward: 'doubleJump' };

type B = ReturnType<typeof createBoss>;
const run = (b: B, miko: { x: number; y: number; z: number }, crates: Crate[], until: (b: B) => boolean, seconds = 10) => {
  const events: string[] = [];
  for (let i = 0; i < seconds / DT && !until(b); i++) events.push(...updateBoss(b, DT, miko, crates));
  return events;
};

describe('Brutus the Guard Dog (cat vs dog)', () => {
  it('gets angry while he can see Miko, then charges', () => {
    const b = createBoss(data, 10);
    const miko = { x: 0, y: 0, z: 4 };
    const ev = run(b, miko, [], (x) => x.phase === 'charge');
    expect(ev).toContain('angry');
    expect(b.phase).toBe('charge');
  });

  it('crashes into a crate and is dazed, with his face outside the crate', () => {
    const b = createBoss(data, 10);
    const crate: Crate = { x: 0, z: 1.5, size: 1.3 };
    const miko = { x: 0, y: 0, z: 3.4 };
    b.rage = 1;
    // he must see Miko to charge, so stand a little to the side, then step behind the crate as he charges
    const side = { x: 1.6, y: 0, z: 3.4 };
    run(b, side, [crate], (x) => x.phase === 'charge');
    const ev = run(b, miko, [crate], (x) => x.phase === 'dazed', 3);
    expect(ev).toContain('crash');
    expect(touchesCrate(b.x, b.z, b.dirX, b.dirZ, [crate])).toBeNull();
  });

  it('loses Miko behind a crate and calms down', () => {
    const b = createBoss({ ...data, start: [0, -4] }, 10);
    const crate: Crate = { x: 0, z: 0, size: 1.6 };
    const hidden = { x: 0, y: 0, z: 1.3 };
    expect(canSee(b, hidden.x, hidden.z, [crate])).toBe(false);
    b.rage = 0.8;
    const ev = run(b, hidden, [crate], (x) => x.phase === 'prowl' && x.rage === 0, 6);
    expect(ev).toContain('lost');
    expect(ev).toContain('calm');
  });

  it('is tired after a charge that hits nothing', () => {
    const b = createBoss(data, 10);
    b.rage = 1;
    run(b, { x: 0, y: 0, z: 4 }, [], (x) => x.phase === 'charge');
    const ev = run(b, { x: 6.5, y: 0, z: 5.5 }, [], (x) => x.phase === 'tired', 4);
    expect(ev).toContain('skid');
  });

  it('swats Miko who stays right in front of him', () => {
    const b = createBoss(data, 10);
    b.swatReady = 0;
    const ev = run(b, { x: 0, y: 0, z: -1.6 }, [], (x) => x.swatReady > 1, 3);
    expect(ev).toContain('swat-windup');
    expect(ev).toContain('hit-miko');
  });

  it('takes double damage while dazed, and a pounce while angry counters him', () => {
    const b = createBoss(data, 10);
    expect(hitBoss(b, 1, 0, 0, false).dealt).toBe(1);
    b.phase = 'dazed';
    expect(hitBoss(b, 1, 0, 0, false).dealt).toBe(2);
    b.phase = 'angry';
    const c = hitBoss(b, 2, 0, 0, true);
    expect(c.countered).toBe(true);
    expect(b.phase).toBe('dazed');
  });

  it('becomes furious at half health and is beaten at zero', () => {
    const b = createBoss(data, 10);
    expect(hitBoss(b, 5, 0, 0, false).furious).toBe(true);
    expect(b.furious).toBe(true);
    expect(hitBoss(b, 5, 0, 0, false).defeated).toBe(true);
    expect(b.phase).toBe('defeated');
  });

  it('every crate in Mission 2 can stop a charge and hide Miko', () => {
    const m = MISSIONS.find((x) => x.boss)!;
    for (const c of m.crates!) {
      const b = createBoss(m.boss!, 10);
      const dx = c.x - b.x;
      const dz = c.z - b.z;
      const len = Math.hypot(dx, dz);
      const behind = { x: c.x + (dx / len) * (c.size / 2 + 0.6), y: m.boss!.arena.top, z: c.z + (dz / len) * (c.size / 2 + 0.6) };
      expect(canSee(b, behind.x, behind.z, m.crates!), `hide behind ${c.x},${c.z}`).toBe(false);
      // aim a charge straight at the crate
      b.dirX = dx / len;
      b.dirZ = dz / len;
      b.phase = 'charge';
      b.timer = BOSS.chargeTime;
      const ev = run(b, behind, m.crates!, (x) => x.phase !== 'charge', 3);
      expect(ev, `crate at ${c.x},${c.z}`).toContain('crash');
    }
  });
});
