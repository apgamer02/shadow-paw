// Saves which missions were finished, on this device only. Nothing is ever sent anywhere.
import type { Difficulty } from './difficulty';

const KEY = 'shadow-paw.progress.v1';

export interface MissionResult {
  completed: boolean;
  bestCoins: number;
}

export type Progress = Record<string, Partial<Record<Difficulty, MissionResult>>>;

export function loadProgress(storage: Pick<Storage, 'getItem'> = localStorage): Progress {
  try {
    const raw = storage.getItem(KEY);
    const data: unknown = raw ? JSON.parse(raw) : {};
    return data && typeof data === 'object' ? (data as Progress) : {};
  } catch {
    return {};
  }
}

export function saveResult(missionId: string, difficulty: Difficulty, coins: number, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): Progress {
  const progress = loadProgress(storage);
  const prev = progress[missionId]?.[difficulty];
  progress[missionId] = { ...progress[missionId], [difficulty]: { completed: true, bestCoins: Math.max(coins, prev?.bestCoins ?? 0) } };
  try {
    storage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage can be full or blocked (private browsing). The game still works.
  }
  return progress;
}
