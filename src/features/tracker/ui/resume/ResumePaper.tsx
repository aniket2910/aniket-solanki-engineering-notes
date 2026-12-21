import { achievementParts, educationParts, skillParts } from '../../../me/model/resumeText';
import { TEMPLATES, type ResumeTemplate } from '../../../me/model/templates';
import { cx } from '../../../../shared/lib/cx';
import type { ResumeDoc } from '../../model/resumeDoc';
import { Bullets, FONT, Lead, Part, PT, Role, SHEET } from './PaperParts';

/**
 * The resume as a plain, single-column page that follows the chosen template, the same one the
 * PDF uses: standard headings, real text, no tables or columns. Always black on white.
 * `sheet` sizes it as the template's paper with its margins, for the on-screen preview.
 */
export function ResumePaper({
  doc: d,
  template: t = TEMPLATES[0],
  sheet,
  className,
}: {
  doc: ResumeDoc;
  template?: ResumeTemplate;
  sheet?: boolean;
  className?: string;
}) {
  const link = t.links === 'blue' ? 'text-[#1155cc] underline' : 'text-neutral-900 underline decoration-neutral-400';
  return (
    <article
      aria-label="Resume"
      className={cx(
        'bg-white leading-[1.15] text-neutral-900',
        FONT[t.font],
        t.justify && 'text-justify',
        PT[t.size.body],
        sheet && SHEET[t.id],
        className,
      )}
    >
      <header className={cx(t.align === 'center' ? 'text-center' : 'text-left', t.headerRule && 'border-b border-black pb-px')}>
        <h1 className={cx('font-bold text-black', FONT[t.font], t.nameUpper && 'uppercase', PT[t.size.name])}>{d.name || 'Your name'}</h1>
        {d.contact.length > 0 && (
          <p className={PT[t.size.contact]}>
            {d.contact.map((c, i) => (
              <span key={`${c.text}-${i}`}>
                {i > 0 && ' | '}
                {c.href ? (
                  <a href={c.href} target="_blank" rel="noreferrer" className={link}>
                    {c.text}
                  </a>
                ) : (
                  c.text
                )}
              </span>
            ))}
          </p>
        )}
      </header>
      {d.summary && (
        <Part title={t.summaryTitle} t={t}>
          <p>{d.summary}</p>
        </Part>
      )}
      {(d.roles.length > 0 || d.other.length > 0) && (
        <Part title="Experience" t={t}>
          <div className={t.font === 'serif' ? 'space-y-1.5' : 'space-y-2'}>
            {d.roles.map((r) => (
              <Role key={r.heading} r={r} t={t} />
            ))}
            {d.other.length > 0 && <Bullets items={d.other} />}
          </div>
        </Part>
      )}
      {d.skills.length > 0 && (
        <Part title="Skills" t={t}>
          {d.skills.map((line) => {
            const { label, items } = skillParts(line);
            return (
              <p key={line}>
                <Lead p={{ lead: label ? `${label}: ` : '', rest: items }} />
              </p>
            );
          })}
        </Part>
      )}
      {d.education.length > 0 && (
        <Part title="Education" t={t}>
          {t.leadBold ? (
            <Bullets
              items={d.education.map((e) => (
                <Lead key={e} p={educationParts(e, t)} />
              ))}
            />
          ) : (
            d.education.map((s) => <p key={s}>{s}</p>)
          )}
        </Part>
      )}
      {d.achievements.length > 0 && (
        <Part title="Achievements" t={t}>
          <Bullets
            items={d.achievements.map((a) => (
              <Lead key={a} p={achievementParts(a, t)} />
            ))}
          />
        </Part>
      )}
    </article>
  );
}
