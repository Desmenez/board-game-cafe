/** Percent layout knobs for the Carcassonne board viewport (tuned via /dev/carcassonne-layout). */
export type CarcassonneBoardLayout = {
  /** Tile size as % of board width. */
  tileSize: number;
  /** Gap between tiles as % of board width. */
  gap: number;
  /** Meeple size as % of tile size. */
  meepleSize: number;
  /** Padding around the occupied bounding box (% of board width). */
  pad: number;
};

export const DEFAULT_CARCASSONNE_LAYOUT: CarcassonneBoardLayout = {
  tileSize: 11,
  gap: 0.35,
  meepleSize: 28,
  pad: 8,
};
