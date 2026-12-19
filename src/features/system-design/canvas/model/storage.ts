import type { SystemDesignSpec } from '../../content/types';
import { safeStorage } from '@/shared/lib/safeStorage';
import { isDesignSpec } from './serializer';

/** Where practice boards are persisted. Swap the implementation (e.g. a backend) without touching UI code. */
export interface BoardStorage {
  load(key: string): SystemDesignSpec | null;
  save(key: string, spec: SystemDesignSpec): void;
  clear(key: string): void;
}

const PREFIX = 'sdp:board:';

export const localBoardStorage: BoardStorage = {
  load(key) {
    try {
      const parsed: unknown = JSON.parse(safeStorage.get(PREFIX + key) ?? 'null');
      return isDesignSpec(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },
  save: (key, spec) => safeStorage.set(PREFIX + key, JSON.stringify(spec)),
  clear: (key) => safeStorage.remove(PREFIX + key),
};

/** Download a board as a JSON file. */
export function downloadSpec(spec: SystemDesignSpec, fileName: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(spec, null, 2)], { type: 'application/json' }));
  const anchor = Object.assign(document.createElement('a'), { href: url, download: fileName });
  anchor.click();
  URL.revokeObjectURL(url);
}

/** Read and validate a board JSON file chosen by the user. */
export async function readSpecFile(file: File): Promise<SystemDesignSpec> {
  const parsed: unknown = JSON.parse(await file.text());
  if (!isDesignSpec(parsed)) throw new Error('Expected JSON with "nodes" and "edges" arrays.');
  return parsed;
}
