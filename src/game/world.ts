// Builds the 3D world for a mission from its data: the night sky, the far skyline, the street with traffic far below,
// background buildings, and the rooftops Miko can use. Every roof Miko can land on has a glowing cyan edge.
// Background buildings are kept far away, or much taller or much lower than the path, so they never look reachable.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { missionBoxes, roofProps, roofUnder, type Mission, type Roof } from '../data/levels/types';
import type { Box } from './physics';
import { makeCat, makeCoin, makeRat, type CatModel } from './characters';
import { PALETTE, block, mat, rblock, smat } from './style';
import { FACADE_TILE, facade, glowTexture, roofTexture, seeded, skylineTexture, tiledBox, topTiledBox, woodTexture } from './textures';

export { seeded };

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
  coins: THREE.Object3D[];
  guards: GuardActor[];
  kitten: CatModel;
  sun: THREE.DirectionalLight;
  /** 0 = night, 1 = sunrise. Changes the sky colors. */
  setDawn: (p: number) => void;
  /** Animates traffic, clouds and roof edges. */
  update: (time: number, dt: number) => void;
  /** Moves the water up and down with the tide. */
  setWaterY: (y: number) => void;
}

const STREET_Y = -29.5;

// ---------- static geometry batching
function staticMesh(scene: THREE.Scene, geo: THREE.BufferGeometry, material: THREE.Material, pos: [number, number, number], cast = false, receive = true) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.userData.static = true;
  m.castShadow = cast;
  m.receiveShadow = receive;
  scene.add(m);
  return m;
}

/** A plain box that never moves. Merged later with all others that share its material. */
function sblock(parent: THREE.Object3D, size: [number, number, number], material: THREE.Material, pos: [number, number, number], cast = false): THREE.Mesh {
  const m = block(parent, size, material, pos);
  m.userData.static = true;
  m.castShadow = cast;
  m.receiveShadow = cast || pos[1] > -6;
  return m;
}

/** Merge all static meshes that share a material and shadow setting, so the game draws faster. */
function batchStatic(scene: THREE.Scene): void {
  const groups = new Map<string, { material: THREE.Material; cast: boolean; receive: boolean; geos: THREE.BufferGeometry[] }>();
  for (const o of [...scene.children]) {
    if (!(o instanceof THREE.Mesh) || !o.userData.static) continue;
    o.updateMatrix();
    const material = o.material as THREE.Material;
    const key = `${material.uuid}:${o.castShadow}:${o.receiveShadow}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { material, cast: o.castShadow, receive: o.receiveShadow, geos: [] }));
    const geo = o.geometry.index ? o.geometry.clone() : o.geometry.clone();
    g.geos.push(geo.applyMatrix4(o.matrix));
    scene.remove(o);
  }
  for (const g of groups.values()) {
    const merged = new THREE.Mesh(mergeGeometries(g.geos), g.material);
    merged.castShadow = g.cast;
    merged.receiveShadow = g.receive;
    scene.add(merged);
  }
}

// ---------- materials
function facadeMaterial(wall: number, style: 0 | 1 | 2, seed: number, glow: number, lit = 0.42): THREE.MeshStandardMaterial {
  const f = facade(wall, style, seed, lit);
  return new THREE.MeshStandardMaterial({
    map: f.map,
    emissiveMap: f.emissive,
    emissive: 0xffffff,
    emissiveIntensity: glow,
    roughness: style === 2 ? 0.35 : 0.85,
    metalness: style === 2 ? 0.35 : 0,
  });
}

// ---------- small things
function makeAlert(): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(32, 32, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1400';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 32, 35);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(0.7, 0.7, 1);
  s.visible = false;
  return s;
}

function makeStars(): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    rblock(g, [0.2, 0.2, 0.08], smat(0xffe066, 2), [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [0, 0, Math.PI / 4], 0.3);
  }
  g.visible = false;
  return g;
}

// ---------- sky
function makeSky(scene: THREE.Scene): (p: number) => void {
  const uniforms = {
    zenith: { value: new THREE.Color(0x03051a) },
    horizon: { value: new THREE.Color(0x3a1f5c) },
    glow: { value: new THREE.Color(0xff4fa0) },
    dawn: { value: 0 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(320, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `
        uniform vec3 zenith; uniform vec3 horizon; uniform vec3 glow; uniform float dawn; varying vec3 vP;
        void main(){
          float h = clamp(vP.y, -0.2, 1.0);
          vec3 z = mix(zenith, vec3(0.18,0.32,0.62), dawn);
          vec3 hz = mix(horizon, vec3(1.0,0.55,0.35), dawn);
          vec3 c = mix(hz, z, smoothstep(0.0, 0.55, h));
          c += glow * (0.18 + dawn*0.4) * exp(-abs(h) * 9.0);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  const rnd = seeded(21);
  const stars: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < 1400; i++) {
    const th = rnd() * Math.PI * 2;
    const ph = Math.acos(1 - rnd() * 0.95);
    stars.push(Math.sin(ph) * Math.cos(th) * 280, Math.cos(ph) * 280, Math.sin(ph) * Math.sin(th) * 280);
    const c = new THREE.Color().setHSL(0.55 + rnd() * 0.15, 0.5, 0.75 + rnd() * 0.25);
    colors.push(c.r, c.g, c.b);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const starMat = new THREE.PointsMaterial({ size: 1.3, sizeAttenuation: false, vertexColors: true, transparent: true, fog: false, depthWrite: false });
  scene.add(new THREE.Points(sg, starMat));

  const moonPos = new THREE.Vector3(-70, 95, -240);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(11, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false }));
  moon.position.copy(moonPos);
  scene.add(moon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,240,200,0.55)', 'rgba(140,120,255,0)'), fog: false, depthWrite: false, transparent: true }));
  halo.scale.set(120, 120, 1);
  halo.position.copy(moonPos);
  scene.add(halo);

  return (p: number) => {
    uniforms.dawn.value = p;
    starMat.opacity = 1 - p;
  };
}

