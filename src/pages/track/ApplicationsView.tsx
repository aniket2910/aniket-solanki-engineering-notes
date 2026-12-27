import { useState } from 'react';
import { EmptyState } from '../../design-system/EmptyState';
import { Segmented } from '../../design-system/Segmented';
import { blankApplication, currentYear } from '../../features/tracker/model/empty';
import { appYear } from '../../features/tracker/model/years';
import type { Application } from '../../features/tracker/model/types';
import { useTracker } from '../../features/tracker/store/useTracker';
import { setFilter, setView, useTrackView } from '../../features/tracker/store/useTrackView';
import { AddByHand } from '../../features/tracker/ui/assistant/AddByHand';
import { ApplicationDrawer } from '../../features/tracker/ui/applications/ApplicationDrawer';
import { ApplicationList } from '../../features/tracker/ui/board/ApplicationList';
import { Board } from '../../features/tracker/ui/board/Board';
import { buildRows } from '../../features/tracker/ui/board/rows';
import { CalendarStrip } from '../../features/tracker/ui/calendar/CalendarStrip';
import { FilterBar } from '../../features/tracker/ui/filters/FilterBar';
import { StageTabs } from '../../features/tracker/ui/filters/StageTabs';

const LAYOUTS = [
  { value: 'board' as const, label: 'Board' },
  { value: 'list' as const, label: 'List' },
];

/** The year's applications as a board or a list, with quick stage tabs and filters. */
export default function ApplicationsView() {
  const { data } = useTracker();
  const { year, layout, filter } = useTrackView();
  const [adding, setAdding] = useState<Application | null>(null);

  const yearApps = data.applications.filter((a) => appYear(a) === year);
  const yearTargets = data.targets.filter((t) => t.year === year);
  // A new application is dated today, so it takes one of this year's targets.
  const nowTargets = data.targets.filter((t) => t.year === currentYear());
  const rows = buildRows(data, year, filter);

  const blank = () => {
    const picked = nowTargets.find((t) => t.id === filter.targetId) ?? (nowTargets.length === 1 ? nowTargets[0] : undefined);
    return blankApplication(picked?.id);
  };

  return (
    <div className="flex flex-col gap-5">
      <CalendarStrip apps={data.applications} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StageTabs value={filter.stage} apps={yearApps} onChange={(stage) => setFilter({ stage })} />
        <div className="flex items-center gap-2">
          <Segmented id="track-layout" label="Layout" value={layout} options={LAYOUTS} onChange={(l) => setView({ layout: l })} />
          <AddByHand what="Application" onClick={() => setAdding(blank())} />
        </div>
      </div>
      {yearApps.length > 0 && <FilterBar filter={filter} apps={yearApps} targets={yearTargets} />}

      {!yearApps.length ? (
        <EmptyState icon="briefcase" title={`No applications in ${year} yet`}>
          Tell the assistant about the first one: the company, the role and where it came from. Paste the JD so it is still here when the posting is gone.
        </EmptyState>
      ) : !rows.length ? (
        <p className="rounded-lg border border-dashed border-line-strong px-6 py-12 text-center text-sm text-ink-3">Nothing matches these filters.</p>
      ) : layout === 'board' ? (
        <Board rows={rows} />
      ) : (
        <ApplicationList rows={rows} />
      )}

      <ApplicationDrawer app={adding} isNew targets={data.targets} onSaved={(a) => setView({ year: appYear(a) })} onClose={() => setAdding(null)} />
    </div>
  );
}
