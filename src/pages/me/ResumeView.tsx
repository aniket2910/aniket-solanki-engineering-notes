import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../../design-system/Button';
import { Icon } from '../../design-system/Icon';
import { Segmented } from '../../design-system/Segmented';
import { ResumeRules } from '../../features/me/ui/ResumeRules';
import { resumeFromMe } from '../../features/resume/model/fromMe';
import { copyPage } from '../../features/resume/model/parse';
import type { ResumePage } from '../../features/resume/model/types';
import { ResumeEditor } from '../../features/resume/ui/ResumeEditor';
import { ResumeList } from '../../features/resume/ui/ResumeList';
import { blankResume, saveResume } from '../../features/tracker/model/journal';
import type { ResumeVersion } from '../../features/tracker/model/types';
import { apply, useTracker } from '../../features/tracker/store/useTracker';
import { useTrackView } from '../../features/tracker/store/useTrackView';
import { EditDrawer, type Editing } from '../../features/tracker/ui/journal/EditDrawer';
import { ResumeBuilder } from '../../features/tracker/ui/resume/ResumeBuilder';
import { ResumeFields } from '../../features/tracker/ui/resume/ResumeFields';
import { useResumeDraft } from '../../features/tracker/ui/resume/useResumeDraft';

type Part = 'resumes' | 'builder' | 'rules';
const PARTS: { value: Part; label: string }[] = [
  { value: 'resumes', label: 'My resumes' },
  { value: 'builder', label: 'Pick bullets for a job' },
  { value: 'rules', label: 'Rules' },
];
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Me → Resume: every resume you made, one editor for all of it, and a builder that picks bullets for a job. */
export default function ResumeView() {
  const { data, restores } = useTracker();
  const { year } = useTrackView();
  const draft = useResumeDraft();
  const [params, setParams] = useSearchParams();
  const [part, setPart] = useState<Part>(draft.job ? 'builder' : 'resumes');
  const [editing, setEditing] = useState<Editing<ResumeVersion>>(null);
  const open = data.resumes.find((r) => r.id === params.get('edit'));
  const taken = (d: ResumeVersion) => data.resumes.some((r) => r.id !== d.id && same(r.name, d.name));

  /** Saves a new resume under a free name and opens it. */
  const create = (wanted: string, page: ResumePage, targetId?: string) => {
    let name = wanted;
    for (let n = 2; data.resumes.some((r) => same(r.name, name)); n++) name = `${wanted} ${n}`;
    const r = { ...blankResume(targetId), name, page };
    apply(saveResume(r));
    setPart('resumes');
    setParams({ edit: r.id });
  };
  const everything = data.accomplishments.map((a) => a.id);

  if (open?.page) return <ResumeEditor key={open.id} id={open.id} name={open.name} initial={open.page} data={data} restores={restores} onBack={() => setParams({})} />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented id="resume" label="Resume section" value={part} options={PARTS} onChange={setPart} />
        {part === 'resumes' && (
          <Button variant="primary" onClick={() => create('New resume', resumeFromMe(data, { picked: everything, lane: 'fullstack' }))}>
            <Icon name="plus" size={15} />
            New resume
          </Button>
        )}
      </div>
      {part === 'resumes' && <ResumeList data={data} onOpen={(id) => setParams({ edit: id })} onCopy={(r) => r.page && create(`${r.name} copy`, copyPage(r.page), r.targetId)} onEdit={(r) => setEditing({ item: r, isNew: false })} />}
      {part === 'builder' && <ResumeBuilder data={data} year={year} onOpen={(targetId) => create(draft.company || 'New resume', resumeFromMe(data, draft), targetId)} />}
      {part === 'rules' && <ResumeRules />}
      <EditDrawer editing={editing} noun="resume" valid={(d) => !!d.name.trim() && !taken(d)} onSave={(d) => apply(saveResume({ ...d, name: d.name.trim() }))} onClose={() => setEditing(null)}>
        {(d, set) => <ResumeFields value={d} targets={data.targets} taken={taken(d)} onChange={set} />}
      </EditDrawer>
    </div>
  );
}