/** Three layers of far-away skyline on big curved strips, for depth. */
function makeSkyline(scene: THREE.Scene): void {
  const layers: [number, number, string, number, number][] = [
    // radius, height, color, window brightness, y bottom
    [230, 110, '#0b1030', 0.9, -40],
    [180, 80, '#111a42', 1, -36],
    [140, 55, '#18204e', 1, -32],
  ];
  layers.forEach(([r, h, color, wa, y], i) => {
    const t = skylineTexture(40 + i, color, wa);
    t.repeat.set(3, 1);
    const geo = new THREE.CylinderGeometry(r, r, h, 64, 1, true, Math.PI * 0.2, Math.PI * 1.6);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false }));
    m.position.set(0, y + h / 2, -60);
    m.renderOrder = -9 + i;
    scene.add(m);
  });
}

/** The street far below, with street lights and car headlights and taillights. */
function makeStreet(scene: THREE.Scene, zMin: number, zMax: number): (time: number) => void {
  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(200, zMax - zMin + 200), new THREE.MeshStandardMaterial({ color: 0x0b0d1c, roughness: 0.6, metalness: 0.2 }));
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.set(0, STREET_Y, (zMin + zMax) / 2);
  scene.add(asphalt);

  const lanesX = [-8.5, -7.3, 7.3, 8.5];
  const glow = glowTexture('rgba(255,210,140,0.9)', 'rgba(255,160,80,0)');
  for (const x of [-10, 10])
    for (let z = zMax; z > zMin; z -= 9) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.scale.set(5, 5, 1);
      s.position.set(x, STREET_Y + 1.5, z);
      scene.add(s);
    }
  // lane markings
  for (const x of [-7.9, 7.9])
    for (let z = zMax; z > zMin; z -= 3) sblock(scene, [0.12, 0.02, 1.4], mat(0xd8d8a0, 0.5), [x, STREET_Y + 0.01, z]);

  const n = 40;
  const carGeo = new THREE.BoxGeometry(0.9, 0.25, 0.25);
  const head = new THREE.InstancedMesh(carGeo, mat(0xfff4d0, 3), n);
  const tail = new THREE.InstancedMesh(carGeo, mat(0xff2a3a, 3), n);
  scene.add(head, tail);
  const rnd = seeded(77);
  const cars = Array.from({ length: n }, () => ({ lane: Math.floor(rnd() * 4), z: zMin + rnd() * (zMax - zMin), speed: 6 + rnd() * 6 }));
  const m = new THREE.Matrix4();
  const len = zMax - zMin;
  return (time: number) => {
    cars.forEach((c, i) => {
      const dir = c.lane < 2 ? 1 : -1;
      const z = zMin + ((((c.z - zMin + dir * c.speed * time) % len) + len) % len);
      const x = lanesX[c.lane];
      m.makeRotationY(Math.PI / 2).setPosition(x, STREET_Y + 0.25, z + dir * 0.7);
      head.setMatrixAt(i, m);
      m.makeRotationY(Math.PI / 2).setPosition(x, STREET_Y + 0.25, z - dir * 0.7);
      tail.setMatrixAt(i, m);
    });
    head.instanceMatrix.needsUpdate = true;
    tail.instanceMatrix.needsUpdate = true;
  };
}

