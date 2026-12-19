import { Link } from 'react-router-dom';
import { ArrowLink } from '@/features/system-design/ui/Button';
import type { SystemMeta } from '@/features/system-design/content/types';

/** A ready system, shown large with its three ways in. */
export function FeaturedSystem({ meta }: { meta: SystemMeta }) {
  const base = `/read/system-design/systems/${meta.slug}`;
  return (
    <article className="feature">
      <Link to={base} className="feature__main">
        <div className="eyebrow">
          {meta.difficulty} · {meta.examples.slice(0, 3).join(', ')}
        </div>
        <h2 className="feature__title">{meta.title.split(' (')[0]}</h2>
        <p className="feature__text">{meta.summary}</p>
      </Link>
      <div className="feature__links">
        <ArrowLink to={`${base}/notes`}>Read the notes</ArrowLink>
        <ArrowLink to={`${base}/design`}>Explore the design</ArrowLink>
        <ArrowLink to={`${base}/practice`}>Practise it</ArrowLink>
      </div>
    </article>
  );
}
