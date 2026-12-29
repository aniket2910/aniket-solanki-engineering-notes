import { Link } from 'react-router-dom';
import { cx } from '@/shared/lib/cx';
import { crumbsOf, nextLevel } from './path';
import { PathMenu } from './PathMenu';
import { tree } from './tree';

/** Where you are, from the main page down. Each name is a link, and its arrow lists the pages beside it. */
export default function PathBar({ path }: { path: string }) {
  const crumbs = crumbsOf(path, tree);
  const next = nextLevel(crumbs);
  return (
    <nav aria-label="Breadcrumb" className="h-full">
      <ol className="flex h-full items-center gap-1 text-sm">
        {crumbs.map(({ node, siblings, current }, i) => (
          <li key={node.label} className={cx('flex items-center gap-1', i > 0 && 'min-w-0')}>
            {i > 0 && <span aria-hidden className="text-ink-4">/</span>}
            {node.to && !current ? (
              <Link to={node.to} className="truncate rounded-sm px-1 text-ink-3 no-underline transition-colors hover:text-ink">
                {node.label}
              </Link>
            ) : (
              <span aria-current="page" className="truncate px-1 font-medium text-ink">
                {node.label}
              </span>
            )}
            {siblings.length > 1 && <PathMenu key={path} label={`Pages beside ${node.label}`} nodes={siblings} active={node.to} />}
          </li>
        ))}
        {next.length > 0 && (
          <li className="flex shrink-0 items-center gap-1">
            <span aria-hidden className="text-ink-4">/</span>
            <PathMenu key={path} label={`Pages in ${crumbs.at(-1)!.node.label}`} nodes={next} text="Go to" />
          </li>
        )}
      </ol>
    </nav>
  );
}
