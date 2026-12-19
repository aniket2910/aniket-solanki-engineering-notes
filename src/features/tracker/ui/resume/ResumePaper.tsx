import type { ReactNode } from 'react';
import { cx } from '../../../../shared/lib/cx';
import type { ResumeDoc } from '../../model/resumeDoc';

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-4 break-inside-avoid-page">
      <h2 className="mb-1.5 border-b border-neutral-400 pb-0.5 text-[11pt] font-bold tracking-wide text-black uppercase">{title}</h2>
      {children}
    </section>
  );
}

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="ml-4 list-disc space-y-0.5">
    {items.map((b, i) => (
      <li key={i}>{b}</li>
    ))}
  </ul>
);

/**
 * The resume as a plain, single-column page (Docs-like): standard headings, real text, no tables
 * or columns, so applicant tracking systems read it. Always black on white, in either theme.
 */
export function ResumePaper({ doc: d, className }: { doc: ResumeDoc; className?: string }) {
  return (
    <article aria-label="Resume" className={cx('bg-white font-sans text-[10pt] leading-snug text-neutral-900', className)}>
      <header className="text-center">
        <h1 className="text-[18pt] font-bold text-black">{d.name || 'Your name'}</h1>
        {d.contact.length > 0 && <p className="mt-0.5 text-[9.5pt]">{d.contact.join(' | ')}</p>}
      </header>
      {d.summary && (
        <Part title="Summary">
          <p>{d.summary}</p>
        </Part>
      )}
      {(d.roles.length > 0 || d.other.length > 0) && (
        <Part title="Experience">
          <div className="space-y-2.5">
            {d.roles.map((r) => (
              <div key={r.heading}>
                <p className="flex justify-between gap-4 font-semibold text-black">
                  <span>{r.heading}</span>
                  <span className="shrink-0 font-normal">{r.dates}</span>
                </p>
                <Bullets items={r.bullets} />
              </div>
            ))}
            {d.other.length > 0 && <Bullets items={d.other} />}
          </div>
        </Part>
      )}
      {d.skills.length > 0 && (
        <Part title="Skills">
          {d.skills.map((s) => (
            <p key={s}>{s}</p>
          ))}
        </Part>
      )}
      {d.education.length > 0 && (
        <Part title="Education">
          {d.education.map((s) => (
            <p key={s}>{s}</p>
          ))}
        </Part>
      )}
      {d.achievements.length > 0 && (
        <Part title="Achievements">
          <Bullets items={d.achievements} />
        </Part>
      )}
    </article>
  );
}
