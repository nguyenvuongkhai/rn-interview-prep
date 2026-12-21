import { describe, expect, it } from 'vitest';
import { isDifficultyPref, readDifficulty, toLevel } from './difficulty';

describe('difficulty setting', () => {
  it('accepts auto and the three levels only', () => {
    for (const v of ['auto', 1, 2, 3]) expect(isDifficultyPref(v)).toBe(true);
    for (const v of [0, 4, '2', null, undefined]) expect(isDifficultyPref(v)).toBe(false);
  });

  it('reads anything unknown as auto', () => {
    expect(readDifficulty(2)).toBe(2);
    expect(readDifficulty('hard')).toBe('auto');
    expect(readDifficulty(undefined)).toBe('auto');
  });

  it('turns auto into no level', () => {
    expect(toLevel('auto')).toBeUndefined();
    expect(toLevel(3)).toBe(3);
  });
});
