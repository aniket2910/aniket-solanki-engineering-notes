// What the buttons on a job do. Shared by the cards and the comparison.

import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { mePath } from '../../me/paths';
import { saveApplication } from '../../tracker/model/edits';
import type { Accomplishment } from '../../tracker/model/types';
import { apply } from '../../tracker/store/useTracker';
import { useResumeDraft } from '../../tracker/ui/resume/useResumeDraft';
import { hideLead, setLeadStatus, toApplication } from '../model/edits';
import { resumeJob } from '../model/resumeJob';
import type { LeadHandlers } from '../ui/LeadActions';
import { scoutDoc } from './useScout';

export function useLeadActions(targetId: string | undefined, accs: Accomplishment[]): LeadHandlers {
  const navigate = useNavigate();
  const { setJob } = useResumeDraft();
  return useMemo(
    () => ({
      onSave: (l) => {
        const app = toApplication(l, targetId);
        apply(saveApplication(app));
        scoutDoc.update(setLeadStatus(l.id, 'saved', app.id));
      },
      onHide: (l, why) => scoutDoc.update(hideLead(l, why)),
      onRestore: (l) => scoutDoc.update(setLeadStatus(l.id, 'new')),
      onTailor: (l) => {
        setJob(resumeJob(l, accs));
        navigate(mePath.resume);
      },
    }),
    [targetId, accs, setJob, navigate],
  );
}
