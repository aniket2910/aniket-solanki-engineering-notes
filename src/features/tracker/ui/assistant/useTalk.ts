import { useEffect, useRef, useState } from 'react';
import { joinSpoken } from '../../../voice/joinSpoken';
import { useSpeech } from '../../../voice/useSpeech';

/** A talk-or-type input: hold the mic and what you said fills the box; letting go sends it. */
export function useTalk(onSend: (text: string) => void) {
  const [text, setText] = useState('');
  const spoken = useRef('');
  const speech = useSpeech((said) => {
    spoken.current = joinSpoken(spoken.current, said);
    setText(spoken.current);
  });

  const send = (value = text) => {
    if (value.trim()) onSend(value.trim());
    setText('');
    spoken.current = '';
  };

  // Letting go of the mic sends what was heard.
  const wasListening = useRef(false);
  useEffect(() => {
    if (wasListening.current && !speech.listening && spoken.current.trim()) send(spoken.current);
    if (speech.listening && !wasListening.current) spoken.current = text;
    wasListening.current = speech.listening;
  });

  return { text, setText, speech, send };
}
