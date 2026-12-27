import { Navigate, useNavigate } from 'react-router-dom';
import { Page, PageHeader } from '../../design-system/Page';
import { saveSettings } from '../../features/plan/model/state';
import { planPath } from '../../features/plan/paths';
import { changePlan } from '../../features/plan/store';
import { PlanGate } from '../../features/plan/ui/PlanGate';
import { SetupForm } from '../../features/plan/ui/SetupForm';

/** Change the dates, hours or subjects. What is already done today stays done. */
export default function SetupPage() {
  const go = useNavigate();
  return (
    <PlanGate>
      {(p) =>
        p.settings ? (
          <Page>
            <PageHeader eyebrow="Plan" title="Change the plan" lead="Today is planned again around what you have already done." />
            <SetupForm isNew={false} initial={p.settings} catalog={p.catalog} progress={p.progress} today={p.today} onSave={(s) => (changePlan(saveSettings(s)), void go(planPath.home))} />
          </Page>
        ) : (
          <Navigate to={planPath.home} replace />
        )
      }
    </PlanGate>
  );
}
