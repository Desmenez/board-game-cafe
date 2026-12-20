import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import {
  DEFAULT_RAIL_DOCK,
  RAIL_DRAG_THRESHOLD_PX,
  RAIL_INSET,
  dockFromPointer,
  nudgeDock,
  positionForDock,
  readRailDock,
  writeRailDock,
  type RailDock,
  type RailEdge,
} from './railDock';

type DragSession = {
  pointerId: number;
  startX: number;
  startY: number;
  dragging: boolean;
};

function viewportSize() {
  return { width: window.innerWidth, height: window.innerHeight };
}

function railSize(el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  return { width: rect.width, height: rect.height };
}

function applyDock(el: HTMLElement, dock: RailDock) {
  const position = positionForDock(dock, railSize(el), viewportSize());
  el.dataset.edge = dock.edge;
  el.style.setProperty('--rail-left', `${position.left}px`);
  el.style.setProperty('--rail-top', `${position.top}px`);
}

function clearDock(el: HTMLElement) {
  delete el.dataset.edge;
  delete el.dataset.dragging;
  el.style.removeProperty('--rail-left');
  el.style.removeProperty('--rail-top');
}

function isDragBlocked(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  if (target.closest('.player-status-rail__drag')) return false;
  return Boolean(target.closest('header button, header a, input, textarea, select'));
}

export function useRailDock(enabled: boolean, railRef: RefObject<HTMLElement | null>) {
  const [dock, setDock] = useState<RailDock>(() =>
    typeof localStorage === 'undefined' ? DEFAULT_RAIL_DOCK : readRailDock(),
  );
  const [dragging, setDragging] = useState(false);
  const dockRef = useRef(dock);
  const sessionRef = useRef<DragSession | null>(null);
  const draggingRef = useRef(false);
  const suppressClickRef = useRef(false);

  dockRef.current = dock;

  const commitDock = useCallback(
    (next: RailDock) => {
      dockRef.current = next;
      setDock(next);
      writeRailDock(next);
      const el = railRef.current;
      if (el) applyDock(el, next);
    },
    [railRef],
  );

  useLayoutEffect(() => {
    const el = railRef.current;
    if (!el) return;
    if (!enabled) {
      clearDock(el);
      return;
    }

    const sync = () => {
      if (draggingRef.current) return;
      applyDock(el, dockRef.current);
    };
    sync();

    const observer = new ResizeObserver(sync);
    observer.observe(el);
    window.addEventListener('resize', sync);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, [enabled, dock, railRef]);

  const finishDrag = useCallback(
    (event: PointerEvent) => {
      const session = sessionRef.current;
      const el = railRef.current;
      if (!session || session.pointerId !== event.pointerId) return;
      sessionRef.current = null;
      if (el?.hasPointerCapture(event.pointerId)) {
        el.releasePointerCapture(event.pointerId);
      }
      if (!session.dragging || !el) {
        draggingRef.current = false;
        setDragging(false);
        if (el) delete el.dataset.dragging;
        return;
      }
      suppressClickRef.current = true;
      const next = dockFromPointer(
        event.clientX,
        event.clientY,
        railSize(el),
        viewportSize(),
        RAIL_INSET,
        dockRef.current.edge,
      );
      draggingRef.current = false;
      commitDock({ edge: next.edge, t: next.t });
      setDragging(false);
      delete el.dataset.dragging;
    },
    [commitDock, railRef],
  );

  const onPointerMove = useCallback(
    (event: PointerEvent) => {
      const session = sessionRef.current;
      const el = railRef.current;
      if (!session || session.pointerId !== event.pointerId || !el) return;

      const dx = event.clientX - session.startX;
      const dy = event.clientY - session.startY;
      if (!session.dragging) {
        if (Math.hypot(dx, dy) < RAIL_DRAG_THRESHOLD_PX) return;
        session.dragging = true;
        draggingRef.current = true;
        setDragging(true);
        el.dataset.dragging = 'true';
        el.setPointerCapture(event.pointerId);
      }

      event.preventDefault();
      const next = dockFromPointer(
        event.clientX,
        event.clientY,
        railSize(el),
        viewportSize(),
        RAIL_INSET,
        dockRef.current.edge,
      );
      el.style.setProperty('--rail-left', `${next.left}px`);
      el.style.setProperty('--rail-top', `${next.top}px`);
    },
    [railRef],
  );

  useLayoutEffect(() => {
    if (!enabled) return;
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };
  }, [enabled, finishDrag, onPointerMove]);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0) return;
      if (isDragBlocked(event.target)) return;
      sessionRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        dragging: false,
      };
    },
    [enabled],
  );

  const onClickCapture = useCallback((event: ReactMouseEvent<HTMLElement>) => {
    if (!suppressClickRef.current) return;
    suppressClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  }, []);

  const onHandleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (!enabled) return;
      const el = railRef.current;
      if (!el) return;
      const size = railSize(el);
      const view = viewportSize();
      const current = dockRef.current;
      const step = event.shiftKey ? 64 : 28;

      const move = (delta: number) => {
        event.preventDefault();
        commitDock(nudgeDock(current, delta, size, view));
      };
      const dockTo = (edge: RailEdge) => {
        event.preventDefault();
        commitDock({ edge, t: current.t });
      };

      if (current.edge === 'left' || current.edge === 'right') {
        if (event.key === 'ArrowUp') move(-step);
        else if (event.key === 'ArrowDown') move(step);
        else if (event.key === 'ArrowLeft') dockTo('left');
        else if (event.key === 'ArrowRight') dockTo('right');
        else if (event.key === 'Home') {
          event.preventDefault();
          commitDock({ edge: current.edge, t: 0 });
        } else if (event.key === 'End') {
          event.preventDefault();
          commitDock({ edge: current.edge, t: 1 });
        }
        return;
      }

      if (event.key === 'ArrowLeft') move(-step);
      else if (event.key === 'ArrowRight') move(step);
      else if (event.key === 'ArrowUp') dockTo('top');
      else if (event.key === 'ArrowDown') dockTo('bottom');
      else if (event.key === 'Home') {
        event.preventDefault();
        commitDock({ edge: current.edge, t: 0 });
      } else if (event.key === 'End') {
        event.preventDefault();
        commitDock({ edge: current.edge, t: 1 });
      }
    },
    [commitDock, enabled, railRef],
  );

  return {
    dock,
    dragging,
    onPointerDown,
    onClickCapture,
    onHandleKeyDown,
  };
}
