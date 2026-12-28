// Cartoon characters built from smooth shapes (spheres, capsules, cones, tubes).
// Each one faces +z and stands with its feet at y = 0. Open the game with ?preview to see them up close.
import * as THREE from 'three';
import { PALETTE, rblock } from './style';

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

/** A Rat Gang lookout: a lean, hunched street rat with a bandit mask, narrow glowing eyes, sharp teeth and claws. */
export function makeRat(): THREE.Group {
  const r = new THREE.Group();
  const coat = fur(0x4b4e5e, 0x8a8ac8);
  const belly = fur(0x6d7082, 0xb0b0d0);
  const skin = plain(0x9a6a78, 0, 0.55);
  const mask = new THREE.MeshPhysicalMaterial({ color: 0x3a2470, roughness: 0.6, sheen: 1, sheenColor: 0x9070ff });
  const eyeGlow = plain(0xff1424, 1.6, 0.2);
  const bone = plain(0xf2e6b8, 0, 0.35);
  const dark = plain(0x111118, 0, 0.5);

  // hunched, lean body leaning forward
  const torso = capsule(r, coat, 0.2, 0.42, [0, 0.62, 0.02], [Math.PI / 2 - 0.55, 0, 0]);
  torso.scale.set(0.9, 1, 1);
  ball(r, belly, [0, 0.58, 0.16], [0.14, 0.2, 0.12], [-0.5, 0, 0]);
  ball(r, coat, [0, 0.84, -0.02], [0.19, 0.16, 0.2]); // hunched shoulders
  // spiky fur on the back
  for (let i = 0; i < 5; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), coat);
    spike.position.set((i % 2 ? 0.05 : -0.05), 0.98 - i * 0.07, -0.16 - i * 0.08);
    spike.rotation.x = -0.7 - i * 0.1;
    r.add(spike);
  }
  // head: long, low and pointy
  const head = new THREE.Group();
  head.position.set(0, 0.92, 0.3);
  head.rotation.x = 0.15;
  r.add(head);
  ball(head, coat, [0, 0, 0], [0.19, 0.16, 0.22]);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 18), coat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.04, 0.3);
  snout.castShadow = true;
  head.add(snout);
  ball(head, dark, [0, -0.04, 0.47], [0.035, 0.03, 0.03], [0, 0, 0], true);
  for (const side of [-1, 1]) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.08, 6), bone);
    tooth.rotation.x = Math.PI;
    tooth.position.set(side * 0.022, -0.12, 0.38);
    head.add(tooth);
    // narrow glowing eyes under an angry brow, inside the bandit mask
    ball(head, eyeGlow, [side * 0.09, 0.03, 0.2], [0.06, 0.028, 0.04], [0, side * 0.3, side * 0.35], true);
    ball(head, plain(0xffffff, 3), [side * 0.08, 0.04, 0.235], [0.012, 0.008, 0.006], [0, 0, 0], true);
    capsule(head, dark, 0.02, 0.11, [side * 0.09, 0.08, 0.2], [0, 0, Math.PI / 2 - side * 0.5]);
    // ears: one torn
    const ear = ball(head, skin, [side * 0.14, 0.16, -0.04], [0.09, side > 0 ? 0.07 : 0.1, 0.025], [0.2, side * 0.4, side * 0.3]);
    ear.castShadow = true;
    // whiskers
    for (const dy of [0, -0.03]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.002, 0.32, 4), plain(0xb8b8c8));
      w.position.set(side * 0.14, -0.04 + dy, 0.38);
      w.rotation.set(0, side * 0.5, Math.PI / 2 + side * 0.1);
      head.add(w);
    }
    // thin arms with claws, held up ready to grab
    const arm = new THREE.Group();
    arm.position.set(side * 0.16, 0.66, 0.24);
    arm.rotation.set(-1.0, 0, side * -0.3);
    capsule(arm, coat, 0.045, 0.2, [0, -0.14, 0]);
    for (const k of [-1, 0, 1]) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.07, 5), bone);
      claw.position.set(k * 0.025, -0.3, 0.02);
      claw.rotation.x = Math.PI;
      arm.add(claw);
    }
    r.add(arm);
    // bent back legs and long feet
    const leg = new THREE.Group();
    leg.position.set(side * 0.13, 0.42, -0.1);
    capsule(leg, coat, 0.075, 0.2, [0, -0.17, 0]);
    ball(leg, skin, [0, -0.37, 0.07], [0.06, 0.04, 0.13]);
    r.add(leg);
  }
  // bandit mask across the eyes, with ragged tails
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 26), mask);
  band.position.set(0, 1.0, 0.3);
  band.rotation.set(Math.PI / 2 - 0.15, 0, 0);
  band.scale.set(1.08, 1.25, 1);
  r.add(band);
  ribbon(r, mask, [0, 1.02, 0.12], [1.0, 0.2, 0], 0.3, 0.07);
  ribbon(r, mask, [0, 1.0, 0.12], [1.2, -0.25, 0], 0.24, 0.06);
  // scar across one eye
  const scar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.11, 0.01), plain(0xd8b8c0));
  scar.position.set(0.085, 0.99, 0.49);
  scar.rotation.z = 0.5;
  r.add(scar);
  // long thin tail
  tube(r, skin, [[0, 0.42, -0.3], [0, 0.22, -0.6], [0.2, 0.12, -0.95], [0.05, 0.3, -1.3], [-0.15, 0.25, -1.5]], 0.022);
  r.scale.setScalar(1.35);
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

