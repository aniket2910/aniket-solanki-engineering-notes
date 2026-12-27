import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { TextArea, TextInput } from '../../../../design-system/form/Field';
import { useAi, useAiTask } from '../../../ai/useAi';
import { LANES } from '../../model/lanes';
import { bulletsFor, type Tailor } from '../../model/tailor';
import type { Accomplishment, Profile } from '../../model/types';
import { AiStatus } from '../ai/AiStatus';
import { TailorResult } from './TailorResult';
import { useResumeDraft } from './useResumeDraft';

const READ = { page: 'Read from the posting page.', pasted: 'Read from the text you pasted.', web: 'The page could not be read here, so the model looked it up.', none: 'No posting given.' };
const UNREAD = 'The page could not be read here (it may need a sign-in), and this provider cannot browse: paste the posting\'s text for a real match.';

/** I20: paste the job link (or arrive from a Job Scout card); the assistant picks and orders your bullets for it, shows the gaps, and you approve. */
export function TailorPanel({ accs, profile }: { accs: Accomplishment[]; profile: Profile }) {
  const { on, config } = useAi();
  const r = useResumeDraft();
  const { run, busy, error } = useAiTask<Tailor>();
  const [url, setUrl] = useState(r.job?.url ?? '');
  const [jd, setJd] = useState('');
  const [paste, setPaste] = useState(false);
  if (!on) return null;

  const go = async () => {
    const { lines, refs } = bulletsFor(accs);
    const summaries = Object.entries(profile.summaries).map(([l, s]) => `${LANES[l as keyof typeof LANES]}: ${s}`).join('\n');
    const result = await run('tailor', { jdUrl: url.trim(), jdText: jd.trim(), jdBoard: url.trim() === r.job?.url ? (r.job.board ?? '') : '', bullets: lines, refs, summaries });
    if (result) r.setTailor(result);
  };

  return (
    <section aria-label="Tailor to a job" className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-s">
      <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
        <Icon name="spark" size={15} className="text-accent" />
        Tailor to a job
      </h3>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void go();
        }}
      >
        <TextInput type="url" aria-label="Job link" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste the job link" disabled={busy} />
        <Button type="submit" variant="primary" className="shrink-0" disabled={busy || (!url.trim() && !jd.trim())}>
          Tailor
        </Button>
      </form>
      {paste ? (
        <TextArea aria-label="Job description text" className="min-h-28" value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the posting's text (for pages that need a sign-in)" />
      ) : (
        <button type="button" onClick={() => setPaste(true)} className="w-fit cursor-pointer text-xs text-ink-4 hover:text-ink">
          Or paste the posting's text
        </button>
      )}
      <AiStatus busy={busy} error={error} working="Reading the posting and your bullets…" />
      {r.tailor && !busy && (
        <>
          <p className="text-xs text-ink-4">{r.tailor.read === 'web' && !config?.web ? UNREAD : READ[r.tailor.read]}</p>
          <TailorResult t={r.tailor} accs={accs} approved={r.approved} onApprove={r.approve} onDiscard={() => r.setTailor(undefined)} />
        </>
      )}
    </section>
  );
}
