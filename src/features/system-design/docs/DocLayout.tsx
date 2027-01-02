import { useMemo, type ReactNode } from 'react';
import { Markdown } from './Markdown';
import { Toc } from './Toc';
import { extractToc } from './extractToc';
import './docs.css';

interface DocLayoutProps {
  body: string;
  title?: string;
  eyebrow?: string;
  lead?: string;
  footer?: ReactNode;
  /** Rendered between the header and the body (e.g. metrics). */
  intro?: ReactNode;
}

/** Reading layout: one comfortable text column plus a sticky table of contents. */
export function DocLayout({ body, title, eyebrow, lead, footer, intro }: DocLayoutProps) {
  const toc = useMemo(() => extractToc(body), [body]);

  return (
    <div className="doc">
      <article className="doc__main">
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
