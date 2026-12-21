import { describe, expect, it } from 'vitest';
import { mcq, topic } from '../core/testFixtures';
import { filterByTrack, isTrack, readTrack } from './track';

const topics = [topic('ios'), topic('ios/swift', 'ios'), topic('android'), topic('android/compose', 'android'), topic('render'), topic('render/memo', 'render')];
const items = [mcq('i', { topics: ['ios/swift'] }), mcq('a', { topics: ['android/compose'] }), mcq('r', { topics: ['render/memo'] })];

describe('test track', () => {
  it('accepts the four tracks only and reads anything else as all', () => {
    for (const v of ['all', 'rn', 'ios', 'android']) expect(isTrack(v)).toBe(true);
    for (const v of ['web', 1, null, undefined]) expect(isTrack(v)).toBe(false);
    expect(readTrack('ios')).toBe('ios');
    expect(readTrack('web')).toBe('all');
  });

  it('keeps only the items of the chosen track', () => {
    expect(filterByTrack(items, topics, 'ios').map((i) => i.id)).toEqual(['i']);
    expect(filterByTrack(items, topics, 'android').map((i) => i.id)).toEqual(['a']);
    expect(filterByTrack(items, topics, 'rn').map((i) => i.id)).toEqual(['r']);
    expect(filterByTrack(items, topics, 'all')).toBe(items);
  });
});