/** Harbour water: a dark, shiny sea with moving ripples and soft moonlight on it. */
let seaMesh: THREE.Object3D | null = null;
function makeWater(scene: THREE.Scene, zMin: number, zMax: number, y: number): (time: number) => void {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0b2440';
  g.fillRect(0, 0, 256, 256);
  const rnd = seeded(31);
  for (let i = 0; i < 160; i++) {
    g.strokeStyle = `rgba(${120 + rnd() * 80},${180 + rnd() * 60},255,${0.15 + rnd() * 0.25})`;
    g.lineWidth = 1 + rnd() * 2;
    const x = rnd() * 256;
    const yy = rnd() * 256;
    g.beginPath();
    g.moveTo(x, yy);
    g.quadraticCurveTo(x + 8, yy - 3, x + 16 + rnd() * 10, yy);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const len = zMax - zMin + 200;
  tex.repeat.set(300 / 12, len / 12);
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(300, len),
    new THREE.MeshStandardMaterial({ map: tex, color: 0x6a8ab8, roughness: 0.18, metalness: 0.55, emissive: 0x0a2848, emissiveIntensity: 0.35 }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, y, (zMin + zMax) / 2);
  sea.receiveShadow = true;
  scene.add(sea);
  seaMesh = sea;
  // moonlight shimmering on the water
  const glow = glowTexture('rgba(200,220,255,0.7)', 'rgba(120,160,255,0)');
  const shimmer: THREE.Sprite[] = [];
  for (let z = zMax; z > zMin; z -= 7) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 }));
    s.scale.set(6, 0.5, 1);
    s.position.set(18 + Math.sin(z) * 3, y + 0.05, z);
    scene.add(s);
    shimmer.push(s);
  }
  return (time: number) => {
    tex.offset.set(time * 0.01, time * 0.025);
    shimmer.forEach((s, i) => (s.material.opacity = 0.2 + Math.sin(time * 2 + i) * 0.12));
  };
}

/** Boats moored around the harbour, far from the path, with little cabin lights. */
function addHarbour(scene: THREE.Scene, mission: Mission): void {
  const rnd = seeded(91);
  const y = mission.water!.y;
  const zs = mission.roofs.map((r) => r.z);
  const hulls = [0x8a3a2a, 0x2a4a8a, 0xe8e0d0, 0x2f6a4a];
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (16 + rnd() * 18);
    const z = Math.max(...zs) - rnd() * (Math.max(...zs) - Math.min(...zs) + 20);
    const len = 4 + rnd() * 4;
    sblock(scene, [1.8, 1, len], mat(hulls[i % hulls.length]), [x, y + 0.3, z], false);
    sblock(scene, [1.2, 0.8, len * 0.35], mat(0xd8d0c0), [x, y + 1.2, z + len * 0.1], false);
    sblock(scene, [1.24, 0.2, 0.6], mat(0xffd27a, 1.6), [x, y + 1.3, z + len * 0.1], false);
    sblock(scene, [0.1, 4, 0.1], mat(0x8a7a6a), [x, y + 2.8, z - len * 0.2], false);
    sblock(scene, [0.1, 0.1, 0.1], mat(PALETTE.danger, 3), [x, y + 4.9, z - len * 0.2], false);
  }
}

