import { useState } from 'react';
import { Badge } from '../../../design-system/Badge';
import { Button } from '../../../design-system/Button';
import { Icon } from '../../../design-system/Icon';
import { STATUS } from '../../tracker/model/status';
import { FitBadge } from '../../tracker/ui/Badges';
import { shortDate } from '../../tracker/ui/options';
import { ageOf, agoText, daysOld } from '../model/age';
import type { Assessed } from '../model/assess';
import { REASONS } from '../model/learn';
import { TYPE_LABEL } from '../model/view';
import { LeadActions, type LeadHandlers } from './LeadActions';
import { LeadChecks } from './LeadChecks';
import { LeadFacts } from './LeadFacts';

type Props = { row: Assessed; fresh: boolean; on: LeadHandlers; compared: boolean; canCompare: boolean; onCompare: () => void };

/** One opening. Pay, rating, fit and company type are on the card, so the list can be judged without opening anything. */
export function LeadCard({ row, fresh, on, compared, canCompare, onCompare }: Props) {
  const { lead: l, fit, checks, applied } = row;
  const days = daysOld(l);
  const isFresh = ageOf(l) === 'fresh';
  const [open, setOpen] = useState(false);
  return (
    <article className="flex h-full flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-s">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink">{l.company}</h3>
          <p className="text-sm text-ink-3">{l.role}</p>
        </div>
        <FitBadge fit={fit} />
      </header>
      <LeadFacts row={row} />
      <div className="flex flex-wrap gap-1.5">
        {l.closedOn && (
          <Badge dot tone="danger">
            Closed, found gone on {shortDate(l.closedOn)}
          </Badge>
        )}
        {!l.closedOn && (
          <Badge dot={isFresh} tone={isFresh ? 'accent' : 'faint'}>
            {days === undefined ? 'Posting date not known' : `${isFresh ? 'Fresh: posted' : 'Posted'} ${agoText(days)}`}
          </Badge>
        )}
        {l.hiddenFor && <Badge>Hidden: {REASONS[l.hiddenFor].toLowerCase()}</Badge>}
        {fresh && !l.closedOn && <Badge tone="note">Just found</Badge>}
        <Badge>{l.companyType ? TYPE_LABEL[l.companyType] : 'Company type not known'}</Badge>
        {l.stability && (
          <Badge dot tone={l.stability === 'steady' ? 'accent' : 'warn'} title={l.stabilityNote}>
            {l.stability === 'steady' ? 'Looks stable' : 'Check stability'}
          </Badge>
        )}
        {applied && (
          <Badge tone="info" title={applied.role}>
            You applied here: {STATUS[applied.status].label.toLowerCase()}
          </Badge>
        )}
      </div>
      {l.why && <p className="text-sm text-ink-2">{l.why}</p>}
      {l.concern && (
        <p className="text-sm text-ink-3">
          <span className="font-medium text-viz-2">Watch out: </span>
          {l.concern}
        </p>
      )}
      {open && <LeadChecks row={row} />}
      <footer className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <a href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-accent no-underline hover:underline">
          Open posting
          <Icon name="external" size={13} />
        </a>
        <span className="text-xs text-ink-4">{[l.source && `On ${l.source}`, l.postedOn && `Posted ${shortDate(l.postedOn)}`, l.closedOn ? 'now closed' : l.link === 'live' ? `open on ${shortDate(l.seenOn)}` : 'check that it is still open'].filter(Boolean).join(', ')}</span>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-ink-3 has-disabled:cursor-default has-disabled:opacity-50">
          <input type="checkbox" checked={compared} disabled={!canCompare} onChange={onCompare} className="size-3.5 cursor-pointer accent-accent" />
          Compare
        </label>
        <div className="ml-auto flex flex-wrap justify-end gap-1">
          {checks.length > 0 && (
            <Button variant="ghost" small aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? 'Less' : 'Details'}
            </Button>
          )}
          <LeadActions lead={l} on={on} />
        </div>
      </footer>
    </article>
  );
}
