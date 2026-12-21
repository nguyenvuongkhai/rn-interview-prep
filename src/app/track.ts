import type { Item, Topic } from '../core/schema';

export const TRACK_SETTING = 'track';

/** Which part of the bank a test draws from; 'all' keeps today's mix. */
export type Track = 'all' | 'rn' | 'ios' | 'android';

export const TRACKS: Track[] = ['all', 'rn', 'ios', 'android'];

export const isTrack = (value: unknown): value is Track =>
  value === 'all' || value === 'rn' || value === 'ios' || value === 'android';

export const readTrack = (value: unknown): Track => (isTrack(value) ? value : 'all');

/** iOS and Android are their own topic groups; every other group is React Native. */
export function groupTrack(group: string | undefined): Exclude<Track, 'all'> {
  return group === 'ios' || group === 'android' ? group : 'rn';
}

/** The items of one track, judged by the group of each item's first topic; the same array for 'all'. */
export function filterByTrack<T extends Item>(items: T[], topics: Topic[], track: Track): T[] {
  if (track === 'all') return items;
  const groupOf = new Map(topics.map((t) => [t.id, t.group]));
  return items.filter((i) => groupTrack(groupOf.get(i.topics[0])) === track);
}
