import {
  SOLSTIS_FIRE_ICONS,
  SOLSTIS_ROW_COLUMNS,
  SOLSTIS_VALID_SQUARES,
  evaluateFires,
  parseSquareKey,
  positionKey,
  type SolstisPanoramaCell,
  type SolstisPosition,
  type SolstisSpiritId,
} from 'shared';
import { cn } from '../../../utils/cn';
import type { SolstisBoardLayout } from '../boardLayout';
import { solstisSpiritLabel, solstisSpiritUrl, solstisImgOnError } from '../art';
import { SolstisTile } from './SolstisTile';

type Props = {
  panorama: Record<string, SolstisPanoramaCell>;
  placedSpirits: { spiritId: SolstisSpiritId; squareKey: string }[];
  layout: SolstisBoardLayout;
  title: string;
  highlightPositions?: SolstisPosition[];
  highlightSquares?: string[];
  onCellClick?: (row: number, column: number) => void;
  onSquareClick?: (squareKey: string) => void;
  className?: string;
};

function litFireIds(panorama: Record<string, SolstisPanoramaCell>): Set<string> {
  const grid: Record<string, { kind: 'land' | 'rainbow'; tileId?: string }> = {};
  for (const [k, cell] of Object.entries(panorama)) {
    if (cell.kind === 'land' && cell.tileId) grid[k] = { kind: 'land', tileId: cell.tileId };
    else if (cell.kind === 'rainbow') grid[k] = { kind: 'rainbow' };
  }
  return new Set(
    evaluateFires(grid as never)
      .filter((f) => f.lit)
      .map((f) => f.fireId),
  );
}

function tileLit(tileId: string | undefined, lit: Set<string>): boolean {
  if (!tileId) return false;
  for (const f of SOLSTIS_FIRE_ICONS) {
    if (!lit.has(f.id)) continue;
    if (f.kind === 'full' && f.tileId === tileId) return true;
    if (f.kind === 'split' && (f.leftHalfTileId === tileId || f.rightHalfTileId === tileId)) {
      return true;
    }
  }
  return false;
}

