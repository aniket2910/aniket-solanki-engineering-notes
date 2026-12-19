import type { ReactNode } from 'react';

interface PageIntroProps {
  eyebrow?: string;
  title: string;
  lead?: ReactNode;
  align?: 'start' | 'center';
}

/** Large page heading block used at the top of index pages. */
export function PageIntro({ eyebrow, title, lead, align = 'start' }: PageIntroProps) {
  return (
    <header className={`page-intro page-intro--${align}`}>
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <h1 className="page-intro__title">{title}</h1>
      {lead && <p className="page-intro__lead">{lead}</p>}
    </header>
  );
}