export interface DogModel {
  root: THREE.Group;
  /** Tilts forward when angry or charging. */
  body: THREE.Group;
  head: THREE.Group;
  legs: THREE.Object3D[];
  tail: THREE.Object3D;
  brows: THREE.Object3D[];
  ears: THREE.Object3D[];
  /** His own fur material, tinted red when he is angry. */
  coat: THREE.MeshPhysicalMaterial;
  /** Eye color: dark when calm, glowing red when angry. */
  iris: THREE.MeshStandardMaterial;
  tongue: THREE.Object3D;
  /** Where steam puffs out when he is angry (in the head's space). */
  nose: THREE.Vector3;
}

/** Brutus the Guard Dog: a big grumpy bulldog with a spiked collar. */
export function makeDog(): DogModel {
  const root = new THREE.Group();
  const bodyG = new THREE.Group();
  root.add(bodyG);
  const coat = new THREE.MeshPhysicalMaterial({ color: 0x9a6a44, roughness: 0.85, sheen: 1, sheenColor: 0xffd0a0, sheenRoughness: 0.45, emissive: 0xff2010, emissiveIntensity: 0 });
  const light = fur(0xe8d2b4, 0xffffff);
  const dark = plain(0x1a1210, 0, 0.4);
  const iris = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.2, emissive: 0xff1010, emissiveIntensity: 0 });
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [[-0.42, 0.42], [0.42, 0.42], [-0.42, -0.45], [0.42, -0.45]]) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.55, z);
    capsule(leg, coat, 0.17, 0.3, [0, -0.25, 0]);
    ball(leg, light, [0, -0.5, 0.06], [0.2, 0.11, 0.24]);
    root.add(leg);
    legs.push(leg);
  }
  ball(bodyG, coat, [0, 0.9, -0.05], [0.72, 0.6, 0.85]);
  ball(bodyG, light, [0, 0.8, 0.5], [0.5, 0.46, 0.35]);
  const head = new THREE.Group();
  head.position.set(0, 1.25, 0.72);
  bodyG.add(head);
  ball(head, coat, [0, 0, 0], [0.52, 0.45, 0.45]);
  ball(head, light, [-0.2, -0.17, 0.3], [0.24, 0.2, 0.2]);
  ball(head, light, [0.2, -0.17, 0.3], [0.24, 0.2, 0.2]);
  ball(head, light, [0, -0.3, 0.27], [0.28, 0.14, 0.18]);
  ball(head, dark, [0, -0.02, 0.45], [0.13, 0.09, 0.08]);
  for (const side of [-1, 1]) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 8), plain(0xffffff, 0, 0.3));
    tooth.position.set(side * 0.14, -0.2, 0.42);
    head.add(tooth);
    ball(head, plain(0xffffff, 0, 0.3), [side * 0.2, 0.13, 0.37], [0.085, 0.07, 0.05]);
    ball(head, iris, [side * 0.2, 0.12, 0.415], [0.04, 0.045, 0.02], [0, 0, 0], true);
    const brow = capsule(head, dark, 0.03, 0.14, [side * 0.2, 0.24, 0.4], [0, 0, Math.PI / 2 + side * 0.45]);
    brow.userData.side = side;
    const ear = ball(head, fur(0x6a4630), [side * 0.46, 0.12, -0.02], [0.13, 0.26, 0.08], [0, 0, side * 0.5]);
    ear.castShadow = true;
    ear.userData.side = side;
    ear.userData.ear = true;
  }
  const brows = head.children.filter((c) => c.userData.side !== undefined && !c.userData.ear);
  const ears = head.children.filter((c) => c.userData.ear);
  const tongue = ball(head, plain(0xff6f8a, 0, 0.4), [0.06, -0.38, 0.36], [0.08, 0.13, 0.04], [0.3, 0, 0]);
  tongue.visible = false;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 10, 30), plain(0xc0283a, 0, 0.5));
  collar.position.set(0, 1.05, 0.45);
  collar.rotation.x = Math.PI / 2 + 0.5;
  bodyG.add(collar);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), plain(0xdfe6ee, 0.2, 0.2, 0.9));
    spike.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
    spike.rotation.set(0, 0, -Math.PI / 2);
    spike.lookAt(Math.cos(a) * 2, 0, Math.sin(a) * 2);
    spike.rotateX(Math.PI / 2);
    const holder = new THREE.Group();
    holder.position.copy(collar.position);
    holder.rotation.copy(collar.rotation);
    holder.rotateX(-Math.PI / 2);
    holder.add(spike);
    bodyG.add(holder);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 1.15, -0.85);
  capsule(tail, coat, 0.08, 0.16, [0, 0.1, 0], [0.5, 0, 0]);
  bodyG.add(tail);
  root.scale.setScalar(1.15);
  return { root, body: bodyG, head, legs, tail, brows, ears, coat, iris, tongue, nose: new THREE.Vector3(0, -0.02, 0.5) };
}

/** The stolen Shadow Paw scroll: a glowing rolled-up paper with a red ribbon. */
export function makeScroll(): THREE.Group {
  const g = new THREE.Group();
  const paper = plain(0xfff1cf, 0.8, 0.6);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 20), paper);
  roll.rotation.z = Math.PI / 2;
  g.add(roll);
  for (const x of [-0.38, 0.38]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 12), plain(0x8a5a2a, 0, 0.4));
    knob.rotation.z = Math.PI / 2;
    knob.position.x = x;
    g.add(knob);
  }
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.03, 8, 20), plain(PALETTE.scarf, 0.5, 0.5));
  band.rotation.y = Math.PI / 2;
  g.add(band);
  return g;
}

