# P11 Streak, Guide and Difficulty Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an optional test difficulty setting (Auto by default), a lesson streak driven by a "Mark as learned" button, and a Guide page.

**Architecture:** Difficulty is an optional `level` input to the pure `buildSession`, read from a `difficulty` setting by `SessionService`. Lesson learning is a `lessons-learned` setting (array of `{ lessonId, date }`) held in `App.tsx` state like the roadmap ticks, with pure helpers in `src/app/lessons.ts`. The guide is two markdown content files loaded by `loadContent` and shown by a new `#/guide` route.

**Tech Stack:** Vite, React 19, TypeScript, zod, Dexie, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-21-streak-guide-difficulty-design.md`

**Branch:** `P11-0.11.0-P11-RIP-streak-guide-difficulty`

**Verification rule for this project:** the agent never runs builds or tests. Each task lists the command that verifies it; the owner runs them. Commit after each task anyway.

---

## File map

| File | Change | Responsibility |
|---|---|---|
| `src/core/sessionBuilder.ts` | modify | `level` input, `byLevel` helper |
| `src/core/sessionBuilder.test.ts` | modify | level tests |
| `src/app/difficulty.ts` | create | setting key, type, validation |
| `src/app/difficulty.test.ts` | create | |
| `src/app/sessionService.ts` | modify | read level, `getDifficulty`/`setDifficulty`, `Overview.level` |
| `src/app/sessionService.test.ts` | modify | |
| `src/app/backup.ts` | modify | validators for the two new settings |
| `src/app/backup.test.ts` | modify | |
| `src/app/progress.ts` | modify | extract `daysInARow` |
| `src/app/lessons.ts` | create | learned records and counts |
| `src/app/lessons.test.ts` | create | |
| `src/content/load.ts` | modify | `guideFiles`, `Content.guide`, `EMPTY_GUIDE` |
| `src/content/load.test.ts` | modify | |
| `src/content/index.ts` | modify | glob the guide files |
| `src/app/report.test.ts` | modify | add `guide` to the `Content` literal |
| `src/app/router.ts`, `router.test.ts` | modify | `#/guide` |
| `src/ui/Chrome.tsx` | modify | Guide nav item |
| `src/screens/GuideScreen.tsx` | create | |
| `src/screens/SettingsScreen.tsx` | modify | difficulty section |
| `src/screens/TodayScreen.tsx` | modify | level line |
| `src/screens/LessonScreen.tsx` | modify | mark-as-learned button and today count |
| `src/screens/ProgressScreen.tsx` | modify | three lesson stats |
| `src/App.tsx` | modify | boot + state for learned records, guide route |
| `src/i18n/strings.ts` | modify | new UI strings |
| `content/guide/guide.vi.md`, `guide.en.md` | create | guide text |

---

### Task 1: Difficulty level in the session builder

**Files:**
- Modify: `src/core/sessionBuilder.ts`
- Test: `src/core/sessionBuilder.test.ts`

- [ ] **Step 1: Write the failing tests.** In `src/core/sessionBuilder.test.ts`, change the builder import to:

```ts
import { buildSession, byLevel, type BuildInput, type Duration, type SessionPlan } from './sessionBuilder';
```

Then append at the end of the file:

```ts
describe('byLevel', () => {
  it('orders by distance from the level and keeps the order among equals', () => {
    const items = [mcq('a', { difficulty: 1 }), mcq('b', { difficulty: 3 }), mcq('c', { difficulty: 2 }), mcq('d', { difficulty: 3 })];
    expect(byLevel(items, 3).map((i) => i.id)).toEqual(['b', 'd', 'c', 'a']);
    expect(byLevel(items, undefined)).toBe(items);
  });
});

describe('buildSession with a difficulty level', () => {
  // in `bank`, q0, q3, q6… are level 1, q1, q4… level 2 and q2, q5… level 3
  const quickDifficulties = (plan: SessionPlan) =>
    plan.itemIds
      .map((id) => byId.get(id)!)
      .filter((i) => i.type === 'mcq' || i.type === 'spot-bug')
      .map((i) => i.difficulty);

  it('Mid keeps quick questions at level 1, with level 2 only as stretch or fill', () => {
    const d = quickDifficulties(buildSession(input({ level: 1 })));
    expect(d).not.toContain(3);
    expect(d.filter((x) => x === 1).length).toBeGreaterThanOrEqual(d.length - 2);
  });

  it('Staff prefers level 3 and never picks level 1 while higher levels remain', () => {
    const d = quickDifficulties(buildSession(input({ level: 3 })));
    expect(d).not.toContain(1);
    expect(d.filter((x) => x === 3).length).toBeGreaterThan(d.length / 2);
  });

  it('keeps due reviews whatever the level', () => {
    expect(byId.get('q2')!.difficulty).toBe(3);
    const reviews = [{ itemId: 'q2', box: 1, dueAt: NOW - DAY_MS }];
    expect(buildSession(input({ level: 1, reviews })).itemIds).toContain('q2');
  });

  it('prefers the challenge closest to the level', () => {
    const challenges = (level: 1 | 3) => buildSession(input({ level })).itemIds.filter((id) => typeOf(id) === 'challenge');
    expect(challenges(1)).toEqual(['ch-small']);
    expect(challenges(3)).toEqual(['ch-mid']);
  });

  it('fills the budget from the nearest level when the chosen level runs short', () => {
    const hardOnly: Item[] = [
      ...Array.from({ length: 30 }, (_, i) => mcq(`h${i}`, { difficulty: 3, estSeconds: 60 })),
      challenge('ch-small', { difficulty: 1, estSeconds: 300 }),
    ];
    const plan = buildSession({
      ...input({ duration: 15 }),
      items: hardOnly,
      mastery: masteryByTopic(topics, [], indexById(hardOnly), NOW),
      level: 1,
    });
    expect(plan.estSeconds).toBeGreaterThanOrEqual(15 * 60 * 0.9);
    expect(plan.estSeconds).toBeLessThanOrEqual(15 * 60 * 1.1);
  });
});
```

