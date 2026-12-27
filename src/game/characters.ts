// Character models in the "toy blocks" style. Each one faces +z and stands with its feet at y = 0.
import * as THREE from 'three';
import { PALETTE, rblock, smat } from './style';

export interface CatModel {
  root: THREE.Group;
  /** Moves up and down while running. */
  body: THREE.Group;
  tail: THREE.Object3D[];
  legs: THREE.Object3D[];
  /** The loose ends of the scarf and headband, which flutter. */
  ribbons: THREE.Object3D[];
  /** The eyelids, for blinking. */
  lids: THREE.Object3D[];
}

function eye(parent: THREE.Object3D, x: number, iris: number): THREE.Object3D {
  const g = new THREE.Group();
  g.position.set(x, 1.38, 0.9);
  parent.add(g);
  rblock(g, [0.24, 0.26, 0.06], smat(0xffffff, 0, 0.3), [0, 0, 0], [0, 0, 0], 0.45);
  rblock(g, [0.17, 0.21, 0.04], smat(iris, 0.9, 0.3), [x > 0 ? -0.015 : 0.015, -0.01, 0.03], [0, 0, 0], 0.45);
  rblock(g, [0.07, 0.15, 0.03], smat(0x0a0a0a, 0, 0.2), [x > 0 ? -0.02 : 0.02, -0.01, 0.05], [0, 0, 0], 0.45);
  rblock(g, [0.05, 0.05, 0.02], smat(0xffffff, 2), [x > 0 ? 0.03 : 0.07, 0.06, 0.07], [0, 0, 0], 0.5);
  const lid = rblock(g, [0.27, 0.28, 0.05], smat(0x353a4f), [0, 0.14, 0.04], [0, 0, 0], 0.45);
  lid.scale.y = 0.01;
  lid.userData.base = 0.14;
  return lid;
}

/** Miko the ninja cat. With ninja = false it is a plain kitten (used for the lost kitten). */
export function makeCat(fur: number = PALETTE.mikoFur, ninja = true): CatModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const f = smat(fur, 0, 0.75);
  const light = smat(ninja ? 0xe8e2f0 : 0xfff1dc, 0, 0.8);
  const pink = smat(0xff8fa3, 0, 0.6);
  const red = smat(PALETTE.scarf, 0.25, 0.55);
  const silver = smat(0xdfe6ee, 0.6, 0.25, 0.8);

  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [[-0.27, 0.42], [0.27, 0.42], [-0.27, -0.38], [0.27, -0.38]]) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.36, z);
    rblock(leg, [0.24, 0.32, 0.24], f, [0, -0.16, 0]);
    rblock(leg, [0.26, 0.1, 0.3], light, [0, -0.31, 0.03]);
    root.add(leg);
    legs.push(leg);
  }

  rblock(body, [0.86, 0.72, 1.3], f, [0, 0.66, 0]);
  rblock(body, [0.6, 0.42, 0.7], light, [0, 0.52, 0.22]);
  rblock(body, [0.86, 0.8, 0.8], f, [0, 1.3, 0.48]);
  for (const sx of [-1, 1]) {
    rblock(body, [0.3, 0.34, 0.14], f, [sx * 0.26, 1.82, 0.42], [0, 0, -sx * 0.25]);
    rblock(body, [0.16, 0.2, 0.05], pink, [sx * 0.26, 1.8, 0.5], [0, 0, -sx * 0.25]);
    for (const wy of [1.14, 1.2]) rblock(body, [0.32, 0.015, 0.015], smat(0xffffff, 0.4), [sx * 0.42, wy, 0.92], [0, sx * 0.25, sx * (wy - 1.17) * 3], 0.5);
  }
  rblock(body, [0.46, 0.28, 0.26], light, [0, 1.12, 0.88]);
  rblock(body, [0.11, 0.08, 0.06], pink, [0, 1.25, 1.02], [0, 0, 0], 0.5);
  const lids = [eye(body, -0.2, ninja ? 0xffd23f : 0x6ad1ff), eye(body, 0.2, ninja ? 0xffd23f : 0x6ad1ff)];

  const ribbons: THREE.Object3D[] = [];
  if (ninja) {
    rblock(body, [0.9, 0.16, 0.84], red, [0, 1.58, 0.48]);
    rblock(body, [0.04, 0.12, 0.12], silver, [0, 1.58, 0.91]);
    for (const [x, r] of [[-0.08, 0.25], [0.08, -0.25]]) {
      const rib = new THREE.Group();
      rib.position.set(x, 1.6, 0.06);
      rblock(rib, [0.11, 0.06, 0.55], red, [0, 0, -0.27]);
      rib.rotation.set(0.35, r, 0);
      body.add(rib);
      ribbons.push(rib);
    }
    rblock(body, [0.8, 0.16, 0.74], red, [0, 0.98, 0.38]);
    const tailScarf = new THREE.Group();
    tailScarf.position.set(0.32, 1.0, 0.1);
    rblock(tailScarf, [0.16, 0.06, 0.6], red, [0, 0, -0.3]);
    tailScarf.rotation.set(0.3, 0.45, -0.4);
    body.add(tailScarf);
    ribbons.push(tailScarf);
    rblock(body, [0.16, 0.16, 0.05], silver, [0, 0.92, 0.77], [0, 0, Math.PI / 4], 0.3);
  }
  const tail: THREE.Object3D[] = [];
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const s = 0.2 - t * 0.05;
    tail.push(rblock(body, [s, s, s], i === 7 ? light : f, [0, 0.62 + t * 1.0, -0.62 - Math.sin(t * 2.4) * 0.38], [0, 0, 0], 0.45));
  }
  return { root, body, tail, legs, ribbons, lids };
}

