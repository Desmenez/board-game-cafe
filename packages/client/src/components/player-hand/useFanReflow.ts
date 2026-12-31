import { useLayoutEffect, useRef, type RefObject } from 'react';
import { prefersReducedMotion } from './fanGeometry';

type Snapshot = { members: string; left: Map<string, number> };

/**
 * When a card joins or leaves the hand, slide the remaining cards from where they
 * were to where they now sit (FLIP). Uses the standalone `translate` property so it
 * never fights dnd-kit, which owns `transform` on the slot. Pure reorders are left
 * to dnd-kit's own drop animation.
 */
export function useFanReflow(
  cardIds: readonly string[],
  slots: RefObject<Map<string, HTMLLIElement>>,
) {
  const previous = useRef<Snapshot | null>(null);

  useLayoutEffect(() => {
    const left = new Map<string, number>();
    for (const [id, el] of slots.current) left.set(id, el.offsetLeft);
    const members = [...cardIds].sort().join('|');
    const before = previous.current;
    previous.current = { members, left };

    if (!before || before.members === members || prefersReducedMotion()) return;

    for (const [id, el] of slots.current) {
      const was = before.left.get(id);
      const now = left.get(id);
      if (was === undefined || now === undefined) continue;
      const dx = was - now;
      if (Math.abs(dx) < 1 || typeof el.animate !== 'function') continue;
      el.animate(
        { translate: [`${dx}px 0`, '0 0'] },
        { duration: 300, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      );
    }
  }, [cardIds, slots]);
}
