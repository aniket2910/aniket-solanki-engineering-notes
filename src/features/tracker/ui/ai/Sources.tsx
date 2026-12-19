import type { Link } from '../../model/types';
import { shortDate } from '../options';

/** Where an AI answer came from, and who made it when. Links open in a new tab. */
export function Sources({ sources, by, on }: { sources: Link[]; by: string; on: string }) {
  return (
    <footer className="flex flex-col gap-2 border-t border-line pt-4">
      {sources.length > 0 && (
        <ul className="flex flex-col gap-1">
          {sources.map((s) => (
            <li key={s.url} className="truncate text-sm">
              <a href={s.url} target="_blank" rel="noreferrer noopener">
                {s.title}
              </a>
              <span className="ml-2 text-xs text-ink-4">{new URL(s.url).hostname}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-ink-4">
        {sources.length ? '' : 'No sources: answered from what the model knows, so check it. '}
        {by} · {shortDate(on)}
      </p>
    </footer>
  );
}
