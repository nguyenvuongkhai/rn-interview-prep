import type { Route } from './router';

/** Where a lesson's Related token points: a lesson by id, a topic by id, or nowhere (plain text). */
export function resolveRelated(
  token: string,
  lessonIds: ReadonlySet<string>,
  topicIds: ReadonlySet<string>,
): Route | null {
  const id = token.trim();
  if (lessonIds.has(id)) return { name: 'lesson', lessonId: id };
  if (topicIds.has(id)) return { name: 'library', topicId: id };
  return null;
}
