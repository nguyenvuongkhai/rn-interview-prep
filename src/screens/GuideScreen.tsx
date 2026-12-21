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
