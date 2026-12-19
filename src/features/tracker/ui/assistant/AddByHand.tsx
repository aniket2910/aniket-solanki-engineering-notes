import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { useAi } from '../../../ai/useAi';

/**
 * With the assistant on, adding is something you say, so the form is a quiet fallback.
 * Without AI it stays the main way in.
 */
export function AddByHand({ what, onClick }: { what: string; onClick: () => void }) {
  const { on } = useAi();
  if (on)
    return (
      <Button variant="ghost" small onClick={onClick}>
        Add {what.toLowerCase()} by hand
      </Button>
    );
  return (
    <Button variant="primary" onClick={onClick}>
      <Icon name="plus" size={15} />
      {what}
    </Button>
  );
}
