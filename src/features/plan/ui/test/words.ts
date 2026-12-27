// The words a test uses for where you got stuck, and the direction each one points in.

import type { Stuck } from '../../model/testTypes';

export const STUCK: { id: Stuck; label: string; direction: string }[] = [
  { id: 'start', label: "I couldn't start", direction: 'Work the smallest example by hand and write down each step. Those steps are your first solution. Then open one hint.' },
  { id: 'better', label: 'I only found the brute force', direction: 'Ask what the brute force works out again and again. Storing or skipping that work is usually the better solution.' },
  { id: 'code', label: "I had the idea but couldn't code it", direction: 'Write the steps as plain comments first. Turn one comment at a time into code, and run after each.' },
  { id: 'edge', label: 'Some tests failed', direction: 'Take the failing input and follow your code line by line. Check empty input, one item, repeats and the last index.' },
  { id: 'slow', label: 'I was close but slow', direction: 'Finish it now without the clock. Then solve it again in two days, aiming for half the time.' },
  { id: 'time', label: "I didn't get to it", direction: 'Try it now for 15 minutes before any hint. Next time, read every problem first and begin with the easiest.' },
];
export const stuckOf = (id: Stuck) => STUCK.find((s) => s.id === id)!;
