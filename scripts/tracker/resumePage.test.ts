import assert from 'node:assert/strict';
import { mergeMe } from '../../src/features/me/model/mergeMe.ts';
import { drawPage } from '../../src/features/resume/draw/drawPage.ts';
import { fillOnePage } from '../../src/features/resume/draw/fit.ts';
import { loadMeasure } from '../../src/features/resume/draw/measure.ts';
import { resumePdf } from '../../src/features/resume/draw/toPdf.ts';
import { parsePage } from '../../src/features/resume/model/parse.ts';
import { hrefFor, leadOf } from '../../src/features/resume/model/sections.ts';
import type { ResumePage } from '../../src/features/resume/model/types.ts';
import { emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { parseTracker } from '../../src/features/tracker/model/validate.ts';
import { test } from './harness.ts';

const words = 'Cut the load time of the orders page from nine seconds to two by adding an index and caching the busiest query.';
const sample = (bullets: number, style: object = {}): ResumePage =>
  parsePage({
    name: 'Asha Rao',
    contact: [{ text: 'GitHub', href: 'github.com/asha' }],
    sections: [
      { kind: 'entries', heading: 'Projects', entries: [{ title: 'Orbit', dates: 'May 2025 - Present', links: [{ text: 'Code', href: 'github.com/asha/orbit' }], bullets: Array(bullets).fill(words) }] },
      { kind: 'lines', heading: 'Skills', dots: false, lines: ['Backend: Node.js'] },
    ],
    style: { preset: 'traditional', ...style },
  })!;
const texts = (p: ResumePage, font: Awaited<ReturnType<typeof loadMeasure>>) => drawPage(p, font).pages.flat().flatMap((m) => (m.t === 'text' ? [m] : []));

test('links typed by hand become safe addresses', () => {
  assert.equal(hrefFor('github.com/asha'), 'https://github.com/asha');
  assert.equal(hrefFor('a@b.com'), 'mailto:a@b.com');
  assert.equal(hrefFor('+91 98765 43210'), 'tel:+919876543210');
  assert.equal(hrefFor('javascript:alert(1)'), undefined);
  assert.deepEqual(leadOf('City College | B.Sc. | 2020'), { lead: 'City College', rest: ' | B.Sc. | 2020' });
});

test('a stored resume is read back whole, with settings brought into range', () => {
  const page = sample(2, { size: 90, marginX: 1 });
  const back = parseTracker(JSON.parse(JSON.stringify({ ...emptyTracker(), resumes: [{ id: 'r', name: 'Orbit', page }, { id: 's', name: 'Old' }] })))!.resumes;
  assert.deepEqual(back[0].page, page);
  assert.equal('page' in back[1], false);
  assert.deepEqual([page.style.size, page.style.marginX], [12.5, 18]);
});

test('importing a resume again updates it instead of adding another', () => {
  const once = mergeMe(emptyTracker(), { resumes: [{ name: 'Orbit', page: sample(1) }] }).data;
  const twice = mergeMe(once, { resumes: [{ name: 'orbit', page: sample(3) }] }).data;
  assert.equal(twice.resumes.length, 1);
  assert.equal(twice.resumes[0].id, once.resumes[0].id);
  assert.equal(twice.resumes[0].page?.sections[0].entries[0].bullets.length, 3);
});

test('every row stays inside the margins, dates end at the right edge, hidden sections are left out', async () => {
  const font = await loadMeasure();
  const p = sample(12);
  const right = 612 - p.style.marginX;
  for (const m of texts(p, font)) assert.ok(m.x >= p.style.marginX - 0.01 && m.x + m.w <= right + 0.01, m.text);
  const dates = texts(p, font).find((m) => m.text.startsWith('May 2025'))!;
  assert.ok(Math.abs(dates.x + dates.w - right) < 0.01);
  const used = drawPage(p, font).used;
  p.sections[0].entries.push({ id: 'new', title: '', place: '', dates: '', links: [], bullets: [{ id: 'b', text: '' }] });
  assert.equal(drawPage(p, font).used, used, 'a blank entry takes no space');
  p.sections[1].hidden = true;
  assert.ok(!texts(p, font).some((m) => m.text === 'SKILLS'));
});

test('fill one page ends at the bottom margin, keeps the margins, and says no when the text is too long', async () => {
  const font = await loadMeasure();
  const p = sample(22, { marginX: 50 });
  const style = fillOnePage(p, font)!;
  const drawn = drawPage({ ...p, style }, font);
  assert.equal(drawn.pages.length, 1);
  assert.ok(drawn.used > 0.97 && drawn.used <= 1.001, String(drawn.used));
  assert.equal(style.marginX, 50);
  assert.equal(fillOnePage(sample(90), font), undefined);
});

test('the PDF has the same pages as the preview, and its links', async () => {
  const p = sample(60);
  const pdf = Buffer.from(await (await resumePdf(p)).arrayBuffer()).toString('latin1');
  assert.equal(pdf.match(/\/Type \/Page\b/g)?.length, drawPage(p, await loadMeasure()).pages.length);
  assert.ok(pdf.includes('https://github.com/asha/orbit'));
});
