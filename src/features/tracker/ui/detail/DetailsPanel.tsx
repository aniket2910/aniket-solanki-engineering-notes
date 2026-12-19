import type { ReactNode } from 'react';
import { Icon } from '../../../../design-system/Icon';
import { SOURCES } from '../../model/status';
import type { Application, Target } from '../../model/types';
import { range, shortDate } from '../options';
import { Panel } from './Panel';

function Row({ label, children }: { label: string; children: ReactNode }) {
  if (children === '' || children === undefined || children === null) return null;
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3 text-sm">
      <dt className="text-ink-4">{label}</dt>
      <dd className="min-w-0 text-ink-2">{children}</dd>
    </div>
  );
}

/** The plain facts: source, dates, pay, place, stack, resume, the JD link. */
export function DetailsPanel({ app, target }: { app: Application; target?: Target }) {
  const f = app.facts;
  const where = [f.location, f.workMode, f.size].filter(Boolean).join(' · ');
  return (
    <Panel title="Details">
      <dl className="flex flex-col gap-2">
        <Row label="Target">{target?.title ?? 'None'}</Row>
        <Row label="Source">{SOURCES[app.source]}</Row>
        <Row label="Applied">{shortDate(app.appliedOn)}</Row>
        <Row label="Pay">{range(f.salaryMin, f.salaryMax, target?.currency ?? 'INR')}</Row>
        <Row label="Where">{where}</Row>
        <Row label="Stack">{f.stack.join(', ')}</Row>
        <Row label="Resume">{app.resume}</Row>
        <Row label="Job post">
          {app.jdUrl && (
            <a href={app.jdUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-all">
              Open <Icon name="external" size={12} />
            </a>
          )}
        </Row>
      </dl>
    </Panel>
  );
}

/** The pasted job description, folded away until you want it. */
export function JobDescription({ text }: { text: string }) {
  if (!text.trim()) return null;
  return (
    <details className="group rounded-l border border-line bg-surface p-5 shadow-s">
      <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold tracking-widest text-ink-4 uppercase">
        Job description
        <Icon name="chevronRight" size={14} className="transition-transform group-open:rotate-90" />
      </summary>
      <p className="mt-4 text-sm leading-relaxed whitespace-pre-wrap text-ink-2">{text}</p>
    </details>
  );
}
