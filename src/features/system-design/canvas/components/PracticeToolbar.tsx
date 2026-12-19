import { useRef } from 'react';
import { IconButton } from '@/features/system-design/ui/Button';
import { Divider, Island } from '@/features/system-design/ui/Island';
import type { HistoryApi } from '../hooks/useHistory';
import { TimerControl } from './TimerControl';

interface PracticeToolbarProps {
  history: HistoryApi;
  libraryOpen: boolean;
  briefOpen: boolean;
  hasReference: boolean;
  onToggleLibrary: () => void;
  /** Omit to hide the brief button (interview mode). */
  onToggleBrief?: () => void;
  onLoadReference: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onClear: () => void;
}

/** Top-centre toolbar for practice boards. Pure presentation — every action is passed in. */
export function PracticeToolbar(props: PracticeToolbarProps) {
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <Island className="toolbar" role="toolbar" aria-label="Board tools">
      <IconButton icon="sidebar" label="Component library" active={props.libraryOpen} onClick={props.onToggleLibrary} />
      {props.onToggleBrief && <IconButton icon="list" label="Brief & checklist" active={props.briefOpen} onClick={props.onToggleBrief} />}
      <IconButton icon="undo" label="Undo (⌘Z)" onClick={props.history.undo} disabled={!props.history.canUndo} />
      <IconButton icon="redo" label="Redo (⇧⌘Z)" onClick={props.history.redo} disabled={!props.history.canRedo} />
      <Divider />
      <TimerControl />
      <Divider />
      {props.hasReference && <IconButton icon="layers" label="Load the reference design" onClick={props.onLoadReference} />}
      <IconButton icon="download" label="Export board as JSON" onClick={props.onExport} />
      <IconButton icon="upload" label="Import board JSON" onClick={() => fileInput.current?.click()} />
      <IconButton icon="trash" label="Clear board" tone="danger" onClick={props.onClear} />
      <input
        ref={fileInput}
        type="file"
        accept="application/json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) props.onImport(file);
          e.target.value = '';
        }}
      />
    </Island>
  );
}
