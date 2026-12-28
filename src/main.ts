// Starts the game: menu, how-to-play, mission loop, camera and on-screen display.
import * as THREE from 'three';
import './style.css';
import { MISSIONS } from './data/levels';
import { createRenderer } from './engine/renderer';
import { Input } from './engine/input';
import { Audio } from './engine/audio';
import { Effects } from './game/fx';
import { CRUMBLE_SHAKE, Obstacles } from './game/obstacles';
import { ObstacleView } from './game/obstacle-view';
import { animateCat, makeAcorn, makeCape, makeCat, makeCheeseRobot, makeCheeseTwin, makeCheeseWheel, makeDog, makeFish, makeGull, makeRatShip, makeScroll, makeSqueaks, makeStinkyCheese, makeYarnHook, type RobotModel, type ShipModel } from './game/characters';
import { cannonInReach, corkCannon, createShip, deckY, onDeck, rockPush, SHIP, shipHp, updateShip, type ShipState } from './game/ship';
import { makeSense, senseGlow, startSense, updateSense } from './game/sense';
import { createGull, fishPoint, updateGull, type GullState } from './game/gull';
import { createRobot, gearInReach, gearPoint, pushOut, ROBOT, robotHp, robotMaxHp, updateRobot, yankGear, type RobotState } from './game/robot';
import { createTwins, hitTwin, lobPoint, towerTop, TWINS, twinsHp, twinsMaxHp, updateTwins, type TwinsState } from './game/twins';
import { acornPoint, createSqueaks, hitSqueaks, SQUEAKS, updateSqueaks, type SqueaksState } from './game/squeaks';
import { BOSS, createBoss, hitBoss, updateBoss, type BossState, type Power } from './game/boss';
import { DIFFICULTY, DIFFICULTY_ORDER, type Difficulty } from './game/difficulty';
import {
  collectCoin,
  dawnProgress,
  hitLookout,
  lookoutContact,
  loseHeart,
  patrol,
  reachCheckpoint,
  startMission,
  tick,
  win,
  SWIPE_RANGE,
  type MissionState,
} from './game/mission-state';
import { groundUnder, hasFallen, hookInReach, makeBody, PHYS, step, WATER_GROUND, type Body } from './game/physics';
import { loadProgress, saveResult } from './game/progress';
import { deviceKind, feedbackText, feedbackUrl, gatePassed, KINDS, makeGate, type FeedbackKind } from './game/feedback';
import { buildWorld } from './game/world';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

// which mission to play: ?m=<mission id>, otherwise the first one
const missionIndex = Math.max(0, MISSIONS.findIndex((m) => m.id === new URLSearchParams(location.search).get('m')));
const mission = MISSIONS[missionIndex];
const nextMission = MISSIONS[missionIndex + 1];
const goToMission = (id: string) => {
  const u = new URL(location.href);
  u.searchParams.set('m', id);
  u.searchParams.set('play', state?.difficulty ?? 'medium');
  location.href = u.toString();
};
const scene = new THREE.Scene();
const { renderer, camera, render, adapt } = createRenderer($<HTMLCanvasElement>('game'), scene);
const world = buildWorld(scene, mission, renderer);
const miko = makeCat();
scene.add(miko.root);
const input = new Input($('stick'), $('knob'), $('btn-jump'), $('btn-swipe'), $('btn-run'));
const obs = new Obstacles(mission);
const obsView = new ObstacleView(scene, obs);
const fx = new Effects(scene);
const audio = new Audio();
const allBoxes = () => [...world.boxes, ...obs.boxes(), ...(sh ? [sh.box] : [])];
const powers = new Set<Power>();
const maxJumps = () => (powers.has('doubleJump') ? 2 : 1);

// ---------- boss
let boss: BossState | null = null;
const dog = mission.boss?.kind === 'brutus' ? makeDog() : null;
if (dog) scene.add(dog.root);
const DOG_FUR = new THREE.Color(0x9a6a44);
const DOG_ANGRY = new THREE.Color(0xc0281c);
const dazeStars = new THREE.Group();
for (let i = 0; i < 4; i++) {
  const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
  const a = (i / 4) * Math.PI * 2;
  st.position.set(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7);
  dazeStars.add(st);
}
dazeStars.visible = false;
scene.add(dazeStars);
const scroll = makeScroll();
scroll.visible = false;
scene.add(scroll);
const scrollBeam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.4, 0.8, 12, 16, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
);
scrollBeam.visible = false;
scene.add(scrollBeam);
let bossSeen = false;

// ---------- Squeaks the Rat Scout (Mission 3)
let sq: SqueaksState | null = null;
const rat = mission.boss?.kind === 'squeaks' ? makeSqueaks() : null;
if (rat) scene.add(rat.root);
// acorns in flight, each with a red target ring on the roof where it will land
const acornPool: { nut: THREE.Group; ring: THREE.Mesh }[] = [];
const ringGeo = new THREE.RingGeometry(0.55, 0.85, 28);
function acornSlot(i: number) {
  while (acornPool.length <= i) {
    const nut = makeAcorn();
    nut.scale.setScalar(1.6);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xff3344, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    scene.add(nut, ring);
    acornPool.push({ nut, ring });
  }
  return acornPool[i];
}
const POWER_TEXT: Record<Power, string> = {
  doubleJump: '⚡ NEW POWER: DOUBLE JUMP! Press jump again while you are in the air to jump even higher!',
  grapplingYarn: '⚡ NEW POWER: GRAPPLING YARN! Jump near a glowing pink hook, then press jump AGAIN: your yarn swings you to it, and you fly on!',
  splashDash: '⚡ NEW POWER: SPLASH DASH! Keep running and Miko runs right on top of the water! Stop, and she sinks, so keep those paws moving.',
  catSense: '⚡ NEW POWER: CAT-SENSE! Press C (or SENSE) to see hidden things for a few seconds: secret paths, hidden traps and more.',
  glideCape: '⚡ NEW POWER: GLIDE CAPE! Jump, double jump, then press jump ONE more time: your cape opens and you float down slowly and fly far. Press jump again to close it and drop. Open it over warm air to rise up!',
  wallRun: '⚡ NEW POWER: WALL RUN! Jump next to a wall with glowing purple paw marks and keep running. Miko runs along the wall! Press jump at the end to leap off.',
};
let wallSparkle = 0;

// ---------- the Cheese Twins (Chapter 2, Mission 1)
let tw: TwinsState | null = null;
const twinModels = mission.boss?.kind === 'twins' ? [makeCheeseTwin('cheddar'), makeCheeseTwin('brie')] : [];
twinModels.forEach((t) => scene.add(t.root));
const wheelPool: THREE.Group[] = [];
const lobPool: { ball: THREE.Group; ring: THREE.Mesh }[] = [];
function wheelSlot(i: number) {
  while (wheelPool.length <= i) {
    const w = makeCheeseWheel(TWINS.wheelRadius);
    scene.add(w);
    wheelPool.push(w);
  }
  return wheelPool[i];
}
function lobSlot(i: number) {
  while (lobPool.length <= i) {
    const ball = makeStinkyCheese();
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xff3344, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    scene.add(ball, ring);
    lobPool.push({ ball, ring });
  }
  return lobPool[i];
}

// ---------- yarn hooks (Grappling Yarn power)
const allHooks = [...(mission.hooks ?? []), ...obs.hookPoints];
const hookModels = allHooks.map((h) => {
  const m = makeYarnHook();
  m.position.set(...h);
  scene.add(m);
  return m;
});
// the wire a pulley lantern slides along
for (const h of mission.slideHooks ?? []) {
  const a = new THREE.Vector3(...h.from).add(new THREE.Vector3(0, 0.55, 0));
  const b = new THREE.Vector3(...h.to).add(new THREE.Vector3(0, 0.55, 0));
  const dir = b.clone().sub(a);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, dir.length() + 3, 6), new THREE.MeshBasicMaterial({ color: 0x9aa3c0 }));
  wire.position.copy(a).add(b).multiplyScalar(0.5);
  wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  scene.add(wire);
}
const yarnLine = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), new THREE.MeshBasicMaterial({ color: 0xff7ad8 }));
yarnLine.visible = false;
scene.add(yarnLine);
const yarnHooks = () => (powers.has('grapplingYarn') ? allHooks : []);

// ---------- Big Cheese's robot (Chapter 2, Mission 2)
let rb: RobotState | null = null;
let robotModel: RobotModel | null = null;
/** Gears yanked out, flying off in an arc. */
const flyingGears: { g: THREE.Group; vx: number; vy: number; vz: number; t: number }[] = [];
/** The yarn shows for a moment when it yanks a gear. */
let yankLine: { to: THREE.Vector3; t: number } | null = null;
const wavePool: THREE.Mesh[] = [];
function waveSlot(i: number) {
  while (wavePool.length <= i) {
    const w = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, ROBOT.waveHeight, 48, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    scene.add(w);
    wavePool.push(w);
  }
  return wavePool[i];
}
// Shade, watching from a far roof at the end of the chapter: a dark masked cat with glowing eyes
if (mission.shade) {
  const shade = makeCat(0x15131f, false);
  const mask = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.07, 8, 32), new THREE.MeshStandardMaterial({ color: 0x5a2a8a, emissive: 0x5a2a8a, emissiveIntensity: 0.6 }));
  mask.position.set(0, 1.42, 0.3);
  mask.rotation.x = Math.PI / 2 - 0.1;
  shade.body.add(mask);
  shade.root.position.set(...mission.shade);
  shade.root.rotation.y = 0;
  shade.root.scale.setScalar(1.2);
  scene.add(shade.root);
}
// ---------- Captain Gull (Chapter 3, Mission 1)
let gl: GullState | null = null;
const gullModel = mission.boss?.kind === 'gull' ? makeGull() : null;
if (gullModel) scene.add(gullModel.root);
const fishPool: { fish: THREE.Group; ring: THREE.Mesh }[] = [];
function fishSlot(i: number) {
  while (fishPool.length <= i) {
    const fish = makeFish();
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xff3344, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    scene.add(fish, ring);
    fishPool.push({ fish, ring });
  }
  return fishPool[i];
}
let spray = 0;

// ---------- the Rat Ship (Chapter 3, Mission 2)
const SHIP_LEN = SHIP.length;
const SHIP_W = SHIP.width;
const SHIP_DECK = SHIP.deck;
let sh: ShipState | null = null;
let shipModel: ShipModel | null = null;
/** A push that lasts a moment (the ship rocking Miko overboard). */
let knock: { x: number; z: number; until: number } | null = null;
let rockAnim = 0;
let scrollBaseY: number | null = null;
// ---------- Cat-Sense
const sense = makeSense();
let sensedOnce = false;
// Miko's Glide Cape
const cape = makeCape();
cape.position.set(0, 1.12, -0.2);
miko.body.add(cape);
cape.visible = false;
// Miko's attacks
let facing = 0;
let combo = 0;
let comboUntil = 0;
let dashUntil = 0;
let dashReadyAt = 0;
let dashHit = false;
let dashDir = { x: 0, z: -1 };
let shake = 0;
let hitStop = 0;
let bossHintCooldown = 0;

// floating damage numbers and words over the 3D scene
const pops: { el: HTMLElement; pos: THREE.Vector3; t: number }[] = [];
function pop(text: string, x: number, y: number, z: number, color = '#ffe066', big = false) {
  const el = document.createElement('div');
  el.className = 'pop' + (big ? ' big' : '');
  el.textContent = text;
  el.style.color = color;
  document.body.append(el);
  pops.push({ el, pos: new THREE.Vector3(x, y, z), t: 0 });
}
const projected = new THREE.Vector3();
function updatePops(dt: number) {
  for (let i = pops.length - 1; i >= 0; i--) {
    const q = pops[i];
    q.t += dt;
    q.pos.y += dt * 1.2;
    projected.copy(q.pos).project(camera);
    q.el.style.transform = `translate(${((projected.x + 1) / 2) * innerWidth}px, ${((1 - projected.y) / 2) * innerHeight}px) translate(-50%, -50%) scale(${1 + Math.min(0.3, q.t * 2)})`;
    q.el.style.opacity = String(Math.max(0, 1 - q.t / 0.9));
    if (q.t > 0.9) {
      q.el.remove();
      pops.splice(i, 1);
    }
  }
}
/** Camera angle around Miko. 0 = behind, looking forward. */
let yaw = 0;
let squash = 0;
let dustTimer = 0;
const cracked = new Set<number>();
$('btn-mute').textContent = audio.muted ? '🔇' : '🔊';
$('btn-mute').onclick = () => ($('btn-mute').textContent = audio.toggleMute() ? '🔇' : '🔊');
addEventListener('keydown', (e) => e.code === 'KeyM' && !feedbackOpen && ($('btn-mute').textContent = audio.toggleMute() ? '🔇' : '🔊'));

