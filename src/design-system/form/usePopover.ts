import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';

/** A small panel under a control: opens where there is room, closes on Escape or a press outside. */
export function usePopover({ width, height }: { width: number; height: number }) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ up: false, right: false });
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const show = () => {
    const box = root.current?.getBoundingClientRect();
    if (box) setPlace({ up: window.innerHeight - box.bottom < height && box.top > height, right: box.left + width > window.innerWidth - 12 });
    setOpen(true);
  };
  const hide = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  /** For the panel: Escape closes it and not the drawer around it, and a wrapping <label> does not reopen it. */
  const panel = {
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      hide();
    },
    onClick: (e: MouseEvent) => e.preventDefault(),
  };
  return { open, show, hide, root, trigger, place, panel };
}
