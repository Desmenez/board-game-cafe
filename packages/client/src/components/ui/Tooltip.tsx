import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../utils/cn';

export type TooltipProps = {
  content: ReactNode;
  children: ReactElement;
  className?: string;
  contentClassName?: string;
  /**
   * Touch without a child click handler: tap toggles the tip.
   * When the child already handles click (e.g. pick), use long-press instead.
   */
  touchMode?: 'tap' | 'long-press';
};

function isCoarsePointer(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(hover: none), (pointer: coarse)').matches;
}

/**
 * Lightweight accessible tooltip — hover/focus on desktop; tap or long-press on touch.
 * Outside press dismisses. No Radix dependency (tooltip package not in the client).
 */
export function Tooltip({
  content,
  children,
  className,
  contentClassName,
  touchMode,
}: TooltipProps) {
  const tipId = useId();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0, flipped: false });
  const rootRef = useRef<HTMLSpanElement>(null);
  const longPressRef = useRef<number | null>(null);
  const didLongPressRef = useRef(false);
  const childHasClick =
    isValidElement(children) &&
    typeof (children.props as { onClick?: unknown }).onClick === 'function';
  const resolvedTouchMode = touchMode ?? (childHasClick ? 'long-press' : 'tap');

  const place = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tipW = 260;
    let x = rect.left + rect.width / 2 - tipW / 2;
    let y = rect.bottom + 8;
    let flipped = false;
    if (x < 8) x = 8;
    if (x + tipW > window.innerWidth - 8) x = window.innerWidth - tipW - 8;
    // Prefer below; if that would leave the viewport, flip above the trigger.
    // Use translateY(-100%) so short tips sit flush without a fixed tipH guess.
    if (y > window.innerHeight - 120) {
      flipped = true;
      y = rect.top - 8;
    }
    if (!flipped && y < 8) y = 8;
    if (flipped && y < 8) {
      flipped = false;
      y = 8;
    }
    setPos({ x, y, flipped });
  }, []);

  const show = useCallback(() => {
    place();
    setOpen(true);
  }, [place]);

  const hide = useCallback(() => {
    if (longPressRef.current != null) {
      window.clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
    setOpen(false);
  }, []);

  const toggle = useCallback(() => {
    setOpen((was) => {
      if (!was) place();
      return !was;
    });
  }, [place]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: Event) => {
      const target = event.target as Node | null;
      if (rootRef.current?.contains(target)) return;
      hide();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    };
    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [hide, open]);

  useEffect(() => () => hide(), [hide]);

  if (!isValidElement(children)) return children;

  const child = Children.only(children) as ReactElement<{
    'aria-describedby'?: string;
  }>;

  const trigger = cloneElement(child, {
    'aria-describedby': open ? tipId : child.props['aria-describedby'],
  });

  return (
    <span
      ref={rootRef}
      className={cn('inline-flex', className)}
      onMouseEnter={() => {
        if (!isCoarsePointer()) show();
      }}
      onMouseLeave={() => {
        if (!isCoarsePointer()) hide();
      }}
      onFocus={() => {
        // Touch taps focus <button> first; opening here races with tap-toggle and closes instantly.
        // Keyboard / fine-pointer focus still opens (hover covers mouse-move).
        if (isCoarsePointer()) return;
        show();
      }}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) hide();
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
        didLongPressRef.current = false;
        if (longPressRef.current != null) {
          window.clearTimeout(longPressRef.current);
          longPressRef.current = null;
        }
        if (resolvedTouchMode === 'long-press') {
          longPressRef.current = window.setTimeout(() => {
            didLongPressRef.current = true;
            longPressRef.current = null;
            show();
          }, 420);
        }
      }}
      onPointerUp={() => {
        if (longPressRef.current != null) {
          window.clearTimeout(longPressRef.current);
          longPressRef.current = null;
        }
      }}
      onPointerCancel={() => {
        if (longPressRef.current != null) {
          window.clearTimeout(longPressRef.current);
          longPressRef.current = null;
        }
        didLongPressRef.current = false;
      }}
      onClickCapture={(e) => {
        // After a long-press tip, the synthetic click must not fire child onPick.
        if (!didLongPressRef.current) return;
        didLongPressRef.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
      onClick={(e) => {
        if (!isCoarsePointer()) return;
        if (resolvedTouchMode !== 'tap') return;
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }}
    >
      {trigger}
      {open
        ? createPortal(
            <div
              id={tipId}
              role="tooltip"
              className={cn(
                'pointer-events-none fixed z-[90] max-w-[16.25rem] rounded-lg border border-white/15 bg-slate-950/95 px-3 py-2 text-left shadow-xl',
                contentClassName,
              )}
              style={{
                left: pos.x,
                top: pos.y,
                width: 260,
                transform: pos.flipped ? 'translateY(-100%)' : undefined,
              }}
            >
              {content}
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}
