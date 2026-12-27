import { useState, type FormEvent } from 'react';
import { Button } from '../../../design-system/Button';
import { TextInput } from '../../../design-system/form/Field';
import { IconButton } from '../../../design-system/IconButton';
import { AiStatus } from '../../tracker/ui/ai/AiStatus';
import { boardId, boardsOf, STARTER_BOARDS, type Board } from '../model/boards';
import { addBoard, removeBoard } from '../model/edits';
import { findBoard, scoutDoc } from '../store/useScout';

type Props = { boards: Board[]; removed: string[] };

/** The companies whose own job boards are read on every run. Paste a careers link to add one. */
export function CompaniesPanel({ boards, removed }: Props) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [added, setAdded] = useState('');
  const list = boardsOf(boards, removed);
  const gone = STARTER_BOARDS.filter((b) => removed.includes(boardId(b)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setAdded('');
    try {
      const { board, jobs } = await findBoard(url);
      scoutDoc.update(addBoard(board));
      setAdded(`${board.name} added: ${jobs} open jobs on its board right now.`);
      setUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that link.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Companies I follow" className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6 shadow-s">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="font-semibold text-ink">Companies I follow</h2>
          <p className="text-sm text-ink-3">{list.length} company job boards are read on every run. Himalayas, Workable, SmartRecruiters and Amazon Jobs are also searched by your skills, so other companies count too. This is free and uses no AI.</p>
        </div>
        <Button small aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Done' : 'Change'}
        </Button>
      </div>
      {open && (
        <>
          <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <TextInput aria-label="Careers page link" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a careers link, for example jobs.ashbyhq.com/company" className="min-w-0 flex-1" />
              <Button type="submit" variant="primary" disabled={busy || !url.trim()}>
                Add
              </Button>
            </div>
            <p className="text-xs text-ink-4">Works with Greenhouse, Lever, Ashby and SmartRecruiters boards. New companies found by a search are added for you when their board can be read.</p>
            <AiStatus busy={busy} error={error} working="Reading the board…" />
            {added && <p role="status" className="text-sm text-accent">{added}</p>}
          </form>
          <ul className="flex max-h-72 flex-wrap gap-1.5 overflow-y-auto">
            {list.map((b) => (
              <li key={boardId(b)} className="inline-flex items-center gap-1 rounded-full bg-fill py-0.5 pr-1 pl-3 text-sm text-ink-2">
                {b.name}
                <IconButton icon="close" small label={`Stop following ${b.name}`} onClick={() => scoutDoc.update(removeBoard(b))} />
              </li>
            ))}
          </ul>
          {gone.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-ink-4">Removed:</span>
              {gone.map((b) => (
                <Button key={boardId(b)} variant="ghost" small onClick={() => scoutDoc.update(addBoard(b))}>
                  Add {b.name} back
                </Button>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
