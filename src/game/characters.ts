// Blocky character models. Each one faces +z and stands with its feet at y = 0.
import * as THREE from 'three';
import { PALETTE, block, mat } from './style';

export interface CatModel {
  root: THREE.Group;
  /** Moves up and down while running. */
  body: THREE.Group;
  tail: THREE.Mesh[];
  legs: THREE.Mesh[];
}

/** Miko the ninja cat. With ninja = false it is a plain kitten (used for the lost kitten). */
export function makeCat(fur: number = PALETTE.mikoFur, ninja = true): CatModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const f = mat(fur);
  const white = mat(0xf4efe6);
  const pink = mat(0xff8fa3);
  const red = mat(PALETTE.scarf, 0.35);
  const eye = mat(PALETTE.eye, 1.6);
  const black = mat(0x111111);

  const legs = [
    [-0.28, 0.42],
    [0.28, 0.42],
    [-0.28, -0.4],
    [0.28, -0.4],
  ].map(([x, z]) => block(root, [0.25, 0.36, 0.25], f, [x, 0.18, z]));

  block(body, [0.9, 0.76, 1.35], f, [0, 0.62, 0]);
  block(body, [0.82, 0.82, 0.82], f, [0, 1.28, 0.5]);
  block(body, [0.28, 0.34, 0.16], f, [-0.25, 1.82, 0.46], [0, 0, 0.25]);
  block(body, [0.28, 0.34, 0.16], f, [0.25, 1.82, 0.46], [0, 0, -0.25]);
  block(body, [0.14, 0.18, 0.04], pink, [-0.25, 1.8, 0.55], [0, 0, 0.25]);
  block(body, [0.14, 0.18, 0.04], pink, [0.25, 1.8, 0.55], [0, 0, -0.25]);
  block(body, [0.48, 0.3, 0.28], white, [0, 1.12, 0.92]);
  block(body, [0.1, 0.08, 0.06], pink, [0, 1.25, 1.07]);
  for (const x of [-0.19, 0.19]) {
    block(body, [0.18, 0.18, 0.06], eye, [x, 1.36, 0.92]);
    block(body, [0.05, 0.12, 0.04], black, [x, 1.36, 0.96]);
  }
  if (ninja) {
    block(body, [0.9, 0.15, 0.86], red, [0, 1.56, 0.5]);
    block(body, [0.1, 0.07, 0.5], red, [-0.1, 1.6, -0.1], [0.5, 0.3, 0.2]);
    block(body, [0.1, 0.07, 0.5], red, [0.1, 1.52, -0.12], [0.9, -0.3, -0.1]);
    block(body, [0.78, 0.14, 0.72], red, [0, 0.95, 0.38]);
    block(body, [0.14, 0.05, 0.55], red, [0.3, 1.0, -0.05], [0.4, 0.5, -0.5]);
    block(body, [0.12, 0.12, 0.04], mat(0xdfe6ee, 0.8), [0, 0.9, 0.75]);
  }
  const tail: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    tail.push(block(body, [0.2, 0.2, 0.2], f, [0, 0.6 + t * 0.9, -0.62 - Math.sin(t * 2.2) * 0.35]));
  }
  return { root, body, tail, legs };
}

/** Swing legs and tail. speed is 0 (standing) to 1 (running). */
export function animateCat(cat: CatModel, time: number, speed: number, inAir: boolean): void {
  const swing = inAir ? 0.5 : Math.sin(time * 14) * 0.6 * speed;
  cat.legs.forEach((leg, i) => (leg.rotation.x = i % 3 === 0 ? swing : -swing));
  cat.body.position.y = inAir ? 0.05 : Math.abs(Math.sin(time * 14)) * 0.08 * speed;
  cat.tail.forEach((seg, i) => (seg.position.x = Math.sin(time * 3 + i * 0.6) * 0.06 * i));
}

/** A Rat Gang lookout with a purple bandana and glowing red eyes. */
export function makeRat(): THREE.Group {
  const r = new THREE.Group();
  const f = mat(PALETTE.ratFur);
  const pink = mat(0xffa3b5);
  const eye = mat(PALETTE.danger, 2);
  block(r, [0.6, 0.6, 0.78], f, [0, 0.34, 0]);
  block(r, [0.44, 0.44, 0.52], f, [0, 0.66, 0.34]);
  block(r, [0.26, 0.26, 0.08], pink, [-0.2, 0.92, 0.26]);
  block(r, [0.26, 0.26, 0.08], pink, [0.2, 0.92, 0.26]);
  block(r, [0.09, 0.09, 0.05], eye, [-0.1, 0.72, 0.6]);
  block(r, [0.09, 0.09, 0.05], eye, [0.1, 0.72, 0.6]);
  block(r, [0.5, 0.1, 0.5], mat(0x5a3dbf, 0.6), [0, 0.8, 0.32]);
  block(r, [0.06, 0.06, 0.9], pink, [0, 0.25, -0.8], [0.35, 0, 0]);
  r.scale.setScalar(1.35);
  return r;
}

/** A spinning coin. */
export function makeCoin(): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.1), mat(PALETTE.coin, 1.2));
  m.castShadow = true;
  return m;
}
