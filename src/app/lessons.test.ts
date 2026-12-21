import { describe, expect, it } from 'vitest';
import {
  isLearnedOn,
  learnedOn,
  learnedTotal,
  lessonStreak,
  markLearned,
  readLearned,
  toggleLearned,
  unmarkLearned,
  type LearnedRecord,
} from './lessons';

const r = (lessonId: string, date: string): LearnedRecord => ({ lessonId, date });

describe('lessons learned', () => {
  it('marks a lesson once per day and again on a later day', () => {
    const once = markLearned([], 'a', '2026-12-20');
    expect(markLearned(once, 'a', '2026-12-20')).toBe(once);
    expect(markLearned(once, 'a', '2026-12-21')).toEqual([r('a', '2026-12-20'), r('a', '2026-12-21')]);
  });

  it('unmarks only that lesson on that day', () => {
    const records = [r('a', '2026-12-20'), r('a', '2026-12-21'), r('b', '2026-12-21')];
    expect(unmarkLearned(records, 'a', '2026-12-21')).toEqual([r('a', '2026-12-20'), r('b', '2026-12-21')]);
  });

  it('toggles between marked and unmarked', () => {
    const on = toggleLearned([], 'a', '2026-12-21');
    expect(isLearnedOn(on, 'a', '2026-12-21')).toBe(true);
    expect(isLearnedOn(toggleLearned(on, 'a', '2026-12-21'), 'a', '2026-12-21')).toBe(false);
  });

  it('counts days in a row, ending today or yesterday', () => {
    const records = [r('a', '2026-12-18'), r('b', '2026-12-19'), r('c', '2026-12-20'), r('d', '2026-12-20')];
    expect(lessonStreak(records, '2026-12-20')).toBe(3);
    expect(lessonStreak(records, '2026-12-21')).toBe(3);
    expect(lessonStreak(records, '2026-12-22')).toBe(0);
    expect(lessonStreak([], '2026-12-21')).toBe(0);
  });

  it('counts distinct lessons per day and in total, ignoring removed lessons', () => {
    const records = [r('a', '2026-12-20'), r('b', '2026-12-21'), r('a', '2026-12-21'), r('gone', '2026-12-21')];
    expect(learnedOn(records, '2026-12-21')).toBe(3);
    expect(learnedTotal(records, ['a', 'b', 'c'])).toBe(2);
  });

  it('reads only well-formed records', () => {
    expect(readLearned([r('a', '2026-12-21')])).toEqual([r('a', '2026-12-21')]);
    expect(readLearned([{ lessonId: 'a', date: 'yesterday' }])).toEqual([]);
    expect(readLearned('a')).toEqual([]);
    expect(readLearned(undefined)).toEqual([]);
  });
});
