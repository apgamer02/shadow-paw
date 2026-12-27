// Starts the game: menu, mission loop, camera and on-screen display.
import * as THREE from 'three';
import './style.css';
import { MISSIONS } from './data/levels';
import { createRenderer } from './engine/renderer';
import { Input } from './engine/input';
import { animateCat, makeCat } from './game/characters';
import { DIFFICULTY, DIFFICULTY_ORDER, type Difficulty } from './game/difficulty';
import { collectCoin, dawnProgress, loseHeart, patrol, reachCheckpoint, startMission, tick, win, type MissionState } from './game/mission-state';
import { hasFallen, makeBody, step, type Body } from './game/physics';
import { saveResult } from './game/progress';
import { PALETTE } from './game/style';
import { buildWorld } from './game/world';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const mission = MISSIONS[0];
const scene = new THREE.Scene();
const { camera, render } = createRenderer($<HTMLCanvasElement>('game'), scene);
const world = buildWorld(scene, mission);
const miko = makeCat();
scene.add(miko.root);
const input = new Input($('stick'), $('knob'), $('btn-jump'));

let state: MissionState | null = null;
let body: Body = makeBody(mission.start);
let safeUntil = 0;
let time = 0;
const NIGHT = new THREE.Color(PALETTE.sky);
const DAWN = new THREE.Color(PALETTE.dawn);

// ---------- screens
function show(id: 'menu' | 'hud' | 'end') {
  for (const s of ['menu', 'hud', 'end']) $(s).hidden = s !== id;
}

function buildMenu() {
  $('mission-title').textContent = `Chapter ${mission.chapter}: ${mission.title}`;
  $('mission-intro').textContent = mission.intro;
  const row = $('difficulty');
  row.innerHTML = '';
  for (const d of DIFFICULTY_ORDER) {
    const b = document.createElement('button');
    b.className = 'btn';
    b.textContent = DIFFICULTY[d].label;
    b.onclick = () => begin(d);
    row.append(b);
  }
  show('menu');
}

let toastTimer = 0;
function toast(text: string, seconds = 2.5) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  toastTimer = seconds;
}

