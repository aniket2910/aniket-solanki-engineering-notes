import { IconButton } from '@/features/system-design/ui/Button';
import { Icon } from '@/design-system/Icon';
import { Divider, Island } from '@/features/system-design/ui/Island';
import type { WalkthroughApi } from '../hooks/useWalkthrough';
import { Meter } from '@/design-system/Meter';

/** Bottom caption bar: pick a request flow, then step through it like subtitles. */
export function WalkthroughBar({ walk, onOpenChecklist }: { walk: WalkthroughApi; onOpenChecklist?: () => void }) {
  if (!walk.flows.length && !onOpenChecklist) return null;

  if (!walk.flow) {
    return (
      <Island className="walkthrough">
        <span className="walkthrough__label">
          <Icon name="route" size={16} /> Trace a request
        </span>
        <div className="walkthrough__flows">
          {walk.flows.map((f) => (
            <button key={f.id} type="button" className="chip" onClick={() => walk.start(f.id)}>
              {f.name.replace(/^\d+\.\s*/, '')}
            </button>
          ))}
        </div>
        {onOpenChecklist && (
          <>
            <Divider />
            <button type="button" className="chip chip--strong" onClick={onOpenChecklist}>
              <Icon name="check" size={14} /> Design checklist
            </button>
          </>
        )}
      </Island>
    );
  }

  const current = walk.flow.steps[walk.step];
  return (
    <Island className="walkthrough walkthrough--playing" aria-live="polite">
      <IconButton icon="close" label="End walkthrough (Esc)" onClick={walk.stop} />
      <div className="walkthrough__body">
        <div className="walkthrough__meta">
          {walk.flow.name.replace(/^\d+\.\s*/, '')} · Step {walk.step + 1} of {walk.total}
        </div>
        <p className="walkthrough__text">{current?.text}</p>
        <Meter value={walk.step + 1} max={walk.total} label="Walkthrough progress" size="sm" className="mt-2" />
      </div>
      <IconButton icon="chevronLeft" label="Previous step (←)" onClick={walk.prev} disabled={walk.step === 0} />
      <IconButton icon="chevronRight" label="Next step (→)" onClick={walk.next} disabled={walk.step >= walk.total - 1} />
    </Island>
  );
}
