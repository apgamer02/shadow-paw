// Easy, Medium and Hard. Change the numbers here to tune the game; nothing else needs to change.
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface DifficultyRules {
  label: string;
  /** How many times Miko can be spotted before the mission restarts. */
  hearts: number;
  /** Seconds until sunrise. When the sun comes up, Sam wakes and the mission restarts. */
  sunriseSeconds: number;
  /** Multiplies how fast guards walk. */
  guardSpeed: number;
  /** Show Grandma Owl's tips. */
  hints: boolean;
  /** How long a lookout stays dizzy after a pounce or a paw swipe. */
  dizzySeconds: number;
  /** Multiplies boss health. */
  bossHealth: number;
  /** Multiplies how long a boss stays dazed or tired (your chance to hit). */
  bossStun: number;
}

export const DIFFICULTY: Record<Difficulty, DifficultyRules> = {
  easy: { label: 'Easy', hearts: 6, sunriseSeconds: 300, guardSpeed: 0.7, hints: true, dizzySeconds: 6, bossHealth: 0.7, bossStun: 1.4 },
  medium: { label: 'Medium', hearts: 4, sunriseSeconds: 210, guardSpeed: 1, hints: true, dizzySeconds: 4, bossHealth: 1, bossStun: 1 },
  hard: { label: 'Hard', hearts: 3, sunriseSeconds: 150, guardSpeed: 1.35, hints: false, dizzySeconds: 2.5, bossHealth: 1.3, bossStun: 0.75 },
};

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard'];
