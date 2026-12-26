export type DfdPct = { left: number; top: number };

export type DiggingForDinosBoardLayout = {
  /** Grid inset as % of board frame. */
  gridPadding: number;
  /** Gap between cells as % of cell size. */
  cellGap: number;
  /** Paleontologist token size relative to cell (%). */
  tokenSize: number;
  /** Era stack panel width (% of board frame). */
  eraStackWidth: number;
  museumSkeletonGap: number;
};

export const DEFAULT_DIGGING_FOR_DINOS_LAYOUT: DiggingForDinosBoardLayout = {
  gridPadding: 4,
  cellGap: 4,
  tokenSize: 55,
  eraStackWidth: 14,
  museumSkeletonGap: 8,
};
