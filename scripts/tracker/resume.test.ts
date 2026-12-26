import assert from 'node:assert/strict';
import type { AiSettings } from '../../server/ai/config.ts';
import { fetchPage, pageText, publicUrl } from '../../server/ai/fetchPage.ts';
import { openaiProvider } from '../../server/ai/openai.ts';
import { runTask } from '../../server/ai/run.ts';
import { blankProfile, emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { blankAccomplishment, blankRole } from '../../src/features/tracker/model/journal.ts';
import { asWinTurn, blankWin, mergeWin, missingWin, roleFor, toAccomplishment } from '../../src/features/tracker/model/journalChat.ts';
import { checkBullet, fileName } from '../../src/features/tracker/model/lanes.ts';
import { rankFor } from '../../src/features/tracker/model/resume.ts';
import { monthYear } from '../../src/features/me/model/resumeText.ts';
import { resumeFromMe } from '../../src/features/resume/model/fromMe.ts';
import { plainText } from '../../src/features/resume/model/plainText.ts';
import { asTailor, bulletsFor, type Tailor } from '../../src/features/tracker/model/tailor.ts';
import { parseTracker } from '../../src/features/tracker/model/validate.ts';
import { fakeServer } from './fakes.ts';
import { test } from './harness.ts';

const role = (company: string, start: string, end?: string) => ({ ...blankRole(), company, title: 'Software Engineer', start, end });
const win = (title: string, patch = {}) => ({ ...blankAccomplishment(2025), title, ...patch });

test('bullets are checked against the rules: dashes, length, a number, a task opener', () => {
  assert.deepEqual(checkBullet('Cut dashboard load from 15s to 2s by pre-aggregating tables.'), []);
  const bad = checkBullet('Worked on the dashboard — made it faster');
  assert.ok(bad.some((p) => p.includes('dash')) && bad.some((p) => p.includes('No number')) && bad.some((p) => p.includes('task')));
  assert.ok(checkBullet(Array(40).fill('word').join(' ') + ' 5').some((p) => p.includes('Too long')));
  assert.ok(checkBullet('Cut load 4.1s → 1.3s').some((p) => p.includes('garble')));
});

test('the PDF is named First_Last_Company_Resume', () => {
  assert.equal(fileName('Asha Rao', 'Acme Corp.'), 'Asha_Rao_Acme_Corp_Resume');
  assert.equal(fileName('Asha Rao', ''), 'Asha_Rao_Resume');
});

test('the journal asks for the outcome, the number and the how, and keeps what was said', () => {
  assert.deepEqual(missingWin({ ...blankWin(2025), title: 'Faster dashboard' }).length, 3);
  assert.equal(missingWin({ ...blankWin(2025), kind: 'bonus', title: 'Team award', result: 'for leading a release' }).length, 0);
  const t = asWinTurn({ ask: 'What was the number?', done: false, draft: { kind: 'work', year: 2025, role: 'at Northwind', title: 'Faster dashboard', situation: '', action: '', result: 'Users stopped waiting', metric: '', skills: ['React'], lanes: ['frontend', 'nope'], bullet: '' } })!;
  assert.deepEqual(t.draft.lanes, ['frontend']);
  const next = mergeWin(t.draft, { ...blankWin(), metric: '15s to 2s', skills: ['Postgres'], action: 'pre-aggregated tables' });
  assert.deepEqual([next.result, next.metric, next.skills], ['Users stopped waiting', '15s to 2s', ['React', 'Postgres']]);
  const roles = [role('Northwind', '2021-02', '2023-06'), role('Orbit', '2023-06')];
  assert.equal(roleFor(roles, 'at northwind')?.company, 'Northwind');
  assert.equal(roleFor(roles, '')?.company, 'Orbit');
  const acc = toAccomplishment(blankAccomplishment(2026), next, roles);
  assert.deepEqual([acc.year, acc.roleId, acc.lanes], [2025, roles[0].id, ['frontend']]);
});

test('kind, lanes and your details survive saving and loading; old files get defaults', () => {
  const d = { ...emptyTracker(), accomplishments: [win('Team award', { kind: 'bonus', lanes: ['leadership'] })], profile: { ...blankProfile(), name: 'Asha Rao', summaries: { frontend: 'UI engineer', bogus: 'x' } } };
  const back = parseTracker(JSON.parse(JSON.stringify(d)))!;
  assert.deepEqual([back.accomplishments[0].kind, back.accomplishments[0].lanes, back.profile.name, back.profile.summaries], ['bonus', ['leadership'], 'Asha Rao', { frontend: 'UI engineer' }]);
  const old = parseTracker({ version: 1, targets: [], applications: [], accomplishments: [{ id: 'a', title: 'x', year: 2024 }] })!;
  assert.deepEqual([old.accomplishments[0].kind, old.accomplishments[0].lanes, old.profile.links], ['work', [], []]);
});

test('ranking puts the lane first and leaves achievements to their own section', () => {
  const accs = [win('API', { lanes: ['backend'] }), win('UI', { lanes: ['frontend'] }), win('Award', { kind: 'award' })];
  assert.deepEqual(rankFor(accs, undefined, 'frontend').map((r) => r.acc.title), ['UI', 'API']);
  assert.deepEqual(bulletsFor(accs).refs, [accs[0].id, accs[1].id]);
});

test('the document groups picked bullets by role, newest role first, in your order', () => {
  const roles = [role('Northwind', '2021-02', '2023-06'), role('Orbit', '2023-06')];
  const a = win('A', { roleId: roles[0].id, bullet: 'Built A for 10 teams.' });
  const b = win('B', { roleId: roles[1].id, bullet: 'Built B for 3 teams.' });
  const c = win('C', { roleId: roles[1].id, bullet: 'Built C in 2 sprints.' });
  const award = win('Spot award', { kind: 'award', year: 2025, result: 'for mentoring an intern.' });
  const p = { ...blankProfile(), name: 'Asha Rao', email: 'a@example.com', summaries: { frontend: 'F', fullstack: 'FS' } };
  const doc = resumeFromMe({ profile: p, roles, accomplishments: [a, b, c, award] }, { picked: [c.id, a.id, b.id], lane: 'frontend' });
  assert.deepEqual(doc.sections[1].entries.map((r) => [r.place, r.bullets.map((x) => x.text)]), [['Orbit', ['Built C in 2 sprints.', 'Built B for 3 teams.']], ['Northwind', ['Built A for 10 teams.']]]);
  assert.match(plainText(doc), /Orbit \| Jun 2023 - Present/);
  assert.equal(doc.sections[0].text, 'F');
  assert.deepEqual(doc.sections.at(-1)!.lines.map((l) => l.text), ['Spot award (Award, 2025): for mentoring an intern.']);
  assert.ok(plainText(doc).startsWith('Asha Rao\na@example.com'));
  assert.equal(monthYear('2021-02'), 'Feb 2021');
});

test('tailored picks map back to your bullets, once each, ignoring numbers that do not exist', () => {
  const t = asTailor({ company: 'Acme', role: 'SDE-2', lane: 'backend', mustHaves: [{ text: 'Kafka', covered: true }], picks: [{ ref: '#2', why: 'Kafka' }, { ref: '2' }, { ref: '#9' }, { ref: '#1' }], gaps: ['Go'], summary: 'S' }, ['x', 'y'], 'page')!;
  assert.deepEqual(t.picks.map((p) => p.id), ['y', 'x']);
  assert.deepEqual([t.lane, t.read, t.gaps], ['backend', 'page', ['Go']]);
});

test('a job page is read here, but only from the public internet', async () => {
  assert.equal(publicUrl('http://127.0.0.1:5180/x'), undefined);
  assert.equal(publicUrl('http://192.168.1.4/job'), undefined);
  assert.equal(publicUrl('file:///etc/passwd'), undefined);
  assert.ok(publicUrl('https://jobs.example.com/42'));
  assert.equal(await fetchPage('http://localhost:1/x'), '');
  assert.equal(pageText('<html><head><title>x</title></head><body><script>bad()</script><h1>SDE-2</h1><p>Kafka &amp; Node</p></body></html>'), 'SDE-2\nKafka & Node');
});

test('the tailor task sends pasted text and your numbered bullets, and returns your ids', async () => {
  const answer = { company: 'Acme', role: 'SDE-2', lane: 'backend', mustHaves: [], picks: [{ ref: '#1', why: 'fits' }], gaps: [], summary: '' };
  const paid = await fakeServer(() => ({ choices: [{ message: { content: JSON.stringify(answer) } }] }));
  try {
    const settings: AiSettings = { provider: 'openai', model: 'm', anthropicKey: '', openaiKey: 'k', openaiBaseUrl: `${paid.url}/v1`, ollamaUrl: '', prefilter: false, prefilterModel: '', embedModel: '' };
    const provider = openaiProvider({ baseUrl: `${paid.url}/v1`, key: 'k', model: 'm', label: 'openai' });
    const jd = 'We need Kafka and Node. '.repeat(30);
    const out = await runTask('tailor', { jdText: jd, bullets: '#1 [Backend] (2025) Built a pipeline.', refs: ['acc-1'] }, settings, provider);
    const sent = JSON.stringify(paid.seen[0].body);
    assert.ok(sent.includes('Built a pipeline') && sent.includes('We need Kafka'));
    const t = out.result as Tailor;
    assert.deepEqual([t.picks[0].id, t.read], ['acc-1', 'pasted']);
  } finally {
    paid.close();
  }
});