export interface SqueaksModel {
  root: THREE.Group;
  /** Bobs and shakes (panic). */
  body: THREE.Group;
  head: THREE.Group;
  /** The arm holding the slingshot; it pulls back before a throw. */
  slingArm: THREE.Group;
  /** The other arm, waving the white flag when he gives up. */
  flagArm: THREE.Group;
  flag: THREE.Object3D;
  ears: THREE.Object3D[];
  tail: THREE.Object3D;
  /** His fur, flashes when hit. */
  coat: THREE.MeshPhysicalMaterial;
  /** Goggle lenses: glow cyan normally, red when frantic. */
  lens: THREE.MeshStandardMaterial;
  /** Wide scared eyes, shown while he panics. */
  scared: THREE.Object3D[];
  /** Sly half-closed eyes, shown the rest of the time. */
  sly: THREE.Object3D[];
}

/** Squeaks the Rat Scout: a skinny, quick rat with flying goggles, a green scout bandana and a slingshot. */
export function makeSqueaks(): SqueaksModel {
  const root = new THREE.Group();
  const bodyG = new THREE.Group();
  root.add(bodyG);
  const coat = new THREE.MeshPhysicalMaterial({ color: 0x8a7a68, roughness: 0.85, sheen: 1, sheenColor: 0xd8c8b0, sheenRoughness: 0.45, emissive: 0xffffff, emissiveIntensity: 0 });
  const belly = fur(0xc8b8a0, 0xffffff);
  const pink = plain(0xe89aa8, 0, 0.5);
  const dark = plain(0x14110e, 0, 0.4);
  const bandana = new THREE.MeshPhysicalMaterial({ color: 0x2f8a4a, roughness: 0.6, sheen: 1, sheenColor: 0x9affb0 });
  const brass = plain(0xc89a40, 0, 0.3, 0.9);
  const lens = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x6fe0ff, emissiveIntensity: 1.2, roughness: 0.1 });
  const wood = plain(0x7a4e2a, 0, 0.6);

  // skinny body, standing up on two legs like a scout on lookout
  capsule(bodyG, coat, 0.17, 0.32, [0, 0.62, 0]);
  ball(bodyG, belly, [0, 0.58, 0.1], [0.13, 0.2, 0.09]);
  // little backpack full of acorns
  ball(bodyG, plain(0x6a4a2a, 0, 0.7), [0, 0.68, -0.18], [0.15, 0.18, 0.1]);
  for (const [x, y] of [[-0.06, 0.86], [0.06, 0.88], [0, 0.9]]) ball(bodyG, plain(0x9a5a22, 0, 0.5), [x, y, -0.2], [0.05, 0.06, 0.05], [0, 0, 0], true);
  // green scout bandana around the neck, with a knot and flapping ends
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 24), bandana);
  scarf.position.set(0, 0.86, 0);
  scarf.rotation.x = Math.PI / 2;
  bodyG.add(scarf);
  ribbon(bodyG, bandana, [0, 0.86, -0.13], [0.9, 0.3, 0], 0.22, 0.08);
  ribbon(bodyG, bandana, [0, 0.86, -0.13], [1.1, -0.3, 0], 0.18, 0.07);

  // head: round with a long pointy snout
  const head = new THREE.Group();
  head.position.set(0, 1.05, 0.04);
  bodyG.add(head);
  ball(head, coat, [0, 0, 0], [0.18, 0.16, 0.18]);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 18), coat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.04, 0.24);
  snout.castShadow = true;
  head.add(snout);
  ball(head, pink, [0, -0.04, 0.4], [0.035, 0.03, 0.03], [0, 0, 0], true);
  // two big buck teeth
  for (const side of [-1, 1]) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.015), plain(0xfff8e8, 0, 0.3));
    tooth.position.set(side * 0.017, -0.11, 0.32);
    head.add(tooth);
  }
  const ears: THREE.Object3D[] = [];
  const scared: THREE.Object3D[] = [];
  const sly: THREE.Object3D[] = [];
  for (const side of [-1, 1]) {
    // big round ears
    const ear = new THREE.Group();
    ear.position.set(side * 0.15, 0.13, -0.02);
    ear.rotation.z = side * -0.4;
    ball(ear, coat, [0, 0.07, 0], [0.1, 0.1, 0.03]);
    ball(ear, pink, [0, 0.07, 0.012], [0.075, 0.075, 0.02], [0, 0, 0], true);
    head.add(ear);
    ears.push(ear);
    // sly yellow eyes, half closed
    const s = ball(head, plain(0xffd23a, 1.2, 0.2), [side * 0.08, 0.03, 0.15], [0.045, 0.025, 0.03], [0, side * 0.3, side * -0.25], true);
    sly.push(s);
    // wide scared eyes
    const w = new THREE.Group();
    w.position.set(side * 0.08, 0.04, 0.15);
    ball(w, plain(0xffffff, 0, 0.2), [0, 0, 0], [0.06, 0.07, 0.04], [0, 0, 0], true);
    ball(w, dark, [0, 0, 0.03], [0.022, 0.026, 0.015], [0, 0, 0], true);
    w.visible = false;
    head.add(w);
    scared.push(w);
    // whiskers
    for (const dy of [0, -0.03]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.002, 0.3, 4), plain(0xe8e0d0));
      wh.position.set(side * 0.12, -0.04 + dy, 0.33);
      wh.rotation.set(0, side * 0.5, Math.PI / 2 + side * 0.1);
      head.add(wh);
    }
  }
  // flying goggles pushed up on the forehead, with glowing lenses
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 18), brass);
    rim.position.set(side * 0.065, 0.13, 0.12);
    rim.rotation.x = -0.5;
    head.add(rim);
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.045, 18), lens);
    l.position.set(side * 0.065, 0.135, 0.128);
    l.rotation.x = -0.5;
    head.add(l);
  }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 6, 28), plain(0x3a2a1a, 0, 0.6));
  strap.position.set(0, 0.1, 0);
  strap.rotation.x = Math.PI / 2 - 0.4;
  head.add(strap);

  // legs with big feet
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.09, 0.36, 0);
    capsule(leg, coat, 0.055, 0.18, [0, -0.15, 0]);
    ball(leg, pink, [0, -0.33, 0.06], [0.05, 0.03, 0.11]);
    bodyG.add(leg);
  }
  // right arm with a slingshot
  const slingArm = new THREE.Group();
  slingArm.position.set(0.17, 0.82, 0.04);
  slingArm.rotation.set(-1.2, 0, -0.2);
  capsule(slingArm, coat, 0.04, 0.2, [0, -0.13, 0]);
  const fork = new THREE.Group();
  fork.position.set(0, -0.3, 0);
  sblockish(fork, wood, [0.025, 0.14, 0.025], [0, -0.05, 0]);
  sblockish(fork, wood, [0.02, 0.1, 0.02], [-0.035, -0.15, 0], 0.4);
  sblockish(fork, wood, [0.02, 0.1, 0.02], [0.035, -0.15, 0], -0.4);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 12, Math.PI), plain(0xc0283a, 0, 0.5));
  band.position.set(0, -0.2, 0);
  band.rotation.z = Math.PI;
  fork.add(band);
  slingArm.add(fork);
  bodyG.add(slingArm);
  // left arm, holds a little white flag (only when he gives up)
  const flagArm = new THREE.Group();
  flagArm.position.set(-0.17, 0.82, 0.04);
  flagArm.rotation.set(-0.3, 0, 0.3);
  capsule(flagArm, coat, 0.04, 0.2, [0, -0.13, 0]);
  const flag = new THREE.Group();
  flag.position.set(0, -0.28, 0);
  sblockish(flag, wood, [0.015, 0.6, 0.015], [0, -0.25, 0]);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25, side: THREE.DoubleSide }));
  cloth.position.set(0.14, -0.5, 0);
  flag.add(cloth);
  flag.visible = false;
  flagArm.add(flag);
  bodyG.add(flagArm);
  // long curly tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.42, -0.12);
  tube(tail, pink, [[0, 0, 0], [0, -0.1, -0.25], [0.15, 0, -0.5], [0.05, 0.25, -0.65], [-0.1, 0.3, -0.55]], 0.02);
  bodyG.add(tail);
  root.scale.setScalar(1.5);
  return { root, body: bodyG, head, slingArm, flagArm, flag, ears, tail, coat, lens, scared, sly };
}