- [ ] **Step 2: Implement.** In `src/core/sessionBuilder.ts`:

Add to `BuildInput`, after `mastery`:

```ts
  /** target difficulty; undefined means Auto and keeps the default mix */
  level?: Difficulty;
```

Add before `buildSession`:

```ts
/** Items ordered by distance from `level`, keeping the given order among equals; the same array when level is undefined. */
export function byLevel<T extends Item>(items: T[], level: Difficulty | undefined): T[] {
  if (level === undefined) return items;
  return [...items].sort((a, b) => Math.abs(a.difficulty - level) - Math.abs(b.difficulty - level));
}
```

In `buildSession`, destructure `level`:

```ts
  const { duration, date, now, items, attempts, reviews, mastery, level } = input;
```

Add after `weakestFirst`:

```ts
  // with a level, weak and unexplored picks stay at the level or one below it
  const inBand = (i: Item) => level === undefined || i.difficulty === level || i.difficulty === level - 1;
```

Replace the `pools` object and `rest`:

```ts
  const pools: Record<(typeof BUCKETS)[number][0], Item[]> = {
    due,
    weak: byLevel(weakestFirst(quickItems.filter((i) => isWeak(i) && inBand(i))), level),
    unexplored: byLevel(shuffle(quickItems.filter((i) => !seenTopics.has(i.topics[0]) && inBand(i)), rng), level),
    stretch: shuffle(
      quickItems.filter((i) =>
        level === undefined ? i.difficulty === 3 && (topicValue(i) ?? 0) >= 0.5 : i.difficulty === Math.min(level + 1, 3),
      ),
      rng,
    ),
  };
  const rest = byLevel(shuffle(quickItems, rng), level);
```

Replace `pickOne` with a level-aware wrapper around the old body:

```ts
  // open and challenge: weak topic → unexplored topic → anything
  const pickFrom = (candidates: Item[]): Item | undefined => {
    const preference = [
      weakestFirst(candidates.filter(isWeak)),
      shuffle(candidates.filter((i) => !seenTopics.has(i.topics[0])), rng),
      shuffle(candidates, rng),
    ];
    for (const pool of preference) {
      const [hit] = take(pool, 1);
      if (hit) return hit;
    }
    return undefined;
  };
  // with a level, try the closest difficulty first
  const pickOne = (candidates: Item[]): Item | undefined => {
    if (level === undefined) return pickFrom(candidates);
    for (const distance of [0, 1, 2]) {
      const tier = candidates.filter((i) => Math.abs(i.difficulty - level) === distance);
      if (tier.length === 0) continue;
      const hit = pickFrom(tier);
      if (hit) return hit;
    }
    return undefined;
  };
```

With `level` undefined every call happens in the same order as before, so the seeded output is unchanged and the existing tests still describe Auto.

- [ ] **Step 3: Verification (owner runs).** `npx vitest run src/core/sessionBuilder.test.ts`. Expected: all pass, including the existing tests.

- [ ] **Step 4: Commit.**

```bash
git add src/core/sessionBuilder.ts src/core/sessionBuilder.test.ts
git commit -m "P11: let the session builder target a difficulty level"
```

---

### Task 2: Difficulty setting, service and backup

**Files:**
- Create: `src/app/difficulty.ts`, `src/app/difficulty.test.ts`
- Modify: `src/app/sessionService.ts`, `src/app/sessionService.test.ts`, `src/app/backup.ts`, `src/app/backup.test.ts`

- [ ] **Step 1: Write `src/app/difficulty.test.ts`.**

```ts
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
```

- [ ] **Step 2: Create `src/app/difficulty.ts`.**

```ts
import type { Difficulty } from '../core/schema';

export const DIFFICULTY_SETTING = 'difficulty';

/** Auto keeps the default mix; a number targets that question difficulty (1 Mid, 2 Senior, 3 Staff). */
export type DifficultyPref = 'auto' | Difficulty;

export const DIFFICULTY_PREFS: DifficultyPref[] = ['auto', 1, 2, 3];

export const isDifficultyPref = (value: unknown): value is DifficultyPref =>
  value === 'auto' || value === 1 || value === 2 || value === 3;

export const readDifficulty = (value: unknown): DifficultyPref => (isDifficultyPref(value) ? value : 'auto');

export const toLevel = (pref: DifficultyPref): Difficulty | undefined => (pref === 'auto' ? undefined : pref);
```

- [ ] **Step 3: Service tests.** Append inside `describe('session service', …)` in `src/app/sessionService.test.ts`:

