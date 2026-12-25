import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { TextInput } from '../../../../design-system/form/Field';
import { Segmented } from '../../../../design-system/Segmented';
import { TEMPLATES, templateOf, type TemplateId } from '../../../me/model/templates';
import { download, resumePdf } from '../../../me/pdf/resumePdf';
import { saveProfile } from '../../model/journal';
import { fileName } from '../../model/lanes';
import { docText, resumeDoc } from '../../model/resumeDoc';
import type { Profile, TrackerData } from '../../model/types';
import { apply } from '../../store/useTracker';
import { EditDrawer, type Editing } from '../journal/EditDrawer';
import { ArrangePanel } from '../../../me/ui/arrange/ArrangePanel';
import { ProfileFields } from './ProfileFields';
import { ResumePaper } from './ResumePaper';
import { useResumeDraft } from './useResumeDraft';

/** Opens the print dialog with the file name set, for printing on paper. */
function printAs(name: string) {
  const before = document.title;
  document.title = name;
  window.addEventListener('afterprint', () => (document.title = before), { once: true });
  window.print();
}

/** I21: arrange the resume beside its live preview in the chosen template, then download the PDF made in the app. */
export function ResumeDocument({ data }: { data: TrackerData }) {
  const r = useResumeDraft();
  const [editing, setEditing] = useState<Editing<Profile>>(null);
  const [note, setNote] = useState('');
  const t = templateOf(r.template);
  const doc = resumeDoc(data.profile, data.roles, data.accomplishments, r.picked, r.lane, r.summary, r.layout);
  const name = fileName(data.profile.name, r.company);
  const flash = (text: string) => (setNote(text), window.setTimeout(() => setNote(''), 1800));
  const pdf = async () => {
    try {
      download(await resumePdf(doc, t), `${name}.pdf`);
      flash('Downloaded');
    } catch {
      flash('Could not make the PDF');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <TextInput aria-label="Company it is for" className="w-56" value={r.company} onChange={(e) => r.setCompany(e.target.value)} placeholder="Company it is for" />
        <Button variant="primary" onClick={pdf}>
          <Icon name="download" size={14} />
          Download PDF
        </Button>
        <Button onClick={() => printAs(name)}>
          <Icon name="printer" size={14} />
          Print
        </Button>
        <Button
          variant="ghost"
          onClick={async () => {
            await navigator.clipboard.writeText(docText(doc));
            flash('Copied');
          }}
        >
          <Icon name="note" size={14} />
          Copy as text
        </Button>
        {note && <span className="text-xs text-ink-3">{note}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented id="template" label="Template" value={r.template} options={TEMPLATES.map((x) => ({ value: x.id as TemplateId, label: x.name }))} onChange={r.setTemplate} />
        <span className="text-xs text-ink-4">{t.blurb}</span>
      </div>
      <p className="text-xs text-ink-4">
        The PDF is built in the app with real text, so applicant tracking systems can read it, and named {name}.pdf.{' '}
        {!data.profile.name && 'Add your name first (Header, in the panel).'}
        {!r.picked.length && ' No bullets picked yet: tick some in the Builder, or tailor to a job.'}
      </p>
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
          <ArrangePanel data={data} onEditDetails={() => setEditing({ item: data.profile, isNew: false })} />
        </div>
        <div className="overflow-x-auto rounded-l bg-fill p-4 sm:p-6">
          <ResumePaper doc={doc} template={t} sheet className="mx-auto max-w-none shadow-island" />
        </div>
      </div>
      {createPortal(<ResumePaper doc={doc} template={t} className="print-root hidden" />, document.body)}
      <EditDrawer editing={editing} noun="details" valid={() => true} onSave={(p) => apply(saveProfile({ ...p, name: p.name.trim() }))} onClose={() => setEditing(null)}>
        {(d, set) => <ProfileFields value={d} onChange={set} />}
      </EditDrawer>
    </div>
  );
}
