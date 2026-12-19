import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { checkBullet } from '../../model/lanes';
import { asBullets, bulletOf } from '../../model/resume';
import type { Accomplishment } from '../../model/types';
import { useResumeDraft } from './useResumeDraft';

/** The bullets you picked, in the order they will appear, with any rule a bullet breaks. */
export function PickedList({ accs, onSaveVersion }: { accs: Accomplishment[]; onSaveVersion: (text: string) => void }) {
  const r = useResumeDraft();
  const [copied, setCopied] = useState(false);
  const chosen = r.picked.map((id) => accs.find((a) => a.id === id)).filter((a): a is Accomplishment => !!a);
  const text = asBullets(chosen);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <aside className="flex h-fit flex-col gap-4 rounded-l border border-line bg-surface p-5 shadow-s lg:sticky lg:top-20">
      <h3 className="text-sm font-semibold text-ink">
        {chosen.length} bullet{chosen.length === 1 ? '' : 's'}, in order
      </h3>
      {chosen.length ? (
        <ol className="flex flex-col gap-2.5">
          {chosen.map((a, i) => {
            const problems = checkBullet(bulletOf(a));
            return (
              <li key={a.id} className="flex gap-2 text-sm">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-ink-2">{bulletOf(a)}</span>
                  {problems.length > 0 && <span className="text-xs text-viz-2">{problems[0]}</span>}
                </span>
                <span className="flex shrink-0 flex-col">
                  <IconButton icon="chevronUp" label="Move up" small disabled={i === 0} onClick={() => r.move(a.id, -1)} />
                  <IconButton icon="chevronDown" label="Move down" small disabled={i === chosen.length - 1} onClick={() => r.move(a.id, 1)} />
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-sm text-ink-4">Tick bullets on the left, or tailor to a job. They appear here in resume order.</p>
      )}
      <div className="flex flex-wrap gap-2">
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