function sblockish(parent: THREE.Object3D, material: THREE.Material, size: [number, number, number], pos: [number, number, number], rotZ = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  m.position.set(...pos);
  m.rotation.z = rotZ;
  m.castShadow = true;
  parent.add(m);
  return m;
}

/** An acorn Squeaks flings with his slingshot. */
export function makeAcorn(): THREE.Group {
  const g = new THREE.Group();
  ball(g, plain(0xa8642a, 0.15, 0.4), [0, 0, 0], [0.16, 0.19, 0.16]);
  ball(g, plain(0x5a3a1e, 0, 0.9), [0, 0.11, 0], [0.18, 0.09, 0.18]);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.08, 6), plain(0x5a3a1e));
  stem.position.y = 0.2;
  g.add(stem);
  return g;
}

export interface TwinModel {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  /** Both arms: raised to push a wheel, waving when cornered. */
  arms: THREE.Group[];
  coat: THREE.MeshPhysicalMaterial;
  scared: THREE.Object3D[];
  sly: THREE.Object3D[];
  tail: THREE.Object3D;
  /** A slice of cheese they hold out once they give up (to share). */
  slice: THREE.Object3D;
}

/**
 * Cheddar and Brie, the Cheese Twins: chubby market rats with a cheese-wedge hat and an apron.
 * Cheddar wears orange, Brie wears cream. Same shape, so you can tell they are twins.
 */
