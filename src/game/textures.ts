// Textures painted with code at load time (no image files): building fronts with windows, roof gravel,
// skyline silhouettes and soft glows. Everything is seeded, so the city looks the same every time.
import * as THREE from 'three';

type Rnd = () => number;

export function seeded(seed: number): Rnd {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function tex(c: HTMLCanvasElement, color = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Speckle a canvas with light and dark noise, for a concrete or brick feel. */
function grain(ctx: CanvasRenderingContext2D, w: number, h: number, rnd: Rnd, amount: number, alpha: number) {
  for (let i = 0; i < amount; i++) {
    ctx.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${alpha * rnd()})` : `rgba(0,0,0,${alpha * 1.6 * rnd()})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

/** One building-front tile. 1 tile = FACADE_TILE world units wide and tall. Row 0 of the texture is the roof color. */
export const FACADE_TILE: [number, number] = [4, 5.6];

export interface Facade {
  map: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
}

const facadeCache = new Map<string, Facade>();

/**
 * A building front: wall with brick lines, window frames, ledges between floors, and lit/dark windows.
 * style 0 = brick, 1 = concrete with wide windows, 2 = glass tower.
 */
export function facade(wall: number, style: 0 | 1 | 2, seed: number, litChance = 0.42): Facade {
  const key = `${wall}:${style}:${seed}:${litChance}`;
  const hit = facadeCache.get(key);
  if (hit) return hit;
  const W = 256;
  const H = 358;
  const rnd = seeded(seed);
  const [c, ctx] = canvas(W, H);
  const [e, ectx] = canvas(W, H);
  ctx.fillStyle = hex(wall);
  ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, rnd, 2200, 0.07);
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, W, H);

  const cols = style === 1 ? 3 : 4;
  const rows = 4;
  const cw = W / cols;
  const rh = (H - 6) / rows;
  // brick lines
  if (style === 0) {
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1;
    for (let y = 6; y < H; y += 7) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
      for (let x = (y / 7) % 2 ? 0 : 7; x < W; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 7);
        ctx.stroke();
      }
    }
  }
  if (style === 2) {
    ctx.fillStyle = 'rgba(120,160,220,0.12)';
    ctx.fillRect(0, 0, W, H);
  }
  // floors
  for (let r = 0; r < rows; r++) {
    const y0 = 6 + r * rh;
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fillRect(0, y0 + rh - 7, W, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, y0 + rh - 2, W, 2);
    for (let k = 0; k < cols; k++) {
      const pad = style === 2 ? 6 : style === 1 ? 10 : 16;
      const x = k * cw + pad;
      const y = y0 + (style === 2 ? 8 : 14);
      const w = cw - pad * 2;
      const h = rh - (style === 2 ? 18 : 32);
      // frame and sill
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x - 5, y + h + 3, w + 10, 4);
      const lit = rnd() < litChance;
      const warm = rnd() < 0.8;
      const glass = lit ? (warm ? ['#ffcf7a', '#ffe4a8', '#ffb35c'][Math.floor(rnd() * 3)] : ['#9fe8ff', '#c9b6ff'][Math.floor(rnd() * 2)]) : '#141a36';
      ctx.fillStyle = glass;
      ctx.fillRect(x, y, w, h);
      if (lit) {
        // emissive glow, a little uneven, with a curtain or silhouette sometimes
        const g = ectx.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, glass);
        g.addColorStop(1, warm ? '#a8662a' : '#3a6aa8');
        ectx.fillStyle = g;
        ectx.fillRect(x, y, w, h);
        if (rnd() < 0.45) {
          ectx.fillStyle = 'rgba(0,0,0,0.55)';
          ectx.fillRect(x, y, w * (0.25 + rnd() * 0.3), h);
        }
        if (rnd() < 0.15) {
          ectx.fillStyle = 'rgba(0,0,0,0.6)';
          ectx.fillRect(x + w * 0.55, y + h * 0.35, w * 0.18, h * 0.65);
          ectx.beginPath();
          ectx.arc(x + w * 0.64, y + h * 0.3, w * 0.09, 0, Math.PI * 2);
          ectx.fill();
        }
      } else {
        // dark glass reflects a little moonlight
        ctx.fillStyle = 'rgba(160,180,255,0.12)';
        ctx.fillRect(x, y, w * 0.4, h * 0.5);
      }
      // window bars
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x + w / 2 - 1, y, 2, h);
      ectx.fillStyle = '#000';
      ectx.fillRect(x + w / 2 - 1, y, 2, h);
      if (style !== 2) {
        ctx.fillRect(x, y + h * 0.45, w, 2);
        ectx.fillRect(x, y + h * 0.45, w, 2);
      }
    }
  }
  // roof color strip at the very top, used by the top and bottom faces of the box
  ctx.fillStyle = '#1b1f35';
  ctx.fillRect(0, 0, W, 6);
  const out = { map: tex(c), emissive: tex(e) };
  facadeCache.set(key, out);
  return out;
}