function makeClouds(scene: THREE.Scene): (time: number) => void {
  const tex = glowTexture('rgba(150,120,220,0.35)', 'rgba(90,70,170,0)');
  const rnd = seeded(5);
  const clouds = Array.from({ length: 14 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
    const w = 40 + rnd() * 50;
    s.scale.set(w, w * 0.35, 1);
    s.position.set(-150 + rnd() * 300, 30 + rnd() * 40, -100 - rnd() * 120);
    scene.add(s);
    return { s, speed: 0.5 + rnd() };
  });
  return (time: number) => clouds.forEach((c, i) => (c.s.position.x = ((-150 + i * 23 + time * c.speed + 300) % 300) - 150));
}

// ---------- roofs
function addLandableEdges(scene: THREE.Scene, r: Roof, edgeMat: THREE.Material): void {
  const y = r.top + 0.025;
  const t = 0.045;
  sblock(scene, [r.w + 0.12, 0.035, t], edgeMat, [r.x, y, r.z + r.d / 2 + 0.03]);
  sblock(scene, [r.w + 0.12, 0.035, t], edgeMat, [r.x, y, r.z - r.d / 2 - 0.03]);
  sblock(scene, [t, 0.035, r.d + 0.12], edgeMat, [r.x + r.w / 2 + 0.03, y, r.z]);
  sblock(scene, [t, 0.035, r.d + 0.12], edgeMat, [r.x - r.w / 2 - 0.03, y, r.z]);
}

function addDecor(scene: THREE.Scene, roof: Roof, rnd: () => number): void {
  for (const prop of roofProps(roof)) {
    const [cx, cy, cz] = prop.center;
    if (prop.kind === 'chimney') {
      sblock(scene, prop.size, mat(0x7a4a44), prop.center, true);
      sblock(scene, [prop.size[0] * 0.5, 0.1, prop.size[2] * 0.5], mat(0x111111), [cx, cy + prop.size[1] / 2 + 0.06, cz]);
      sblock(scene, [prop.size[0] + 0.16, 0.14, prop.size[2] + 0.16], mat(0x4a4f6e), [cx, cy + prop.size[1] / 2 - 0.05, cz], true);
    } else {
      const legTop = cy - prop.size[1] / 2;
      for (const [lx, lz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]])
        sblock(scene, [0.12, legTop - roof.top, 0.12], mat(0x6b5a4a), [cx + lx, roof.top + (legTop - roof.top) / 2, cz + lz], true);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(prop.size[0] / 2 + 0.05, prop.size[0] / 2 + 0.05, prop.size[1], 16), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.8 }));
      tank.position.set(cx, cy, cz);
      tank.castShadow = tank.receiveShadow = true;
      scene.add(tank);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(prop.size[0] / 2 + 0.2, 0.6, 16), mat(0x5a3f33));
      cap.position.set(cx, cy + prop.size[1] / 2 + 0.3, cz);
      cap.castShadow = true;
      scene.add(cap);
    }
  }
  for (const kind of roof.decor ?? []) {
    if (kind === 'antenna') {
      const x = roof.x - roof.w / 2 + 0.25;
      const z = roof.z - roof.d / 2 + 0.25;
      sblock(scene, [0.06, 2.4, 0.06], mat(0x8890b0), [x, roof.top + 1.2, z], true);
      sblock(scene, [0.6, 0.04, 0.04], mat(0x8890b0), [x, roof.top + 2.0, z], true);
      sblock(scene, [0.12, 0.12, 0.12], mat(PALETTE.danger, 3), [x, roof.top + 2.45, z]);
    }
    if (kind === 'neonSign') {
      const col = PALETTE.neon[Math.floor(rnd() * PALETTE.neon.length)];
      sblock(scene, [2.4, 0.7, 0.1], mat(0x141833), [roof.x, roof.top - 1.3, roof.z + roof.d / 2 + 0.08]);
      sblock(scene, [2.2, 0.08, 0.06], mat(col, 2.2), [roof.x, roof.top - 1.0, roof.z + roof.d / 2 + 0.15]);
      sblock(scene, [2.2, 0.08, 0.06], mat(col, 2.2), [roof.x, roof.top - 1.6, roof.z + roof.d / 2 + 0.15]);
      sblock(scene, [1.4, 0.3, 0.06], mat(col, 1.6), [roof.x, roof.top - 1.3, roof.z + roof.d / 2 + 0.15]);
      const light = new THREE.PointLight(col, 10, 7);
      light.position.set(roof.x, roof.top - 1.3, roof.z + roof.d / 2 + 1.2);
      scene.add(light);
    }
  }
}