export function makeCheeseTwin(kind: 'cheddar' | 'brie'): TwinModel {
  const cheddar = kind === 'cheddar';
  const root = new THREE.Group();
  const bodyG = new THREE.Group();
  root.add(bodyG);
  const coat = new THREE.MeshPhysicalMaterial({ color: cheddar ? 0x8a6f5a : 0x9a9088, roughness: 0.85, sheen: 1, sheenColor: 0xe8d8c0, sheenRoughness: 0.45, emissive: 0xffffff, emissiveIntensity: 0 });
  const pink = plain(0xe89aa8, 0, 0.5);
  const dark = plain(0x14110e, 0, 0.4);
  const cheese = plain(cheddar ? 0xffa21f : 0xfff0c0, 0.25, 0.5);
  const apron = new THREE.MeshPhysicalMaterial({ color: cheddar ? 0xe8731c : 0xf4ecd8, roughness: 0.7, sheen: 1, sheenColor: 0xffffff });
  // round chubby body
  ball(bodyG, coat, [0, 0.6, 0], [0.3, 0.34, 0.28]);
  ball(bodyG, apron, [0, 0.55, 0.12], [0.24, 0.27, 0.18]);
  ball(bodyG, plain(0xffffff, 0, 0.5), [0, 0.62, 0.29], [0.06, 0.05, 0.02], [0, 0, 0], true);
  const head = new THREE.Group();
  head.position.set(0, 1.0, 0.05);
  bodyG.add(head);
  ball(head, coat, [0, 0, 0], [0.2, 0.18, 0.2]);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 18), coat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.05, 0.24);
  snout.castShadow = true;
  head.add(snout);
  ball(head, pink, [0, -0.05, 0.39], [0.04, 0.035, 0.035], [0, 0, 0], true);
  const scared: THREE.Object3D[] = [];
  const sly: THREE.Object3D[] = [];
  for (const side of [-1, 1]) {
    const ear = ball(head, pink, [side * 0.17, 0.14, -0.02], [0.1, 0.1, 0.03], [0, 0, side * -0.4]);
    ear.castShadow = true;
    sly.push(ball(head, plain(0xffd23a, 1.2, 0.2), [side * 0.085, 0.04, 0.16], [0.045, 0.026, 0.03], [0, side * 0.3, side * -0.25], true));
    const w = new THREE.Group();
    w.position.set(side * 0.085, 0.05, 0.16);
    ball(w, plain(0xffffff, 0, 0.2), [0, 0, 0], [0.06, 0.07, 0.04], [0, 0, 0], true);
    ball(w, dark, [0, 0, 0.03], [0.022, 0.026, 0.015], [0, 0, 0], true);
    w.visible = false;
    head.add(w);
    scared.push(w);
    for (const dy of [0, -0.03]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.002, 0.3, 4), plain(0xe8e0d0));
      wh.position.set(side * 0.12, -0.05 + dy, 0.32);
      wh.rotation.set(0, side * 0.5, Math.PI / 2 + side * 0.1);
      head.add(wh);
    }
  }
  // cheese-wedge hat with holes
  const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 3, 1), cheese);
  wedge.position.set(0, 0.2, -0.02);
  wedge.rotation.y = Math.PI / 6;
  wedge.castShadow = true;
  head.add(wedge);
  for (const [x, z] of [[0.08, 0.06], [-0.07, -0.05], [0.02, -0.12]]) ball(head, plain(cheddar ? 0xc8700a : 0xd8c890), [x, 0.285, z], [0.035, 0.012, 0.035], [0, 0, 0], true);
  // arms
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.27, 0.78, 0.04);
    arm.rotation.set(-0.4, 0, side * -0.3);
    capsule(arm, coat, 0.05, 0.18, [0, -0.13, 0]);
    ball(arm, pink, [0, -0.28, 0], [0.05, 0.05, 0.05], [0, 0, 0], true);
    bodyG.add(arm);
    arms.push(arm);
    const leg = new THREE.Group();
    leg.position.set(side * 0.13, 0.3, 0);
    capsule(leg, coat, 0.07, 0.12, [0, -0.13, 0]);
    ball(leg, pink, [0, -0.28, 0.06], [0.07, 0.035, 0.12]);
    bodyG.add(leg);
  }
  // a slice of cheese to share (only shown once they give up)
  const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 3, 1), cheese);
  slice.position.set(0, -0.32, 0.06);
  slice.rotation.x = Math.PI / 2;
  slice.visible = false;
  arms[1].add(slice);
  const tail = new THREE.Group();
  tail.position.set(0, 0.4, -0.25);
  tube(tail, pink, [[0, 0, 0], [0, -0.1, -0.25], [0.15, 0, -0.5], [0.05, 0.25, -0.6]], 0.022);
  bodyG.add(tail);
  root.scale.setScalar(1.55);
  return { root, body: bodyG, head, arms, coat, scared, sly, tail, slice };
}

/** A giant wheel of cheese that rolls on its edge. */
export function makeCheeseWheel(radius: number): THREE.Group {
  const g = new THREE.Group();
  const spin = new THREE.Group();
  spin.name = 'spin';
  spin.position.y = radius;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, radius * 0.8, 24), plain(0xffc93c, 0.3, 0.55));
  body.rotation.z = Math.PI / 2;
  body.castShadow = true;
  spin.add(body);
  for (const x of [-1, 1]) {
    const rind = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.92, radius * 0.08, 8, 24), plain(0xe8861c, 0, 0.6));
    rind.rotation.y = Math.PI / 2;
    rind.position.x = x * radius * 0.4;
    spin.add(rind);
  }
  // holes, so you can see it roll
  for (const [y, z] of [[0.4, 0.2], [-0.3, 0.35], [0.1, -0.45], [-0.45, -0.2]]) ball(spin, plain(0xd89a20), [radius * 0.41, y * radius, z * radius], [0.02, 0.1 * radius, 0.1 * radius], [0, 0, 0], true);
  g.add(spin);
  return g;
}

