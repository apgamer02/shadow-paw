// Cartoon characters built from smooth shapes (spheres, capsules, cones, tubes).
// Each one faces +z and stands with its feet at y = 0. Open the game with ?preview to see them up close.
import * as THREE from 'three';
import { PALETTE } from './style';

export interface CatModel {
  root: THREE.Group;
  /** Moves up and down while running. */
  body: THREE.Group;
  /** The tail; it sways. */
  tail: THREE.Object3D[];
  legs: THREE.Object3D[];
  /** The loose ends of the scarf and headband, which flutter. */
  ribbons: THREE.Object3D[];
  /** The eyelids, for blinking. */
  lids: THREE.Object3D[];
}

const mats = new Map<string, THREE.Material>();
/** Soft fur: a velvety edge glow (sheen) catches the moonlight. */
function fur(color: number, sheen = 0x9aa8ff): THREE.MeshPhysicalMaterial {
  const key = `fur:${color}:${sheen}`;
  let m = mats.get(key) as THREE.MeshPhysicalMaterial | undefined;
  if (!m) mats.set(key, (m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.85, sheen: 1, sheenColor: sheen, sheenRoughness: 0.45 })));
  return m;
}
function plain(color: number, glow = 0, roughness = 0.5, metalness = 0): THREE.MeshStandardMaterial {
  const key = `p:${color}:${glow}:${roughness}:${metalness}`;
  let m = mats.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    if (glow) {
      m.emissive = new THREE.Color(color);
      m.emissiveIntensity = glow;
    }
    mats.set(key, m);
  }
  return m;
}

const SPHERE = new THREE.SphereGeometry(1, 28, 20);
const SMALL_SPHERE = new THREE.SphereGeometry(1, 14, 10);

function ball(parent: THREE.Object3D, material: THREE.Material, pos: [number, number, number], scale: [number, number, number], rot: [number, number, number] = [0, 0, 0], small = false): THREE.Mesh {
  const m = new THREE.Mesh(small ? SMALL_SPHERE : SPHERE, material);
  m.position.set(...pos);
  m.scale.set(...scale);
  m.rotation.set(...rot);
  m.castShadow = !small;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function capsule(parent: THREE.Object3D, material: THREE.Material, radius: number, length: number, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0]): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, 16), material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function tube(parent: THREE.Object3D, material: THREE.Material, points: [number, number, number][], radius: number): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 10, false), material);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/** A flat ribbon that flutters (scarf and headband ends). */
function ribbon(parent: THREE.Object3D, material: THREE.Material, pos: [number, number, number], rot: [number, number, number], length: number, width: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(...pos);
  g.rotation.set(...rot);
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width * 0.35, -length);
  shape.lineTo(0, -length * 0.85);
  shape.lineTo(-width * 0.35, -length);
  shape.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), material);
  m.rotation.x = Math.PI / 2;
  m.castShadow = true;
  g.add(m);
  parent.add(g);
  return g;
}

function catEye(parent: THREE.Object3D, side: number, iris: number, lidColor: THREE.Material): THREE.Object3D {
  const g = new THREE.Group();
  g.position.set(side * 0.19, 1.39, 0.635);
  g.rotation.set(0, side * 0.42, side * -0.1);
  parent.add(g);
  ball(g, plain(0xffffff, 0, 0.25), [0, 0, 0], [0.13, 0.16, 0.08]);
  ball(g, plain(iris, 0.7, 0.25), [0, -0.005, 0.045], [0.105, 0.135, 0.05]);
  ball(g, plain(0x07070c, 0, 0.15), [0, -0.005, 0.08], [0.04, 0.1, 0.03]);
  ball(g, plain(0xffffff, 2.5), [side * -0.03, 0.06, 0.1], [0.028, 0.028, 0.015], [0, 0, 0], true);
  ball(g, plain(0xffffff, 1.5), [side * 0.035, -0.05, 0.1], [0.014, 0.014, 0.01], [0, 0, 0], true);
  const lid = ball(g, lidColor, [0, 0.03, 0.02], [0.14, 0.17, 0.09]);
  lid.scale.y = 0.001;
  lid.userData.full = 0.17;
  return lid;
}

