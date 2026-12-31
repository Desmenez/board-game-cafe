import { useEffect, type RefObject } from 'react';

/**
 * Adds `is-revealed` to each direct child of `container` the first time it scrolls
 * into view, so CSS can fade it in. Children are visible by default: the hidden
 * starting state only applies once this hook has marked the container `data-reveal`,
 * and never under reduced motion (the CSS handles that).
 */
export function useRevealOnScroll(container: RefObject<HTMLElement | null>, deps: unknown[]) {
  useEffect(() => {
    const root = container.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    root.dataset.reveal = 'on';
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    for (const child of Array.from(root.children)) {
      if (!child.classList.contains('is-revealed')) observer.observe(child);
    }
    return () => observer.disconnect();
    // Re-scan when the set of rows changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
