import { Link, useParams } from 'react-router-dom';
import { type Chapter, chapterPath, chapters, COURSE_PATH } from '@/features/ai-engineer/chapters';
import { DocLayout } from '@/features/system-design/docs/DocLayout';
import NotFoundPage from '../NotFoundPage';

const card = 'flex flex-col gap-1 rounded-m p-5 ring-1 ring-line transition-shadow hover:no-underline hover:ring-ink-4';

function PagerLink({ chapter, label, className = '' }: { chapter: Chapter; label: string; className?: string }) {
  return (
    <Link to={chapterPath(chapter.slug)} className={`${card} ${className}`}>
      <span className="text-xs text-ink-3">{label}</span>
      <span className="font-semibold text-ink">{chapter.title}</span>
    </Link>
  );
}

/** One chapter of the AI Engineer course, with links to the chapters around it. */
export default function ChapterPage() {
  const { slug = '' } = useParams();
  const index = chapters.findIndex((c) => c.slug === slug);
  const chapter = chapters[index];
  if (!chapter) return <NotFoundPage />;

  const prev = chapters[index - 1];
  const next = chapters[index + 1];
  const footer = (prev || next) && (
    <nav className="mt-20 grid grid-cols-2 gap-4">
      {prev ? <PagerLink chapter={prev} label="Previous" /> : <span />}
      {next && <PagerLink chapter={next} label="Next" className="text-right" />}
    </nav>
  );

  return (
    <DocLayout
      key={slug}
      back={{ to: COURSE_PATH, label: 'AI Engineer' }}
      eyebrow={`Chapter ${chapter.number}`}
      title={chapter.title}
      lead={chapter.summary}
      body={chapter.body}
      footer={footer}
    />
  );
}
