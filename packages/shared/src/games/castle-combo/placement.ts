/** Dynamic 3×3 bounding-box placement for Castle Combo tableaus. */

export interface CastleComboCoord {
  x: number;
  y: number;
}

export interface CastleComboBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  spanX: number;
  spanY: number;
}

export function castleComboBounds(coords: readonly CastleComboCoord[]): CastleComboBounds | null {
  if (coords.length === 0) return null;
  let minX = coords[0]!.x;
  let maxX = coords[0]!.x;
  let minY = coords[0]!.y;
  let maxY = coords[0]!.y;
  for (const c of coords) {
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    spanX: maxX - minX + 1,
    spanY: maxY - minY + 1,
  };
}

export function normalizeCastleComboCoord(
  coord: CastleComboCoord,
  bounds: CastleComboBounds,
): CastleComboCoord {
  return { x: coord.x - bounds.minX, y: coord.y - bounds.minY };
}

/** Normalize all coords so min sits at (0,0). */
export function normalizeCastleComboCoords(
  coords: readonly CastleComboCoord[],
): CastleComboCoord[] {
  const b = castleComboBounds(coords);
  if (!b) return [];
  return coords.map((c) => normalizeCastleComboCoord(c, b));
}

function occupiedKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function isOrthogonallyAdjacent(a: CastleComboCoord, b: CastleComboCoord): boolean {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
}

/**
 * Valid placement slots for the next card.
 * Card #1 must be at (0,0). Later cards must be orthogonally adjacent to an
 * existing card and keep the bounding box within 3×3.
 */
export function validCastleComboPlacements(
  occupied: readonly CastleComboCoord[],
): CastleComboCoord[] {
  if (occupied.length === 0) return [{ x: 0, y: 0 }];
  if (occupied.length >= 9) return [];

  const set = new Set(occupied.map((c) => occupiedKey(c.x, c.y)));
  const candidates = new Map<string, CastleComboCoord>();

  for (const c of occupied) {
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const n = { x: c.x + dx, y: c.y + dy };
      const key = occupiedKey(n.x, n.y);
      if (set.has(key) || candidates.has(key)) continue;
      const next = [...occupied, n];
      const b = castleComboBounds(next)!;
      if (b.spanX <= 3 && b.spanY <= 3) {
        candidates.set(key, n);
      }
    }
  }

  return [...candidates.values()].sort((a, b) => a.y - b.y || a.x - b.x);
}

export function isValidCastleComboPlacement(
  occupied: readonly CastleComboCoord[],
  next: CastleComboCoord,
): boolean {
  return validCastleComboPlacements(occupied).some((c) => c.x === next.x && c.y === next.y);
}
