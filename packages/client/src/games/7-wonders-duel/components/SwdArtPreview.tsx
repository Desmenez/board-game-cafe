import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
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

/**
 * Hover (desktop) / long-press (touch) enlarges art so costs and chain icons are readable.
 */
export function SwdArtPreview({ preview, caption, className, children }: Props) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const anchorRef = useRef<HTMLDivElement>(null);
  const longPressRef = useRef<number | null>(null);

  const placeNearAnchor = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const previewW = 220;
    const previewH = 320;
    let x = rect.right + 12;
    let y = rect.top;
    if (x + previewW > window.innerWidth - 8) x = rect.left - previewW - 12;
    if (x < 8) x = Math.max(8, (window.innerWidth - previewW) / 2);
    if (y + previewH > window.innerHeight - 8) y = window.innerHeight - previewH - 8;
    if (y < 8) y = 8;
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
              className="pointer-events-none fixed z-[80] w-[11.5rem] rounded-lg border border-white/20 bg-slate-950/95 p-2 shadow-2xl"
              style={{ left: pos.x, top: pos.y }}
              role="presentation"
            >
              <div className="mx-auto w-[10rem]">{preview}</div>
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
