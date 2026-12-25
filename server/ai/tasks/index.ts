import { assistant } from './assistant.ts';
import { debrief } from './debrief.ts';
import { debriefChat } from './debriefChat.ts';
import { journalChat } from './journalChat.ts';
import { polish } from './polish.ts';
import { prep } from './prep.ts';
import { quickAdd } from './quickAdd.ts';
import { research } from './research.ts';
import { review } from './review.ts';
import { scout } from './scout.ts';
import { scoutFacts } from './scoutFacts.ts';
import { tailor } from './tailor.ts';
import { weeklyRead } from './weeklyRead.ts';
import type { Task } from './task.ts';

export const TASKS: Record<string, Task> = { assistant, 'quick-add': quickAdd, research, prep, review, polish, debrief, 'debrief-chat': debriefChat, 'journal-chat': journalChat, scout, 'scout-facts': scoutFacts, tailor, 'weekly-read': weeklyRead };
