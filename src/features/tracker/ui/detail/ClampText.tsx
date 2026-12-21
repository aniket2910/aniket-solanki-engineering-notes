import { memo, useLayoutEffect, useRef, useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cx } from '../../../../shared/lib/cx';

type Props = { text: string; lines?: 3 | 6 | 10; className?: string };

// Folded height by roughly how many lines of body text; the fade at the bottom says there is more.
const FOLD = { 3: 'max-h-[5.25rem]', 6: 'max-h-[10rem]', 10: 'max-h-[17rem]' } as const;
const FADE = '[mask-image:linear-gradient(to_bottom,black_65%,transparent)]';

const plugins = [remarkGfm];
const components: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer noopener">
      {children}
    </a>
  ),
};

/** Notes and descriptions are often pasted Markdown, so render it, in the notes' typography. */
const Md = memo(function Md({ text }: { text: string }) {
  return (
    <div className="prose prose-sm prose-notes max-w-none text-[length:inherit] leading-[inherit] prose-headings:mt-4 prose-headings:mb-1.5 prose-h1:text-lg prose-h2:text-base prose-h3:text-[length:inherit] prose-h4:text-[length:inherit] prose-p:my-1.5 prose-li:my-0.5 prose-blockquote:my-2 prose-blockquote:font-normal prose-blockquote:not-italic [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
      <ReactMarkdown remarkPlugins={plugins} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
});

/** Long text folded to a few lines, with "Show more" only when it actually overflows. */
export function ClampText({ text, lines = 3, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !open) setOverflows(el.scrollHeight > el.clientHeight + 2);
  }, [text, open]);

  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <div ref={ref} className={cx('w-full min-w-0 overflow-hidden break-words', !open && FOLD[lines], !open && overflows && FADE, className)}>
        <Md text={text} />
      </div>
      {(overflows || open) && (
        <button type="button" onClick={() => setOpen(!open)} className="cursor-pointer text-sm font-medium text-accent hover:underline">
          {open ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  );
}
