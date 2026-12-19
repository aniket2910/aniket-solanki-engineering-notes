import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../design-system/Icon';
import { Page, PageHeader } from '../../design-system/Page';
import { Stagger, StaggerItem } from '../../design-system/Stagger';
import { questionPath, subjectOf } from '../../features/questions/bank';
import { countByLevel, LEVELS } from '../../features/questions/parse';
import { LEVEL_LABEL } from '../../features/questions/ui/LevelBadge';
import NotFoundPage from '../NotFoundPage';

/** A subject's sections, each with how many questions it holds at each level. */
export default function SubjectPage() {
  const { subject = '' } = useParams();
  const s = subjectOf(subject);
  if (!s) return <NotFoundPage />;

  return (
    <Page>
      <PageHeader eyebrow={`${s.title} · ${s.count} questions`} title={s.title} lead={s.lead} />
      <Stagger className="flex flex-col border-t border-line-strong">
        {s.sections.map((sec, i) => {
          const counts = countByLevel(sec.questions);
          return (
            <StaggerItem key={sec.slug}>
              <Link to={questionPath(s.id, sec.slug)} className="group grid grid-cols-[2.5rem_1fr_1.25rem] items-center gap-4 border-b border-line px-1 py-5 hover:no-underline">
                <span className="font-mono text-xs text-ink-4">{String(i + 1).padStart(2, '0')}</span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="text-lg font-semibold text-ink transition-colors group-hover:text-accent">{sec.title}</span>
                  {sec.summary && <span className="text-sm text-ink-3">{sec.summary}</span>}
                  <span className="text-xs text-ink-4">
                    {sec.questions.length} questions · {LEVELS.filter((l) => counts[l]).map((l) => `${counts[l]} ${LEVEL_LABEL[l].toLowerCase()}`).join(', ')}
                  </span>
                </span>
                <Icon name="chevronRight" size={16} className="text-ink-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </StaggerItem>
          );
        })}
      </Stagger>
    </Page>
  );
}
