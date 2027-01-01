import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export interface WidgetDef {
  title: string;
  caption: string;
  Component: LazyExoticComponent<ComponentType>;
}

/** Factory: each widget is code-split and only downloaded when a page embeds it. */
const widget = <K extends string>(title: string, caption: string, load: () => Promise<Record<K, ComponentType>>, name: K): WidgetDef => ({
  title,
  caption,
  Component: lazy(() => load().then((m) => ({ default: m[name] }))),
});

/** Embed in Markdown with a fenced block: ```widget kafka``` */
export const widgets: Record<string, WidgetDef> = {
  kafka: widget('Kafka: partitions & consumer groups', 'Same key → same partition → ordered. Add consumers and watch partitions rebalance.', () => import('./kafka/KafkaWidget'), 'KafkaWidget'),
  queue: widget('Work queue: retries & dead letters', 'Break a worker and watch messages get redelivered, then parked in the DLQ.', () => import('./queue/QueueWidget'), 'QueueWidget'),
  estimation: widget('Back-of-the-envelope calculator', 'Change the inputs; the decisions underneath update with them.', () => import('./estimation/EstimationWidget'), 'EstimationWidget'),
  osi: widget('OSI: encapsulation, layer by layer', 'Each layer wraps the data from the layer above with its own header.', () => import('./osi/OsiWidget'), 'OsiWidget'),
  'load-balancer': widget('Load balancing algorithms', 'Switch algorithms, take a server down, compare the spread.', () => import('./load-balancer/LoadBalancerWidget'), 'LoadBalancerWidget'),
  cap: widget('CAP: what happens during a partition', 'Cut the network, then choose consistency or availability.', () => import('./cap/CapWidget'), 'CapWidget'),
  'hash-ring': widget('Consistent hashing vs modulo', 'Add or remove a server and count how many keys move.', () => import('./hash-ring/HashRingWidget'), 'HashRingWidget'),
  architecture: widget('Monolith vs microservices', 'Run the same scenario against both and compare the blast radius.', () => import('./architecture/ArchitectureWidget'), 'ArchitectureWidget'),
  deploy: widget('From commit to production', 'Step through a GitLab pipeline, the registry, and a Kubernetes rolling update.', () => import('./deploy/DeployPipelineWidget'), 'DeployPipelineWidget'),
  http: widget('HTTP request explorer', 'Pick a method and an outcome; see the exchange and the semantics.', () => import('./http/HttpWidget'), 'HttpWidget'),
  tokenizer: widget('Tokenizer', 'Type any text, convert it, and see how a model splits it. It runs on your computer, so the text is not sent anywhere.', () => import('./tokenizer/TokenizerWidget'), 'TokenizerWidget'),
};
