import { useMemo } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { Prec } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { useTheme } from '../../../shared/hooks/useTheme';

type Props = { value: string; onChange?: (v: string) => void; onRun?: () => void; readOnly?: boolean; minHeight?: string };

// Lets the editor sit on the app's surface colour and font instead of CodeMirror's own.
const surface = EditorView.theme({
  '&': { backgroundColor: 'transparent', fontSize: '13px' },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none' },
  '.cm-content, .cm-gutters': { fontFamily: 'var(--mono)' },
});

export function CodeEditor({ value, onChange, onRun, readOnly = false, minHeight = '280px' }: Props) {
  const { theme } = useTheme();
  const extensions = useMemo(
    () => [
      javascript({ typescript: true }),
      surface,
      Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (onRun?.(), true) }])),
    ],
    [onRun],
  );
  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      readOnly={readOnly}
      editable={!readOnly}
      theme={theme}
      minHeight={minHeight}
      extensions={extensions}
      basicSetup={{ foldGutter: false, highlightActiveLine: !readOnly, highlightActiveLineGutter: !readOnly }}
      className="overflow-hidden rounded-m border border-line bg-surface"
    />
  );
}
