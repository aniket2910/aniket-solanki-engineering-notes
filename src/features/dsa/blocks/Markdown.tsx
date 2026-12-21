import { useMemo } from 'react';
import { marked } from 'marked';
import { cx } from '../../../shared/lib/cx';

// Raw HTML in the Markdown is shown as text, never parsed: if user or AI text ever reaches this
// component, it cannot inject markup or script (defence in depth next to the CSP).
const escapeHtml = (html: string) => html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
marked.use({ gfm: true, renderer: { html: ({ text }) => escapeHtml(text) } });

type Props = { text: string; inline?: boolean; className?: string };

/** Renders the repo's own authored notes (never user input), styled as prose. */
export function Markdown({ text, inline = false, className }: Props) {
  const html = useMemo(() => (inline ? marked.parseInline(text) : marked.parse(text)) as string, [text, inline]);
  if (inline) return <span className={cx('[&_a]:text-accent', className)} dangerouslySetInnerHTML={{ __html: html }} />;
  return <div className={cx('prose prose-notes', className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
