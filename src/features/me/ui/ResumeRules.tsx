import { RULES } from '../model/resumeRules';

/** The seven rules every bullet is checked against, as a quick reference beside the builder. */
export function ResumeRules() {
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <p className="text-sm text-ink-3">
        The builder flags a bullet that breaks one of these: no number, too long, a dash, a weak opener, "I" or "we", or symbols an applicant tracking system may garble.
      </p>
      <ol className="flex flex-col gap-3">
        {RULES.map((r, i) => (
          <li key={r.title} className="flex gap-3 rounded-m border border-line bg-surface px-4 py-3">
            <span className="font-mono text-xs text-ink-4">{String(i + 1).padStart(2, '0')}</span>
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-ink">{r.title}</span>
              <span className="text-sm text-ink-3">{r.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
