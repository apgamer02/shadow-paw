// Simple, testable movement rules. No graphics code in this file.
// The world is made of solid boxes (buildings). Miko can stand on top of a box and cannot walk through its sides.

export type Vec3 = [number, number, number];

export interface Box {
  min: Vec3;
  max: Vec3;
  /** Landing on this box launches Miko upward at this speed (a bouncy awning). */
  bounce?: number;
  /** A conveyor belt: standing on it pushes Miko this fast (x, z). */
  push?: [number, number];
  /** A wet, slippery roof: Miko slides and needs time to speed up, slow down and turn. */
  slippery?: boolean;
  /** A round platform (a spinning stall top): Miko stands on it inside this circle. */
  round?: { cx: number; cz: number; r: number };
  /** A wall with glowing paw marks. With the Wall Run power, Miko can run along its side without falling. */
  runWall?: boolean;
}

export interface Body {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  onGround: boolean;
  /** Jumps used since Miko last stood on something. */
  jumpsUsed: number;
  /** Seconds left in which Miko can still jump after running off an edge. */
  coyote: number;
  /** Seconds left in which an early jump press still counts when Miko lands. */
  jumpBuffer: number;
  /** The box Miko is standing on (used to ride moving platforms), or null in the air. */
  ground: Box | null;
  /** Set for one step when Miko bounced off a bouncy box. */
  bounced: boolean;
  /** Set for one step when Miko landed. Holds the falling speed, for effects. */
  landedSpeed: number;
  /** True while Miko is running along a wall (Wall Run power). */
  onWall: boolean;
  /** Seconds spent on walls since Miko last stood on something. */
  wallTime: number;
  /** The last wall Miko ran on. Jumping to a different wall gives a fresh wall run. */
  lastWall: Box | null;
  /** The yarn hook Miko is swinging to (Grappling Yarn power), or null. */
  grapple: Vec3 | null;
  /** The hook Miko last swung from, so she does not grab it again right away. */
  lastHook: Vec3 | null;
  /** True while the Glide Cape is open: Miko floats down slowly and flies farther. */
  gliding: boolean;
}

export interface MoveInput {
  /** -1 (left) to 1 (right) */
  x: number;
  /** -1 (forward, away from the camera) to 1 (back) */
  z: number;
  /** True only on the frame the jump button was pressed. */
  jump: boolean;
  /** True while the sprint button is held: Miko runs faster and jumps farther. */
  sprint?: boolean;
  /** Extra speed multiplier, used for the pounce-dash. Lets the input go past full speed. */
  boost?: number;
  /** A wind gust blowing Miko along (x, z), in the air and on the ground. */
  wind?: [number, number];
  /** Warm air rising from a food stall: lifts Miko up at this speed while her Glide Cape is open. */
  lift?: number;
}

export const PHYS = {
  speed: 6.5,
  /** Sprinting multiplies the running speed by this. */
  sprintBoost: 1.55,
  gravity: -30,
  jumpSpeed: 11,
  radius: 0.35,
  /** How tall Miko is, for bumping into things overhead. */
  height: 1.7,
  /** Miko still lands when this close to the edge of a roof, so near-misses are forgiven. */
  ledgeGrace: 0.3,
  /** Below this height Miko has fallen off the rooftops. */
  fallLimit: -12,
  /** A short grace time to jump after running off an edge. */
  coyoteTime: 0.15,
  /** A jump pressed this long before landing still happens. */
  bufferTime: 0.15,
  /** Physics runs in small, equal steps so every jump is the same, whatever the frame rate. */
  fixedStep: 1 / 120,
  /** How long Miko can run along walls before she has to land (Wall Run power). */
  wallRunTime: 1.6,
  /** Miko sticks to a run-wall when her side is this close to it. */
  wallReach: 0.7,
  /** Grappling Yarn: how far away Miko can throw the yarn to a hook, and how fast it pulls her. */
  yarnRange: 7.5,
  yarnSpeed: 13,
  /** When Miko lets go of a hook she flies on with this upward speed. */
  yarnFling: 8,
  /** Glide Cape: the fastest Miko falls with the cape open, and how much faster she flies forward. */
  glideFall: 2.0,
  glideBoost: 1.2,
  /** How quickly Miko gets a grip on a slippery roof (higher = less slide). */
  slipGrip: 2.6,
};

export function makeBody(at: Vec3): Body {
  return { x: at[0], y: at[1], z: at[2], vx: 0, vy: 0, vz: 0, onGround: false, jumpsUsed: 0, coyote: 0, jumpBuffer: 0, ground: null, bounced: false, landedSpeed: 0, onWall: false, wallTime: 0, lastWall: null, grapple: null, lastHook: null, gliding: false };
}

/** Is Miko right next to the side of a run-wall, at a height where she can run on it? */
export function touchingRunWall(x: number, z: number, y: number, boxes: Box[]): Box | null {
  for (const b of boxes) {
    if (!b.runWall) continue;
    if (insideXZ(b, x, z, PHYS.wallReach) && y < b.max[1] - 0.4 && y + PHYS.height > b.min[1]) return b;
  }
  return null;
}

