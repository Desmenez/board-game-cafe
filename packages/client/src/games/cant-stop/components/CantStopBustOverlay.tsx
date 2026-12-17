import { useEffect, useRef, useState } from 'react';
import { CANT_STOP_COLOR_HEX, type CantStopBustInfo, type CantStopColumn } from 'shared';
import { cn } from '../../../utils/cn';
import {
  DEFAULT_CANT_STOP_LAYOUT,
  type CantStopBoardLayout,
  cantStopSpacePos,
} from '../boardLayout';

const BUST_MS = 2500;

type Props = {
  bustInfo: CantStopBustInfo | null;
  layout?: CantStopBoardLayout;
  /** When true, keep showing (layout lab preview). */
  forceShow?: boolean;
  className?: string;
};

/**
 * Board-centered bust banner (~2.5s) + flash of lost runner positions.
 * Fires once per `bustInfo.seq` so every client (including waiters) sees it.
 * Centering uses flex (not transform) so shake/pulse cannot shift resting position.
 */
export function CantStopBustOverlay({
  bustInfo,
  layout = DEFAULT_CANT_STOP_LAYOUT,
  forceShow,
  className,
}: Props) {
  const [visibleSeq, setVisibleSeq] = useState<number | null>(null);
  const shownSeqRef = useRef<number | null>(null);
  const forceShowRef = useRef(Boolean(forceShow));

  useEffect(() => {
    const wasForceShow = forceShowRef.current;
    forceShowRef.current = Boolean(forceShow);

    if (forceShow) {
      if (bustInfo) setVisibleSeq(bustInfo.seq);
      return;
    }

    // Leaving the layout-lab preview: hide without starting a timed show.
    if (wasForceShow) {
      setVisibleSeq(null);
      return;
    }

    const seq = bustInfo?.seq;
    if (seq == null) return;
    // Already finished this seq (e.g. effect re-run) — do not replay.
    if (shownSeqRef.current === seq) return;

    setVisibleSeq(seq);
    const timer = window.setTimeout(() => {
      shownSeqRef.current = seq;
      setVisibleSeq((current) => (current === seq ? null : current));
    }, BUST_MS);
    return () => window.clearTimeout(timer);
  }, [bustInfo?.seq, forceShow]);

  const show = Boolean(bustInfo && (forceShow || visibleSeq === bustInfo.seq));
  if (!show || !bustInfo) return null;

  const lostEntries = Object.entries(bustInfo.lostRunners) as Array<[string, number]>;

  return (
    <div
      className={cn('pointer-events-none absolute inset-0 z-20 overflow-hidden', className)}
      aria-live="assertive"
    >
      {lostEntries.map(([colStr, space]) => {
        const col = Number(colStr) as CantStopColumn;
        const pos = cantStopSpacePos(layout, col, space);
        if (!pos) return null;
        return (
          <div
            key={`lost-${col}-${space}`}
            className="cant-stop-runner-flash absolute rounded-full border-2 border-white bg-white/90"
            style={{
              left: `${pos.left}%`,
              top: `${pos.top}%`,
              width: `${layout.pieceSize * 1.15}%`,
              height: `${layout.pieceSize * 1.15}%`,
            }}
            aria-hidden
          />
        );
      })}

      <div className="absolute inset-0 flex items-center justify-center p-3">
        <div
          className={cn(
            'cant-stop-bust-banner w-full max-w-[80%] rounded-2xl border-2 border-red-400',
            'bg-red-950/95 px-4 py-3 text-center shadow-2xl',
          )}
        >
          <p className="text-[11px] font-bold tracking-[0.2em] text-red-300 uppercase">บัส!</p>
          <p className="mt-1 flex items-center justify-center gap-2 font-display text-lg font-bold text-white">
            <span
              className="inline-block size-3 rounded-full border border-black/40"
              style={{ background: CANT_STOP_COLOR_HEX[bustInfo.color] }}
              aria-hidden
            />
            {bustInfo.playerName}
          </p>
          <div className="mt-2 flex justify-center gap-1.5">
            {bustInfo.dice.map((face, i) => (
              <span
                key={`bust-die-${i}-${face}`}
                className="flex size-9 items-center justify-center rounded-md border border-red-300/40 bg-red-900/80 font-display text-lg font-bold text-white"
              >
                {face}
              </span>
            ))}
          </div>
          <p className="mt-2 text-sm text-red-100">
            ทอยได้ {bustInfo.dice.join('-')} — ตัววิ่งหาย หมดตา
          </p>
        </div>
      </div>
    </div>
  );
}