/**
 * The Night Market look: strings of glowing paper lanterns between the roofs, and striped
 * canvas awnings along the front of each stall roof (below the roof edge, so you can't land on them).
 */
function addMarket(scene: THREE.Scene, mission: Mission): void {
  const roofs = mission.roofs.filter((r) => r.kind !== 'wall' && r.kind !== 'plank');
  const lanternColors = [0xff4a3a, 0xffb03a, 0xff6fb0, 0xffe066];
  const awning = [
    [0xe0322b, 0xf4efe6],
    [0x2f8a4a, 0xf4efe6],
    [0x2a5ab0, 0xffd23f],
    [0x8a3ab0, 0xf4efe6],
  ];
  roofs.forEach((r, i) => {
    // striped awning on the front face, sticking out a little and sloping down
    const [a, b] = awning[i % awning.length];
    const n = Math.max(4, Math.round(r.w / 0.5));
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(r.w / n, 0.06, 0.9), mat(k % 2 ? a : b, 0.15));
      m.position.set(r.x - r.w / 2 + (k + 0.5) * (r.w / n), r.top - 0.55, r.z + r.d / 2 + 0.42);
      m.rotation.x = 0.45;
      m.userData.static = true;
      scene.add(m);
    }
    // a string of lanterns from this roof's far corner to the next roof's near corner
    const next = roofs[i + 1];
    if (!next) return;
    const side = i % 2 ? 1 : -1;
    const from = new THREE.Vector3(r.x + side * (r.w / 2 - 0.15), r.top + 3.2, r.z - r.d / 2 + 0.15);
    const to = new THREE.Vector3(next.x + side * (next.w / 2 - 0.15), next.top + 3.2, next.z + next.d / 2 - 0.15);
    for (const p of [from, to]) sblock(scene, [0.06, 3.2, 0.06], mat(0x6b5a4a), [p.x, p.y - 1.6, p.z], false);
    const count = Math.max(4, Math.round(from.distanceTo(to) / 1.1));
    for (let k = 1; k < count; k++) {
      const t = k / count;
      const p = from.clone().lerp(to, t);
      p.y -= Math.sin(Math.PI * t) * 0.9;
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(lanternColors[(i + k) % lanternColors.length], 2.2));
      lantern.scale.y = 1.3;
      lantern.position.copy(p);
      lantern.userData.static = true;
      scene.add(lantern);
    }
  });
}

/** True if a background building at (x, z) with this size would look like a roof Miko could jump to. */
function looksReachable(mission: Mission, x: number, z: number, w: number, d: number, top: number): boolean {
  return mission.roofs.some((r) => {
    const gapX = Math.max(0, Math.abs(x - r.x) - (w + r.w) / 2);
    const gapZ = Math.max(0, Math.abs(z - r.z) - (d + r.d) / 2);
    const gap = Math.hypot(gapX, gapZ);
    const dy = top - r.top;
    if (gap < 2.5) return true; // touching or almost touching the path
    if (gap < 10 && dy > -7 && dy < 9) return true; // close and at a similar height
    return false;
  });
}