/** Tallest jump Miko can make, in world units. Useful for level design checks. */
export const maxJumpHeight = (): number => (PHYS.jumpSpeed * PHYS.jumpSpeed) / (2 * -PHYS.gravity);

/** How far Miko travels in one jump on flat ground. */
export const jumpDistance = (): number => ((2 * PHYS.jumpSpeed) / -PHYS.gravity) * PHYS.speed;

const insideXZ = (b: Box, x: number, z: number, margin: number): boolean =>
  b.round
    ? Math.hypot(x - b.round.cx, z - b.round.cz) < b.round.r + margin
    : x > b.min[0] - margin && x < b.max[0] + margin && z > b.min[2] - margin && z < b.max[2] + margin;

/** The yarn hook Miko could swing to right now: close enough, not below her feet, and not behind her. */
export function hookInReach(body: Body, hooks: Vec3[]): Vec3 | null {
  let best: Vec3 | null = null;
  let bestD = PHYS.yarnRange;
  const moving = Math.hypot(body.vx, body.vz);
  for (const h of hooks) {
    if (h === body.lastHook) continue;
    const dx = h[0] - body.x;
    const dz = h[2] - body.z;
    const d = Math.hypot(dx, h[1] - body.y, dz);
    const ahead = moving < 0.5 || (dx * body.vx + dz * body.vz) / (moving * (Math.hypot(dx, dz) || 1)) > -0.2;
    if (d < bestD && h[1] > body.y - 1 && ahead) {
      best = h;
      bestD = d;
    }
  }
  return best;
}

function blocked(x: number, z: number, y: number, boxes: Box[]): boolean {
  return boxes.some((b) => insideXZ(b, x, z, PHYS.ledgeGrace) && y < b.max[1] - 0.05 && y + PHYS.height > b.min[1]);
}

/**
 * Move a body one step.
 * @param maxJumps 1 = normal jump. 2 = double jump (the power Miko wins from Brutus).
 * @param wallRun the Wall Run power (from Squeaks)
 * @param hooks yarn hooks Miko can swing to (pass them only when Miko has the Grappling Yarn power)
 * @param glide the Glide Cape power (from Big Cheese): press jump in the air when no jumps are left to open the cape
 */
