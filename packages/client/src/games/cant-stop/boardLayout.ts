import { CANT_STOP_COLUMNS, CANT_STOP_COLUMN_LENGTH, type CantStopColumn } from 'shared';

export type PercentPos = { left: number; top: number };

/**
 * Percent overlays for the Can't Stop mountain board (2400×2400 art).
 * Tune at /dev/cant-stop-layout and paste Copy JSON over the defaults.
 */
export interface CantStopBoardLayout {
  /** Marker / runner diameter as % of board width. */
  pieceSize: number;
  /**
   * Space centers keyed by column → space index (0 = bottom … top = capture).
   */
  columns: Record<CantStopColumn, PercentPos[]>;
}

/** Even column centers from the printed diamond (user seed ≈ 7.3% pitch). */
const COLUMN_X: Record<CantStopColumn, number> = {
  2: 13.4,
  3: 20.7,
  4: 28.0,
  5: 35.3,
  6: 42.6,
  7: 50.0,
  8: 57.4,
  9: 64.7,
  10: 72.0,
  11: 79.3,
  12: 86.6,
};

/** Vertical step between spaces (% of board height). */
const VERTICAL_STEP = 7.1;

/**
 * Build column space centers: vertically centered around 50% as a diamond.
 * Index 0 = bottom, last = capture (large number at top of each column).
 */
export function buildCantStopColumnSpaces(
  columnX: Record<CantStopColumn, number> = COLUMN_X,
  step = VERTICAL_STEP,
): Record<CantStopColumn, PercentPos[]> {
  const columns = {} as Record<CantStopColumn, PercentPos[]>;
  for (const col of CANT_STOP_COLUMNS) {
    const len = CANT_STOP_COLUMN_LENGTH[col];
    const half = ((len - 1) / 2) * step;
    const bottomY = Math.round((50 + half) * 10) / 10;
    const spaces: PercentPos[] = [];
    for (let i = 0; i < len; i += 1) {
      spaces.push({
        left: columnX[col],
        top: Math.round((bottomY - i * step) * 10) / 10,
      });
    }
    columns[col] = spaces;
  }
  return columns;
}

export const DEFAULT_CANT_STOP_LAYOUT: CantStopBoardLayout = {
  pieceSize: 3.2,
  columns: buildCantStopColumnSpaces(),
};

export function cantStopSpacePos(
  layout: CantStopBoardLayout,
  column: CantStopColumn,
  space: number,
): PercentPos | null {
  const col = layout.columns[column];
  if (!col) return null;
  return col[space] ?? null;
}
