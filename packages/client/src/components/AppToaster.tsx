import { useCallback, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import {
  resolveValue,
  ToastBar,
  useToaster,
  type ToastPosition,
  type ToasterProps,
} from 'react-hot-toast';
import './app-toaster.css';

const DEFAULT_OFFSET = 16;

/**
 * iPhone synthesizes mouseenter on touch and never fires mouseleave, so
 * react-hot-toast's hover pause sticks until a full reload. Only a real mouse
 * should pause the dismiss timer.
 */
function pausesOnHover(event: PointerEvent<HTMLElement>): boolean {
  return event.pointerType === 'mouse';
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getPositionStyle(position: ToastPosition, offset: number): CSSProperties {
  const top = position.includes('top');
  const verticalStyle: CSSProperties = top ? { top: 0 } : { bottom: 0 };
  const horizontalStyle: CSSProperties = position.includes('center')
    ? { justifyContent: 'center' }
    : position.includes('right')
      ? { justifyContent: 'flex-end' }
      : {};
  return {
    left: 0,
    right: 0,
    display: 'flex',
    position: 'absolute',
    transition: prefersReducedMotion()
      ? undefined
      : 'all 230ms cubic-bezier(.21,1.02,.73,1)',
    transform: `translateY(${offset * (top ? 1 : -1)}px)`,
    ...verticalStyle,
    ...horizontalStyle,
  };
}

function ToastSlot({
  id,
  visible,
  style,
  onHeightUpdate,
  children,
}: {
  id: string;
  visible: boolean;
  style: CSSProperties;
  onHeightUpdate: (toastId: string, height: number) => void;
  children: ReactNode;
}) {
  const observerRef = useRef<MutationObserver | null>(null);
  const ref = useCallback(
    (el: HTMLElement | null) => {
      observerRef.current?.disconnect();
      observerRef.current = null;
      if (!el) return;
      const updateHeight = () => {
        onHeightUpdate(id, el.getBoundingClientRect().height);
      };
      updateHeight();
      const observer = new MutationObserver(updateHeight);
      observer.observe(el, { subtree: true, childList: true, characterData: true });
      observerRef.current = observer;
    },
    [id, onHeightUpdate],
  );

  return (
    <div
      ref={ref}
      className={visible ? 'app-toaster-item app-toaster-item--visible' : 'app-toaster-item'}
      style={style}
    >
      {children}
    </div>
  );
}

export function AppToaster({
  reverseOrder,
  position = 'top-center',
  toastOptions,
  gutter,
  children,
  toasterId,
  containerStyle,
  containerClassName,
}: ToasterProps) {
  const { toasts, handlers } = useToaster(toastOptions, toasterId);
  const { startPause, endPause, calculateOffset, updateHeight } = handlers;

  const onPointerEnter = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (pausesOnHover(event)) startPause();
    },
    [startPause],
  );

  const onPointerLeave = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (pausesOnHover(event)) endPause();
    },
    [endPause],
  );

  return (
    <div
      data-rht-toaster={toasterId || ''}
      style={{
        position: 'fixed',
        zIndex: 9999,
        top: DEFAULT_OFFSET,
        left: DEFAULT_OFFSET,
        right: DEFAULT_OFFSET,
        bottom: DEFAULT_OFFSET,
        pointerEvents: 'none',
        ...containerStyle,
      }}
      className={containerClassName}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      {toasts.map((t) => {
        const toastPosition = t.position || position;
        const offset = calculateOffset(t, {
          reverseOrder,
          gutter,
          defaultPosition: position,
        });
        return (
          <ToastSlot
            key={t.id}
            id={t.id}
            visible={t.visible}
            style={getPositionStyle(toastPosition, offset)}
            onHeightUpdate={updateHeight}
          >
            {t.type === 'custom' ? (
              resolveValue(t.message, t)
            ) : children ? (
              children(t)
            ) : (
              <ToastBar toast={t} position={toastPosition} />
            )}
          </ToastSlot>
        );
      })}
    </div>
  );
}
