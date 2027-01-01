/**
 * Centre of each track cell of `map_lqtjbm` (3964×1990), as % of the image.
 * Track spaces 1–16 clockwise around the loop; space 1 = start/finish line.
 * The size of a cell is `--cu-cell-w` / `--cu-cell-h` in camel-up.css.
 * The art cuts the bottom row a little short, so its pieces stand slightly above centre.
 */
export const CAMEL_UP_MAP_SPACE_POSITIONS: Record<number, { x: number; y: number }> = {
  1: { x: 53.5, y: 49.6 },
  2: { x: 53.5, y: 70.6 },
  3: { x: 53.5, y: 89.4 },
  4: { x: 41.8, y: 89.4 },
  5: { x: 30.4, y: 89.4 },
  6: { x: 18.4, y: 89.4 },
  7: { x: 6.4, y: 89.4 },
  8: { x: 6.4, y: 70.6 },
  9: { x: 6.4, y: 49.6 },
  10: { x: 6.4, y: 28.6 },
  11: { x: 6.4, y: 8.6 },
  12: { x: 18.4, y: 8.6 },
  13: { x: 30.4, y: 8.6 },
  14: { x: 41.8, y: 8.6 },
  15: { x: 53.5, y: 8.6 },
  16: { x: 53.5, y: 28.6 },
};

/**
 * The table shows only the race track: the left part of the map, up to this
 * fraction of its width. The rest of the art is the betting area, which the
 * table draws itself.
 */
export const CAMEL_UP_MAP_CROP = 0.6;

/**
 * Position of a space inside the cropped board, as % of the board. Spaces nearer
 * the bottom edge paint over the ones above, so a tall stack is never cut off.
 */
export function trackSpaceStyle(space: number): { left: string; top: string; zIndex: number } {
  const pos = CAMEL_UP_MAP_SPACE_POSITIONS[space] ?? { x: 30, y: 50 };
  return { left: `${pos.x / CAMEL_UP_MAP_CROP}%`, top: `${pos.y}%`, zIndex: Math.round(pos.y) };
}
