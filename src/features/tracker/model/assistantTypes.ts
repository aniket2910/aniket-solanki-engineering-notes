// I8–I12: the assistant. You say what happened; a model answers with a short reply and a list of
// typed actions from a fixed set. Each action is checked and previewed before anything changes.

import type { Decision } from './offer.ts';
import type { RoundKind } from './roundTypes.ts';
import type { Source, Status, WorkMode } from './types.ts';

export type ActionType = 'create_application' | 'move_application' | 'update_application' | 'add_note' | 'log_round' | 'set_target' | 'set_offer';
export const ACTION_TYPES: ActionType[] = ['create_application', 'move_application', 'update_application', 'add_note', 'log_round', 'set_target', 'set_offer'];

/** One thing to change. Fields a type does not use stay empty. */
export interface Action {
  type: ActionType;
  /** Which application: "#3" from the list the model was shown, or the company (and role) in words. */
  match: string;
  company: string;
  role: string;
  status?: Status;
  /** For "rejected after interview": the round it ended at. */
  endedAtRound: string;
  source?: Source;
  appliedOn?: string;
  jdUrl: string;
  location: string;
  workMode?: WorkMode;
  salaryMin?: number;
  salaryMax?: number;
  nextAction: string;
  nextActionOn?: string;
  note: string;
  roundKind?: RoundKind;
  roundOn?: string;
  roundTime: string;
  roundTitle: string;
  roundOutcome?: 'pending' | 'passed' | 'failed';
  targetTitle: string;
  locations: string[];
  workModes: WorkMode[];
  stack: string[];
  mustHaves: string[];
  dealBreakers: string[];
  /** I7: an offer's figures, yearly; the decision when they say they accepted or declined. */
  offerBase?: number;
  offerBonus?: number;
  offerStock?: number;
  offerJoining?: number;
  offerDeadline?: string;
  offerDecision?: Decision;
}

/** What the assistant answered: in scope or not, what it says back, and what it wants to change. */
export interface Plan {
  inScope: boolean;
  reply: string;
  actions: Action[];
}

/** One turn of the conversation, sent back so a follow-up ("yes, the platform role") makes sense. */
export interface Turn {
  who: 'you' | 'assistant';
  text: string;
}

export const OUT_OF_SCOPE =
  'That is outside what this app does. I can log applications, move them along, record interview rounds, notes and offers, and set your targets. Try something like: "I applied to Acme for SDE-2 frontend today".';
