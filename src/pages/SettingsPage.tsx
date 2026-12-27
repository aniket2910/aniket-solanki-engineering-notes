import type { ReactNode } from 'react';
import { Page, PageHeader } from '../design-system/Page';
import { Segmented } from '../design-system/Segmented';
import { AiSettings } from '../features/ai/ui/AiSettings';
import { MemorySettings } from '../features/ai/ui/MemorySettings';
import { StorageSettings } from '../features/tracker/ui/layout/StorageSettings';
import { useTheme, type Theme } from '../shared/hooks/useTheme';

const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

function Row({ title, blurb, children }: { title: string; blurb: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-line py-6 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="max-w-md">
        <p className="font-medium text-ink">{title}</p>
        <p className="text-sm text-ink-3">{blurb}</p>
      </div>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  return (
    <Page>
      <PageHeader eyebrow="Settings" title="Make it yours." />
      <div className="rounded-lg border border-line bg-surface px-6">
        <Row title="Appearance" blurb="Follows your system until you pick one.">
          <Segmented id="theme" label="Theme" value={theme} options={THEMES} onChange={setTheme} />
        </Row>
        <Row title="Your tracker data" blurb="Kept in Postgres, shared by the web and desktop apps: your tracker, DSA revision progress and system-design boards. Start it with docker compose up -d db, or point DATABASE_URL at another one.">
          <StorageSettings />
        </Row>
      </div>
      <div className="mt-8 flex flex-col gap-5 rounded-lg border border-line bg-surface p-6">
        <div className="max-w-xl">
          <p className="font-medium text-ink">AI</p>
          <p className="text-sm text-ink-3">
            Optional. The assistant, debriefs, company research, interview prep, round reviews, the journal, resume tailoring and the weekly read. You confirm every change, and every feature also works by hand.
          </p>
        </div>
        <AiSettings />
      </div>
      <div className="mt-8 flex flex-col gap-5 rounded-lg border border-line bg-surface p-6">
        <div className="max-w-xl">
          <p className="font-medium text-ink">Local memory</p>
          <p className="text-sm text-ink-3">
            Your applications, rounds, journal and the Read notes, embedded by a local model and kept in pgvector, in the same Postgres as the tracker. Paid calls get only the closest few, summarised by your local model when one is set.
          </p>
        </div>
        <MemorySettings />
      </div>
    </Page>
  );
}
