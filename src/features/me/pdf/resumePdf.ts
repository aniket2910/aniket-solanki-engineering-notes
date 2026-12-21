// The resume as a PDF, built in the app: no server and no AI. It follows the same template as the
// on-screen preview, with real (selectable, ATS-readable) text and clickable links.

import type { ResumeDoc } from '../../tracker/model/resumeDoc';
import { achievementParts, datesOf, educationParts, roleText, skillParts } from '../model/resumeText';
import type { ResumeTemplate } from '../model/templates';
import { pen, type Run } from './pen';

type Pen = ReturnType<typeof pen>;
const BLUE: [number, number, number] = [17, 85, 204];
const runsOf = (p: { lead: string; rest: string }): Run[] => [...(p.lead ? [{ text: p.lead, bold: true }] : []), { text: p.rest }];

function heading(p: Pen, title: string, t: ResumeTemplate) {
  p.gap(9);
  p.text(title.toUpperCase(), { size: t.size.heading, bold: true });
  if (t.heading === 'rule') (p.gap(0.5), p.rule());
  p.gap(t.font === 'serif' ? 3 : 4);
}

function experience(p: Pen, d: ResumeDoc, t: ResumeTemplate) {
  const body = { size: t.size.body };
  d.roles.forEach((r, i) => {
    if (i) p.gap(t.font === 'serif' ? 6 : 5);
    if (t.roleLine === 'split') p.split(roleText(r, t), datesOf(r.start, r.end, t), body);
    else p.text(roleText(r, t), { ...body, bold: true });
    p.gap(1);
    r.bullets.forEach((b) => p.bullet(b, body));
  });
  if (d.other.length) (p.gap(4), d.other.forEach((b) => p.bullet(b, body)));
}

function skills(p: Pen, d: ResumeDoc, t: ResumeTemplate) {
  d.skills.forEach((line) => {
    const { label, items } = skillParts(line);
    const lead = label ? `${label}: ` : '';
    const hang = t.skillsHang && lead ? p.width(lead, { size: t.size.body, bold: true }) : 0;
    p.runs([...(lead ? [{ text: lead, bold: true }] : []), { text: items }], t.size.body, 0, hang);
  });
}

/** Draws the document and returns it as a PDF file. jsPDF loads only when this runs. */
export async function resumePdf(d: ResumeDoc, t: ResumeTemplate): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: t.page });
  doc.setProperties({ title: `${d.name} Resume`, author: d.name });
  const p = pen(doc, {
    margin: t.margin,
    font: t.font === 'serif' ? 'times' : 'helvetica',
    justify: t.justify,
    link: t.links === 'blue' ? BLUE : [0, 0, 0],
  });
  const body = { size: t.size.body };
  const center = t.align === 'center';

  const name = d.name || 'Your name';
  p.text(t.nameUpper ? name.toUpperCase() : name, { size: t.size.name, bold: true }, center);
  if (d.contact.length) p.row(d.contact, { size: t.size.contact }, center);
  if (t.headerRule) (p.gap(1), p.rule());
  if (d.summary) (heading(p, t.summaryTitle, t), p.text(d.summary, body));
  if (d.roles.length || d.other.length) (heading(p, 'Experience', t), experience(p, d, t));
  if (d.skills.length) (heading(p, 'Skills', t), skills(p, d, t));
  if (d.education.length) {
    heading(p, 'Education', t);
    d.education.forEach((e) => (t.leadBold ? p.bullet(runsOf(educationParts(e, t)), body) : p.text(e, body)));
  }
  if (d.achievements.length) (heading(p, 'Achievements', t), d.achievements.forEach((a) => p.bullet(runsOf(achievementParts(a, t)), body)));
  return doc.output('blob');
}

/** Saves a file through the browser (the desktop app asks where to save it). */
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: name,
  });
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
