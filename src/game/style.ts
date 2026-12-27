// The "Toy blocks + night glow" art style. Models are built from boxes (rounded for characters) with these colors.
// See docs/ART_STYLE.md before changing anything here.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PALETTE = {
  sky: 0x070b1e,
  dawn: 0xff9a6b,
  fog: 0x0c1230,
  buildings: [0x2b3566, 0x3a2b5c, 0x24405e, 0x40304f, 0x2c4a63],
  roof: 0x3d4570,
  ledge: 0x4a3f6e,
  window: 0xffd27a,
  windowOff: 0x10142a,
  neon: [0xff2e88, 0x22e6ff, 0x9dff3a],
  mikoFur: 0x353a4f,
  kittenFur: 0xf0a050,
  ratFur: 0x6c7080,
  scarf: 0xe0322b,
  eye: 0xffd23f,
  coin: 0xffcc33,
  danger: 0xff3355,
  /** Glowing edge on every roof Miko can land on. */
  landable: 0x3ff0ff,
} as const;

const cache = new Map<string, THREE.MeshStandardMaterial>();

/** A flat-shaded material. glow > 0 makes it light up (and bloom). Materials are shared, so do not edit the result. */
export function mat(color: number, glow = 0): THREE.MeshStandardMaterial {
  const key = `${color}:${glow}`;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, flatShading: true });
    if (glow) {
      m.emissive = new THREE.Color(color);
      m.emissiveIntensity = glow;
    }
    cache.set(key, m);
  }
  return m;
}

const boxGeo = new THREE.BoxGeometry(1, 1, 1);

/** Add one box to a parent. Size is w x h x d, position is the box center. */
export function block(
  parent: THREE.Object3D,
  size: [number, number, number],
  material: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
): THREE.Mesh {
  const m = new THREE.Mesh(boxGeo, material);
  m.scale.set(...size);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

const shiny = new Map<string, THREE.MeshStandardMaterial>();

/** A smoother, slightly shiny material for characters and props (picks up the city's reflections). */
export function smat(color: number, glow = 0, roughness = 0.45, metalness = 0): THREE.MeshStandardMaterial {
  const key = `${color}:${glow}:${roughness}:${metalness}`;
  let m = shiny.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    if (glow) {
      m.emissive = new THREE.Color(color);
      m.emissiveIntensity = glow;
    }
    shiny.set(key, m);
  }
  return m;
}

const rounded = new Map<string, THREE.BufferGeometry>();

/** Like block(), but with soft rounded edges, like a toy. Use for characters and small props. */
export function rblock(
  parent: THREE.Object3D,
  size: [number, number, number],
  material: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  roundness = 0.3,
): THREE.Mesh {
  const r = Math.min(...size) * roundness;
  const key = `${size.map((v) => v.toFixed(3)).join(',')}:${r.toFixed(3)}`;
  let g = rounded.get(key);
  if (!g) rounded.set(key, (g = new RoundedBoxGeometry(size[0], size[1], size[2], 3, r)));
  const m = new THREE.Mesh(g, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
