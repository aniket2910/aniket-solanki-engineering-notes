import { Link } from 'react-router-dom';
import { DECISION, offersOf, payVerdict } from '../../model/offer';
import type { Application, Target } from '../../model/types';
import { trackPath } from '../../paths';
import { Panel } from '../detail/Panel';
import { money, shortDate } from '../options';

const TONE = { good: 'text-accent', warn: 'text-note-ink', bad: 'text-danger' } as const;

/** I7: every offer this year side by side, best total first, each against its target's pay. */
export function OffersPanel({ apps, targets }: { apps: Application[]; targets: Target[] }) {
  const offers = offersOf(apps);
  if (!offers.length) return null;
  return (
    <Panel title="Offers">
      <ul className="flex flex-col divide-y divide-line">
        {offers.map(({ app, offer, total }) => {
          const verdict = payVerdict(offer, targets.find((t) => t.id === app.targetId));
          return (
            <li key={app.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <Link to={trackPath.app(app.id)} className="font-medium text-ink no-underline hover:underline">
                  {app.company}
                </Link>
                <p className="text-xs text-ink-4">
                  {DECISION[offer.decision]}
                  {offer.deadline && offer.decision !== 'accepted' && offer.decision !== 'declined' && ` · reply by ${shortDate(offer.deadline)}`}
                  {verdict && <span className={TONE[verdict.tone]}> · {verdict.text}</span>}
                </p>
              </div>
              <p className="text-sm font-semibold text-ink tabular-nums">
                {total ? money(total, offer.currency) : 'No figures'}
                {offer.joining ? <span className="font-normal text-ink-4"> + {money(offer.joining, offer.currency)} joining</span> : null}
              </p>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
