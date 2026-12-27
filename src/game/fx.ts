// Little bursts of particles: dust when landing, sparkles for coins, smoke puffs, stars.
import * as THREE from 'three';
import { mat } from './style';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  max: number;
  size: number;
  gravity: number;
}

const geo = new THREE.BoxGeometry(1, 1, 1);

export class Effects {
  private pool: Particle[] = [];
  private next = 0;

  constructor(scene: THREE.Scene, count = 120) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat(0xffffff));
      mesh.visible = false;
      scene.add(mesh);
      this.pool.push({ mesh, vel: new THREE.Vector3(), life: 0, max: 1, size: 0.1, gravity: 0 });
    }
  }

  private emit(pos: THREE.Vector3, color: number, glow: number, vel: THREE.Vector3, life: number, size: number, gravity: number) {
    const p = this.pool[this.next];
    this.next = (this.next + 1) % this.pool.length;
    p.mesh.material = mat(color, glow);
    p.mesh.position.copy(pos);
    p.mesh.visible = true;
    p.vel.copy(vel);
    p.life = p.max = life;
    p.size = size;
    p.gravity = gravity;
  }

  dust(x: number, y: number, z: number, amount = 8) {
    for (let i = 0; i < amount; i++) {
      const a = (i / amount) * Math.PI * 2;
      this.emit(new THREE.Vector3(x, y + 0.05, z), 0x8a90b8, 0, new THREE.Vector3(Math.cos(a) * 2.2, 0.6 + Math.random(), Math.sin(a) * 2.2), 0.45, 0.14, -2);
    }
  }

  sparkle(x: number, y: number, z: number, color = 0xffcc33) {
    for (let i = 0; i < 12; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.4, Math.random() - 0.5).normalize().multiplyScalar(3 + Math.random() * 2);
      this.emit(new THREE.Vector3(x, y, z), color, 2, v, 0.6, 0.1, -6);
    }
  }

  puff(x: number, y: number, z: number) {
    for (let i = 0; i < 16; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5).multiplyScalar(4);
      this.emit(new THREE.Vector3(x, y + 0.5, z), 0xc8cce0, 0.3, v, 0.8, 0.28, 1);
    }
  }

  update(dt: number) {
    for (const p of this.pool) {
      if (!p.mesh.visible) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.setScalar(p.size * (p.life / p.max));
      p.mesh.rotation.x += dt * 5;
      p.mesh.rotation.y += dt * 4;
    }
  }
}
