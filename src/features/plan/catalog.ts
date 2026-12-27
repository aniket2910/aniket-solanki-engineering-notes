// Everything that can be revised, from the notes in content/ and your own answers in Me, as one list
// of topics. A new note or question joins the plan by itself.

import { allItems, dsaPath, notes, pageId, sheet } from '../dsa/data';
import { questionPath, subjects } from '../questions/bank';
import { content } from '../system-design/content/repository';
import type { Answer } from '../tracker/model/journalTypes';
import type { PlanGroup, PlanItem, Track } from './model/types';

const SOLVE = { Easy: 20, Medium: 30, Hard: 45 };
const SD = '/read/system-design';
const SPEAKING = 'interview-communication';
const LLD = 'low-level-design';
const TRACK_OF: Record<string, Track> = { [SPEAKING]: 'speaking', [LLD]: 'design' };
/** A whole design takes longer to say, and much longer to code, than a question. */
const timeFor = (subject: string, text: string) => (subject === LLD && text.startsWith('Design ') ? { minutes: 8, fullMinutes: 40 } : { minutes: 3, fullMinutes: 6 });
export const MY_ANSWERS = 'my-answers';

type Draft = Omit<PlanItem, 'group' | 'track' | 'subject' | 'order' | 'subtitle'>;

function group(id: string, title: string, subject: string, track: Track, order: number, drafts: Draft[]): PlanGroup {
  return { id, title, subject, track, order, items: drafts.map((d, i) => ({ ...d, group: id, subject, track, order: i, subtitle: title })) };
}

const dsaGroups = sheet.map((s) =>
  group(`dsa/${s.num}`, s.title, 'dsa', 'dsa', s.num, s.items.map((i): Draft => {
    const n = notes[i.slug];
    const best = n?.approaches.at(-1);
    const answer = best ? `${n.gist}\n\n**${best.name}.** ${best.idea}\n\nTime ${best.complexity.time}, space ${best.complexity.space}. ${best.complexity.why}` : '';
    return { id: pageId.problem(i.slug), title: i.title, to: dsaPath.problem(i.slug), kind: 'problem', minutes: 4, fullMinutes: SOLVE[i.difficulty], answer };
  })),
);

const questionGroups = subjects.flatMap((s) =>
  s.sections.map((sec) =>
    group(`q/${s.id}/${sec.slug}`, sec.title, s.id, TRACK_OF[s.id] ?? 'theory', sec.order, sec.questions.map((q): Draft => ({ id: `q:${s.id}/${sec.slug}/${q.id}`, title: q.text, to: questionPath(s.id, sec.slug, q.id), kind: 'question', ...timeFor(s.id, q.text), also: q.also, answer: q.answer }))),
  ),
);

const designGroups = [
  ...content.categories.map((c, i) => group(`sd/${c.name}`, c.name, 'system-design', 'design', i, c.items.map((f): Draft => ({ id: `sd:${f.slug}`, title: f.title, to: `${SD}/fundamentals/${f.slug}`, kind: 'topic', minutes: 12, fullMinutes: 20, about: `${f.title} ${f.summary}`, answer: '' })))),
  group('sd/systems', 'Full designs', 'system-design', 'design', 99, content.systems.map(({ meta }): Draft => ({ id: `sys:${meta.slug}`, title: `Design: ${meta.title}`, to: meta.status === 'planned' ? `${SD}/canvas` : `${SD}/systems/${meta.slug}`, kind: 'system', minutes: 60, fullMinutes: 60, answer: '' }))),
];

const TOPICS: Record<Answer['topic'], string> = { intro: 'Introduction', gap: 'Gaps and leaving', resume: 'Resume deep dive', behavioral: 'Behavioral', hr: 'HR call', salary: 'Salary', ask: 'Questions to ask', other: 'Other answers' };

const draft = (a: Answer): Draft => ({ id: `me:${a.id}`, title: a.question, to: a.applicationId ? `/track/app/${a.applicationId}` : '/me/answers', kind: 'answer', minutes: 4, fullMinutes: 8, answer: a.answer });

/** Your answers in Me by topic. */
function answerGroups(answers: Answer[]): PlanGroup[] {
  const generic = Object.entries(TOPICS).map(([t, title], i) => group(`me/${t}`, title, MY_ANSWERS, 'speaking', i, answers.filter((a) => a.topic === t && !a.applicationId).map(draft)));
  return generic.filter((g) => g.items.length);
}

/** Answers written for one company. They only join the plan in interview mode for that company. */
export const companyAnswers = (answers: Answer[], applicationId?: string): PlanGroup[] =>
  applicationId ? [group(`answers/${applicationId}`, 'Your answers for this company', MY_ANSWERS, 'speaking', 0, answers.filter((a) => a.applicationId === applicationId).map(draft))] : [];

const notesGroups = [...dsaGroups, ...questionGroups, ...designGroups];
export const buildCatalog = (answers: Answer[]): PlanGroup[] => [...notesGroups, ...answerGroups(answers)];

export const SUBJECTS: { id: string; title: string }[] = [
  { id: 'dsa', title: `DSA (${allItems.length} problems)` },
  ...subjects.map((s) => ({ id: s.id, title: s.title })),
  { id: 'system-design', title: 'System design' },
  { id: MY_ANSWERS, title: 'My own answers' },
];
