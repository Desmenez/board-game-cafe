import {
  cellsForPlacement,
  maskBounds,
  validateNmbr9Placement,
  type Nmbr9Number,
  type Nmbr9PlacedTile,
  type Nmbr9Rotation,
} from 'shared';

/**
 * The level a tile comes to rest on at this spot: on top of the highest tile under any of
 * its cells. Lower levels would overlap that tile, so no other level can ever be legal.
 */
export function restingLevel(
  tiles: readonly Nmbr9PlacedTile[],
  number: Nmbr9Number,
  rotation: Nmbr9Rotation,
  x: number,
  y: number,
): number {
  const wanted = new Set(cellsForPlacement(number, rotation, x, y).map((c) => `${c.x},${c.y}`));
  let level = 0;
  for (const tile of tiles) {
    if (tile.level < level) continue;
    const under = cellsForPlacement(tile.number, tile.rotation, tile.x, tile.y).some((c) =>
      wanted.has(`${c.x},${c.y}`),
    );
    if (under) level = tile.level + 1;
  }
  return level;
}

/** Where a newly drawn tile waits: the legal ground-level spot nearest the middle of the board. */
export function startPosition(
  tiles: readonly Nmbr9PlacedTile[],
  number: Nmbr9Number | null,
): { x: number; y: number } {
  const ground = tiles
    .filter((t) => t.level === 0)
    .flatMap((t) => cellsForPlacement(t.number, t.rotation, t.x, t.y));
  if (number == null || ground.length === 0) return { x: 0, y: 0 };

  const xs = ground.map((c) => c.x);
  const ys = ground.map((c) => c.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const { cols, rows } = maskBounds(number, 0);

  let best = { x: 0, y: 0 };
  let bestDistance = Infinity;
  for (let y = minY - rows; y <= maxY + 1; y += 1) {
    for (let x = minX - cols; x <= maxX + 1; x += 1) {
      const distance = Math.hypot(
        x + (cols - 1) / 2 - (minX + maxX) / 2,
        y + (rows - 1) / 2 - (minY + maxY) / 2,
      );
      if (distance >= bestDistance) continue;
      if (!validateNmbr9Placement(tiles, number, 0, x, y, 0).ok) continue;
      best = { x, y };
      bestDistance = distance;
    }
  }
  return best;
}
