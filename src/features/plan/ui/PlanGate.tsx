import type { ReactNode } from 'react';
import { EmptyState } from '../../../design-system/EmptyState';
import { Page } from '../../../design-system/Page';
import { planDoc } from '../store';
import { usePlanner, type Planner } from '../usePlanner';

/** Waits for the saved plan and ratings, so no page shows, or saves over, half-loaded data. */
export function PlanGate({ children }: { children: (p: Planner) => ReactNode }) {
  const p = usePlanner();
  if (p.failed) {
    return (
      <Page>
        <EmptyState icon="lock" title="Your plan could not load">
          {planDoc.error() || 'Check that the app server and its database are running.'}
        </EmptyState>
      </Page>
    );
  }
  if (!p.ready) return <p className="p-14 text-center text-sm text-ink-4">Loading your plan…</p>;
  return <>{children(p)}</>;
}
