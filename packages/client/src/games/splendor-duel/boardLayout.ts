/** Tuned at `/dev/splendor-duel-layout` — copy JSON into DEFAULT_SPLENDOR_DUEL_LAYOUT. */

export type SplendorDuelBoardLayout = {
  /**
   * Column / row centers of the printed 5×5 cells, as % of board-front.webp (2363×1955).
   * Tuned to cream-recess centroids (pitch ≈16% × 19.33%).
   */
  colCenters: [number, number, number, number, number];
  rowCenters: [number, number, number, number, number];
  /** Hit-target / highlight size as % of the board image (width / height). */
  cellWidth: number;
  cellHeight: number;
  /** Token diameter as % of the cell box. */
  tokenSize: number;
  /** Vertical gap between pyramid levels (px). */
  pyramidGap: number;
  /** Royal card width (% of a level-1 card). */
  royalSize: number;
  /** When false, show CSS board only (layout lab / fallback). */
  showBoardArt: boolean;
};

export const DEFAULT_SPLENDOR_DUEL_LAYOUT: SplendorDuelBoardLayout = {
  // Cream-recess centroids measured on board-front.webp (2363×1955); pitch ≈16×19.33.
  colCenters: [9.9, 25.9, 42.0, 58.0, 73.9],
  rowCenters: [11.5, 30.8, 50.0, 69.55, 88.8],
  cellWidth: 14.2,
  cellHeight: 17.2,
  tokenSize: 72,
  pyramidGap: 10,
  royalSize: 88,
  showBoardArt: true,
};

/** Intrinsic aspect of board-front.webp */
export const SPLENDOR_DUEL_BOARD_ASPECT = '2363 / 1955';