/** A stinky blue cheese ball (it is only smelly, not dangerous). */
export function makeStinkyCheese(): THREE.Group {
  const g = new THREE.Group();
  ball(g, plain(0xbfe6a0, 0.5, 0.6), [0, 0, 0], [0.22, 0.2, 0.22]);
  for (const [x, y, z] of [[0.1, 0.08, 0.15], [-0.12, -0.05, 0.14], [0.05, -0.1, -0.16]]) ball(g, plain(0x4a7ab0, 0.3), [x, y, z], [0.05, 0.05, 0.05], [0, 0, 0], true);
  // wavy stink lines
  for (let k = 0; k < 3; k++) {
    const line = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 4, 10, Math.PI), plain(0x9adf5a, 1.2));
    line.position.set((k - 1) * 0.12, 0.32 + k * 0.05, 0);
    line.rotation.z = Math.PI / 2;
    g.add(line);
  }
  return g;
}

/** A glowing yarn hook: a ring on a little lantern, hanging in the air. */
export function makeYarnHook(): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 10, 28), plain(0xff7ad8, 2.2, 0.3));
  ring.name = 'ring';
  g.add(ring);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), plain(0xffd0f0, 2.5, 0.3));
  lamp.position.y = 0.55;
  g.add(lamp);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 3, 6), plain(0x9aa3c0));
  line.position.y = 2.1;
  g.add(line);
  return g;
}

/** A glowing gear with chunky teeth. Spins in the robot's side and pops out when it overheats. */
export function makeGear(): THREE.Group {
  const g = new THREE.Group();
  const spin = new THREE.Group();
  spin.name = 'spin';
  const gold = plain(0xffb52e, 0.9, 0.35, 0.6);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 20), gold);
  disc.rotation.x = Math.PI / 2;
  spin.add(disc);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), gold);
    tooth.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0);
    tooth.rotation.z = a;
    spin.add(tooth);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 12), plain(0x5a3a10, 0, 0.4, 0.5));
  hub.rotation.x = Math.PI / 2;
  spin.add(hub);
  g.add(spin);
  return g;
}

export interface RobotModel {
  root: THREE.Group;
  /** Wobbles and leans. */
  body: THREE.Group;
  legs: THREE.Group[];
  arms: THREE.Group[];
  /** Holes in the body where the gears sit (one group per gear, facing out). */
  sockets: THREE.Group[];
  gears: THREE.Group[];
  /** The visor eyes; they glow red when it winds up. */
  eyes: THREE.MeshStandardMaterial;
  /** The cheese shell, flashes when a gear comes out. */
  shell: THREE.MeshStandardMaterial;
  pilot: TwinModel;
}

/** Big Cheese's giant robot: a chunky cheese-block body with holes, stompy legs, big fists, a glass dome on top
 *  with Big Cheese inside, and glowing gears around its middle. About 3.8 tall. */
export function makeCheeseRobot(gearCount: number, gearOut: number, gearHeight: number): RobotModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const shell = new THREE.MeshStandardMaterial({ color: 0xffc23a, roughness: 0.55, emissive: 0xffffff, emissiveIntensity: 0 });
  const rind = plain(0xe0841a, 0, 0.6);
  const metal = plain(0x7d86a6, 0, 0.35, 0.7);
  const darkMetal = plain(0x3a3f57, 0, 0.4, 0.6);
  const holes = plain(0xc8881a, 0, 0.7);
  // legs
  const legs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.62, 1.25, 0);
    rblock(leg, [0.55, 1.0, 0.6], metal, [0, -0.5, 0]);
    rblock(leg, [0.85, 0.32, 1.05], darkMetal, [0, -1.08, 0.12]);
    root.add(leg);
    legs.push(leg);
  }
  // the cheese block body
  rblock(body, [2.3, 1.6, 1.9], shell, [0, 2.05, 0], [0, 0, 0], 0.18);
  rblock(body, [2.36, 0.22, 1.96], rind, [0, 1.3, 0], [0, 0, 0], 0.4);
  for (const [x, y, z] of [[0.6, 2.4, 0.96], [-0.5, 1.8, 0.96], [0.1, 2.6, 0.96], [-0.75, 2.5, 0.96], [0.75, 1.75, 0.96], [1.16, 2.2, 0.3], [-1.16, 1.9, -0.4]] as const) {
    const h = ball(body, holes, [x, y, z], [0.16, 0.16, 0.05], [0, Math.abs(x) > 1.1 ? Math.PI / 2 : 0, 0], true);
    h.castShadow = false;
  }
  // visor eyes
  const eyes = new THREE.MeshStandardMaterial({ color: 0x39ff9c, emissive: 0x39ff9c, emissiveIntensity: 2.2 });
  rblock(body, [1.4, 0.3, 0.12], darkMetal, [0, 2.45, 0.95]);
  for (const x of [-0.35, 0.35]) rblock(body, [0.34, 0.14, 0.08], eyes, [x, 2.45, 1.02]);
  // big arms with fists
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 1.3, 2.5, 0);
    rblock(arm, [0.4, 0.9, 0.4], metal, [side * 0.12, -0.45, 0]);
    rblock(arm, [0.62, 0.55, 0.62], shell, [side * 0.12, -1.05, 0.05]);
    body.add(arm);
    arms.push(arm);
  }
  // glass dome with Big Cheese inside
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.28, roughness: 0.05, transmission: 0.3, depthWrite: false }),
  );
  dome.position.y = 2.85;
  body.add(dome);
  rblock(body, [1.5, 0.12, 1.5], darkMetal, [0, 2.87, 0]);
  const pilot = makeBigCheese();
  pilot.root.position.set(0, 2.9, 0);
  pilot.root.scale.setScalar(1.05);
  body.add(pilot.root);
  // gear sockets around the middle (the gear models are separate, so they can fly off)
  const sockets: THREE.Group[] = [];
  const gears: THREE.Group[] = [];
  for (let k = 0; k < gearCount; k++) {
    const s = new THREE.Group();
    const a = (k / gearCount) * Math.PI * 2 + Math.PI / gearCount;
    s.position.set(Math.sin(a) * gearOut, gearHeight, Math.cos(a) * gearOut);
    s.rotation.y = a;
    root.add(s);
    sockets.push(s);
    const gear = makeGear();
    gear.scale.setScalar(0.9);
    gears.push(gear);
  }
  root.traverse((o) => (o.castShadow = o instanceof THREE.Mesh && o !== dome));
  return { root, body, legs, arms, sockets, gears, eyes, shell, pilot };
}

