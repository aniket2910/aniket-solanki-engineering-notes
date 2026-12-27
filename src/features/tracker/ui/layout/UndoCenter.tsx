import { AnimatePresence } from 'motion/react';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Toast } from '../../../../design-system/Toast';
import { step } from '../../store/undo';
import { dismissNotice, useTracker } from '../../store/useTracker';

const SHOWN_FOR = 8000;
const NOT_TEXT = /^(checkbox|radio|range|button|file|color)$/;

/** In a text field ⌘Z belongs to the text; in an open drawer or dialog nothing behind it should change. */
const busy = (t: EventTarget | null) =>
  !!document.querySelector('[role="dialog"]') ||
  (t instanceof HTMLElement && (t.isContentEditable || t.tagName === 'TEXTAREA' || (t instanceof HTMLInputElement && !NOT_TEXT.test(t.type))));

/** ⌘Z and ⇧⌘Z (or Ctrl) on Track, Me and Settings, and the message with an Undo button after a delete. */
export default function UndoCenter() {
  const { notice } = useTracker();
  const { pathname } = useLocation();
  const here = /^\/(me|track|settings)(\/|$)/.test(pathname);

  useEffect(() => {
    if (!here) return;
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const redo = (key === 'z' && e.shiftKey) || (key === 'y' && e.ctrlKey);
      if (!(e.metaKey || e.ctrlKey) || e.altKey || (key !== 'z' && !redo) || e.defaultPrevented || busy(e.target)) return;
      e.preventDefault();
      step(redo ? 'redo' : 'undo');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [here]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(dismissNotice, SHOWN_FOR);
    return () => window.clearTimeout(t);
  }, [notice]);

  return (
    <AnimatePresence>
      {here && notice && <Toast key="notice" text={notice.text} action={notice.action === 'undo' ? 'Undo' : 'Redo'} onAction={() => step(notice.action)} onClose={dismissNotice} />}
    </AnimatePresence>
  );
}
