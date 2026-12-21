import { describe, expect, it } from 'vitest';
import { EMPTY_GUIDE, EMPTY_MAP, type Content } from '../content/load';
import { NOW, attempt, challenge, mcq, open, topic } from '../core/testFixtures';
import { DAY_MS } from '../core/types';
import { createMemoryRepo } from '../storage/repo';
import { parseBackup } from './backup';
import { createSessionService, localDate } from './sessionService';

const content: Content = {
  topics: [topic('render'), topic('render/memo', 'render')],
  items: [...Array.from({ length: 12 }, (_, i) => mcq(`q${i}`)), open('o1'), challenge('ch1')],
  lessons: [],
  challenges: {},
  roadmap: { areas: [], items: [] },
  map: EMPTY_MAP,
  guide: EMPTY_GUIDE,
};

function setup() {
  const repo = createMemoryRepo();
  return { repo, service: createSessionService(repo, content) };
}

describe('localDate', () => {
  it('uses the local calendar day', () => {
    expect(localDate(new Date(2026, 8, 30, 23, 30).getTime())).toBe('2026-09-30');
  });
});

describe('session service', () => {
  it('starts the daily session first, then practice sessions', async () => {
    const { service } = setup();
    const first = await service.start(30, NOW);
    const second = await service.start(30, NOW + 1000);
    expect(first).toMatchObject({ mode: 'daily', date: localDate(NOW), durationMin: 30 });
    expect(second.mode).toBe('practice');
    expect(first.itemIds.length).toBeGreaterThan(0);
  });

  it('includes challenges in the plan', async () => {
    const { service } = setup();
    expect((await service.start(45, NOW)).itemIds).toContain('ch1');
  });

  it('keeps challenge code drafts', async () => {
    const { service } = setup();
    await service.saveDraft('ch1', 'export {}');
    expect(await service.loadDraft('ch1')).toBe('export {}');
  });

  it('overview reports the daily session once it exists', async () => {
    const { service } = setup();
    const before = await service.overview(30, NOW);
    expect(before.daily).toBeUndefined();
    expect(before.plan.itemIds.length).toBeGreaterThan(0);
    const daily = await service.start(30, NOW);
    expect((await service.overview(30, NOW)).daily?.id).toBe(daily.id);
  });

  it('overview previews exactly the items start then uses', async () => {
    const { service } = setup();
    const preview = await service.overview(30, NOW);
    const started = await service.start(30, NOW);
    expect(started.itemIds).toEqual(preview.plan.itemIds);
  });

  it('answer grades, stores the attempt and schedules a review', async () => {
    const { repo, service } = setup();
    const s = await service.start(30, NOW);
    const a = await service.answer({
      sessionId: s.id, itemId: 'q0', response: { type: 'mcq', selected: [1] },
      confidence: 'sure', timeSpent: 20, lang: 'vi', now: NOW,
    });
    expect(a).toMatchObject({ score: 0, misconceptionIds: ['m-b'], sessionId: s.id, timeSpent: 20, picked: { selected: [1] } });
    expect((await service.load(s.id))?.attempts).toHaveLength(1);
    expect(await repo.getReview('q0')).toEqual({ itemId: 'q0', box: 0, dueAt: NOW + DAY_MS });
  });

  it('answer rejects an unknown item', async () => {
    const { service } = setup();
    const s = await service.start(30, NOW);
    await expect(service.answer({
      sessionId: s.id, itemId: 'nope', response: { type: 'mcq', selected: [0] },
      confidence: 'sure', timeSpent: 1, lang: 'vi', now: NOW,
    })).rejects.toThrow('Unknown item');
  });

  it('finish records the finish time and overtime', async () => {
    const { service } = setup();
    const s = await service.start(15, NOW);
    expect(await service.finish(s.id, NOW + 16 * 60_000)).toMatchObject({ finishedAt: NOW + 16 * 60_000, overtimeSec: 60 });
  });

  it('finish keeps the first finish time when called again', async () => {
    const { service } = setup();
    const s = await service.start(15, NOW);
    await service.finish(s.id, NOW + 16 * 60_000);
    expect(await service.finish(s.id, NOW + 30 * 60_000)).toMatchObject({ finishedAt: NOW + 16 * 60_000, overtimeSec: 60 });
  });

  it('load returns only that session’s attempts, and undefined for unknown ids', async () => {
    const { service } = setup();
    const a = await service.startPractice(['q1'], NOW);
    const b = await service.startPractice(['q2'], NOW);
    await service.answer({
      sessionId: a.id, itemId: 'q1', response: { type: 'mcq', selected: [0] },
      confidence: 'sure', timeSpent: 5, lang: 'en', now: NOW,
    });
    expect((await service.load(b.id))?.attempts).toEqual([]);
    expect(b.itemIds).toEqual(['q2']);
    expect(await service.load('missing')).toBeUndefined();
  });

  it('stats returns sessions, attempts and mastery', async () => {
    const { service } = setup();
    const s = await service.startPractice(['q1'], NOW);
    await service.answer({
      sessionId: s.id, itemId: 'q1', response: { type: 'mcq', selected: [0] },
      confidence: 'sure', timeSpent: 5, lang: 'vi', now: NOW,
    });
    const stats = await service.stats(NOW);
    expect(stats.sessions.map((x) => x.id)).toEqual([s.id]);
    expect(stats.attempts).toHaveLength(1);
    expect(stats.mastery.get('render/memo')?.count).toBe(1);
  });

  it('startTopicPractice uses the topic’s own items and refuses an empty topic', async () => {
    const { service } = setup();
    const s = await service.startTopicPractice('render/memo', NOW);
    expect(s).toMatchObject({ mode: 'practice' });
    expect(s.itemIds).toHaveLength(8);
    await expect(service.startTopicPractice('render', NOW)).rejects.toThrow('No items');
  });

  it('exports a backup that another store can import', async () => {
    const { service } = setup();
    await service.start(30, NOW);
    const backup = await service.exportBackup(NOW);
    const other = setup().service;
    await other.importBackup(parseBackup(JSON.stringify(backup)));
    expect((await other.stats(NOW)).sessions).toEqual(backup.sessions);
  });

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

  it('stores the track and builds tests from that track only', async () => {
    const tracked: Content = {
      ...content,
      topics: [...content.topics, topic('ios'), topic('ios/swift', 'ios')],
      items: [
        ...Array.from({ length: 6 }, (_, i) => mcq(`r${i}`)),
        ...Array.from({ length: 6 }, (_, i) => mcq(`i${i}`, { topics: ['ios/swift'] })),
      ],
    };
    const repo = createMemoryRepo();
    const service = createSessionService(repo, tracked);
    expect(await service.getTrack()).toBe('all');
    await service.setTrack('ios');
    expect(await service.getTrack()).toBe('ios');
    const overview = await service.overview(15, NOW);
    expect(overview.track).toBe('ios');
    expect(overview.plan.itemIds.length).toBeGreaterThan(0);
    expect(overview.plan.itemIds.every((id) => id.startsWith('i'))).toBe(true);
    const session = await service.start(15, NOW);
    expect(session.itemIds.every((id) => id.startsWith('i'))).toBe(true);
    await repo.setSetting('track', 'web');
    expect(await service.getTrack()).toBe('all');
  });

  describe('weak spots follow the track', () => {
    const tracked: Content = {
      ...content,
      topics: [...content.topics, topic('ios'), topic('ios/swift', 'ios')],
      items: [
        ...Array.from({ length: 6 }, (_, i) => mcq(`r${i}`)),
        ...Array.from({ length: 6 }, (_, i) => mcq(`i${i}`, { topics: ['ios/swift'] })),
      ],
    };

    /** Three wrong answers each on render/memo (RN) and ios/swift, each picking a track's own misconception. */
    async function weakEverywhere() {
      const repo = createMemoryRepo();
      for (let i = 0; i < 3; i += 1) {
        await repo.addAttempt(attempt(`r${i}`, { score: 0, misconceptionIds: ['m-rn'] }));
        await repo.addAttempt(attempt(`i${i}`, { score: 0, misconceptionIds: ['m-ios'] }));
      }
      return createSessionService(repo, tracked);
    }

    it('lists only the track’s gaps, with plans from the track', async () => {
      const service = await weakEverywhere();
      await service.setTrack('ios');
      const { gaps } = await service.overview(15, NOW);
      expect(gaps.map((g) => g.topicId)).toEqual(['ios/swift']);
      const ids = gaps.flatMap((g) => g.plan.flatMap((s) => (s.kind === 'practice' ? s.itemIds : [])));
      expect(ids.length).toBeGreaterThan(0);
      expect(ids.every((id) => id.startsWith('i'))).toBe(true);
    });

    it('lists only the track’s misconceptions', async () => {
      const service = await weakEverywhere();
      await service.setTrack('ios');
      expect((await service.overview(15, NOW)).misconceptions.map((m) => m.id)).toEqual(['m-ios']);
      await service.setTrack('rn');
      const rn = await service.overview(15, NOW);
      expect(rn.misconceptions.map((m) => m.id)).toEqual(['m-rn']);
      expect(rn.gaps.map((g) => g.topicId)).toEqual(['render/memo']);
    });

    it('keeps every gap and misconception on the all track', async () => {
      const service = await weakEverywhere();
      const overview = await service.overview(15, NOW);
      expect(overview.track).toBe('all');
      expect(overview.gaps.map((g) => g.topicId)).toEqual(expect.arrayContaining(['render/memo', 'ios/swift']));
      expect(overview.misconceptions.map((m) => m.id).sort()).toEqual(['m-ios', 'm-rn']);
    });
  });
});
