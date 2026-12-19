import { Badge } from '../../design-system/Badge';
import type { PageStatus } from './status';

const TONE = { due: 'note', revised: 'accent', solved: 'neutral', new: 'neutral' } as const;

export function StatusDot({ status }: { status: PageStatus }) {
  if (!status.label) return null;
  return (
    <Badge dot tone={TONE[status.key]}>
      {status.label}
    </Badge>
  );
}
