// Builds the 3D world for a mission from its data.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { missionBoxes, roofProps, roofUnder, type Mission, type Roof } from '../data/levels/types';
import type { Box } from './physics';
import { makeCat, makeCoin, makeRat, type CatModel } from './characters';
import { PALETTE, block, mat } from './style';

export interface GuardActor {
  mesh: THREE.Group;
  ring: THREE.Mesh;
  from: THREE.Vector3;
  to: THREE.Vector3;
  speed: number;
  /** 0..1 position along the patrol */
  t: number;
  dir: 1 | -1;
  /** Seconds left being dizzy after Miko jumped on its head. */
  dizzy: number;
  /** Spinning stars shown while dizzy. */
  stars: THREE.Group;
  /** A "!" shown when Miko is close. */
  alert: THREE.Sprite;
  /** Chased away for the rest of the mission. */
  gone: boolean;
  /** Seconds into the "running home" animation. */
  leaving: number;
}

export interface World {
  boxes: Box[];
  coins: THREE.Mesh[];
  guards: GuardActor[];
  kitten: CatModel;
  sky: THREE.Color;
  sun: THREE.DirectionalLight;
}

/** Small seeded random number generator, so the city looks the same every time. */
export function seeded(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A box that never moves. All of these are merged into a few big meshes so the game draws faster. */
function sblock(parent: THREE.Object3D, size: [number, number, number], material: THREE.Material, pos: [number, number, number], cast = false): THREE.Mesh {
  const m = block(parent, size, material, pos);
  m.userData.static = true;
  m.castShadow = cast;
  m.receiveShadow = cast || pos[1] > -6;
  return m;
}

/** Merge all static boxes that share a material and shadow setting into one mesh. */
function batchStatic(scene: THREE.Scene): void {
  const groups = new Map<string, { material: THREE.Material; cast: boolean; receive: boolean; geos: THREE.BufferGeometry[] }>();
  for (const o of [...scene.children]) {
    if (!(o instanceof THREE.Mesh) || !o.userData.static) continue;
    o.updateMatrix();
    const material = o.material as THREE.Material;
    const key = `${material.uuid}:${o.castShadow}:${o.receiveShadow}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { material, cast: o.castShadow, receive: o.receiveShadow, geos: [] }));
    g.geos.push(o.geometry.clone().applyMatrix4(o.matrix));
    scene.remove(o);
  }
  for (const g of groups.values()) {
    const merged = new THREE.Mesh(mergeGeometries(g.geos), g.material);
    merged.castShadow = g.cast;
    merged.receiveShadow = g.receive;
    scene.add(merged);
  }
}

function makeAlert(): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 32, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(0.9, 0.9, 1);
  s.visible = false;
  return s;
}

function makeStars(): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    block(g, [0.18, 0.18, 0.18], mat(0xffe066, 2), [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [0.6, 0.6, 0]);
  }
  g.visible = false;
  return g;
}

interface WindowSet {
  lit: THREE.Matrix4[];
  off: THREE.Matrix4[];
}

function addWindows(set: WindowSet, rnd: () => number, cx: number, top: number, cz: number, w: number, d: number, floors: number): void {
  const m = new THREE.Matrix4();
  const faces: [number, number, number, number][] = [
    // [normal x, normal z, face width, offset]
    [0, 1, w, d / 2],
    [1, 0, d, w / 2],
    [-1, 0, d, w / 2],
  ];
  for (const [nx, nz, fw, off] of faces) {
    for (let f = 0; f < floors; f++) {
      const y = top - 1.1 - f * 1.4;
      for (let u = -fw / 2 + 0.6; u < fw / 2 - 0.3; u += 0.85) {
        const px = cx + nx * (off + 0.01) + (nz !== 0 ? u : 0);
        const pz = cz + nz * (off + 0.01) + (nx !== 0 ? u : 0);
        m.makeRotationY(Math.atan2(nx, nz)).setPosition(px, y, pz);
        (rnd() < 0.45 ? set.lit : set.off).push(m.clone());
      }
    }
  }
}

function addDecor(scene: THREE.Scene, roof: Roof, rnd: () => number): void {
  for (const prop of roofProps(roof)) {
    const [cx, cy, cz] = prop.center;
    if (prop.kind === 'chimney') {
      sblock(scene, prop.size, mat(PALETTE.ledge), prop.center, true);
      sblock(scene, [prop.size[0] + 0.14, 0.14, prop.size[2] + 0.14], mat(PALETTE.roof), [cx, cy + prop.size[1] / 2 - 0.05, cz], true);
    } else {
      const legTop = cy - prop.size[1] / 2;
      for (const [lx, lz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]])
        sblock(scene, [0.12, legTop - roof.top, 0.12], mat(0x6b5a4a), [cx + lx, roof.top + (legTop - roof.top) / 2, cz + lz], true);
      sblock(scene, prop.size, mat(0x7a5a48), prop.center, true);
      sblock(scene, [prop.size[0] + 0.2, 0.3, prop.size[2] + 0.2], mat(0x5a3f33), [cx, cy + prop.size[1] / 2 + 0.15, cz], true);
    }
  }
  for (const kind of roof.decor ?? []) {
    const x = roof.x - roof.w / 2 + 0.9;
    const z = roof.z - roof.d / 2 + 0.9;
    if (kind === 'antenna') sblock(scene, [0.08, 2.2, 0.08], mat(0x8890b0), [x, roof.top + 1.1, z], true);
    if (kind === 'neonSign') {
      const col = PALETTE.neon[Math.floor(rnd() * PALETTE.neon.length)];
      sblock(scene, [2.2, 0.6, 0.12], mat(col, 2), [roof.x, roof.top - 1.2, roof.z + roof.d / 2 + 0.1]);
      const light = new THREE.PointLight(col, 14, 8);
      light.position.set(roof.x, roof.top - 1.2, roof.z + roof.d / 2 + 1.2);
      scene.add(light);
    }
  }
}

export function buildWorld(scene: THREE.Scene, mission: Mission): World {
  const rnd = seeded(7);
  const sky = new THREE.Color(PALETTE.sky);
  scene.background = sky;
  scene.fog = new THREE.Fog(PALETTE.fog, 30, 90);

  scene.add(new THREE.HemisphereLight(0x6d7bc8, 0x1a1430, 0.8));
  const sun = new THREE.DirectionalLight(0xa9c2ff, 1.6);
  sun.position.set(6, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 60 });
  scene.add(sun, sun.target);

  // moon and stars
  const moon = new THREE.Mesh(new THREE.BoxGeometry(7, 7, 7), new THREE.MeshBasicMaterial({ color: 0xfff1b8, fog: false }));
  moon.position.set(-25, 30, -110);
  moon.rotation.set(0.3, 0.6, 0.2);
  scene.add(moon);
  const stars: number[] = [];
  for (let i = 0; i < 700; i++) stars.push((rnd() - 0.5) * 300, 10 + rnd() * 90, -60 - rnd() * 80);
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.4, fog: false })));

  const windows: WindowSet = { lit: [], off: [] };

  // walkable rooftops
  mission.roofs.forEach((r, i) => {
    if (r.kind === 'plank') {
      const n = Math.max(2, Math.round(r.d / 0.6));
      for (let k = 0; k < n; k++)
        sblock(scene, [r.w, 0.16, r.d / n - 0.04], mat(k % 2 ? 0x9a6b45 : 0x8a5d3b), [r.x, r.top - 0.08, r.z - r.d / 2 + (k + 0.5) * (r.d / n)], true);
      return;
    }
    const height = r.top + 30;
    sblock(scene, [r.w, height, r.d], mat(PALETTE.buildings[i % PALETTE.buildings.length]), [r.x, r.top - height / 2, r.z]);
    sblock(scene, [r.w + 0.2, 0.25, r.d + 0.2], mat(PALETTE.roof), [r.x, r.top - 0.1, r.z]).receiveShadow = true;
    sblock(scene, [r.w + 0.2, 0.08, 0.25], mat(PALETTE.ledge), [r.x, r.top + 0.02, r.z + r.d / 2]);
    addWindows(windows, rnd, r.x, r.top, r.z, r.w, r.d, 8);
    addDecor(scene, r, rnd);
  });

  // background city (not walkable)
  for (let i = 0; i < 70; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const w = 3 + rnd() * 3;
    const d = 3 + rnd() * 3;
    const top = -3 + rnd() * 14;
    const x = side * (9 + rnd() * 25);
    const z = 10 - i * 1.3 - rnd() * 4;
    sblock(scene, [w, top + 40, d], mat(PALETTE.buildings[i % PALETTE.buildings.length]), [x, top - (top + 40) / 2, z]).receiveShadow = false;
    addWindows(windows, rnd, x, top, z, w, d, 10);
    if (i % 9 === 4) sblock(scene, [w * 0.7, 0.6, 0.12], mat(PALETTE.neon[i % 3], 2), [x, top - 1.5, z + d / 2 + 0.08]).receiveShadow = false;
  }
  for (let i = 0; i < 40; i++) {
    const w = 3 + rnd() * 4;
    const top = 4 + rnd() * 22;
    const x = -60 + i * 3.2;
    const z = -75 - rnd() * 20;
    sblock(scene, [w, top + 40, 4], mat(PALETTE.buildings[i % PALETTE.buildings.length]), [x, top - (top + 40) / 2, z]).receiveShadow = false;
    addWindows(windows, rnd, x, top, z, w, 4, 14);
  }

  batchStatic(scene);

  const paneGeo = new THREE.PlaneGeometry(0.42, 0.6);
  for (const [list, material] of [
    [windows.lit, mat(PALETTE.window, 0.9)],
    [windows.off, mat(PALETTE.windowOff)],
  ] as const) {
    const inst = new THREE.InstancedMesh(paneGeo, material, list.length);
    list.forEach((m, i) => inst.setMatrixAt(i, m));
    scene.add(inst);
  }

  // coins
  const coins = mission.coins.map(([x, y, z]) => {
    const c = makeCoin();
    c.position.set(x, y, z);
    scene.add(c);
    return c;
  });

  // Rat Gang lookouts with a red "danger zone" ring
  const ringGeo = new THREE.RingGeometry(0.8, 1.0, 24);
  const ringMat = new THREE.MeshBasicMaterial({ color: PALETTE.danger, transparent: true, opacity: 0.55 });
  const guards = mission.guards.map((g): GuardActor => {
    const top = roofUnder(mission.roofs, g.from[0], g.from[1])?.top ?? 0;
    const mesh = makeRat();
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    const stars = makeStars();
    const alert = makeAlert();
    scene.add(mesh, ring, stars, alert);
    return {
      mesh,
      ring,
      from: new THREE.Vector3(g.from[0], top, g.from[1]),
      to: new THREE.Vector3(g.to[0], top, g.to[1]),
      speed: g.speed,
      t: 0,
      dir: 1,
      dizzy: 0,
      stars,
      alert,
      gone: false,
      leaving: 0,
    };
  });

  // the lost kitten, with a soft light beam so it is easy to find
  const kitten = makeCat(PALETTE.kittenFur, false);
  kitten.root.scale.setScalar(0.55);
  kitten.root.position.set(...mission.goal);
  kitten.root.rotation.y = 0.4;
  scene.add(kitten.root);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.9, 14, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }),
  );
  beam.position.set(mission.goal[0], mission.goal[1] + 7, mission.goal[2]);
  scene.add(beam);
  const glow = new THREE.PointLight(0x9fe8ff, 10, 6);
  glow.position.set(mission.goal[0], mission.goal[1] + 1.5, mission.goal[2]);
  scene.add(glow);

  return { boxes: missionBoxes(mission.roofs), coins, guards, kitten, sky, sun };
}
