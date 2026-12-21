import { Icon } from '../../../../design-system/Icon';
import type { Application } from '../../model/types';
import { ClampText } from './ClampText';

/** The job description at the top of the overview, folded to a few lines like an issue tracker's description. */
export function Description({ app, onEdit }: { app: Application; onEdit: () => void }) {
  const text = app.jdText.trim();
  return (
    <section className="flex flex-col gap-3">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-ink">Description</h2>
        {app.jdUrl && (
          <a href={app.jdUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm">
            Job post <Icon name="external" size={12} />
          </a>
        )}
      </header>
      {text ? (
        <ClampText text={text} lines={10} className="text-base leading-relaxed text-ink-2" />
      ) : (
        <button type="button" onClick={onEdit} className="cursor-pointer rounded-m border border-dashed border-line-strong px-4 py-6 text-left text-sm text-ink-3 hover:bg-fill">
          No job description yet. Paste it in so prep and research can use it.
        </button>
      )}
    </section>
  );
}
