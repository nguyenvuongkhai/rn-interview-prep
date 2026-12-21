import type { Difficulty } from '../core/schema';

export const DIFFICULTY_SETTING = 'difficulty';

/** Auto keeps the default mix; a number targets that question difficulty (1 Mid, 2 Senior, 3 Staff). */
export type DifficultyPref = 'auto' | Difficulty;

export const DIFFICULTY_PREFS: DifficultyPref[] = ['auto', 1, 2, 3];

export const isDifficultyPref = (value: unknown): value is DifficultyPref =>
  value === 'auto' || value === 1 || value === 2 || value === 3;

export const readDifficulty = (value: unknown): DifficultyPref => (isDifficultyPref(value) ? value : 'auto');

export const toLevel = (pref: DifficultyPref): Difficulty | undefined => (pref === 'auto' ? undefined : pref);
