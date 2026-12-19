import { Link } from 'react-router-dom';
import { questionPath, type Subject } from '../bank';

const card = 'flex flex-col gap-1 rounded-m p-5 ring-1 ring-line transition-shadow hover:no-underline hover:ring-ink-4';

/** Previous and next section of the same subject. */
export function SectionPager({ subject, index }: { subject: Subject; index: number }) {
  const prev = subject.sections[index - 1];
  const next = subject.sections[index + 1];
  return (
    <nav className="mt-20 grid grid-cols-2 gap-4">
      {prev ? (
        <Link to={questionPath(subject.id, prev.slug)} className={card}>
          <span className="text-xs text-ink-3">Previous</span>
          <span className="font-semibold text-ink">{prev.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link to={questionPath(subject.id, next.slug)} className={`${card} text-right`}>
          <span className="text-xs text-ink-3">Next</span>
          <span className="font-semibold text-ink">{next.title}</span>
        </Link>
      )}
    </nav>
  );
}
