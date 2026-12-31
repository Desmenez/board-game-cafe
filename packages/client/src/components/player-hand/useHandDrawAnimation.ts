import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { PlayerHandDrawAnimation } from './types';

function resolveDrawOrigin(
  drawFromRef?: RefObject<HTMLElement | null>,
  drawFromRect?: DOMRect | null,
): DOMRect | null {
  if (drawFromRect) return drawFromRect;
  const el = drawFromRef?.current;
  if (!el) return null;
  return el.getBoundingClientRect();
}

export type DrawFlight = {
  cardId: string;
  /** Centre of the card at take-off and landing, in viewport px. */
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** Size of the card once it rests in the hand. */
  size: { width: number; height: number };
  startScale: number;
  /** Lean of the slot the card lands in, so the hand-off to the real card is seamless. */
  endRotate: number;
  durationMs: number;
  delayMs: number;
  /** True when the card leaves a pile face down and turns over on the way. */
  flip: boolean;
  previewSrc?: string;
  backSrc?: string;
};

type Options = {
  drawAnimation?: PlayerHandDrawAnimation;
  getSlotElement: (cardId: string) => HTMLElement | null;
  getPreviewSrc?: (cardId: string) => string | undefined;
};

const FLIGHT_MS = 520;
const DROP_IN_MS = 300;
const STAGGER_MS = 70;
const FALLBACK_GRACE_MS = 140;
const FALLBACK_CARD = { width: 120, height: 168 };

/**
 * Tracks cards mid draw-in animation. Cards in `drawingIds` should render with opacity 0
 * until their flight completes.
 */
export function useHandDrawAnimation({ drawAnimation, getSlotElement, getPreviewSrc }: Options) {
  const [drawingIds, setDrawingIds] = useState<Set<string>>(() => new Set());
  const [flights, setFlights] = useState<DrawFlight[]>([]);
  const processedRef = useRef<Set<string>>(new Set());
  const fallbackTimeoutsRef = useRef<Map<string, number>>(new Map());

  const clearFallback = useCallback((cardId: string) => {
    const timeoutId = fallbackTimeoutsRef.current.get(cardId);
    if (timeoutId !== undefined) {
      window.clearTimeout(timeoutId);
      fallbackTimeoutsRef.current.delete(cardId);
    }
  }, []);

  const finishCard = useCallback(
    (cardId: string) => {
      clearFallback(cardId);
      setDrawingIds((prev) => {
        const next = new Set(prev);
        next.delete(cardId);
        return next;
      });
      setFlights((prev) => prev.filter((f) => f.cardId !== cardId));
      processedRef.current.add(cardId);
    },
    [clearFallback],
  );

  useEffect(() => {
    const incoming = drawAnimation?.newlyDrawnIds ?? [];
    if (incoming.length === 0) return;

    let cancelled = false;
    let rafInner: number | undefined;
    const scheduledThisEffect: string[] = [];

    const scheduleFallback = (cardId: string, ms: number) => {
      clearFallback(cardId);
      const timeoutId = window.setTimeout(() => {
        fallbackTimeoutsRef.current.delete(cardId);
        if (!cancelled) finishCard(cardId);
      }, ms);
      fallbackTimeoutsRef.current.set(cardId, timeoutId);
    };

    const run = () => {
      if (cancelled) return;

      const origin = resolveDrawOrigin(
        drawAnimation?.drawFromRef,
        drawAnimation?.drawFromRect ?? null,
      );
      const originCenter = origin
        ? { x: origin.left + origin.width / 2, y: origin.top + origin.height / 2 }
        : null;

      const toSchedule: DrawFlight[] = [];

      // Reveal a new card on narrow screens, but keep the first deal at the start.
      const lastSlot = getSlotElement(incoming[incoming.length - 1]!);
      const fan = lastSlot?.parentElement;
      if (lastSlot && fan && incoming.length < fan.childElementCount) {
        const scroller = fan.closest('.player-hand-dock--play-peek') ? fan.parentElement : fan;
        if (scroller) {
          const bounds = scroller.getBoundingClientRect();
          const card = lastSlot.getBoundingClientRect();
          if (card.right > bounds.right) scroller.scrollLeft += card.right - bounds.right + 12;
          else if (card.left < bounds.left) scroller.scrollLeft += card.left - bounds.left - 12;
        }
      }

      for (const cardId of incoming) {
        if (processedRef.current.has(cardId)) continue;

        const slot = getSlotElement(cardId);
        const slotRect = slot?.getBoundingClientRect();
        const size = slotRect?.width
          ? { width: slotRect.width, height: slotRect.height }
          : FALLBACK_CARD;
        // The resting card is raised and leaned by its fan pose; land the ghost on it.
        const fanLift = Number(slot?.style.getPropertyValue('--ph-fan-lift')) || 0;
        const endRotate = parseFloat(slot?.style.getPropertyValue('--ph-fan-rot') ?? '') || 0;
        const to = slotRect
          ? {
              x: slotRect.left + slotRect.width / 2,
              y: slotRect.top + slotRect.height / 2 - fanLift * slotRect.width,
            }
          : originCenter
            ? { x: originCenter.x, y: originCenter.y + 80 }
            : null;

        if (!to) {
          processedRef.current.add(cardId);
          continue;
        }

        toSchedule.push({
          cardId,
          from: originCenter ?? { x: to.x, y: to.y + size.height * 0.45 },
          to,
          size,
          startScale: origin?.width ? origin.width / size.width : 0.92,
          endRotate,
          durationMs: drawAnimation?.flightMs ?? (originCenter ? FLIGHT_MS : DROP_IN_MS),
          delayMs: toSchedule.length * STAGGER_MS,
          flip: originCenter !== null,
          previewSrc: getPreviewSrc?.(cardId),
          backSrc: drawAnimation?.backSrc,
        });
      }

      if (toSchedule.length === 0) return;

      for (const f of toSchedule) {
        scheduledThisEffect.push(f.cardId);
      }

      setDrawingIds((prev) => {
        const next = new Set(prev);
        for (const f of toSchedule) next.add(f.cardId);
        return next;
      });
      setFlights((prev) => [...prev, ...toSchedule]);

      for (const f of toSchedule) {
        scheduleFallback(f.cardId, f.delayMs + f.durationMs + FALLBACK_GRACE_MS);
      }
    };

    const rafOuter = requestAnimationFrame(() => {
      rafInner = requestAnimationFrame(run);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafOuter);
      if (rafInner !== undefined) cancelAnimationFrame(rafInner);
      for (const cardId of scheduledThisEffect) {
        finishCard(cardId);
      }
    };
  }, [
    clearFallback,
    drawAnimation?.newlyDrawnIds,
    drawAnimation?.drawFromRef,
    drawAnimation?.drawFromRect,
    drawAnimation?.flightMs,
    drawAnimation?.backSrc,
    finishCard,
    getPreviewSrc,
    getSlotElement,
  ]);

  return { drawingIds, flights, finishCard };
}