function updateHud(s: MissionState) {
  $('hearts').textContent = '❤️'.repeat(s.hearts) + '🖤'.repeat(s.maxHearts - s.hearts);
  $('coins').textContent = `🪙 ${s.coins} / ${s.totalCoins}`;
  const left = Math.ceil(s.timeLeft);
  $('sun-bar').style.width = `${dawnProgress(s) * 100}%`;
  $('sun-label').textContent = `🌅 Sunrise in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

function begin(d: Difficulty) {
  state = startMission(mission, d);
  world.coins.forEach((c) => (c.visible = true));
  world.guards.forEach((g) => ((g.t = 0), (g.dir = 1)));
  respawn();
  show('hud');
  if (DIFFICULTY[d].hints) toast(`🦉 Grandma Owl: ${mission.hint}`, 6);
}

function respawn() {
  if (!state) return;
  body = makeBody(mission.checkpoints[state.checkpoint] ?? mission.start);
  safeUntil = time + 1.5;
}

function finish(s: MissionState) {
  const end = $('end');
  const titles = { won: '🐾 Mission complete!', sunrise: '🌅 The sun came up!', 'out-of-hearts': '🙀 Spotted too many times!', playing: '' };
  $('end-title').textContent = titles[s.status];
  $('end-text').textContent =
    s.status === 'won'
      ? `${mission.outro} You found ${s.coins} of ${s.totalCoins} coins.`
      : s.status === 'sunrise'
        ? 'Miko had to rush home before Sam woke up. Try a little faster!'
        : 'The Rat Gang lookouts saw Miko. Wait for them to walk away, then sneak past.';
  if (s.status === 'won') saveResult(mission.id, s.difficulty, s.coins);
  show('end');
  end.querySelector('button')?.focus();
}

$('again').onclick = () => state && begin(state.difficulty);
$('to-menu').onclick = () => {
  state = null;
  buildMenu();
};

// ---------- game loop
const tmp = new THREE.Vector3();
const camTarget = new THREE.Vector3();
let last = performance.now();

function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  if (state && state.status === 'playing') {
    const inp = input.read();
    step(body, inp, dt, world.boxes);
    if (hasFallen(body)) {
      loseHeart(state);
      if (state.status === 'playing') toast('Whoops! Miko fell. Back to the last checkpoint.');
      respawn();
    }

    // lookouts
    const speedMul = DIFFICULTY[state.difficulty].guardSpeed;
    for (const g of world.guards) {
      const next = patrol(g.t, g.dir, g.speed * speedMul, g.from.distanceTo(g.to), dt);
      g.t = next.t;
      g.dir = next.dir;
      g.mesh.position.lerpVectors(g.from, g.to, g.t);
      tmp.subVectors(g.to, g.from).multiplyScalar(g.dir);
      g.mesh.rotation.y = Math.atan2(tmp.x, tmp.z);
      g.ring.position.set(g.mesh.position.x, g.mesh.position.y + 0.03, g.mesh.position.z);
      const dx = body.x - g.mesh.position.x;
      const dz = body.z - g.mesh.position.z;
      if (time > safeUntil && Math.hypot(dx, dz) < 1.0 && Math.abs(body.y - g.mesh.position.y) < 1.2) {
        loseHeart(state);
        if (state.status === 'playing') toast('👀 A lookout spotted you! Back to the checkpoint.');
        respawn();
      }
    }

    // coins
    for (const c of world.coins) {
      if (c.visible && Math.hypot(body.x - c.position.x, body.y + 0.6 - c.position.y, body.z - c.position.z) < 0.9) {
        c.visible = false;
        collectCoin(state);
      }
    }

    // checkpoints and goal
    mission.checkpoints.forEach(([x, y, z], i) => {
      if (i > state!.checkpoint && Math.hypot(body.x - x, body.z - z) < 1.6 && Math.abs(body.y - y) < 0.5) {
        reachCheckpoint(state!, i);
        toast('🚩 Checkpoint!');
      }
    });
    const [gx, gy, gz] = mission.goal;
    if (Math.hypot(body.x - gx, body.z - gz) < 1.2 && Math.abs(body.y - gy) < 0.6) win(state);

    tick(state, dt);
    updateHud(state);
    if (state.status !== 'playing') finish(state);

    // Miko's model follows the body
    const moving = Math.hypot(body.vx, body.vz);
    if (moving > 0.1) {
      const want = Math.atan2(body.vx, body.vz);
      let diff = want - miko.root.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      miko.root.rotation.y += diff * Math.min(1, dt * 14);
    }
    miko.root.position.set(body.x, body.y, body.z);
    miko.root.visible = time > safeUntil || Math.floor(time * 10) % 2 === 0;
    animateCat(miko, time, Math.min(1, moving / 6), !body.onGround);

    // the sky slowly turns orange as sunrise comes closer
    world.sky.copy(NIGHT).lerp(DAWN, Math.pow(dawnProgress(state), 3) * 0.8);
  } else {
    miko.root.position.set(body.x, body.y, body.z);
    miko.root.rotation.y = Math.sin(time * 0.5) * 0.6;
    animateCat(miko, time, 0, false);
  }

  // world animation
  for (const c of world.coins) c.rotation.y += dt * 3;
  world.kitten.root.position.y = mission.goal[1] + Math.abs(Math.sin(time * 4)) * 0.15;
  animateCat(world.kitten, time, 0, false);

  if (toastTimer > 0 && (toastTimer -= dt) <= 0) $('toast').hidden = true;

  // camera follows from behind and above
  camTarget.set(body.x, body.y + 1, body.z);
  tmp.set(body.x, body.y + 5.5, body.z + 8.5);
  camera.position.lerp(tmp, Math.min(1, dt * 4));
  camera.lookAt(camTarget);
  world.sun.position.set(body.x + 6, body.y + 14, body.z + 8);
  world.sun.target.position.set(body.x, body.y, body.z);

  render();
  requestAnimationFrame(frame);
}

camera.position.set(body.x, body.y + 5.5, body.z + 8.5);
buildMenu();
requestAnimationFrame(frame);
(window as unknown as { __game: unknown }).__game = { get state() { return state; }, get body() { return body; } };
