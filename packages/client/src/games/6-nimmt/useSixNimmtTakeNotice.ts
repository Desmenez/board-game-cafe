import { useEffect, useRef, useState } from 'react';
import type { SixNimmtPlayerView, SixNimmtResolutionStep } from 'shared';

const NOTICE_MS = 3500;

function stepKey(step: SixNimmtResolutionStep) {
  return `${step.playerId}:${step.card}`;
}

function isSixthCardTake(step: SixNimmtResolutionStep) {
  return step.tookRow && !step.wasLowCardChoice;
}

export function useSixNimmtTakeNotice(view: SixNimmtPlayerView) {
  const primed = useRef(false);
  const prevKeys = useRef<string[]>([]);
  const roundRef = useRef(view.roundNo);
  const [queue, setQueue] = useState<SixNimmtResolutionStep[]>([]);
  const current = queue[0] ?? null;

  useEffect(() => {
    const keys = view.lastTurnResolution.map(stepKey);

    if (roundRef.current !== view.roundNo) {
      roundRef.current = view.roundNo;
      prevKeys.current = keys;
      setQueue([]);
      return;
    }

    if (!primed.current) {
      primed.current = true;
      prevKeys.current = keys;
      return;
    }

    const previous = new Set(prevKeys.current);
    prevKeys.current = keys;
    const incoming = view.lastTurnResolution.filter(
      (step) => isSixthCardTake(step) && !previous.has(stepKey(step)),
    );
    if (incoming.length === 0) return;
    setQueue((prev) => [...prev, ...incoming]);
  }, [view.lastTurnResolution, view.roundNo]);

  useEffect(() => {
    if (!current) return;
    const timer = window.setTimeout(() => {
      setQueue((prev) => prev.slice(1));
    }, NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [current]);

  return current;
}
