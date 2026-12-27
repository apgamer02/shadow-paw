// Sets up the 3D renderer with the soft "night glow" bloom effect.
// It watches the frame rate and lowers the picture quality on slower devices to keep the game smooth.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export interface Renderer {
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  render: () => void;
  /** Call every frame with the frame time; lowers quality if the game runs slowly. */
  adapt: (dt: number) => void;
}

export function createRenderer(canvas: HTMLCanvasElement, scene: THREE.Scene): Renderer {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  // High-resolution screens have 4x the pixels at full ratio, which is the most common cause of a choppy game.
  let ratio = Math.min(devicePixelRatio, small ? 1 : 1.25);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.45, 0.4, 0.85);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const resize = () => {
    const w = innerWidth;
    const h = innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();

  // frame-rate watcher
  let frames = 0;
  let elapsed = 0;
  let slowWindows = 0;
  const adapt = (dt: number) => {
    frames++;
    elapsed += dt;
    if (elapsed < 1.5) return;
    const fps = frames / elapsed;
    frames = 0;
    elapsed = 0;
    if (fps >= 48) {
      slowWindows = 0;
      return;
    }
    if (++slowWindows < 2) return;
    slowWindows = 0;
    if (ratio > 0.75) {
      ratio = Math.max(0.75, ratio - 0.25);
      resize();
    } else if (bloom.enabled) {
      bloom.enabled = false;
    }
  };

  return { renderer, camera, render: () => composer.render(), adapt };
}
