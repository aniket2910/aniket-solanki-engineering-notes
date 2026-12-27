import type { ReactNode } from 'react';

/** A quiet bordered box with a small heading, for the side and main columns of the application page. */
export function Panel({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-s">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold tracking-widest text-ink-4 uppercase">{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}
