import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../utils/cn';

export type HoverCardSide = 'top' | 'right' | 'bottom' | 'left';
export type HoverCardAlign = 'start' | 'center' | 'end';

type HoverCardContextValue = {
  open: boolean;
  contentId: string;
  triggerRef: { current: HTMLElement | null };
  contentRef: { current: HTMLDivElement | null };
  openDelay: number;
  closeDelay: number;
  setOpen: (open: boolean) => void;
  scheduleOpen: (delay?: number) => void;
  scheduleClose: (delay?: number) => void;
  cancelTimers: () => void;
};

const HoverCardContext = createContext<HoverCardContextValue | null>(null);

function useHoverCardContext(component: string): HoverCardContextValue {
  const ctx = useContext(HoverCardContext);
  if (!ctx) {
    throw new Error(`${component} must be used within HoverCard`);
  }
  return ctx;
}

function isCoarsePointer(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(hover: none), (pointer: coarse)').matches;
}

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (!ref) return;
  if (typeof ref === 'function') ref(value);
  else ref.current = value;
}

function mergeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return (value: T | null) => {
    for (const ref of refs) assignRef(ref, value);
  };
}

export type HoverCardProps = {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Delay before opening on hover. Default 180ms. */
  openDelay?: number;
  /** Delay before closing after pointer leave. Default 140ms. */
  closeDelay?: number;
};

/**
 * Preview card that opens on hover/focus — shadcn-style composition:
 * HoverCard > HoverCardTrigger + HoverCardContent.
 */
export function HoverCard({
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  openDelay = 180,
  closeDelay = 140,
}: HoverCardProps) {
  const contentId = useId();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;
  const triggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolledOpen(next);
      onOpenChangeRef.current?.(next);
    },
    [openProp],
  );

  const cancelTimers = useCallback(() => {
    if (openTimerRef.current != null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current != null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleOpen = useCallback(
    (delay = openDelay) => {
      cancelTimers();
      if (delay <= 0) {
        setOpen(true);
        return;
      }
      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = null;
        setOpen(true);
      }, delay);
    },
    [cancelTimers, openDelay, setOpen],
  );

  const scheduleClose = useCallback(
    (delay = closeDelay) => {
      cancelTimers();
      if (delay <= 0) {
        setOpen(false);
        return;
      }
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        setOpen(false);
      }, delay);
    },
    [cancelTimers, closeDelay, setOpen],
  );

  useEffect(() => () => cancelTimers(), [cancelTimers]);

  const value = useMemo<HoverCardContextValue>(
    () => ({
      open,
      contentId,
      triggerRef,
      contentRef,
      openDelay,
      closeDelay,
      setOpen,
      scheduleOpen,
      scheduleClose,
      cancelTimers,
    }),
    [cancelTimers, closeDelay, contentId, open, openDelay, scheduleClose, scheduleOpen, setOpen],
  );

  return <HoverCardContext.Provider value={value}>{children}</HoverCardContext.Provider>;
}

export type HoverCardTriggerProps = {
  children: ReactElement;
  /** Merge trigger props onto the child element. */
  asChild?: boolean;
  /** Override root open delay. Matches shadcn Base UI `delay`. */
  delay?: number;
  closeDelay?: number;
  className?: string;
};

export function HoverCardTrigger({
  children,
  asChild = false,
  delay,
  closeDelay,
  className,
}: HoverCardTriggerProps) {
  const ctx = useHoverCardContext('HoverCardTrigger');
  const child = Children.only(children);

  const openNow = () => {
    if (isCoarsePointer()) return;
    ctx.scheduleOpen(delay);
  };
  const closeSoon = () => {
    if (isCoarsePointer()) return;
    ctx.scheduleClose(closeDelay);
  };

  const triggerProps = {
    ref: mergeRefs(
      ctx.triggerRef,
      isValidElement(child) ? (child as ReactElement & { ref?: Ref<HTMLElement> }).ref : undefined,
    ),
    'aria-expanded': ctx.open,
    'aria-controls': ctx.open ? ctx.contentId : undefined,
    onMouseEnter: (event: MouseEvent<HTMLElement>) => {
      if (isValidElement(child)) {
        (child.props as HTMLAttributes<HTMLElement>).onMouseEnter?.(event);
      }
      openNow();
    },
    onMouseLeave: (event: MouseEvent<HTMLElement>) => {
      if (isValidElement(child)) {
        (child.props as HTMLAttributes<HTMLElement>).onMouseLeave?.(event);
      }
      closeSoon();
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      if (isValidElement(child)) {
        (child.props as HTMLAttributes<HTMLElement>).onFocus?.(event);
      }
      if (isCoarsePointer()) return;
      ctx.scheduleOpen(0);
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (isValidElement(child)) {
        (child.props as HTMLAttributes<HTMLElement>).onBlur?.(event);
      }
      const next = event.relatedTarget as Node | null;
      if (ctx.contentRef.current?.contains(next)) return;
      ctx.scheduleClose(0);
    },
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (isValidElement(child)) {
        (child.props as HTMLAttributes<HTMLElement>).onPointerDown?.(event);
      }
      if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
      ctx.cancelTimers();
    },
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (isValidElement(child)) {
        (child.props as HTMLAttributes<HTMLElement>).onClick?.(event);
      }
      if (!isCoarsePointer()) return;
      event.preventDefault();
      event.stopPropagation();
      ctx.setOpen(!ctx.open);
    },
  };

  if (asChild && isValidElement(child)) {
    const childProps = child.props as HTMLAttributes<HTMLElement> & { tabIndex?: number };
    return cloneElement(child, {
      ...triggerProps,
      className: cn(childProps.className, className),
      tabIndex: childProps.tabIndex ?? 0,
    } as Partial<typeof child.props>);
  }

  return (
    <span className={cn('inline-flex', className)} {...triggerProps}>
      {child}
    </span>
  );
}