export function step(body: Body, input: MoveInput, dt: number, boxes: Box[], maxJumps = 1, wallRun = false, hooks: Vec3[] = [], glide = false): void {
  // GRAPPLING YARN: jump in the air near a glowing hook, and the yarn pulls Miko to it
  if (!body.grapple && input.jump && !body.onGround && body.coyote <= 0 && hooks.length) {
    const h = hookInReach(body, hooks);
    if (h) {
      body.grapple = h;
      body.gliding = false;
    }
  }
  if (body.grapple) {
    const h = body.grapple;
    const dx = h[0] - body.x;
    const dy = h[1] - body.y;
    const dz = h[2] - body.z;
    const d = Math.hypot(dx, dy, dz);
    const stepLen = PHYS.yarnSpeed * dt;
    if (d <= Math.max(0.6, stepLen)) {
      // let go: fly on forward and up
      const flat = Math.hypot(body.vx, body.vz) || 1;
      body.vx = (body.vx / flat) * PHYS.speed;
      body.vz = (body.vz / flat) * PHYS.speed;
      body.vy = PHYS.yarnFling;
      body.lastHook = h;
      body.grapple = null;
      body.jumpsUsed = 1;
      body.jumpBuffer = 0;
    } else {
      body.vx = (dx / d) * PHYS.yarnSpeed;
      body.vy = (dy / d) * PHYS.yarnSpeed;
      body.vz = (dz / d) * PHYS.yarnSpeed;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
      body.z += body.vz * dt;
      body.onGround = false;
      body.ground = null;
      body.onWall = false;
      body.bounced = false;
      body.landedSpeed = 0;
      return;
    }
  }
  const len = Math.hypot(input.x, input.z);
  const ix = len > 1 ? input.x / len : input.x;
  const iz = len > 1 ? input.z / len : input.z;
  const speed = body.gliding ? PHYS.speed * PHYS.glideBoost : PHYS.speed * (input.sprint ? PHYS.sprintBoost : 1) * (input.boost ?? 1);
  let tvx = ix * speed;
  let tvz = iz * speed;
  const floor = body.onGround ? body.ground : null;
  if (floor?.push) {
    tvx += floor.push[0];
    tvz += floor.push[1];
  }
  if (input.wind) {
    tvx += input.wind[0];
    tvz += input.wind[1];
  }
  if (floor?.slippery) {
    // sliding: Miko's speed only slowly turns toward where she wants to go
    const k = Math.min(1, PHYS.slipGrip * dt);
    body.vx += (tvx - body.vx) * k;
    body.vz += (tvz - body.vz) * k;
  } else {
    body.vx = tvx;
    body.vz = tvz;
  }

  if (input.jump) body.jumpBuffer = PHYS.bufferTime;
  let jumped = false;
  if (body.jumpBuffer > 0) {
    if ((body.onGround || body.coyote > 0) && body.jumpsUsed === 0) {
      body.jumpsUsed = 1;
      jumped = true;
    } else if (input.jump && maxJumps > 1 && body.jumpsUsed < maxJumps) {
      // extra jumps in the air (double jump power); only on a fresh press
      body.jumpsUsed = Math.max(1, body.jumpsUsed) + 1;
      jumped = true;
    }
    if (jumped) {
      body.vy = PHYS.jumpSpeed;
      body.onGround = false;
      body.coyote = 0;
      body.jumpBuffer = 0;
      body.gliding = false;
    }
  }
  // GLIDE CAPE: no jumps left in the air? A jump press opens the cape instead
  if (glide && input.jump && !jumped && !body.onGround && !body.onWall && body.coyote <= 0 && !body.gliding) {
    body.gliding = true;
    body.jumpBuffer = 0;
  }
  body.jumpBuffer = Math.max(0, body.jumpBuffer - dt);

  const nx = body.x + body.vx * dt;
  if (!blocked(nx, body.z, body.y, boxes)) body.x = nx;
  const nz = body.z + body.vz * dt;
  if (!blocked(body.x, nz, body.y, boxes)) body.z = nz;

  // WALL RUN: in the air, running next to a run-wall, Miko runs along it instead of falling (for a short time)
  const wasOnWall = body.onWall;
  const wall = wallRun && !body.onGround && Math.hypot(body.vx, body.vz) > 1 ? touchingRunWall(body.x, body.z, body.y, boxes) : null;
  // a different wall gives a fresh wall run, so Miko can leap from wall to wall
  if (wall && wall !== body.lastWall) {
    body.lastWall = wall;
    body.wallTime = 0;
  }
  body.onWall = wall !== null && body.wallTime < PHYS.wallRunTime;
  if (body.onWall) {
    body.gliding = false;
    body.wallTime += dt;
    // rising slows down, then she holds her height
    body.vy = body.vy > 0 ? body.vy + PHYS.gravity * 0.5 * dt : 0;
    // she can jump off the wall (and double jump after)
    body.jumpsUsed = 0;
    body.coyote = PHYS.coyoteTime;
  } else {
    if (wasOnWall) body.coyote = PHYS.coyoteTime;
    // the cape catches the air: warm air from a stall lifts Miko up, otherwise she falls slowly
    if (body.gliding && input.lift) body.vy += (input.lift - body.vy) * Math.min(1, 4 * dt);
    else {
      body.vy += PHYS.gravity * dt;
      if (body.gliding) body.vy = Math.max(body.vy, -PHYS.glideFall);
    }
  }
  let ny = body.y + body.vy * dt;
  let landed = false;
  let support: Box | null = null;
  const fallSpeed = -body.vy;
  body.bounced = false;
  body.landedSpeed = 0;
  if (body.vy > 0) {
    // bump your head on something above
    for (const b of boxes) {
      if (insideXZ(b, body.x, body.z, 0) && body.y + PHYS.height <= b.min[1] && ny + PHYS.height > b.min[1]) {
        ny = b.min[1] - PHYS.height;
        body.vy = 0;
      }
    }
  }
  if (body.vy <= 0) {
    for (const b of boxes) {
      const top = b.max[1];
      if (insideXZ(b, body.x, body.z, PHYS.ledgeGrace) && body.y >= top - 0.05 && ny <= top && (!support || top >= support.max[1])) {
        ny = top;
        body.vy = 0;
        landed = true;
        support = b;
      }
    }
  }
  if (support?.bounce) {
    body.vy = support.bounce;
    body.jumpsUsed = 1;
    body.bounced = true;
    landed = false;
    support = null;
  }
  if (landed && !body.onGround) body.landedSpeed = fallSpeed;
  body.y = ny;
  body.onGround = landed;
  body.ground = support;
  if (landed) {
    body.jumpsUsed = 0;
    body.wallTime = 0;
    body.onWall = false;
    body.lastWall = null;
    body.lastHook = null;
    body.gliding = false;
    body.coyote = PHYS.coyoteTime;
  } else {
    body.coyote = Math.max(0, body.coyote - dt);
  }
}

/** Height of the highest roof under a point, or null if there is only the street far below. */
export function groundUnder(x: number, z: number, y: number, boxes: Box[]): number | null {
  let best: number | null = null;
  for (const b of boxes) {
    const top = b.max[1];
    if (insideXZ(b, x, z, PHYS.ledgeGrace) && top <= y + 0.01 && (best === null || top > best)) best = top;
  }
  return best;
}

export const hasFallen = (body: Body): boolean => body.y < PHYS.fallLimit;
