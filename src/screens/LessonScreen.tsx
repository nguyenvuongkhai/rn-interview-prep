import { useEffect, useState } from 'react';
import { localDate } from '../app/dates';
import { isLearnedOn, learnedOn, type LearnedRecord } from '../app/lessons';
import { resolveRelated } from '../app/related';
import { href, navigate } from '../app/router';
import type { SessionService } from '../app/sessionService';
import { splitTitle } from '../content/labs';
import type { Content } from '../content/load';
import { useLang } from '../i18n/LangProvider';
import type { UiKey } from '../i18n/strings';
import { NotFound } from '../ui/Chrome';
import { Button, Rich } from '../ui/components';
import { Markdown } from '../ui/Markdown';

export function LessonScreen({
  service, content, lessonId, learned, onToggleLearned,
}: {
  service: SessionService;
  content: Content;
  lessonId: string;
  learned: LearnedRecord[];
  onToggleLearned: (lessonId: string) => Promise<void>;
}) {
  const { t, pick } = useLang();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // a Related link is followed from the bottom of a lesson, so start the next one at its top
  useEffect(() => window.scrollTo(0, 0), []);

  const lesson = content.lessons.find((l) => l.id === lessonId);
  if (!lesson) return <NotFound />;

  const topicId = lesson.topic;
  const topic = content.topics.find((x) => x.id === topicId);
  const hasItems = content.items.some((i) => i.topics[0] === topicId);
  const { title, rest } = splitTitle(pick(lesson.body));

  const lessonIds = new Set(content.lessons.map((l) => l.id));
  const topicIds = new Set(content.topics.map((x) => x.id));
  const topicTitle = (id: string) => {
    const found = content.topics.find((x) => x.id === id);
    return found ? pick(found.title) : id;
  };
  // a Related id that names a lesson or a topic becomes a link with its title; anything else stays as code
  const related = (span: string) => {
    const target = resolveRelated(span, lessonIds, topicIds);
    if (target?.name === 'lesson') {
      const other = content.lessons.find((l) => l.id === target.lessonId);
      const label = other
        ? splitTitle(pick(other.body)).title ?? `${topicTitle(other.topic)} · ${t(`kind_${other.kind}` as UiKey)}`
        : target.lessonId;
      return <a href={href(target)}>{label}</a>;
    }
    if (target?.name === 'library' && target.topicId) return <a href={href(target)}>{topicTitle(target.topicId)}</a>;
    return null;
  };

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

  const practise = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const session = await service.startTopicPractice(topicId, Date.now());
      navigate({ name: 'test', sessionId: session.id });
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <main className="page narrow stack" style={{ gap: 'var(--space-4)' }}>
      <a href={href({ name: 'library' })}>{t('backLibrary')}</a>
      <div className="stack" style={{ gap: 'var(--space-2)' }}>
        <span className="label">{t(`kind_${lesson.kind}` as UiKey)} · {t('minutes', { m: lesson.readMinutes })}</span>
        <h1 className="display"><Rich text={title ?? (topic ? pick(topic.title) : topicId)} /></h1>
      </div>
      <Markdown source={rest} related={related} />
      <div className="row">
        <Button variant={learnedToday ? 'secondary' : 'primary'} aria-pressed={learnedToday} onClick={() => void toggle()}>
          {t(learnedToday ? 'learnedToday' : 'markLearned')}
        </Button>
        {hasItems ? <Button disabled={busy} onClick={() => void practise()}>{t('practiseTopic')}</Button> : null}
      </div>
      <p className="muted">{t('learnedTodayCount', { n: learnedOn(learned, today) })}</p>
      {failed ? <p role="alert" className="muted down">{t('saveFailed')}</p> : null}
    </main>
  );
}
