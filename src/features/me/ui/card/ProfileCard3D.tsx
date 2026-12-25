import { motion, useReducedMotion } from 'motion/react';
import { useRef } from 'react';
import { ease } from '../../../../design-system/motion';
import { cx } from '../../../../shared/lib/cx';
import type { CardData, Finish } from '../../model/card';
import { CardBack, CardFront } from './CardFaces';

/**
 * The card in 3D: it tilts toward the pointer with light sliding across it, flips to show its back,
 * and rises into place when it first appears. With reduced motion it stays still.
 * The tilt is set as CSS variables on the card, so it is styled entirely with classes.
 */
export function ProfileCard3D({ d, finish, flipped, className }: { d: CardData; finish: Finish; flipped: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const frame = useRef(0);
  const tilt = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || still) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--ry', `${(x - 0.5) * 18}deg`);
      el.style.setProperty('--rx', `${(0.5 - y) * 14}deg`);
      el.style.setProperty('--gx', `${(flipped ? 1 - x : x) * 100}%`);
      el.style.setProperty('--gy', `${y * 100}%`);
    });
  };
  const rest = () => {
    cancelAnimationFrame(frame.current);
    ref.current?.style.setProperty('--rx', '0deg');
    ref.current?.style.setProperty('--ry', '0deg');
  };

  return (
    <motion.div
      initial={still ? false : { opacity: 0, y: 40, rotateX: 24 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 1, ease }}
      className={cx('group @container w-full perspective-[1400px]', className)}
      onPointerMove={tilt}
      onPointerLeave={rest}
    >
      <div
        ref={ref}
        className={cx(
          'relative aspect-[1.75/1] w-full rounded-[22px] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6),0_12px_24px_-12px_rgb(0_0_0/0.35)] transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] transform-3d [transform:rotateX(var(--rx,0deg))_rotateY(calc(var(--ry,0deg)+var(--flip,0deg)))] group-hover:duration-200',
          flipped && '[--flip:180deg]',
        )}
      >
        <CardFront d={d} f={finish} />
        <CardBack d={d} f={finish} />
      </div>
    </motion.div>
  );
}
