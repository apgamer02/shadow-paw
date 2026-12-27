// A simple robot player runs every mission from start to goal using the real movement rules.
// If someone makes a gap too wide or a roof too high, this test fails.
import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/levels';
import { missionBoxes, roofUnder } from '../src/data/levels/types';
import { hasFallen, makeBody, step } from '../src/game/physics';

const DT = 1 / 60;

describe('robot playthrough', () => {
  for (const m of MISSIONS) {
    it(`${m.id} can be finished by jumping roof to roof`, () => {
      const boxes = missionBoxes(m.roofs);
      const body = makeBody(m.start);
      const targets = [...m.roofs.slice(1).map((r) => [r.x, r.top, r.z] as const), m.goal];
      for (const [tx, ty, tz] of targets) {
        const targetRoof = roofUnder(m.roofs, tx, tz);
        let reached = false;
        for (let f = 0; f < 60 * 20 && !reached; f++) {
          const dx = tx - body.x;
          const dz = tz - body.z;
          const len = Math.hypot(dx, dz) || 1;
          const dirX = dx / len;
          const dirZ = dz / len;
          const here = roofUnder(m.roofs, body.x, body.z);
          let jump = false;
          if (body.onGround && here && here !== targetRoof) {
            // distance to the edge of the current roof in the direction we run
            const tX = dirX > 0 ? (here.x + here.w / 2 - body.x) / dirX : dirX < 0 ? (here.x - here.w / 2 - body.x) / dirX : Infinity;
            const tZ = dirZ > 0 ? (here.z + here.d / 2 - body.z) / dirZ : dirZ < 0 ? (here.z - here.d / 2 - body.z) / dirZ : Infinity;
            jump = Math.min(tX, tZ) < 0.4;
          }
          step(body, { x: dirX, z: dirZ, jump }, DT, boxes);
          expect(hasFallen(body), `fell while heading to ${tx},${tz}`).toBe(false);
          reached = body.onGround && roofUnder(m.roofs, body.x, body.z) === targetRoof && Math.abs(body.y - ty) < 0.01 && len < 1;
        }
        expect(reached, `could not reach ${tx},${tz}`).toBe(true);
      }
    });
  }
});