export type HoverCardContentProps = HTMLAttributes<HTMLDivElement> & {
  side?: HoverCardSide;
  align?: HoverCardAlign;
  sideOffset?: number;
};

type Position = {
  top: number;
  left: number;
  side: HoverCardSide;
};

function computePosition(
  trigger: DOMRect,
  content: { width: number; height: number },
  side: HoverCardSide,
  align: HoverCardAlign,
  offset: number,
  padding: number,
): Position {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const fits: Record<HoverCardSide, boolean> = {
    top: trigger.top - offset - content.height >= padding,
    bottom: trigger.bottom + offset + content.height <= vh - padding,
    left: trigger.left - offset - content.width >= padding,
    right: trigger.right + offset + content.width <= vw - padding,
  };

  let resolvedSide = side;
  if (side === 'bottom' && !fits.bottom && fits.top) resolvedSide = 'top';
  else if (side === 'top' && !fits.top && fits.bottom) resolvedSide = 'bottom';
  else if (side === 'left' && !fits.left && fits.right) resolvedSide = 'right';
  else if (side === 'right' && !fits.right && fits.left) resolvedSide = 'left';

  let top = 0;
  let left = 0;
  if (resolvedSide === 'bottom') top = trigger.bottom + offset;
  if (resolvedSide === 'top') top = trigger.top - offset - content.height;
  if (resolvedSide === 'left') left = trigger.left - offset - content.width;
  if (resolvedSide === 'right') left = trigger.right + offset;

  if (resolvedSide === 'top' || resolvedSide === 'bottom') {
    if (align === 'start') left = trigger.left;
    else if (align === 'end') left = trigger.right - content.width;
    else left = trigger.left + trigger.width / 2 - content.width / 2;
  } else if (align === 'start') {
    top = trigger.top;
  } else if (align === 'end') {
    top = trigger.bottom - content.height;
  } else {
    top = trigger.top + trigger.height / 2 - content.height / 2;
  }

  left = Math.min(Math.max(padding, left), Math.max(padding, vw - padding - content.width));
  top = Math.min(Math.max(padding, top), Math.max(padding, vh - padding - content.height));
  return { top, left, side: resolvedSide };
}

export function HoverCardContent({
  children,
  className,
  side = 'bottom',
  align = 'center',
  sideOffset = 8,
  style,
  ...props
}: HoverCardContentProps) {
  const ctx = useHoverCardContext('HoverCardContent');
  const [pos, setPos] = useState<Position | null>(null);

  const place = useCallback(() => {
    const trigger = ctx.triggerRef.current;
    const content = ctx.contentRef.current;
    if (!trigger || !content) return;
    const rect = content.getBoundingClientRect();
    setPos(
      computePosition(
        trigger.getBoundingClientRect(),
        { width: rect.width, height: rect.height },
        side,
        align,
        sideOffset,
        8,
      ),
    );
  }, [align, ctx.contentRef, ctx.triggerRef, side, sideOffset]);

  useLayoutEffect(() => {
    if (!ctx.open) {
      setPos(null);
      return;
    }
    place();
  }, [ctx.open, place, children]);

  useEffect(() => {
    if (!ctx.open) return;
    const onReposition = () => place();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') ctx.setOpen(false);
    };
    const onPointer = (event: Event) => {
      if (!isCoarsePointer()) return;
      const target = event.target as Node | null;
      if (ctx.triggerRef.current?.contains(target)) return;
      if (ctx.contentRef.current?.contains(target)) return;
      ctx.setOpen(false);
    };
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer, true);
    return () => {
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer, true);
    };
  }, [ctx, place]);

  if (!ctx.open || typeof document === 'undefined') return null;

  const contentStyle: CSSProperties = {
    ...style,
    top: pos?.top ?? 0,
    left: pos?.left ?? 0,
    visibility: pos ? 'visible' : 'hidden',
  };

  return createPortal(
    <div
      {...props}
      ref={ctx.contentRef}
      id={ctx.contentId}
      data-side={pos?.side ?? side}
      data-align={align}
      className={cn('ui-hover-card', className)}
      style={contentStyle}
      onMouseEnter={() => {
        if (!isCoarsePointer()) ctx.cancelTimers();
      }}
      onMouseLeave={() => {
        if (!isCoarsePointer()) ctx.scheduleClose();
      }}
    >
      {children}
    </div>,
    document.body,
  );
}
