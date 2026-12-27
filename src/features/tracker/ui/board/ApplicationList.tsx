import { Link } from 'react-router-dom';
import { Stagger, StaggerItem } from '../../../../design-system/Stagger';
import { SOURCES } from '../../model/status';
import { FitBadge, GhostHint, StatusBadge } from '../Badges';
import { shortDate } from '../options';
import { trackPath } from '../../paths';
import type { Row } from './rows';

const GRID = 'grid items-center gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[1.6fr_1fr_1.2fr_0.9fr_0.6fr]';

/** The same applications as rows: easier to scan when you have filtered to one kind. */
export function ApplicationList({ rows }: { rows: Row[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className={`${GRID} hidden border-b border-line text-xs font-medium text-ink-4 sm:grid`}>
        <span>Company</span>
        <span>Target</span>
        <span>Status</span>
        <span>Fit</span>
        <span>Applied</span>
      </div>
      <Stagger className="divide-y divide-line">
        {rows.map(({ app, target, fit, ghosted }) => (
          <StaggerItem key={app.id}>
            <Link to={trackPath.app(app.id)} className={`${GRID} no-underline transition-colors hover:bg-fill`}>
              <span className="min-w-0">
                <span className="block truncate font-medium text-ink">{app.company}</span>
                <span className="block truncate text-xs text-ink-3">
                  {[app.role, SOURCES[app.source]].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className="truncate text-sm text-ink-3">{target?.title ?? '—'}</span>
              <span className="flex flex-wrap gap-1.5">
                <StatusBadge app={app} />
                {ghosted && <GhostHint />}
              </span>
              <span>{fit.fit ? <FitBadge fit={fit.fit} overridden={fit.overridden} /> : <span className="text-sm text-ink-4">—</span>}</span>
              <span className="text-sm text-ink-3">{shortDate(app.appliedOn) || '—'}</span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  );
}
