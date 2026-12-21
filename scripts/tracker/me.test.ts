import assert from 'node:assert/strict';
import { mergeMe } from '../../src/features/me/model/mergeMe.ts';
import { achievementParts, datesOf, educationParts, roleText, skillParts } from '../../src/features/me/model/resumeText.ts';
import { templateOf } from '../../src/features/me/model/templates.ts';
import { emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { blankAccomplishment, blankRole } from '../../src/features/tracker/model/journal.ts';
import { resumeDoc } from '../../src/features/tracker/model/resumeDoc.ts';
import { test } from './harness.ts';

const classic = templateOf('classic');
const traditional = templateOf('traditional');
const role = { title: 'Software Engineer II', company: 'Acme', location: 'Pune', start: '2023-06', end: '2025-08' };

test('templates write dates and role lines in their own style', () => {
  assert.equal(datesOf(role.start, role.end, classic), 'June 2023 to August 2025');
  assert.equal(datesOf(role.start, undefined, traditional), 'Jun 2023 - Present');
  assert.equal(roleText(role, classic), 'Software Engineer II, Acme, Pune');
  assert.equal(roleText(role, templateOf('compact')), 'Software Engineer II | Acme, Pune | June 2023 to August 2025');
  assert.equal(roleText(role, traditional), 'Software Engineer II | Acme – Pune | Jun 2023 - Aug 2025');
  assert.equal(templateOf('nope').id, 'classic');
});

test('bold leads: skill labels always, education and achievements only where the template asks', () => {
  assert.deepEqual(skillParts('Backend: Node.js, NestJS'), { label: 'Backend', items: 'Node.js, NestJS' });
  assert.deepEqual(educationParts('City College | Full Stack | 2022', traditional), { lead: 'City College', rest: ' | Full Stack | 2022' });
  assert.deepEqual(educationParts('City College | Full Stack | 2022', classic), { lead: '', rest: 'City College | Full Stack | 2022' });
  assert.deepEqual(achievementParts('Team Award (Q1 2025): For leading.', traditional), { lead: 'Team Award (Q1 2025):', rest: ' For leading.' });
});

test('achievements skip promotions and do not repeat a year the title already gives', () => {
  const accs = [
    { ...blankAccomplishment(2025), kind: 'bonus' as const, title: 'Team Award (Q1 2025)', result: 'For leading' },
    { ...blankAccomplishment(2024), kind: 'award' as const, title: 'Hackathon', result: '' },
    { ...blankAccomplishment(2024), kind: 'promotion' as const, title: 'Promoted to SE II', result: '' },
  ];
  const d = resumeDoc({ ...emptyTracker().profile, phone: '+91 98 7654' }, [], accs, [], 'fullstack');
  assert.deepEqual(d.achievements, ['Team Award (Q1 2025): For leading.', 'Hackathon (Award, 2024)']);
  assert.deepEqual(d.contact[0], { text: '+91 98 7654', href: 'tel:+91987654' });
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
  const { arrangeKeys, fromKeys, emptyLayout, chosenSkills, chosenHeader, toggleKey } = await import('../../src/features/me/model/arrange.ts');
  const se2 = { ...blankRole(), title: 'SE II', start: '2023-06' };
  const se1 = { ...blankRole(), title: 'SE I', start: '2021-02' };
  const a = { ...blankAccomplishment(2025), title: 'A', roleId: se2.id };
  const b = { ...blankAccomplishment(2023), title: 'B', roleId: se1.id };
  const l = emptyLayout();
  const keys = arrangeKeys([se1, se2], [a, b], [a.id, b.id], l);
  assert.deepEqual(keys, [`role:${se2.id}`, `acc:${a.id}`, `role:${se1.id}`, `acc:${b.id}`]);
  const moved = fromKeys([`role:${se2.id}`, `acc:${b.id}`, `acc:${a.id}`, `role:${se1.id}`], [a, b], l);
  assert.deepEqual(moved, { picked: [b.id, a.id], placement: { [b.id]: se2.id } });
  const back = fromKeys(keys, [a, b], { ...l, placement: moved.placement });
  assert.deepEqual(back.placement, {});
  assert.deepEqual(fromKeys([`acc:${b.id}`, `role:${se2.id}`, `role:${se1.id}`], [a, b], l).placement, { [b.id]: se2.id });

  const lines = ['Languages: TS', 'Backend: Node', 'AI: Claude'];
  assert.deepEqual(chosenSkills(lines, { ...l, skills: ['AI', 'Languages'] }), ['AI: Claude', 'Languages: TS']);
  assert.deepEqual(toggleKey(null, ['x', 'y'], 'x'), ['y']);
  const p = { ...emptyTracker().profile, email: 'a@b.c', location: 'Pune', links: [{ label: 'GitHub', url: 'github.com/a' }] };
  assert.deepEqual(chosenHeader(p, { ...l, contact: ['location', 'link:github.com/a'] }).map((i) => i.text), ['Pune', 'GitHub']);
  const doc = resumeDoc(p, [se1, se2], [a, b], [b.id, a.id], 'fullstack', undefined, { ...l, placement: moved.placement });
  assert.deepEqual(doc.roles.map((r) => [r.title, r.bullets.length]), [['SE II', 2]]);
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