// ---------- feedback: a kid writes it, a grown-up sends it (see src/game/feedback.ts). The game itself sends nothing.
let feedbackOpen = false;
let fbKind: FeedbackKind = 'bug';
let fbGate = makeGate();
function feedbackNow() {
  const where = state
    ? `checkpoint ${state.checkpoint + 1} of ${mission.checkpoints.length}${bossSeen ? ', during the boss fight' : ''}${state.status !== 'playing' ? `, mission ended (${state.status})` : ''}`
    : 'on the menu';
  return {
    kind: fbKind,
    text: $<HTMLTextAreaElement>('fb-text').value,
    mission: `${mission.id} (${mission.title})`,
    difficulty: state ? DIFFICULTY[state.difficulty].label : undefined,
    where,
    device: deviceKind(innerWidth, innerHeight, input.touch),
    screen: `${innerWidth}x${innerHeight}`,
    version: __GAME_VERSION__,
  };
}
function openFeedback() {
  feedbackOpen = true;
  fbGate = makeGate();
  $('fb-step1').hidden = false;
  $('fb-step2').hidden = true;
  $('fb-done').hidden = true;
  $('fb-gate-wrong').hidden = true;
  $<HTMLInputElement>('fb-gate').value = '';
  $('fb-gate-q').textContent = fbGate.question;
  const kinds = $('fb-kinds');
  kinds.innerHTML = '';
  for (const k of KINDS) {
    const b = document.createElement('button');
    b.className = 'btn ghost' + (k.kind === fbKind ? ' on' : '');
    b.textContent = k.label;
    b.onclick = () => {
      fbKind = k.kind;
      kinds.querySelectorAll('.btn').forEach((x) => x.classList.toggle('on', x === b));
    };
    kinds.append(b);
  }
  $('feedback').hidden = false;
  $<HTMLTextAreaElement>('fb-text').focus();
}
function closeFeedback() {
  feedbackOpen = false;
  $('feedback').hidden = true;
  input.read();
  last = performance.now();
}
$('fb-menu').onclick = openFeedback;
$('fb-end').onclick = openFeedback;
$('fb-hud').onclick = openFeedback;
$('fb-cancel').onclick = closeFeedback;
$('fb-next').onclick = () => {
  $('fb-step1').hidden = true;
  $('fb-step2').hidden = false;
  $<HTMLInputElement>('fb-gate').focus();
};
$('fb-back').onclick = () => {
  $('fb-step2').hidden = true;
  $('fb-step1').hidden = false;
};
function gateOk(): boolean {
  const ok = gatePassed(fbGate, $<HTMLInputElement>('fb-gate').value);
  $('fb-gate-wrong').hidden = ok;
  return ok;
}
$('fb-send').onclick = () => {
  if (!gateOk()) return;
  window.open(feedbackUrl(feedbackNow()), '_blank', 'noopener');
  $('fb-done').textContent = '✅ GitHub opened in a new tab. Check the words, then press "Create". Thank you!';
  $('fb-done').hidden = false;
  $<HTMLTextAreaElement>('fb-text').value = '';
};
$('fb-copy').onclick = async () => {
  if (!gateOk()) return;
  try {
    await navigator.clipboard.writeText(feedbackText(feedbackNow()));
    $('fb-done').textContent = '📋 Copied! Paste it in a message to the people who make the game.';
  } catch {
    $('fb-done').textContent = 'Copying did not work on this device. Please use "Open GitHub to send".';
  }
  $('fb-done').hidden = false;
};

// A soft light that follows Miko so the player can always see the cat.
const heroLight = new THREE.PointLight(0xbfd8ff, 4, 6);
scene.add(heroLight);

// The glowing arc of Miko's paw swipe.
const swipeArc = new THREE.Mesh(
  new THREE.RingGeometry(0.7, 1.15, 20, 1, Math.PI * 0.15, Math.PI * 0.7),
  new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
);
swipeArc.rotation.x = -Math.PI / 2;
const swipeHolder = new THREE.Group();
swipeHolder.add(swipeArc);
scene.add(swipeHolder);
let swipeTime = -1;
let swipeReadyAt = 0;

// A dark spot on the roof right under Miko, so you can see where you will land.
const landSpot = new THREE.Mesh(
  new THREE.CircleGeometry(0.45, 20),
  new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false }),
);
landSpot.rotation.x = -Math.PI / 2;
scene.add(landSpot);

// A glowing arrow above Miko that points to the kitten.
const arrow = new THREE.Group();
// It lies flat on the roof a little ahead of Miko, like a painted arrow.
const arrowMat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.7, depthWrite: false });
const head = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.6, 3), arrowMat);
head.rotation.x = Math.PI / 2;
head.scale.set(1, 1, 0.15);
head.position.z = 0.3;
const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.5), arrowMat);
tail.position.z = -0.2;
arrow.add(head, tail);
scene.add(arrow);

let state: MissionState | null = null;
let body: Body = makeBody(mission.start);
let safeUntil = 0;
let time = 0;
let accumulator = 0;
/** Where Miko was one physics step ago, so drawing can blend smoothly between steps. */
const prevPos = new THREE.Vector3();
/** Where Miko is drawn this frame. */
const drawPos = new THREE.Vector3();
const shadowSnap = new THREE.Vector3();
let shownHowTo = false;
const tipsShown = new Set<number>();

// ---------- screens
type ScreenId = 'menu' | 'howto' | 'hud' | 'end';
function show(id: ScreenId) {
  for (const s of ['menu', 'howto', 'hud', 'end'] as const) $(s).hidden = s !== id;
}

function buildMenu() {
  $('mission-title').textContent = `Chapter ${mission.chapter}, Mission ${missionIndex + 1}: ${mission.title}`;
  $('mission-intro').textContent = mission.intro;
  const done = loadProgress();
  const list = $('missions');
  list.innerHTML = '';
  MISSIONS.forEach((m, i) => {
    const b = document.createElement('button');
    b.className = 'btn ghost' + (i === missionIndex ? ' current' : '');
    const finished = Object.values(done[m.id] ?? {}).some((r) => r?.completed);
    b.textContent = `${finished ? '✅ ' : ''}${i + 1}. ${m.title}`;
    b.onclick = () => i !== missionIndex && goToMission(m.id);
    list.append(b);
  });
  const row = $('difficulty');
  row.innerHTML = '';
  for (const d of DIFFICULTY_ORDER) {
    const b = document.createElement('button');
    b.className = 'btn';
    b.textContent = DIFFICULTY[d].label;
    b.onclick = () => (shownHowTo ? begin(d) : howTo(d));
    row.append(b);
  }
  show('menu');
}

function howTo(d: Difficulty) {
  $('howto-goal').textContent = mission.objective;
  $('keys-desktop').hidden = input.touch;
  $('keys-touch').hidden = !input.touch;
  $('go').onclick = () => {
    shownHowTo = true;
    begin(d);
  };
  show('howto');
  $('go').focus();
}

let toastTimer = 0;
function toast(text: string, seconds = 3) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  toastTimer = seconds;
}

