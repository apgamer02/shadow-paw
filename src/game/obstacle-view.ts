// 3D models for the rooftop obstacles. The rules live in obstacles.ts; this file only draws them.
import * as THREE from 'three';
import { WAVE_HEIGHT, WHIRL_EYE, BARREL_RADIUS, BLADE_HEIGHT, CRUMBLE_SHAKE, FIREWORK_BURST, PRESS_UP, SIGN_SIZE, cyclePhase, type Obstacles } from './obstacles';
import { PALETTE, block, mat } from './style';

interface Views {
  movers: THREE.Group[];
  bouncers: THREE.Group[];
  crumbles: THREE.Group[];
  spinners: THREE.Group[];
  searchlights: { disc: THREE.Mesh; beam: THREE.Mesh; lamp: THREE.Vector3 }[];
  vents: { grate: THREE.Group; steam: THREE.Mesh; puffs: THREE.Mesh[] }[];
  lasers: { beam: THREE.Mesh; glow: THREE.Mesh; emitters: THREE.Mesh[] }[];
  swings: { arm: THREE.Group }[];
  blinks: { tile: THREE.Group; glow: THREE.MeshStandardMaterial; ghost: THREE.Group }[];
  belts: { chevrons: THREE.Mesh[]; u: [number, number]; len: number; speed: number; rows: number[]; perp: [number, number]; center: [number, number, number] }[];
  gusts: { fans: THREE.Group[]; streaks: THREE.Mesh[]; leaves: THREE.Mesh[] }[];
  pots: { pot: THREE.Group; shadow: THREE.Mesh; ring: THREE.Mesh; pigeon: THREE.Group; shelfY: number; was: number }[];
  barrels: THREE.Group[][];
  turntables: THREE.Group[];
  presses: { head: THREE.Group; rod: THREE.Mesh; warn: THREE.MeshBasicMaterial }[];
  updrafts: { column: THREE.Mesh; wisps: THREE.Mesh[] }[];
  lanterns: THREE.Group[][];
  buoys: THREE.Group[];
  waves: THREE.Group[][];
  whirlpools: { disc: THREE.Mesh; rings: THREE.Mesh[] }[];
  hidden: { g: THREE.Group; mats: THREE.MeshStandardMaterial[] }[];
  fakes: { g: THREE.Group; top: THREE.MeshStandardMaterial; cross: THREE.MeshBasicMaterial }[];
  fish: THREE.Group[];
  currents: THREE.Mesh[][];
  cranes: { arm: THREE.Group; cable: THREE.Mesh; platform: THREE.Group }[];
  fireworks: { rocket: THREE.Mesh; trail: THREE.Mesh; sparks: THREE.Mesh[]; flash: THREE.Mesh; baseY: number }[];
}

const NEON = [0x22e6ff, 0xff2e88, 0xb07cff, 0x39ff9c];

