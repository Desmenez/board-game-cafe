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

type RowMetrics = {
  cols: readonly number[];
  widths: number[];
  lefts: number[];
  total: number;
  rowHeight: number;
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

function cellWidthRem(
  row: number,
  column: number,
  panorama: Record<string, SolstisPanoramaCell>,
  highlightSet: Set<string>,
  filledW: number,
  emptyW: number,
): number {
  const key = positionKey(row, column);
  return panorama[key] || highlightSet.has(key) ? filledW : emptyW;
}

function buildRowMetrics(
  row: 1 | 2 | 3 | 4 | 5 | 6,
  panorama: Record<string, SolstisPanoramaCell>,
  highlightSet: Set<string>,
  filledW: number,
  emptyW: number,
  gap: number,
): RowMetrics {
  const cols = SOLSTIS_ROW_COLUMNS[row];
  const widths = cols.map((column) =>
    cellWidthRem(row, column, panorama, highlightSet, filledW, emptyW),
  );
  const heights = widths.map((w) => w / SOLSTIS_LAND_ASPECT);
  const lefts: number[] = [];
  let x = 0;
  for (let i = 0; i < widths.length; i++) {
    lefts.push(x);
    x += widths[i]! + (i < widths.length - 1 ? gap : 0);
  }
  return {
    cols,
    widths,
    lefts,
    total: x,
    rowHeight: heights.length ? Math.max(...heights) : 0,
  };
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
  const filledW = layout.tileWidthRem;
  const emptyW = layout.emptyTileWidthRem;
  const gap = layout.tileGapRem;

  const rows = ([1, 2, 3, 4, 5, 6] as const).map((row) =>
    buildRowMetrics(row, panorama, highlightSet, filledW, emptyW, gap),
  );
  const maxW = Math.max(...rows.map((r) => r.total), 0);
  const rowTops: number[] = [];
  {
    let y = 0;
    for (const r of rows) {
      rowTops.push(y);
      y += r.rowHeight + gap;
    }
  }

  return (
    <div className={cn('card min-w-0 space-y-2 p-3', className)}>
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      <div className="-mx-1 max-w-full overflow-x-auto overscroll-x-contain px-1">
        <div className="relative mx-auto w-fit" style={{ padding: `${layout.panoramaPadRem}rem` }}>
          <div className="flex flex-col items-center" style={{ gap: `${gap}rem` }}>
            {rows.map((metrics, rowIdx) => {
              const row = (rowIdx + 1) as 1 | 2 | 3 | 4 | 5 | 6;
              return (
                <div
                  key={row}
                  className="flex items-end justify-center"
                  style={{ gap: `${gap}rem`, width: `${metrics.total}rem` }}
                >
                  {metrics.cols.map((column, i) => {
                    const key = positionKey(row, column);
                    const cell = panorama[key];
                    const isTarget = highlightSet.has(key);
                    const w = metrics.widths[i]!;
                    return (
                      <div key={key} style={{ width: `${w}rem` }}>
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
                                    label:
                                      cell.kind === 'rainbow' ? 'สายรุ้ง' : (cell.tileId ?? key),
                                  })
                              : undefined
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {placedSpirits.map((ps) => {
            const parsed = parseSquareKey(ps.squareKey);
            if (!parsed) return null;
            const topMetrics = rows[parsed.topRow - 1];
            const nextMetrics = rows[parsed.topRow];
            if (!topMetrics || !nextMetrics) return null;
            const leftIndex = topMetrics.cols.indexOf(parsed.leftCol);
            const nextLeftIndex = nextMetrics.cols.indexOf(parsed.leftCol);
            if (leftIndex < 0 || nextLeftIndex < 0 || leftIndex + 1 >= topMetrics.cols.length) {
              return null;
            }

            const topOffsetX = (maxW - topMetrics.total) / 2;
            const nextOffsetX = (maxW - nextMetrics.total) / 2;
            const topLeft = topOffsetX + topMetrics.lefts[leftIndex]!;
            const topRight =
              topOffsetX + topMetrics.lefts[leftIndex + 1]! + topMetrics.widths[leftIndex + 1]!;
            const nextLeft = nextOffsetX + nextMetrics.lefts[nextLeftIndex]!;
            const nextRight =
              nextOffsetX +
              (nextMetrics.lefts[nextLeftIndex + 1] != null
                ? nextMetrics.lefts[nextLeftIndex + 1]! + nextMetrics.widths[nextLeftIndex + 1]!
                : nextMetrics.lefts[nextLeftIndex]! + nextMetrics.widths[nextLeftIndex]!);
            const cx = (topLeft + topRight + nextLeft + nextRight) / 4;
            const topY = rowTops[parsed.topRow - 1]!;
            const nextY = rowTops[parsed.topRow]!;
            const cyMid = (topY + topMetrics.rowHeight / 2 + nextY + nextMetrics.rowHeight / 2) / 2;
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
                  top: `calc(${layout.panoramaPadRem}rem + ${cyMid}rem - ${spiritH / 2}rem)`,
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
            const topMetrics = rows[parsed.topRow - 1];
            const nextMetrics = rows[parsed.topRow];
            if (!topMetrics || !nextMetrics) return null;
            const leftIndex = topMetrics.cols.indexOf(parsed.leftCol);
            if (leftIndex < 0 || leftIndex + 1 >= topMetrics.cols.length) return null;
            const topOffsetX = (maxW - topMetrics.total) / 2;
            const left = topOffsetX + topMetrics.lefts[leftIndex]!;
            const width = topMetrics.widths[leftIndex]! + gap + topMetrics.widths[leftIndex + 1]!;
            const top = rowTops[parsed.topRow - 1]!;
            const height = topMetrics.rowHeight + gap + nextMetrics.rowHeight;
            return (
              <button
                key={`hit-${sk}`}
                type="button"
                className="absolute z-[3] rounded-md border-2 border-sky-400/80 bg-sky-400/15"
                style={{
                  left: `calc(${layout.panoramaPadRem}rem + ${left}rem)`,
                  top: `calc(${layout.panoramaPadRem}rem + ${top}rem)`,
                  width: `${width}rem`,
                  height: `${height}rem`,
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
