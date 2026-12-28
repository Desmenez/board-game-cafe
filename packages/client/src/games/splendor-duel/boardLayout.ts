/** Tuned at `/dev/splendor-duel-layout` — copy JSON into DEFAULT_SPLENDOR_DUEL_LAYOUT. */

export type SplendorDuelBoardLayout = {
  /**
   * 5×5 token grid region as % of the board-front image.
   * Measured from board-front.webp (2363×1955) — left panel only; right strip is the privilege reference.
   */
  gridLeft: number;
  gridTop: number;
  gridWidth: number;
  gridHeight: number;
  /** Gap between cells (% of the grid box, CSS grid gap). */
  cellGap: number;
  /** Token chip diameter (% of cell). */
  tokenSize: number;
  /** Vertical gap between pyramid levels (px). */
  pyramidGap: number;
  /** Royal card width (% of a level-1 card). */
  royalSize: number;
  /** When false, show CSS board only (layout lab / fallback). */
  showBoardArt: boolean;
};

export const DEFAULT_SPLENDOR_DUEL_LAYOUT: SplendorDuelBoardLayout = {
  gridLeft: 3,
  gridTop: 2.8,
  gridWidth: 71.2,
  gridHeight: 94.2,
  cellGap: 1.5,
  tokenSize: 72,
  pyramidGap: 10,
  royalSize: 88,
  showBoardArt: true,
};

/** Intrinsic aspect of board-front.webp */
export const SPLENDOR_DUEL_BOARD_ASPECT = '2363 / 1955';
