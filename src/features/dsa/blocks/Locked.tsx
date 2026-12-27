import { Button } from '../../../design-system/Button';
import { Icon } from '../../../design-system/Icon';

/** Stands in for the solution in Practice mode. */
export function Locked({ onReveal }: { onReveal: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed border-line-strong p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3">
        <Icon name="lock" size={18} className="mt-0.5 shrink-0 text-ink-3" />
        <div>
          <p className="font-medium text-ink">Solution, complexity and the interview answer are hidden</p>
          <p className="text-sm text-ink-3">Try it in the editor first. Revealing marks this problem as peeked.</p>
        </div>
      </div>
      <Button variant="primary" onClick={onReveal}>
        Reveal answer
      </Button>
    </div>
  );
}
