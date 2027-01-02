import { Link } from 'react-router-dom';
import { Icon } from '@/design-system/Icon';
import { Page, PageHeader } from '@/design-system/Page';
import { Stagger, StaggerItem } from '@/design-system/Stagger';
import { chapterPath, chapters } from '@/features/ai-engineer/chapters';

/** The AI Engineer course: every chapter, in reading order. */
export default function CoursePage() {
  return (
    <Page>
      <PageHeader
        eyebrow="Course · in progress"
        title="AI Engineer"
        lead="How AI works and how to build products with it, in simple English. New chapters are added one by one."
      />
      <Stagger className="flex flex-col border-t border-line-strong">
        {chapters.map((c) => (
          <StaggerItem key={c.slug}>
            <Link to={chapterPath(c.slug)} className="group grid grid-cols-[2.5rem_1fr_1.25rem] items-center gap-4 border-b border-line px-1 py-5 hover:no-underline">
              <span className="font-mono text-xs text-ink-4">{c.number}</span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-lg font-semibold text-ink transition-colors group-hover:text-accent">{c.title}</span>
                <span className="text-sm text-ink-3">{c.summary}</span>
              </span>
              <Icon name="chevronRight" size={16} className="text-ink-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </Page>
  );
}
