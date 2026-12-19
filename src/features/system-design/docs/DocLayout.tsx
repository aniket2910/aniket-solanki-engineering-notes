import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/design-system/Icon';
import { Markdown } from './Markdown';
import { Toc } from './Toc';
import { extractToc } from './extractToc';
import './docs.css';

interface DocLayoutProps {
  body: string;
  title?: string;
  eyebrow?: string;
  lead?: string;
  back?: { to: string; label: string };
  footer?: ReactNode;
  /** Rendered between the header and the body (e.g. metrics). */
  intro?: ReactNode;
}

/** Reading layout: one comfortable text column plus a sticky table of contents. */
export function DocLayout({ body, title, eyebrow, lead, back, footer, intro }: DocLayoutProps) {
  const toc = useMemo(() => extractToc(body), [body]);

  return (
    <div className="doc">
      <article className="doc__main">
        {back && (
          <Link to={back.to} className="doc__back">
            <Icon name="chevronLeft" size={14} strokeWidth={2} />
            {back.label}
          </Link>
        )}
        {(title || eyebrow) && (
          <header className="doc__header">
            {eyebrow && <div className="eyebrow">{eyebrow}</div>}
            {title && <h1 className="doc__title">{title}</h1>}
            {lead && <p className="doc__lead">{lead}</p>}
          </header>
        )}
        {intro}
        <Markdown>{body}</Markdown>
        {footer}
      </article>
      <aside className="doc__aside">
        <Toc entries={toc} />
      </aside>
    </div>
  );
}
