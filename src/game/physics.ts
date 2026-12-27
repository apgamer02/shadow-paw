// Simple, testable movement rules. No graphics code in this file.
// The world is made of solid boxes (buildings). Miko can stand on top of a box and cannot walk through its sides.

export type Vec3 = [number, number, number];

export interface Box {
  min: Vec3;
  max: Vec3;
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
}

export interface MoveInput {
  /** -1 (left) to 1 (right) */
  x: number;
  /** -1 (forward, away from the camera) to 1 (back) */
  z: number;
  /** True only on the frame the jump button was pressed. */
  jump: boolean;
}

export const PHYS = {
  speed: 6,
  gravity: -28,
  jumpSpeed: 10,
  radius: 0.35,
  /** Below this height Miko has fallen off the rooftops. */
  fallLimit: -12,
  /** A short grace time to jump after running off an edge, so jumps feel fair. */
  coyoteTime: 0.12,
};

export function makeBody(at: Vec3): Body {
  return { x: at[0], y: at[1], z: at[2], vx: 0, vy: 0, vz: 0, onGround: false, jumpsUsed: 0, coyote: 0 };
}

/** Tallest jump Miko can make, in world units. Useful for level design checks. */
export const maxJumpHeight = (): number => (PHYS.jumpSpeed * PHYS.jumpSpeed) / (2 * -PHYS.gravity);

const insideXZ = (b: Box, x: number, z: number, margin: number): boolean =>
  x > b.min[0] - margin && x < b.max[0] + margin && z > b.min[2] - margin && z < b.max[2] + margin;

function blocked(x: number, z: number, y: number, boxes: Box[]): boolean {
  return boxes.some((b) => insideXZ(b, x, z, PHYS.radius) && y < b.max[1] - 0.05 && y > b.min[1]);
}

/**
 * Move a body one step.
 * @param maxJumps 1 = normal jump. 2 = double jump (the power Miko wins from Brutus).
 */
export function step(body: Body, input: MoveInput, dt: number, boxes: Box[], maxJumps = 1): void {
  const len = Math.hypot(input.x, input.z);
  const ix = len > 1 ? input.x / len : input.x;
  const iz = len > 1 ? input.z / len : input.z;
  body.vx = ix * PHYS.speed;
  body.vz = iz * PHYS.speed;

  if (input.jump) {
    if ((body.onGround || body.coyote > 0) && body.jumpsUsed === 0) {
      body.vy = PHYS.jumpSpeed;
      body.jumpsUsed = 1;
    } else if (maxJumps > 1 && body.jumpsUsed < maxJumps) {
      // extra jumps in the air (double jump power)
      body.vy = PHYS.jumpSpeed;
      body.jumpsUsed = Math.max(1, body.jumpsUsed) + 1;
    }
    if (body.jumpsUsed > 0) {
      body.onGround = false;
      body.coyote = 0;
    }
  }

  const nx = body.x + body.vx * dt;
  if (!blocked(nx, body.z, body.y, boxes)) body.x = nx;
  const nz = body.z + body.vz * dt;
  if (!blocked(body.x, nz, body.y, boxes)) body.z = nz;

  body.vy += PHYS.gravity * dt;
  let ny = body.y + body.vy * dt;
  let landed = false;
  if (body.vy <= 0) {
    for (const b of boxes) {
      const top = b.max[1];
      if (insideXZ(b, body.x, body.z, 0) && body.y >= top - 0.05 && ny <= top) {
        ny = top;
        body.vy = 0;
        landed = true;
      }
    }
  }
  body.y = ny;
  body.onGround = landed;
  if (landed) {
    body.jumpsUsed = 0;
    body.coyote = PHYS.coyoteTime;
  } else {
    body.coyote = Math.max(0, body.coyote - dt);
  }
}

export const hasFallen = (body: Body): boolean => body.y < PHYS.fallLimit;
