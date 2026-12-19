import { motion } from 'motion/react';
import { Button } from '../../../../design-system/Button';
import { IconButton } from '../../../../design-system/IconButton';
import { ease } from '../../../../design-system/motion';
import type { Toast } from './useBoardMove';

/** "Moved to Interviewing · Undo", bottom centre, gone after a few seconds. */
export function MoveToast({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease } }}
      exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
      className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-surface py-1.5 pr-1.5 pl-5 text-sm text-ink shadow-island"
    >
      {toast.text}
      <Button small variant="secondary" onClick={toast.undo}>
        Undo
      </Button>
      <IconButton icon="close" label="Dismiss" small onClick={onClose} />
    </motion.div>
  );
}
