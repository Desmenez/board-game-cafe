import { useState } from 'react';
import type { SdBoardCell } from 'shared';
import { cn } from '../../../utils/cn';
import { sdBoardImageUrl } from '../art';
import { SPLENDOR_DUEL_BOARD_ASPECT, type SplendorDuelBoardLayout } from '../boardLayout';
import { SdToken } from './SdToken';

type Coord = { row: number; col: number };

type Props = {
  board: SdBoardCell[][];
  layout: SplendorDuelBoardLayout;
  selectedCells?: ReadonlySet<string>;
  legalCells?: ReadonlySet<string>;
  goldCells?: ReadonlySet<string>;
  onCellClick?: (row: number, col: number) => void;
  /** Outline cell hit targets (layout lab). */
  debugCells?: boolean;
};

export function SdBoard({
  board,
  layout,
  selectedCells,
  legalCells,
  goldCells,
  onCellClick,
  debugCells = false,
}: Props) {
  const size = board.length;
  const boardUrl = layout.showBoardArt ? sdBoardImageUrl('front') : '';
  const [boardFailed, setBoardFailed] = useState(false);
  const showArt = Boolean(boardUrl) && !boardFailed;

  const cells = board.flatMap((row, r) =>
    row.map((cell, c) => {
      const key = `${r},${c}`;
      const selected = selectedCells?.has(key);
      const legal = legalCells?.has(key);
      const goldPick = goldCells?.has(key);
      const clickable = Boolean(onCellClick && (legal || goldPick || cell != null));
      const cx = layout.colCenters[c] ?? (c + 0.5) * (100 / size);
      const cy = layout.rowCenters[r] ?? (r + 0.5) * (100 / size);

      return (
        <button
          key={key}
          type="button"
          disabled={!clickable}
          onClick={() => onCellClick?.(r, c)}
          className={cn(
            'absolute flex items-center justify-center rounded-[12%] transition',
            showArt
              ? 'border border-transparent bg-transparent'
              : 'border border-white/10 bg-black/25',
            selected && 'ring-2 ring-[var(--accent)] bg-[var(--accent)]/25',
            legal && !selected && 'ring-2 ring-emerald-400/80 bg-emerald-500/15',
            goldPick && 'ring-2 ring-amber-400 bg-amber-500/20',
            debugCells && 'outline outline-2 outline-fuchsia-400/80',
            clickable && 'hover:bg-white/10',
            !clickable && 'cursor-default',
          )}
          style={{
            left: `${cx - layout.cellWidth / 2}%`,
            top: `${cy - layout.cellHeight / 2}%`,
            width: `${layout.cellWidth}%`,
            height: `${layout.cellHeight}%`,
          }}
        >
          {cell ? (
            <div
              className="flex items-center justify-center"
              style={{
                width: `${layout.tokenSize}%`,
                height: `${layout.tokenSize}%`,
              }}
            >
              <SdToken color={cell} fill />
            </div>
          ) : showArt ? null : (
            <span className="text-[0.5rem] text-white/20" aria-hidden>
              ·
            </span>
          )}
        </button>
      );
    }),
  );

  if (showArt) {
    return (
      <div
        className="relative mx-auto w-full max-w-xl overflow-hidden rounded-xl shadow-inner"
        style={{ aspectRatio: SPLENDOR_DUEL_BOARD_ASPECT }}
      >
        <img
          src={boardUrl}
          alt="กระดาน Splendor Duel"
          className="absolute inset-0 h-full w-full object-fill"
          onError={() => setBoardFailed(true)}
          draggable={false}
        />
        {cells}
      </div>
    );
  }

  return (
    <div className="relative mx-auto w-full max-w-md rounded-xl border border-[var(--border-1)] bg-[linear-gradient(160deg,#2a2418_0%,#3d3424_45%,#1e1a12_100%)] p-[3%] shadow-inner">
      <div className="relative aspect-square">{cells}</div>
    </div>
  );
}

export type { Coord as SdBoardCoord };
