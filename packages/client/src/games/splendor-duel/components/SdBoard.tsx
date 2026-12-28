import type { SdBoardCell } from 'shared';
import { cn } from '../../../utils/cn';
import type { SplendorDuelBoardLayout } from '../boardLayout';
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

  return (
    <div
      className="relative mx-auto w-full max-w-md rounded-xl border border-[var(--border-1)] bg-[linear-gradient(160deg,#2a2418_0%,#3d3424_45%,#1e1a12_100%)] shadow-inner"
      style={{ padding: `${layout.boardPadding}%` }}
    >
      <div
        className="grid"
        style={{
          gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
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
                  'relative flex aspect-square items-center justify-center rounded-md border border-white/10 bg-black/25 transition',
                  selected && 'ring-2 ring-[var(--accent)] bg-[var(--accent)]/15',
                  legal && !selected && 'ring-2 ring-emerald-400/80 bg-emerald-500/10',
                  goldPick && 'ring-2 ring-amber-400 bg-amber-500/15',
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
                ) : (
                  <span className="text-[0.5rem] text-white/20" aria-hidden>
                    ·
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}

export type { Coord as SdBoardCoord };
