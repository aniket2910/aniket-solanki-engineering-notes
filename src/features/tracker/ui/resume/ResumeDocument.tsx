import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { TextInput } from '../../../../design-system/form/Field';
import { saveProfile } from '../../model/journal';
import { fileName } from '../../model/lanes';
import { docText, resumeDoc } from '../../model/resumeDoc';
import type { Profile, TrackerData } from '../../model/types';
import { apply } from '../../store/useTracker';
import { EditDrawer, type Editing } from '../journal/EditDrawer';
import { ProfileFields } from './ProfileFields';
import { ResumePaper } from './ResumePaper';
import { useResumeDraft } from './useResumeDraft';

/** Prints with the file name set, so the browser's "Save as PDF" offers First_Last_Company_Resume.pdf. */
function printAs(name: string) {
  const before = document.title;
  document.title = name;
  window.addEventListener('afterprint', () => (document.title = before), { once: true });
  window.print();
}

/** I21: the resume as a page, ready to print or save as a PDF. */
export function ResumeDocument({ data }: { data: TrackerData }) {
  const r = useResumeDraft();
  const [editing, setEditing] = useState<Editing<Profile>>(null);
  const [copied, setCopied] = useState(false);
  const doc = resumeDoc(data.profile, data.roles, data.accomplishments, r.picked, r.lane, r.summary);
  const name = fileName(data.profile.name, r.company);
  const copy = async () => {
    await navigator.clipboard.writeText(docText(doc));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <TextInput aria-label="Company it is for" className="w-56" value={r.company} onChange={(e) => r.setCompany(e.target.value)} placeholder="Company it is for" />
        <Button variant="primary" onClick={() => printAs(name)}>
          <Icon name="download" size={14} />
          Save as PDF
        </Button>
        <Button onClick={() => printAs(name)}>
          <Icon name="printer" size={14} />
          Print
        </Button>
        <Button variant="ghost" onClick={copy}>
          <Icon name={copied ? 'check' : 'note'} size={14} />
          {copied ? 'Copied' : 'Copy as text'}
        </Button>
        <Button variant="ghost" className="ml-auto" onClick={() => setEditing({ item: data.profile, isNew: false })}>
          <Icon name="pencil" size={14} />
          Your details
        </Button>
      </div>
      <p className="text-xs text-ink-4">
        Save as PDF opens the print dialog with the file named {name}.pdf: choose “Save as PDF” as the printer. {!data.profile.name && 'Add your name under Your details first.'}
        {!r.picked.length && ' No bullets picked yet: tick some in the Builder, or tailor to a job.'}
      </p>
      <div className="overflow-x-auto rounded-l bg-fill p-4 sm:p-8">
        <ResumePaper doc={doc} className="mx-auto min-h-[297mm] w-[210mm] max-w-none p-[14mm] shadow-island" />
      </div>
      {createPortal(<ResumePaper doc={doc} className="print-root hidden" />, document.body)}
      <EditDrawer editing={editing} noun="details" valid={() => true} onSave={(p) => apply(saveProfile({ ...p, name: p.name.trim() }))} onClose={() => setEditing(null)}>
        {(d, set) => <ProfileFields value={d} onChange={set} />}
      </EditDrawer>
    </div>
  );
}
