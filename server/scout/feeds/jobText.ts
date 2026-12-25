// The full text of one posting on a company board. Many boards build their pages in the browser, so
// the page itself has no text to read; the board's own feed does.

import { boardFromUrl, SLUG, type BoardKind } from '../../../src/features/scout/model/boards.ts';
import { READERS } from './readers.ts';

/** `board` ("kind:slug") is for companies that show their board under their own web address. */
export async function jobText(url: string, board = ''): Promise<string> {
  const [kind, slug] = [board.slice(0, board.indexOf(':')), board.slice(board.indexOf(':') + 1)];
  const at = boardFromUrl(url) ?? (Object.hasOwn(READERS, kind) && SLUG.test(slug) ? { kind: kind as BoardKind, slug } : undefined);
  if (!at) return '';
  try {
    const job = (await READERS[at.kind](at.slug, ''))?.find((p) => p.url === url);
    return job ? (typeof job.text === 'string' ? job.text : await job.text()) : '';
  } catch {
    return '';
  }
}