```ts
  it('stores the difficulty and reads unknown values as auto', async () => {
    const { repo, service } = setup();
    expect(await service.getDifficulty()).toBe('auto');
    await service.setDifficulty(3);
    expect(await service.getDifficulty()).toBe(3);
    await repo.setSetting('difficulty', 'impossible');
    expect(await service.getDifficulty()).toBe('auto');
  });

  it('reports the level in the overview and puts it first in topic practice', async () => {
    const mixed: Content = { ...content, items: Array.from({ length: 10 }, (_, i) => mcq(`m${i}`, { difficulty: i < 5 ? 1 : 3 })) };
    const service = createSessionService(createMemoryRepo(), mixed);
    expect((await service.overview(15, NOW)).level).toBeUndefined();
    await service.setDifficulty(3);
    expect((await service.overview(15, NOW)).level).toBe(3);
    const s = await service.startTopicPractice('render/memo', NOW);
    expect(s.itemIds.slice(0, 5)).toEqual(['m5', 'm6', 'm7', 'm8', 'm9']);
  });
```

- [ ] **Step 4: Service implementation.** In `src/app/sessionService.ts`:

Imports:

```ts
import type { Difficulty } from '../core/schema';
import { buildSession, byLevel, type Duration, type SessionPlan } from '../core/sessionBuilder';
import { DIFFICULTY_SETTING, readDifficulty, toLevel, type DifficultyPref } from './difficulty';
```

(the second line replaces the existing `buildSession` import).

Add to `Overview`:

```ts
  /** the target difficulty in use; undefined means Auto */
  level?: Difficulty;
```

Inside `createSessionService`, after `history`:

```ts
  async function difficulty(): Promise<DifficultyPref> {
    return readDifficulty(await repo.getSetting<unknown>(DIFFICULTY_SETTING));
  }
```

Replace `plan`:

```ts
  function plan(duration: Duration, seed: string, now: number, h: History, level: Difficulty | undefined): SessionPlan {
    return buildSession({ duration, date: seed, now, items: content.items, attempts: h.attempts, reviews: h.reviews, mastery: h.mastery, level });
  }
```

Replace `overview`, `start` and `startTopicPractice`:

```ts
    async overview(duration: Duration, now: number): Promise<Overview> {
      const [{ daily, seed }, h, pref] = await Promise.all([today(now), history(now), difficulty()]);
      const level = toLevel(pref);
      const gaps = topGaps({ topics: content.topics, mastery: h.mastery, items: content.items, lessons: content.lessons, attempts: h.attempts });
      const misconceptions = diagnose(content.topics, h.attempts, byId, now).flatMap((d) =>
        d.code === 'misconception' ? [{ id: d.misconceptionId, occurrences: d.occurrences }] : [],
      );
      return { daily, plan: plan(duration, seed, now, h, level), gaps, misconceptions, level };
    },

    async start(duration: Duration, now: number): Promise<SessionRecord> {
      const [{ date, daily, seed }, h, pref] = await Promise.all([today(now), history(now), difficulty()]);
      const session: SessionRecord = {
        id: crypto.randomUUID(), date, mode: daily ? 'practice' : 'daily', durationMin: duration,
        itemIds: plan(duration, seed, now, h, toLevel(pref)).itemIds, startedAt: now, overtimeSec: 0,
      };
      await repo.putSession(session);
      return session;
    },

    startPractice,

    async startTopicPractice(topicId: string, now: number): Promise<SessionRecord> {
      const level = toLevel(await difficulty());
      const own = content.items.filter((i) => i.topics[0] === topicId);
      const itemIds = byLevel(own, level).slice(0, TOPIC_PRACTICE_LIMIT).map((i) => i.id);
      if (itemIds.length === 0) throw new Error(`No items for topic "${topicId}"`);
      return startPractice(itemIds, now);
    },

    getDifficulty: difficulty,
    setDifficulty: (pref: DifficultyPref) => repo.setSetting(DIFFICULTY_SETTING, pref),
```

- [ ] **Step 5: Backup.** In `src/app/backup.ts` import `import { DIFFICULTY_SETTING, isDifficultyPref } from './difficulty';` and add to `KNOWN_SETTINGS`:

```ts
  [DIFFICULTY_SETTING]: isDifficultyPref,
```

Append to `src/app/backup.test.ts` inside `describe('backup', …)`:

```ts
  it('keeps the difficulty and rejects an unknown level', () => {
    const withLevel: Snapshot = { ...snapshot, settings: [...snapshot.settings, { key: 'difficulty', value: 2 }] };
    expect(parseBackup(JSON.stringify(toBackup(withLevel, NOW)))).toEqual(withLevel);
    const bad = toBackup({ ...snapshot, settings: [{ key: 'difficulty', value: 5 }] }, NOW);
    expect(() => parseBackup(JSON.stringify(bad))).toThrow('settings.0.value');
  });
```

- [ ] **Step 6: Verification (owner runs).** `npx vitest run src/app/difficulty.test.ts src/app/sessionService.test.ts src/app/backup.test.ts`

- [ ] **Step 7: Commit.**

```bash
git add src/app/difficulty.ts src/app/difficulty.test.ts src/app/sessionService.ts src/app/sessionService.test.ts src/app/backup.ts src/app/backup.test.ts
git commit -m "P11: store the difficulty setting and use it when building tests"
```

