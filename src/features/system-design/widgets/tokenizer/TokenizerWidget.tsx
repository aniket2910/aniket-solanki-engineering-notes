import { useState } from 'react';
import { TextArea } from '@/design-system/form/Field';
import { Button } from '@/features/system-design/ui/Button';
import { Choice, Controls, Note, Stat } from '../parts';
import { encodingOf, encodings, type EncodingId } from './encodings';
import { TokenPieces } from './TokenPieces';
import { countTokens, countWords } from './tokenize';
import { useTokenizer } from './useTokenizer';

const MAX_CHARS = 5000;

const SAMPLES = [
  { label: 'English', text: 'I am learning how language models read text.' },
  { label: 'Hindi', text: 'मैं सीख रहा हूँ कि भाषा मॉडल टेक्स्ट कैसे पढ़ते हैं।' },
  { label: 'Code', text: 'function add(a, b) {\n    return a + b;\n}' },
  { label: 'Emoji', text: 'Good job 👍 from all of us 👨‍👩‍👧‍👦' },
];

/** Type a text, convert it, and see its tokens in colour with the real OpenAI tokenizers. */
export function TokenizerWidget() {
  const [draft, setDraft] = useState(SAMPLES[0].text);
  const [text, setText] = useState(draft);
  const [encoding, setEncoding] = useState<EncodingId>('o200k_base');
  const [view, setView] = useState<'text' | 'ids'>('text');
  const { result, failed } = useTokenizer(encoding, text);

  const tokens = result ? countTokens(result.pieces) : 0;
  const words = result ? countWords(result.text) : 0;
  const split = result?.pieces.some((p) => p.ids.length > 1);

  return (
    <div>
      <Controls>
        <Choice<EncodingId> label="Tokenizer" value={encoding} options={encodings} onChange={setEncoding} />
      </Controls>
      <TextArea aria-label="Text to convert" className="w-full" maxLength={MAX_CHARS} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type or paste any text" />
      <div className="mt-3">
        <Controls>
          <Button variant="primary" onClick={() => setText(draft)}>Convert to tokens</Button>
          {SAMPLES.map((s) => (
            <Button key={s.label} onClick={() => (setDraft(s.text), setText(s.text))}>{s.label}</Button>
          ))}
        </Controls>
      </div>
      {failed && <Note tone="bad">The tokenizer could not load. Reload the page and try again.</Note>}
      {result && !failed && (
        <div aria-live="polite">
          <div className="w-stats">
            <Stat label="Tokens" value={String(tokens)} />
            <Stat label="Words" value={String(words)} />
            <Stat label="Characters" value={String([...result.text].length)} />
            <Stat label="Tokens per word" value={words ? (tokens / words).toFixed(2) : '-'} />
          </div>
          <div className="mt-4">
            <Controls>
              <Choice label="Show" value={view} options={[{ id: 'text', label: 'Text' }, { id: 'ids', label: 'Token IDs' }]} onChange={setView} />
            </Controls>
          </div>
          <TokenPieces pieces={result.pieces} view={view} />
          <Note>
            This tokenizer is called {encoding} and has {encodingOf(encoding).about}. Each colour is one piece.
            {split && ' Some pieces here need more than one token, because one character was split into smaller parts. Open Token IDs to see them.'}
          </Note>
        </div>
      )}
    </div>
  );
}
