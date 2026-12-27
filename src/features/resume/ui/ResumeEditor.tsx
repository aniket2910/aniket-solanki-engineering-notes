import { useMemo, useState } from 'react';
import { Button } from '../../../design-system/Button';
import { Icon } from '../../../design-system/Icon';
import { Segmented } from '../../../design-system/Segmented';
import { download } from '../../../shared/lib/download';
import { useAutosave } from '../../../shared/lib/useAutosave';
import { saveResumePage } from '../../tracker/model/journal';
import { fileName, isAchievement } from '../../tracker/model/lanes';
import { bulletOf } from '../../tracker/model/resume';
import type { TrackerData } from '../../tracker/model/types';
import { useRestored } from '../../tracker/store/undo';
import { apply } from '../../tracker/store/useTracker';
import { UndoButtons } from '../../tracker/ui/layout/UndoButtons';
import { fillOnePage } from '../draw/fit';
import { resumePdf } from '../draw/toPdf';
import { awardLine } from '../model/fromMe';
import { plainText } from '../model/plainText';
import type { ResumePage } from '../model/types';
import { ContentPanel } from './ContentPanel';
import { LayoutPanel } from './LayoutPanel';
import { PagePreview } from './PagePreview';
import { useDrawn } from './useDrawn';

type Props = { id: string; name: string; initial: ResumePage; data: TrackerData; restores: number; onBack: () => void };

/** The one place to write, arrange and lay out a resume, beside the exact page. Saves as you type. */
export function ResumeEditor({ id, name, initial, data, restores, onBack }: Props) {
  const [page, setPage] = useState(initial);
  const [tab, setTab] = useState<'content' | 'layout'>('content');
  const [note, setNote] = useState('');
  const { drawn, font, failed } = useDrawn(page);
  useRestored(restores, () => setPage(initial));
  useAutosave(page, (p) => apply(saveResumePage(id, p)), restores);
  const saved = useMemo(
    () => ({ work: data.accomplishments.filter((a) => !isAchievement(a.kind)).map(bulletOf), lines: [...data.accomplishments.filter((a) => isAchievement(a.kind)).map(awardLine), ...data.profile.skills, ...data.profile.education] }),
    [data.accomplishments, data.profile],
  );
  const patch = (p: Partial<ResumePage>) => setPage((cur) => ({ ...cur, ...p }));
  const flash = (text: string) => (setNote(text), window.setTimeout(() => setNote(''), 3500));

  const pdf = () =>
    resumePdf(page).then(
      (blob) => (download(blob, `${fileName(page.name, name)}.pdf`), flash('Downloaded')),
      () => flash('Could not make the PDF'),
    );
  const fill = () => {
    if (!font) return;
    const style = fillOnePage(page, font);
    if (style) patch({ style });
    flash(style ? 'Fitted to one page' : 'Too much text for one page. Hide or shorten something.');
  };
  const copy = () => navigator.clipboard.writeText(plainText(page)).then(() => flash('Copied'), () => flash('Could not copy'));

  return (
    <div className="flex flex-col gap-5">
      <div className="sticky top-12 z-20 flex flex-wrap items-center gap-2 bg-bg py-3">
        <Button small variant="ghost" onClick={onBack}>
          All resumes
        </Button>
        <h2 className="mr-auto text-lg font-semibold text-ink">{name}</h2>
        <span role="status" className="text-xs text-ink-3">
          {note || (drawn && `${drawn.pages.length} ${drawn.pages.length === 1 ? 'page' : 'pages'}, last page ${Math.round(drawn.used * 100)}% full`)}
        </span>
        <UndoButtons />
        <Button small onClick={fill} disabled={!font}>
          Fill one page
        </Button>
        <Button small variant="ghost" onClick={copy}>
          Copy as text
        </Button>
        <Button small variant="primary" onClick={pdf}>
          <Icon name="download" size={13} />
          Download PDF
        </Button>
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[26rem_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Segmented id="r-tab" label="What to edit" value={tab} options={[{ value: 'content', label: 'Content' }, { value: 'layout', label: 'Layout' }]} onChange={setTab} />
          {tab === 'content' ? <ContentPanel page={page} saved={saved} onChange={patch} /> : <LayoutPanel look={page.style} onChange={(style) => patch({ style })} />}
        </div>
        <div className="rounded-lg bg-fill p-4 lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
          {drawn ? <PagePreview drawn={drawn} look={page.style} /> : <p className="text-sm text-ink-3">{failed ? 'The preview could not load. Reload the page.' : 'Loading the preview…'}</p>}
        </div>
      </div>
    </div>
  );
}