/** Roof surface: tar and gravel with tile seams, vents and stains. 1 tile = 2 world units. */
export function roofTexture(seed = 3): THREE.CanvasTexture {
  const rnd = seeded(seed);
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#3a4064';
  ctx.fillRect(0, 0, 256, 256);
  grain(ctx, 256, 256, rnd, 9000, 0.12);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const g = ctx.createRadialGradient(rnd() * 256, rnd() * 256, 0, rnd() * 256, rnd() * 256, 30 + rnd() * 40);
    g.addColorStop(0, 'rgba(0,0,0,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  return tex(c);
}

/** Wooden boards. */
export function woodTexture(): THREE.CanvasTexture {
  const rnd = seeded(11);
  const [c, ctx] = canvas(128, 128);
  ctx.fillStyle = '#8a5d3b';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    ctx.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,220,180'},${0.05 + rnd() * 0.08})`;
    ctx.fillRect(0, y, 128, 1 + rnd() * 2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(0, 62, 128, 3);
  return tex(c);
}

/** A far-away skyline strip: building outlines with tiny windows, on a transparent background. */
export function skylineTexture(seed: number, color: string, windowAlpha: number): THREE.CanvasTexture {
  const rnd = seeded(seed);
  const W = 2048;
  const H = 512;
  const [c, ctx] = canvas(W, H);
  let x = 0;
  while (x < W) {
    const w = 30 + rnd() * 90;
    const h = 120 + rnd() * 360;
    ctx.fillStyle = color;
    ctx.fillRect(x, H - h, w, h);
    if (rnd() < 0.25) ctx.fillRect(x + w / 2 - 2, H - h - 30 - rnd() * 40, 4, 40);
    for (let wy = H - h + 10; wy < H - 8; wy += 9)
      for (let wx = x + 5; wx < x + w - 5; wx += 7)
        if (rnd() < 0.3) {
          ctx.fillStyle = `rgba(255,${200 + Math.floor(rnd() * 40)},${120 + Math.floor(rnd() * 60)},${windowAlpha * (0.5 + rnd() * 0.5)})`;
          ctx.fillRect(wx, wy, 3, 4);
        }
    x += w + rnd() * 8;
  }
  const t = tex(c);
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** A soft round glow, for the moon halo, clouds and street lights. */
export function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)'): THREE.CanvasTexture {
  const [c, ctx] = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return tex(c);
}

/**
 * A box whose texture repeats by its real size, so windows stay the same size on every building.
 * The top and bottom faces use the plain roof strip at the top of the texture.
 */
export function tiledBox(w: number, h: number, d: number, tile: [number, number]): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  // face order: +x, -x, +y, -y, +z, -z; 4 vertices each
  const faceWidth = [d, d, w, w, w, w];
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      if (f === 2 || f === 3) {
        uv.setXY(i, 0.5, 0.995);
        continue;
      }
      const u = uv.getX(i) * (faceWidth[f] / tile[0]);
      const vv = 1 - (1 - uv.getY(i)) * (h / tile[1]);
      uv.setXY(i, u, vv);
    }
  }
  return g;
}

/** A box whose top face repeats a texture every `tile` world units (used for roof surfaces). */
export function topTiledBox(w: number, h: number, d: number, tile: number): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const sizes: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++)
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, (uv.getX(i) * sizes[f][0]) / tile, (uv.getY(i) * sizes[f][1]) / tile);
    }
  return g;
}
