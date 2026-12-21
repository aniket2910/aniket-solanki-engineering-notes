import { Icon } from '../../../../design-system/Icon';
import type { Link } from '../../model/types';
import { shortDate } from '../options';

/** Where an AI answer came from, folded to one line until opened, and who made it when. Links open in a new tab. */
export function Sources({ sources, by, on }: { sources: Link[]; by: string; on: string }) {
  const made = `${by} · ${shortDate(on)}`;
  if (!sources.length) return <p className="border-t border-line pt-3 text-xs text-ink-4">No sources: answered from what the model knows, so check it. {made}</p>;
  return (
    <details className="group border-t border-line pt-3">
      <summary className="flex cursor-pointer list-none items-center gap-1 text-xs text-ink-4">
        <Icon name="chevronRight" size={12} className="transition-transform group-open:rotate-90" />
        {sources.length} source{sources.length === 1 ? '' : 's'} · {made}
      </summary>
      <ul className="mt-2 flex flex-col gap-1 pl-4">
        {sources.map((s) => (
          <li key={s.url} className="truncate text-sm">
            <a href={s.url} target="_blank" rel="noreferrer noopener">
              {s.title}
            </a>
            <span className="ml-2 text-xs text-ink-4">{new URL(s.url).hostname}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
