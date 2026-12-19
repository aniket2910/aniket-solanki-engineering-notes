import { lazy, Suspense } from 'react';
import { useParams } from 'react-router-dom';
import { content } from '@/features/system-design/content/repository';
import { DocLayout } from '@/features/system-design/docs/DocLayout';
import { stripLeadingTitle } from '@/features/system-design/docs/extractToc';
import NotFoundPage from '../NotFoundPage';
import { SYSTEM_TABS, SystemHeader, type SystemTab } from './systems/SystemHeader';
import './pages.css';

const ReferenceCanvas = lazy(() => import('@/features/system-design/canvas/ReferenceCanvas').then((m) => ({ default: m.ReferenceCanvas })));
const PracticeCanvas = lazy(() => import('@/features/system-design/canvas/PracticeCanvas').then((m) => ({ default: m.PracticeCanvas })));

const asTab = (value?: string): SystemTab => (SYSTEM_TABS as readonly string[]).includes(value ?? '') ? (value as SystemTab) : 'notes';

export function SystemPage() {
  const { slug = '', tab } = useParams();
  const system = content.system(slug);
  if (!system || system.meta.status === 'planned') return <NotFoundPage />;

  const { meta, notes, design } = system;
  const active = asTab(tab);

  return (
    <div className={active === 'notes' ? 'system' : 'workspace'}>
      <SystemHeader meta={meta} tab={active} />
      {active === 'notes' && (
        <DocLayout
          eyebrow={`Case study · ${meta.difficulty}`}
          title={meta.title.split(' (')[0]}
          lead={meta.summary}
          body={stripLeadingTitle(notes ?? '_Notes coming soon._')}
        />
      )}
      <Suspense fallback={<div className="canvas-loading" />}>
        {active === 'design' && design && <ReferenceCanvas key={slug} design={design} />}
        {active === 'practice' && <PracticeCanvas key={slug} storageKey={slug} meta={meta} reference={design} />}
      </Suspense>
    </div>
  );
}
