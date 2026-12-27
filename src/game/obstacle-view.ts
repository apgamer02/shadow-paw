// 3D models for the rooftop obstacles. The rules live in obstacles.ts; this file only draws them.
import * as THREE from 'three';
import { BLADE_HEIGHT, CRUMBLE_SHAKE, type Obstacles } from './obstacles';
import { PALETTE, block, mat } from './style';

interface Views {
  movers: THREE.Group[];
  bouncers: THREE.Group[];
  crumbles: THREE.Group[];
  spinners: THREE.Group[];
  searchlights: { disc: THREE.Mesh; beam: THREE.Mesh; lamp: THREE.Vector3 }[];
}

function stripes(parent: THREE.Object3D, w: number, d: number, y: number, a: number, b: number): void {
  const n = Math.max(3, Math.round(w / 0.3));
  for (let i = 0; i < n; i++) block(parent, [w / n, 0.12, d], mat(i % 2 ? a : b, i % 2 ? 0 : 0.25), [-w / 2 + (i + 0.5) * (w / n), y, 0]);
}

export class ObstacleView {
  private v: Views;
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
    this.v = { movers, bouncers, crumbles, spinners, searchlights };
  }

  update(time: number): void {
    const o = this.obs;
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
  }
}
