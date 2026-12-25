import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../design-system/Button';
import { trackPath } from '../../tracker/paths';
import { REASONS } from '../model/learn';
import type { HideReason, Lead } from '../model/types';

export type LeadHandlers = {
  onSave: (l: Lead) => void;
  onHide: (l: Lead, why?: HideReason) => void;
  onRestore: (l: Lead) => void;
  onTailor: (l: Lead) => void;
};

/** What you can do with a job. Hide asks why, so the next search can do better; the reason is optional. */
export function LeadActions({ lead: l, on }: { lead: Lead; on: LeadHandlers }) {
  const [asking, setAsking] = useState(false);

  if (asking)
    return (
      <div role="group" aria-label={`Why hide ${l.role} at ${l.company}?`} className="flex w-full flex-col gap-2">
        <p className="text-xs text-ink-3">Why hide it? Job Scout learns from the reason.</p>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(REASONS) as HideReason[]).map((why) => (
            <Button key={why} small onClick={() => on.onHide(l, why)}>
              {REASONS[why]}
            </Button>
          ))}
          <Button small variant="ghost" onClick={() => on.onHide(l)}>
            Just hide it
          </Button>
          <Button small variant="ghost" onClick={() => setAsking(false)}>
            Cancel
          </Button>
        </div>
      </div>
    );

  if (l.status === 'hidden')
    return (
      <Button small onClick={() => on.onRestore(l)}>
        Show again
      </Button>
    );

  return (
    <>
      {l.status !== 'saved' && (
        <Button variant="ghost" small onClick={() => setAsking(true)}>
          Hide
        </Button>
      )}
      {!l.closedOn && (
        <Button variant="ghost" small onClick={() => on.onTailor(l)}>
          Tailor resume
        </Button>
      )}
      {l.status === 'saved' && l.appId ? (
        <Link to={trackPath.app(l.appId)} className="px-3 py-1 text-xs font-medium text-accent">
          See on board
        </Link>
      ) : (
        <Button small onClick={() => on.onSave(l)}>
          Add to board
        </Button>
      )}
    </>
  );
}
