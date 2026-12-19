import { Link } from 'react-router-dom';
import type { ConceptNote } from '@content/types.ts';
import { dsaPath, pageId } from '../data';
import { useProgress } from '../progress/store';
import { statusOf } from '../status';
import { StatusDot } from '../StatusDot';

/** The concept pages to read before a section's problems. */
export function ConceptCards({ concepts }: { concepts: ConceptNote[] }) {
  const progress = useProgress();
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {concepts.map((c, k) => (
        <Link
          key={c.slug}
          to={dsaPath.concept(c.slug)}
          className="flex flex-col gap-1 rounded-m border border-line bg-surface p-4 no-underline transition duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-island"
        >
          <span className="text-xs text-ink-4">
            Concept {k + 1} · {c.minutes} min
          </span>
          <span className="font-medium text-ink">{c.title}</span>
          <span className="mt-1 self-start">
            <StatusDot status={statusOf(progress.items[pageId.concept(c.slug)])} />
          </span>
        </Link>
      ))}
    </div>
  );
}
