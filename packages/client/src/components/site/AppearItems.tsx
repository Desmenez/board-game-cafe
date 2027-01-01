import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

type Props<T> = {
  items: readonly T[];
  getKey: (item: T) => string;
  children: (item: T) => ReactNode;
  /** Class of the wrapper each item gets; the wrapper is the grid or list child. */
  itemClassName?: string;
};

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
/** Items past this one appear together with it, so a long list never takes long to arrive. */
const MAX_STAGGERED = 12;

/**
 * Children of a filtered grid or list. An item that joins fades and rises into place, one
 * after another; one that leaves fades out; the ones that stay glide to their new spot.
 * Put it directly inside the grid element, and give that element `position: relative`: a
 * leaving item is taken out of the flow, and must stay inside the grid's scroll area.
 */
export function AppearItems<T>({ items, getKey, children, itemClassName }: Props<T>) {
  const reduced = useReducedMotion();

  return (
    <AnimatePresence mode="popLayout" initial>
      {items.map((item, index) => (
        <motion.div
          key={getKey(item)}
          className={itemClassName}
          layout={reduced ? false : 'position'}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.94 }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            transition: {
              duration: reduced ? 0.12 : 0.32,
              ease: EASE_OUT,
              delay: reduced ? 0 : Math.min(index, MAX_STAGGERED) * 0.03,
            },
          }}
          exit={{
            opacity: 0,
            scale: reduced ? 1 : 0.94,
            transition: { duration: 0.12, ease: 'easeOut' },
          }}
          transition={{ layout: { duration: 0.28, ease: EASE_OUT } }}
        >
          {children(item)}
        </motion.div>
      ))}
    </AnimatePresence>
  );
}
