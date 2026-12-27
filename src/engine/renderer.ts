// Sets up the 3D renderer: smooth edges (multisampling), soft glow (bloom), a gentle dark frame (vignette),
// and filmic colors. It watches the frame rate and lowers quality on slower devices to keep the game smooth.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js';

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
  let ratio = Math.min(devicePixelRatio, small ? 1 : 1.5);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 700);
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 2 : 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.45, 0.85);
  composer.addPass(bloom);
  const vignette = new ShaderPass(VignetteShader);
  vignette.uniforms.offset.value = 1.0;
  vignette.uniforms.darkness.value = 1.15;
  composer.addPass(vignette);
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

  // frame-rate watcher: first drop resolution, then the glow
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
