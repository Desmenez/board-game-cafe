/**
 * Quoridor board is CSS/SVG (no board art). Tune spacing at /dev/quoridor-layout.
 */
export interface QuoridorBoardLayout {
  /** Gap between squares as % of board width (wall grooves). */
  cellGap: number;
  /** Outer padding as % of board width. */
  pad: number;
  /** Pawn diameter as % of a cell. */
  pawnSize: number;
  /** Wall bar thickness as % of board width. */
  wallThickness: number;
}

export const DEFAULT_QUORIDOR_LAYOUT: QuoridorBoardLayout = {
  cellGap: 1.6,
  pad: 2.5,
  pawnSize: 62,
  wallThickness: 1.35,
};