---

### Task 3: Difficulty in Settings and Today

**Files:**
- Modify: `src/i18n/strings.ts`, `src/screens/SettingsScreen.tsx`, `src/screens/TodayScreen.tsx`

- [ ] **Step 1: Strings.** Add to `UI` in `src/i18n/strings.ts`, after `theme_system`:

```ts
  difficultyTitle: { vi: 'Độ khó bài test', en: 'Test difficulty' },
  difficultyHelp: {
    vi: 'Áp dụng cho bài test tạo sau khi đổi. Câu đến hạn ôn lại luôn được giữ.',
    en: 'Applies to tests built after you change it. Reviews that are due always stay in.',
  },
  difficulty_auto: { vi: 'Tự động', en: 'Auto' },
  difficulty_1: { vi: 'Mid', en: 'Mid' },
  difficulty_2: { vi: 'Senior', en: 'Senior' },
  difficulty_3: { vi: 'Staff', en: 'Staff' },
  difficultyHint_auto: { vi: 'Chọn câu theo lỗ hổng, chủ đề mới và lịch ôn, như mặc định.', en: 'Picks by gaps, new topics and reviews, as by default.' },
  difficultyHint_1: { vi: 'Ưu tiên câu mức mid, thỉnh thoảng có câu senior.', en: 'Prefers mid-level questions, with the odd senior one.' },
  difficultyHint_2: { vi: 'Ưu tiên câu mức senior, kèm câu mid và một ít câu staff.', en: 'Prefers senior questions, with mid ones and a few staff ones.' },
  difficultyHint_3: { vi: 'Ưu tiên câu mức staff, phần còn thiếu lấy câu senior.', en: 'Prefers staff questions, filling the rest with senior ones.' },
  todayLevel: { vi: 'Cấp độ: {l}', en: 'Level: {l}' },
```

- [ ] **Step 2: Settings.** In `src/screens/SettingsScreen.tsx`:

Imports: change the React import to `import { useEffect, useState, type ChangeEvent } from 'react';` and add `import { DIFFICULTY_PREFS, type DifficultyPref } from '../app/difficulty';`.

Inside the component, after the existing `useState` calls:

```tsx
  const [difficulty, setDifficulty] = useState<DifficultyPref>();
  const [difficultyFailed, setDifficultyFailed] = useState(false);

  useEffect(() => {
    let live = true;
    service.getDifficulty().then(
      (d) => {
        if (live) setDifficulty(d);
      },
      () => {
        if (live) setDifficulty('auto');
      },
    );
    return () => {
      live = false;
    };
  }, [service]);

  function chooseDifficulty(next: DifficultyPref) {
    const before = difficulty;
    setDifficulty(next);
    setDifficultyFailed(false);
    service.setDifficulty(next).catch(() => {
      setDifficulty(before);
      setDifficultyFailed(true);
    });
  }
```

Add this section between the language section and the backup section:

```tsx
      <section className="stack">
        <h2 className="title">{t('difficultyTitle')}</h2>
        <p className="lead">{t('difficultyHelp')}</p>
        <div role="radiogroup" aria-label={t('difficultyTitle')} className="row" style={{ gap: 'var(--space-2)' }}>
          {DIFFICULTY_PREFS.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={difficulty === p}
              className="pill"
              disabled={difficulty === undefined}
              onClick={() => chooseDifficulty(p)}
            >
              {t(`difficulty_${p}` as UiKey)}
            </button>
          ))}
        </div>
        {difficulty !== undefined ? <p className="muted">{t(`difficultyHint_${difficulty}` as UiKey)}</p> : null}
        {difficultyFailed ? <p role="alert" className="muted down">{t('saveFailed')}</p> : null}
      </section>
```

- [ ] **Step 3: Today.** In `src/screens/TodayScreen.tsx` add `import type { UiKey } from '../i18n/strings';` and, directly after the closing `</div>` of the `durations` radiogroup, insert:

```tsx
        {overview ? (
          <a className="muted" href={href({ name: 'settings' })}>
            {t('todayLevel', { l: t(`difficulty_${overview.level ?? 'auto'}` as UiKey) })}
          </a>
        ) : null}
```

- [ ] **Step 4: Verification (owner runs).** `npm run check`, then `npm run dev`: Settings shows four pills with Auto selected; choosing Staff updates the hint; Today shows "Level: Staff" and a new practice run leans to harder questions; reloading keeps the choice.

- [ ] **Step 5: Commit.**

```bash
git add src/i18n/strings.ts src/screens/SettingsScreen.tsx src/screens/TodayScreen.tsx
git commit -m "P11: add the difficulty choice to Settings and show it on Today"
```

---

### Task 4: Lesson learning records

**Files:**
- Modify: `src/app/progress.ts`, `src/app/backup.ts`, `src/app/backup.test.ts`
- Create: `src/app/lessons.ts`, `src/app/lessons.test.ts`

- [ ] **Step 1: Write `src/app/lessons.test.ts`.**

```ts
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
```

- [ ] **Step 2: Extract `daysInARow` in `src/app/progress.ts`.** Replace `streak` with:

