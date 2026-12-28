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
  tokenSizeRem?: number;
};

export function SdBoard({
  board,
  layout,
  selectedCells,
  legalCells,
  goldCells,
  onCellClick,
  tokenSizeRem = 2.25,
}: Props) {
  const size = board.length;
  const boardUrl = layout.showBoardArt ? sdBoardImageUrl('front') : '';
  const [boardFailed, setBoardFailed] = useState(false);
  const showArt = Boolean(boardUrl) && !boardFailed;

  const grid = (
    <div
      className="grid h-full w-full"
      style={{
        gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
        gap: `${layout.cellGap}%`,
      }}
    >
      {board.map((row, r) =>
        row.map((cell, c) => {
          const key = `${r},${c}`;
          const selected = selectedCells?.has(key);
          const legal = legalCells?.has(key);
          const goldPick = goldCells?.has(key);
          const clickable = Boolean(onCellClick && (legal || goldPick || cell != null));

          return (
            <button
              key={key}
              type="button"
              disabled={!clickable}
              onClick={() => onCellClick?.(r, c)}
              className={cn(
                'relative flex items-center justify-center rounded-md transition',
                showArt
                  ? 'border border-transparent bg-transparent'
                  : 'aspect-square border border-white/10 bg-black/25',
                selected && 'ring-2 ring-[var(--accent)] bg-[var(--accent)]/20',
                legal && !selected && 'ring-2 ring-emerald-400/80 bg-emerald-500/15',
                goldPick && 'ring-2 ring-amber-400 bg-amber-500/20',
                clickable && 'hover:bg-white/10',
                !clickable && 'cursor-default',
              )}
            >
              {cell ? (
                <div
                  style={{
                    width: `${layout.tokenSize}%`,
                    height: `${layout.tokenSize}%`,
                  }}
                  className="flex items-center justify-center"
                >
                  <SdToken color={cell} sizeRem={tokenSizeRem} />
                </div>
              ) : showArt ? null : (
                <span className="text-[0.5rem] text-white/20" aria-hidden>
                  ·
                </span>
              )}
            </button>
          );
        }),
      )}
    </div>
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
        <div
          className="absolute"
          style={{
            left: `${layout.gridLeft}%`,
            top: `${layout.gridTop}%`,
            width: `${layout.gridWidth}%`,
            height: `${layout.gridHeight}%`,
          }}
        >
          {grid}
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto w-full max-w-md rounded-xl border border-[var(--border-1)] bg-[linear-gradient(160deg,#2a2418_0%,#3d3424_45%,#1e1a12_100%)] p-[3%] shadow-inner">
      <div className="aspect-square">{grid}</div>
    </div>
  );
}

export type { Coord as SdBoardCoord };
