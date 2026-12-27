import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../design-system/Button';
import { Icon } from '../../design-system/Icon';
import { hrefOf } from '../../features/me/model/links';
import { mePath } from '../../features/me/paths';
import { saveProfile } from '../../features/tracker/model/journal';
import { LANES } from '../../features/tracker/model/lanes';
import type { Lane, Profile } from '../../features/tracker/model/types';
import { apply, useTracker } from '../../features/tracker/store/useTracker';
import { EditDrawer, type Editing } from '../../features/tracker/ui/journal/EditDrawer';
import { ProfileFields } from '../../features/tracker/ui/resume/ProfileFields';

/** Me → Profile: who you are on paper, and how much of your story is written down. */
export default function ProfileView() {
  const { data } = useTracker();
  const [editing, setEditing] = useState<Editing<Profile>>(null);
  const p = data.profile;
  const counts = [
    { to: mePath.experience, label: 'Roles', n: data.roles.length },
    { to: mePath.experience, label: 'Accomplishments', n: data.accomplishments.length },
    { to: mePath.experience, label: 'Stories', n: data.stories.length },
    { to: mePath.skills, label: 'Skill groups', n: p.skills.length },
    { to: mePath.answers, label: 'Answers', n: data.answers.length },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <section className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-2xl font-semibold text-ink">{p.name || 'Add your name'}</h2>
            <p className="text-sm text-ink-3">{[p.email, p.phone, p.location].filter(Boolean).join(' · ') || 'Email, phone and location go on your resume header.'}</p>
          </div>
          <Button onClick={() => setEditing({ item: p, isNew: false })}>
            <Icon name="pencil" size={14} />
            Edit profile
          </Button>
        </div>
        {p.links.length > 0 && (
          <div className="flex flex-wrap gap-3 text-sm">
            {p.links.map((l) => (
              <a key={l.url} href={hrefOf(l.url)} target="_blank" rel="noreferrer">
                {l.label}
              </a>
            ))}
          </div>
        )}
        {(Object.keys(LANES) as Lane[])
          .filter((l) => p.summaries[l])
          .map((l) => (
            <div key={l} className="flex flex-col gap-1">
              <span className="text-xs font-semibold tracking-wide text-ink-4 uppercase">Summary for {LANES[l].toLowerCase()} roles</span>
              <p className="text-sm text-ink-2">{p.summaries[l]}</p>
            </div>
          ))}
        {p.education.length > 0 && (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-wide text-ink-4 uppercase">Education</span>
            {p.education.map((e) => (
              <p key={e} className="text-sm text-ink-2">
                {e}
              </p>
            ))}
          </div>
        )}
      </section>
      <aside className="flex flex-col gap-2">
        {counts.map((c) => (
          <Link key={c.label} to={c.to} className="flex items-center justify-between rounded-m border border-line px-4 py-3 text-sm text-ink-2 no-underline hover:bg-fill">
            {c.label}
            <span className="font-mono text-ink">{c.n}</span>
          </Link>
        ))}
      </aside>
      <EditDrawer editing={editing} noun="profile" valid={() => true} onSave={(d) => apply(saveProfile({ ...d, name: d.name.trim() }))} onClose={() => setEditing(null)}>
        {(d, set) => <ProfileFields value={d} onChange={set} />}
      </EditDrawer>
    </div>
  );
}