```ts
/** Days in a row found in `days`, ending today, or yesterday while today is still open. */
export function daysInARow(days: ReadonlySet<string>, today: string): number {
  let day = days.has(today) ? today : previousDay(today);
  let count = 0;
  while (days.has(day)) {
    count++;
    day = previousDay(day);
  }
  return count;
}

/** Days in a row with a finished Daily, ending today, or yesterday while today is still open. */
export function streak(sessions: SessionRecord[], today: string): number {
  return daysInARow(new Set(sessions.filter((s) => s.mode === 'daily' && s.finishedAt !== undefined).map((s) => s.date)), today);
}
```

- [ ] **Step 3: Create `src/app/lessons.ts`.**

```ts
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
```

- [ ] **Step 4: Backup.** In `src/app/backup.ts` import `import { LESSONS_SETTING, isLearnedRecords } from './lessons';` and add to `KNOWN_SETTINGS`:

```ts
  [LESSONS_SETTING]: isLearnedRecords,
```

Append to `src/app/backup.test.ts`:

```ts
  it('keeps learned lessons and rejects malformed records', () => {
    const value = [{ lessonId: 'ios-swift-core', date: '2026-12-21' }];
    const withLearned: Snapshot = { ...snapshot, settings: [...snapshot.settings, { key: 'lessons-learned', value }] };
    expect(parseBackup(JSON.stringify(toBackup(withLearned, NOW)))).toEqual(withLearned);
    const bad = toBackup({ ...snapshot, settings: [{ key: 'lessons-learned', value: ['ios-swift-core'] }] }, NOW);
    expect(() => parseBackup(JSON.stringify(bad))).toThrow('settings.0.value');
  });
```

- [ ] **Step 5: Verification (owner runs).** `npx vitest run src/app/lessons.test.ts src/app/progress.test.ts src/app/backup.test.ts`

- [ ] **Step 6: Commit.**

```bash
git add src/app/progress.ts src/app/lessons.ts src/app/lessons.test.ts src/app/backup.ts src/app/backup.test.ts
git commit -m "P11: add lesson learning records, lesson streak and counts"
```

---

### Task 5: Lesson streak in the UI

**Files:**
- Modify: `src/i18n/strings.ts`, `src/App.tsx`, `src/screens/LessonScreen.tsx`, `src/screens/ProgressScreen.tsx`

- [ ] **Step 1: Strings.** Add to `UI` after `answersLabel`:

```ts
  lessonStreakLabel: { vi: 'ngày học lesson liên tiếp', en: 'lesson days in a row' },
  lessonsTodayLabel: { vi: 'lesson hôm nay', en: 'lessons today' },
  lessonsLearnedLabel: { vi: 'lesson đã học', en: 'lessons learned' },
  markLearned: { vi: 'Đánh dấu đã học', en: 'Mark as learned' },
  learnedToday: { vi: 'Đã học hôm nay ✓', en: 'Learned today ✓' },
  learnedTodayCount: { vi: 'Hôm nay đã học {n} lesson', en: '{n} lessons learned today' },
```

- [ ] **Step 2: App state.** In `src/App.tsx`:

Imports:

```ts
import { localDate } from './app/dates';
import { LESSONS_SETTING, readLearned, toggleLearned, type LearnedRecord } from './app/lessons';
```

Add `learned: LearnedRecord[];` to `Booted`. Change `ready` and the boot effect so the setting is read with the others:

```ts
    const ready = (
      repo: Repo, persistent: boolean, lang: Lang, theme: ThemePref, roadmap: string[], map: string[], learned: LearnedRecord[],
    ) => {
      if (live) setBoot({ repo, persistent, lang, theme, roadmap, map, learned, service: createSessionService(repo, content) });
    };
    void openRepo()
      .then(async ({ repo, persistent }) => {
        const [lang, theme, roadmap, map, learned] = await Promise.all([
          repo.getSetting<unknown>('lang'),
          repo.getSetting<unknown>('theme'),
          repo.getSetting<unknown>(ROADMAP_SETTING),
          repo.getSetting<unknown>(MAP_SETTING),
          repo.getSetting<unknown>(LESSONS_SETTING),
        ]);
        ready(
          repo, persistent, lang === 'en' ? 'en' : 'vi', isThemePref(theme) ? theme : 'dark',
          readChecked(roadmap), readChecked(map), readLearned(learned),
        );
      })
      .catch(() => ready(createMemoryRepo(), false, 'vi', 'dark', [], [], []));
```

Add after `toggleTicks`:

```ts
  /** Shows the change at once and rolls it back, rethrowing, when it cannot be stored. */
  const toggleLesson = useCallback(
    async (lessonId: string) => {
      if (!boot) return;
      const before = boot.learned;
      const next = toggleLearned(before, lessonId, localDate(Date.now()));
      setBoot({ ...boot, learned: next });
      try {
        await boot.repo.setSetting(LESSONS_SETTING, next);
      } catch (e) {
        setBoot((b) => (b ? { ...b, learned: before } : b));
        throw e;
      }
    },
    [boot],
  );
```

Update the two routes:

```tsx
        {route.name === 'lesson' ? (
          <LessonScreen key={route.lessonId} service={service} content={content} lessonId={route.lessonId} learned={boot.learned} onToggleLearned={toggleLesson} />
        ) : null}
        {route.name === 'progress' ? <ProgressScreen service={service} content={content} learned={boot.learned} /> : null}
```

