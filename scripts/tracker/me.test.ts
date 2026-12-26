import assert from 'node:assert/strict';
import { mergeMe } from '../../src/features/me/model/mergeMe.ts';
import { emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { blankAccomplishment, blankRole } from '../../src/features/tracker/model/journal.ts';
import { resumeFromMe } from '../../src/features/resume/model/fromMe.ts';
import { test } from './harness.ts';

test('achievements skip promotions and do not repeat a year the title already gives', () => {
  const accs = [
    { ...blankAccomplishment(2025), kind: 'bonus' as const, title: 'Team Award (Q1 2025)', result: 'For leading' },
    { ...blankAccomplishment(2024), kind: 'award' as const, title: 'Hackathon', result: '' },
    { ...blankAccomplishment(2024), kind: 'promotion' as const, title: 'Promoted to SE II', result: '' },
  ];
  const d = resumeFromMe({ profile: { ...emptyTracker().profile, phone: '+91 98 7654' }, roles: [], accomplishments: accs }, { picked: [], lane: 'fullstack' });
  assert.deepEqual(d.sections.find((x) => x.heading === 'Achievements')!.lines.map((l) => l.text), ['Team Award (Q1 2025): For leading.', 'Hackathon (Award, 2024)']);
  assert.deepEqual([d.contact[0].text, d.contact[0].href], ['+91 98 7654', 'tel:+91987654']);
});

test('the private import renames entries with `was` and updates roles by title, without duplicating', () => {
  const base = emptyTracker();
  const r = { ...blankRole(), title: 'Software Engineer I', company: 'Northwind' };
  const old = { ...blankAccomplishment(2024), kind: 'bonus' as const, title: 'Team Award: Teaching' };
  const { data, added } = mergeMe(
    { ...base, roles: [r], accomplishments: [old] },
    {
      roles: [{ title: 'software engineer i', company: 'Northwind Labs Pvt. Ltd' }],
      accomplishments: [{ title: 'Team Award (Q1 2024) – Teaching', was: 'Team Award: Teaching', result: 'For teaching' }],
    },
  );
  assert.equal(added.accomplishments, 0);
  assert.deepEqual(data.accomplishments.map((a) => [a.id, a.title, a.result]), [[old.id, 'Team Award (Q1 2024) – Teaching', 'For teaching']]);
  assert.equal(data.roles[0].company, 'Northwind Labs Pvt. Ltd');
  assert.equal(data.roles[0].id, r.id);
});

test('arranging: a bullet dragged past a role moves under it for this resume, and back home clears the move', async () => {
  const { arrangeKeys, fromKeys } = await import('../../src/features/me/model/arrange.ts');
  const se2 = { ...blankRole(), title: 'SE II', start: '2023-06' };
  const se1 = { ...blankRole(), title: 'SE I', start: '2021-02' };
  const a = { ...blankAccomplishment(2025), title: 'A', roleId: se2.id };
  const b = { ...blankAccomplishment(2023), title: 'B', roleId: se1.id };
  const keys = arrangeKeys([se1, se2], [a, b], [a.id, b.id], {});
  assert.deepEqual(keys, [`role:${se2.id}`, `acc:${a.id}`, `role:${se1.id}`, `acc:${b.id}`]);
  const moved = fromKeys([`role:${se2.id}`, `acc:${b.id}`, `acc:${a.id}`, `role:${se1.id}`], [a, b], {});
  assert.deepEqual(moved, { picked: [b.id, a.id], placement: { [b.id]: se2.id } });
  const back = fromKeys(keys, [a, b], moved.placement);
  assert.deepEqual(back.placement, {});
  assert.deepEqual(fromKeys([`acc:${b.id}`, `role:${se2.id}`, `role:${se1.id}`], [a, b], {}).placement, { [b.id]: se2.id });

  const doc = resumeFromMe({ profile: emptyTracker().profile, roles: [se1, se2], accomplishments: [a, b] }, { picked: [b.id, a.id], lane: 'fullstack', placement: moved.placement });
  assert.deepEqual(doc.sections[1].entries.map((r) => [r.title, r.bullets.length]), [['SE II', 2], ['SE I', 0]]);
});

test('skills split on commas outside brackets; the card reads its settings and your experience', async () => {
  const { splitItems } = await import('../../src/features/me/model/skills.ts');
  const { parseCard, experience } = await import('../../src/features/me/model/card.ts');
  assert.deepEqual(splitItems('AWS (S3, EKS, RDS), Docker, Git'), ['AWS (S3, EKS, RDS)', 'Docker', 'Git']);
  assert.deepEqual(parseCard({ finish: 'nope', stack: ['TS', 3] }), { finish: 'graphite', headline: '', stack: ['TS'] });
  assert.equal(parseCard(null), undefined);
  const roles = [{ ...blankRole(), start: '2021-02', end: '2023-06' }, { ...blankRole(), start: '2023-06', end: '2025-08' }];
  assert.equal(experience(roles), '4.5+ years');
});
