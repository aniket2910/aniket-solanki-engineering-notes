// npm run me:import -- private: loads your private profile pack into your local database, for the
// web and desktop apps. The folder is git-ignored and holds:
//   answers/**/*.md your interview answers, in the question-bank format, with `topic:` in the front matter
//                  (intro, gap, resume, behavioral, hr, salary, ask, other). Add `company:` to make a file's
//                  answers the tailored ones for that application (matched by company name).
//   resumes/**/resume.json  finished resumes, one version each: { name, notes, page }.
//                  They show in Me → Resume, ready to edit and download.
//   me.json        optional: { profile, accomplishments } (an accomplishment may give `roleTitle`)
// Re-running updates answers and accomplishments with the same question or title instead of
// duplicating them. What the database held before is saved to data/tracker.backup-<time>.json first.

import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { isTopic } from '../src/features/me/model/answers.ts';
import { mergeMe, type MePack } from '../src/features/me/model/mergeMe.ts';
import { isoToday } from '../src/features/tracker/model/empty.ts';
import { parseSection } from '../src/features/questions/parse.ts';
import { parseFrontMatter } from '../src/features/system-design/content/frontMatter.ts';
import { parsePage } from '../src/features/resume/model/parse.ts';
import { pickRepo } from '../server/pickRepo.ts';

const dir = resolve(process.argv[2] ?? 'private');

type Apps = { id: string; company: string }[];

/** The application a `company:` names: its exact company name, case ignored. Throws if none or several match. */
function appFor(company: unknown, apps: Apps, file: string): string | undefined {
  if (typeof company !== 'string' || !company.trim()) return undefined;
  const hits = apps.filter((a) => a.company.trim().toLowerCase() === company.trim().toLowerCase());
  if (hits.length !== 1) throw new Error(`${file}: company "${company}" matches ${hits.length} applications; it must match exactly one.`);
  return hits[0].id;
}

async function readAnswers(apps: Apps): Promise<NonNullable<MePack['answers']>> {
  const folder = join(dir, 'answers');
  if (!existsSync(folder)) return [];
  const out: NonNullable<MePack['answers']> = [];
  for (const file of (await readdir(folder, { recursive: true })).filter((f) => f.endsWith('.md')).sort()) {
    const raw = await readFile(join(folder, file), 'utf8');
    const { topic, company } = parseFrontMatter(raw).data;
    const applicationId = appFor(company, apps, file);
    const section = parseSection(file, raw);
    for (const q of section.questions) {
      out.push({ topic: isTopic(topic) ? topic : 'other', question: q.text, also: q.also, answer: q.answer, applicationId, updatedOn: isoToday() });
    }
  }
  return out;
}

async function readResumes(): Promise<NonNullable<MePack['resumes']>> {
  const folder = join(dir, 'resumes');
  if (!existsSync(folder)) return [];
  const out: NonNullable<MePack['resumes']> = [];
  for (const file of (await readdir(folder, { recursive: true })).filter((f) => basename(f) === 'resume.json').sort()) {
    const raw = JSON.parse(await readFile(join(folder, file), 'utf8')) as Record<string, unknown>;
    const page = parsePage(raw.page);
    if (typeof raw.name !== 'string' || !page) throw new Error(`${file}: needs a name and a page.`);
    out.push({ name: raw.name, page, ...(typeof raw.notes === 'string' ? { notes: raw.notes } : {}) });
  }
  return out;
}

try {
  if (!existsSync(dir)) throw new Error(`No folder at ${dir}. Create it (it is git-ignored) with answers/*.md and/or me.json.`);
  const json = join(dir, 'me.json');
  const pack: MePack = existsSync(json) ? JSON.parse(await readFile(json, 'utf8')) : {};
  const repo = await pickRepo();
  const current = await repo.read();
  pack.answers = [...(pack.answers ?? []), ...(await readAnswers(current.applications))];
  pack.resumes = [...(pack.resumes ?? []), ...(await readResumes())];
  await mkdir('data', { recursive: true });
  const backup = join('data', `tracker.backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  await writeFile(backup, JSON.stringify(current, null, 2));

  const { data, added } = mergeMe(current, pack);
  const ok = await repo.write({ ...data, rev: current.rev + 1 }, current.rev);
  if (!ok) throw new Error('The tracker changed while importing. Run it again.');
  console.log(`✔ ${repo.where}: ${data.answers.length} answers (${added.answers} new), ${data.accomplishments.length} accomplishments (${added.accomplishments} new), ${data.resumes.length} resumes.`);
  console.log(`  The previous tracker was saved as ${backup}.`);
  process.exit(0);
} catch (err) {
  console.error(`✖ ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
