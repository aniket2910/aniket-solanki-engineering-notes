// The rules every resume bullet is written to (I19), shared by the journal, polish and tailor tasks.

export const BULLET_RULES = [
  'Every bullet follows "accomplished X, as measured by Y, by doing Z": X is the outcome that mattered to users or the business (not the task), Y is the number (before and after, a percentage, a count) or, when nothing was measured, the concrete scope (records, teams, users), and Z is the specific technical move a peer would recognise.',
  'One line, under 30 words, starting with a strong past-tense verb. For leadership, say the team size and what was owned.',
  'Honesty is a hard rule: only what the person said. Never invent a number, tool, scope or outcome; if the number is missing, ask for it or use the scope they gave.',
  'Plain ATS-safe text: no em dashes, en dashes or "--" (use a comma, colon or brackets), no arrows, no symbols, no adjectives doing the work a number should do.',
].join(' ');

export const LANE_HELP = 'Lanes: frontend (UI, React, performance in the browser), backend (APIs, data, pipelines), fullstack (both ends of one feature), cloud (infrastructure, deploys, observability), leadership (leading people, mentoring, process).';
