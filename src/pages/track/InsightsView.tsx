import { useState } from 'react';
import { EmptyState } from '../../design-system/EmptyState';
import { Select } from '../../design-system/form/Field';
import { insights } from '../../features/tracker/model/insights';
import { practise } from '../../features/tracker/model/roundPlan';
import { appYear } from '../../features/tracker/model/years';
import { useTracker } from '../../features/tracker/store/useTracker';
import { useTrackView } from '../../features/tracker/store/useTrackView';
import { Panel } from '../../features/tracker/ui/detail/Panel';
import { pct, StatBars } from '../../features/tracker/ui/insights/StatBars';
import { OffersPanel } from '../../features/tracker/ui/insights/OffersPanel';
import { PractisePanel } from '../../features/tracker/ui/insights/PractisePanel';
import { TopicsPanel } from '../../features/tracker/ui/insights/TopicsPanel';
import { WeeklyReadPanel } from '../../features/tracker/ui/insights/WeeklyReadPanel';

/** The year at a glance: how far applications got, how they ended, which sources work, what interviews ask. */
export default function InsightsView() {
  const { data } = useTracker();
  const { year } = useTrackView();
  const [targetId, setTargetId] = useState('all');
  const targets = data.targets.filter((t) => t.year === year);
  const apps = data.applications.filter((a) => appYear(a) === year && (targetId === 'all' || a.targetId === targetId));
  const r = insights(apps);
  const applied = r.funnel[0].n;
  const ended = r.endings.reduce((s, e) => s + e.n, 0);

  if (!data.applications.some((a) => appYear(a) === year)) {
    return (
      <EmptyState icon="chart" title={`Nothing to add up for ${year} yet`}>
        Insights appear once you have a few applications: how far they got, how they ended, and what interviews asked.
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-3">
          {r.total} application{r.total === 1 ? '' : 's'} · {r.rounds.total} round{r.rounds.total === 1 ? '' : 's'}
          {r.rounds.decided > 0 && ` · passed ${r.rounds.passed} of ${r.rounds.decided} decided`}
        </p>
        {targets.length > 1 && (
          <Select aria-label="Target" compact className="w-auto" value={targetId} options={[{ value: 'all', label: 'All targets' }, ...targets.map((t) => ({ value: t.id, label: t.title }))]} onChange={setTargetId} />
        )}
      </div>
      <WeeklyReadPanel data={data} apps={apps} year={year} />
      <OffersPanel apps={apps} targets={targets} />
      <div className="grid items-start gap-5 md:grid-cols-2">
        <Panel title="How far they got">
          <StatBars bars={r.funnel.map((f) => ({ key: f.label, label: f.label, n: f.n, note: f.label === 'Applied' ? '' : pct(f.n, applied) }))} max={applied} empty="No applications sent yet." />
        </Panel>
        <Panel title="How they ended">
          <StatBars bars={r.endings.filter((e) => e.n).map((e) => ({ key: e.status, label: e.label, n: e.n, note: pct(e.n, ended) }))} max={Math.max(1, ended)} tone="viz-4" empty="Nothing has ended yet." />
          {r.endedAt.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-line pt-4">
              <p className="text-xs font-medium text-ink-4">Rejected after interview, by round</p>
              <StatBars bars={r.endedAt.map(([round, n]) => ({ key: round, label: round, n }))} max={Math.max(...r.endedAt.map(([, n]) => n))} tone="viz-2" empty="" />
            </div>
          )}
        </Panel>
        <Panel title="Sources that lead to interviews">
          <StatBars
            bars={r.sources.map((s) => ({ key: s.source, label: s.label, n: s.interviewed, note: `of ${s.applied} · ${pct(s.interviewed, s.applied)}` }))}
            max={Math.max(1, ...r.sources.map((s) => s.applied))}
            tone="viz-5"
            empty="No applications sent yet."
          />
        </Panel>
        <TopicsPanel topics={r.topics} />
      </div>
      <PractisePanel topics={practise(apps)} />
    </div>
  );
}
