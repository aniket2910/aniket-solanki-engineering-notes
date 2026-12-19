import type { ReactNode } from 'react';

type HeaderProps = { eyebrow: string; title: string; lead?: string };

/** The reading column every page sits in. */
export function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-6 py-14 sm:py-20">{children}</div>;
}

/** Eyebrow, one headline, one line of context. Nothing else above the fold. */
export function PageHeader({ eyebrow, title, lead }: HeaderProps) {
  return (
    <header className="flex max-w-2xl flex-col gap-4">
      <span className="text-xs font-semibold tracking-widest text-accent uppercase">{eyebrow}</span>
      <h1 className="text-4xl font-semibold text-ink sm:text-5xl">{title}</h1>
      {lead && <p className="text-lg text-ink-3">{lead}</p>}
    </header>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-sm font-semibold text-ink-3">{title}</h2>
      {children}
    </section>
  );
}
