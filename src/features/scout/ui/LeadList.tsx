import { useState } from 'react';
import type { Assessed } from '../model/assess';
import { MAX_COMPARE } from '../model/compare';
import { emptyLeadFilter, filterLeads, groupLeads } from '../model/view';
import { CompareBar } from './CompareBar';
import { CompareView } from './CompareView';
import type { LeadHandlers } from './LeadActions';
import { LeadCard } from './LeadCard';
import { LeadFilters } from './LeadFilters';

/** The jobs under tabs, filters and headings, and the two or three you put side by side. */
export function LeadList({ rows, currency, on }: { rows: Assessed[]; currency: string; on: LeadHandlers }) {
  const [filter, setFilter] = useState(emptyLeadFilter);
  const [picked, setPicked] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const shown = filterLeads(rows, filter);
  // A job you hide while comparing leaves the comparison too.
  const jobs = picked.flatMap((id) => rows.find((r) => r.lead.id === id && r.lead.status !== 'hidden') ?? []);
  const toggle = (id: string) => setPicked(jobs.some((j) => j.lead.id === id) ? jobs.map((j) => j.lead.id).filter((x) => x !== id) : [...jobs.map((j) => j.lead.id), id]);

  if (comparing && jobs.length > 1) return <CompareView jobs={jobs} on={on} onRemove={toggle} onBack={() => setComparing(false)} />;

  return (
    <>
      <LeadFilters rows={rows} filter={filter} currency={currency} onChange={(patch) => setFilter({ ...filter, ...patch })} />
      {!shown.length && <p className="rounded-lg border border-dashed border-line-strong px-6 py-12 text-center text-sm text-ink-3">No jobs in this list with these filters.</p>}
      {groupLeads(shown, filter.groupBy).map((g) => (
        <section key={g.key} className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-ink-3">
            {g.title} <span className="font-normal text-ink-4">{g.rows.length}</span>
          </h2>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {g.rows.map((row) => {
              const chosen = jobs.includes(row);
              return (
                <li key={row.lead.id}>
                  <LeadCard row={row} fresh={row.isNew && row.lead.status === 'new'} on={on} compared={chosen} canCompare={chosen || jobs.length < MAX_COMPARE} onCompare={() => toggle(row.lead.id)} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {jobs.length > 0 && <CompareBar jobs={jobs} onOpen={() => setComparing(true)} onClear={() => setPicked([])} />}
    </>
  );
}
