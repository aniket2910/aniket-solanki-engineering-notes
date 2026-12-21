// System-design practice state kept in Postgres through the app server, so the web and desktop apps
// share it: whiteboards by key, drill cards you know, and ticked playbook items. Anything saved in
// this browser's localStorage before is merged in once, then removed.

import { legacyKey, syncedDoc } from '@/shared/lib/syncedDoc';
import type { SystemDesignSpec } from '../content/types';
import { isDesignSpec } from '../canvas/model/serializer';

const ids = (raw: unknown): string[] | null => (Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : null);
const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];

export const drillKnown = syncedDoc<string[]>({ key: 'sd-drill-known', empty: () => [], parse: ids, legacy: legacyKey('sdp:drill:known', ids, union) });

export const playbookDone = syncedDoc<string[]>({ key: 'sd-playbook', empty: () => [], parse: ids, legacy: legacyKey('sdp:playbook', ids, union) });

export type Boards = Record<string, SystemDesignSpec>;

function parseBoards(raw: unknown): Boards | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return Object.fromEntries(Object.entries(raw as Record<string, unknown>).filter(([, v]) => isDesignSpec(v))) as Boards;
}

const BOARD_PREFIX = 'sdp:board:';

/** Old boards were one localStorage key each. */
function legacyBoardKeys(): string[] {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith(BOARD_PREFIX));
  } catch {
    return [];
  }
}

export const boards = syncedDoc<Boards>({
  key: 'sd-boards',
  empty: () => ({}),
  parse: parseBoards,
  legacy: {
    read() {
      const out: Boards = {};
      for (const k of legacyBoardKeys()) {
        try {
          const spec: unknown = JSON.parse(localStorage.getItem(k) ?? 'null');
          if (isDesignSpec(spec)) out[k.slice(BOARD_PREFIX.length)] = spec;
        } catch {
          /* skip a broken one */
        }
      }
      return Object.keys(out).length ? out : null;
    },
    clear: () => legacyBoardKeys().forEach((k) => localStorage.removeItem(k)),
    // A board already on the server wins over this browser's older copy.
    merge: (server, old) => ({ ...old, ...server }),
  },
});
