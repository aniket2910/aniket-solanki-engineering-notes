import type { Catalog } from '../types';

const group = 'Data' as const;

export const dataComponents: Catalog = {
  'sql-db': {
    label: 'SQL database', icon: 'database', group,
    blurb: 'Relational DB (PostgreSQL, MySQL): ACID transactions, joins, strong schema.',
    useWhen: ['Money, inventory, bookings — correctness matters', 'Relational data, complex queries'],
    watchOut: ['Write scaling needs sharding', 'Migrations on huge tables'],
  },
  'nosql-db': {
    label: 'NoSQL database', icon: 'grid', group,
    blurb: 'Wide-column / document store (Cassandra, DynamoDB, MongoDB). Scales writes horizontally.',
    useWhen: ['Huge write volume, access by key', 'Time-ordered data per key (messages, events)'],
    watchOut: ['Model per query — no ad-hoc joins', 'Know which consistency level you chose'],
  },
  cache: {
    label: 'Cache', icon: 'bolt', group,
    blurb: 'In-memory store (Redis) for hot data, sessions, counters, geo sets, locks.',
    useWhen: ['Read-heavy hot keys', 'Ephemeral state', 'Atomic counters and locks'],
    watchOut: ['Invalidation and stale reads', 'Memory cost and eviction', 'Hot key on one shard'],
  },
  'geo-index': {
    label: 'Geo index', icon: 'pin', group,
    blurb: 'Spatial index (geohash, H3, S2, quadtree) for "who is near me".',
    useWhen: ['Nearby drivers, restaurants, friends', 'Geofences and surge zones'],
    watchOut: ['Search neighbouring cells at boundaries', 'Density differs across a city'],
  },
  'object-storage': {
    label: 'Object storage', icon: 'archive', group,
    blurb: 'Blob store (S3, GCS) for media, files, backups and data-lake files.',
    useWhen: ['Large immutable blobs', 'Cheap durable archive'],
    watchOut: ['Not for small random updates', 'Upload directly via pre-signed URLs'],
  },
  search: {
    label: 'Search index', icon: 'search', group,
    blurb: 'Inverted index (Elasticsearch, OpenSearch) for text and faceted search.',
    useWhen: ['Full-text search, filters, typeahead'],
    watchOut: ['Eventually consistent with the source of truth', 'Not a primary database'],
  },
  warehouse: {
    label: 'Warehouse', icon: 'chart', group,
    blurb: 'Columnar analytics store (BigQuery, Snowflake, ClickHouse).',
    useWhen: ['Analytics, reporting, ML training data'],
    watchOut: ['Not for serving user requests'],
  },
};