function updateHud(s: MissionState) {
  $('hearts').textContent = '❤️'.repeat(s.hearts) + '🖤'.repeat(s.maxHearts - s.hearts);
  $('coins').textContent = `🪙 ${s.coins} / ${s.totalCoins}`;
  $('chased').textContent = s.totalLookouts ? `🐀 ${s.chased} / ${s.totalLookouts} chased away` : '';
  const left = Math.ceil(s.timeLeft);
  $('sun-bar').style.width = `${dawnProgress(s) * 100}%`;
  $('sun-label').textContent = `🌅 Sunrise in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const dist = Math.round(Math.hypot(body.x - mission.goal[0], body.z - mission.goal[2]));
  $('objective').textContent = `🎯 ${mission.objective}  (${dist} m)`;
}

function begin(d: Difficulty) {
  audio.unlock();
  obs.reset();
  powers.clear();
  for (const pw of mission.startPowers ?? []) powers.add(pw);
  const bossHp = mission.boss ? Math.round(mission.boss.health * DIFFICULTY[d].bossHealth) : 0;
  boss = mission.boss?.kind === 'brutus' ? createBoss(mission.boss, bossHp) : null;
  sq = mission.boss?.kind === 'squeaks' ? createSqueaks(mission.boss, bossHp) : null;
  tw = mission.boss?.kind === 'twins' ? createTwins(mission.boss, bossHp) : null;
  rb = mission.boss?.kind === 'robot' ? createRobot(mission.boss, bossHp) : null;
  gl = mission.boss?.kind === 'gull' ? createGull(mission.boss, bossHp) : null;
  sh = mission.boss?.kind === 'ship' ? createShip(mission.boss, bossHp) : null;
  if (shipModel) scene.remove(shipModel.root);
  shipModel = sh ? makeRatShip(SHIP_LEN, SHIP_W, SHIP_DECK, sh.cannons.map((c) => c.at)) : null;
  if (shipModel) scene.add(shipModel.root);
  scrollBaseY = null;
  knock = null;
  if (robotModel) scene.remove(robotModel.root);
  robotModel = rb ? makeCheeseRobot(rb.gears.length, ROBOT.gearOut, ROBOT.gearHeight) : null;
  if (robotModel) {
    scene.add(robotModel.root);
    robotModel.gears.forEach((g, k) => robotModel!.sockets[k].add(g));
  }
  for (const f of flyingGears) scene.remove(f.g);
  flyingGears.length = 0;
  twinModels.forEach((t) => (t.slice.visible = false));
  if (rat) {
    rat.flag.visible = false;
    rat.root.visible = true;
  }
  $('boss-title').textContent = mission.boss ? `${({ squeaks: '🐀', twins: '🧀', brutus: '🐶', robot: '🤖', gull: '🐦', ship: '🏴‍☠️' } as const)[mission.boss.kind]} ${mission.boss.name.toUpperCase()}` : '';
  bossSeen = false;
  scroll.visible = scrollBeam.visible = false;
  $('boss').hidden = true;
  cracked.clear();
  yaw = 0;
  state = startMission(mission, d);
  world.coins.forEach((c) => (c.visible = true));
  for (const g of world.guards) {
    Object.assign(g, { t: 0, dir: 1, dizzy: 0, gone: false, leaving: 0 });
    g.mesh.visible = true;
    g.mesh.scale.setScalar(1.35);
  }
  tipsShown.clear();
  respawn();
  $('keys-hint').hidden = input.touch;
  show('hud');
  if (DIFFICULTY[d].hints) toast(`🦉 Grandma Owl: ${mission.hint}`, 6);
}

function respawn() {
  if (!state) return;
  if (boss && boss.phase !== 'defeated') Object.assign(boss, { x: boss.data.start[0], z: boss.data.start[1], phase: 'prowl', timer: 0, rage: 0, chain: 0 });
  if (gl) gl.fish.length = 0;
  if (sh) sh.balls.length = 0;
  knock = null;
  if (rb) {
    rb.waves.length = 0;
    if (!rb.defeated) Object.assign(rb, { x: rb.data.start[0], z: rb.data.start[1], phase: 'walk', timer: ROBOT.walkTime, stomps: 0 });
  }
  if (tw) {
    tw.wheels.length = 0;
    tw.lobs.length = 0;
    tw.rollTimer = Math.max(tw.rollTimer, 1.5);
  }
  if (sq) {
    sq.acorns.length = 0;
    sq.throwTimer = Math.max(sq.throwTimer, 1.5);
  }
  body = makeBody(mission.checkpoints[state.checkpoint] ?? mission.start);
  safeUntil = time + 1.5;
}

function finish(s: MissionState) {
  const titles = { won: '🐾 Mission complete!', sunrise: '🌅 The sun came up!', 'out-of-hearts': '🙀 Caught too many times!', playing: '' };
  $('end-title').textContent = titles[s.status];
  $('end-text').textContent =
    s.status === 'won'
      ? `${mission.outro} You found ${s.coins} of ${s.totalCoins} coins and chased away ${s.chased} of ${s.totalLookouts} lookouts.`
      : s.status === 'sunrise'
        ? 'Miko had to rush home before Sam woke up. Try a little faster!'
        : 'Watch out for the Rat Gang lookouts. Sneak past when they walk away, or hit them twice (pounce or swipe) to chase them away.';
  if (s.status === 'won') saveResult(mission.id, s.difficulty, s.coins);
  $('next').hidden = !(s.status === 'won' && nextMission);
  if (s.status === 'won' && nextMission) $('next').textContent = `Next: ${nextMission.title} ▶`;
  show('end');
  $('again').focus();
}

$('again').onclick = () => state && begin(state.difficulty);
$('next').onclick = () => nextMission && goToMission(nextMission.id);
$('to-menu').onclick = () => {
  state = null;
  buildMenu();
};

// ---------- hitting a lookout (pounce or paw swipe)
function hit(s: MissionState, g: (typeof world.guards)[number]) {
  const r = hitLookout(s, g.dizzy);
  g.dizzy = r.dizzy;
  audio.play(r.chasedAway ? 'shoo' : 'bonk');
  fx.sparkle(g.mesh.position.x, g.mesh.position.y + 1.2, g.mesh.position.z, 0xffe066);
  if (r.chasedAway) {
    fx.puff(g.mesh.position.x, g.mesh.position.y, g.mesh.position.z);
    g.gone = true;
    g.leaving = 0.001;
    toast('🐀💨 Shoo! The lookout ran home to the Rat Gang!', 2.5);
  } else {
    toast('💫 Bonk! The lookout is dizzy. Hit it again to chase it away, or sneak past!', 3);
  }
}

// ---------- the boss fight. Returns true if Miko got hurt (and was sent back).
function bossHint(text: string) {
  if (bossHintCooldown > 0) return;
  bossHintCooldown = 2.5;
  toast(text, 2.6);
}

function damageBoss(_s: MissionState, amount: number, pounce: boolean) {
  if (!boss) return;
  const r = hitBoss(boss, amount, body.x, body.z, pounce);
  if (!r.dealt) return;
  hitStop = r.countered ? 0.12 : 0.06;
  shake = r.countered ? 0.5 : 0.25;
  audio.play(r.countered ? 'shoo' : 'bonk');
  fx.sparkle(boss.x, boss.y + 1.3, boss.z, r.countered ? 0x9fe8ff : 0xffe066);
  pop(r.countered ? `COUNTER! -${r.dealt}` : `-${r.dealt}`, boss.x, boss.y + 2.2, boss.z, r.countered ? '#9fe8ff' : r.dealt > 1 ? '#ff9a3c' : '#ffe066', r.countered || r.dealt > 1);
  if (r.countered) toast('⚡ COUNTER! You pounced right as he was about to charge. He is dazed. Claw him!', 2.6);
  if (r.furious) toast('😡 Brutus is FURIOUS! He is faster now and charges twice. Keep hiding behind crates!', 3.5);
  if (r.defeated) {
    fx.puff(boss.x, boss.y, boss.z);
    shake = 0.6;
    const a = boss.data.arena;
    toast('🏆 You beat Brutus! He sits down, wags his tail and drops the stolen Shadow Paw scroll. Grab it!', 4);
    pop('Woof! Friends? 💕', boss.x, boss.y + 2.6, boss.z, '#ffffff', true);
    scroll.position.set(a.x, a.top + 1.2, a.z);
    scroll.visible = scrollBeam.visible = true;
    scrollBeam.position.set(a.x, a.top + 6, a.z);
    $('boss').hidden = true;
  }
}

function simulateBoss(s: MissionState, dt: number): boolean {
  if (!boss) return false;
  const rules = DIFFICULTY[s.difficulty];
  const a = boss.data.arena;
  const onArena = Math.abs(body.x - a.x) < a.w / 2 && Math.abs(body.z - a.z) < a.d / 2 && Math.abs(body.y - a.top) < 3;
  if (onArena && !bossSeen && boss.phase !== 'defeated') {
    bossSeen = true;
    $('boss').hidden = false;
  }
  bossHintCooldown = Math.max(0, bossHintCooldown - dt);
  const crates = mission.crates ?? [];

  // the pounce-dash hits once
  if (time < dashUntil && !dashHit && boss.phase !== 'defeated' && Math.hypot(body.x - boss.x, body.z - boss.z) < BOSS.radius + 0.8 && Math.abs(body.y - boss.y) < 1.4) {
    dashHit = true;
    dashUntil = time;
    damageBoss(s, 2, true);
  }

  // Miko can't walk through Brutus: push Miko out of his body
  if (boss.phase !== 'defeated') {
    const dx = body.x - boss.x;
    const dz = body.z - boss.z;
    const d = Math.hypot(dx, dz);
    const min = BOSS.radius + 0.35;
    if (d < min && d > 0.001 && body.y < boss.y + BOSS.height) {
      body.x = boss.x + (dx / d) * min;
      body.z = boss.z + (dz / d) * min;
    }
  }

  for (const e of updateBoss(boss, dt, body, crates, rules.guardSpeed, rules.bossStun)) {
    if (e === 'angry') {
      audio.play('hurt');
      bossHint('😡 He is getting ANGRY! Hide behind a crate, or press SHIFT+F to pounce right now and COUNTER!');
    }
    if (e === 'charge') audio.play('swipe');
    if (e === 'crash') {
      audio.play('crack');
      fx.dust(boss.x + boss.dirX, boss.y, boss.z + boss.dirZ, 16);
      shake = 0.45;
      pop('CRASH!', boss.x, boss.y + 2, boss.z, '#ffffff', true);
      bossHint('💫 He crashed! He is DAZED: your claws do DOUBLE damage. Swipe him with F!');
    }
    if (e === 'skid') bossHint('😮‍💨 He missed and is out of breath. Attack now!');
    if (e === 'swat-windup') bossHint('🐾 His paw is up! Step away!');
    if (e === 'lost') {
      pop('?', boss.x, boss.y + 2.3, boss.z, '#ffffff', true);
      bossHint('🙈 He lost you! Stay hidden behind the crate while he calms down.');
    }
    if (e === 'calm') bossHint('😌 He calmed down. Sneak out and claw him!');
    if (e === 'hit-miko' && time > safeUntil) {
      shake = 0.4;
      hurt(s, '🐶 Brutus got you! Watch his mood: hide when he is angry, step away when his paw is up.');
      return true;
    }
  }
  // grab the scroll
  if (scroll.visible && Math.hypot(body.x - scroll.position.x, body.z - scroll.position.z) < 1.2 && Math.abs(body.y + 0.8 - scroll.position.y) < 1.2) {
    scroll.visible = scrollBeam.visible = false;
    powers.add(boss.data.reward);
    audio.play('win');
    fx.sparkle(body.x, body.y + 1, body.z, 0xffe9a0);
    toast(POWER_TEXT[boss.data.reward], 6);
  }
  return false;
}

// ---------- the Squeaks fight. Returns true if Miko got hurt (and was sent back).
function damageSqueaks(amount: number) {
  if (!sq) return;
  const r = hitSqueaks(sq, amount);
  if (!r.dealt) return;
  hitStop = 0.06;
  shake = 0.25;
  audio.play('bonk');
  fx.sparkle(sq.x, sq.y + 1.2, sq.z, 0xffe066);
  pop(`-${r.dealt}`, sq.x, sq.y + 2, sq.z, r.dealt > 1 ? '#ff9a3c' : '#ffe066', r.dealt > 1);
  if (r.frantic) toast('😤 Squeaks is FRANTIC! He throws three acorns at once now. Keep moving!', 3.5);
  if (r.defeated) {
    fx.puff(sq.x, sq.y, sq.z);
    shake = 0.6;
    const a = sq.data.arena;
    rat!.flag.visible = true;
    toast('🏆 You beat Squeaks! He waves a white flag and drops the stolen Shadow Paw scroll. Grab it!', 4);
    pop('Okay, okay! You win! 🏳️', sq.x, sq.y + 2.4, sq.z, '#ffffff', true);
    scroll.position.set(a.x, a.top + 1.2, a.z);
    scroll.visible = scrollBeam.visible = true;
    scrollBeam.position.set(a.x, a.top + 6, a.z);
    $('boss').hidden = true;
  }
}

function simulateSqueaks(s: MissionState, dt: number): boolean {
  if (!sq) return false;
  const rules = DIFFICULTY[s.difficulty];
  const a = sq.data.arena;
  const onArena = Math.abs(body.x - a.x) < a.w / 2 && Math.abs(body.z - a.z) < a.d / 2 && body.y > a.top - 1;
  if (onArena && !bossSeen && sq.phase !== 'defeated') {
    bossSeen = true;
    $('boss').hidden = false;
  }
  bossHintCooldown = Math.max(0, bossHintCooldown - dt);
  const near = Math.hypot(body.x - sq.x, body.z - sq.z);
  // the pounce-dash hits once
  if (time < dashUntil && !dashHit && sq.phase === 'panic' && near < SQUEAKS.radius + 0.9 && Math.abs(body.y - sq.y) < 1.2) {
    dashHit = true;
    dashUntil = time;
    damageSqueaks(2);
  }
  // Miko can't walk through Squeaks
  if (sq.phase !== 'leap' && near < SQUEAKS.radius + 0.3 && near > 0.001 && Math.abs(body.y - sq.y) < SQUEAKS.height) {
    body.x = sq.x + ((body.x - sq.x) / near) * (SQUEAKS.radius + 0.3);
    body.z = sq.z + ((body.z - sq.z) / near) * (SQUEAKS.radius + 0.3);
  }
  const ground = groundUnder(body.x, body.z, body.y + 0.05, allBoxes()) ?? body.y;
  for (const e of updateSqueaks(sq, dt, body, ground, rules.guardSpeed, rules.bossStun, mission.crates ?? [])) {
    if (e === 'throw') {
      audio.play('swipe');
      bossHint('🎯 A red ring! An acorn is coming. MOVE!');
    }
    if (e === 'splat') audio.play('land');
    if (e === 'blocked' && sq.lastBlock) {
      audio.play('bonk');
      fx.dust(sq.lastBlock[0], sq.lastBlock[1], sq.lastBlock[2], 8);
    }
    if (e === 'eek') {
      audio.play('bounce');
      pop('EEK!', sq.x, sq.y + 2.1, sq.z, '#ffffff', true);
      bossHint('😱 He PANICS! Claw him with F, quick, before he jumps away!');
    }
    if (e === 'flee') {
      audio.play('jump');
      bossHint('🐀💨 He jumped to another tower! Double jump after him.');
    }
    if (e === 'hit-miko' && time > safeUntil) {
      shake = 0.4;
      fx.dust(body.x, body.y, body.z, 10);
      hurt(s, '🌰 Bonk! An acorn got you. When you see a red ring under you, move away!');
      return true;
    }
  }
  if (scroll.visible && Math.hypot(body.x - scroll.position.x, body.z - scroll.position.z) < 1.2 && Math.abs(body.y + 0.8 - scroll.position.y) < 1.2) {
    scroll.visible = scrollBeam.visible = false;
    powers.add(sq.data.reward);
    audio.play('win');
    fx.sparkle(body.x, body.y + 1, body.z, 0xffe9a0);
    toast(POWER_TEXT[sq.data.reward], 7);
  }
  return false;
}

// ---------- the Cheese Twins fight. Returns true if Miko got hurt (and was sent back).
function damageTwin(i: number, amount: number) {
  if (!tw) return;
  const r = hitTwin(tw, i, amount);
  if (!r.dealt) return;
  const p = tw.towers[i];
  const y = towerTop(tw, p);
  hitStop = 0.06;
  shake = 0.25;
  audio.play('bonk');
  fx.sparkle(p.x, y + 1.2, p.z, 0xffe066);
  pop(`-${r.dealt}`, p.x, y + 2, p.z, r.dealt > 1 ? '#ff9a3c' : '#ffe066', r.dealt > 1);
  if (r.gaveUp && !r.defeated) {
    twinModels[i].slice.visible = true;
    toast(`🧀 ${tw.twins[i].name} gives up! But ${tw.twins[1 - i].name} is FURIOUS and rolls TWO wheels at a time!`, 3.5);
  }
  if (r.defeated) {
    twinModels.forEach((t) => (t.slice.visible = true));
    fx.puff(p.x, y, p.z);
    shake = 0.6;
    const a = tw.data.arena;
    toast('🏆 You beat the Cheese Twins! They share their cheese and drop the stolen Shadow Paw scroll. Grab it!', 4);
    pop('Want some cheese? 🧀', p.x, y + 2.4, p.z, '#ffffff', true);
    scroll.position.set(a.x, a.top + 1.2, a.z);
    scroll.visible = scrollBeam.visible = true;
    scrollBeam.position.set(a.x, a.top + 6, a.z);
    $('boss').hidden = true;
  }
}

function simulateTwins(s: MissionState, dt: number): boolean {
  if (!tw) return false;
  const rules = DIFFICULTY[s.difficulty];
  const a = tw.data.arena;
  const onArena = Math.abs(body.x - a.x) < a.w / 2 && Math.abs(body.z - a.z) < a.d / 2 && body.y > a.top - 1;
  if (onArena && !bossSeen && !tw.defeated) {
    bossSeen = true;
    $('boss').hidden = false;
  }
  bossHintCooldown = Math.max(0, bossHintCooldown - dt);
  // the pounce-dash hits a cornered twin
  tw.towers.forEach((p, i) => {
    if (time < dashUntil && !dashHit && tw!.twins[i].phase === 'cornered' && Math.hypot(body.x - p.x, body.z - p.z) < 2.2) {
      dashHit = true;
      dashUntil = time;
      damageTwin(i, 2);
    }
  });
  const ground = groundUnder(body.x, body.z, body.y + 0.05, allBoxes()) ?? body.y;
  for (const e of updateTwins(tw, dt, body, ground, rules.guardSpeed, rules.bossStun)) {
    if (e === 'roll') {
      audio.play('land');
      bossHint('🧀 A cheese wheel is rolling at you! JUMP over it!');
    }
    if (e === 'lob') bossHint('🎯 Stinky cheese incoming! Watch for the red ring.');
    if (e === 'splat') audio.play('land');
    if (e === 'eek') {
      audio.play('bounce');
      const i = tw.twins.findIndex((t) => t.phase === 'cornered');
      if (i >= 0) pop('EEK!', tw.towers[i].x, towerTop(tw, tw.towers[i]) + 2.2, tw.towers[i].z, '#ffffff', true);
      bossHint('😱 Cornered! Claw them with F, quick!');
    }
    if (e === 'swap') {
      audio.play('jump');
      bossHint('🧀💨 They slid down and swapped jobs! Now the other twin rolls the cheese.');
    }
    if (e === 'hit-miko' && time > safeUntil) {
      shake = 0.4;
      fx.dust(body.x, body.y, body.z, 10);
      hurt(s, '🧀 Squish! Jump over the cheese wheels, and step out of the red rings.');
      return true;
    }
  }
  if (scroll.visible && Math.hypot(body.x - scroll.position.x, body.z - scroll.position.z) < 1.2 && Math.abs(body.y + 0.8 - scroll.position.y) < 1.2) {
    scroll.visible = scrollBeam.visible = false;
    powers.add(tw.data.reward);
    audio.play('win');
    fx.sparkle(body.x, body.y + 1, body.z, 0xffe9a0);
    toast(POWER_TEXT[tw.data.reward], 8);
  }
  return false;
}

// ---------- the Big Cheese robot fight. Returns true if Miko got hurt (and was sent back).
function pullGear(k: number) {
  if (!rb || !robotModel) return;
  const [gx, gy, gz] = gearPoint(rb, k);
  const r = yankGear(rb, k);
  if (!r.ok) return;
  // the gear flies off toward Miko and away
  const g = robotModel.gears[k];
  robotModel.sockets[k].remove(g);
  g.position.set(gx, gy, gz);
  scene.add(g);
  const dx = body.x - gx;
  const dz = body.z - gz;
  const d = Math.hypot(dx, dz) || 1;
  flyingGears.push({ g, vx: (dx / d) * 3 + (Math.random() - 0.5) * 2, vy: 7, vz: (dz / d) * 3 + (Math.random() - 0.5) * 2, t: 0 });
  yankLine = { to: new THREE.Vector3(gx, gy, gz), t: 0.3 };
  hitStop = 0.08;
  shake = 0.35;
  audio.play('shoo');
  fx.sparkle(gx, gy, gz, 0xffb52e);
  pop('-1 GEAR!', gx, gy + 0.8, gz, '#ffb52e', true);
  if (r.furious) toast('😡 Big Cheese is FURIOUS! The robot walks faster and stomps THREE times. Keep jumping!', 3.5);
  else if (!r.defeated) toast('⚙ Yank! The robot wobbles. Pull out every gear!', 2.5);
  if (r.defeated) {
    robotModel.pilot.slice.visible = true;
    fx.puff(rb.x, rb.data.arena.top + 2, rb.z);
    shake = 0.7;
    const a = rb.data.arena;
    toast('🏆 The robot sits down with a CLUNK! Big Cheese climbs out and drops the stolen Shadow Paw scroll. Grab it!', 4.5);
    pop('Okay, okay! You win! 🧀', rb.x, a.top + 4.6, rb.z, '#ffffff', true);
    // the scroll drops on the floor beside the robot, on Miko's side (the robot itself is solid)
    const dx = body.x - rb.x;
    const dz = body.z - rb.z;
    const d = Math.hypot(dx, dz) || 1;
    const sx = Math.max(a.x - a.w / 2 + 1, Math.min(a.x + a.w / 2 - 1, rb.x + (dx / d) * 3));
    const sz = Math.max(a.z - a.d / 2 + 1, Math.min(a.z + a.d / 2 - 1, rb.z + (dz / d) * 3));
    scroll.position.set(sx, a.top + 1.2, sz);
    scroll.visible = scrollBeam.visible = true;
    scrollBeam.position.set(sx, a.top + 6, sz);
    $('boss').hidden = true;
  }
}

function simulateRobot(s: MissionState, dt: number): boolean {
  if (!rb) return false;
  const rules = DIFFICULTY[s.difficulty];
  const a = rb.data.arena;
  const onArena = Math.abs(body.x - a.x) < a.w / 2 && Math.abs(body.z - a.z) < a.d / 2 && body.y > a.top - 1;
  if (onArena && !bossSeen && !rb.defeated) {
    bossSeen = true;
    $('boss').hidden = false;
  }
  bossHintCooldown = Math.max(0, bossHintCooldown - dt);
  pushOut(rb, body);
  for (const e of updateRobot(rb, dt, body, rules.guardSpeed, rules.bossStun)) {
    if (e === 'windup') bossHint('🦶 The robot lifts its foot... get ready to JUMP!');
    if (e === 'stomp') {
      audio.play('land');
      shake = Math.max(shake, 0.3);
      fx.dust(rb.x, a.top, rb.z, 14);
    }
    if (e === 'stuck') {
      audio.play('crack');
      bossHint('♨ It OVERHEATED! Gears are out. Jump near the robot and press jump again to yank one!');
    }
    if (e === 'recover') bossHint('🤖 It cooled down. Wait for the next stomps!');
    if (e === 'hit-miko' && time > safeUntil) {
      shake = 0.4;
      fx.dust(body.x, body.y, body.z, 10);
      hurt(s, '💥 Bump! Jump over the shockwave rings when the robot stomps.');
      return true;
    }
  }
  if (scroll.visible && Math.hypot(body.x - scroll.position.x, body.z - scroll.position.z) < 1.2 && Math.abs(body.y + 0.8 - scroll.position.y) < 1.2) {
    scroll.visible = scrollBeam.visible = false;
    powers.add(rb.data.reward);
    audio.play('win');
    fx.sparkle(body.x, body.y + 1, body.z, 0xffe9a0);
    toast(POWER_TEXT[rb.data.reward], 8);
  }
  return false;
}

// ---------- the Rat Ship fight. Returns true if Miko got hurt (and was sent back).
function cork(k: number) {
  if (!sh || !shipModel) return;
  const r = corkCannon(sh, k);
  if (!r.ok) return;
  const x = sh.x + sh.cannons[k].at;
  const y = deckY(sh);
  hitStop = 0.06;
  shake = 0.3;
  audio.play('bonk');
  fx.sparkle(x, y + 0.8, sh.z, 0xffc23a);
  pop('CORKED! 🧀', x, y + 1.8, sh.z, '#ffc23a', true);
  if (r.furious) toast('😱 The crew panics! The ship sails faster and rocks more. Cork the last cannon!', 3.5);
  else if (!r.defeated) toast('🧀 Corked! That cannon cannot fire any more.', 2.4);
  if (r.defeated) {
    shake = 0.6;
    toast('🏆 Every cannon is corked! The Rat Captain waves a white flag and drops the stolen Shadow Paw scroll on the deck. Grab it!', 4.5);
    scroll.position.set(sh.x + 1.5, y + 1.2, sh.z);
    scrollBaseY = y + 1.2;
    scroll.visible = scrollBeam.visible = true;
    scrollBeam.position.set(sh.x + 1.5, y + 6, sh.z);
    $('boss').hidden = true;
  }
}

function simulateShip(s: MissionState, dt: number): boolean {
  if (!sh) return false;
  const a = sh.data.arena;
  if (!bossSeen && !sh.defeated && Math.abs(body.x - a.x) < a.w / 2 && Math.abs(body.z - a.z) < a.d / 2) {
    bossSeen = true;
    $('boss').hidden = false;
  }
  bossHintCooldown = Math.max(0, bossHintCooldown - dt);
  const ground = groundUnder(body.x, body.z, body.y + 0.05, allBoxes()) ?? body.y;
  const aboard = onDeck(sh, body);
  const r = updateShip(sh, dt, body, ground, DIFFICULTY[s.difficulty].guardSpeed);
  if (aboard) {
    body.x += r.dx;
    body.z += r.dz;
  }
  // the pounce-dash corks a cannon too
  if (time < dashUntil && !dashHit) {
    const k = cannonInReach(sh, body);
    if (k >= 0) {
      dashHit = true;
      dashUntil = time;
      cork(k);
    }
  }
  for (const e of r.events) {
    if (e === 'fire') {
      audio.play('land');
      bossHint('💥 Cheese cannonball! Watch for the red ring and keep running.');
    }
    if (e === 'splat') audio.play('land');
    if (e === 'creak') {
      rockAnim = 0.01;
      if (aboard) bossHint('🌊 The ship creaks... JUMP when it rocks!');
    }
    if (e === 'rock') {
      rockAnim = 1;
      shake = Math.max(shake, 0.3);
      if (onDeck(sh, body) && body.onGround) {
        const p = rockPush(sh, body);
        body.vy = p.vy;
        body.onGround = false;
        body.ground = null;
        body.jumpsUsed = 1;
        knock = { x: p.vx, z: p.vz, until: time + 0.6 };
        toast('🌊 Whoa! The ship rocked you overboard! Keep running on the water and climb back on.', 3);
      }
    }
    if (e === 'hit-miko' && time > safeUntil) {
      shake = 0.4;
      fx.dust(body.x, body.y, body.z, 10);
      hurt(s, '🧀 Bonk! A cheese cannonball. Keep moving and stay out of the red rings.');
      return true;
    }
  }
  if (scroll.visible && Math.hypot(body.x - scroll.position.x, body.z - scroll.position.z) < 1.2 && Math.abs(body.y + 0.8 - scroll.position.y) < 1.2) {
    scroll.visible = scrollBeam.visible = false;
    powers.add(sh.data.reward);
    audio.play('win');
    fx.sparkle(body.x, body.y + 1, body.z, 0xffe9a0);
    toast(POWER_TEXT[sh.data.reward], 8);
  }
  return false;
}

// ---------- the Captain Gull chase. Returns true if Miko got hurt (and was sent back).
function simulateGull(s: MissionState, dt: number): boolean {
  if (!gl) return false;
  const a = gl.data.arena;
  const onArena = Math.abs(body.x - a.x) < a.w / 2 && Math.abs(body.z - a.z) < a.d / 2;
  if (onArena && !bossSeen && !gl.defeated) {
    bossSeen = true;
    $('boss').hidden = false;
  }
  bossHintCooldown = Math.max(0, bossHintCooldown - dt);
  const ground = groundUnder(body.x, body.z, body.y + 0.05, allBoxes()) ?? body.y;
  for (const e of updateGull(gl, dt, body, ground, DIFFICULTY[s.difficulty].guardSpeed)) {
    if (e === 'drop') bossHint('🐟 Smelly fish incoming! Step out of the red ring.');
    if (e === 'splat') audio.play('land');
    if (e === 'tag' || e === 'defeated') {
      hitStop = 0.08;
      shake = 0.35;
      audio.play('bonk');
      for (let k = 0; k < 3; k++) fx.sparkle(gl.x + (Math.random() - 0.5), gl.y + (Math.random() - 0.5), gl.z, 0xffffff);
      pop(e === 'defeated' ? 'You got me! 🐦' : 'TAG! 🪶', gl.x, gl.y + 1.2, gl.z, '#ffffff', true);
      if (e === 'tag') toast('🪶 TAG! Captain Gull is dizzy. Ride the warm air again and wait for him!', 2.6);
    }
    if (e === 'furious') toast('😤 Captain Gull is FURIOUS! He flies faster and drops two fish at a time!', 3.5);
    if (e === 'defeated') {
      shake = 0.6;
      toast('🏆 You caught Captain Gull! He lands on the pier, laughing, and drops the stolen Shadow Paw scroll. Grab it!', 4.5);
      scroll.position.set(a.x, a.top + 1.2, a.z + 2.5);
      scroll.visible = scrollBeam.visible = true;
      scrollBeam.position.set(a.x, a.top + 6, a.z + 2.5);
      $('boss').hidden = true;
    }
    if (e === 'hit-miko' && time > safeUntil) {
      shake = 0.4;
      fx.dust(body.x, body.y, body.z, 10);
      hurt(s, '🐟 Splat! A smelly fish. Watch for the red rings and keep moving.');
      return true;
    }
  }
  if (scroll.visible && Math.hypot(body.x - scroll.position.x, body.z - scroll.position.z) < 1.2 && Math.abs(body.y + 0.8 - scroll.position.y) < 1.2) {
    scroll.visible = scrollBeam.visible = false;
    powers.add(gl.data.reward);
    audio.play('win');
    fx.sparkle(body.x, body.y + 1, body.z, 0xffe9a0);
    toast(POWER_TEXT[gl.data.reward], 8);
  }
  return false;
}

// ---------- one physics step
function hurt(s: MissionState, text: string) {
  loseHeart(s);
  audio.play('hurt');
  if (s.status === 'playing') toast(text);
  respawn();
}

function simulate(s: MissionState, inp: { x: number; z: number; jump: boolean; sprint: boolean; boost?: number }, dt: number) {
  const events = obs.update(dt, body);
  const jumpsBefore = body.jumpsUsed;
  const swingingBefore = body.grapple;
  const glidingBefore = body.gliding;
  const zipBefore = body.zip;
  const push = knock && time < knock.until ? knock : null;
  const wind: [number, number] | undefined = push ? [(obs.wind?.[0] ?? 0) + push.x, (obs.wind?.[1] ?? 0) + push.z] : obs.wind;
  step(body, { ...inp, wind, lift: obs.lift }, dt, allBoxes(), maxJumps(), powers.has('wallRun'), yarnHooks(), powers.has('glideCape'), mission.ziplines ?? [], mission.water ? { y: obs.waterY(), run: powers.has('splashDash') } : null);
  // running on water throws up a little spray
  if (body.ground === WATER_GROUND && (spray -= dt) <= 0) {
    spray = 0.12;
    fx.sparkle(body.x - body.vx * 0.05, body.y + 0.1, body.z - body.vz * 0.05, 0x9fe8ff);
  }
  if (body.zip && !zipBefore) {
    audio.play('swipe');
    fx.sparkle(body.x, body.y + 1.6, body.z, 0xdfe6ee);
  }
  if (body.gliding && !glidingBefore) {
    audio.play('bounce');
    fx.sparkle(body.x, body.y + 1, body.z, 0xff5060);
  }
  if (body.grapple && !swingingBefore) {
    audio.play('swipe');
    fx.sparkle(body.x, body.y + 0.6, body.z, 0xff7ad8);
  }
  if (body.jumpsUsed === 2 && jumpsBefore === 1) {
    audio.play('bounce');
    fx.sparkle(body.x, body.y + 0.3, body.z, 0x9fe8ff);
  }
  if (boss && simulateBoss(s, dt)) return;
  if (sq && simulateSqueaks(s, dt)) return;
  if (tw && simulateTwins(s, dt)) return;
  if (rb && simulateRobot(s, dt)) return;
  if (gl && simulateGull(s, dt)) return;
  if (sh && simulateShip(s, dt)) return;
  if (body.bounced) {
    audio.play('bounce');
    fx.dust(body.x, body.y, body.z, 10);
    squash = -0.35;
  } else if (body.jumpsUsed > jumpsBefore) {
    audio.play('jump');
    fx.dust(body.x, body.y, body.z, 5);
    squash = -0.25;
  }
  if (body.landedSpeed > 3) {
    audio.play('land');
    fx.dust(body.x, body.y, body.z, Math.min(12, Math.round(body.landedSpeed)));
    squash = Math.min(0.35, body.landedSpeed * 0.03);
  }
  obs.crumbles.forEach((c, i) => {
    if (c.stood > CRUMBLE_SHAKE && !cracked.has(i)) {
      cracked.add(i);
      audio.play('crack');
    }
    if (c.stood === 0) cracked.delete(i);
  });
  if (time > safeUntil && events.includes('fan')) return hurt(s, '🌀 Whoosh! The fan blade knocked Miko back. Jump over it as it swings around!');
  if (time > safeUntil && events.includes('spotted')) return hurt(s, '🔦 The searchlight spotted you! Wait for the light to move away, then run.');
  if (time > safeUntil && events.includes('steam')) return hurt(s, '♨️ Ouch, hot steam! Watch for the hiss and glow, then cross a quiet vent.');
  if (time > safeUntil && events.includes('laser')) return hurt(s, '🚨 You tripped the Rat Gang laser! Run under it when it is high, or jump over it when it is low.');
  if (time > safeUntil && events.includes('swing')) return hurt(s, '🪧 Bonk! The swinging sign knocked you back. Wait until it swings to the side.');
  if (time > safeUntil && events.includes('pot')) return hurt(s, '🪴 Bonk! A flower pot! When you see a growing shadow, step out of it.');
  if (time > safeUntil && events.includes('firework')) return hurt(s, '🎆 POP! A firework burst right next to you. Wait for the boom, then go.');
  if (time > safeUntil && events.includes('press')) return hurt(s, '🧀 Squish! The cheese press came down. Wait for it to go UP, then run under it.');
  if (time > safeUntil && events.includes('wave')) return hurt(s, '🌊 Splosh! A wave knocked you over. Jump over the waves as they roll at you.');
  if (time > safeUntil && events.includes('whirlpool')) return hurt(s, '🌀 Glug! The whirlpool pulled you under. Steer away from the swirl and keep running.');
  if (time > safeUntil && events.includes('fish')) return hurt(s, '🐟 Boing! A leaping fish bumped you. Wait for it to splash down, then go.');
  if (time > safeUntil && events.includes('barrel')) return hurt(s, '🛢 A barrel rolled into you! Jump over them as they come.');
  if (mission.water && body.y < obs.waterY() - 0.5) {
    fx.puff(body.x, obs.waterY(), body.z);
    return hurt(s, powers.has('splashDash') ? '💦 Splash! Keep running to stay on top of the water.' : '💦 Splash! Cats can\'t swim (yet). Hop on the buoys and piers.');
  }
  if (hasFallen(body)) {
    loseHeart(s);
    audio.play('hurt');
    if (s.status === 'playing') toast('Whoops! Miko fell. Back to the last checkpoint. Watch your shadow when you jump!');
    respawn();
    return;
  }

  const speedMul = DIFFICULTY[s.difficulty].guardSpeed;
  for (const g of world.guards) {
    if (g.gone) continue;
    if (g.dizzy > 0) {
      g.dizzy = Math.max(0, g.dizzy - dt);
      const p = g.mesh.position;
      if (lookoutContact(body.x - p.x, body.y - p.y, body.z - p.z, body.vy) === 'stomp') {
        body.vy = PHYS.jumpSpeed * 0.8;
        hit(s, g);
      }
      continue;
    }
    const next = patrol(g.t, g.dir, g.speed * speedMul, g.from.distanceTo(g.to), dt);
    g.t = next.t;
    g.dir = next.dir;
    g.mesh.position.lerpVectors(g.from, g.to, g.t);
    const pos = g.mesh.position;
    const contact = lookoutContact(body.x - pos.x, body.y - pos.y, body.z - pos.z, body.vy);
    if (contact === 'stomp') {
      body.vy = PHYS.jumpSpeed * 0.8;
      hit(s, g);
    } else if (contact === 'caught' && time > safeUntil) {
      return hurt(s, '👀 The lookout caught you! Back to the checkpoint. Pounce on its head or swipe it first!');
    }
  }
}

// ---------- game loop
const tmp = new THREE.Vector3();
const camTarget = new THREE.Vector3(body.x, body.y + 1, body.z);
let last = performance.now();

function frame(now: number) {
  if (feedbackOpen) {
    // the game waits while the feedback form is open
    last = now;
    render();
    requestAnimationFrame(frame);
    return;
  }
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  time += dt;
  adapt(dt);

  if (state && state.status === 'playing') {
    const inp = input.read();
    yaw += inp.look - inp.turn * 2.2 * dt;
    // move relative to where the camera looks
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const mx = inp.x * cy + inp.z * sy;
    const mz = -inp.x * sy + inp.z * cy;
    inp.x = mx;
    inp.z = mz;
    if (inp.attack && inp.pounce && time >= dashReadyAt) {
      // POUNCE: a quick dash forward that hits hard
      dashReadyAt = time + 1.1;
      dashUntil = time + 0.28;
      dashHit = false;
      dashDir = { x: Math.sin(facing), z: Math.cos(facing) };
      swipeTime = time;
      audio.play('swipe');
      fx.dust(body.x, body.y, body.z, 6);
    } else if (inp.attack && time >= swipeReadyAt) {
      swipeReadyAt = time + 0.25;
      swipeTime = time;
      combo = time < comboUntil ? combo + 1 : 1;
      comboUntil = time + 0.8;
      const strong = combo >= 3;
      if (strong) combo = 0;
      audio.play('swipe');
      for (const g of world.guards) {
        const p = g.mesh.position;
        if (!g.gone && Math.hypot(body.x - p.x, body.z - p.z) < SWIPE_RANGE && Math.abs(body.y - p.y) < 1.2) hit(state, g);
      }
      if (boss && boss.phase !== 'defeated') {
        const dx = boss.x - body.x;
        const dz = boss.z - body.z;
        const d = Math.hypot(dx, dz);
        const inFront = (dx * Math.sin(facing) + dz * Math.cos(facing)) / (d || 1) > 0.2;
        if (d < BOSS.radius + 1.6 && inFront && Math.abs(body.y - boss.y) < 1.4) damageBoss(state, strong ? 2 : 1, false);
      }
      if (tw)
        tw.towers.forEach((p, i) => {
          if (tw!.twins[i].phase === 'cornered' && Math.hypot(p.x - body.x, p.z - body.z) < 2.6 && Math.abs(body.y - towerTop(tw!, p)) < 1.2) damageTwin(i, strong ? 2 : 1);
        });
      if (sh && !sh.defeated) {
        const k = cannonInReach(sh, body);
        if (k >= 0) cork(k);
      }
      if (sq && sq.phase === 'panic' && Math.hypot(sq.x - body.x, sq.z - body.z) < SQUEAKS.radius + 1.5 && Math.abs(body.y - sq.y) < 1.2) damageSqueaks(strong ? 2 : 1);
    }
    // CAT-SENSE: see hidden things for a few seconds
    if (inp.sense && powers.has('catSense') && startSense(sense)) {
      audio.play('checkpoint');
      if (!sensedOnce) toast('👀 Cat-Sense! Hidden things glow for a few seconds.', 3);
      sensedOnce = true;
    }
    // GRAPPLING YARN on the robot: in the air near an overheated robot, a jump press yanks a gear out
    if (rb && inp.jump && !body.onGround && powers.has('grapplingYarn') && !body.grapple) {
      const k = gearInReach(rb, body);
      if (k >= 0) {
        pullGear(k);
        inp.jump = false;
      }
    }
    if (hitStop > 0) {
      hitStop -= dt;
      accumulator = 0;
    }
    accumulator += dt;
    let first = true;
    while (accumulator >= PHYS.fixedStep) {
      prevPos.set(body.x, body.y, body.z);
      const dashing = time < dashUntil;
      simulate(
        state,
        dashing ? { x: dashDir.x, z: dashDir.z, jump: false, sprint: false, boost: 2.6 } : { x: inp.x, z: inp.z, jump: inp.jump && first, sprint: inp.sprint },
        PHYS.fixedStep,
      );
      first = false;
      accumulator -= PHYS.fixedStep;
      if (state.status !== 'playing') break;
    }

    for (const c of world.coins) {
      if (c.visible && Math.hypot(body.x - c.position.x, body.y + 0.6 - c.position.y, body.z - c.position.z) < 1.0) {
        c.visible = false;
        collectCoin(state);
        audio.play('coin');
        fx.sparkle(c.position.x, c.position.y, c.position.z);
      }
    }
    mission.checkpoints.forEach(([x, y, z], i) => {
      if (state && i > state.checkpoint && Math.hypot(body.x - x, body.z - z) < 1.8 && Math.abs(body.y - y) < 0.5) {
        reachCheckpoint(state, i);
        audio.play('checkpoint');
        fx.sparkle(x, y + 0.5, z, 0x9fe8ff);
        toast('🚩 Checkpoint! If you get caught, you come back here.');
      }
    });
    mission.tips.forEach((tip, i) => {
      if (!tipsShown.has(i) && Math.hypot(body.x - tip.at[0], body.z - tip.at[1]) < tip.radius) {
        tipsShown.add(i);
        toast(tip.text, 4.5);
      }
    });
    const [gx, gy, gz] = mission.goal;
    if (Math.hypot(body.x - gx, body.z - gz) < 1.3 && Math.abs(body.y - gy) < 0.6) win(state);

    tick(state, dt);
    updateHud(state);
    if (state.status !== 'playing') {
      if (state.status === 'won') audio.play('win');
      finish(state);
    }

    // Miko's model follows the body
    const moving = Math.hypot(body.vx, body.vz);
    if (moving > 0.1) {
      const want = Math.atan2(body.vx, body.vz);
      let diff = want - miko.root.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      miko.root.rotation.y += diff * Math.min(1, dt * 14);
    }
    facing = miko.root.rotation.y;
    miko.root.visible = time > safeUntil || Math.floor(time * 10) % 2 === 0;
    animateCat(miko, time * (inp.sprint && moving > 1 ? 1.5 : 1), Math.min(1, moving / PHYS.speed), !body.onGround);
    // little dust puffs behind Miko while sprinting
    if (inp.sprint && body.onGround && moving > 1 && (dustTimer -= dt) <= 0) {
      dustTimer = 0.08;
      fx.dust(drawPos.x - body.vx * 0.04, drawPos.y, drawPos.z - body.vz * 0.04, 2);
    }
    // squash when landing, stretch when jumping
    squash *= Math.exp(-dt * 10);
    const stretch = body.onGround ? 0 : Math.max(-0.15, Math.min(0.15, body.vy * 0.012));
    const sy2 = 1 - squash + stretch;
    miko.root.scale.set(1 / Math.sqrt(sy2), sy2, 1 / Math.sqrt(sy2));
    world.setDawn(Math.pow(dawnProgress(state), 3) * 0.8);
  } else {
    miko.root.rotation.y = Math.sin(time * 0.5) * 0.6;
    animateCat(miko, time, 0, false);
  }
  // blend between the last two physics steps so movement looks even at any frame rate
  const alpha = state && state.status === 'playing' ? Math.min(1, accumulator / PHYS.fixedStep) : 1;
  if (prevPos.distanceToSquared(drawPos) > 4 || !state) prevPos.set(body.x, body.y, body.z);
  drawPos.set(prevPos.x + (body.x - prevPos.x) * alpha, prevPos.y + (body.y - prevPos.y) * alpha, prevPos.z + (body.z - prevPos.z) * alpha);
  if (Math.hypot(drawPos.x - body.x, drawPos.y - body.y, drawPos.z - body.z) > 1) drawPos.set(body.x, body.y, body.z);
  miko.root.position.copy(drawPos);
  heroLight.position.set(drawPos.x, drawPos.y + 2.5, drawPos.z + 1.5);

  // landing spot
  const ground = groundUnder(body.x, body.z, body.y, allBoxes());
  landSpot.visible = ground !== null;
  if (ground !== null) {
    landSpot.position.set(body.x, ground + 0.02, body.z);
    landSpot.scale.setScalar(Math.max(0.5, 1 - (body.y - ground) * 0.12));
  }

  // arrow to the kitten
  const [gx, , gz] = mission.goal;
  const far = Math.hypot(gx - body.x, gz - body.z);
  arrow.visible = !!state && far > 5 && ground !== null;
  const ax = (gx - body.x) / far;
  const az = (gz - body.z) / far;
  const pulse = 1.6 + Math.sin(time * 4) * 0.15;
  arrow.position.set(body.x + ax * pulse, (ground ?? body.y) + 0.06, body.z + az * pulse);
  arrow.rotation.y = Math.atan2(ax, az);

  // paw swipe arc
  const st = time - swipeTime;
  swipeHolder.position.set(body.x, body.y + 0.7, body.z);
  swipeHolder.rotation.y = miko.root.rotation.y + st * 14;
  (swipeArc.material as THREE.MeshBasicMaterial).opacity = st >= 0 && st < 0.22 ? 0.9 * (1 - st / 0.22) : 0;
  miko.body.rotation.y = st >= 0 && st < 0.22 ? st * 28 : 0;

  // lookout animation: dizzy stars, "!" when Miko is close, running home when chased away
  for (const g of world.guards) {
    const p = g.mesh.position;
    if (g.gone) {
      g.ring.visible = g.stars.visible = g.alert.visible = false;
      if (g.leaving > 0 && g.leaving < 1) {
        g.leaving += dt;
        p.y += dt * (6 - g.leaving * 12);
        p.x += dt * 4;
        g.mesh.rotation.y += dt * 12;
        g.mesh.scale.setScalar(1.35 * (1 - g.leaving));
      } else g.mesh.visible = false;
      continue;
    }
    g.ring.position.set(p.x, p.y + 0.03, p.z);
    g.ring.visible = g.dizzy === 0;
    g.stars.visible = g.dizzy > 0;
    g.stars.position.set(p.x, p.y + 1.8, p.z);
    g.stars.rotation.y = time * 5;
    if (g.dizzy > 0) g.mesh.rotation.y += dt * 6;
    else {
      tmp.subVectors(g.to, g.from).multiplyScalar(g.dir);
      g.mesh.rotation.y = Math.atan2(tmp.x, tmp.z);
    }
    g.alert.visible = !!state && g.dizzy === 0 && Math.hypot(body.x - p.x, body.z - p.z) < 3.5;
    g.alert.position.set(p.x, p.y + 2.1 + Math.abs(Math.sin(time * 6)) * 0.15, p.z);
  }

  for (const c of world.coins) c.rotation.y += dt * 3;
  if (boss && dog) {
    const ph = boss.phase;
    dog.root.position.set(boss.x, boss.y, boss.z);
    if (ph !== 'defeated') dog.root.rotation.y = Math.atan2(boss.dirX, boss.dirZ);
    else dog.root.rotation.y = Math.atan2(body.x - boss.x, body.z - boss.z);
    const angry = ph === 'angry' || ph === 'charge' || (boss.furious && ph === 'prowl');
    // his fur turns redder the angrier he gets; that is the only anger meter
    const rageGlow = ph === 'defeated' ? 0 : ph === 'angry' || ph === 'charge' ? 1 : boss.rage * 0.75;
    dog.coat.emissiveIntensity = (boss.flash > 0 ? 0.9 : 0) + rageGlow * (0.55 + (ph === 'angry' ? Math.sin(time * 18) * 0.15 : 0));
    dog.coat.color.copy(DOG_FUR).lerp(DOG_ANGRY, rageGlow * 0.7);
    dog.iris.emissiveIntensity = ph === 'defeated' ? 0 : angry ? 3 : boss.rage * 1.5;
    dog.iris.color.set(angry ? 0xff2020 : 0x2a1a10);
    const shakeAmt = ph === 'angry' ? 0.06 : 0;
    dog.body.position.set(Math.sin(time * 70) * shakeAmt, ph === 'tired' ? -0.08 + Math.sin(time * 10) * 0.04 : ph === 'angry' ? -0.12 : 0, 0);
    dog.body.rotation.x = ph === 'angry' ? 0.12 : ph === 'charge' ? 0.18 : ph === 'searching' ? 0.22 : 0;
    dog.head.rotation.z = ph === 'dazed' ? Math.sin(time * 9) * 0.35 : 0;
    dog.head.rotation.y = ph === 'searching' ? Math.sin(time * 2.5) * 0.6 : 0;
    dog.head.rotation.x = ph === 'searching' ? 0.35 : 0;
    dog.brows.forEach((br) => (br.rotation.z = Math.PI / 2 + (br.userData.side as number) * (ph === 'defeated' ? -0.35 : angry ? 0.85 : ph === 'dazed' || ph === 'tired' ? 0.1 : 0.45)));
    dog.ears.forEach((e) => (e.rotation.x = ph === 'charge' ? -0.9 : 0));
    dog.tongue.visible = ph === 'tired' || ph === 'defeated' || ph === 'dazed';
    const moving = ph === 'charge' ? 1 : ph === 'prowl' || ph === 'searching' ? 0.45 : 0;
    dog.legs.forEach((l, i) => (l.rotation.x = Math.sin(time * (ph === 'charge' ? 24 : 9)) * 0.6 * moving * (i % 3 === 0 ? 1 : -1)));
    if (ph === 'swat') dog.legs[1].rotation.x = -1.4;
    dog.tail.rotation.y = Math.sin(time * (ph === 'defeated' ? 18 : 4)) * (ph === 'defeated' ? 0.9 : 0.2);
    if (ph === 'defeated') {
      // a happy friend: sits down, head tilted, tongue out, tail wagging, hearts floating up
      dog.body.rotation.x = -0.32;
      dog.body.position.set(0, -0.18, -0.12);
      dog.legs[2].rotation.x = dog.legs[3].rotation.x = -1.2;
      dog.legs[0].rotation.x = dog.legs[1].rotation.x = 0.15;
      dog.head.rotation.set(-0.15, 0, Math.sin(time * 1.5) * 0.18);
      dog.ears.forEach((e) => (e.rotation.x = 0.3));
      if (Math.random() < dt * 2.5) pop('💕', boss.x + (Math.random() - 0.5), boss.y + 2.2, boss.z, '#ff8fb8');
    }
    if (ph === 'angry' && Math.random() < dt * 14) {
      const n = dog.head.localToWorld(dog.nose.clone());
      fx.puff(n.x, n.y - 0.5, n.z);
    }
    if (ph === 'charge' && Math.random() < dt * 20) fx.dust(boss.x, boss.y, boss.z, 2);
    if (ph === 'dazed') {
      dazeStars.visible = true;
      dazeStars.position.set(boss.x, boss.y + 2.1, boss.z);
      dazeStars.rotation.y = time * 5;
    } else dazeStars.visible = false;
    $('boss-fill').style.width = `${(boss.hp / boss.maxHp) * 100}%`;
    $('boss-hp').textContent = `${boss.hp} / ${boss.maxHp}`;
    const moods: Record<string, string> = {
      prowl: boss.furious ? '😡 FURIOUS! Stay near the crates' : '🐶 Prowling. Claw him with F!',
      angry: '😡 ANGRY! Hide behind a crate, or SHIFT+F to COUNTER!',
      charge: '💨 CHARGING!',
      dazed: '💫 DAZED! Double damage, claw him!',
      tired: '😮‍💨 Tired! Attack now!',
      swat: '🐾 Paw up! Step away!',
      searching: '❓ He lost you. Stay hidden...',
      defeated: '',
    };
    $('boss-state').textContent = moods[ph];
  }
  if (sq && rat) {
    const ph = sq.phase;
    rat.root.position.set(sq.x, sq.y, sq.z);
    rat.root.rotation.y = Math.atan2(sq.dirX, sq.dirZ);
    rat.coat.emissiveIntensity = sq.flash > 0 ? 0.8 : 0;
    rat.lens.color.set(sq.frantic ? 0xff5050 : 0x9fe8ff);
    rat.lens.emissive.set(sq.frantic ? 0xff2020 : 0x6fe0ff);
    const panic = ph === 'panic';
    rat.scared.forEach((e) => (e.visible = panic || ph === 'leap'));
    rat.sly.forEach((e) => (e.visible = !panic && ph !== 'leap'));
    // shaking with fear, bouncing while he waits, curled up while leaping
    rat.body.position.set(panic ? Math.sin(time * 60) * 0.04 : 0, ph === 'perched' ? Math.abs(Math.sin(time * 4)) * 0.05 : 0, 0);
    rat.body.rotation.x = ph === 'leap' ? -0.6 : panic ? 0.15 : 0;
    rat.ears.forEach((e, i) => (e.rotation.x = panic ? -0.6 : Math.sin(time * 3 + i) * 0.1));
    const pull = ph === 'perched' && sq.throwTimer < 0.45 ? 1 - sq.throwTimer / 0.45 : 0;
    rat.slingArm.rotation.set(-1.2 - pull * 0.6, 0, -0.2);
    rat.flagArm.rotation.set(ph === 'defeated' ? -2.6 : panic ? -2.2 : -0.3, 0, ph === 'defeated' ? 0.3 + Math.sin(time * 8) * 0.35 : panic ? Math.sin(time * 30) * 0.3 : 0.3);
    rat.tail.rotation.y = Math.sin(time * (panic ? 20 : 3)) * 0.4;
    rat.head.rotation.z = ph === 'defeated' ? Math.sin(time * 2) * 0.15 : 0;
    // acorns and their red rings (the ring grows brighter as the acorn gets close)
    acornPool.forEach((p) => (p.nut.visible = p.ring.visible = false));
    sq.acorns.forEach((a, i) => {
      const p = acornSlot(i);
      const [x, y, z] = acornPoint(a);
      p.nut.position.set(x, y, z);
      p.nut.rotation.x = time * 12;
      p.nut.visible = p.ring.visible = true;
      const k = Math.min(1, a.t / a.flight);
      p.ring.position.set(a.tx, a.ty + 0.04, a.tz);
      p.ring.scale.setScalar(1.25 - k * 0.3);
      (p.ring.material as THREE.MeshBasicMaterial).opacity = 0.35 + k * 0.6 + Math.sin(time * 20) * 0.05;
    });
    $('boss-fill').style.width = `${(sq.hp / sq.maxHp) * 100}%`;
    $('boss-hp').textContent = `${sq.hp} / ${sq.maxHp}`;
    const moods: Record<string, string> = {
      perched: sq.frantic ? '😤 FRANTIC! Three acorns at a time. Keep moving!' : '🐀 On his tower. Dodge the red rings and DOUBLE JUMP up!',
      panic: '😱 PANIC! Claw him now with F!',
      leap: '💨 Jumping to another tower...',
      defeated: '',
    };
    $('boss-state').textContent = moods[ph];
  }
  // wall run: lean into the wall and leave a trail of purple sparkles
  if (state && state.status === 'playing') {
    // hanging from a zip line: paws up, legs swinging
    if (body.zip) {
      miko.body.rotation.x = -0.5 + Math.sin(time * 8) * 0.08;
      miko.legs.forEach((l, i) => (l.rotation.x = 0.8 + Math.sin(time * 10 + i) * 0.2));
    }
    miko.root.rotation.z = body.onWall ? Math.sin(time * 30) * 0.05 + 0.25 * (body.x > 0 ? -1 : 1) : 0;
    if (body.onWall && (wallSparkle -= dt) <= 0) {
      wallSparkle = 0.06;
      fx.sparkle(drawPos.x, drawPos.y + 0.4, drawPos.z, 0xb07cff);
    }
  }
  if (scroll.visible) {
    scroll.rotation.y = time * 2;
    scroll.position.y = (scrollBaseY ?? (mission.boss?.arena.top ?? 0) + 1.2) + Math.sin(time * 3) * 0.15;
  }
  if (tw) {
    tw.twins.forEach((t, i) => {
      const m = twinModels[i];
      const p = tw!.towers[i];
      const top = towerTop(tw!, p);
      const ph = t.phase;
      // sliding down the pole at the back of the tower, then climbing back up
      const slideY = ph === 'sliding' ? top - Math.sin(Math.PI * (1 - Math.max(0, t.timer) / TWINS.slideTime)) * (top - tw!.data.arena.top) : top;
      m.root.position.set(p.x, slideY, p.z - (ph === 'sliding' ? 1.3 : 0));
      m.root.rotation.y = Math.atan2(t.dirX, t.dirZ);
      m.coat.emissiveIntensity = t.flash > 0 ? 0.8 : 0;
      const scared = ph === 'cornered' || ph === 'sliding';
      m.scared.forEach((e) => (e.visible = scared));
      m.sly.forEach((e) => (e.visible = !scared));
      const rolling = ph === 'rolling' && tw!.active === i;
      const push = rolling ? Math.max(0, 1 - tw!.rollTimer / 0.5) : 0;
      m.arms.forEach((arm, k) => {
        if (ph === 'beaten') arm.rotation.set(k ? -1.3 : -0.3, 0, k ? -0.2 : 0.3);
        else if (scared) arm.rotation.set(-2.4, 0, (k ? -1 : 1) * (0.3 + Math.sin(time * 30) * 0.3));
        else arm.rotation.set(-0.4 - push * 1.2, 0, (k ? -1 : 1) * 0.3);
      });
      m.body.position.set(scared ? Math.sin(time * 60) * 0.04 : 0, ph === 'beaten' ? -0.15 : ph === 'watching' ? Math.abs(Math.sin(time * 3)) * 0.04 : 0, 0);
      m.body.rotation.x = ph === 'beaten' ? -0.25 : push * 0.3;
      m.tail.rotation.y = Math.sin(time * (scared ? 20 : 3)) * 0.4;
      m.head.rotation.z = ph === 'beaten' ? Math.sin(time * 2 + i) * 0.15 : 0;
    });
    wheelPool.forEach((w) => (w.visible = false));
    tw.wheels.forEach((w, i) => {
      const m = wheelSlot(i);
      m.visible = true;
      m.position.set(w.x, tw!.data.arena.top, w.z);
      m.rotation.y = Math.atan2(w.dx, w.dz);
      m.getObjectByName('spin')!.rotation.x = (w.t * TWINS.wheelSpeed) / TWINS.wheelRadius;
    });
    lobPool.forEach((l) => (l.ball.visible = l.ring.visible = false));
    tw.lobs.forEach((l, i) => {
      const p = lobSlot(i);
      const [x, y, z] = lobPoint(l);
      p.ball.position.set(x, y, z);
      p.ball.rotation.y = time * 6;
      p.ball.visible = p.ring.visible = true;
      const k = Math.min(1, l.t / l.flight);
      p.ring.position.set(l.tx, l.ty + 0.04, l.tz);
      p.ring.scale.setScalar(1.3 - k * 0.3);
      (p.ring.material as THREE.MeshBasicMaterial).opacity = 0.35 + k * 0.6;
    });
    $('boss-fill').style.width = `${(twinsHp(tw) / twinsMaxHp(tw)) * 100}%`;
    $('boss-hp').textContent = `${twinsHp(tw)} / ${twinsMaxHp(tw)}`;
    const cornered = tw.twins.find((t) => t.phase === 'cornered');
    const roller = tw.twins[tw.active];
    $('boss-state').textContent = cornered
      ? `😱 ${cornered.name} is CORNERED! Claw with F!`
      : tw.furious
        ? `😤 ${roller.name} is FURIOUS! Two wheels at a time!`
        : `🧀 ${roller.name} rolls cheese. Wall Run up a tower to corner a twin!`;
  }
  if (rb && robotModel) drawRobot(rb, robotModel, dt);
  updateSense(sense, dt);
  obsView.sense = senseGlow(sense);
  $('sense-glow').style.opacity = String(senseGlow(sense));
  $('btn-sense').hidden = !powers.has('catSense');
  $('hint-sense').hidden = !powers.has('catSense');
  if (sh && shipModel) {
    const m = shipModel;
    m.root.position.set(sh.x, sh.data.arena.top, sh.z);
    if (rockAnim > 0) rockAnim = Math.max(0, rockAnim - dt * 1.2);
    const creaking = sh.creaked && !sh.defeated;
    m.hull.rotation.x = creaking ? Math.sin(time * 18) * 0.03 : Math.sin(rockAnim * Math.PI * 3) * 0.18 * rockAnim + Math.sin(time * 1.2) * 0.02;
    sh.cannons.forEach((c, k) => {
      m.corks[k].visible = c.corked;
      const cx = sh!.x + c.at;
      m.cannons[k].rotation.y = c.corked ? 0 : Math.atan2(body.x - cx, body.z - sh!.z);
    });
    (m.flag.material as THREE.MeshStandardMaterial).color.set(sh.defeated ? 0xffffff : 0x15182a);
    m.captain.rotation.y = Math.atan2(body.x - (sh.x - SHIP_LEN / 2 + 1.1), body.z - sh.z);
    m.captain.position.y = SHIP_DECK + 1.3 + (sh.defeated ? Math.abs(Math.sin(time * 6)) * 0.15 : 0);
    lobPool.forEach((l) => (l.ball.visible = l.ring.visible = false));
    sh.balls.forEach((bl, i) => {
      const p = lobSlot(i);
      const t = Math.min(1, bl.t / bl.flight);
      p.ball.position.set(bl.fx + (bl.tx - bl.fx) * t, bl.fy + (bl.ty - bl.fy) * t + Math.sin(Math.PI * t) * 3, bl.fz + (bl.tz - bl.fz) * t);
      p.ball.visible = p.ring.visible = true;
      p.ring.position.set(bl.tx, bl.ty + 0.04, bl.tz);
      p.ring.scale.setScalar(1.3 - t * 0.3);
      (p.ring.material as THREE.MeshBasicMaterial).opacity = 0.35 + t * 0.6;
    });
    $('boss-fill').style.width = `${(shipHp(sh) / sh.cannons.length) * 100}%`;
    $('boss-hp').textContent = `💥 ${shipHp(sh)} / ${sh.cannons.length}`;
    $('boss-state').textContent = creaking
      ? '🌊 The ship creaks! JUMP when it rocks!'
      : onDeck(sh, body)
        ? '🐾 On deck! Claw a cannon with F to cork it!'
        : sh.furious
          ? '😱 The crew panics! Faster, and more rocking!'
          : '🏴‍☠️ Run on the water and double jump onto the deck!';
  }
  if (gl && gullModel) {
    const m = gullModel;
    const beaten = gl.phase === 'beaten';
    m.root.position.set(gl.x, gl.y + (beaten ? 0.5 : Math.sin(time * 3) * 0.15), gl.z);
    m.root.rotation.y = beaten ? Math.atan2(body.x - gl.x, body.z - gl.z) : Math.atan2(gl.dirX, gl.dirZ);
    m.root.rotation.z = gl.phase === 'dizzy' ? Math.sin(time * 12) * 0.4 : 0;
    const flap = beaten ? 0.9 : Math.sin(time * (gl.furious ? 14 : 9)) * 0.5;
    m.wings.forEach((w, k) => (w.rotation.z = (k ? -1 : 1) * (beaten ? 1.2 : flap)));
    m.coat.emissiveIntensity = gl.flash > 0 ? 0.8 : 0;
    m.dizzy.forEach((e) => ((e.visible = gl!.phase === 'dizzy'), (e.rotation.z = time * 10)));
    m.proud.forEach((e) => (e.visible = gl!.phase !== 'dizzy'));
    fishPool.forEach((f) => (f.fish.visible = f.ring.visible = false));
    gl.fish.forEach((f, i) => {
      const slot = fishSlot(i);
      const [x, y, z] = fishPoint(f);
      slot.fish.position.set(x, y, z);
      slot.fish.rotation.x = time * 8;
      slot.fish.visible = slot.ring.visible = true;
      const k = Math.min(1, f.t / f.flight);
      slot.ring.position.set(f.tx, f.ty + 0.04, f.tz);
      slot.ring.scale.setScalar(1.3 - k * 0.3);
      (slot.ring.material as THREE.MeshBasicMaterial).opacity = 0.35 + k * 0.6;
    });
    $('boss-fill').style.width = `${(gl.hp / gl.maxHp) * 100}%`;
    $('boss-hp').textContent = `🪶 ${gl.hp} / ${gl.maxHp}`;
    $('boss-state').textContent =
      gl.phase === 'dizzy' ? '😵 DIZZY! Get back on the warm air!' : gl.furious ? '😤 FURIOUS! Faster, two fish at a time!' : '🐦 Ride the warm air up and wait for him at the top!';
  }
  // the Glide Cape: folded on Miko's back, spread wide while gliding
  cape.visible = powers.has('glideCape');
  if (cape.visible) {
    const open = body.gliding ? 1 : 0;
    cape.scale.setScalar(0.45 + open * 1.1);
    cape.rotation.x = open ? -1.25 + Math.sin(time * 18) * 0.06 : -0.2 + Math.sin(time * 4) * 0.05;
  }
  // yarn hooks glow when you have the power, and sparkle when one is in reach
  if (hookModels.length) {
    const have = powers.has('grapplingYarn');
    const reach = have && !body.onGround ? hookInReach(body, allHooks) : null;
    hookModels.forEach((m, i) => {
      m.position.set(...allHooks[i]);
      const ring = m.getObjectByName('ring')!;
      ring.rotation.y = time * 2;
      const near = reach === allHooks[i];
      m.scale.setScalar(have ? (near ? 1.35 + Math.sin(time * 16) * 0.08 : 1) : 0.7);
    });
  }
  if (yankLine && (yankLine.t -= dt) <= 0) yankLine = null;
  yarnLine.visible = !!body.grapple || !!yankLine;
  {
    if (body.grapple || yankLine) {
      const from = new THREE.Vector3(drawPos.x, drawPos.y + 0.8, drawPos.z);
      const to = body.grapple ? new THREE.Vector3(...body.grapple) : yankLine!.to;
      yarnLine.position.copy(from).add(to).multiplyScalar(0.5);
      yarnLine.scale.set(1, from.distanceTo(to), 1);
      yarnLine.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    }
  }
  for (const [x, y, z] of obsView.update(time)) {
    fx.dust(x, y, z, 10);
    if (Math.hypot(body.x - x, body.z - z) < 12) audio.play('crack');
  }
  world.update(time, dt);
  if (mission.water) world.setWaterY(obs.waterY());
  fx.update(dt);
  world.kitten.root.position.y = mission.goal[1] + Math.abs(Math.sin(time * 4)) * 0.15;
  animateCat(world.kitten, time, 0, false);
  if (toastTimer > 0 && (toastTimer -= dt) <= 0) $('toast').hidden = true;

  // camera follows smoothly from behind and above
  const k = 1 - Math.exp(-dt * 5);
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  camTarget.lerp(tmp.set(drawPos.x + fwdX * 1.5, drawPos.y + 1, drawPos.z + fwdZ * 1.5), k);
  // under a low ceiling (the tunnel over the water) the camera stays low, below it
  let camY = drawPos.y + 5;
  let camBack = 8;
  for (const bx of world.boxes) {
    if (bx.min[1] < drawPos.y + 1 || bx.min[1] > camY) continue;
    const over = (x: number, z: number) => x > bx.min[0] - 1 && x < bx.max[0] + 1 && z > bx.min[2] - 1 && z < bx.max[2] + 1;
    if (over(drawPos.x, drawPos.z) || over(drawPos.x - fwdX * camBack, drawPos.z - fwdZ * camBack)) {
      camY = Math.min(camY, bx.min[1] - 0.25);
      camBack = 5;
    }
  }
  camera.position.lerp(tmp.set(drawPos.x - fwdX * camBack, camY, drawPos.z - fwdZ * camBack), k);
  camera.lookAt(camTarget);
  if (shake > 0) {
    shake = Math.max(0, shake - dt * 1.6);
    camera.position.x += (Math.random() - 0.5) * shake * 0.5;
    camera.position.y += (Math.random() - 0.5) * shake * 0.5;
  }
  updatePops(dt);
  // move the shadow area in whole shadow-pixel steps, so shadow edges don't crawl
  const texel = 32 / 2048;
  shadowSnap.set(Math.round(body.x / texel) * texel, Math.round(body.y / texel) * texel, Math.round(body.z / texel) * texel);
  shadowSnap.set(Math.round(shadowSnap.x / 2) * 2, Math.round(shadowSnap.y / 2) * 2, Math.round(shadowSnap.z / 2) * 2);
  world.sun.position.set(shadowSnap.x + 6, shadowSnap.y + 14, shadowSnap.z + 8);
  world.sun.target.position.copy(shadowSnap);

  render();
  requestAnimationFrame(frame);
}

camera.position.set(body.x, body.y + 5, body.z + 8);
buildMenu();
// coming from "Next mission": start right away
const autoplay = new URLSearchParams(location.search).get('play') as Difficulty | null;
if (autoplay && DIFFICULTY[autoplay]) {
  shownHowTo = true;
  begin(autoplay);
}
requestAnimationFrame(frame);
function drawRobot(s: RobotState, m: RobotModel, dt: number) {
  const top = s.data.arena.top;
  m.root.position.set(s.x, top, s.z);
  m.root.rotation.y = Math.atan2(s.dirX, s.dirZ);
  const ph = s.phase;
  // walking: legs step; wind-up: one foot lifts high; stomp: slam down; stuck: shaking with steam
  const walkK = ph === 'walk' ? Math.sin(time * 5) : 0;
  const lift = ph === 'windup' ? Math.min(1, 1 - s.timer / ROBOT.windupTime + 0.4) : 0;
  m.legs[0].position.y = 1.25 + Math.max(0, walkK) * 0.25 + lift * 0.9;
  m.legs[1].position.y = 1.25 + Math.max(0, -walkK) * 0.25;
  m.body.position.y = ph === 'defeated' ? -0.9 : ph === 'stomp' ? -0.08 : Math.abs(walkK) * 0.06;
  m.body.rotation.z = ph === 'wobble' ? Math.sin(time * 25) * 0.15 : ph === 'stuck' ? Math.sin(time * 40) * 0.025 : ph === 'defeated' ? 0.12 : lift * -0.08;
  m.body.rotation.x = ph === 'defeated' ? 0.2 : 0;
  m.arms.forEach((arm, k) => (arm.rotation.x = ph === 'walk' ? (k ? -walkK : walkK) * 0.4 : ph === 'windup' ? -0.9 : ph === 'defeated' ? 0.3 : 0));
  m.eyes.color.set(ph === 'windup' || ph === 'stomp' ? 0xff3344 : s.furious ? 0xff9a3c : ph === 'defeated' ? 0x3a3f57 : 0x39ff9c);
  m.eyes.emissive.copy(m.eyes.color);
  m.shell.emissiveIntensity = s.flash > 0 ? 0.6 : ph === 'stuck' ? 0.12 + Math.sin(time * 20) * 0.08 : 0;
  // gears pop out of their sockets while it is stuck
  m.sockets.forEach((sk, k) => {
    const g = m.gears[k];
    sk.position.y = ROBOT.gearHeight - (ph === 'defeated' ? 0.9 : 0);
    if (!s.gears[k] || g.parent !== sk) return;
    g.position.z = ph === 'stuck' ? 0.35 : 0;
    g.getObjectByName('spin')!.rotation.z = time * (ph === 'stuck' ? 9 : 3);
    const near = ph === 'stuck' && !body.onGround && gearInReach(s, body) === k;
    g.scale.setScalar(ph === 'stuck' ? (near ? 1.35 + Math.sin(time * 16) * 0.08 : 1.1) : 0.75);
  });
  if (ph === 'stuck' && Math.random() < dt * 8) fx.puff(s.x + (Math.random() - 0.5) * 1.5, top + 3.2, s.z + (Math.random() - 0.5) * 1.5);
  m.pilot.root.position.y = ph === 'defeated' ? 3.6 : 2.9;
  m.pilot.root.rotation.y = ph === 'defeated' ? Math.sin(time * 1.5) * 0.4 : 0;
  m.pilot.arms.forEach((arm, k) => arm.rotation.set(ph === 'defeated' ? (k ? -2.6 + Math.sin(time * 8) * 0.3 : -0.3) : ph === 'stuck' ? -2.4 : -0.6, 0, (k ? -1 : 1) * 0.3));
  m.pilot.scared.forEach((e) => (e.visible = ph === 'stuck' || ph === 'wobble'));
  m.pilot.sly.forEach((e) => (e.visible = !(ph === 'stuck' || ph === 'wobble')));
  // shockwave rings
  wavePool.forEach((w) => (w.visible = false));
  s.waves.forEach((w, i) => {
    const mesh = waveSlot(i);
    mesh.visible = true;
    mesh.position.set(w.x, top + ROBOT.waveHeight / 2, w.z);
    mesh.scale.set(w.r, 1, w.r);
    (mesh.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - w.r / ROBOT.waveMax) + 0.15;
  });
  for (let i = flyingGears.length - 1; i >= 0; i--) {
    const f = flyingGears[i];
    f.t += dt;
    f.vy -= 18 * dt;
    f.g.position.x += f.vx * dt;
    f.g.position.y = Math.max(top + 0.45, f.g.position.y + f.vy * dt);
    f.g.position.z += f.vz * dt;
    f.g.rotation.x += dt * 8;
    if (f.g.position.y <= top + 0.45) {
      f.vx *= 0.9;
      f.vz *= 0.9;
      f.vy = 0;
    }
  }
  $('boss-fill').style.width = `${(robotHp(s) / robotMaxHp(s)) * 100}%`;
  $('boss-hp').textContent = `⚙ ${robotHp(s)} / ${robotMaxHp(s)}`;
  const moods: Record<string, string> = {
    walk: s.furious ? '😡 FURIOUS! Faster, and three stomps in a row!' : '🤖 Stomping after you. Watch its feet!',
    windup: '🦶 Foot up! Get ready to JUMP the shockwave!',
    stomp: '💥 STOMP! Jump the ring!',
    stuck: '♨ OVERHEATED! Jump near it and press jump to yank a gear!',
    wobble: '⚙ Wobble wobble...',
    defeated: '',
  };
  $('boss-state').textContent = moods[ph];
}

(window as unknown as { __game: unknown }).__game = {
  get robot() {
    return rb;
  },
  get gull() {
    return gl;
  },
  get ship() {
    return sh;
  },
  get sensing() {
    return sense.left > 0;
  },
  /** The moving obstacles (for browser tests). */
  get obstacles() {
    return obs;
  },
  /** Where the stolen scroll is lying, once a boss gives up. */
  get scroll() {
    return scroll.visible ? [scroll.position.x, scroll.position.z] : null;
  },
  get state() {
    return state;
  },
  get body() {
    return body;
  },
  obstacleZ: () => obs.moverBoxes[0]?.max[2] ?? null,
  /** Tests can turn Miko to face a direction (radians). */
  set face(a: number) {
    facing = a;
    miko.root.rotation.y = a;
  },
  get boss() {
    return boss;
  },
  get squeaks() {
    return sq;
  },
  get twins() {
    return tw;
  },
  get powers() {
    return [...powers];
  },
  get lookouts() {
    return world.guards.map((g) => ({ x: g.mesh.position.x, y: g.mesh.position.y, z: g.mesh.position.z, dizzy: g.dizzy, gone: g.gone }));
  },
};
