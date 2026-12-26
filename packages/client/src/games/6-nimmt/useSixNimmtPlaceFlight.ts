import { useLayoutEffect, useRef, useState } from 'react';
import type { SixNimmtPlayerView, SixNimmtResolutionStep } from 'shared';
import { sixNimmtCardImage } from './art';

const HOLD_MS = 320;
const FLIP_MS = 420;
const READ_MS = 180;
const FLIGHT_MS = 620;
const LAND_MS = 340;
const NOTICE_MS = 3500;

function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function stepKey(step: SixNimmtResolutionStep) {
  return `${step.playerId}:${step.card}`;
}

function batchKey(steps: SixNimmtResolutionStep[]) {
  return steps.map(stepKey).join('|');
}

function rectCenter(rect: DOMRect) {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function isSixthCardTake(step: SixNimmtResolutionStep) {
  return step.tookRow && !step.wasLowCardChoice;
}

export function useSixNimmtPlaceFlight(view: SixNimmtPlayerView) {
  const primed = useRef(false);
  const origins = useRef(new Map<string, DOMRect>());
  const viewRef = useRef(view);
  const [doneRound, setDoneRound] = useState<number | null>(null);
  const [doneKey, setDoneKey] = useState('');
  const [doneSteps, setDoneSteps] = useState<string[]>([]);
  const [faceUpIds, setFaceUpIds] = useState<string[]>([]);
  const [departedIds, setDepartedIds] = useState<string[]>([]);
  const [landedCards, setLandedCards] = useState<number[]>([]);
  const [noticeStep, setNoticeStep] = useState<SixNimmtResolutionStep | null>(null);
  viewRef.current = view;

  const currentKey = batchKey(view.lastTurnResolution);
  const doneSet = new Set(doneSteps);
  const fresh = view.lastTurnResolution.filter((step) => !doneSet.has(stepKey(step)));
  const active =
    primed.current &&
    doneRound === view.roundNo &&
    currentKey !== doneKey &&
    fresh.length > 0;

  useLayoutEffect(() => {
    for (const el of document.querySelectorAll<HTMLElement>('[data-sn-placed]')) {
      const id = el.dataset.snPlaced;
      if (!id) continue;
      const card = el.querySelector('.sn-place-slot__card') ?? el;
      origins.current.set(id, card.getBoundingClientRect());
    }
  });

  useLayoutEffect(() => {
    const steps = viewRef.current.lastTurnResolution;
    const keys = steps.map(stepKey);
    const key = batchKey(steps);

    if (!primed.current || doneRound !== view.roundNo) {
      primed.current = true;
      setDoneRound(view.roundNo);
      setDoneKey(key);
      setDoneSteps(keys);
      setFaceUpIds([]);
      setDepartedIds([]);
      setLandedCards([]);
      setNoticeStep(null);
      return;
    }
    if (key === doneKey) return;

    const batch = steps
      .filter((step) => !doneSteps.includes(stepKey(step)))
      .slice()
      .sort((a, b) => a.card - b.card);
    if (batch.length === 0) {
      setDoneKey(key);
      setDoneSteps(keys);
      setFaceUpIds([]);
      setDepartedIds([]);
      setLandedCards([]);
      setNoticeStep(null);
      return;
    }

    let cancelled = false;
    const nodes: HTMLElement[] = [];
    setFaceUpIds([]);
    setDepartedIds([]);
    setLandedCards([]);
    setNoticeStep(null);

    const run = async () => {
      if (prefersReducedMotion()) {
        setLandedCards(batch.map((step) => step.card));
        for (const step of batch) {
          if (cancelled) return;
          if (!isSixthCardTake(step)) continue;
          setNoticeStep(step);
          await wait(NOTICE_MS);
          if (cancelled) return;
          setNoticeStep(null);
        }
      } else {
        await wait(HOLD_MS);
        for (const step of batch) {
          if (cancelled) return;
          setFaceUpIds((ids) => (ids.includes(step.playerId) ? ids : [...ids, step.playerId]));
          await wait(FLIP_MS + READ_MS);
          if (cancelled) return;
          setDepartedIds((ids) => (ids.includes(step.playerId) ? ids : [...ids, step.playerId]));
          await flyStep(step, origins.current.get(step.playerId), nodes);
          if (cancelled) return;
          setLandedCards((cards) => (cards.includes(step.card) ? cards : [...cards, step.card]));
          await wait(LAND_MS);
          if (cancelled) return;
          if (isSixthCardTake(step)) {
            setNoticeStep(step);
            await wait(NOTICE_MS);
            if (cancelled) return;
            setNoticeStep(null);
          }
        }
      }
      if (cancelled) return;
      setDoneKey(key);
      setDoneSteps(keys);
      setFaceUpIds([]);
      setDepartedIds([]);
      setLandedCards([]);
      setNoticeStep(null);
    };

    void run();

    return () => {
      cancelled = true;
      for (const node of nodes) node.remove();
    };
  }, [currentKey, doneKey, doneRound, doneSteps, view.roundNo]);

  const landedSet = new Set(landedCards);
  return {
    hiddenCards: active
      ? fresh.filter((step) => !landedSet.has(step.card)).map((step) => step.card)
      : [],
    landedCards: active ? landedCards : [],
    flying: active,
    faceUpIds: active ? faceUpIds : [],
    departedIds: active ? departedIds : [],
    freshSteps: active ? fresh : [],
    noticeStep: active ? noticeStep : null,
  };
}

function flyStep(
  step: SixNimmtResolutionStep,
  cachedFrom: DOMRect | undefined,
  nodes: HTMLElement[],
) {
  return new Promise<void>((resolve) => {
    const fromEl =
      document.querySelector(`[data-sn-placed="${step.playerId}"] .sn-place-slot__card`) ??
      document.querySelector('[data-sn-place]');
    const toEl =
      document.querySelector(`[data-sn-row="${step.targetRow}"] [data-sn-card="${step.card}"]`) ??
      document.querySelector(`[data-sn-row="${step.targetRow}"]`);
    if (!toEl) {
      resolve();
      return;
    }

    const from = fromEl?.getBoundingClientRect() ?? cachedFrom;
    const to = toEl.getBoundingClientRect();
    if (!from || !from.width || !to.width) {
      resolve();
      return;
    }

    const img = document.createElement('img');
    img.src = sixNimmtCardImage(step.card);
    img.alt = '';
    img.className = 'sn-place-flight';
    img.style.width = `${to.width}px`;
    img.style.height = `${to.height}px`;
    document.body.append(img);
    nodes.push(img);

    const start = rectCenter(from);
    const end = rectCenter(to);
    const anim = img.animate(
      [
        {
          transform: `translate(${start.x}px, ${start.y}px) translate(-50%, -50%) rotate(-6deg) scale(0.92)`,
          opacity: 1,
        },
        {
          transform: `translate(${(start.x + end.x) / 2}px, ${Math.min(start.y, end.y) - 36}px) translate(-50%, -50%) rotate(5deg) scale(1.04)`,
          opacity: 1,
          offset: 0.55,
        },
        {
          transform: `translate(${end.x}px, ${end.y}px) translate(-50%, -50%) rotate(0deg) scale(1)`,
          opacity: 1,
        },
      ],
      { duration: FLIGHT_MS, easing: 'cubic-bezier(.22,.7,.28,1)', fill: 'forwards' },
    );
    const finish = () => {
      img.remove();
      resolve();
    };
    anim.onfinish = finish;
    anim.oncancel = finish;
  });
}
