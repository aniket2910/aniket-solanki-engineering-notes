import type { Catalog } from '../types';

const group = 'Clients & edge' as const;

export const edgeComponents: Catalog = {
  'client-mobile': {
    label: 'Mobile app', icon: 'phone', group,
    blurb: 'iOS / Android client, often holding a persistent connection for real-time features.',
    useWhen: ['Users are on the move (rides, delivery, chat)', 'You need GPS, push or offline caching'],
    watchOut: ['Old app versions live for years — version your APIs', 'Flaky networks: retries + idempotency'],
  },
  'client-web': {
    label: 'Web client', icon: 'monitor', group,
    blurb: 'Browser SPA or server-rendered site.',
    useWhen: ['Dashboards, admin tools, content consumption'],
    watchOut: ['Serve static assets from a CDN', 'CORS and token handling'],
  },
  dns: {
    label: 'DNS', icon: 'signpost', group,
    blurb: 'Resolves names to IPs; can route by geography or latency.',
    useWhen: ['Multi-region routing (GeoDNS)', 'Coarse region failover'],
    watchOut: ['TTL caching makes failover slow', 'Not a load balancer — answers are cached'],
  },
  cdn: {
    label: 'CDN', icon: 'globe', group,
    blurb: 'Edge cache for static and media content close to users.',
    useWhen: ['Images, video segments, JS/CSS bundles', 'Read-heavy public content'],
    watchOut: ['Invalidation — prefer versioned URLs', 'Egress cost', 'Personalised content caches poorly'],
  },
  'load-balancer': {
    label: 'Load balancer', icon: 'split', group,
    blurb: 'Spreads traffic across healthy instances (L4 = TCP, L7 = HTTP-aware).',
    useWhen: ['Any horizontally scaled stateless tier', 'Health checks and zero-downtime deploys'],
    watchOut: ['Must itself be redundant', 'Sticky sessions break even distribution'],
  },
  'api-gateway': {
    label: 'API gateway', icon: 'gateway', group,
    blurb: 'Single entry point: auth, rate limiting, routing, request shaping.',
    useWhen: ['Many services behind one public API', 'Cross-cutting concerns: auth, quotas, logging'],
    watchOut: ['An extra hop of latency', 'Becomes a god-object if business logic creeps in'],
  },
  'rate-limiter': {
    label: 'Rate limiter', icon: 'gauge', group,
    blurb: 'Caps requests per user, IP or key (token bucket, sliding window).',
    useWhen: ['Abuse, scraping, retry storms', 'Fair usage across tenants'],
    watchOut: ['Distributed counters need a shared store', 'Decide fail-open vs fail-closed'],
  },
};
