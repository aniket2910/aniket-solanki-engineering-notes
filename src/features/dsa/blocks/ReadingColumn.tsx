import type { ReactNode } from 'react';

/** A narrow column for long reading: about 70 characters a line. */
export function ReadingColumn({ children }: { children: ReactNode }) {
  return <article className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-6 py-12 sm:py-16">{children}</article>;
}

export function NoteTitle({ kicker, title, lead }: { kicker: string; title: string; lead?: ReactNode }) {
  return (
    <header className="flex flex-col gap-3">
      <span className="text-xs font-semibold tracking-widest text-accent uppercase">{kicker}</span>
      <h1 className="text-4xl font-semibold text-ink">{title}</h1>
      {lead && <div className="text-lg text-ink-3">{lead}</div>}
    </header>
  );
}
