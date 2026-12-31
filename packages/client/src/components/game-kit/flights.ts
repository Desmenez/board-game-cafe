import { useLayoutEffect, useRef, type ReactNode } from 'react';

/**
 * Flights: a piece, card or token visibly travels from one spot on the table to
 * another, so every player sees what a move did. Three parts:
 *
 * 1. Mark spots with `{...flyAnchor('bank:red')}` (seats from `SeatList` are already
 *    marked as `seatAnchor(playerId)`).
 * 2. `GameTable` renders the `FlightLayer`.
 * 3. Call `fly({ node, from, to })`, usually from `useFlightsOnChange(gameState, plan)`,
 *    which hands you the state before and after each update.
 */

/** An anchor key, several to try in order, a live element or a fixed rect. */
export type FlySpot = string | string[] | Element | DOMRect;

export type FlyOptions = {
  /** What travels. It is laid out in a box the size of the `size` spot, so make it fill its width. */
  node: ReactNode;
  from: FlySpot;
  to: FlySpot;
  /** Which spot sets the size of the travelling box. Default `from`. */
  size?: 'from' | 'to';
  /** ms. Default 1200. */
  duration?: number;
  /** ms before it leaves; use it to stagger several pieces. */
  delay?: number;
  /** Fade out on arrival (it is absorbed by a seat or pile). Default true. */
  fade?: boolean;
  /** Nudge the destination when it lands. Default true. */
  pulse?: boolean;
  /**
   * The destination is the real thing this flight delivers: keep it hidden until
   * landing. `true` then turns it over (a newly dealt card); `'place'` sets it down
   * flat (a tile, a rug, a piece that has no back).
   */
  reveal?: boolean | 'place';
  /**
   * Called when the piece arrives, in the same update that removes it from the air.
   * Use it to start what happens next at the destination (a disc that now falls, a
   * pile that reshuffles). Not called when `fly` returns false.
   */
  onLand?: () => void;
};

export type Flight = Required<
  Pick<FlyOptions, 'duration' | 'delay' | 'fade' | 'pulse' | 'reveal'>
> & {
  id: number;
  node: ReactNode;
  box: { left: number; top: number; width: number; height: number };
  dx: number;
  dy: number;
  endScale: number;
  target: Element | null;
  onLand?: () => void;
};

const ANCHOR_ATTR = 'data-fly-anchor';
const MAX_ACTIVE = 24;

let flights: Flight[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
/** Last known place of every anchor, so a piece can leave from a spot that no longer exists. */
const lastRects = new Map<string, DOMRect>();

function emit() {
  for (const listener of listeners) listener();
}

/** Internal: used by `FlightLayer`. */
export function subscribeFlights(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    // No layer left to draw them: drop what was in the air.
    if (listeners.size === 0) flights = [];
  };
}

/** Internal: used by `FlightLayer`. */
export function getFlights() {
  return flights;
}

/** Internal: a flight finished. */
export function endFlight(id: number) {
  flights = flights.filter((f) => f.id !== id);
  emit();
}

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Props that mark an element as a place flights can leave from or land on. */
export function flyAnchor(key: string) {
  return { [ANCHOR_ATTR]: key };
}

/** The anchor key `SeatList` puts on each seat. */
export function seatAnchor(playerId: string) {
  return `seat:${playerId}`;
}

function liveElement(key: string): Element | null {
  const found = document.querySelectorAll(`[${ANCHOR_ATTR}="${CSS.escape(key)}"]`);
  for (const el of found) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return el;
  }
  return null;
}

function resolve(spot: FlySpot): { rect: DOMRect; el: Element | null } | null {
  if (spot instanceof DOMRect) return { rect: spot, el: null };
  if (spot instanceof Element) return { rect: spot.getBoundingClientRect(), el: spot };
  const keys = typeof spot === 'string' ? [spot] : spot;
  for (const key of keys) {
    const el = liveElement(key);
    if (el) return { rect: el.getBoundingClientRect(), el };
  }
  for (const key of keys) {
    const rect = lastRects.get(key);
    if (rect) return { rect, el: null };
  }
  return null;
}

/** Remember where every anchor is now. `useFlightsOnChange` does this after each update. */
export function snapshotAnchors() {
  lastRects.clear();
  for (const el of document.querySelectorAll(`[${ANCHOR_ATTR}]`)) {
    const rect = el.getBoundingClientRect();
    const key = el.getAttribute(ANCHOR_ATTR);
    if (key && rect.width > 0 && rect.height > 0 && !lastRects.has(key)) lastRects.set(key, rect);
  }
}

/**
 * Send `node` from one spot to another. Returns false when nothing was shown:
 * no layer, a spot is missing, the tab is hidden, or the player asked for reduced motion.
 */
export function fly(options: FlyOptions): boolean {
  if (listeners.size === 0 || typeof document === 'undefined' || document.hidden) return false;
  if (reducedMotion() || flights.length >= MAX_ACTIVE) return false;
  const from = resolve(options.from);
  const to = resolve(options.to);
  if (!from || !to) return false;

  const sizeRect = options.size === 'to' ? to.rect : from.rect;
  const fromX = from.rect.left + from.rect.width / 2;
  const fromY = from.rect.top + from.rect.height / 2;
  const fit = Math.min(to.rect.width / sizeRect.width, to.rect.height / sizeRect.height);

  flights = [
    ...flights,
    {
      id: nextId++,
      node: options.node,
      box: {
        left: fromX - sizeRect.width / 2,
        top: fromY - sizeRect.height / 2,
        width: sizeRect.width,
        height: sizeRect.height,
      },
      dx: to.rect.left + to.rect.width / 2 - fromX,
      dy: to.rect.top + to.rect.height / 2 - fromY,
      // A piece absorbed by its destination shrinks into it; a delivered one keeps its size.
      endScale: Math.min((options.fade ?? true) ? 0.55 : 1, Math.max(0.3, fit)),
      target: to.el,
      duration: options.duration ?? 1200,
      delay: options.delay ?? 0,
      fade: options.fade ?? true,
      pulse: options.pulse ?? true,
      reveal: options.reveal ?? false,
      onLand: options.onLand,
    },
  ];
  emit();
  return true;
}

/**
 * Calls `plan(previous, next)` each time `value` changes, after the new state is on
 * screen, so the plan can `fly()` whatever moved. Spots that disappeared in the
 * update still resolve to where they last were.
 */
export function useFlightsOnChange<T>(value: T, plan: (previous: T, next: T) => void) {
  const previous = useRef(value);
  const planRef = useRef(plan);

  useLayoutEffect(() => {
    planRef.current = plan;
  });

  useLayoutEffect(() => {
    if (previous.current !== value) {
      const before = previous.current;
      previous.current = value;
      planRef.current(before, value);
    }
    snapshotAnchors();
  }, [value]);
}
