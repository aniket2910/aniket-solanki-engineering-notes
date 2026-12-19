export interface EstimateInput {
  dau: number;
  writesPerUser: number;
  readsPerWrite: number;
  sizeKb: number;
  retentionYears: number;
  peakFactor: number;
}

const SECONDS_PER_DAY = 86_400;

/** Pure maths behind the calculator — easy to unit test and reuse. */
export function estimate(i: EstimateInput) {
  const writesPerDay = i.dau * i.writesPerUser;
  const writeQps = writesPerDay / SECONDS_PER_DAY;
  const readQps = writeQps * i.readsPerWrite;
  const bytesPerDay = writesPerDay * i.sizeKb * 1024;
  return {
    writeQps,
    writePeak: writeQps * i.peakFactor,
    readQps,
    readPeak: readQps * i.peakFactor,
    storagePerDay: bytesPerDay,
    storageTotal: bytesPerDay * 365 * i.retentionYears * 3, // ×3 replication
    egress: readQps * i.peakFactor * i.sizeKb * 1024,
  };
}

export function humanNumber(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  return n.toFixed(n < 10 ? 1 : 0);
}

export function humanBytes(b: number) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let i = 0;
  while (b >= 1024 && i < units.length - 1) {
    b /= 1024;
    i++;
  }
  return `${b.toFixed(b < 10 ? 1 : 0)} ${units[i]}`;
}

/** Turn numbers into the design decisions they imply. */
export function decisions(r: ReturnType<typeof estimate>): string[] {
  const out: string[] = [];
  if (r.writePeak > 10_000) out.push('Peak writes exceed what one relational primary comfortably takes → shard, or use a write-optimised store (Cassandra/DynamoDB) or buffer through a log (Kafka).');
  else out.push('Peak writes fit a single well-tuned relational primary → keep PostgreSQL; add replicas for HA.');
  if (r.readPeak > 50_000) out.push('Read peak is high → cache hot reads (Redis) and add read replicas; push static content to a CDN.');
  if (r.readPeak / Math.max(r.writePeak, 1) >= 10) out.push('Read-heavy (≥10:1) → optimise the read path: caching, denormalised read models, CDN.');
  if (r.storageTotal > 50 * 1024 ** 4) out.push('Storage beyond ~50 TB → tier data: hot in the DB, cold in object storage; plan sharding early.');
  if (r.egress > 1024 ** 3) out.push('Egress over ~1 GB/s → bandwidth and CDN cost dominate; compress and cache at the edge.');
  return out;
}
