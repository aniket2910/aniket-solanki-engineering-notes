import { Link } from 'react-router-dom';
import type { Answer } from '../../../tracker/model/journalTypes';
import type { Application } from '../../../tracker/model/types';
import { trackPath } from '../../../tracker/paths';

type Props = { tailored: Answer[]; applications: Application[] };

/** Under a generic answer in Me: the companies you tailored it for, each linking to that version. */
export function TailoredLinks({ tailored, applications }: Props) {
  const apps = tailored.map((t) => applications.find((a) => a.id === t.applicationId)).filter((a): a is Application => !!a);
  if (!apps.length) return null;
  return (
    <p className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ink-4">
      Company versions:
      {apps.map((a) => (
        <Link key={a.id} className="rounded-full border border-line px-2 py-0.5 text-ink-3 hover:text-ink" to={`${trackPath.app(a.id)}?tab=answers`}>
          {a.company} →
        </Link>
      ))}
    </p>
  );
}