- [ ] **Step 3: Lesson screen.** In `src/screens/LessonScreen.tsx`:

Imports:

```ts
import { localDate } from '../app/dates';
import { isLearnedOn, learnedOn, type LearnedRecord } from '../app/lessons';
```

Signature:

```tsx
export function LessonScreen({
  service, content, lessonId, learned, onToggleLearned,
}: {
  service: SessionService;
  content: Content;
  lessonId: string;
  learned: LearnedRecord[];
  onToggleLearned: (lessonId: string) => Promise<void>;
}) {
```

After `const { title, rest } = …`:

```tsx
  const today = localDate(Date.now());
  const learnedToday = isLearnedOn(learned, lessonId, today);

  const toggle = async () => {
    setFailed(false);
    try {
      await onToggleLearned(lessonId);
    } catch {
      setFailed(true);
    }
  };
```

Replace the `{hasItems ? (…) : null}` block with:

```tsx
      <div className="row">
        <Button variant={learnedToday ? 'secondary' : 'primary'} aria-pressed={learnedToday} onClick={() => void toggle()}>
          {t(learnedToday ? 'learnedToday' : 'markLearned')}
        </Button>
        {hasItems ? <Button disabled={busy} onClick={() => void practise()}>{t('practiseTopic')}</Button> : null}
      </div>
      <p className="muted">{t('learnedTodayCount', { n: learnedOn(learned, today) })}</p>
```

- [ ] **Step 4: Progress screen.** In `src/screens/ProgressScreen.tsx`:

Import `import { learnedOn, learnedTotal, lessonStreak, type LearnedRecord } from '../app/lessons';`, change the signature to `{ service, content, learned }: { service: SessionService; content: Content; learned: LearnedRecord[] }`, replace `const days = streak(stats.sessions, localDate(now));` with:

```tsx
  const today = localDate(now);
  const days = streak(stats.sessions, today);
```

and add after the `answersLabel` stat:

```tsx
          <Stat value={String(lessonStreak(learned, today))} label={t('lessonStreakLabel')} />
          <Stat value={String(learnedOn(learned, today))} label={t('lessonsTodayLabel')} />
          <Stat
            value={`${learnedTotal(learned, content.lessons.map((l) => l.id))}/${content.lessons.length}`}
            label={t('lessonsLearnedLabel')}
          />
```

- [ ] **Step 5: Verification (owner runs).** `npm run check`, then `npm run dev`: mark two lessons; each shows "Learned today ✓" and the count reads 2; tapping again unmarks; Progress shows lesson streak 1, lessons today 2, `2/42`; reload keeps them.

- [ ] **Step 6: Commit.**

```bash
git add src/i18n/strings.ts src/App.tsx src/screens/LessonScreen.tsx src/screens/ProgressScreen.tsx
git commit -m "P11: mark lessons as learned and show the lesson streak"
```

---

### Task 6: Guide content loading and route

**Files:**
- Modify: `src/content/load.ts`, `src/content/load.test.ts`, `src/content/index.ts`, `src/app/sessionService.test.ts`, `src/app/report.test.ts`, `src/app/router.ts`, `src/app/router.test.ts`

- [ ] **Step 1: Loader tests.** In `src/content/load.test.ts` change the import to `import { ContentError, EMPTY_GUIDE, EMPTY_MAP, loadContent, type RawContent } from './load';` and append inside `describe('loadContent', …)`:

```ts
  it('loads the guide in both languages', () => {
    const ok = loadContent(raw({ guideFiles: { '/content/guide/guide.vi.md': '# Vi', '/content/guide/guide.en.md': '# En' } }));
    expect(ok.guide).toEqual({ vi: '# Vi', en: '# En' });
  });

  it('reports a guide missing one language', () => {
    expect(issuesOf(raw({ guideFiles: { '/content/guide/guide.vi.md': '# Vi' } }))).toEqual(['guide: missing en version']);
  });

  it('treats a missing guide as empty', () => {
    expect(loadContent(raw()).guide).toEqual(EMPTY_GUIDE);
  });
```

- [ ] **Step 2: Loader.** In `src/content/load.ts`:

Add to `RawContent`:

```ts
  /** path → raw markdown of content/guide/guide.<lang>.md; absent when there is no guide */
  guideFiles?: Record<string, string>;
```

Add to `Content`: `guide: Localized;`. Add next to `EMPTY_MAP`:

```ts
export const EMPTY_GUIDE: Localized = { vi: '', en: '' };
```

Before the `issues.push(...checkIntegrity(…))` line:

```ts
  let guide = EMPTY_GUIDE;
  if (raw.guideFiles !== undefined) {
    const files = Object.entries(raw.guideFiles);
    const text = (lang: Lang) => files.find(([path]) => path.endsWith(`/guide.${lang}.md`))?.[1];
    const vi = text('vi');
    const en = text('en');
    if (vi === undefined || en === undefined) issues.push(`guide: missing ${vi === undefined ? 'vi' : 'en'} version`);
    else guide = { vi, en };
  }
```

and return `guide` in the final object: `return { topics, items, lessons, challenges, roadmap: { areas, items: roadmapItems }, map, guide };`.

- [ ] **Step 3: Wire the files.** In `src/content/index.ts` add:

