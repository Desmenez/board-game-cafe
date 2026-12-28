import {
  SOLSTIS_FIRE_ICONS,
  SOLSTIS_LAND_ASPECT,
  SOLSTIS_ROW_COLUMNS,
  SOLSTIS_SPIRIT_ASPECT,
  evaluateFires,
  parseSquareKey,
  positionKey,
  type SolstisLandTileId,
  type SolstisPanoramaCell,
  type SolstisPanoramaGrid,
  type SolstisPosition,
  type SolstisSpiritId,
} from 'shared';
import { cn } from '../../../utils/cn';
import type { SolstisBoardLayout } from '../boardLayout';
import { solstisImgOnError, solstisSpiritLabel, solstisSpiritUrl } from '../art';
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
  onTileZoom?: (payload: {
    kind: 'land' | 'rainbow';
    tileId?: SolstisLandTileId;
    label: string;
  }) => void;
  className?: string;
};

function litFireIds(panorama: Record<string, SolstisPanoramaCell>): Set<string> {
  const grid: SolstisPanoramaGrid = {};
  for (const [k, cell] of Object.entries(panorama)) {
    if (cell.kind === 'land' && cell.tileId) grid[k] = { kind: 'land', tileId: cell.tileId };
    else if (cell.kind === 'rainbow') grid[k] = { kind: 'rainbow' };
  }
  return new Set(
    evaluateFires(grid)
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

function rowWidthRem(row: number, tile: number, gap: number): number {
  const n = SOLSTIS_ROW_COLUMNS[row as 1 | 2 | 3 | 4 | 5 | 6].length;
  return n * tile + Math.max(0, n - 1) * gap;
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
  onTileZoom,
  className,
}: Props) {
  const lit = litFireIds(panorama);
  const highlightSet = new Set(highlightPositions.map((p) => positionKey(p.row, p.column)));
  const tile = layout.tileWidthRem;
  const gap = layout.tileGapRem;
  const tileH = tile / SOLSTIS_LAND_ASPECT;
  const maxW = rowWidthRem(6, tile, gap);

  return (
    <div className={cn('card space-y-2 p-3', className)}>
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      <div className="-mx-1 overflow-x-auto overscroll-x-contain px-1">
        <div
          className="relative mx-auto w-fit min-w-0"
          style={{ padding: `${layout.panoramaPadRem}rem` }}
        >
          <div className="flex flex-col items-center" style={{ gap: `${gap}rem` }}>
            {([1, 2, 3, 4, 5, 6] as const).map((row) => (
              <div key={row} className="flex justify-center" style={{ gap: `${gap}rem` }}>
                {SOLSTIS_ROW_COLUMNS[row].map((column) => {
                  const key = positionKey(row, column);
                  const cell = panorama[key];
                  const isTarget = highlightSet.has(key);
                  return (
                    <div key={key} style={{ width: `${tile}rem` }}>
                      <SolstisTile
                        cell={cell}
                        row={row}
                        column={column}
                        validTarget={isTarget}
                        litFire={tileLit(cell?.tileId, lit)}
                        onClick={
                          onCellClick && isTarget ? () => onCellClick(row, column) : undefined
                        }
                        onZoom={
                          cell && onTileZoom
                            ? () =>
                                onTileZoom({
                                  kind: cell.kind,
                                  tileId: cell.tileId,
                                  label: cell.kind === 'rainbow' ? 'สายรุ้ง' : (cell.tileId ?? key),
                                })
                            : undefined
                        }
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {placedSpirits.map((ps) => {
            const parsed = parseSquareKey(ps.squareKey);
            if (!parsed) return null;
            const topCols = SOLSTIS_ROW_COLUMNS[parsed.topRow];
            const leftIndex = topCols.indexOf(parsed.leftCol);
            if (leftIndex < 0) return null;
            const topRowW = rowWidthRem(parsed.topRow, tile, gap);
            const nextRow = (parsed.topRow + 1) as 1 | 2 | 3 | 4 | 5 | 6;
            const nextRowW = rowWidthRem(nextRow, tile, gap);
            const topOffsetX = (maxW - topRowW) / 2;
            const nextOffsetX = (maxW - nextRowW) / 2;
            const nextLeftIndex = SOLSTIS_ROW_COLUMNS[nextRow].indexOf(parsed.leftCol);
            const topLeftX = topOffsetX + leftIndex * (tile + gap);
            const nextLeftX = nextOffsetX + nextLeftIndex * (tile + gap);
            const cx = (topLeftX + nextLeftX) / 2 + tile;
            const cy = (parsed.topRow - 1) * (tileH + gap) + tileH + gap / 2;
            const spiritW = layout.spiritSizeRem;
            const spiritH = spiritW / SOLSTIS_SPIRIT_ASPECT;
            const url = solstisSpiritUrl(ps.spiritId);
            return (
              <div
                key={`${ps.squareKey}-${ps.spiritId}`}
                className="pointer-events-none absolute z-[2] overflow-hidden rounded-md border border-amber-200/50 bg-[color-mix(in_srgb,var(--bg-elevated)_80%,transparent)] shadow"
                style={{
                  width: `${spiritW}rem`,
                  height: `${spiritH}rem`,
                  left: `calc(${layout.panoramaPadRem}rem + ${cx}rem - ${spiritW / 2}rem)`,
                  top: `calc(${layout.panoramaPadRem}rem + ${cy}rem - ${spiritH / 2}rem)`,
                }}
                title={solstisSpiritLabel(ps.spiritId)}
              >
                <div className="absolute inset-0 flex items-center justify-center px-0.5 text-center text-[0.5rem]">
                  {solstisSpiritLabel(ps.spiritId)}
                </div>
                {url ? (
                  <img
                    src={url}
                    alt={solstisSpiritLabel(ps.spiritId)}
                    className="absolute inset-0 h-full w-full object-cover"
                    onError={solstisImgOnError}
                  />
                ) : null}
              </div>
            );
          })}

          {highlightSquares.map((sk) => {
            const parsed = parseSquareKey(sk);
            if (!parsed || !onSquareClick) return null;
            const topCols = SOLSTIS_ROW_COLUMNS[parsed.topRow];
            const leftIndex = topCols.indexOf(parsed.leftCol);
            const topRowW = rowWidthRem(parsed.topRow, tile, gap);
            const topOffsetX = (maxW - topRowW) / 2;
            const left = topOffsetX + leftIndex * (tile + gap);
            const top = (parsed.topRow - 1) * (tileH + gap);
            return (
              <button
                key={`hit-${sk}`}
                type="button"
                className="absolute z-[3] rounded-md border-2 border-sky-400/80 bg-sky-400/15"
                style={{
                  left: `calc(${layout.panoramaPadRem}rem + ${left}rem)`,
                  top: `calc(${layout.panoramaPadRem}rem + ${top}rem)`,
                  width: `calc(${tile * 2 + gap}rem)`,
                  height: `calc(${tileH * 2 + gap}rem)`,
                }}
                aria-label={`วางวิญญาณที่ ${sk}`}
                onClick={() => onSquareClick(sk)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
