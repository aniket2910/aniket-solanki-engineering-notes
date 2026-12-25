import { useState } from 'react';
import { TextInput } from '../../../design-system/form/Field';
import { DEFAULT_TIME, TIME } from '../model/daily';
import { setDaily } from '../model/edits';
import type { Daily } from '../model/types';
import { scoutDoc } from '../store/useScout';

const canNotify = () => 'Notification' in window && Notification.permission === 'granted';

/** Turn the daily run on, pick its time, and allow the notification that comes with it. */
export function DailySetting({ daily, web }: { daily: Daily | null; web: boolean }) {
  const [allowed, setAllowed] = useState(canNotify);

  const toggle = async (on: boolean) => {
    scoutDoc.update(setDaily(on ? { at: DEFAULT_TIME, lastOn: '' } : null));
    if (!on || !('Notification' in window)) return;
    await Notification.requestPermission();
    setAllowed(canNotify());
  };

  return (
    <div className="flex flex-col gap-1.5 border-t border-line pt-4">
      <div className="flex flex-wrap items-center gap-3 text-sm text-ink-2">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={!!daily} onChange={(e) => void toggle(e.target.checked)} className="size-4 cursor-pointer accent-accent" />
          Run every day at
        </label>
        <TextInput
          type="time"
          aria-label="Time of the daily run"
          compact
          className="w-auto"
          disabled={!daily}
          value={daily?.at ?? DEFAULT_TIME}
          onChange={(e) => daily && TIME.test(e.target.value) && scoutDoc.update(setDaily({ ...daily, at: e.target.value }))}
        />
      </div>
      {daily && (
        <p className="text-xs text-ink-4">
          It runs while the app is open. If the app is closed at that time, it runs when you next open it that day.
          {web && ' Each run uses some of your Claude plan.'}
          {' New jobs are announced inside the app, on any page.'}
          {allowed && ' You also get a system notification if your computer allows them for this app.'}
        </p>
      )}
    </div>
  );
}