/** Red and cream stripes from the middle out, for the round top of a market stall. */
function stallStripes(a: string, b: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? a : b;
    g.beginPath();
    g.moveTo(128, 128);
    g.arc(128, 128, 128, (i / 16) * Math.PI * 2, ((i + 1) / 16) * Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function stripes(parent: THREE.Object3D, w: number, d: number, y: number, a: number, b: number): void {
  const n = Math.max(3, Math.round(w / 0.3));
  for (let i = 0; i < n; i++) block(parent, [w / n, 0.12, d], mat(i % 2 ? a : b, i % 2 ? 0 : 0.25), [-w / 2 + (i + 0.5) * (w / n), y, 0]);
}

/** A swirl drawn on a canvas, for whirlpools. */
function swirlTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.translate(128, 128);
  for (let arm = 0; arm < 4; arm++) {
    g.rotate(Math.PI / 2);
    g.beginPath();
    for (let t = 0; t < 1; t += 0.01) {
      const r = 8 + t * 118;
      const a = t * 5;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.strokeStyle = 'rgba(190,230,255,0.8)';
    g.lineWidth = 7;
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class ObstacleView {
  private v: Views;
  /** How strongly Cat-Sense shows hidden things right now (0..1). Set by the game. */
  sense = 0;
  private up = new THREE.Vector3(0, 1, 0);

  constructor(scene: THREE.Scene, private obs: Obstacles) {
    const d = obs.data;
    const movers = (d.movers ?? []).map((m) => {
      const g = new THREE.Group();
      const [w, h, dd] = m.size;
      block(g, [w, h, dd], mat(0x6f7896), [0, -h / 2, 0]);
      for (const sx of [-1, 1]) {
        block(g, [0.08, 0.7, dd], mat(0xffd23f, 0.5), [sx * (w / 2 - 0.05), 0.35, 0]);
        block(g, [0.06, 24, 0.06], mat(0x9aa3c0), [sx * (w / 2 - 0.05), 12, 0]);
      }
      block(g, [w, 0.08, 0.08], mat(0xffd23f, 0.5), [0, 0.7, dd / 2 - 0.05]);
      block(g, [w, 0.08, 0.08], mat(0xffd23f, 0.5), [0, 0.7, -dd / 2 + 0.05]);
      scene.add(g);
      return g;
    });
    const bouncers = (d.bouncers ?? []).map((b) => {
      const g = new THREE.Group();
      g.position.set(b.x, b.base, b.z);
      const h = b.top - b.base;
      for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) block(g, [0.1, h, 0.1], mat(0xb0b7c3), [px * (b.w / 2 - 0.1), h / 2, pz * (b.d / 2 - 0.1)]);
      const canopy = new THREE.Group();
      canopy.name = 'canopy';
      canopy.position.y = h;
      stripes(canopy, b.w, b.d, -0.06, 0xf4efe6, 0xe0322b);
      g.add(canopy);
      scene.add(g);
      return g;
    });
    const crumbles = obs.crumbles.map((c) => {
      const g = new THREE.Group();
      const s = c.data.size;
      block(g, [s, 0.35, s], mat(0x8a5a44), [0, -0.175, 0]);
      block(g, [s * 0.9, 0.02, 0.05], mat(0x2a1a14), [0, 0.005, s * 0.1], [0, 0.6, 0]);
      block(g, [0.05, 0.02, s * 0.6], mat(0x2a1a14), [-s * 0.2, 0.005, -s * 0.1], [0, 0.3, 0]);
      scene.add(g);
      return g;
    });
    const spinners = (d.spinners ?? []).map((s) => {
      const g = new THREE.Group();
      g.position.set(...s.pivot);
      block(g, [1.0, 0.35, 1.0], mat(0x59627e), [0, 0.18, 0]);
      const blade = new THREE.Group();
      blade.name = 'blade';
      blade.position.y = BLADE_HEIGHT;
      const n = 8;
      for (let i = 0; i < n; i++)
        block(blade, [s.length / n, 0.22, 0.32], mat(i % 2 ? 0x111111 : 0xffcc33, i % 2 ? 0 : 0.6), [(i + 0.5) * (s.length / n), 0, 0]);
      block(blade, [0.3, 0.3, 0.42], mat(PALETTE.danger, 1.5), [s.length, 0, 0]);
      g.add(blade);
      scene.add(g);
      return g;
    });
    const searchlights = (d.searchlights ?? []).map((s) => {
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(s.radius, 28),
        new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.45, depthWrite: false }),
      );
      disc.rotation.x = -Math.PI / 2;
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, s.radius, 1, 20, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }),
      );
      const lamp = new THREE.Vector3((s.from[0] + s.to[0]) / 2, s.y + 5, (s.from[1] + s.to[1]) / 2 - 3.5);
      const pole = new THREE.Group();
      block(pole, [0.15, 5, 0.15], mat(0x59627e), [lamp.x, s.y + 2.5, lamp.z]);
      block(pole, [0.6, 0.45, 0.6], mat(0xfff2a8, 2), [lamp.x, lamp.y, lamp.z]);
      scene.add(disc, beam, pole);
      return { disc, beam, lamp };
    });
    const steamMat = new THREE.MeshBasicMaterial({ color: 0xe8ecff, transparent: true, opacity: 0, depthWrite: false });
    const vents = (d.vents ?? []).map((v) => {
      const grate = new THREE.Group();
      grate.position.set(v.x, v.y, v.z);
      block(grate, [v.size, 0.08, v.size], mat(0x3a3f55), [0, 0.04, 0]);
      for (let k = 0; k < 5; k++) block(grate, [v.size * 0.9, 0.1, 0.06], mat(0x15182a), [0, 0.06, -v.size * 0.4 + (k * v.size * 0.8) / 4]);
      block(grate, [v.size * 0.75, 0.02, v.size * 0.75], mat(0xff7a3c, 0.6), [0, 0.01, 0]);
      const steam = new THREE.Mesh(new THREE.CylinderGeometry(v.size * 0.45, v.size * 0.3, 2.6, 16, 1, true), steamMat.clone());
      steam.position.set(v.x, v.y + 1.3, v.z);
      const puffs = [0, 1, 2, 3].map((k) => {
        const p = new THREE.Mesh(new THREE.SphereGeometry(v.size * 0.35, 10, 8), steamMat.clone());
        p.position.set(v.x, v.y + 0.4 + k * 0.6, v.z);
        scene.add(p);
        return p;
      });
      scene.add(grate, steam);
      return { grate, steam, puffs };
    });
    const lasers = (d.lasers ?? []).map((l) => {
      const dx = l.to[0] - l.from[0];
      const dz = l.to[1] - l.from[1];
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const emitters = [l.from, l.to].map(([x, z]) => {
        block(scene, [0.22, l.high + 0.5, 0.22], mat(0x2a2e44), [x, l.y + (l.high + 0.5) / 2, z]);
        block(scene, [0.3, 0.12, 0.3], mat(PALETTE.danger, 1.5), [x, l.y + l.high + 0.55, z]);
        const e = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.28), mat(PALETTE.danger, 2));
        scene.add(e);
        e.position.set(x, l.y, z);
        return e;
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, len), new THREE.MeshBasicMaterial({ color: 0xff2a4a }));
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, len), new THREE.MeshBasicMaterial({ color: 0xff2a4a, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }));
      for (const m of [beam, glow]) {
        m.rotation.y = ang;
        m.position.set((l.from[0] + l.to[0]) / 2, l.y, (l.from[1] + l.to[1]) / 2);
        scene.add(m);
      }
      return { beam, glow, emitters };
    });
    const swings = (d.swings ?? []).map((s) => {
      // a beam across the top holds the chain
      block(scene, [4, 0.25, 0.25], mat(0x4a4f6e), [s.pivot[0], s.pivot[1] + 0.12, s.pivot[2]]);
      // posts stand on the roof; the pivot is set length + 0.8 above it
      const h = s.length + 0.8;
      for (const sx of [-2, 2]) block(scene, [0.22, h, 0.22], mat(0x4a4f6e), [s.pivot[0] + sx, s.pivot[1] - h / 2, s.pivot[2]]);
      const arm = new THREE.Group();
      arm.position.set(...s.pivot);
      for (let k = 0; k < 6; k++) block(arm, [0.05, s.length / 6 - 0.04, 0.05], mat(0xb0b7c3), [0, -(k + 0.5) * (s.length / 6), 0]);
      const board = new THREE.Group();
      board.position.y = -s.length;
      block(board, SIGN_SIZE, mat(0x1a1d36), [0, 0, 0]);
      block(board, [SIGN_SIZE[0] * 0.85, 0.12, SIGN_SIZE[2] + 0.04], mat(0xff2e88, 2), [0, 0.2, 0]);
      block(board, [SIGN_SIZE[0] * 0.6, 0.12, SIGN_SIZE[2] + 0.04], mat(0x22e6ff, 2), [0, -0.15, 0]);
      arm.add(board);
      scene.add(arm);
      return { arm };
    });
    // neon tiles: a glowing tile, and a faint outline that shows where it will come back
    const blinks = (d.blinks ?? []).map((b, i) => {
      const color = NEON[Math.round(b.offset * 10 + i) % 2 ? 1 : 0];
      const glow = new THREE.MeshStandardMaterial({ color: 0x1a1d36, emissive: color, emissiveIntensity: 1.6, roughness: 0.4 });
      const tile = new THREE.Group();
      tile.position.set(b.x, b.top, b.z);
      block(tile, [b.size, 0.25, b.size], mat(0x1a1d36), [0, -0.125, 0]);
      const face = new THREE.Mesh(new THREE.BoxGeometry(b.size - 0.16, 0.05, b.size - 0.16), glow);
      face.position.y = 0.02;
      tile.add(face);
      const ghost = new THREE.Group();
      ghost.position.set(b.x, b.top, b.z);
      const gm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false });
      for (const [w, dd, x, z] of [[b.size, 0.05, 0, b.size / 2], [b.size, 0.05, 0, -b.size / 2], [0.05, b.size, b.size / 2, 0], [0.05, b.size, -b.size / 2, 0]]) {
        const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, dd), gm);
        e.position.set(x, -0.05, z);
        ghost.add(e);
      }
      scene.add(tile, ghost);
      return { tile, glow, ghost };
    });
    // conveyor belts: dark rubber, yellow rails, glowing arrows that move the way the belt pushes
    const belts = (d.belts ?? []).map((b) => {
      block(scene, [b.w, 0.3, b.d], mat(0x23252f), [b.x, b.top - 0.15, b.z]);
      const sp = Math.hypot(b.push[0], b.push[1]) || 1;
      const u: [number, number] = [b.push[0] / sp, b.push[1] / sp];
      const perp: [number, number] = [-u[1], u[0]];
      const alongX = Math.abs(u[0]) > Math.abs(u[1]);
      // rails on the two sides the belt runs between
      for (const s of [-1, 1]) {
        if (alongX) block(scene, [b.w + 0.1, 0.12, 0.1], mat(0xffd23f, 0.5), [b.x, b.top + 0.04, b.z + s * (b.d / 2 + 0.02)]);
        else block(scene, [0.1, 0.12, b.d + 0.1], mat(0xffd23f, 0.5), [b.x + s * (b.w / 2 + 0.02), b.top + 0.04, b.z]);
      }
      const len = alongX ? b.w : b.d;
      const across = alongX ? b.d : b.w;
      const rows = [-0.3, 0, 0.3].map((k) => k * across);
      const arrowMat = mat(0xffd23f, 1.4);
      const chevrons: THREE.Mesh[] = [];
      const n = Math.max(3, Math.round(len / 0.9));
      for (const _ of rows)
        for (let k = 0; k < n; k++) {
          for (const side of [-1, 1]) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.32), arrowMat);
            m.userData.k = k / n;
            m.userData.side = side;
            m.rotation.y = Math.atan2(u[0], u[1]) + side * 0.7;
            chevrons.push(m);
            scene.add(m);
          }
        }
      return { chevrons, u, len, speed: sp, rows, perp, center: [b.x, b.top + 0.035, b.z] as [number, number, number] };
    });
    // wind blowers: a big box of fans on the upwind side, with streaks and leaves flying when the wind blows
    const streakMat = new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0, depthWrite: false });
    const gusts = (d.gusts ?? []).map((g) => {
      const sp = Math.hypot(g.push[0], g.push[1]) || 1;
      const ux = g.push[0] / sp;
      const uz = g.push[1] / sp;
      const alongX = Math.abs(ux) > Math.abs(uz);
      const span = alongX ? g.d : g.w;
      const reach = alongX ? g.w : g.d;
      const hx = alongX ? g.x - Math.sign(ux) * (reach / 2 + 0.4) : g.x;
      const hz = alongX ? g.z : g.z - Math.sign(uz) * (reach / 2 + 0.4);
      const housing = new THREE.Group();
      housing.position.set(hx, g.y, hz);
      housing.rotation.y = Math.atan2(ux, uz);
      const count = Math.max(1, Math.round(span / 2.2));
      const fans: THREE.Group[] = [];
      block(housing, [span, 2.4, 0.7], mat(0x3a4058), [0, 1.2, -0.1]);
      block(housing, [span + 0.1, 0.12, 0.8], mat(0xffd23f, 0.6), [0, 2.44, -0.1]);
      for (let k = 0; k < count; k++) {
        const fx = -span / 2 + ((k + 0.5) * span) / count;
        block(housing, [1.9, 1.9, 0.1], mat(0x15182a), [fx, 1.2, 0.26]);
        const fan = new THREE.Group();
        fan.position.set(fx, 1.2, 0.33);
        for (let b = 0; b < 4; b++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 0.04), mat(0xb0b7c3));
          blade.position.set(Math.cos((b * Math.PI) / 2) * 0.42, Math.sin((b * Math.PI) / 2) * 0.42, 0);
          blade.rotation.z = (b * Math.PI) / 2 + Math.PI / 2;
          fan.add(blade);
        }
        block(fan, [0.25, 0.25, 0.1], mat(0x22e6ff, 1.5), [0, 0, 0.02]);
        housing.add(fan);
        fans.push(fan);
      }
      scene.add(housing);
      const streaks = Array.from({ length: 18 }, (_, k) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(alongX ? 1.2 : 0.04, 0.04, alongX ? 0.04 : 1.2), streakMat.clone());
        m.userData.seed = k / 18;
        m.userData.lane = ((k * 7) % 18) / 18;
        m.userData.h = ((k * 5) % 9) / 9;
        scene.add(m);
        return m;
      });
      const leafColors = [0xffa23c, 0x8adf5a, 0xffd23f];
      const leaves = Array.from({ length: 10 }, (_, k) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.12), mat(leafColors[k % 3], 0.4));
        m.userData.seed = k / 10;
        m.userData.lane = ((k * 3) % 10) / 10;
        m.userData.h = ((k * 7) % 10) / 10;
        scene.add(m);
        return m;
      });
      return { fans, streaks, leaves };
    });
    // flower pots on a high shelf, with a sleepy pigeon who keeps nudging them off
    const pots = (d.pots ?? []).map((p) => {
      const shelfY = p.y + 4.6;
      block(scene, [0.14, shelfY - p.y, 0.14], mat(0x4a4f6e), [p.x + 1.6, p.y + (shelfY - p.y) / 2, p.z]);
      block(scene, [1.9, 0.12, 0.6], mat(0x7a4e2a), [p.x + 0.7, shelfY - 0.06, p.z]);
      const pot = new THREE.Group();
      const clay = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.36, 12), mat(0xc0603a));
      clay.position.y = 0.18;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 12), mat(0xd8784a));
      rim.position.y = 0.36;
      pot.add(clay, rim);
      block(pot, [0.3, 0.2, 0.3], mat(0x3faa4a, 0.2), [0, 0.48, 0]);
      block(pot, [0.14, 0.14, 0.14], mat(0xff6fb0, 0.9), [0.05, 0.62, 0.02]);
      scene.add(pot);
      const pigeon = new THREE.Group();
      pigeon.position.set(p.x + 0.75, shelfY, p.z);
      block(pigeon, [0.34, 0.26, 0.24], mat(0x8890b0), [0, 0.16, 0]);
      block(pigeon, [0.18, 0.18, 0.18], mat(0x9aa3c0), [-0.2, 0.34, 0]);
      block(pigeon, [0.08, 0.04, 0.05], mat(0xffb03a), [-0.32, 0.32, 0]);
      block(pigeon, [0.05, 0.03, 0.14], mat(0x15182a), [-0.25, 0.38, 0]);
      scene.add(pigeon);
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(p.x, p.y + 0.04, p.z);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.75, 28), new THREE.MeshBasicMaterial({ color: 0xff3344, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, p.y + 0.05, p.z);
      scene.add(shadow, ring);
      return { pot, shadow, ring, pigeon, shelfY, was: 0 };
    });
    // rolling barrels, and the Rat Gang barrel chute they come out of
    const barrels = (d.barrels ?? []).map((b) => {
      const dx = b.to[0] - b.from[0];
      const dz = b.to[1] - b.from[1];
      const l = Math.hypot(dx, dz) || 1;
      const chute = new THREE.Group();
      chute.position.set(b.from[0] - (dx / l) * 0.4, b.y, b.from[1] - (dz / l) * 0.4);
      chute.rotation.y = Math.atan2(dx, dz);
      block(chute, [1.3, 1.1, 0.6], mat(0x2a2e44), [0, 0.55, 0]);
      block(chute, [1.0, 0.8, 0.05], mat(0x07070c), [0, 0.45, 0.31]);
      block(chute, [0.24, 0.14, 0.14], mat(PALETTE.danger, 2), [0, 1.18, 0]);
      scene.add(chute);
      return Array.from({ length: b.count }, () => {
        const g = new THREE.Group();
        const spin = new THREE.Group();
        spin.name = 'spin';
        const wood = new THREE.Mesh(new THREE.CylinderGeometry(BARREL_RADIUS, BARREL_RADIUS, 0.9, 16), mat(0x9a5a2a));
        wood.rotation.z = Math.PI / 2;
        spin.add(wood);
        for (const x of [-0.3, 0.3]) {
          const band = new THREE.Mesh(new THREE.CylinderGeometry(BARREL_RADIUS + 0.02, BARREL_RADIUS + 0.02, 0.07, 16), mat(0x3a3f55));
          band.rotation.z = Math.PI / 2;
          band.position.x = x;
          spin.add(band);
        }
        // a glowing Rat Gang paint mark, so you can see it spin
        block(spin, [0.2, 0.12, 0.05], mat(PALETTE.danger, 1.2), [0, 0, BARREL_RADIUS + 0.01]);
        spin.position.y = BARREL_RADIUS;
        g.add(spin);
        g.rotation.y = Math.atan2(dx, dz);
        g.traverse((o) => ((o as THREE.Mesh).castShadow = true));
        scene.add(g);
        return g;
      });
    });
    // spinning market stall tops: a striped round canvas roof on a pole, with a soft landable rim
    const stripeColors: [string, string][] = [['#e0322b', '#f4efe6'], ['#2f8a4a', '#f4efe6'], ['#2a5ab0', '#ffd23f']];
    const turntables = (d.turntables ?? []).map((t, i) => {
      const [a, b] = stripeColors[i % stripeColors.length];
      const g = new THREE.Group();
      g.position.set(t.x, t.top, t.z);
      const tex = stallStripes(a, b);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(t.radius, t.radius, 0.3, 40), [
        new THREE.MeshStandardMaterial({ color: 0xc8b8a0, roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }),
        new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.8 }),
      ]);
      top.position.y = -0.15;
      top.receiveShadow = true;
      g.add(top);
      // scalloped canvas skirt hanging below the edge
      for (let k = 0; k < 20; k++) {
        const ang = (k / 20) * Math.PI * 2;
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.04), mat(k % 2 ? 0xf4efe6 : parseInt(a.slice(1), 16)));
        flap.position.set(Math.cos(ang) * (t.radius + 0.03), -0.45, Math.sin(ang) * (t.radius + 0.03));
        flap.rotation.y = -ang + Math.PI / 2;
        g.add(flap);
      }
      const rim = new THREE.Mesh(new THREE.TorusGeometry(t.radius - 0.02, 0.025, 6, 48), new THREE.MeshStandardMaterial({ color: 0x2a6f80, emissive: PALETTE.landable, emissiveIntensity: 0.38 }));
      rim.rotation.x = -Math.PI / 2;
      rim.position.y = 0.03;
      g.add(rim);
      // a little glowing lantern in the middle (flat, so you can walk over it)
      block(g, [0.4, 0.04, 0.4], mat(0xffb03a, 1.6), [0, 0.03, 0]);
      // the pole down to the street
      block(scene, [0.3, 30, 0.3], mat(0x4a4f6e), [t.x, t.top - 15.3, t.z]);
      scene.add(g);
      return g;
    });
    // cheese presses: a heavy steel block on a piston, with a cheese-yellow stamp, in a tall frame
    const presses = (d.presses ?? []).map((p) => {
      const frame = new THREE.Group();
      frame.position.set(p.x, p.y, p.z);
      const top = PRESS_UP + 2.6;
      for (const sx of [-1, 1]) block(frame, [0.25, top, 0.25], mat(0x6f7896), [sx * (p.size / 2 + 0.2), top / 2, 0]);
      block(frame, [p.size + 0.7, 0.35, 0.5], mat(0x6f7896), [0, top, 0]);
      block(frame, [p.size + 0.5, 0.1, 0.12], mat(0xffd23f, 0.8), [0, top - 0.25, 0.26]);
      const head = new THREE.Group();
      block(head, [p.size - 0.1, 1.3, p.size - 0.1], mat(0x4a5068), [0, 0.65, 0]);
      block(head, [p.size - 0.05, 0.16, p.size - 0.05], mat(0xffc23a, 0.35), [0, 0.08, 0]);
      for (const sx of [-1, 1]) block(head, [0.12, 0.9, p.size - 0.08], mat(0xffd23f, 0.6), [sx * (p.size / 2 - 0.02), 0.75, 0]);
      frame.add(head);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 10), mat(0xb8c0d8));
      frame.add(rod);
      // a glowing square on the roof that flashes while the press shakes
      const warnMat = new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.15, depthWrite: false });
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(p.size, p.size), warnMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = 0.03;
      frame.add(pad);
      scene.add(frame);
      return { head, rod, warn: warnMat };
    });
    // warm air rising from food stalls: a soft orange glow column with wisps floating up
    const updrafts = (d.updrafts ?? []).map((u) => {
      const g = new THREE.Group();
      g.position.set(u.x, u.y, u.z);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(u.radius * 0.6, u.radius * 0.5, 0.6, 20), mat(0x8a4a2a));
      pot.position.y = 0.3;
      g.add(pot);
      const soup = new THREE.Mesh(new THREE.CircleGeometry(u.radius * 0.55, 20), mat(0xff9a3c, 1.4));
      soup.rotation.x = -Math.PI / 2;
      soup.position.y = 0.61;
      g.add(soup);
      const column = new THREE.Mesh(
        new THREE.CylinderGeometry(u.radius, u.radius * 0.7, u.height, 20, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      column.position.y = u.height / 2;
      g.add(column);
      const wisps: THREE.Mesh[] = [];
      for (let k = 0; k < 14; k++) {
        const w = new THREE.Mesh(
          new THREE.TorusGeometry(0.22 + (k % 3) * 0.08, 0.03, 6, 16),
          new THREE.MeshBasicMaterial({ color: 0xffd0a0, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }),
        );
        w.rotation.x = Math.PI / 2;
        w.userData = { seed: k / 14, a: k * 2.4, r: (k % 4) * 0.25 * u.radius, h: u.height };
        g.add(w);
        wisps.push(w);
      }
      scene.add(g);
      return { column, wisps };
    });
    // floating paper lanterns: a glowing box you can stand on, with gold rims and a little tassel
    const lanternColors = [0xd8402a, 0xe0780c, 0xc8286a];
    const lanterns = (d.lanterns ?? []).map((c) =>
      Array.from({ length: c.count }, (_, k) => {
        const g = new THREE.Group();
        const color = lanternColors[k % lanternColors.length];
        block(g, [c.size, 0.5, c.size], mat(color, 0.12), [0, -0.25, 0]);
        block(g, [c.size * 0.9, 0.9, c.size * 0.9], mat(color, 0.3), [0, -0.95, 0]);
        for (const y of [0, -0.5, -1.4]) block(g, [c.size + 0.06, 0.08, c.size + 0.06], mat(0xffd23f, 0.8), [0, y, 0]);
        block(g, [0.08, 0.5, 0.08], mat(0xffd23f, 0.6), [0, -1.7, 0]);
        scene.add(g);
        return g;
      }),
    );
    // fireworks: a rocket with a sparkly trail whooshes up from the canal, then bursts into colored sparks
    const fireworks = (d.fireworks ?? []).map((f, i) => {
      const baseY = f.y - 12;
      const rocket = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 8), mat(0xff3e88, 1.5));
      const trail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.12, 1, 6),
        new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      const flash = new THREE.Mesh(
        new THREE.SphereGeometry(1, 20, 14),
        new THREE.MeshBasicMaterial({ color: NEON[i % NEON.length], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      flash.position.set(f.x, f.y, f.z);
      const sparks: THREE.Mesh[] = [];
      for (let k = 0; k < 26; k++) {
        const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: NEON[(i + k) % NEON.length] }));
        const a = k * 2.4;
        const b = Math.acos(1 - (2 * (k + 0.5)) / 26);
        sp.userData = { dir: [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)] };
        sparks.push(sp);
        scene.add(sp);
      }
      scene.add(rocket, trail, flash);
      return { rocket, trail, sparks, flash, baseY };
    });
    // zip lines: a wire between two poles with glowing flags
    for (const [a, b] of d.ziplines ?? []) {
      const from = new THREE.Vector3(...a);
      const to = new THREE.Vector3(...b);
      const dir = to.clone().sub(from);
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, dir.length(), 6), mat(0xdfe6ee, 0.4));
      wire.position.copy(from).add(to).multiplyScalar(0.5);
      wire.quaternion.setFromUnitVectors(this.up, dir.clone().normalize());
      scene.add(wire);
      for (const [p, h] of [[from, 2.4], [to, 2.4]] as const) {
        const pole = new THREE.Group();
        pole.position.set(p.x + 0.35, p.y - h + 0.3, p.z);
        block(pole, [0.14, h, 0.14], mat(0x6f7896), [0, h / 2, 0]);
        block(pole, [0.5, 0.3, 0.04], mat(0x39ff9c, 1.4), [0.28, h - 0.15, 0]);
        scene.add(pole);
      }
      // little paper flags along the wire
      for (let k = 1; k < 8; k++) {
        const p = from.clone().lerp(to, k / 8);
        block(scene, [0.18, 0.22, 0.02], mat(NEON[k % NEON.length], 1), [p.x, p.y - 0.15, p.z]);
      }
    }
    // buoys: fat red-and-white floats with a blinking light on a little mast
    const buoys = (d.buoys ?? []).map((b) => {
      const g = new THREE.Group();
      const r = b.size / 2;
      for (let k = 0; k < 3; k++) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * (1 - k * 0.08), r * (1 - (k + 1) * 0.08), 0.2, 20), mat(k % 2 ? 0xf4efe6 : 0xe0322b, 0.15));
        ring.position.y = -0.1 - k * 0.2;
        ring.castShadow = true;
        g.add(ring);
      }
      block(g, [0.08, 0.7, 0.08], mat(0x9aa3c0), [0, 0.35, 0]);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(0x39ff9c, 2.5));
      lamp.name = 'lamp';
      lamp.position.y = 0.75;
      g.add(lamp);
      scene.add(g);
      return g;
    });
    // harbour cranes: a lattice tower, a long arm that turns, a cable and a hanging platform
    const cranes = (d.cranes ?? []).map((c) => {
      const tower = new THREE.Group();
      tower.position.set(c.pivot[0], 0, c.pivot[2]);
      const base = -6;
      block(tower, [0.6, c.pivot[1] - base, 0.6], mat(0xffb020, 0.25), [0, (c.pivot[1] + base) / 2, 0]);
      for (let y = base + 1; y < c.pivot[1]; y += 1.2) block(tower, [0.7, 0.08, 0.7], mat(0x15182a), [0, y, 0]);
      scene.add(tower);
      const arm = new THREE.Group();
      arm.position.set(c.pivot[0], c.pivot[1], c.pivot[2]);
      block(arm, [c.arm + 1.5, 0.35, 0.35], mat(0xffb020, 0.25), [c.arm / 2 - 0.4, 0.2, 0]);
      block(arm, [1.2, 0.6, 0.8], mat(0x4a5068), [-1.2, 0.2, 0]);
      block(arm, [0.12, 0.12, 0.12], mat(0xff2e4a, 3), [c.arm + 0.3, 0.45, 0]);
      scene.add(arm);
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), mat(0x9aa3c0));
      scene.add(cable);
      const platform = new THREE.Group();
      block(platform, [c.size, 0.3, c.size], mat(0x6f7896), [0, -0.15, 0]);
      for (const sx of [-1, 1]) block(platform, [0.06, 0.5, c.size], mat(0xffd23f, 0.7), [sx * (c.size / 2 - 0.03), 0.25, 0]);
      scene.add(platform);
      return { arm, cable, platform };
    });
    // rolling waves: a curling wall of water with white foam on top
    const waves = (d.waves ?? []).map((w) =>
      Array.from({ length: w.count }, () => {
        const g = new THREE.Group();
        block(g, [w.width, WAVE_HEIGHT, 0.7], new THREE.MeshStandardMaterial({ color: 0x2a6aa8, roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.85 }), [0, WAVE_HEIGHT / 2, 0]);
        block(g, [w.width, 0.16, 0.5], mat(0xc8dcf0, 0.12), [0, WAVE_HEIGHT, 0.12]);
        g.rotation.y = Math.atan2(w.to[0] - w.from[0], w.to[1] - w.from[1]);
        scene.add(g);
        return g;
      }),
    );
    const swirl = swirlTexture();
    const whirlpools = (d.whirlpools ?? []).map((wp) => {
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(wp.radius, 40),
        new THREE.MeshBasicMaterial({ map: swirl, transparent: true, opacity: 0.7, depthWrite: false }),
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(wp.x, wp.y + 0.03, wp.z);
      const eye = new THREE.Mesh(new THREE.CircleGeometry(WHIRL_EYE, 20), new THREE.MeshBasicMaterial({ color: 0x02040e }));
      eye.rotation.x = -Math.PI / 2;
      eye.position.set(wp.x, wp.y + 0.04, wp.z);
      scene.add(disc, eye);
      return { disc, rings: [] };
    });
    // hidden stones: almost invisible; Cat-Sense makes them glow purple with paw runes
    const hidden = (d.hidden ?? []).map((h) => {
      const g = new THREE.Group();
      g.position.set(h.x, h.top, h.z);
      const stone = new THREE.MeshStandardMaterial({ color: 0x8a7ab8, emissive: 0xb07cff, emissiveIntensity: 0, transparent: true, opacity: 0.04, depthWrite: false });
      const rune = new THREE.MeshStandardMaterial({ color: 0xb07cff, emissive: 0xb07cff, emissiveIntensity: 0, transparent: true, opacity: 0 });
      const s = new THREE.Mesh(new THREE.BoxGeometry(h.size, 0.5, h.size), stone);
      s.position.y = -0.25;
      g.add(s);
      const paw = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), rune);
      paw.rotation.x = -Math.PI / 2;
      paw.position.y = 0.02;
      g.add(paw);
      scene.add(g);
      return { g, mats: [stone, rune] };
    });
    // fake stones look just like the wooden stepping stones; Cat-Sense turns them see-through red with an X
    const fakes = (d.fakes ?? []).map((f) => {
      const g = new THREE.Group();
      g.position.set(f.x, f.top, f.z);
      const top = new THREE.MeshStandardMaterial({ color: 0xa8865e, roughness: 0.85, transparent: true, opacity: 1, emissive: 0xff2244, emissiveIntensity: 0 });
      const s = new THREE.Mesh(new THREE.BoxGeometry(f.size, 0.35, f.size), top);
      s.position.y = -0.175;
      g.add(s);
      const cross = new THREE.MeshBasicMaterial({ color: 0xff2244, transparent: true, opacity: 0 });
      for (const a of [0.785, -0.785]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(f.size * 1.1, 0.05, 0.16), cross);
        bar.rotation.y = a;
        bar.position.y = 0.04;
        g.add(bar);
      }
      scene.add(g);
      return { g, top, cross };
    });
    // leaping river fish: big orange-and-white carp with fins
    const fish = (d.leapingFish ?? []).map(() => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), mat(0xff8a2a, 0.25));
      body.scale.set(0.7, 0.8, 1.6);
      body.castShadow = true;
      g.add(body);
      block(g, [0.05, 0.5, 0.5], mat(0xf4efe6), [0, 0, -0.8]);
      block(g, [0.04, 0.3, 0.4], mat(0xff8a2a), [0, 0.35, 0]);
      for (const sx of [-0.2, 0.2]) block(g, [0.06, 0.08, 0.06], mat(0x14110e), [sx, 0.12, 0.45]);
      scene.add(g);
      return g;
    });
    // currents: pale streaks sliding along the water the way it flows
    const currents = (d.currents ?? []).map((c) =>
      Array.from({ length: 16 }, (_, k) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(1.4, 0.08),
          new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.5, depthWrite: false }),
        );
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = -Math.atan2(c.push[1], c.push[0]);
        m.userData = { seed: (k * 0.618) % 1, lane: ((k * 0.37) % 1) - 0.5 };
        scene.add(m);
        return m;
      }),
    );
    this.v = { movers, bouncers, crumbles, spinners, searchlights, vents, lasers, swings, blinks, belts, gusts, pots, barrels, turntables, presses, updrafts, lanterns, fireworks, buoys, cranes, waves, whirlpools, hidden, fakes, fish, currents };
  }

  /** Draw everything for this moment. Returns where flower pots just landed (for a puff of dust). */
  update(time: number): [number, number, number][] {
    const o = this.obs;
    const landed: [number, number, number][] = [];
    this.v.movers.forEach((g, i) => {
      const b = o.moverBoxes[i];
      g.position.set((b.min[0] + b.max[0]) / 2, b.max[1], (b.min[2] + b.max[2]) / 2);
    });
    this.v.bouncers.forEach((g, i) => {
      const age = o.bounceAge[i];
      const canopy = g.getObjectByName('canopy')!;
      const squash = age < 0.35 ? Math.sin((age / 0.35) * Math.PI) * 0.6 : 0;
      canopy.scale.set(1 + squash * 0.3, 1 - squash, 1 + squash * 0.3);
    });
    this.v.crumbles.forEach((g, i) => {
      const c = o.crumbles[i];
      const shake = c.stood > CRUMBLE_SHAKE && c.drop === 0 ? Math.sin(time * 70) * 0.05 : 0;
      g.visible = c.gone === 0;
      g.position.set(c.data.x + shake, c.box.max[1], c.data.z);
      g.rotation.z = c.drop * 0.15;
    });
    this.v.spinners.forEach((g, i) => (g.getObjectByName('blade')!.rotation.y = -o.spinnerAngle(i)));
    this.v.vents.forEach((v, i) => {
      const s = o.ventState(i);
      (v.steam.material as THREE.MeshBasicMaterial).opacity = s === 1 ? 0.35 + Math.sin(time * 30) * 0.05 : 0;
      v.steam.scale.set(1 + Math.sin(time * 20) * 0.05, 1, 1 + Math.cos(time * 17) * 0.05);
      v.puffs.forEach((p, k) => {
        const base = o.data.vents![i].y;
        const rise = ((time * (s === 1 ? 2.5 : 1) + k * 0.4) % 1.6);
        p.position.y = base + 0.2 + rise * (s === 1 ? 1.6 : 0.4);
        (p.material as THREE.MeshBasicMaterial).opacity = s === 1 ? 0.5 * (1 - rise / 1.6) : s > 0 ? 0.25 * (1 - rise / 1.6) : 0;
        p.scale.setScalar(0.6 + rise * 0.6);
      });
    });
    this.v.lasers.forEach((l, i) => {
      const y = o.data.lasers![i].y + o.laserHeight(i);
      l.beam.position.y = l.glow.position.y = y;
      l.emitters.forEach((e) => (e.position.y = y));
      (l.glow.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(time * 25) * 0.08;
    });
    this.v.swings.forEach((s, i) => (s.arm.rotation.z = o.swingAngle(i)));
    this.v.searchlights.forEach((s, i) => {
      const [cx, cz] = o.searchlightCenter(i);
      const y = o.data.searchlights![i].y;
      s.disc.position.set(cx, y + 0.03, cz);
      const target = new THREE.Vector3(cx, y, cz);
      const mid = target.clone().add(s.lamp).multiplyScalar(0.5);
      s.beam.position.copy(mid);
      s.beam.scale.set(1, s.lamp.distanceTo(target), 1);
      s.beam.quaternion.setFromUnitVectors(this.up, s.lamp.clone().sub(target).normalize());
    });
    this.v.blinks.forEach((b, i) => {
      const s = o.blinkState(i);
      // blinking fast as a warning before it goes out
      b.tile.visible = s === 1 || (s > 0 && Math.floor(time * 10) % 2 === 0);
      b.glow.emissiveIntensity = s === 1 ? 1.6 : 2.4;
      b.ghost.visible = s === 0;
    });
    this.v.belts.forEach((b) => {
      const n = b.chevrons.length / (b.rows.length * 2);
      b.chevrons.forEach((m, j) => {
        const row = b.rows[Math.floor(j / (n * 2))];
        const t = ((m.userData.k as number) + (time * b.speed) / b.len) % 1;
        const a = (t - 0.5) * b.len * 0.92;
        const side = m.userData.side as number;
        // two little bars make one arrow (a "V" pointing the way the belt moves)
        const back = -0.1;
        m.position.set(b.center[0] + b.u[0] * (a + back) + b.perp[0] * (row + side * 0.11), b.center[1], b.center[2] + b.u[1] * (a + back) + b.perp[1] * (row + side * 0.11));
      });
    });
    this.v.gusts.forEach((g, i) => {
      const data = o.data.gusts![i];
      const s = o.gustState(i);
      g.fans.forEach((f) => (f.rotation.z -= s === 1 ? 0.6 : s > 0 ? 0.25 : 0.03));
      const sp = Math.hypot(data.push[0], data.push[1]) || 1;
      const ux = data.push[0] / sp;
      const uz = data.push[1] / sp;
      const alongX = Math.abs(ux) > Math.abs(uz);
      const reach = alongX ? data.w : data.d;
      const span = alongX ? data.d : data.w;
      const place = (m: THREE.Mesh, speed: number, lift: number) => {
        const t = ((m.userData.seed as number) + time * speed) % 1;
        const along = (t - 0.5) * reach;
        const across = ((m.userData.lane as number) - 0.5) * span * 0.9;
        m.position.set(data.x + (alongX ? along * Math.sign(ux) : across), data.y + 0.3 + (m.userData.h as number) * lift + Math.sin(time * 9 + along) * 0.1, data.z + (alongX ? across : along * Math.sign(uz)));
        return t;
      };
      g.streaks.forEach((m) => {
        const t = place(m, 1.6, data.height - 0.6);
        (m.material as THREE.MeshBasicMaterial).opacity = s === 1 ? 0.45 * Math.sin(Math.PI * t) : 0;
      });
      g.leaves.forEach((m) => {
        m.visible = s > 0;
        place(m, s === 1 ? 1.3 : 0.35, s === 1 ? data.height - 0.6 : 0.8);
        m.rotation.set(time * 7 + (m.userData.seed as number) * 9, time * 5, 0);
      });
    });
    this.v.pots.forEach((p, i) => {
      const data = o.data.pots![i];
      const f = o.potFall(i);
      if (p.was > 0.9 && f === 0) landed.push([data.x, data.y, data.z]);
      p.was = f;
      const y = f > 0 ? p.shelfY - (p.shelfY - data.y) * f * f : p.shelfY;
      const x = f > 0 ? data.x : data.x + 0.05;
      p.pot.position.set(x, y, data.z);
      p.pot.rotation.z = f * 2.5;
      // (the pigeon has lots of pots: a new one is on the shelf right after one falls)
      (p.shadow.material as THREE.MeshBasicMaterial).opacity = f > 0 ? 0.25 + f * 0.4 : 0;
      p.shadow.scale.setScalar(f > 0 ? 0.4 + f * 0.6 : 1);
      (p.ring.material as THREE.MeshBasicMaterial).opacity = f > 0 ? 0.4 + f * 0.5 : 0;
      // the pigeon leans over and nudges the pot right before it falls
      const left = (1 - ((((o.time + data.offset) % data.period) + data.period) % data.period) / data.period) * data.period;
      p.pigeon.rotation.z = left < 1.6 && f === 0 ? Math.sin(time * 14) * 0.25 : 0;
    });
    this.v.barrels.forEach((lane, i) => {
      const pts = o.barrelPoints(i);
      const data = o.data.barrels![i];
      const len = Math.hypot(data.to[0] - data.from[0], data.to[1] - data.from[1]);
      lane.forEach((g, k) => {
        const [x, z, t] = pts[k];
        g.position.set(x, data.y, z);
        g.getObjectByName('spin')!.rotation.x = (t * len) / BARREL_RADIUS;
        // grows out of the chute and shrinks away at the far edge
        g.scale.setScalar(Math.min(1, t * 12, (1 - t) * 12));
      });
    });
    this.v.turntables.forEach((g, i) => (g.rotation.y = -o.turntableAngle(i)));
    this.v.presses.forEach((p, i) => {
      const h = o.pressHeight(i);
      const warn = o.pressWarning(i);
      p.head.position.set(warn ? Math.sin(time * 70) * 0.05 : 0, h, 0);
      const top = PRESS_UP + 2.6;
      p.rod.scale.y = Math.max(0.01, top - h - 1.3);
      p.rod.position.y = h + 1.3 + (top - h - 1.3) / 2;
      p.warn.opacity = warn ? 0.35 + Math.sin(time * 30) * 0.25 : h < PRESS_UP ? 0.5 : 0.12;
    });
    this.v.waves.forEach((lane, i) => {
      const w = o.data.waves![i];
      o.wavePoints(i).forEach(([x, z, t], k) => {
        const g = lane[k];
        g.position.set(x, w.y, z);
        // waves rise up as they start and sink as they finish
        g.scale.y = Math.max(0.01, Math.min(1, t * 12, (1 - t) * 12));
      });
    });
    this.v.whirlpools.forEach((wp) => {
      wp.disc.rotation.z = time * 2.2;
      if (o.data.water) wp.disc.position.y = o.waterY() + 0.03;
    });
    this.v.fakes.forEach((f) => {
      const s = this.sense;
      f.top.opacity = 1 - s * 0.6;
      f.top.emissiveIntensity = s * 0.9;
      f.cross.opacity = s;
    });
    this.v.fish.forEach((g, i) => {
      const p = o.fishPoint(i);
      const data = o.data.leapingFish![i];
      g.visible = p.out;
      g.position.set(p.x, p.y, p.z);
      const dx = data.to[0] - data.from[0];
      const dz = data.to[1] - data.from[1];
      // nose up on the way up, nose down on the way down
      const k = Math.min(1, cyclePhase(o.time, data.period, data.offset) * 2);
      g.rotation.set(-(0.5 - k) * 2.2, Math.atan2(dx, dz), 0);
    });
    this.v.currents.forEach((lane, i) => {
      const c = o.data.currents![i];
      const sp = Math.hypot(c.push[0], c.push[1]) || 1;
      const ux = c.push[0] / sp;
      const uz = c.push[1] / sp;
      const reach = Math.abs(ux) > Math.abs(uz) ? c.w : c.d;
      const span = Math.abs(ux) > Math.abs(uz) ? c.d : c.w;
      lane.forEach((m) => {
        const t = ((m.userData.seed as number) + time * 0.35) % 1;
        const along = (t - 0.5) * reach;
        const across = (m.userData.lane as number) * span;
        m.position.set(c.x + ux * along - uz * across, o.waterY() + 0.04, c.z + uz * along + ux * across);
        (m.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.sin(Math.PI * t);
      });
    });
    this.v.hidden.forEach((h, i) => {
      const s = this.sense;
      const [stone, rune] = h.mats;
      stone.opacity = 0.04 + s * 0.75;
      stone.emissiveIntensity = s * 0.6;
      rune.opacity = s;
      rune.emissiveIntensity = s * 2.2;
      h.g.position.y = o.data.hidden![i].top + Math.sin(time * 2 + i) * 0.01;
    });
    this.v.buoys.forEach((g, i) => {
      const b = o.data.buoys![i];
      g.position.set(b.x, o.buoyTop(i), b.z);
      g.rotation.set(Math.sin(time * 1.7 + i) * 0.06, 0, Math.cos(time * 1.3 + i) * 0.06);
      g.getObjectByName('lamp')!.visible = Math.floor(time * 1.5 + i) % 2 === 0;
    });
    this.v.cranes.forEach((c, i) => {
      const data = o.data.cranes![i];
      const [x, y, z] = o.cranePoint(i);
      c.arm.rotation.y = -(data.start + o.time * data.speed);
      c.platform.position.set(x, y, z);
      const len = data.pivot[1] - y;
      c.cable.scale.y = len;
      c.cable.position.set(x, y + len / 2, z);
    });
    this.v.lanterns.forEach((col, i) => {
      const c = o.data.lanterns![i];
      const hs = o.lanternHeights(i);
      col.forEach((g, k) => {
        const t = (hs[k] - c.from) / (c.to - c.from);
        g.position.set(c.x + Math.sin(time * 1.3 + k) * 0.03, hs[k], c.z);
        g.rotation.y = Math.sin(time * 0.8 + k * 2) * 0.15;
        // shrink away near the top: it is drifting off into the sky
        g.scale.setScalar(t > 0.92 ? Math.max(0.05, 1 - (t - 0.92) / 0.08) : 1);
      });
    });
    this.v.fireworks.forEach((fw, i) => {
      const f = o.data.fireworks![i];
      const s = o.fireworkState(i);
      const rising = s > 0 && s < 1;
      fw.rocket.visible = fw.trail.visible = rising;
      if (rising) {
        const y = fw.baseY + (f.y - fw.baseY) * s;
        fw.rocket.position.set(f.x, y, f.z);
        fw.trail.scale.y = 2.5;
        fw.trail.position.set(f.x, y - 1.4, f.z);
      }
      const t = s === 1 ? (cyclePhase(o.time, f.period, f.offset) * f.period - (f.period - FIREWORK_BURST)) / FIREWORK_BURST : -1;
      // sparks fly out and fade a little after the burst
      const after = t >= 0 ? t : (cyclePhase(o.time, f.period, f.offset) * f.period) / FIREWORK_BURST + 1;
      fw.sparks.forEach((sp) => {
        const show = after < 1.8;
        sp.visible = show;
        if (!show) return;
        const dir = sp.userData.dir as number[];
        const r = f.radius * Math.min(1.2, after * 1.4);
        sp.position.set(f.x + dir[0] * r, f.y + dir[1] * r - after * after * 0.6, f.z + dir[2] * r);
      });
      (fw.flash.material as THREE.MeshBasicMaterial).opacity = t >= 0 ? 0.35 * (1 - t) + 0.1 : 0;
      fw.flash.scale.setScalar(f.radius * (t >= 0 ? 0.6 + t * 0.4 : 1));
    });
    this.v.updrafts.forEach((u) => {
      (u.column.material as THREE.MeshBasicMaterial).opacity = 0.09 + Math.sin(time * 3) * 0.03;
      u.wisps.forEach((w) => {
        const d = w.userData as { seed: number; a: number; r: number; h: number };
        const t = (d.seed + time * 0.35) % 1;
        w.position.set(Math.cos(d.a + time) * d.r, t * d.h, Math.sin(d.a + time) * d.r);
        (w.material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.sin(Math.PI * t);
        w.scale.setScalar(0.7 + t * 0.8);
      });
    });
    return landed;
  }
}