/** Miko the ninja cat. With ninja = false it is a plain kitten (used for the lost kitten). */
export function makeCat(furColor: number = 0x3a3f57, ninja = true): CatModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const coat = fur(furColor, ninja ? 0x8e9cff : 0xffd2a0);
  const cream = fur(ninja ? 0xf2eee8 : 0xfff3e0, 0xffffff);
  const pink = plain(0xff8fa8, 0, 0.55);
  const red = new THREE.MeshPhysicalMaterial({ color: PALETTE.scarf, roughness: 0.6, sheen: 1, sheenColor: 0xff8080, emissive: PALETTE.scarf, emissiveIntensity: 0.12 });

  // legs with white paws
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [[-0.2, 0.3], [0.2, 0.3], [-0.2, -0.32], [0.2, -0.32]]) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.42, z);
    capsule(leg, coat, 0.1, 0.22, [0, -0.15, 0]);
    ball(leg, cream, [0, -0.33, 0.04], [0.12, 0.08, 0.14]);
    root.add(leg);
    legs.push(leg);
  }

  // body and chest
  capsule(body, coat, 0.32, 0.55, [0, 0.66, -0.02], [Math.PI / 2, 0, 0]);
  ball(body, cream, [0, 0.66, 0.28], [0.24, 0.26, 0.18]);

  // head
  ball(body, coat, [0, 1.38, 0.3], [0.48, 0.42, 0.42]);
  ball(body, coat, [-0.3, 1.24, 0.34], [0.2, 0.17, 0.2]);
  ball(body, coat, [0.3, 1.24, 0.34], [0.2, 0.17, 0.2]);
  ball(body, cream, [-0.1, 1.22, 0.62], [0.13, 0.1, 0.1]);
  ball(body, cream, [0.1, 1.22, 0.62], [0.13, 0.1, 0.1]);
  ball(body, cream, [0, 1.17, 0.6], [0.09, 0.07, 0.08]);
  ball(body, pink, [0, 1.29, 0.7], [0.045, 0.032, 0.03], [0, 0, 0], true);
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(side * 0.27, 1.7, 0.26);
    ear.rotation.set(-0.1, 0, side * -0.32);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 20), coat);
    outer.scale.z = 0.55;
    outer.castShadow = true;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 16), pink);
    inner.scale.z = 0.3;
    inner.position.set(0, -0.03, 0.05);
    ear.add(outer, inner);
    body.add(ear);
    // whiskers
    for (const [dy, tilt] of [[0.02, 0.08], [-0.03, -0.06]]) {
      const wsk = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.003, 0.36, 4), plain(0xffffff, 0.3, 0.4));
      wsk.position.set(side * 0.3, 1.22 + dy, 0.6);
      wsk.rotation.set(0, side * 0.35, Math.PI / 2 + side * tilt);
      body.add(wsk);
    }
  }
  const lids = [catEye(body, -1, ninja ? 0xffd23f : 0x58c8ff, coat), catEye(body, 1, ninja ? 0xffd23f : 0x58c8ff, coat)];

  const ribbons: THREE.Object3D[] = [];
  if (ninja) {
    // headband with a silver plate, and two tails
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.05, 10, 36), red);
    band.position.set(0, 1.6, 0.29);
    band.rotation.set(Math.PI / 2 - 0.15, 0, 0);
    band.scale.set(1.06, 0.95, 1);
    band.castShadow = true;
    body.add(band);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.03), plain(0xdfe6ee, 0.4, 0.2, 0.9));
    plate.position.set(0, 1.64, 0.68);
    plate.rotation.x = -0.35;
    body.add(plate);
    ribbons.push(ribbon(body, red, [0.05, 1.58, -0.13], [0.6, 0.25, 0], 0.5, 0.1));
    ribbons.push(ribbon(body, red, [-0.05, 1.56, -0.13], [0.8, -0.25, 0], 0.42, 0.09));
    // scarf around the neck, with a silver paw badge and a flowing end
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 10, 28), red);
    scarf.position.set(0, 1.0, 0.22);
    scarf.rotation.set(Math.PI / 2 + 0.25, 0, 0);
    scarf.castShadow = true;
    body.add(scarf);
    ball(body, plain(0xdfe6ee, 0.6, 0.2, 0.9), [0, 0.93, 0.53], [0.07, 0.07, 0.025]);
    ribbons.push(ribbon(body, red, [0.18, 1.02, -0.02], [0.5, 0.5, -0.3], 0.55, 0.15));
  }

  // tail: a curved tube with a cream tip
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.72, -0.55);
  tube(tailGroup, coat, [[0, 0, 0], [0, 0.15, -0.25], [0.05, 0.55, -0.4], [0.02, 0.85, -0.25], [-0.05, 0.95, -0.05]], 0.075);
  ball(tailGroup, cream, [-0.05, 0.95, -0.05], [0.085, 0.085, 0.085]);
  body.add(tailGroup);

  return { root, body, tail: [tailGroup], legs, ribbons, lids };
}

