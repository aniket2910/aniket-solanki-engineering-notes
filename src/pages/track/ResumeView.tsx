import { useState } from 'react';
import { Button } from '../../design-system/Button';
import { Icon } from '../../design-system/Icon';
import { Segmented } from '../../design-system/Segmented';
import { blankResume, saveResume } from '../../features/tracker/model/journal';
import type { ResumeVersion } from '../../features/tracker/model/types';
import { apply, useTracker } from '../../features/tracker/store/useTracker';
import { useTrackView } from '../../features/tracker/store/useTrackView';
import { EditDrawer, type Editing } from '../../features/tracker/ui/journal/EditDrawer';
import { ResumeBuilder } from '../../features/tracker/ui/resume/ResumeBuilder';
import { ResumeDocument } from '../../features/tracker/ui/resume/ResumeDocument';
import { ResumeFields } from '../../features/tracker/ui/resume/ResumeFields';
import { ResumeVersions } from '../../features/tracker/ui/resume/ResumeVersions';

type Part = 'builder' | 'document' | 'versions';

/** Turn the journal into a resume: pick or tailor the bullets, see it as a page, print it, and keep the versions you send. */
export default function ResumeView() {
  const { data } = useTracker();
  const { year } = useTrackView();
  const [part, setPart] = useState<Part>('builder');
  const [editing, setEditing] = useState<Editing<ResumeVersion>>(null);
  const taken = (d: ResumeVersion) => data.resumes.some((r) => r.id !== d.id && r.name.trim().toLowerCase() === d.name.trim().toLowerCase());

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          id="resume"
          label="Resume section"
          value={part}
          options={[
            { value: 'builder', label: 'Builder' },
            { value: 'document', label: 'Document' },
            { value: 'versions', label: `Versions${data.resumes.length ? ` · ${data.resumes.length}` : ''}` },
          ]}
          onChange={setPart}
        />
        {part === 'versions' && (
          <Button variant="primary" onClick={() => setEditing({ item: blankResume(), isNew: true })}>
            <Icon name="plus" size={15} />
            Version
          </Button>
        )}
      </div>
      {part === 'builder' && <ResumeBuilder data={data} year={year} onSaveVersion={(targetId, notes) => setEditing({ item: { ...blankResume(targetId), notes }, isNew: true })} />}
      {part === 'document' && <ResumeDocument data={data} />}
      {part === 'versions' && <ResumeVersions data={data} onEdit={(r) => setEditing({ item: r, isNew: false })} />}
      <EditDrawer
        editing={editing}
        noun="resume version"
        valid={(d) => !!d.name.trim() && !taken(d)}
        onSave={(d) => {
          apply(saveResume({ ...d, name: d.name.trim() }));
          setPart('versions');
        }}
        onClose={() => setEditing(null)}
      >
        {(d, set) => <ResumeFields value={d} targets={data.targets} taken={taken(d)} onChange={set} />}
      </EditDrawer>
    </div>
  );
}
