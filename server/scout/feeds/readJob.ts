// Reads a job description without AI: which technologies it names and how many years it asks for.

import { skillKey, unique } from '../../../src/features/scout/model/skills.ts';

const TECH = [
  'TypeScript', 'JavaScript', 'React Native', 'Next.js', 'Vue', 'Angular', 'Svelte', 'Redux', 'GraphQL', 'Tailwind', 'NestJS', 'Python', 'Django', 'FastAPI', 'Ruby on Rails',
  'Kotlin', 'Scala', 'Rust', 'PHP', 'Elixir', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Kafka', 'RabbitMQ', 'Elasticsearch', 'Snowflake', 'AWS', 'GCP', 'Azure', 'Docker', 'Kubernetes', 'Terraform', 'Spring', 'Jest', 'Cypress', 'Playwright',
];
/** Names that are also plain words, or part of another name, need their own pattern. */
const SPECIAL: Record<string, RegExp> = {
  React: /\bReact(\.?[jJ][sS])?\b(?!\s*Native)/,
  'Node.js': /\bNode(\.?\s?js)?\b(?!s)/i,
  'Express.js': /\bExpress(\.?js)\b/i,
  Go: /\bGolang\b|\bGo\b(?=\s*[,/);]|\s+(or|and)\s+[A-Z])|[,/(]\s*Go\b/,
  Java: /\bJava\b(?!\s*Script)/,
  'C++': /\bC\+\+/,
  'C#': /\bC#|\.NET\b/,
  PostgreSQL: /\bPostgres(QL)?\b/i,
  SQL: /\bSQL\b/,
  'REST APIs': /\bREST(ful)?\b/,
};
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const patternFor = (skill: string) => SPECIAL[skill] ?? Object.entries(SPECIAL).find(([k]) => skillKey(k) === skillKey(skill))?.[1] ?? new RegExp(`(?<![\\w.])${escape(skill)}(?!\\w)`, 'i');

/** Technologies named in the text, the core ones you asked for first. */
export function skillsIn(text: string, core: string[]): string[] {
  const all = unique([...core, ...Object.keys(SPECIAL), ...TECH]);
  return all.filter((s) => patternFor(s).test(text)).slice(0, 14);
}

const YEARS = /(\d{1,2})\s*\+?\s*(?:(?:-|–|—|to)\s*\d{1,2}\s*\+?)?\s*(?:years?|yrs?)\b([^.\n]{0,90})/gi;

/** The most years the text insists on: "5+ years in software, 2+ with React" is 5; "3-5 years" is 3. */
export function yearsIn(text: string): number | undefined {
  const asked = [...text.matchAll(YEARS)]
    .filter((m) => {
      const before = text.slice(Math.max(0, m.index - 60), m.index);
      return /experience|building|developing|develop|working|software|engineering|industry|professional|hands-on|\bwith\b/i.test(m[2]) || /experience[^.\n]*$/i.test(before);
    })
    .map((m) => Number(m[1]))
    .filter((n) => n > 0 && n <= 15);
  return asked.length ? Math.max(...asked) : undefined;
}
