import { Link } from 'react-router-dom';

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="self-start text-sm text-ink-3 no-underline transition-colors hover:text-ink">
      ← {label}
    </Link>
  );
}
