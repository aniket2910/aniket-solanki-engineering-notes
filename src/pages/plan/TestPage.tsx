import { Navigate, useParams } from 'react-router-dom';
import { sizeFor } from '../../features/plan/model/testSchedule';
import { planPath } from '../../features/plan/paths';
import { PlanGate } from '../../features/plan/ui/PlanGate';
import { begin } from '../../features/plan/ui/test/begin';
import { TestIntro } from '../../features/plan/ui/test/TestIntro';
import { TestReview } from '../../features/plan/ui/test/TestReview';
import { TestRoom } from '../../features/plan/ui/test/TestRoom';

/** One test, in whichever state it is: not started, running, or finished and under review. */
export default function TestPage() {
  const id = useParams().id ?? '';
  return (
    <PlanGate>
      {(p) => {
        const t = p.tests[id];
        if (t?.finishedAt) return <TestReview key={id} t={t} p={p} />;
        if (t && !t.skipped) return <TestRoom key={id} t={t} byId={p.byId} />;
        const slot = p.slot?.id === id ? p.slot : t && { ...sizeFor(t.kind, p.dsaMinutes), id, kind: t.kind };
        return slot ? <TestIntro slot={slot} onStart={() => begin(p, slot)} /> : <Navigate to={planPath.tests} replace />;
      }}
    </PlanGate>
  );
}
