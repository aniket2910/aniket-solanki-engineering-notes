/** Deterministic string hash → [0, 1) position on the ring (FNV-1a). */
export function position(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Final avalanche (murmur3 fmix32) so similar strings like key-1, key-2 spread around the ring.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 2 ** 32;
}

export const KEYS = Array.from({ length: 24 }, (_, i) => `key-${i}`);

export interface Point {
  server: string;
  pos: number;
}

export function ringPoints(servers: string[], vnodes: number): Point[] {
  return servers
    .flatMap((s) => Array.from({ length: vnodes }, (_, v) => ({ server: s, pos: position(`${s}#${v}`) })))
    .sort((a, b) => a.pos - b.pos);
}

/** Consistent hashing: first point clockwise from the key. */
export function ownerOnRing(key: string, points: Point[]): string {
  const p = position(key);
  return (points.find((pt) => pt.pos >= p) ?? points[0]).server;
}

/** Naive placement: hash % N. */
export function ownerByModulo(key: string, servers: string[]): string {
  return servers[Math.floor(position(key) * 1e6) % servers.length];
}

export const moved = (before: Record<string, string>, after: Record<string, string>) => KEYS.filter((k) => before[k] !== after[k]).length;

export interface Assignment {
  ring: Record<string, string>;
  mod: Record<string, string>;
}

/** Who owns every key under both strategies, for a given server set. */
export function assign(servers: string[], vnodes: number): Assignment {
  const points = ringPoints(servers, vnodes);
  return {
    ring: Object.fromEntries(KEYS.map((k) => [k, ownerOnRing(k, points)])),
    mod: Object.fromEntries(KEYS.map((k) => [k, ownerByModulo(k, servers)])),
  };
}
