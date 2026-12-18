export type KingdominoBoardLayout = {
  /** Cell size as % of the kingdom board box width. */
  cellSize: number;
  /** Gap between cells as % of board width. */
  gap: number;
  /** Padding around the grid as % of board width. */
  pad: number;
};

export const DEFAULT_KINGDOMINO_LAYOUT: KingdominoBoardLayout = {
  cellSize: 14,
  gap: 0.6,
  pad: 4,
};
