// I22: what the local index holds. Each record is one short text: an application, a round with
// its questions and feedback, a journal entry, a story, or a section of the Read notes.

import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { STATUS } from '../../src/features/tracker/model/status.ts';
import { ROUND_KIND } from '../../src/features/tracker/model/rounds.ts';
import { appYear } from '../../src/features/tracker/model/years.ts';
import type { TrackerData } from '../../src/features/tracker/model/types.ts';
import { slugify } from '../../src/shared/lib/slugify.ts';

export type MemKind = 'application' | 'round' | 'journal' | 'story' | 'note';

export interface MemRecord {
  id: string;
  kind: MemKind;
  title: string;
  text: string;
  /** Where it opens in the app. */
  link: string;
}

const join2 = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join('. ').replace(/\s+/g, ' ').trim().slice(0, 1500);

/** Your own records, from the tracker document. */
export function trackerRecords(d: TrackerData): MemRecord[] {
  const out: MemRecord[] = [];
  for (const a of d.applications) {
    const link = `/track/app/${a.id}`;
    out.push({ id: `app:${a.id}`, kind: 'application', title: `${a.company} · ${a.role}`, link, text: join2(`${a.company}, ${a.role}`, `${STATUS[a.status].label} in ${appYear(a)}`, a.endedAtRound && `Ended at ${a.endedAtRound}`, a.notes) });
    for (const r of a.rounds) {
      const qs = r.questions.map((q) => `${q.text}${q.went ? ` (${q.went})` : ''}${q.answer ? `: answered ${q.answer}` : ''}`).join('; ');
      const review = r.review && join2(r.review.gaps.length > 0 && `Gaps: ${r.review.gaps.join('; ')}`, r.review.revise.length > 0 && `Revise: ${r.review.revise.map((x) => x.what).join('; ')}`);
      out.push({ id: `round:${r.id}`, kind: 'round', title: `${a.company} · ${ROUND_KIND[r.kind]} round, ${r.on}`, link, text: join2(`${ROUND_KIND[r.kind]} round at ${a.company} on ${r.on}, ${r.outcome}`, qs && `Asked: ${qs}`, r.feedback && `Feedback: ${r.feedback}`, r.reflection && `Reflection: ${r.reflection}`, review) });
    }
  }
  for (const w of d.accomplishments)
    out.push({ id: `win:${w.id}`, kind: 'journal', title: `${w.title} (${w.year})`, link: '/track/journal', text: join2(w.title, w.kind !== 'work' && w.kind, w.result, w.metric, w.action, w.skills.join(', ')) });
  for (const s of d.stories) out.push({ id: `story:${s.id}`, kind: 'story', title: s.title, link: '/track/journal', text: join2(s.title, s.prompts.join(', '), s.situation, s.action, s.result) });
  return out.filter((r) => r.text.length > 10);
}

const front = (raw: string) => Object.fromEntries([...(/^---\n([\s\S]*?)\n---/.exec(raw)?.[1] ?? '').matchAll(/^(\w+):\s*(.*)$/gm)].map((m) => [m[1], m[2].trim()]));
const body = (raw: string) => raw.replace(/^---\n[\s\S]*?\n---/, '');
const ls = (dir: string) => readdir(dir).catch(() => [] as string[]);

/** The Read notes: each interview question, each System Design page, each DSA problem's gist. */
export async function noteRecords(root: string): Promise<MemRecord[]> {
  const out: MemRecord[] = [];
  for (const subject of await ls(join(root, 'questions')))
    for (const file of await ls(join(root, 'questions', subject))) {
      const raw = await readFile(join(root, 'questions', subject, file), 'utf8');
      const section = file.replace(/\.md$/, '').replace(/^\d+-/, '');
      for (const m of body(raw).matchAll(/^## (.+?)(?:\s*\{\w+\})?\n+([\s\S]*?)(?=\n## |(?![\s\S]))/gm)) {
        const id = slugify(m[1]).slice(0, 64).replace(/-+$/, '');
        out.push({ id: `note:q:${subject}:${id}`, kind: 'note', title: m[1], link: `/read/${subject}/${section}?q=${id}`, text: join2(m[1], m[2].slice(0, 600)) });
      }
    }
  const fund = join(root, 'system-design', 'fundamentals');
  for (const file of await ls(fund)) {
    const raw = await readFile(join(fund, file), 'utf8');
    const f = front(raw);
    const slug = file.replace(/\.md$/, '').replace(/^\d+-/, '');
    const heads = [...body(raw).matchAll(/^## (.+)$/gm)].map((m) => m[1]).join('; ');
    out.push({ id: `note:sd:${slug}`, kind: 'note', title: f.title ?? slug, link: `/read/system-design/fundamentals/${slug}`, text: join2(f.title, f.summary, heads) });
  }
  const dsa = join(root, 'dsa', 'notes');
  for (const file of await ls(dsa)) {
    const raw = await readFile(join(dsa, file), 'utf8');
    const get = (k: string) => new RegExp(`${k}:\\s*"((?:[^"\\\\]|\\\\.)*)"`).exec(raw)?.[1] ?? '';
    const slug = get('slug') || file.replace(/\.ts$/, '');
    out.push({ id: `note:dsa:${slug}`, kind: 'note', title: slug.replace(/-/g, ' '), link: `/read/dsa/${slug}`, text: join2(slug.replace(/-/g, ' '), get('pattern'), get('gist')) });
  }
  return out;
}
