// The small pieces of the resume page, styled per template: section, bold lead, bullets, role.

import type { ReactNode } from 'react';
import { datesOf, roleText, type Parts } from '../../../me/model/resumeText';
import type { ResumeTemplate, TemplateId } from '../../../me/model/templates';
import { cx } from '../../../../shared/lib/cx';
import type { ResumeDoc } from '../../model/resumeDoc';

// Tailwind needs whole class names, so each template size and sheet maps to a fixed class.
export const PT: Record<number, string> = {
  9: 'text-[9pt]',
  9.5: 'text-[9.5pt]',
  10: 'text-[10pt]',
  10.5: 'text-[10.5pt]',
  11: 'text-[11pt]',
  12: 'text-[12pt]',
  16: 'text-[16pt]',
  18: 'text-[18pt]',
};
/** The page's font, set on headings too so the app's heading font does not win. */
export const FONT = { sans: 'font-sans', serif: "font-['Times_New_Roman',Times,serif]" } as const;
export const SHEET: Record<TemplateId, string> = {
  classic: 'w-[210mm] min-h-[297mm] p-[14mm]',
  compact: 'w-[210mm] min-h-[297mm] p-[14mm]',
  traditional: 'w-[8.5in] min-h-[11in] px-[0.2in] py-[0.5in]',
};

export function Part({ title, t, children }: { title: string; t: ResumeTemplate; children: ReactNode }) {
  const ruled = t.heading === 'rule' && (t.font === 'serif' ? 'border-b border-black' : 'border-b border-neutral-400 pb-0.5');
  return (
    <section className={cx('break-inside-avoid-page', t.font === 'serif' ? 'mt-2.5' : 'mt-3')}>
      <h2 className={cx('mb-0.5 font-bold text-black uppercase', FONT[t.font], t.font === 'sans' && 'tracking-wide', PT[t.size.heading], ruled)}>{title}</h2>
      {children}
    </section>
  );
}

export const Lead = ({ p }: { p: Parts }) => (
  <>
    {p.lead && <b className="text-black">{p.lead}</b>}
    {p.rest}
  </>
);

export const Bullets = ({ items }: { items: ReactNode[] }) => (
  <ul className="ml-[18pt] list-disc space-y-0.5 marker:text-black">
    {items.map((b, i) => (
      <li key={i}>{b}</li>
    ))}
  </ul>
);

export function Role({ r, t }: { r: ResumeDoc['roles'][number]; t: ResumeTemplate }) {
  return (
    <div>
      {t.roleLine === 'split' ? (
        <p className="flex justify-between gap-4 font-semibold text-black">
          <span>{roleText(r, t)}</span>
          <span className="shrink-0 font-normal">{datesOf(r.start, r.end, t)}</span>
        </p>
      ) : (
        <p className="font-bold text-black">{roleText(r, t)}</p>
      )}
      <Bullets items={r.bullets} />
    </div>
  );
}
