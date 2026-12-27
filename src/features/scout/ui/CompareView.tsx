import { useEffect, useRef } from 'react';
import { Badge } from '../../../design-system/Badge';
import { Button } from '../../../design-system/Button';
import type { Assessed } from '../model/assess';
import { compareRows } from '../model/compare';
import { LeadActions, type LeadHandlers } from './LeadActions';

type Props = { jobs: Assessed[]; on: LeadHandlers; onRemove: (id: string) => void; onBack: () => void };

/** Two or three jobs side by side. "Best" marks the strongest answer in a row, when one is clearly ahead. */
export function CompareView({ jobs, on, onRemove, onBack }: Props) {
  // The panels above the list are tall, so bring the table to you.
  const top = useRef<HTMLElement>(null);
  useEffect(() => {
    top.current?.scrollIntoView();
  }, []);

  return (
    <section ref={top} aria-label="Compare jobs" className="flex scroll-mt-20 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">Compare {jobs.length} jobs</h2>
        <Button small onClick={onBack}>
          Back to the list
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface shadow-s">
        <table className="w-full min-w-2xl table-fixed border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line align-top">
              <th scope="col" className="w-36 p-4">
                <span className="sr-only">Question</span>
              </th>
              {jobs.map(({ lead: l }) => (
                <th key={l.id} scope="col" className="p-4 font-normal">
                  <p className="font-semibold text-ink">{l.company}</p>
                  <p className="text-ink-3">{l.role}</p>
                  <p className="mt-2 flex flex-wrap gap-3 text-xs">
                    <a href={l.url} target="_blank" rel="noreferrer" className="font-medium text-accent no-underline hover:underline">
                      Open posting
                    </a>
                    <button type="button" onClick={() => onRemove(l.id)} aria-label={`Remove ${l.role} at ${l.company} from the comparison`} className="cursor-pointer text-ink-4 hover:text-ink">
                      Remove
                    </button>
                  </p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {compareRows(jobs).map((row) => (
              <tr key={row.label} className="border-b border-line align-top">
                <th scope="row" className="p-4 font-normal text-ink-4">
                  {row.label}
                </th>
                {row.cells.map((c, i) => (
                  <td key={jobs[i].lead.id} className="p-4 break-words">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className={c.text === 'Not known' ? 'text-ink-4' : 'text-ink'}>{c.text}</span>
                      {c.best && <Badge tone="accent">Best</Badge>}
                    </span>
                    {c.note && <span className="mt-0.5 block text-xs text-ink-4">{c.note}</span>}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="align-top">
              <th scope="row" className="p-4 font-normal text-ink-4">
                Decide
              </th>
              {jobs.map(({ lead: l }) => (
                <td key={l.id} className="p-4">
                  <div className="flex flex-wrap gap-1">
                    <LeadActions lead={l} on={on} />
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
