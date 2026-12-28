// A simple robot player runs every mission along its route using the real movement and obstacle rules.
// If someone makes a gap too wide, a roof too high, or an obstacle impossible, this test fails.
import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/levels';
import { missionBoxes } from '../src/data/levels/types';
import { distToSegment, moverPhase, Obstacles, POT_FALL, PRESS_UP } from '../src/game/obstacles';
import { hasFallen, hookInReach, makeBody, PHYS, step, WATER_GROUND, type Box } from '../src/game/physics';

const DT = 1 / 120;
const inside = (b: Box, x: number, z: number) => x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2];

describe('robot playthrough', () => {
  for (const m of MISSIONS) {
    it(`${m.id} can be finished by following its route`, () => {
      const statics = missionBoxes(m.roofs, m.crates);
      let maxJumps = m.startPowers?.includes('doubleJump') ? 2 : 1;
      let wallRun = !!m.startPowers?.includes('wallRun');
      const obs = new Obstacles(m);
      const allHooks = [...(m.hooks ?? []), ...obs.hookPoints];
      let hooks = m.startPowers?.includes('grapplingYarn') ? allHooks : [];
      let glide = !!m.startPowers?.includes('glideCape');
      let splash = !!m.startPowers?.includes('splashDash');
      let waterRuns = 0;
      const body = makeBody(m.start);
      const log: string[] = [];
      let fanHits = 0;
      let barrelHits = 0;
      let potHits = 0;
      let pressHits = 0;
      let fireworkHits = 0;
      let waveHits = 0;
      let fishHits = 0;
      let whirlHits = 0;
      let zips = 0;
      let glides = 0;
      let swings = 0;
      const wallsUsed = new Set<unknown>();

      const tick = (x: number, z: number, jump: boolean) => {
        const ev = obs.update(DT, body);
        if (ev.includes('fan')) fanHits++;
        if (ev.includes('barrel')) barrelHits++;
        if (ev.includes('pot')) potHits++;
        if (ev.includes('press')) pressHits++;
        if (ev.includes('firework')) fireworkHits++;
        if (ev.includes('wave')) waveHits++;
        if (ev.includes('fish')) fishHits++;
        if (ev.includes('whirlpool')) whirlHits++;
        // a conveyor belt or the wind pushes Miko: lean against it, so she still goes where she wants
        const floor = body.onGround ? body.ground : null;
        const px = (floor?.push?.[0] ?? 0) + (obs.wind?.[0] ?? 0);
        const pz = (floor?.push?.[1] ?? 0) + (obs.wind?.[1] ?? 0);
        if ((px || pz) && (x || z)) {
          const vx = x * PHYS.speed - px;
          const vz = z * PHYS.speed - pz;
          const l = Math.max(PHYS.speed, Math.hypot(vx, vz));
          x = vx / l;
          z = vz / l;
        }
        const hadHook = body.grapple;
        const wasGliding = body.gliding;
        const hadZip = body.zip;
        const wasOnWater = body.ground === WATER_GROUND;
        step(body, { x, z, jump, wind: obs.wind, lift: obs.lift }, DT, [...statics, ...obs.boxes()], maxJumps, wallRun, hooks, glide, m.ziplines ?? [], m.water ? { y: obs.waterY(), run: splash } : null);
        if (body.ground === WATER_GROUND && !wasOnWater) waterRuns++;
        if (m.water) expect(body.y, `fell in the water; last steps: ${log.slice(-3).join(' | ')}`).toBeGreaterThan(obs.waterY() - 0.3);
        if (body.zip && !hadZip) zips++;
        if (body.grapple && !hadHook) swings++;
        if (body.gliding && !wasGliding) glides++;
        if (body.onWall) wallsUsed.add(body.lastWall);
        expect(hasFallen(body), `fell; last steps: ${log.slice(-3).join(' | ')}`).toBe(false);
      };

      // Should the robot jump now while running toward (tx, tz)?
      const wantsJump = (dirX: number, dirZ: number, tx: number, tz: number, jumpAt?: number) => {
        if (!body.onGround || !body.ground) return false;
        const dist = Math.hypot(tx - body.x, tz - body.z);
        // running on water: hop up onto a pier (or a buoy) right in front
        if (body.ground === WATER_GROUND) {
          // a wave rolling at Miko: jump so it passes under her
          for (let i = 0; i < (m.waves ?? []).length; i++) {
            const w = m.waves![i];
            const len = Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]) || 1;
            const ux = (w.to[0] - w.from[0]) / len;
            const uz = (w.to[1] - w.from[1]) / len;
            for (const [x, z, t] of obs.wavePoints(i)) {
              const along = (body.x - x) * ux + (body.z - z) * uz;
              if (t > 0.04 && t < 0.96 && along > 0 && along < 3.6) return true;
            }
          }
          const ax = body.x + dirX * 0.75;
          const az = body.z + dirZ * 0.75;
          return [...statics, ...obs.boxes()].some((b) => inside(b, ax, az) && b.max[1] > body.y + 0.1 && b.min[1] < body.y + PHYS.height && b.max[1] < body.y + 2);
        }
        if (jumpAt !== undefined && dist < jumpAt) return true;
        // a fan blade coming close
        for (let i = 0; i < (m.spinners ?? []).length; i++) {
          const s = m.spinners![i];
          const a = obs.spinnerAngle(i);
          if (Math.abs(body.y - s.pivot[1]) < 0.1 && distToSegment(body.x, body.z, s.pivot[0], s.pivot[2], s.pivot[0] + Math.cos(a) * s.length, s.pivot[2] + Math.sin(a) * s.length) < 1.3)
            return true;
        }
        // a barrel rolling close
        for (let i = 0; i < (m.barrels ?? []).length; i++) {
          if (Math.abs(body.y - m.barrels![i].y) > 0.1) continue;
          for (const [x, z] of obs.barrelPoints(i)) if (Math.hypot(body.x - x, body.z - z) < 1.25) return true;
        }
        const g = body.ground;
        if (inside(g, tx, tz)) return false;
        const edgeX = dirX > 0 ? (g.max[0] - body.x) / dirX : dirX < 0 ? (g.min[0] - body.x) / dirX : Infinity;
        const edgeZ = dirZ > 0 ? (g.max[2] - body.z) / dirZ : dirZ < 0 ? (g.min[2] - body.z) / dirZ : Infinity;
        return Math.min(edgeX, edgeZ) < 0.35;
      };

      const runTo = (
        fx: number,
        ty: number,
        fz: number,
        opts: { jumpAt?: number; bounce?: boolean; double?: boolean; wall?: boolean; via?: [number, number][]; yarn?: boolean; glide?: boolean; rise?: number } = {},
      ) => {
        let wasOnWall = false;
        const via = [...(opts.via ?? [])];
        for (let f = 0; f < 120 * 20; f++) {
          // head for the next "via" point first, then the target
          while (via.length && Math.hypot(via[0][0] - body.x, via[0][1] - body.z) < 0.8) via.shift();
          const tx = via.length ? via[0][0] : fx;
          const tz = via.length ? via[0][1] : fz;
          const dx = tx - body.x;
          const dz = tz - body.z;
          const len = Math.hypot(dx, dz);
          if (opts.bounce && body.bounced) return;
          if (!via.length && !opts.bounce && body.onGround && len < 0.6 && Math.abs(body.y - ty) < 0.05) return;
 // in warm air: hold still and let it lift Miko up
          const hold = opts.rise !== undefined && obs.lift !== undefined && body.y < opts.rise;
          const k = hold ? 0 : len > 0.05 ? Math.min(1, len / 0.3) / len : 0;
          // second jump near the top of the first one, if the target is still higher or far away
          const second = !!(opts.double || opts.glide) && !body.onGround && body.jumpsUsed === 1 && body.vy < 1.5 && (ty > body.y - 0.2 || len > 2);
          // leap off the end of a run-wall
          const offWall = !!opts.wall && wasOnWall && !body.onWall && !body.onGround;
          wasOnWall = body.onWall;
          // throw the yarn at a hook in reach
          const swing = !!opts.yarn && !body.onGround && !body.grapple && body.coyote <= 0 && hookInReach(body, hooks) !== null;
          // open the cape once both jumps are used and Miko starts to fall
          const cape = !!opts.glide && !body.onGround && !body.gliding && body.jumpsUsed >= maxJumps && body.vy < 0;
          tick(dx * k, dz * k, swing || offWall || cape || (!opts.yarn && second) || wantsJump(dx / (len || 1), dz / (len || 1), tx, tz, opts.jumpAt));
        }
        throw new Error(`could not reach ${fx},${ty},${fz}; Miko is at ${body.x.toFixed(2)},${body.y.toFixed(2)},${body.z.toFixed(2)}`);
      };

      for (const s of m.route) {
        log.push(JSON.stringify(s));
        if ('defeatBoss' in s) {
          // the boss fight itself is tested in boss.test.ts; here Miko wins and learns the reward
          expect(m.boss, 'a defeatBoss step needs a boss').toBeDefined();
          if (m.boss!.reward === 'doubleJump') maxJumps = 2;
          if (m.boss!.reward === 'wallRun') wallRun = true;
          if (m.boss!.reward === 'grapplingYarn') hooks = allHooks;
          if (m.boss!.reward === 'glideCape') glide = true;
          if (m.boss!.reward === 'splashDash') splash = true;
          continue;
        }
        if ('wait' in s) {
          // stand still until the neon tile just lit up, or the wind just stopped
          let f = 0;
          if (s.wait === 'blink') {
            while (obs.blinkState(s.index) > 0 && f++ < 120 * 20) tick(0, 0, false);
            while (obs.blinkState(s.index) === 0 && f++ < 120 * 20) tick(0, 0, false);
          } else if (s.wait === 'press') {
            while (obs.pressHeight(s.index) === PRESS_UP && f++ < 120 * 20) tick(0, 0, false);
            while (obs.pressHeight(s.index) < PRESS_UP && f++ < 120 * 20) tick(0, 0, false);
          } else if (s.wait === 'fish') {
            while (!obs.fishPoint(s.index).out && f++ < 120 * 20) tick(0, 0, false);
            while (obs.fishPoint(s.index).out && f++ < 120 * 20) tick(0, 0, false);
          } else if (s.wait === 'firework') {
            while (obs.fireworkState(s.index) !== 1 && f++ < 120 * 20) tick(0, 0, false);
            while (obs.fireworkState(s.index) === 1 && f++ < 120 * 20) tick(0, 0, false);
          } else if (s.wait === 'hook') {
            while (Math.abs(obs.hookPoints[s.index][0] - body.x) > 0.6 && f++ < 120 * 20) tick(0, 0, false);
          } else {
            while (obs.gustState(s.index) !== 1 && f++ < 120 * 20) tick(0, 0, false);
            while (obs.gustState(s.index) === 1 && f++ < 120 * 20) tick(0, 0, false);
          }
          continue;
        }
        if ('lantern' in s) {
          // wait for a lantern coming up just below Miko's feet, jump onto it, and ride it up
          const col = m.lanterns![s.lantern];
          let f = 0;
          const coming = () => obs.lanternHeights(s.lantern).findIndex((y) => y > body.y - 1.3 && y < body.y - 0.8);
          while (coming() < 0 && f++ < 120 * 20) tick(0, 0, false);
          const boxes = obs.lanternBoxes[s.lantern];
          let jumped = false;
          for (f = 0; !boxes.includes(body.ground!) && f < 120 * 4; f++) {
            const dx = col.x - body.x;
            const dz = col.z - body.z;
            const len = Math.hypot(dx, dz) || 1;
            tick(len > 0.2 ? dx / len : 0, len > 0.2 ? dz / len : 0, !jumped && body.onGround && (jumped = true));
          }
          expect(boxes.includes(body.ground!), `could not jump onto the floating lantern; Miko at ${body.y.toFixed(2)}`).toBe(true);
          for (f = 0; body.y < s.until && f < 120 * 20; f++) tick(0, 0, false);
          continue;
        }
        if ('crane' in s) {
          // wait for the crane's platform to swing close, hop on, ride, and stay in the middle of it
          let f = 0;
          const near = (p: [number, number], r: number) => {
            const c = obs.cranePoint(s.crane);
            return Math.hypot(c[0] - p[0], c[2] - p[1]) < r;
          };
          while (!near(s.at, 0.3) && f++ < 120 * 30) tick(0, 0, false);
          const box = obs.craneBoxes[s.crane];
          let jumped = false;
          for (f = 0; body.ground !== box && f < 120 * 3; f++) {
            const c = obs.cranePoint(s.crane);
            const dx = c[0] - body.x;
            const dz = c[2] - body.z;
            const len = Math.hypot(dx, dz) || 1;
            tick(dx / len, dz / len, !jumped && body.onGround && (jumped = true));
          }
          expect(body.ground, 'could not hop onto the crane platform').toBe(box);
          for (f = 0; !near(s.until, 0.4) && f < 120 * 30; f++) {
            const c = obs.cranePoint(s.crane);
            tick(Math.max(-1, Math.min(1, (c[0] - body.x) * 2)), Math.max(-1, Math.min(1, (c[2] - body.z) * 2)), false);
          }
          continue;
        }
        if ('ride' in s) {
          const mv = m.movers![s.ride];
          // wait for the platform at our end, step on, ride, step off
          let f = 0;
          while (moverPhase(obs.time, mv.period) > 0.03 && f++ < 120 * 20) tick(0, 0, false);
          const box = obs.moverBoxes[s.ride];
          for (f = 0; body.ground !== box && f < 120 * 3; f++) {
            const c = obs.moverCenter(s.ride);
            const dx = c[0] - body.x;
            const dz = c[2] - body.z;
            const len = Math.hypot(dx, dz) || 1;
            tick(dx / len, dz / len, false);
          }
          expect(body.ground, 'could not step on the platform').toBe(box);
          for (f = 0; moverPhase(obs.time, mv.period) < 0.97 && f < 120 * 20; f++) {
            const c = obs.moverCenter(s.ride);
            tick(Math.max(-1, Math.min(1, (c[0] - body.x) * 2)), Math.max(-1, Math.min(1, (c[2] - body.z) * 2)), false);
          }
        } else {
          runTo(s.to[0], s.to[1], s.to[2], s);
        }
      }
      const [gx, gy, gz] = m.goal;
      expect(Math.hypot(body.x - gx, body.z - gz)).toBeLessThan(1);
      expect(body.y).toBeCloseTo(gy);
      expect(fanHits, 'the robot should be able to jump over the fan').toBe(0);
      // every yarn hook gets used, and every paw-mark wall gets run on
      expect(swings, 'swings on yarn hooks').toBe(allHooks.length);
      expect(pressHits, 'the robot should be able to time the cheese presses').toBe(0);
      expect(fireworkHits, 'the robot should be able to steer around the fireworks').toBe(0);
      expect(waveHits, 'the robot should be able to jump the waves').toBe(0);
      expect(fishHits, 'the robot should be able to time the leaping fish').toBe(0);
      expect(whirlHits, 'the robot should be able to steer around the whirlpools').toBe(0);
      expect(zips, 'zip lines ridden').toBe((m.ziplines ?? []).length);
      if (m.boss?.reward === 'splashDash') expect(waterRuns, 'runs on water after winning the Splash Dash').toBeGreaterThanOrEqual(2);
      if (m.boss?.reward === 'glideCape') expect(glides, 'glides after winning the Glide Cape').toBeGreaterThanOrEqual(4);
      const walls = m.roofs.filter((r) => r.kind === 'wall').length;
      if (m.boss?.kind !== 'twins') expect(wallsUsed.size, 'walls run on').toBe(walls);
      else expect(wallsUsed.size, 'walls run on (the tower walls are for the boss fight)').toBe(walls - 2);
      expect(barrelHits, 'the robot should be able to jump over the barrels').toBe(0);
      // flower pots are about timing; the robot does not wait for them, so allow a bonk or two
      expect(potHits, `flower pots should be dodgeable (fall time ${POT_FALL}s)`).toBeLessThan(3);
    });
  }
});