/** Big Cheese: the chubby boss of the market rats, with a little gold crown. Built like the Cheese Twins. */
export function makeBigCheese(): TwinModel {
  const m = makeCheeseTwin('cheddar');
  m.coat.color.set(0x6f5a4a);
  const crown = new THREE.Group();
  const gold = plain(0xffd23a, 0.8, 0.3, 0.7);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 12, 1, true), gold);
  crown.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), gold);
    spike.position.set(Math.cos(a) * 0.14, 0.08, Math.sin(a) * 0.14);
    crown.add(spike);
  }
  crown.position.set(0, 0.36, -0.02);
  m.head.add(crown);
  return m;
}

/** Miko's Glide Cape: a red cloth with a silver paw, folded on her back, spread wide while gliding. */
export function makeCape(): THREE.Group {
  const g = new THREE.Group();
  const cloth = new THREE.MeshPhysicalMaterial({ color: PALETTE.scarf, roughness: 0.6, sheen: 1, sheenColor: 0xff8080, side: THREE.DoubleSide, emissive: PALETTE.scarf, emissiveIntensity: 0.15 });
  const shape = new THREE.Shape();
  shape.moveTo(-0.15, 0);
  shape.lineTo(0.15, 0);
  shape.lineTo(0.85, -0.9);
  shape.quadraticCurveTo(0, -0.7, -0.85, -0.9);
  shape.lineTo(-0.15, 0);
  const sheet = new THREE.Mesh(new THREE.ShapeGeometry(shape), cloth);
  sheet.name = 'sheet';
  sheet.castShadow = true;
  g.add(sheet);
  const paw = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), plain(0xdfe6ee, 0.8, 0.2, 0.9));
  paw.position.set(0, -0.45, 0.01);
  sheet.add(paw);
  return g;
}

export interface GullModel {
  root: THREE.Group;
  body: THREE.Group;
  wings: THREE.Group[];
  /** Feathers glow white for a moment when he is tagged. */
  coat: THREE.MeshStandardMaterial;
  /** Swirly dizzy eyes (shown when tagged) and normal proud eyes. */
  dizzy: THREE.Object3D[];
  proud: THREE.Object3D[];
}

/** Captain Gull: a big, proud seagull with a little blue captain's hat, orange beak and grey wings. Faces +z. */
export function makeGull(): GullModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const coat = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0 });
  const grey = plain(0x8a93a8, 0, 0.6);
  const orange = plain(0xffa21f, 0.2, 0.4);
  const navy = plain(0x1f2f6a, 0, 0.5);
  ball(body, coat, [0, 0, 0], [0.45, 0.4, 0.7]);
  ball(body, coat, [0, 0.35, 0.55], [0.3, 0.3, 0.3]);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 12), orange);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.3, 0.98);
  body.add(beak);
  ball(body, plain(0xff4a3a), [0, 0.24, 0.86], [0.05, 0.04, 0.04], [0, 0, 0], true);
  const dizzy: THREE.Object3D[] = [];
  const proud: THREE.Object3D[] = [];
  for (const side of [-1, 1]) {
    proud.push(ball(body, plain(0x14110e), [side * 0.16, 0.45, 0.78], [0.05, 0.035, 0.03], [0, 0, side * 0.3], true));
    const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 12), plain(0x14110e));
    swirl.position.set(side * 0.16, 0.45, 0.81);
    swirl.visible = false;
    body.add(swirl);
    dizzy.push(swirl);
  }
  // captain's hat
  const hat = new THREE.Group();
  hat.position.set(0, 0.66, 0.5);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 16), navy);
  hat.add(crown);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 16, 1, false, 0, Math.PI), plain(0x14110e));
  brim.position.set(0, -0.06, 0.1);
  brim.rotation.y = -Math.PI / 2;
  hat.add(brim);
  ball(hat, plain(0xffd23a, 0.8, 0.3, 0.7), [0, 0.02, 0.2], [0.05, 0.05, 0.02], [0, 0, 0], true);
  body.add(hat);
  // wings
  const wings: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(side * 0.35, 0.1, 0);
    const shape = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.6), grey);
    shape.position.x = side * 0.75;
    shape.castShadow = true;
    w.add(shape);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.4), plain(0x2a2f3e));
    tip.position.x = side * 1.55;
    w.add(tip);
    body.add(w);
    wings.push(w);
  }
  // tail and feet
  ball(body, grey, [0, 0.02, -0.72], [0.3, 0.08, 0.3]);
  for (const side of [-1, 1]) ball(body, orange, [side * 0.14, -0.38, 0.05], [0.08, 0.04, 0.14], [0, 0, 0], true);
  root.scale.setScalar(1.3);
  return { root, body, wings, coat, dizzy, proud };
}

