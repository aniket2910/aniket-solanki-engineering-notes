import { Link } from 'react-router-dom';

type Target = { to: string; label: string } | undefined;

/** Previous and next page at the foot of a note. */
export function Pager({ prev, next }: { prev: Target; next: Target }) {
  const cls = 'max-w-[48%] rounded-m px-3 py-2 text-sm text-ink-3 no-underline transition-colors hover:bg-fill hover:text-ink';
  return (
    <nav className="flex justify-between gap-4 border-t border-line pt-6">
      {prev ? <Link to={prev.to} className={cls}>← {prev.label}</Link> : <span />}
      {next ? <Link to={next.to} className={`${cls} text-right`}>{next.label} →</Link> : <span />}
    </nav>
  );
}
