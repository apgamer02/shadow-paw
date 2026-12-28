// Cat-Sense (no graphics): press C (or SENSE) and for a few seconds Miko sees hidden things. Then it needs a short rest.
export const SENSE = { time: 5, rest: 2.5 };

export interface SenseState {
  /** Seconds of sensing left (0 = off). */
  left: number;
  /** Seconds until it can be used again. */
  rest: number;
}

export const makeSense = (): SenseState => ({ left: 0, rest: 0 });

/** Try to start sensing. Returns true if it started. */
export function startSense(s: SenseState): boolean {
  if (s.left > 0 || s.rest > 0) return false;
  s.left = SENSE.time;
  return true;
}

export function updateSense(s: SenseState, dt: number): void {
  if (s.left > 0) {
    s.left = Math.max(0, s.left - dt);
    if (s.left === 0) s.rest = SENSE.rest;
  } else s.rest = Math.max(0, s.rest - dt);
}

/** How strongly hidden things show (0..1): fades in quickly and fades out in the last second. */
export const senseGlow = (s: SenseState): number => (s.left <= 0 ? 0 : Math.min(1, (SENSE.time - s.left) * 4, s.left));