export function SolstisPanorama({
  panorama,
  placedSpirits,
  layout,
  title,
  highlightPositions = [],
  highlightSquares = [],
  onCellClick,
  onSquareClick,
  className,
}: Props) {
  const lit = litFireIds(panorama);
  const highlightSet = new Set(highlightPositions.map((p) => positionKey(p.row, p.column)));
  const squareSet = new Set(highlightSquares);

  return (
    <div className={cn('card space-y-2 p-3', className)}>
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      <div className="relative mx-auto w-fit" style={{ padding: `${layout.panoramaPadRem}rem` }}>
        <div className="flex flex-col items-center" style={{ gap: `${layout.tileGapRem}rem` }}>
          {([1, 2, 3, 4, 5, 6] as const).map((row) => (
            <div
              key={row}
              className="flex justify-center"
              style={{ gap: `${layout.tileGapRem}rem` }}
            >
              {SOLSTIS_ROW_COLUMNS[row].map((column) => {
                const key = positionKey(row, column);
                const cell = panorama[key];
                return (
                  <div key={key} style={{ width: `${layout.tileWidthRem}rem` }}>
                    <SolstisTile
                      cell={cell}
                      row={row}
                      column={column}
                      validTarget={highlightSet.has(key)}
                      litFire={tileLit(cell?.tileId, lit)}
                      onClick={
                        onCellClick && highlightSet.has(key)
                          ? () => onCellClick(row, column)
                          : undefined
                      }
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Spirit overlays at 2x2 centers */}
        {placedSpirits.map((ps) => {
          const parsed = parseSquareKey(ps.squareKey);
          if (!parsed) return null;
          const sq = SOLSTIS_VALID_SQUARES.find((s) => s.key === ps.squareKey);
          if (!sq) return null;
          // Approximate center using grid geometry: find mid between the four cells.
          const cols = SOLSTIS_ROW_COLUMNS[parsed.topRow];
          const leftIndex = cols.indexOf(parsed.leftCol);
          if (leftIndex < 0) return null;
          const tile = layout.tileWidthRem;
          const gap = layout.tileGapRem;
          const rowWidth = (c: number) => {
            const n = SOLSTIS_ROW_COLUMNS[c as 1 | 2 | 3 | 4 | 5 | 6].length;
            return n * tile + (n - 1) * gap;
          };
          const maxW = rowWidth(6);
          const topRowW = rowWidth(parsed.topRow);
          const nextRowW = rowWidth((parsed.topRow + 1) as 1 | 2 | 3 | 4 | 5 | 6);
          const topOffsetX = (maxW - topRowW) / 2;
          const nextOffsetX = (maxW - nextRowW) / 2;
          const topLeftX = topOffsetX + leftIndex * (tile + gap);
          const nextLeftIndex = SOLSTIS_ROW_COLUMNS[
            (parsed.topRow + 1) as 1 | 2 | 3 | 4 | 5 | 6
          ].indexOf(parsed.leftCol);
          const nextLeftX = nextOffsetX + nextLeftIndex * (tile + gap);
          const cx = (topLeftX + nextLeftX) / 2 + tile;
          const cy = (parsed.topRow - 1) * (tile + gap) + tile + gap / 2;
          const url = solstisSpiritUrl(ps.spiritId);
          return (
            <div
              key={`${ps.squareKey}-${ps.spiritId}`}
              className="pointer-events-none absolute z-[2] flex items-center justify-center rounded-full border border-amber-200/40 bg-[color-mix(in_srgb,var(--bg-elevated)_85%,transparent)] shadow"
              style={{
                width: `${layout.spiritSizeRem}rem`,
                height: `${layout.spiritSizeRem}rem`,
                left: `calc(${layout.panoramaPadRem}rem + ${cx}rem - ${layout.spiritSizeRem / 2}rem)`,
                top: `calc(${layout.panoramaPadRem}rem + ${cy}rem - ${layout.spiritSizeRem / 2}rem)`,
              }}
              title={solstisSpiritLabel(ps.spiritId)}
            >
              {url ? (
                <img
                  src={url}
                  alt={solstisSpiritLabel(ps.spiritId)}
                  className="h-full w-full rounded-full object-cover"
                  onError={solstisImgOnError}
                />
              ) : (
                <span className="px-1 text-center text-[0.55rem] leading-tight">
                  {solstisSpiritLabel(ps.spiritId)}
                </span>
              )}
            </div>
          );
        })}

        {/* Clickable square targets for spirit placement */}
        {highlightSquares.map((sk) => {
          const parsed = parseSquareKey(sk);
          if (!parsed || !onSquareClick) return null;
          const tile = layout.tileWidthRem;
          const gap = layout.tileGapRem;
          const rowWidth = (c: number) => {
            const n = SOLSTIS_ROW_COLUMNS[c as 1 | 2 | 3 | 4 | 5 | 6].length;
            return n * tile + (n - 1) * gap;
          };
          const maxW = rowWidth(6);
          const topRowW = rowWidth(parsed.topRow);
          const leftIndex = SOLSTIS_ROW_COLUMNS[parsed.topRow].indexOf(parsed.leftCol);
          const topOffsetX = (maxW - topRowW) / 2;
          const left = topOffsetX + leftIndex * (tile + gap);
          const top = (parsed.topRow - 1) * (tile + gap);
          return (
            <button
              key={`hit-${sk}`}
              type="button"
              className={cn(
                'absolute z-[3] rounded-md border-2 border-sky-400/80 bg-sky-400/15',
                squareSet.has(sk) && 'animate-pulse',
              )}
              style={{
                left: `calc(${layout.panoramaPadRem}rem + ${left}rem)`,
                top: `calc(${layout.panoramaPadRem}rem + ${top}rem)`,
                width: `calc(${tile * 2 + gap}rem)`,
                height: `calc(${tile * 2 + gap}rem)`,
              }}
              aria-label={`วางวิญญาณที่ ${sk}`}
              onClick={() => onSquareClick(sk)}
            />
          );
        })}
      </div>
    </div>
  );
}
