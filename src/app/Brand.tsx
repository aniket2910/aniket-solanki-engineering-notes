import { Link } from 'react-router-dom';

/** Wordmark: an open notebook. */
export function Brand() {
  return (
    <Link to="/" aria-label="Engineering Notes, home" className="inline-flex items-center gap-2 justify-self-start text-[15px] font-semibold text-ink no-underline">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" strokeLinejoin="round" />
        <path d="M9 9h5M9 13h5" strokeLinecap="round" />
      </svg>
      <span className="hidden font-display sm:inline">Engineering Notes</span>
    </Link>
  );
}
