import { useLayoutEffect, useRef, useState } from 'react';
import type { SixNimmtPlayerView, SixNimmtResolutionStep } from 'shared';
import { sixNimmtCardImage } from './art';

const FLIGHT_MS = 720;
const STAGGER_MS = 140;
const REVEAL_MS = 280;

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

export function useSixNimmtPlaceFlight(view: SixNimmtPlayerView) {
  const primed = useRef(false);
  const origins = useRef(new Map<string, DOMRect>());
  const viewRef = useRef(view);
  const [doneRound, setDoneRound] = useState<number | null>(null);
  const [doneKey, setDoneKey] = useState('');
  const [doneSteps, setDoneSteps] = useState<string[]>([]);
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
      return;
    }
    if (key === doneKey) return;

    const batch = steps.filter((step) => !doneSteps.includes(stepKey(step)));
    if (batch.length === 0 || prefersReducedMotion()) {
      setDoneKey(key);
      setDoneSteps(keys);
      return;
    }

    const timers: number[] = [];
    const nodes: HTMLElement[] = [];

    timers.push(
      window.setTimeout(() => {
        batch.forEach((step, index) => {
          timers.push(
            window.setTimeout(() => {
              flyStep(step, origins.current.get(step.playerId), nodes);
            }, index * STAGGER_MS),
          );
        });
        timers.push(
          window.setTimeout(() => {
            setDoneKey(key);
            setDoneSteps(keys);
          }, (batch.length - 1) * STAGGER_MS + FLIGHT_MS),
        );
      }, REVEAL_MS),
    );

    return () => {
      for (const id of timers) window.clearTimeout(id);
      for (const node of nodes) node.remove();
    };
  }, [currentKey, doneKey, doneRound, doneSteps, view.roundNo]);

  return {
    hiddenCards: active ? fresh.map((step) => step.card) : [],
    flying: active,
    revealFaces: active,
    freshSteps: active ? fresh : [],
  };
}

function flyStep(
  step: SixNimmtResolutionStep,
  cachedFrom: DOMRect | undefined,
  nodes: HTMLElement[],
) {
  const fromEl =
    document.querySelector(`[data-sn-placed="${step.playerId}"] .sn-place-slot__card`) ??
    document.querySelector('[data-sn-place]');
  const toEl =
    document.querySelector(`[data-sn-row="${step.targetRow}"] [data-sn-card="${step.card}"]`) ??
    document.querySelector(`[data-sn-row="${step.targetRow}"]`);
  if (!toEl) return;

  const from = fromEl?.getBoundingClientRect() ?? cachedFrom;
  const to = toEl.getBoundingClientRect();
  if (!from || !from.width || !to.width) return;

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
  anim.onfinish = anim.oncancel = () => img.remove();
}
