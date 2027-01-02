// Everything the ⌘K palette can find: DSA problems and concepts, System Design topics, systems and
// playbook lines, interview questions, plus the main pages. Built once, when the palette first opens.

import { mePath } from '@/features/me/paths';
import { allItems, concepts, dsaPath, notes } from '@/features/dsa/data';
import { courseItems } from '@/features/ai-engineer/searchItems';
import { playgroundPath, problems } from '@/features/playground/problems';
import { questionPath, subjects } from '@/features/questions/bank';
import type { ContentRepository } from '@/features/system-design/content/repository';
import { extractToc } from '@/features/system-design/docs/extractToc';
import { playbook } from '@/features/system-design/playbook/playbook';
import type { SearchItem } from './searchIndex';

const SD = '/read/system-design';

const PAGES: SearchItem[] = [
  { id: 'p-home', title: 'Home', subtitle: 'Start page', group: 'Go to', to: '/', keywords: '' },
  { id: 'p-dsa', title: 'DSA', subtitle: 'The DSA sheet', group: 'Go to', to: dsaPath.home, keywords: 'algorithms leetcode sheet' },
  { id: 'p-sd', title: 'System Design', subtitle: 'Fundamentals, systems, playbook, drill, canvas', group: 'Go to', to: SD, keywords: 'hld architecture' },
  { id: 'p-fund', title: 'Fundamentals', subtitle: 'All System Design topics', group: 'Go to', to: `${SD}/fundamentals`, keywords: 'topics learn' },
  { id: 'p-play', title: 'Interview playbook', subtitle: 'Questions to ask, checklists, what to say', group: 'Go to', to: `${SD}/playbook`, keywords: 'checklist clarify questions mindset' },
  { id: 'p-drill', title: 'Drill', subtitle: 'Flashcards from every interview question', group: 'Go to', to: `${SD}/drill`, keywords: 'practice quiz flashcards questions' },
  { id: 'p-playground', title: 'Playground', subtitle: 'System Design · break a system, then fix it', group: 'Go to', to: playgroundPath.home, keywords: 'simulator failure scenario practice' },
  ...problems.map((p) => ({ id: `p-pg-${p.slug}`, title: p.title, subtitle: 'Playground · simulator', group: 'Go to' as const, to: playgroundPath.problem(p.slug), keywords: `${p.blurb} ${p.skills.join(' ')} cache stampede`.toLowerCase() })),
  { id: 'p-canvas', title: 'Canvas', subtitle: 'Blank practice board', group: 'Go to', to: `${SD}/canvas`, keywords: 'whiteboard draw' },
  { id: 'p-tests', title: 'Tests', subtitle: 'Timed DSA tests', group: 'Go to', to: '/plan/tests', keywords: 'contest weekly unit exam timed dsa' },
  { id: 'p-plan', title: 'Plan', subtitle: "Today's revision", group: 'Go to', to: '/plan', keywords: 'schedule today revise timetable interview level' },
  { id: 'p-track', title: 'Track', subtitle: 'Your job search', group: 'Go to', to: '/track', keywords: 'jobs applications tracker' },
  { id: 'p-scout', title: 'Job Scout', subtitle: 'Track · find open jobs that fit you', group: 'Go to', to: '/track/scout', keywords: 'jobs search openings find salary company' },
  { id: 'p-me', title: 'Me', subtitle: 'Your private profile', group: 'Go to', to: mePath.home, keywords: 'profile about me private' },
  { id: 'p-me-journey', title: 'Career journey', subtitle: 'Me · growth line, medals and streak', group: 'Go to', to: mePath.journey, keywords: 'growth medals timeline mentorship ownership leadership streak' },
  { id: 'p-me-exp', title: 'Experience', subtitle: 'Me · each year\'s work and wins', group: 'Go to', to: mePath.experience, keywords: 'journal accomplishments wins roles stories star' },
  { id: 'p-me-skills', title: 'Skills', subtitle: 'Me · resume skill groups', group: 'Go to', to: mePath.skills, keywords: 'skills stack' },
  { id: 'p-me-ans', title: 'My answers', subtitle: 'Me · intro, gap, behavioral, HR, salary', group: 'Go to', to: mePath.answers, keywords: 'introduction tell me about yourself behavioral hr salary practice' },
  { id: 'p-me-resume', title: 'Resume', subtitle: 'Me · builder, preview and PDF', group: 'Go to', to: mePath.resume, keywords: 'cv pdf builder template arrange drag' },
  { id: 'p-me-card', title: 'Professional card', subtitle: 'Me · your card in 3D, as an image', group: 'Go to', to: mePath.card, keywords: 'card business linkedin share image' },
];

