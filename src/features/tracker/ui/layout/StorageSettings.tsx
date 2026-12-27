import { useRef, useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { NumberInput } from '../../../../design-system/form/Field';
import { resetAll, setGhostDays } from '../../model/edits';
import { exportTracker, importTracker } from '../../store/backup';
import { apply, useTracker } from '../../store/useTracker';

/** Where the tracker is saved, a backup file in and out, and when a quiet application counts as ghosted. */
export function StorageSettings() {
  const state = useTracker();
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const { applications, targets, ghostAfterDays } = state.data;

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!window.confirm('Replace everything in the tracker with this backup?')) return;
    setMessage(await importTracker(file));
  };

  const startOver = () => {
    if (window.confirm('Delete every target and application in the tracker? Export a backup first if you might want them back.')) apply(resetAll(), 'Started over');
  };

  if (state.phase === 'error') return <span className="max-w-sm text-sm text-ink-3">{state.message}</span>;
  if (state.phase !== 'ready') return <span className="text-sm text-ink-4">Loading…</span>;
  return (
    <div className="flex flex-col items-start gap-3 sm:items-end">
      <p className="text-sm text-ink-2">
        {state.where} · {applications.length} applications, {targets.length} targets
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" onClick={exportTracker}>
          Export backup
        </Button>
        <Button variant="ghost" onClick={() => input.current?.click()}>
          Import backup
        </Button>
        <Button variant="danger" onClick={startOver}>
          Start over
        </Button>
        <input ref={input} type="file" accept="application/json" hidden onChange={(e) => upload(e.target.files?.[0])} />
      </div>
      <label className="flex items-center gap-2 text-sm text-ink-3">
        Flag as maybe ghosted after
        <NumberInput aria-label="Days before ghosted" value={ghostAfterDays} min={1} max={365} onChange={(d) => d && apply(setGhostDays(d))} compact className="w-20" />
        days
      </label>
      {message && <span className="text-xs text-ink-3">{message}</span>}
    </div>
  );
}
