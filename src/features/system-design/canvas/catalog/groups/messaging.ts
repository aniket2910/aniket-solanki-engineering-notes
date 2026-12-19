import type { Catalog } from '../types';

const group = 'Messaging' as const;

export const messagingComponents: Catalog = {
  queue: {
    label: 'Message queue', icon: 'queue', group,
    blurb: 'Point-to-point work queue (SQS, RabbitMQ): each message handled once.',
    useWhen: ['Decoupling slow work from requests', 'Load levelling, retries, delayed jobs'],
    watchOut: ['At-least-once → idempotent consumers', 'Ordering usually not guaranteed'],
  },
  stream: {
    label: 'Event stream', icon: 'stream', group,
    blurb: 'Durable, partitioned, replayable log (Kafka). Many consumer groups read independently.',
    useWhen: ['High-throughput events', 'Fan-out to many consumers', 'CDC, event sourcing, replay'],
    watchOut: ['Ordering only within a partition', 'Operational complexity; watch consumer lag'],
  },
  'pub-sub': {
    label: 'Pub/Sub', icon: 'broadcast', group,
    blurb: 'Fire-and-forget fan-out (Redis Pub/Sub, SNS).',
    useWhen: ['Pushing an event to whichever node holds a connection'],
    watchOut: ['Often not durable — offline subscribers miss messages'],
  },
};
