import { useState, type ReactNode } from 'react';
import { Button } from '../../../../design-system/Button';
import { cx } from '../../../../shared/lib/cx';
import { blankOffer, DECISION, offerTotal, payVerdict, setOffer, type PayVerdict } from '../../model/offer';
import type { Application, Target } from '../../model/types';
import { apply } from '../../store/useTracker';
import { Panel } from '../detail/Panel';
import { money, shortDate } from '../options';
import { OfferForm } from './OfferForm';

const TONE: Record<PayVerdict['tone'], string> = { good: 'bg-accent-soft text-accent', warn: 'bg-note text-note-ink', bad: 'bg-danger/12 text-danger' };

function Line({ label, children }: { label: string; children: ReactNode }) {
  if (!children) return null;
  return (
    <div className="flex justify-between gap-3 text-sm">
      <dt className="text-ink-4">{label}</dt>
      <dd className="text-right text-ink-2">{children}</dd>
    </div>
  );
}

/** I7: the offer and its figures, against the target's pay. Shown once an application reaches Offer. */
export function OfferPanel({ app, target }: { app: Application; target?: Target }) {
  const [editing, setEditing] = useState(false);
  const o = app.offer;
  if (app.status !== 'offer' && !o) return null;
  const save = (next: typeof o & object) => {
    apply(setOffer(app.id, next));
    setEditing(false);
  };

  if (editing || !o) {
    return (
      <Panel title="Offer">
        {editing ? (
          <OfferForm offer={o ?? blankOffer(target?.currency)} onSave={save} onCancel={() => setEditing(false)} />
        ) : (
          <>
            <p className="text-sm text-ink-3">Add the figures to compare this offer with your target and with other offers.</p>
            <Button variant="secondary" className="self-start" onClick={() => setEditing(true)}>
              Add the offer
            </Button>
          </>
        )}
      </Panel>
    );
  }

  const c = o.currency;
  const total = offerTotal(o);
  const verdict = payVerdict(o, target);
  return (
    <Panel title="Offer" aside={<Button variant="ghost" small onClick={() => setEditing(true)}>Edit</Button>}>
      <div>
        <p className="text-2xl font-semibold text-ink">{total ? money(total, c) : 'No figures yet'}</p>
        <p className="text-xs text-ink-4">{total ? 'a year in all' : 'Edit to add the base'} · {DECISION[o.decision]}</p>
      </div>
      {verdict && <p className={cx('rounded-m px-3 py-2 text-sm', TONE[verdict.tone])}>{verdict.text}</p>}
      <dl className="flex flex-col gap-1.5">
        <Line label="Base">{money(o.base, c)}</Line>
        <Line label="Bonus">{money(o.bonus, c)}</Line>
        <Line label="Stock a year">{money(o.stock, c)}</Line>
        <Line label="Joining bonus">{money(o.joining, c)}</Line>
        <Line label="Received">{shortDate(o.receivedOn)}</Line>
        <Line label="Reply by">{shortDate(o.deadline)}</Line>
        <Line label="Joining on">{shortDate(o.joinOn)}</Line>
      </dl>
      {o.notes && <p className="text-sm whitespace-pre-wrap text-ink-3">{o.notes}</p>}
    </Panel>
  );
}
