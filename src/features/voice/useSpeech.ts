// G1, G2: the browser's own speech recognition, as press-and-hold dictation. Chrome and Edge send
// the audio to their vendor's servers to turn it into text; Safari can do it on the device. Where
// the browser has none, or in the desktop app, every voice control stays hidden and typing works
// as before.

import { useEffect, useRef, useState } from 'react';

type Alt = { transcript: string };
type Result = { isFinal: boolean; 0: Alt };
type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<Result> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type Ctor = new () => Recognition;

const ctor = (): Ctor | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor; desktop?: { isDesktop?: boolean } };
  // The desktop app's Chromium has the API but no speech service key, so it always fails with
  // `network`. Report no support there, which hides every voice control.
  if (w.desktop?.isDesktop) return undefined;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

const ERRORS: Record<string, string> = {
  'not-allowed': 'The microphone is blocked. Allow it for this page in the browser.',
  'service-not-allowed': 'This browser does not allow speech recognition here.',
  'audio-capture': 'No microphone was found.',
  network: 'Speech recognition needs a connection in this browser.',
};

export type Speech = { supported: boolean; listening: boolean; interim: string; error: string; start: () => void; stop: () => void };

/** Dictation that hands each finished phrase to `onText`; `interim` is what is being heard right now. */
export function useSpeech(onText: (text: string) => void): Speech {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const rec = useRef<Recognition | null>(null);
  const handler = useRef(onText);
  useEffect(() => {
    handler.current = onText;
  }, [onText]);
  useEffect(() => () => rec.current?.abort(), []);

  const start = () => {
    const Rec = ctor();
    if (!Rec || rec.current) return;
    const r = new Rec();
    r.continuous = true;
    r.interimResults = true;
    r.lang = navigator.language || 'en-US';
    r.onresult = (e) => {
      let done = '';
      let now = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) done += res[0].transcript;
        else now += res[0].transcript;
      }
      if (done.trim()) handler.current(done.trim());
      setInterim(now.trim());
    };
    r.onerror = (e) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') setError(ERRORS[e.error] ?? `Speech recognition stopped (${e.error}).`);
    };
    r.onend = () => {
      rec.current = null;
      setListening(false);
      setInterim('');
    };
    rec.current = r;
    setError('');
    setListening(true);
    try {
      r.start();
    } catch {
      rec.current = null;
      setListening(false);
    }
  };

  return { supported: !!ctor(), listening, interim, error, start, stop: () => rec.current?.stop() };
}
