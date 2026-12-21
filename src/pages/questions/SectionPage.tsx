import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '../../design-system/Button';
import { Icon } from '../../design-system/Icon';
import { Segmented } from '../../design-system/Segmented';
import { questionPath, subjectOf } from '../../features/questions/bank';
import { LEVELS, type Level } from '../../features/questions/parse';
import { QuestionBlock } from '../../features/questions/ui/QuestionBlock';
import { SectionPager } from '../../features/questions/ui/SectionPager';
import { Toc } from '../../features/system-design/docs/Toc';
import '../../features/system-design/docs/docs.css';
import { scrollToId } from '../../shared/lib/scrollToId';
import NotFoundPage from '../NotFoundPage';

type Filter = 'all' | Level;
const filtersFor = (labels: Record<Level, string>) => [{ value: 'all' as Filter, label: 'All' }, ...LEVELS.map((l) => ({ value: l as Filter, label: labels[l] }))];

/** One section of a question bank: every question with its answer, or hidden for a self-test. */
export default function SectionPage() {
  const { subject = '', section = '' } = useParams();
  const [params] = useSearchParams();
  const [filter, setFilter] = useState<Filter>('all');
  const [quiz, setQuiz] = useState(false);
  const s = subjectOf(subject);
  const index = s?.sections.findIndex((x) => x.slug === section) ?? -1;
  const sec = s?.sections[index];
  const shown = useMemo(() => sec?.questions.filter((q) => filter === 'all' || q.level === filter) ?? [], [sec, filter]);
  const toc = useMemo(() => shown.map((q) => ({ depth: 2 as const, text: q.text, id: q.id })), [shown]);
  const target = params.get('q');

  // The page can mount before its content and the shell's own scroll reset, so poll for the target.
  useEffect(() => {
    if (!target) return void window.scrollTo(0, 0);
    let tries = 0;
    const timer = window.setInterval(() => {
      if (document.getElementById(target) || ++tries > 20) {
        window.clearInterval(timer);
        scrollToId(target);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [target, section]);

  if (!s || !sec) return <NotFoundPage />;

  return (
    <div className="doc">
      <article className="doc__main">
        <Link to={questionPath(s.id)} className="doc__back">
          <Icon name="chevronLeft" size={14} strokeWidth={2} />
          {s.title}
        </Link>
        <header className="doc__header">
          <div className="eyebrow">
            {s.title} · {sec.questions.length} questions
          </div>
          <h1 className="doc__title">{sec.title}</h1>
          {sec.summary && <p className="doc__lead">{sec.summary}</p>}
        </header>
        <div className="mb-12 flex flex-wrap items-center justify-between gap-3">
          <Segmented id="level" label="Level" value={filter} options={filtersFor(s.levels)} onChange={setFilter} />
          <Button small variant={quiz ? 'primary' : 'secondary'} aria-pressed={quiz} onClick={() => setQuiz(!quiz)}>
            <Icon name="eye" size={13} />
            {quiz ? 'Answers hidden' : 'Hide answers'}
          </Button>
        </div>
        <div className="flex flex-col gap-12">
          {shown.map((q) => (
            <QuestionBlock key={`${q.id}-${quiz}`} q={q} n={sec.questions.indexOf(q) + 1} quiz={quiz} labels={s.levels} />
          ))}
          {!shown.length && <p className="text-sm text-ink-3">No {filter === 'all' ? '' : s.levels[filter].toLowerCase()} questions in this section.</p>}
        </div>
        <SectionPager subject={s} index={index} />
      </article>
      <aside className="doc__aside">
        <Toc entries={toc} />
      </aside>
    </div>
  );
}
