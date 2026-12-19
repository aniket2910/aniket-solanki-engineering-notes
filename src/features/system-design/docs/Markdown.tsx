import { memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { markdownComponents } from './markdownComponents';

const plugins = [remarkGfm];

/** Renders content Markdown with the house typography (see docs.css). */
function MarkdownBase({ children }: { children: string }) {
  return (
    <div className="doc-prose">
      <ReactMarkdown remarkPlugins={plugins} components={markdownComponents}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

export const Markdown = memo(MarkdownBase);