```ts
const guideFiles = import.meta.glob<string>('/content/guide/guide.*.md', { eager: true, query: '?raw', import: 'default' });
```

and pass `guideFiles,` in the `loadContent({ … })` call. In the real app the glob always returns an object, so a missing guide file fails `npm run check`.

- [ ] **Step 4: Test fixtures.** In `src/app/sessionService.test.ts` and `src/app/report.test.ts`, import `EMPTY_GUIDE` next to `EMPTY_MAP` and add `guide: EMPTY_GUIDE,` after `map: EMPTY_MAP,` in the `Content` literal.

- [ ] **Step 5: Route.** In `src/app/router.ts` add `| { name: 'guide' }` to `Route` and `case 'guide':` to the list that returns `{ name }` in `parseRoute`. In `src/app/router.test.ts` add `expect(parseRoute('#/guide')).toEqual({ name: 'guide' });` to the "parses the library…" test and `{ name: 'guide' },` to the `routes` array of the round-trip test.

- [ ] **Step 6: Verification (owner runs).** `npx vitest run src/content/load.test.ts src/app/router.test.ts src/app/sessionService.test.ts src/app/report.test.ts`. `npm run check` fails until Task 7 adds the guide files.

- [ ] **Step 7: Commit.**

```bash
git add src/content/load.ts src/content/load.test.ts src/content/index.ts src/app/sessionService.test.ts src/app/report.test.ts src/app/router.ts src/app/router.test.ts
git commit -m "P11: load the guide content and add the guide route"
```

---

### Task 7: Guide screen, nav item and text

**Files:**
- Create: `src/screens/GuideScreen.tsx`, `content/guide/guide.vi.md`, `content/guide/guide.en.md`
- Modify: `src/ui/Chrome.tsx`, `src/App.tsx`, `src/i18n/strings.ts`

- [ ] **Step 1: String.** Add `guide: { vi: 'Hướng dẫn', en: 'Guide' },` to `UI` after `settings`.

- [ ] **Step 2: Nav.** In `src/ui/Chrome.tsx` add `'guide'` to the `NAV` name union and insert `{ name: 'guide', label: 'guide' },` between the progress and settings entries.

- [ ] **Step 3: Screen.** Create `src/screens/GuideScreen.tsx`:

```tsx
import { splitTitle } from '../content/labs';
import type { Content } from '../content/load';
import { useLang } from '../i18n/LangProvider';
import { Rich } from '../ui/components';
import { Markdown } from '../ui/Markdown';

export function GuideScreen({ content }: { content: Content }) {
  const { t, pick } = useLang();
  const { title, rest } = splitTitle(pick(content.guide));
  return (
    <main className="page narrow stack" style={{ gap: 'var(--space-4)' }}>
      <h1 className="display"><Rich text={title ?? t('guide')} /></h1>
      <Markdown source={rest} />
    </main>
  );
}
```

In `src/App.tsx` import it and add `{route.name === 'guide' ? <GuideScreen content={content} /> : null}` after the progress route.

- [ ] **Step 4: Vietnamese text.** Create `content/guide/guide.vi.md`:

```markdown
# Dùng app hiệu quả nhất

App chạy theo một vòng lặp: làm bài test, xem lỗ hổng, học bù, rồi để lịch ôn đưa câu cũ quay lại đúng lúc. Mọi thứ dưới đây xoay quanh việc giữ vòng lặp đó chạy mỗi ngày.

## Ngày đầu tiên
- Mở Roadmap, chọn track và cấp độ bạn đang nhắm, đọc lướt để biết phạm vi.
- Mở Bản đồ để xếp các thuật ngữ vào đúng tầng: JS, runtime, iOS, Android.
- Vào Cài đặt chọn độ khó nếu muốn. Để Tự động nếu chưa chắc.
- Làm bài Daily đầu tiên. Chưa có dữ liệu thì app sẽ trải đều các chủ đề.

## Mỗi ngày
- Làm đúng một bài Daily, nên chọn 30 phút. Daily là bài tính vào streak.
- Chọn mức tự tin trung thực. Câu đoán đúng chỉ được nửa điểm mastery, nên đoán mà chọn "chắc" sẽ làm bạn tưởng mình đã vững.
- Ở màn Result, đi theo 3 lỗ hổng lớn nhất: đọc lesson, làm câu luyện, rồi làm challenge.
- Đọc xong một lesson thì bấm "Đánh dấu đã học" để giữ chuỗi ngày học lesson.
- Còn thời gian thì luyện thêm. Bài luyện thêm không ảnh hưởng streak Daily.

## Nếu chỉ có 15, 30 hoặc 45 phút
- 15 phút: bài Daily 15 phút. Xong thì thôi.
- 30 phút: bài Daily 30 phút, rồi đọc lesson của lỗ hổng lớn nhất.
- 45 phút: bài Daily 45 phút hoặc Daily 30 phút cộng một lesson và một lượt luyện topic đó.

## Học cho chắc
- Lesson trả lời câu "vì sao"; Labs và Challenge cho bạn tự làm tay.
- Câu sai sẽ quay lại sau 1 ngày, câu đúng giãn dần 3, 7, 21, 60 ngày. Đừng bỏ qua câu đến hạn.
- Khi một hiểu sai lặp lại, app hiện nguyên văn khái niệm bị hiểu sai. Đọc kỹ đoạn đó.

## Mỗi tuần
- Mở Tiến độ xem điểm theo tuần và mức sẵn sàng theo nhóm.
- Một topic cần ít nhất 3 lần trả lời mới có mastery. Trước đó app ghi "chưa đủ dữ liệu".
- Topic yếu lâu ngày thì đọc lại lesson, đừng chỉ làm thêm câu.

## Tuần trước buổi phỏng vấn
- Đổi độ khó sang đúng cấp độ của vị trí bạn ứng tuyển.
- Mỗi ngày làm Daily 45 phút, ưu tiên các nhóm có mức sẵn sàng thấp nhất.
- Tập trả lời câu tự luận thành lời, bấm giờ, rồi so với câu trả lời mẫu.
- Ôn lại các khái niệm bị hiểu sai đã hiện ở Today.

## Dữ liệu của bạn
- Mọi dữ liệu nằm trong trình duyệt này, không có tài khoản hay đồng bộ.
- Vào Cài đặt export backup mỗi tuần, và trước khi xoá dữ liệu trình duyệt hay đổi máy.
```

