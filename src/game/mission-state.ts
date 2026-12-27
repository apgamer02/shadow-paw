// The rules of a mission: hearts, coins, the sunrise timer, winning and losing. No graphics code here.
import type { Mission } from '../data/levels/types';
import { DIFFICULTY, type Difficulty } from './difficulty';

export type Status = 'playing' | 'won' | 'out-of-hearts' | 'sunrise';

export interface MissionState {
  difficulty: Difficulty;
  hearts: number;
  maxHearts: number;
  coins: number;
  totalCoins: number;
  timeLeft: number;
  totalTime: number;
  /** Index into mission.checkpoints of the last checkpoint reached. */
  checkpoint: number;
  /** Rat Gang lookouts Miko chased away. */
  chased: number;
  totalLookouts: number;
  status: Status;
}

export function startMission(mission: Mission, difficulty: Difficulty): MissionState {
  const rules = DIFFICULTY[difficulty];
  return {
    difficulty,
    hearts: rules.hearts,
    maxHearts: rules.hearts,
    coins: 0,
    totalCoins: mission.coins.length,
    timeLeft: rules.sunriseSeconds,
    totalTime: rules.sunriseSeconds,
    checkpoint: 0,
    chased: 0,
    totalLookouts: mission.guards.length,
    status: 'playing',
  };
}

export function tick(s: MissionState, dt: number): void {
  if (s.status !== 'playing') return;
  s.timeLeft = Math.max(0, s.timeLeft - dt);
  if (s.timeLeft === 0) s.status = 'sunrise';
}

/** A lookout saw Miko, or Miko fell. Lose one heart. */
export function loseHeart(s: MissionState): void {
  if (s.status !== 'playing') return;
  s.hearts = Math.max(0, s.hearts - 1);
  if (s.hearts === 0) s.status = 'out-of-hearts';
}

export function collectCoin(s: MissionState): void {
  s.coins = Math.min(s.totalCoins, s.coins + 1);
}

export function reachCheckpoint(s: MissionState, index: number): void {
  if (index > s.checkpoint) s.checkpoint = index;
}

export function win(s: MissionState): void {
  if (s.status === 'playing') s.status = 'won';
}

/** 0 at the start of the night, 1 when the sun comes up. Used to color the sky. */
export const dawnProgress = (s: MissionState): number => 1 - s.timeLeft / s.totalTime;

/**
 * Move a lookout along its patrol line. t goes 0 -> 1 -> 0 and so on.
 * @param length length of the patrol line in world units
 */
export function patrol(t: number, dir: 1 | -1, speed: number, length: number, dt: number): { t: number; dir: 1 | -1 } {
  if (length <= 0) return { t: 0, dir };
  let nt = t + (dir * speed * dt) / length;
  let nd = dir;
  if (nt >= 1) {
    nt = 2 - nt;
    nd = -1;
  } else if (nt <= 0) {
    nt = -nt;
    nd = 1;
  }
  return { t: Math.min(1, Math.max(0, nt)), dir: nd };
}

export type Contact = 'stomp' | 'caught' | null;

/**
 * What happens when Miko is near a Rat Gang lookout.
 * Landing on its head makes it dizzy ("stomp"). Bumping into it sends Miko back ("caught").
 * @param dx Miko minus lookout, left-right
 * @param dy Miko's feet minus the lookout's feet
 * @param dz Miko minus lookout, front-back
 * @param vy Miko's up-down speed (negative = falling)
 */
export function lookoutContact(dx: number, dy: number, dz: number, vy: number): Contact {
  const flat = Math.hypot(dx, dz);
  if (vy < 0 && dy > 0.4 && dy < 1.7 && flat < 1.0) return 'stomp';
  if (flat < 1.0 && Math.abs(dy) < 0.4) return 'caught';
  return null;
}

/** Paw swipe range: a lookout this close can be hit. It is longer than the catch range, so you can hit first. */
export const SWIPE_RANGE = 1.7;

/**
 * Miko pounced on or swiped a lookout.
 * The first hit makes it dizzy. A hit while it is dizzy chases it away for good (it runs home to the Rat Gang).
 * @returns the new dizzy time, and whether it ran away
 */
export function hitLookout(s: MissionState, dizzy: number): { dizzy: number; chasedAway: boolean } {
  if (dizzy > 0) {
    s.chased = Math.min(s.totalLookouts, s.chased + 1);
    return { dizzy: 0, chasedAway: true };
  }
  return { dizzy: DIFFICULTY[s.difficulty].dizzySeconds, chasedAway: false };
}
