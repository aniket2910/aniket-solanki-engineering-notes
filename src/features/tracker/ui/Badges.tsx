import { Badge, type BadgeTone } from '../../../design-system/Badge';
import { FIT_LABEL } from '../model/fit';
import { STATUS, statusText } from '../model/status';
import type { Application, Fit } from '../model/types';

/** The stage of an application, with the same colour on the board, the list and the detail page. */
export function StatusBadge({ app }: { app: Application }) {
  return (
    <Badge dot tone={STATUS[app.status].tone}>
      {statusText(app)}
    </Badge>
  );
}

const FIT_TONE: Record<Fit, BadgeTone> = { strong: 'accent', borderline: 'warn', below: 'danger' };

export function FitBadge({ fit, overridden }: { fit?: Fit; overridden?: boolean }) {
  if (!fit) return null;
  return (
    <Badge dot tone={FIT_TONE[fit]} title={overridden ? 'Set by hand' : 'Worked out from your target'}>
      {FIT_LABEL[fit]}
      {overridden && <span className="opacity-60">·&nbsp;set</span>}
    </Badge>
  );
}

export function GhostHint() {
  return (
    <Badge dot tone="faint" title="No reply for a while. Mark it ghosted if it has gone quiet.">
      No reply yet
    </Badge>
  );
}
