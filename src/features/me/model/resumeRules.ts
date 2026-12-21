// The resume-writing rules the bullet check (tracker/model/lanes.ts checkBullet) is built on,
// shown next to the builder. The spine of every bullet is the X/Y/Z formula.

export const RULES: { title: string; text: string }[] = [
  { title: 'Use the formula', text: 'Accomplished X, as measured by Y, by doing Z: the outcome, the proof, the technical move.' },
  { title: 'Align to the role', text: "Lead each job's bullets with what this posting weighs most." },
  { title: 'Be specific', text: 'Name the system, the outcome and how success was measured. Vague is always a downgrade.' },
  { title: 'Quantify', text: 'A hard number or a before and after. With no metric, use scale: records, teams, users, sprints.' },
  { title: 'Show leadership with scope', text: 'For a leadership line, state the team size and what you owned.' },
  { title: 'Keep it short', text: 'One idea per bullet, one line where you can. No adjectives doing the work a number should do.' },
  { title: 'Only what you can defend', text: 'Every bullet must survive three "how exactly" questions. Never invent a number, a tool or scope.' },
];
