import { Children, isValidElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Components } from 'react-markdown';
import { slugify } from '@/shared/lib/slugify';
import { scrollToId } from '@/shared/lib/scrollToId';
import { Widget } from '../widgets/Widget';

const textOf = (node: ReactNode): string =>
  Children.toArray(node)
    .map((child) => {
      if (typeof child === 'string' || typeof child === 'number') return String(child);
      if (isValidElement(child)) return textOf((child.props as { children?: ReactNode }).children);
      return '';
    })
    .join('');

/** Factory for headings that carry a stable id (used by the table of contents). */
const heading = (Tag: 'h2' | 'h3' | 'h4') =>
  function Heading({ children }: { children?: ReactNode }) {
    return <Tag id={slugify(textOf(children))}>{children}</Tag>;
  };

// Notes link to each other as /fundamentals/x or /systems/x; in this app those live under Read → System Design.
const SECTION_BASE = '/read/system-design';
// Links that already start with /read/ point at another subject and stay as they are.
const internalPath = (href: string) => (href.startsWith('/read/') ? href : href.startsWith('/playground') ? `${SECTION_BASE}/canvas` : `${SECTION_BASE}${href}`);

function SmartLink({ href = '', children }: { href?: string; children?: ReactNode }) {
  if (href.startsWith('/')) return <Link to={internalPath(href)}>{children}</Link>;
  if (href.startsWith('#')) {
    return (
      <a href={href} onClick={(e) => (e.preventDefault(), scrollToId(href.slice(1)))}>
        {children}
      </a>
    );
  }
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

/** ```widget name``` fences become interactive explainers; everything else stays a code block. */
function Pre({ children }: { children?: ReactNode }) {
  const child = Children.toArray(children)[0];
  if (isValidElement(child)) {
    const props = child.props as { className?: string; children?: ReactNode };
    if (props.className === 'language-widget') return <Widget name={textOf(props.children).trim()} />;
  }
  return <pre>{children}</pre>;
}

export const markdownComponents: Components = {
  pre: ({ children }) => <Pre>{children}</Pre>,
  h2: heading('h2'),
  h3: heading('h3'),
  h4: heading('h4'),
  a: ({ href, children }) => <SmartLink href={href}>{children}</SmartLink>,
  table: ({ children }) => (
    <div className="prose__table">
      <table>{children}</table>
    </div>
  ),
};
