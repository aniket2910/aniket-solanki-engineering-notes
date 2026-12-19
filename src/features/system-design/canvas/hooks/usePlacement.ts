import { useCallback, type RefObject } from 'react';
import { useReactFlow, type XYPosition } from '@xyflow/react';

const COLUMNS = 3;

/**
 * Where to put a component added by click: a tidy grid around the visible centre of the canvas.
 * Uses the viewport transform directly, so it works even before React Flow has measured its DOM.
 */
export function usePlacement(container: RefObject<HTMLElement | null>) {
  const { getViewport } = useReactFlow();

  return useCallback(
    (index: number): XYPosition => {
      const { x, y, zoom } = getViewport();
      const width = container.current?.clientWidth ?? 800;
      const height = container.current?.clientHeight ?? 600;
      const centre = { x: (width / 2 - x) / zoom, y: (height / 2 - y) / zoom };
      const col = index % COLUMNS;
      const row = Math.floor(index / COLUMNS) % 4;
      return { x: centre.x - 310 + col * 220, y: centre.y - 140 + row * 96 };
    },
    [container, getViewport],
  );
}
