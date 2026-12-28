/** Tuned at `/dev/splendor-duel-layout` — copy JSON into DEFAULT_SPLENDOR_DUEL_LAYOUT. */

export type SplendorDuelBoardLayout = {
  /** Inset around the 5×5 grid (% of board frame). */
  boardPadding: number;
  /** Gap between cells (% of cell size). */
  cellGap: number;
  /** Token chip diameter (% of cell). */
  tokenSize: number;
  /** Vertical gap between pyramid levels (% of card height). */
  pyramidGap: number;
  /** Royal card width (% of a level-1 card). */
  royalSize: number;
};

export const DEFAULT_SPLENDOR_DUEL_LAYOUT: SplendorDuelBoardLayout = {
  boardPadding: 5,
  cellGap: 6,
  tokenSize: 72,
  pyramidGap: 10,
  royalSize: 88,
};
