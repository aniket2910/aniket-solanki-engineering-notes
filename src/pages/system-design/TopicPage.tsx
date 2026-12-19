import { Link, useParams } from 'react-router-dom';
import { DocLayout } from '@/features/system-design/docs/DocLayout';
import { content } from '@/features/system-design/content/repository';
import NotFoundPage from '../NotFoundPage';
import './pages.css';

export function TopicPage() {
  const { slug = '' } = useParams();
  const topic = content.fundamental(slug);
  if (!topic) return <NotFoundPage />;

  const { prev, next } = content.neighbours(slug);
  const usedIn = content.systems.filter((s) => s.meta.status !== 'planned' && s.meta.relatedFundamentals.includes(slug));

  const footer = (
    <footer className="doc-footer">
      {usedIn.length > 0 && (
        <p className="doc-footer__applied">
          Applied in{' '}
          {usedIn.map((s) => (
            <Link key={s.meta.slug} to={`/read/system-design/systems/${s.meta.slug}`}>
              {s.meta.title}
            </Link>
          ))}
        </p>
      )}
      <nav className="pager">
        {prev ? <PagerLink to={`/read/system-design/fundamentals/${prev.slug}`} dir="Previous" title={prev.title} /> : <span />}
        {next && <PagerLink to={`/read/system-design/fundamentals/${next.slug}`} dir="Next" title={next.title} />}
      </nav>
    </footer>
  );

  return (
    <DocLayout
      key={slug}
      back={{ to: '/read/system-design/fundamentals', label: 'Fundamentals' }}
      eyebrow={topic.category}
      title={topic.title}
      lead={topic.summary}
      body={topic.body}
      footer={footer}
    />
  );
}

function PagerLink({ to, dir, title }: { to: string; dir: string; title: string }) {
  return (
    <Link to={to} className={`pager__link pager__link--${dir.toLowerCase()}`}>
      <span className="pager__dir">{dir}</span>
      <span className="pager__title">{title}</span>
    </Link>
  );
}