export function buildWorld(scene: THREE.Scene, mission: Mission, renderer: THREE.WebGLRenderer): World {
  const rnd = seeded(7);
  scene.background = new THREE.Color(0x03051a);
  scene.fog = new THREE.FogExp2(0x161436, 0.011);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.28;

  const setDawn = makeSky(scene);
  makeSkyline(scene);
  const zs = mission.roofs.map((r) => r.z);
  const zMin = Math.min(...zs) - 40;
  const zMax = Math.max(...zs) + 30;
  const updateStreet = mission.water ? makeWater(scene, zMin, zMax, mission.water.y) : makeStreet(scene, zMin, zMax);
  const updateClouds = makeClouds(scene);

  scene.add(new THREE.HemisphereLight(0x7d86d8, 0x1a1430, 0.55));
  const sun = new THREE.DirectionalLight(0xb9cbff, 1.5);
  sun.position.set(6, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 60 });
  scene.add(sun, sun.target);

  // walkable rooftops
  const roofTex = roofTexture();
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.92 });
  const plankMat = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.8 });
  // wet, slippery roofs: shiny and a little blue, so they look different from dry ones
  const wetMat = new THREE.MeshStandardMaterial({ map: roofTex, color: 0x9fc8ff, roughness: 0.08, metalness: 0.35, emissive: 0x1a3a6a, emissiveIntensity: 0.25 });
  // soft, calm glow: visible enough to show where you can land, not so bright it dazzles
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x2a6f80, emissive: PALETTE.landable, emissiveIntensity: 0.38, roughness: 0.6 });
  // Wall Run walls: darker brick, and calm purple paw marks (different from the cyan "you can land here" edges)
  const brickMat = facadeMaterial(0x3a2a4a, 0, 105, 0.25, 0.06);
  const pawMat = new THREE.MeshStandardMaterial({ color: 0x5a3a8a, emissive: 0xb07cff, emissiveIntensity: 1.7, roughness: 0.6 });
  const pathWalls = [
    facadeMaterial(0x4a3f7a, 0, 101, 1.25),
    facadeMaterial(0x2f4d7a, 1, 102, 1.25),
    facadeMaterial(0x5a3a66, 0, 103, 1.25),
    facadeMaterial(0x34406e, 2, 104, 1.25),
  ];
  const dockMat = new THREE.MeshStandardMaterial({ map: woodTexture(), color: 0xc8a888, roughness: 0.85 });
  const postMat = mat(0x3a2a22);
  mission.roofs.forEach((r, i) => {
    if (r.kind === 'dock') {
      // a wooden pier on posts, standing in the water
      const base = mission.water?.y ?? STREET_Y;
      staticMesh(scene, topTiledBox(r.w, 0.35, r.d, 1.2), dockMat, [r.x, r.top - 0.175, r.z], true, true);
      for (let px = -r.w / 2 + 0.3; px <= r.w / 2 - 0.29; px += Math.max(1.2, (r.w - 0.6) / Math.round((r.w - 0.6) / 2)))
        for (const sz of [-1, 1]) sblock(scene, [0.3, r.top - base + 1.5, 0.3], postMat, [r.x + px, (r.top + base - 1.5) / 2 - 0.2, r.z + sz * (r.d / 2 - 0.3)], false);
      addLandableEdges(scene, r, edgeMat);
      return;
    }
    if (r.bottom !== undefined) {
      // a building over the water with a low tunnel under it: yellow-and-black stripes and lamps mark the opening
      const height = r.top - r.bottom;
      staticMesh(scene, tiledBox(r.w, height, r.d, FACADE_TILE), pathWalls[i % pathWalls.length], [r.x, r.bottom + height / 2, r.z], false, true);
      for (const sz of [-1, 1]) {
        const n = Math.round(r.w / 0.8);
        for (let k = 0; k < n; k++) sblock(scene, [r.w / n, 0.25, 0.08], mat(k % 2 ? 0xffd23f : 0x15182a, k % 2 ? 0.6 : 0), [r.x - r.w / 2 + (k + 0.5) * (r.w / n), r.bottom + 0.12, r.z + sz * (r.d / 2 + 0.04)], false);
      }
      for (let z = r.z + r.d / 2 - 2; z > r.z - r.d / 2; z -= 4) sblock(scene, [0.3, 0.06, 0.2], mat(0xffd27a, 0.7), [r.x + 1.5, r.bottom - 0.02, z], false);
      return;
    }
    if (r.kind === 'plank') {
      const n = Math.max(2, Math.round(r.d / 0.6));
      for (let k = 0; k < n; k++) staticMesh(scene, new THREE.BoxGeometry(r.w, 0.16, r.d / n - 0.04), plankMat, [r.x, r.top - 0.08, r.z - r.d / 2 + (k + 0.5) * (r.d / n)], true);
      for (const sx of [-1, 1]) sblock(scene, [0.05, 0.05, r.d], edgeMat, [r.x + sx * (r.w / 2 + 0.02), r.top + 0.02, r.z]);
      return;
    }
    if (r.kind === 'wall') {
      // a tall brick wall with a row of glowing purple paw marks on each side: the Wall Run walls
      const height = r.top - STREET_Y;
      staticMesh(scene, tiledBox(r.w, height, r.d, FACADE_TILE), brickMat, [r.x, r.top - height / 2, r.z], true, true);
      sblock(scene, [r.w + 0.12, 0.18, r.d + 0.12], mat(0x3a2f55), [r.x, r.top + 0.09, r.z], true);
      for (const sx of [-1, 1]) {
        const fx = r.x + sx * (r.w / 2 + 0.012);
        // a soft glowing stripe at running height, with paw prints along it
        sblock(scene, [0.02, 0.06, r.d - 0.4], pawMat, [fx, r.top - 2.2, r.z]);
        sblock(scene, [0.02, 0.06, r.d - 0.4], pawMat, [fx, r.top - 3.6, r.z]);
        sblock(scene, [0.03, 0.05, r.d + 0.1], pawMat, [fx, r.top + 0.02, r.z]);
        for (let k = 0; k < Math.floor(r.d / 1.2); k++) {
          const z = r.z - r.d / 2 + 0.8 + k * 1.2;
          const y = r.top - 3.0 + (k % 2) * 0.25;
          sblock(scene, [0.02, 0.32, 0.38], pawMat, [fx, y, z]);
          for (const [dy, dz] of [[0.27, -0.19], [0.35, -0.065], [0.35, 0.065], [0.27, 0.19]]) sblock(scene, [0.02, 0.12, 0.12], pawMat, [fx, y + dy, z + dz]);
        }
      }
      return;
    }
    // the wall stops just under the roof surface, so the two never fight over the same spot (that caused flicker)
    const wallTop = r.top - 0.18;
    const height = wallTop - STREET_Y;
    staticMesh(scene, tiledBox(r.w, height, r.d, FACADE_TILE), pathWalls[i % pathWalls.length], [r.x, wallTop - height / 2, r.z], false, true);
    staticMesh(scene, topTiledBox(r.w + 0.1, 0.2, r.d + 0.1, 2), r.slippery ? wetMat : roofMat, [r.x, r.top - 0.1, r.z], false, true);
    if (r.slippery) {
      // a yellow "slippery!" sign at the front corner
      const sx = r.x + r.w / 2 - 0.5;
      const sz = r.z + r.d / 2 - 0.5;
      for (const tilt of [-0.25, 0.25]) sblock(scene, [0.5, 0.7, 0.04], mat(0xffd23f, 0.4), [sx, r.top + 0.35, sz + tilt * 0.4], true);
      sblock(scene, [0.3, 0.3, 0.06], mat(0x15182a), [sx, r.top + 0.42, sz + 0.12]);
    }
    addLandableEdges(scene, r, edgeMat);
    addDecor(scene, r, rnd);
  });

  // background buildings: never close to the path at a similar height
  const bgWalls = [
    facadeMaterial(0x272a52, 0, 201, 0.85),
    facadeMaterial(0x1f3356, 1, 202, 0.85),
    facadeMaterial(0x33284f, 0, 203, 0.85),
    facadeMaterial(0x1c2a4a, 2, 204, 0.9),
    facadeMaterial(0x2a2240, 1, 205, 0.85),
  ];
  let placed = 0;
  for (let i = 0; i < 400 && placed < 90; i++) {
    const side = rnd() < 0.5 ? -1 : 1;
    const w = 4 + rnd() * 5;
    const d = 4 + rnd() * 5;
    const x = side * (11 + rnd() * 34);
    const z = zMax - 10 - rnd() * (zMax - zMin - 10);
    const tall = rnd() < 0.55;
    const top = tall ? 9 + rnd() * 26 : -9 - rnd() * 10;
    if (looksReachable(mission, x, z, w, d, top)) continue;
    const height = top - STREET_Y;
    staticMesh(scene, tiledBox(w, height, d, FACADE_TILE), bgWalls[placed % bgWalls.length], [x, top - height / 2, z], false, false);
    if (!tall) staticMesh(scene, topTiledBox(w + 0.1, 0.2, d + 0.1, 2), roofMat, [x, top + 0.1, z], false, false);
    if (tall && rnd() < 0.3) sblock(scene, [0.15, 0.15, 0.15], mat(PALETTE.danger, 3), [x, top + 0.2, z]);
    if (rnd() < 0.18) {
      const col = PALETTE.neon[placed % 3];
      sblock(scene, [w * 0.6, 0.08, 0.06], mat(col, 2), [x, Math.min(top, 6) - 2, z + d / 2 + 0.06]);
    }
    placed++;
  }

  // wooden crates on the boss roof
  const crateMat = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.8 });
  const crateTrim = mat(0x5a3a22);
  for (const c of mission.crates ?? []) {
    const base = roofUnder(mission.roofs, c.x, c.z)?.top ?? 0;
    // a tower is a stack of crates; one crate when it has no height.
    // No two visible faces may sit in the same spot (that made the crates flicker), so:
    //  - crates sit straight on top of each other (no little turns that cut into each other)
    //  - a wooden band covers every joint and the top, and the corner posts stop short of the bands
    const total = c.height ?? c.size;
    const n = Math.max(1, Math.round(total / c.size));
    const h = total / n;
    for (let k = 0; k < n; k++) {
      const y0 = base + k * h;
      staticMesh(scene, topTiledBox(c.size, h, c.size, c.size), crateMat, [c.x, y0 + h / 2, c.z], true);
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) sblock(scene, [0.12, h - 0.14, 0.12], crateTrim, [c.x + (sx * c.size) / 2, y0 + h / 2, c.z + (sz * c.size) / 2], true);
      sblock(scene, [c.size + 0.03, 0.12, c.size + 0.03], crateTrim, [c.x, y0 + h, c.z], true);
    }
    sblock(scene, [c.size + 0.03, 0.12, c.size + 0.03], crateTrim, [c.x, base + 0.07, c.z], true);
    // the top of a tall tower gets a soft landable edge, just above the top band
    if (n > 1) addLandableEdges(scene, { x: c.x, z: c.z, w: c.size + 0.03, d: c.size + 0.03, top: base + total + 0.07 }, edgeMat);
  }

  if (mission.setting === 'market') addMarket(scene, mission);
  if (mission.water) addHarbour(scene, mission);

  batchStatic(scene);

  // coins
  const coins = mission.coins.map(([x, y, z]) => {
    const c = makeCoin();
    c.position.set(x, y, z);
    scene.add(c);
    return c;
  });

  // Rat Gang lookouts with a red "danger zone" ring
  const ringGeo = new THREE.RingGeometry(0.8, 1.0, 32);
  const ringMat = new THREE.MeshBasicMaterial({ color: PALETTE.danger, transparent: true, opacity: 0.6, depthWrite: false });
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
    new THREE.CylinderGeometry(0.5, 1.0, 22, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  beam.position.set(mission.goal[0], mission.goal[1] + 11, mission.goal[2]);
  scene.add(beam);
  const kittenGlow = new THREE.PointLight(0x9fe8ff, 12, 7);
  kittenGlow.position.set(mission.goal[0], mission.goal[1] + 1.5, mission.goal[2]);
  scene.add(kittenGlow);

  const update = (time: number) => {
    updateStreet(time);
    updateClouds(time);
    beam.rotation.y = time * 0.3;
  };

  const setWaterY = (wy: number) => seaMesh && (seaMesh.position.y = wy);
  return { boxes: missionBoxes(mission.roofs, mission.crates), coins, guards, kitten, sun, setDawn, update, setWaterY };
}
