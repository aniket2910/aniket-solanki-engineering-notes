import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { ExperienceArranger } from '../../../me/ui/arrange/ExperienceArranger';
import { asBullets } from '../../model/resume';
import type { Accomplishment, TrackerData } from '../../model/types';
import { useResumeDraft } from './useResumeDraft';

/** The bullets you picked under their roles, in the order they will appear: drag to arrange. */
export function PickedList({ data, onSaveVersion }: { data: TrackerData; onSaveVersion: (text: string) => void }) {
  const r = useResumeDraft();
  const [copied, setCopied] = useState(false);
  const chosen = r.picked.map((id) => data.accomplishments.find((a) => a.id === id)).filter((a): a is Accomplishment => !!a);
  const text = asBullets(chosen);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <aside className="flex h-fit flex-col gap-3 rounded-l border border-line bg-surface p-5 shadow-s lg:sticky lg:top-20">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold text-ink">
          {chosen.length} bullet{chosen.length === 1 ? '' : 's'}, in resume order
        </h3>
        <p className="text-xs text-ink-4">Drag by the handle. Past a role, a bullet moves under it for this resume only.</p>
      </div>
      <ExperienceArranger data={data} compact />
      <div className="flex flex-wrap gap-2 pt-1">
        <Button variant="primary" small disabled={!chosen.length} onClick={copy}>
          <Icon name={copied ? 'check' : 'note'} size={13} />
          {copied ? 'Copied' : 'Copy bullets'}
        </Button>
        <Button small disabled={!chosen.length} onClick={() => onSaveVersion(text)}>
          Save as a version
        </Button>
      </div>
    </aside>
  );
}
