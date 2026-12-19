import type { Catalog } from '../types';

export const platformComponents: Catalog = {
  coordination: {
    label: 'Coordination', icon: 'nodes', group: 'Platform',
    blurb: 'Consensus store (ZooKeeper, etcd) for config, leader election, discovery, locks.',
    useWhen: ['Leader election, shard maps, strongly consistent locks'],
    watchOut: ['Small data only; consensus limits write throughput'],
  },
  monitoring: {
    label: 'Monitoring', icon: 'pulse', group: 'Platform',
    blurb: 'Metrics, logs, traces and alerting (Prometheus, Grafana, OpenTelemetry).',
    useWhen: ['Always — mention it in every wrap-up'],
    watchOut: ['Metric label cardinality'],
  },
  auth: {
    label: 'Auth', icon: 'lock', group: 'Platform',
    blurb: 'Login, tokens (OAuth / JWT), sessions, permissions.',
    useWhen: ['Any user-facing system'],
    watchOut: ['Revoking stateless JWTs', 'Validate tokens at the gateway'],
  },
  'third-party': {
    label: 'Third-party API', icon: 'link', group: 'External',
    blurb: 'External provider: payments, maps, SMS, email.',
    useWhen: ['Non-core capabilities you should not build'],
    watchOut: ['Timeouts, retries, idempotency keys', 'Plan for vendor outages'],
  },
  'push-notification': {
    label: 'Push (APNs / FCM)', icon: 'bell', group: 'External',
    blurb: 'Platform push services that wake or notify mobile apps.',
    useWhen: ['The user is not connected'],
    watchOut: ['Best-effort and rate-limited'],
  },
  note: {
    label: 'Note', icon: 'note', group: 'Platform',
    blurb: 'Free-form annotation: assumptions, numbers, open questions.',
    useWhen: ['Writing estimates or assumptions on the board'],
    watchOut: [],
  },
};
