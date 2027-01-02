import { Icon } from '@/design-system/Icon';
import { cx } from '@/shared/lib/cx';
import type { Cause, Fixes, Run, Settings } from './types';
import { explain, goals } from './verdict';

const count = (n: number) => n.toLocaleString('en-US');
/** The part of the page requests that failed. A tiny part is never shown as zero. */
const share = (n: number, all: number) => (n && n / all < 0.001 ? 'under 0.1%' : `${((n / all) * 100).toFixed(1)}%`);

const ROWS: { label: string; of: (r: Run) => string }[] = [
  { label: 'Failed page requests', of: (r) => `${count(r.failed)} (${share(r.failed, r.requests)})` },
  { label: 'Slowest good answer', of: (r) => (r.slowest ? `${(r.slowest / 1000).toFixed(1)} s` : 'no wait') },
  { label: 'Failed requests of other features', of: (r) => `${count(r.other.failed)} of ${count(r.other.requests)}` },
  { label: 'Longest line at the database', of: (r) => count(r.peakWaiting) },
  { label: 'Rebuild queries sent', of: (r) => count(r.rebuilds) },
  { label: 'Old answers given', of: (r) => count(r.stale) },
];

type Props = { cause: Cause; fixes: Fixes; settings: Settings; run: Run; base: Run; changed: boolean };

/** The goals, why the run went this way, and its numbers beside the run without fixes. */
export function Result({ cause, fixes, settings, run, base, changed }: Props) {
  return (
    <section aria-label="Result of the run" className="flex flex-col gap-5 border-t border-line pt-6">
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {goals(run).map((g) => (
          <li key={g.label} className="flex items-center gap-2 text-sm text-ink-2">
            <Icon name={g.met ? 'check' : 'close'} size={15} className={g.met ? 'text-accent' : 'text-danger'} />
            {g.label}
            <span className="sr-only">{g.met ? '(met)' : '(not met)'}</span>
          </li>
        ))}
      </ul>
      <div className="flex max-w-prose flex-col gap-2 text-ink-2">
        {explain(cause, fixes, settings, run).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <table className="w-full text-left text-sm tabular-nums">
        <thead className="text-xs text-ink-3">
          <tr>
            <th className="py-2 pr-3 font-medium">In 30 seconds</th>
            <th className="py-2 pr-3 font-medium">Without fixes</th>
            {changed && <th className="py-2 font-medium">With your fixes</th>}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.label} className="border-t border-line">
              <th scope="row" className="py-2 pr-3 font-normal text-ink-2">{row.label}</th>
              <td className={cx('py-2 pr-3', changed ? 'text-ink-3' : 'font-medium text-ink')}>{row.of(base)}</td>
              {changed && <td className="py-2 font-medium text-ink">{row.of(run)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
