import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { stateCall } from '../../../shared/lib/stateApi';
import { currentYear, isoToday } from '../../tracker/model/empty';
import { trackPath } from '../../tracker/paths';
import { useTracker } from '../../tracker/store/useTracker';
import { isDue, newsText } from '../model/daily';
import { setDaily } from '../model/edits';
import { parseScout } from '../model/parse';
import { NewJobs } from './NewJobs';
import { scoutInput, targetFor, useLeads } from '../store/useLeads';
import { scoutDoc, startScout, useScoutRun } from '../store/useScout';

type News = ReturnType<typeof newsText>;

const EVERY_MS = 30_000;
let starting = false;

function notify({ title, body }: News) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const n = new Notification(title, { body, tag: 'job-scout' });
  n.onclick = () => {
    window.focus();
    window.location.hash = trackPath.scout;
    n.close();
  };
}

/** Sits in the app frame, on every page: starts the daily run when it is due and tells you what it found. */
export default function DailyScout() {
  const { data, phase } = useTracker();
  const doc = scoutDoc.use();
  const ready = scoutDoc.useStatus() === 'ready' && phase === 'ready';
  const { run, running } = useScoutRun(ready);
  const [news, setNews] = useState<News | null>(null);
  const target = targetFor(data, currentYear());
  const { focus, years, mine, rows } = useLeads(data, target, doc);

  const tick = useEffectEvent(async () => {
    if (starting || running || !isDue(doc.daily, doc.runs[0])) return;
    starting = true;
    try {
      // The web and desktop apps share the data: ask what is stored now, in case the other one ran it.
      const latest = parseScout((await stateCall('job-scout')).body.data);
      if (!latest?.daily || !isDue(latest.daily, latest.runs[0])) return;
      scoutDoc.update(setDaily({ ...latest.daily, lastOn: isoToday() }));
      await startScout(scoutInput(data, target, doc, focus, years, mine));
    } catch {
      /* offline for a moment: the next tick tries again */
    } finally {
      starting = false;
    }
  });

  useEffect(() => {
    if (!ready) return;
    void tick();
    const timer = setInterval(() => void tick(), EVERY_MS);
    return () => clearInterval(timer);
  }, [ready]);

  const tell = useEffectEvent(() => {
    const note = doc.runs.find((r) => r.id === run?.id);
    const watching = document.hasFocus() && window.location.hash.startsWith(`#${trackPath.scout}`);
    if (!note?.fresh || watching) return;
    const found = newsText(note.fresh, rows.filter((r) => r.lead.foundRun === note.id && r.matches).length);
    setNews(found);
    notify(found); // macOS may refuse it (it does for an app run from source), so the message above always shows
  });
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !running) tell();
    was.current = running;
  }, [running]);

  return news && <NewJobs {...news} onClose={() => setNews(null)} />;
}