/** A smelly fish the gull drops (silver, with a tail). */
export function makeFish(): THREE.Group {
  const g = new THREE.Group();
  ball(g, plain(0xa8c0d8, 0.3, 0.3, 0.6), [0, 0, 0], [0.12, 0.16, 0.35]);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.25, 4), plain(0x7890a8));
  tail.rotation.x = -Math.PI / 2;
  tail.position.z = -0.4;
  g.add(tail);
  g.scale.setScalar(1.4);
  return g;
}

export interface ShipModel {
  root: THREE.Group;
  /** Rocks side to side. */
  hull: THREE.Group;
  cannons: THREE.Group[];
  /** A yellow cork shown in each cannon once it is corked. */
  corks: THREE.Object3D[];
  captain: THREE.Group;
  flag: THREE.Mesh;
}

/** The Rat Gang's ship: a chunky wooden hull, a deck with cheese cannons, a mast with a patched sail and a cheese flag,
 *  and the Rat Captain in a pirate hat at the back. Long side along x, deck on top at y = deckHeight. */
export function makeRatShip(length: number, width: number, deckHeight: number, cannonsAt: number[]): ShipModel {
  const root = new THREE.Group();
  const hull = new THREE.Group();
  root.add(hull);
  const wood = plain(0x6a3e22, 0, 0.8);
  const dark = plain(0x3a2414, 0, 0.8);
  const trim = plain(0xffd23a, 0.5, 0.4, 0.5);
  rblock(hull, [length, deckHeight + 1.2, width], wood, [0, (deckHeight - 1.2) / 2, 0], [0, 0, 0], 0.12);
  rblock(hull, [1.6, deckHeight + 0.6, width * 0.8], wood, [length / 2 + 0.6, deckHeight / 2 - 0.2, 0], [0, 0, 0], 0.2);
  rblock(hull, [length + 0.1, 0.18, width + 0.1], trim, [0, deckHeight - 0.2, 0]);
  for (const side of [-1, 1]) rblock(hull, [length, 0.35, 0.18], dark, [0, deckHeight + 0.17, side * (width / 2 - 0.05)]);
  // portholes with warm light
  for (let k = -2; k <= 2; k++) for (const side of [-1, 1]) ball(hull, plain(0xffd27a, 1.6), [k * 1.6, deckHeight * 0.45, side * (width / 2 + 0.01)], [0.16, 0.16, 0.04], [0, 0, 0], true);
  // cabin at the back
  rblock(hull, [2, 1.3, width * 0.8], dark, [-length / 2 + 1.1, deckHeight + 0.65, 0]);
  // mast, sail and a cheese flag
  rblock(hull, [0.22, 6, 0.22], dark, [0.6, deckHeight + 3, 0]);
  const sail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3, 3.2), plain(0xe8dcc0, 0, 0.9));
  sail.position.set(0.75, deckHeight + 3.6, 0);
  hull.add(sail);
  ball(hull, plain(0xc8a878), [0.79, deckHeight + 3.2, 0.7], [0.02, 0.4, 0.5], [0, 0, 0], true);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 1), plain(0x15182a));
  flag.position.set(0.6, deckHeight + 6.3, 0.5);
  hull.add(flag);
  const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 3), plain(0xffc23a, 0.6));
  wedge.rotation.z = Math.PI / 2;
  wedge.position.set(0.63, deckHeight + 6.3, 0.5);
  hull.add(wedge);
  // cheese cannons
  const cannons: THREE.Group[] = [];
  const corks: THREE.Object3D[] = [];
  for (const at of cannonsAt) {
    const c = new THREE.Group();
    c.position.set(at, deckHeight, 0);
    rblock(c, [0.7, 0.35, 0.7], dark, [0, 0.18, 0]);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.1, 14), plain(0x2a2f3e, 0, 0.35, 0.7));
    barrel.rotation.x = Math.PI / 2 - 0.5;
    barrel.position.set(0, 0.55, 0.15);
    c.add(barrel);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.25, 12), plain(0xffc23a, 0.5));
    cork.rotation.x = Math.PI / 2 - 0.5;
    cork.position.set(0, 0.8, 0.62);
    cork.visible = false;
    c.add(cork);
    corks.push(cork);
    hull.add(c);
    cannons.push(c);
  }
  // the Rat Captain with a pirate hat, at the back
  const captain = new THREE.Group();
  const rat = makeRat();
  captain.add(rat);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.3, 3), plain(0x15182a));
  hat.position.set(0, 1.35, 0.05);
  hat.rotation.y = Math.PI / 6;
  captain.add(hat);
  ball(captain, plain(0xffffff, 0.5), [0, 1.35, 0.25], [0.06, 0.06, 0.02], [0, 0, 0], true);
  captain.position.set(-length / 2 + 1.1, deckHeight + 1.3, 0);
  hull.add(captain);
  return { root, hull, cannons, corks, captain, flag };
}
