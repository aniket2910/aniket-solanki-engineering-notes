import type { ComponentType } from 'react';
import { useParams } from 'react-router-dom';
import { steps } from '@content/playground/thundering-herd.ts';
import { PageHeader } from '@/design-system/Page';
import { HerdLab } from '@/features/playground/herd/HerdLab';
import { HerdNotes } from '@/features/playground/herd/HerdNotes';
import { problems } from '@/features/playground/problems';
import NotFoundPage from '../NotFoundPage';

function ThunderingHerd() {
  return (
    <>
      <ol className="grid gap-6 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-col gap-1">
            <span className="font-mono text-sm text-accent">{i + 1}</span>
            <h2 className="font-semibold text-ink">{s.title}</h2>
            <p className="text-sm text-ink-3">{s.text}</p>
          </li>
        ))}
      </ol>
      <HerdLab />
      <HerdNotes />
    </>
  );
}

const LABS: Record<string, ComponentType> = { 'thundering-herd': ThunderingHerd };

export default function PlaygroundProblemPage() {
  const { slug } = useParams();
  const problem = problems.find((p) => p.slug === slug);
  const Lab = problem && LABS[problem.slug];
  if (!problem || !Lab) return <NotFoundPage />;
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-6 py-12">
      <PageHeader eyebrow="Playground" title={problem.title} lead={problem.blurb} />
      <Lab />
    </div>
  );
}
