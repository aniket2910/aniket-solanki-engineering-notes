import type { Keyword } from '@content/types.ts';
import { cx } from '../../../shared/lib/cx';
import { Markdown } from './Markdown';

const MARK = { plain: 'before:bg-ink-4', good: 'before:bg-accent', bad: 'before:bg-danger' } as const;

export function Bullets({ items, tone = 'plain' }: { items: string[]; tone?: keyof typeof MARK }) {
  return (
    <ul className="flex flex-col gap-2 text-ink-2">
      {items.map((b) => (
        <li key={b} className={cx('relative pl-5 before:absolute before:top-2.5 before:left-1 before:size-1.5 before:rounded-full', MARK[tone])}>
          <Markdown text={b} inline />
        </li>
      ))}
    </ul>
  );
}

export function Keywords({ items }: { items: Keyword[] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {items.map((k) => (
        <div key={k.term} className="rounded-m border border-line bg-surface p-4">
          <dt className="font-medium text-ink">{k.term}</dt>
          <dd className="mt-1 text-sm text-ink-3">
            <Markdown text={k.meaning} inline />
          </dd>
        </div>
      ))}
    </dl>
  );
}