/** Swing legs and tail, flutter the scarf, blink. speed is 0 (standing) to 1 (running). */
export function animateCat(cat: CatModel, time: number, speed: number, inAir: boolean): void {
  const swing = inAir ? 0.6 : Math.sin(time * 14) * 0.7 * speed;
  cat.legs.forEach((leg, i) => (leg.rotation.x = i % 3 === 0 ? swing : -swing));
  cat.body.position.y = inAir ? 0.05 : Math.abs(Math.sin(time * 14)) * 0.08 * speed;
  cat.body.rotation.x = inAir ? -0.12 : speed * 0.06;
  cat.tail.forEach((seg, i) => (seg.position.x = Math.sin(time * 3 + i * 0.6) * 0.05 * i));
  const flutter = 0.3 + speed * 0.5 + (inAir ? 0.5 : 0);
  cat.ribbons.forEach((r, i) => (r.rotation.x = 0.35 + Math.sin(time * (8 + i) + i) * 0.25 * flutter - speed * 0.25));
  const blink = time % 3.7 < 0.12 ? 1 : 0.01;
  cat.lids.forEach((l) => {
    l.scale.y = blink;
    l.position.y = (l.userData.base as number) - (blink > 0.5 ? 0.13 : 0);
  });
}

/** A Rat Gang lookout with a purple bandana, glowing red eyes, big ears and whiskers. */
export function makeRat(): THREE.Group {
  const r = new THREE.Group();
  const f = smat(0x8a90a8, 0, 0.7);
  const belly = smat(0xc4c8d8, 0, 0.8);
  const pink = smat(0xffa3b5, 0, 0.6);
  const eyeMat = smat(PALETTE.danger, 2.2, 0.3);
  const band = smat(0x6a45e0, 0.5, 0.5);
  rblock(r, [0.62, 0.6, 0.8], f, [0, 0.36, 0]);
  rblock(r, [0.44, 0.4, 0.5], belly, [0, 0.3, 0.16]);
  rblock(r, [0.46, 0.44, 0.52], f, [0, 0.7, 0.36]);
  rblock(r, [0.24, 0.22, 0.24], f, [0, 0.62, 0.68]);
  rblock(r, [0.09, 0.08, 0.06], pink, [0, 0.66, 0.81], [0, 0, 0], 0.5);
  rblock(r, [0.12, 0.08, 0.03], smat(0xffffff), [0, 0.52, 0.79]);
  for (const sx of [-1, 1]) {
    rblock(r, [0.3, 0.3, 0.08], pink, [sx * 0.22, 0.98, 0.26], [0, 0, sx * 0.2], 0.45);
    rblock(r, [0.1, 0.1, 0.05], eyeMat, [sx * 0.11, 0.76, 0.62], [0, 0, 0], 0.5);
    for (const wy of [0.6, 0.66]) rblock(r, [0.3, 0.012, 0.012], smat(0xffffff, 0.3), [sx * 0.24, wy, 0.74], [0, sx * 0.3, 0], 0.5);
    rblock(r, [0.16, 0.18, 0.2], f, [sx * 0.2, 0.09, 0.22]);
    rblock(r, [0.16, 0.18, 0.2], f, [sx * 0.2, 0.09, -0.24]);
  }
  rblock(r, [0.5, 0.11, 0.52], band, [0, 0.86, 0.36]);
  rblock(r, [0.08, 0.05, 0.3], band, [0, 0.86, 0.02], [0.5, 0, 0]);
  for (let i = 0; i < 6; i++) rblock(r, [0.07, 0.07, 0.2], pink, [0, 0.22 + Math.sin(i * 0.6) * 0.12, -0.45 - i * 0.17], [0.2, 0, 0], 0.4);
  r.scale.setScalar(1.35);
  return r;
}

/** A spinning gold coin with a paw print. */
export function makeCoin(): THREE.Object3D {
  const g = new THREE.Group();
  const gold = smat(PALETTE.coin, 0.55, 0.25, 0.9);
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 24), gold);
  edge.rotation.x = Math.PI / 2;
  g.add(edge);
  const paw = smat(0xffe9a0, 1.2, 0.3, 0.5);
  rblock(g, [0.13, 0.11, 0.1], paw, [0, -0.04, 0], [0, 0, 0], 0.5);
  for (const [x, y] of [[-0.09, 0.07], [-0.03, 0.11], [0.03, 0.11], [0.09, 0.07]]) rblock(g, [0.05, 0.05, 0.1], paw, [x, y, 0], [0, 0, 0], 0.5);
  return g;
}
