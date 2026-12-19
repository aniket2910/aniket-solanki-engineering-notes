import { Link } from 'react-router-dom';
import type { SearchItem } from '../../../search/searchIndex';

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/** I17: a reported question, where it was reported, and the note that answers it when there is one. */
export function PrepQuestion({ text, url, note }: { text: string; url?: string; note?: SearchItem }) {
  return (
    <li className="flex gap-2">
      <span className="text-ink-4">•</span>
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
        <span>{text}</span>
        {url && (
          <a href={url} target="_blank" rel="noreferrer noopener" className="text-xs text-ink-4">
            {host(url) || 'source'} ↗
          </a>
        )}
        {note && (
          <Link to={note.to} className="text-xs no-underline" title={note.subtitle}>
            Practise: {note.title.length > 60 ? `${note.title.slice(0, 57)}…` : note.title} →
          </Link>
        )}
      </span>
    </li>
  );
}
