// The saved plan, shared by the web and desktop apps through the app server.

import { syncedDoc } from '../../shared/lib/syncedDoc';
import { emptyPlan, parsePlan } from './model/state';
import type { PlanState } from './model/types';

export const planDoc = syncedDoc<PlanState>({ key: 'study-plan', empty: emptyPlan, parse: parsePlan });
export const usePlan = planDoc.use;
export const changePlan = planDoc.update;
