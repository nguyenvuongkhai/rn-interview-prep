import { describe, expect, it } from 'vitest';
import { resolveRelated } from './related';

describe('resolveRelated', () => {
  const lessons = new Set(['render-memo-core', 'ios-swiftui-core']);
  const topics = new Set(['render/memo', 'state/async']);

  it('links a lesson id to its lesson', () => {
    expect(resolveRelated('render-memo-core', lessons, topics)).toEqual({ name: 'lesson', lessonId: 'render-memo-core' });
  });

  it('links a topic id to its place in the library', () => {
    expect(resolveRelated('state/async', lessons, topics)).toEqual({ name: 'library', topicId: 'state/async' });
  });

  it('ignores surrounding spaces', () => {
    expect(resolveRelated(' ios-swiftui-core ', lessons, topics)).toEqual({ name: 'lesson', lessonId: 'ios-swiftui-core' });
  });

  it('leaves unknown ids as plain text', () => {
    expect(resolveRelated('cart-checks', lessons, topics)).toBeNull();
    expect(resolveRelated('render', lessons, topics)).toBeNull();
    expect(resolveRelated('', lessons, topics)).toBeNull();
  });
});
