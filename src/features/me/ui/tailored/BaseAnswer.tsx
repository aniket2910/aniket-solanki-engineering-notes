import { Link } from 'react-router-dom';
import { Icon } from '../../../../design-system/Icon';
import { Markdown } from '../../../system-design/docs/Markdown';
import type { Answer } from '../../../tracker/model/journalTypes';
import { mePath } from '../../paths';

/** Under a tailored answer: the generic answer it adapts, folded away until you want to compare. */
export function BaseAnswer({ base }: { base?: Answer }) {
  if (!base) {
    return <p className="mt-4 text-xs text-ink-4">Only for this company: there's no generic answer to the same question in Me.</p>;
  }
  return (
    <details className="group mt-4 rounded-lg border border-line px-4 py-3">
      <summary className="flex cursor-pointer list-none items-center gap-1 text-sm text-ink-3">
        <Icon name="chevronRight" size={12} className="transition-transform group-open:rotate-90" />
        Your generic version, from Me
      </summary>
      <div className="mt-3 flex flex-col gap-3">
        <Markdown>{base.answer}</Markdown>
        <Link className="text-sm" to={mePath.answers}>
          Edit it in Me → Answers
        </Link>
      </div>
    </details>
  );
}