function dsaItems(): SearchItem[] {
  const problems = allItems.map((i) => ({
    id: `d-${i.section.num}-${i.slug}`,
    title: i.title,
    subtitle: `DSA · ${i.section.title}${notes[i.slug] ? ` · ${notes[i.slug].pattern}` : ''}`,
    group: 'DSA problems' as const,
    to: dsaPath.problem(i.slug),
    keywords: `${notes[i.slug]?.pattern ?? ''} ${notes[i.slug]?.topics.join(' ') ?? ''} ${i.difficulty}`.toLowerCase(),
  }));
  const ideas = Object.values(concepts).map((c) => ({
    id: `dc-${c.slug}`,
    title: c.title,
    subtitle: `DSA concept · ${c.minutes} min`,
    group: 'DSA concepts' as const,
    to: dsaPath.concept(c.slug),
    keywords: c.sections.map((s) => s.heading).join(' ').toLowerCase(),
  }));
  return [...ideas, ...problems];
}

function systemDesignItems(content: ContentRepository): SearchItem[] {
  const topics = content.fundamentals.map((f) => ({
    id: `t-${f.slug}`,
    title: f.title,
    subtitle: `System Design · ${f.category}`,
    group: 'Topics' as const,
    to: `${SD}/fundamentals/${f.slug}`,
    keywords: `${f.summary} ${extractToc(f.body).map((e) => e.text).join(' ')}`.toLowerCase(),
  }));
  const systems = content.systems
    .filter((s) => s.meta.status !== 'planned')
    .map(({ meta }) => ({
      id: `s-${meta.slug}`,
      title: meta.title,
      subtitle: meta.summary,
      group: 'Systems' as const,
      to: `${SD}/systems/${meta.slug}`,
      keywords: `${meta.tags.join(' ')} ${meta.examples.join(' ')}`.toLowerCase(),
    }));
  const plays = playbook.sections.flatMap((section) =>
    section.items.map((item) => ({
      id: `pb-${section.id}-${item.id}`,
      title: item.title,
      subtitle: `Playbook · ${section.title}`,
      group: 'Playbook' as const,
      to: `${SD}/playbook`,
      keywords: `${item.why} ${item.say}`.toLowerCase(),
    })),
  );
  return [...systems, ...topics, ...plays];
}

function questionItems(): SearchItem[] {
  return subjects.flatMap((s) => [
    { id: `qs-${s.id}`, title: s.title, subtitle: `${s.count} interview questions`, group: 'Go to' as const, to: questionPath(s.id), keywords: s.lead.toLowerCase() },
    ...s.sections.flatMap((sec) =>
      sec.questions.map((q) => ({
        id: `q-${s.id}-${sec.slug}-${q.id}`,
        title: q.text,
        subtitle: `${s.title} · ${sec.title}`,
        group: 'Questions' as const,
        to: questionPath(s.id, sec.slug, q.id),
        keywords: `${s.title} ${sec.title} ${q.also.join(' ')}`.toLowerCase(),
      })),
    ),
  ]);
}

export function buildSearchIndex(content: ContentRepository): SearchItem[] {
  return [...PAGES, ...courseItems(), ...questionItems(), ...dsaItems(), ...systemDesignItems(content)];
}
