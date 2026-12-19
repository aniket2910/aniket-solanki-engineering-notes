import { useMemo } from 'react';
import { marked } from 'marked';
import { cx } from '../../../shared/lib/cx';

marked.use({ gfm: true });

type Props = { text: string; inline?: boolean; className?: string };

/** Renders the repo's own authored notes (never user input), styled as prose. */
export function Markdown({ text, inline = false, className }: Props) {
  const html = useMemo(() => (inline ? marked.parseInline(text) : marked.parse(text)) as string, [text, inline]);
  if (inline) return <span className={cx('[&_a]:text-accent', className)} dangerouslySetInnerHTML={{ __html: html }} />;
  return <div className={cx('prose prose-notes', className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
