import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../../utils/cn';

type Props = {
  /** Larger face shown in the floating preview. */
  preview: ReactNode;
  /** Optional caption under the preview (cost, VP, etc.). */
  caption?: ReactNode;
  className?: string;
  children: ReactNode;
};

const PREVIEW_W = 232;
const GAP = 12;
const EDGE = 8;

/**
 * Hover (desktop) / long-press (touch) enlarges art so costs and chain icons are readable.
 */
export function SwdArtPreview({ preview, caption, className, children }: Props) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const anchorRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const longPressRef = useRef<number | null>(null);

  const placeNearAnchor = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const previewW = previewRef.current?.offsetWidth ?? PREVIEW_W;
    const previewH = previewRef.current?.offsetHeight ?? 360;
    let x = rect.right + GAP;
    let y = rect.top;
    if (x + previewW > window.innerWidth - EDGE) x = rect.left - previewW - GAP;
    if (x < EDGE) x = Math.max(EDGE, (window.innerWidth - previewW) / 2);
    if (y + previewH > window.innerHeight - EDGE) y = window.innerHeight - previewH - EDGE;
    if (y < EDGE) y = EDGE;
    setPos({ x, y });
  }, []);

  const show = useCallback(() => {
    placeNearAnchor();
    setOpen(true);
  }, [placeNearAnchor]);

  const hide = useCallback(() => {
    if (longPressRef.current != null) {
      window.clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
    setOpen(false);
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    placeNearAnchor();
  }, [open, caption, placeNearAnchor]);

  useEffect(() => () => hide(), [hide]);

  return (
    <div
      ref={anchorRef}
      className={cn('relative', className)}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onTouchStart={() => {
        longPressRef.current = window.setTimeout(() => show(), 380);
      }}
      onTouchEnd={hide}
      onTouchCancel={hide}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
      {open
        ? createPortal(
            <div
              ref={previewRef}
              className="pointer-events-none fixed z-[80] w-[14.5rem] rounded-lg border border-white/20 bg-slate-950/95 p-2 shadow-2xl"
              style={{ left: pos.x, top: pos.y }}
              role="presentation"
            >
              <div className="mx-auto w-full">{preview}</div>
              {caption ? (
                <div className="mt-2 text-[0.7rem] leading-snug text-white/90">{caption}</div>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
