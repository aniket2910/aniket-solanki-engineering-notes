// Reads every company board on your list and turns the jobs that suit you into leads. No AI is used,
// so this part is free, always live, and works without any provider set up.

import { boardId, SLUG, type Board } from '../../../src/features/scout/model/boards.ts';
import type { Lead } from '../../../src/features/scout/model/types.ts';
import type { Input } from '../../ai/tasks/task.ts';
import { homeOf } from './match.ts';
import { READERS } from './readers.ts';
import { toLead } from './toLead.ts';

const AT_ONCE = 12;

export function boardsIn(input: Input): Board[] {
  return (Array.isArray(input.boards) ? (input.boards as Board[]) : []).filter((b) => b && Object.hasOwn(READERS, b.kind) && typeof b.name === 'string' && SLUG.test(b.slug)).slice(0, 400);
}

export interface BoardsResult {
  read: number;
  /** Boards that did not answer this time. */
  failed: string[];
  /** Every link on each board that answered, to tell which jobs have closed. */
  urls: Map<string, Set<string>>;
}

/** Calls `found` after each board, so jobs show up while the rest are still being read. */
export async function readBoards(input: Input, today: string, signal: AbortSignal, found: (leads: Lead[], done: number, all: number) => void): Promise<BoardsResult> {
  const queue = boardsIn(input);
  const failed: string[] = [];
  /** A board that does not answer gets one more try, after the others. */
  const retried = new Set<Board>();
  const all = queue.length;
  const urls: BoardsResult['urls'] = new Map();
  let [next, done] = [0, 0];
  const worker = async () => {
    while (next < queue.length && !signal.aborted) {
      const board = queue[next++];
      let leads: Lead[] = [];
      try {
        const jobs = await READERS[board.kind](board.slug, homeOf(input)?.code ?? '');
        if (!jobs) throw new Error(`${boardId(board)} not found`);
        urls.set(boardId(board), new Set(jobs.map((p) => p.url)));
        for (const p of jobs) {
          const lead = signal.aborted ? undefined : await toLead(p, { company: board.name, type: board.type, board: boardId(board) }, input, today).catch(() => undefined);
          if (lead) leads.push(lead);
        }
      } catch {
        if (!retried.has(board) && !signal.aborted) {
          retried.add(board);
          queue.push(board);
          continue;
        }
        failed.push(board.name);
        leads = [];
      }
      if (!signal.aborted) found(leads, ++done, all);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return { read: done, failed, urls };
}