/** Swing legs, sway the tail, flutter the scarf, blink. speed is 0 (standing) to 1 (running). */
export function animateCat(cat: CatModel, time: number, speed: number, inAir: boolean): void {
  const swing = inAir ? 0.7 : Math.sin(time * 14) * 0.75 * speed;
  cat.legs.forEach((leg, i) => (leg.rotation.x = i === 0 || i === 3 ? swing : -swing));
  cat.body.position.y = inAir ? 0.04 : Math.abs(Math.sin(time * 14)) * 0.07 * speed;
  cat.body.rotation.x = inAir ? -0.1 : speed * 0.05;
  for (const t of cat.tail) {
    t.rotation.z = Math.sin(time * 2.6) * 0.25;
    t.rotation.x = -speed * 0.5 - (inAir ? 0.3 : 0);
  }
  const flutter = 0.25 + speed * 0.5 + (inAir ? 0.5 : 0);
  cat.ribbons.forEach((r, i) => (r.rotation.x = 0.55 + i * 0.1 + Math.sin(time * (9 + i * 1.7) + i) * 0.22 * flutter + speed * 0.45));
  const blink = time % 3.4 < 0.13;
  for (const lid of cat.lids) lid.scale.y = blink ? (lid.userData.full as number) : 0.001;
}

/** A Rat Gang lookout: a chubby gray rat with a purple bandana, glowing red eyes, round ears and a long tail. */
export function makeRat(): THREE.Group {
  const r = new THREE.Group();
  const coat = fur(0x8a8fa8, 0xd0c8ff);
  const belly = fur(0xd6d2e0, 0xffffff);
  const pink = plain(0xffa0b4, 0, 0.5);
  const band = new THREE.MeshPhysicalMaterial({ color: 0x6a45e0, roughness: 0.6, sheen: 1, sheenColor: 0xb090ff });
  ball(r, coat, [0, 0.4, 0], [0.34, 0.36, 0.42]);
  ball(r, belly, [0, 0.36, 0.2], [0.24, 0.26, 0.24]);
  ball(r, coat, [0, 0.76, 0.24], [0.26, 0.24, 0.27]);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 18), coat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.72, 0.58);
  snout.castShadow = true;
  r.add(snout);
  ball(r, pink, [0, 0.73, 0.76], [0.05, 0.045, 0.045], [0, 0, 0], true);
  ball(r, plain(0xffffff, 0, 0.3), [0, 0.63, 0.66], [0.05, 0.03, 0.02], [0, 0, 0], true);
  for (const side of [-1, 1]) {
    const ear = ball(r, coat, [side * 0.2, 1.0, 0.18], [0.15, 0.15, 0.04], [0, side * 0.3, 0]);
    ear.castShadow = true;
    ball(r, pink, [side * 0.2, 1.0, 0.2], [0.1, 0.1, 0.02], [0, side * 0.3, 0]);
    ball(r, plain(PALETTE.danger, 2.6, 0.2), [side * 0.1, 0.84, 0.47], [0.045, 0.05, 0.03], [0, 0, 0], true);
    ball(r, plain(0xffffff, 3), [side * 0.11, 0.86, 0.5], [0.012, 0.012, 0.01], [0, 0, 0], true);
    for (const dy of [0, -0.035]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.002, 0.3, 4), plain(0xffffff, 0.3));
      w.position.set(side * 0.17, 0.7 + dy, 0.66);
      w.rotation.set(0, side * 0.45, Math.PI / 2);
      r.add(w);
    }
    ball(r, coat, [side * 0.2, 0.09, 0.18], [0.1, 0.08, 0.14]);
    ball(r, coat, [side * 0.2, 0.09, -0.2], [0.11, 0.09, 0.15]);
    ball(r, pink, [side * 0.2, 0.46, 0.38], [0.06, 0.06, 0.06], [0, 0, 0], true);
  }
  const bandana = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 28), band);
  bandana.position.set(0, 0.9, 0.24);
  bandana.rotation.set(Math.PI / 2 - 0.2, 0, 0);
  bandana.castShadow = true;
  r.add(bandana);
  ribbon(r, band, [0, 0.92, 0.02], [0.9, 0, 0], 0.28, 0.1);
  tube(r, pink, [[0, 0.3, -0.38], [0, 0.18, -0.7], [0.15, 0.1, -1.0], [0.05, 0.25, -1.25]], 0.03);
  r.scale.setScalar(1.3);
  return r;
}

/** A spinning gold coin with a paw print. */
export function makeCoin(): THREE.Object3D {
  const g = new THREE.Group();
  const gold = plain(PALETTE.coin, 0.5, 0.22, 0.95);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 32), gold);
  disc.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 8, 32), plain(0xffe08a, 0.8, 0.2, 1));
  g.add(disc, rim);
  const paw = plain(0xfff2b8, 1.4, 0.3, 0.4);
  ball(g, paw, [0, -0.04, 0.04], [0.075, 0.06, 0.02], [0, 0, 0], true);
  ball(g, paw, [0, -0.04, -0.04], [0.075, 0.06, 0.02], [0, 0, 0], true);
  for (const [x, y] of [[-0.09, 0.05], [-0.033, 0.1], [0.033, 0.1], [0.09, 0.05]]) {
    ball(g, paw, [x, y, 0.04], [0.03, 0.035, 0.02], [0, 0, 0], true);
    ball(g, paw, [x, y, -0.04], [0.03, 0.035, 0.02], [0, 0, 0], true);
  }
  return g;
}