- [ ] **Step 5: English text.** Create `content/guide/guide.en.md`:

```markdown
# Getting the most from the app

The app runs on one loop: take a test, see your gaps, fill them, and let the review schedule bring old questions back at the right time. Everything below is about keeping that loop running every day.

## Your first day
- Open the Roadmap, pick the track and level you are aiming for, and skim it to see the scope.
- Open the Map to place terms in the right layer: JS, runtime, iOS, Android.
- In Settings, choose a difficulty if you want one. Leave it on Auto if you are unsure.
- Take your first Daily. With no data yet, the app spreads it across topics.

## Every day
- Take exactly one Daily, ideally 30 minutes. The Daily is what counts towards the streak.
- Pick your confidence honestly. A correct guess earns only half the mastery, so marking a guess as "sure" makes you think you know a topic you don't.
- On the Result screen, follow the top three gaps: read the lesson, do the practice questions, then the challenge.
- When you finish a lesson, tap "Mark as learned" to keep your lesson streak.
- If you have time left, practise more. Extra practice does not touch the Daily streak.

## If you only have 15, 30 or 45 minutes
- 15 minutes: the 15-minute Daily, and stop there.
- 30 minutes: the 30-minute Daily, then the lesson for your top gap.
- 45 minutes: the 45-minute Daily, or the 30-minute Daily plus one lesson and a practice run on that topic.

## Making it stick
- Lessons answer "why"; Labs and Challenges make you do it with your own hands.
- A wrong answer comes back after 1 day; right answers spread out to 3, 7, 21 and 60 days. Do not skip questions that are due.
- When the same misconception repeats, the app shows it word for word. Read it carefully.

## Every week
- Open Progress to see weekly scores and readiness per group.
- A topic needs at least 3 answers before it shows mastery. Until then it says "not enough data".
- For a topic that stays weak, reread its lesson instead of only answering more questions.

## The week before an interview
- Set the difficulty to the level of the role you are applying for.
- Take the 45-minute Daily every day, focusing on the groups with the lowest readiness.
- Practise open questions out loud against a timer, then compare with the model answer.
- Review the misconceptions shown on Today.

## Your data
- Everything lives in this browser; there is no account or sync.
- Export a backup from Settings every week, and before clearing browser data or switching devices.
```

- [ ] **Step 6: Verification (owner runs).** `npm run check`, then `npm run dev`: the top bar shows Guide between Progress and Settings; the page renders headings and bullets; VI ⇄ EN switches the text.

- [ ] **Step 7: Commit.**

```bash
git add src/screens/GuideScreen.tsx src/ui/Chrome.tsx src/App.tsx src/i18n/strings.ts content/guide
git commit -m "P11: add the Guide page with usage advice in Vietnamese and English"
```

---

## Final verification (owner runs)

```bash
npm run check
```

Then `npm run dev` and walk through the checks in Tasks 3, 5 and 7.

---

### Task 8 (addendum): Test track setting

See the spec section "Bổ sung: chọn track cho bài test".

**Files:** create `src/app/track.ts`, `src/app/track.test.ts`; modify `src/app/sessionService.ts`, `src/app/sessionService.test.ts`, `src/app/backup.ts`, `src/app/backup.test.ts`, `src/i18n/strings.ts`, `src/screens/SettingsScreen.tsx`, `src/screens/TodayScreen.tsx`.

- [ ] `src/app/track.ts`: `TRACK_SETTING = 'track'`, `type Track = 'all' | 'rn' | 'ios' | 'android'`, `TRACKS`, `isTrack`, `readTrack` (unknown → `'all'`), `itemTrack(item, groupOf)`, `filterByTrack(items, topics, track)` (same array for `'all'`).
- [ ] Service: `track()` helper, `getTrack`/`setTrack`, `Overview.track`, `plan()` takes the filtered items.
- [ ] Backup validator and test.
- [ ] Strings, Settings section before difficulty, Today line "Track: iOS · Level: Mid".
- [ ] Verification (owner runs): `npm run check`; in the app choose iOS + Mid and start a 30-minute test: only iOS questions, possibly shorter than 30 minutes.
- [ ] Commit: `P11: let tests use a single track`.
