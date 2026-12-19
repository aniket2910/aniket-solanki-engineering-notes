import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

type Item = { value: string; label: string };

/** Open state, the highlighted option and keyboard handling for a single-choice dropdown. */
export function useListbox(items: Item[], value: string, onChange: (v: string) => void) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const show = () => {
    const box = root.current?.getBoundingClientRect();
    setUp(!!box && window.innerHeight - box.bottom < 280 && box.top > 280);
    setActive(Math.max(0, items.findIndex((i) => i.value === value)));
    setOpen(true);
  };

  const choose = (i: number) => {
    const item = items[i];
    if (item && item.value !== value) onChange(item.value);
    setOpen(false);
  };

  /** The next option whose label starts with the typed letter, after the current one. */
  const jump = (key: string) => {
    const k = key.toLowerCase();
    for (let n = 1; n <= items.length; n++) {
      const i = (active + n) % items.length;
      if (items[i].label.toLowerCase().startsWith(k)) return setActive(i);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const key = e.key;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    if (key === 'Tab') return setOpen(false);
    const moves: Record<string, () => void> = {
      ArrowDown: () => setActive((a) => Math.min(a + 1, items.length - 1)),
      ArrowUp: () => setActive((a) => Math.max(a - 1, 0)),
      Home: () => setActive(0),
      End: () => setActive(items.length - 1),
      Enter: () => choose(active),
      ' ': () => choose(active),
      Escape: () => setOpen(false),
    };
    const move = moves[key] ?? (key.length === 1 ? () => jump(key) : null);
    if (!move) return;
    e.preventDefault();
    e.stopPropagation();
    move();
  };

  return { open, up, active, setActive, root, list, show, hide: () => setOpen(false), choose, onKeyDown };
}
