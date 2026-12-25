import { EmptyState } from '../../design-system/EmptyState';
import { useAi } from '../../features/ai/useAi';
import { setFocus } from '../../features/scout/model/edits';
import { useLeadActions } from '../../features/scout/store/useLeadActions';
import { scoutInput, targetFor, useLeads } from '../../features/scout/store/useLeads';
import { scoutDoc, startScout, stopScout, useScoutRun } from '../../features/scout/store/useScout';
import { CompaniesPanel } from '../../features/scout/ui/CompaniesPanel';
import { ConnectClaude } from '../../features/scout/ui/ConnectClaude';
import { FocusPanel } from '../../features/scout/ui/FocusPanel';
import { LearnedPanel } from '../../features/scout/ui/LearnedPanel';
import { LeadList } from '../../features/scout/ui/LeadList';
import { RunPanel } from '../../features/scout/ui/RunPanel';
import { useTracker } from '../../features/tracker/store/useTracker';
import { useTrackView } from '../../features/tracker/store/useTrackView';

/** Job Scout: one click searches the market, and the results sit here sorted by what you want. */
export default function ScoutView() {
  const { data } = useTracker();
  const { year } = useTrackView();
  const { phase, config } = useAi();
  const doc = scoutDoc.use();
  const status = scoutDoc.useStatus();
  const { run, running, error } = useScoutRun(status === 'ready');

  const target = targetFor(data, year);
  const currency = target?.currency ?? 'INR';
  const { years, mine, usual, focus, rows } = useLeads(data, target, doc);
  const on = useLeadActions(target?.id, data.accomplishments);

  if (status === 'loading') return <p className="text-sm text-ink-4">Loading your jobs…</p>;
  if (status === 'error')
    return (
      <EmptyState icon="lock" title="Job Scout could not load">
        {scoutDoc.error()}
      </EmptyState>
    );

  return (
    <div className="flex flex-col gap-6">
      <RunPanel daily={doc.daily} web={!!config?.web} run={run} running={running} error={error} last={doc.runs[0]} onStart={() => void startScout(scoutInput(data, target, doc, focus, years, mine))} onStop={() => void stopScout()} />
      {phase === 'ready' && !config?.web && <ConnectClaude />}
      <FocusPanel focus={focus} usual={usual} changed={doc.focus !== null} skills={mine} currency={currency} onChange={(f) => scoutDoc.update(setFocus(f))} />
      <CompaniesPanel boards={doc.boards} removed={doc.removed} />
      <LearnedPanel rows={rows} focus={focus} avoid={doc.avoid} ignored={doc.ignored} currency={currency} />

      {rows.length === 0 ? (
        <EmptyState icon="briefcase" title="No jobs found yet">
          Run Job Scout and the openings appear here, with how well each one fits you. Pay and ratings come from Claude.
        </EmptyState>
      ) : (
        <LeadList rows={rows} currency={currency} on={on} />
      )}
    </div>
  );
}
