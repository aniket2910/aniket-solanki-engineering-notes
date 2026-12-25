// The parts of a lead's schema that both scout tasks ask for.

import { list, num, obj, oneOf, str, type JsonSchemaOf } from './task.ts';

const said = (description: string) => ({ ...str, description });
const answered = (description: string) => ({ ...list(obj({ item: str, answer: oneOf(['yes', 'no', 'unknown']) })), description });

export const pay: JsonSchemaOf = {
  salaryMin: num,
  salaryMax: num,
  payStated: { type: 'boolean', description: 'true only when the posting itself states the pay' },
  paySource: said('Where the pay comes from: "posting", "Levels.fyi", "AmbitionBox"…'),
};

export const facts: JsonSchemaOf = {
  rating: { ...num, description: 'Employee rating out of 5' },
  ratingSource: said('Glassdoor or AmbitionBox'),
  stability: { ...oneOf(['steady', 'watch', 'unknown']), description: 'watch: recent layoffs, funding trouble or many exits' },
  stabilityNote: said('One short fact behind it, with its year'),
  culture: said('One sentence on what employees say'),
  cultureMet: { ...list(str), description: 'The culture wants you found evidence for, copied word for word' },
  mustHaves: answered('One entry per must-have, copied word for word'),
  dealBreakers: answered('One entry per deal-breaker, copied word for word; yes means it is present'),
};
