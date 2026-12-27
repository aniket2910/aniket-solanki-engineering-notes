import { useEffect, useRef, type PointerEvent, type RefObject } from 'react';
import { pan, zoom, type Span } from '../model/line';

interface Options {
  /** The drawing, and where the plot begins and how wide it is, in pixels. */
  svg: RefObject<SVGSVGElement | null>;
  left: number;
  width: number;
  full: Span;
  set: (next: (s: Span) => Span) => void;
  onHover: (x: number | undefined) => void;
  onPick: (x: number) => void;
}

const DRAG = 4;

/** Drag to move, pinch or Ctrl/⌘ + wheel to zoom, tap to pick. A plain wheel still scrolls the page. */
export function useGestures({ svg, left, width, full, set, onHover, onPick }: Options) {
  const fingers = useRef(new Map<number, number>());
  const moved = useRef(false);
  const xOf = (clientX: number) => clientX - (svg.current?.getBoundingClientRect().left ?? 0) - left;

  useEffect(() => {
    const el = svg.current;
    if (!el || !width) return;
    const onWheel = (e: WheelEvent) => {
      const zooming = e.ctrlKey || e.metaKey;
      if (!zooming && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const share = (e.clientX - el.getBoundingClientRect().left - left) / width;
      set((s) => (zooming ? zoom(s, Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.01), s.from + share * (s.to - s.from), full) : pan(s, (e.deltaX / width) * (s.to - s.from), full)));
    };
    el.addEventListener('wheel', onWheel, { passive: false }); // React's own wheel handler can't stop the page from zooming
    return () => el.removeEventListener('wheel', onWheel);
  }, [svg, left, width, full, set]);

  const onPointerDown = (e: PointerEvent) => {
    fingers.current.set(e.pointerId, e.clientX);
    if (fingers.current.size === 1) moved.current = false;
  };
  const onPointerMove = (e: PointerEvent) => {
    const before = fingers.current.get(e.pointerId);
    if (before === undefined) return onHover(xOf(e.clientX));
    if (!moved.current && fingers.current.size === 1 && Math.abs(e.clientX - before) < DRAG) return;
    if (!moved.current) e.currentTarget.setPointerCapture(e.pointerId);
    moved.current = true;
    onHover(undefined);
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    fingers.current.set(e.pointerId, e.clientX);
    if (other === undefined) return set((s) => pan(s, ((before - e.clientX) / width) * (s.to - s.from), full));
    const factor = Math.max(10, Math.abs(before - other)) / Math.max(10, Math.abs(e.clientX - other));
    const share = xOf((e.clientX + other) / 2) / width;
    set((s) => zoom(s, factor, s.from + share * (s.to - s.from), full));
  };
  const onPointerUp = (e: PointerEvent) => {
    if (fingers.current.delete(e.pointerId) && !moved.current) onPick(xOf(e.clientX));
  };
  const onPointerCancel = (e: PointerEvent) => void fingers.current.delete(e.pointerId);
  const onPointerLeave = (e: PointerEvent) => {
    onHover(undefined);
    if (!moved.current) fingers.current.delete(e.pointerId);
  };
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onPointerLeave };
}
