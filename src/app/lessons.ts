import { daysInARow } from './progress';

export const LESSONS_SETTING = 'lessons-learned';

/** One "Mark as learned" on a local calendar day (YYYY-MM-DD). */
export interface LearnedRecord {
  lessonId: string;
  date: string;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const isLearnedRecords = (value: unknown): value is LearnedRecord[] =>
  Array.isArray(value) &&
  value.every((r) => {
    if (typeof r !== 'object' || r === null) return false;
    const { lessonId, date } = r as Partial<LearnedRecord>;
    return typeof lessonId === 'string' && typeof date === 'string' && DATE.test(date);
  });

/** A stored value is only trusted when every record is well formed. */
export const readLearned = (value: unknown): LearnedRecord[] => (isLearnedRecords(value) ? value : []);

export const isLearnedOn = (records: LearnedRecord[], lessonId: string, date: string): boolean =>
  records.some((r) => r.lessonId === lessonId && r.date === date);

export function markLearned(records: LearnedRecord[], lessonId: string, date: string): LearnedRecord[] {
  return isLearnedOn(records, lessonId, date) ? records : [...records, { lessonId, date }];
}

export function unmarkLearned(records: LearnedRecord[], lessonId: string, date: string): LearnedRecord[] {
  return records.filter((r) => !(r.lessonId === lessonId && r.date === date));
}

export function toggleLearned(records: LearnedRecord[], lessonId: string, date: string): LearnedRecord[] {
  return isLearnedOn(records, lessonId, date) ? unmarkLearned(records, lessonId, date) : markLearned(records, lessonId, date);
}

/** Days in a row with at least one lesson learned. */
export const lessonStreak = (records: LearnedRecord[], today: string): number =>
  daysInARow(new Set(records.map((r) => r.date)), today);

/** Distinct lessons learned on that day. */
export const learnedOn = (records: LearnedRecord[], date: string): number =>
  new Set(records.filter((r) => r.date === date).map((r) => r.lessonId)).size;

/** Distinct lessons ever learned, counting only lessons that still exist. */
export function learnedTotal(records: LearnedRecord[], lessonIds: Iterable<string>): number {
  const known = new Set(lessonIds);
  return new Set(records.map((r) => r.lessonId).filter((id) => known.has(id))).size;
}
