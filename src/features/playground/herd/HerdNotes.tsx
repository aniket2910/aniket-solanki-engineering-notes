import { Link } from 'react-router-dom';
import { followUps, limits, reading, say } from '@content/playground/thundering-herd.ts';
import { Section } from '@/design-system/Page';
import { Markdown } from '@/features/dsa/blocks/Markdown';

/** Below the simulator: how to say it, the follow-ups, and what the model leaves out. */
export function HerdNotes() {
  return (
    <div className="flex max-w-3xl flex-col gap-12">
      <Section title="How to say it in an interview">
        <p className="text-lg text-ink-2">{say}</p>
      </Section>
      <Section title="Follow-up questions">
        <div className="flex flex-col">
          {followUps.map((f) => (
            <details key={f.q} className="border-t border-line py-4 last:border-b">
              <summary className="cursor-pointer font-medium text-ink">{f.q}</summary>
              <Markdown text={f.a} className="mt-3" />
            </details>
          ))}
        </div>
      </Section>
      <Section title="What this model leaves out">
        <p className="text-ink-2">{limits}</p>
      </Section>
      <Section title="Read next">
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {reading.map((r) => (
            <li key={r.to}><Link to={r.to}>{r.label}</Link></li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
