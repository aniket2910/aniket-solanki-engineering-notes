import { Link } from 'react-router-dom';
import { IconButton } from '../../../design-system/IconButton';
import { trackPath } from '../../tracker/paths';

/** What the daily run found, in the corner of any page until you open it or close it. */
export function NewJobs({ title, body, onClose }: { title: string; body: string; onClose: () => void }) {
  return (
    <div role="status" className="fixed right-5 bottom-5 z-30 flex max-w-sm items-start gap-3 rounded-2xl border border-line-strong bg-surface p-4 shadow-lg">
      <div className="flex flex-col gap-1 text-sm">
        <p className="font-medium text-ink">{title}</p>
        <p className="text-ink-3">{body}</p>
        <Link to={trackPath.scout} onClick={onClose} className="mt-1 w-fit text-accent hover:underline">
          See the jobs
        </Link>
      </div>
      <IconButton icon="close" label="Close" onClick={onClose} />
    </div>
  );
}
