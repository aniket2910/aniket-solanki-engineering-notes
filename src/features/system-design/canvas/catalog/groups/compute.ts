import type { Catalog } from '../types';

const group = 'Compute' as const;

export const computeComponents: Catalog = {
  service: {
    label: 'Service', icon: 'cube', group,
    blurb: 'A stateless service that owns one business capability.',
    useWhen: ['A clear bounded context with its own data', 'Needs independent scaling or deploys'],
    watchOut: ['Network calls fail — timeouts, retries, circuit breakers', 'Too many tiny services = distributed monolith'],
  },
  'websocket-gateway': {
    label: 'WebSocket gateway', icon: 'duplex', group,
    blurb: 'Holds long-lived bidirectional connections and pushes server events.',
    useWhen: ['Live location, chat, notifications, collaboration'],
    watchOut: ['Stateful: needs a user → node registry', 'Reconnect storms after deploys'],
  },
  worker: {
    label: 'Worker', icon: 'cog', group,
    blurb: 'Background consumer that processes jobs off the request path.',
    useWhen: ['Slow or retryable work (emails, transcoding, payouts)', 'Smoothing traffic spikes'],
    watchOut: ['Must be idempotent — messages are redelivered', 'Poison messages need a dead-letter queue'],
  },
  scheduler: {
    label: 'Scheduler', icon: 'clock', group,
    blurb: 'Triggers time-based jobs: reminders, batch jobs, reconciliation.',
    useWhen: ['Delayed or recurring tasks'],
    watchOut: ['Exactly-once firing across replicas needs leader election or locking'],
  },
  'ml-model': {
    label: 'Model / ranking', icon: 'spark', group,
    blurb: 'Model serving for ETA, pricing, ranking, recommendations, fraud.',
    useWhen: ['Decisions that improve with data'],
    watchOut: ['Keep a heuristic fallback', 'Feature freshness vs cost'],
  },
};
