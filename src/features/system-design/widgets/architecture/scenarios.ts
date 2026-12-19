export type Style = 'monolith' | 'micro';
export type ModuleState = 'normal' | 'redeploy' | 'down' | 'degraded' | 'scaled';
export const MODULES = ['Users', 'Trips', 'Payments', 'Notifications'] as const;

interface Outcome {
  states: Partial<Record<(typeof MODULES)[number], ModuleState>>;
  all?: ModuleState;
  text: string;
}

export interface Scenario {
  id: string;
  label: string;
  outcome: Record<Style, Outcome>;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'deploy',
    label: 'Ship a payments fix',
    outcome: {
      monolith: { states: {}, all: 'redeploy', text: 'The whole app is rebuilt, tested and redeployed for a one-line payments change. Simple pipeline, bigger risk per release.' },
      micro: { states: { Payments: 'redeploy' }, text: 'Only the payments service ships. Teams release independently — but you now maintain many pipelines and API contracts.' },
    },
  },
  {
    id: 'crash',
    label: 'Payments has a memory leak',
    outcome: {
      monolith: { states: {}, all: 'down', text: 'One leaking module takes the whole process down: users can’t even log in. Blast radius = everything.' },
      micro: { states: { Payments: 'down', Trips: 'degraded' }, text: 'Payments fails; trips still complete and payment is retried later (circuit breaker + queue). Failure is isolated — if you designed for it.' },
    },
  },
  {
    id: 'spike',
    label: 'Trips traffic ×10',
    outcome: {
      monolith: { states: {}, all: 'scaled', text: 'You scale the entire app ×10, paying for idle Users/Payments code in every instance. Still the right call early on — it’s simple.' },
      micro: { states: { Trips: 'scaled' }, text: 'Scale only the trips service. Efficient — but only worth it when one part’s load is genuinely different.' },
    },
  },
  {
    id: 'call',
    label: 'Book a trip (Trips → Payments)',
    outcome: {
      monolith: { states: { Trips: 'normal', Payments: 'normal' }, text: 'An in-process function call: nanoseconds, one ACID transaction across both modules, one stack trace.' },
      micro: { states: { Trips: 'degraded', Payments: 'degraded' }, text: 'A network call: milliseconds, can time out, needs retries + idempotency, and the transaction becomes a saga. Tracing required to debug.' },
    },
  },
];

export const stateOf = (o: Outcome, m: (typeof MODULES)[number]): ModuleState => o.states[m] ?? o.all ?? 'normal';
