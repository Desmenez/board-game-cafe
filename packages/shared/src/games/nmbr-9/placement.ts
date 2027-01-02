import { cellsForPlacement, type Nmbr9Number, type Nmbr9Rotation } from './tiles.js';

export interface Nmbr9PlacedTile {
  id: string;
  number: Nmbr9Number;
  rotation: Nmbr9Rotation;
  /** Top-left of the rotated mask bounding box. */
  x: number;
  y: number;
  level: number;
}

export type Nmbr9PlacementFailReason =
  | 'overlap'
  | 'need_adjacency'
  | 'unsupported'
  | 'need_two_tiles'
  | 'invalid_level';

export interface Nmbr9PlacementOk {
  ok: true;
}

export interface Nmbr9PlacementFail {
  ok: false;
  reason: Nmbr9PlacementFailReason;
  messageTh: string;
}

export type Nmbr9PlacementResult = Nmbr9PlacementOk | Nmbr9PlacementFail;

const FAIL_TH: Record<Nmbr9PlacementFailReason, string> = {
  overlap: 'ช่องนี้มีแผ่นในชั้นเดียวกันอยู่แล้ว',
  need_adjacency: 'ต้องต่อกับแผ่นในชั้นเดียวกัน',
  unsupported: 'ห้ามยื่นเกินหรือคร่อมรู',
  need_two_tiles: 'ต้องวางทับอย่างน้อย 2 แผ่น',
  invalid_level: 'ชั้นนี้ยังวางไม่ได้',
};

function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

/** Map of occupied cells on one level → tile id. */
export function levelOccupancy(
  tiles: readonly Nmbr9PlacedTile[],
  level: number,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const tile of tiles) {
    if (tile.level !== level) continue;
    for (const c of cellsForPlacement(tile.number, tile.rotation, tile.x, tile.y)) {
      map.set(cellKey(c.x, c.y), tile.id);
    }
  }
  return map;
}

function hasEdgeAdjacency(
  cells: readonly { x: number; y: number }[],
  occ: Map<string, string>,
): boolean {
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;
  for (const c of cells) {
    for (const [dx, dy] of dirs) {
      if (occ.has(cellKey(c.x + dx, c.y + dy))) return true;
    }
  }
  return false;
}

/**
 * Validate a placement per rules §5.1.
 * Level 0 always has room (unbounded grid); higher levels need full support.
 */
export function validateNmbr9Placement(
  tiles: readonly Nmbr9PlacedTile[],
  number: Nmbr9Number,
  rotation: Nmbr9Rotation,
  x: number,
  y: number,
  level: number,
): Nmbr9PlacementResult {
  if (!Number.isInteger(level) || level < 0) {
    return { ok: false, reason: 'invalid_level', messageTh: FAIL_TH.invalid_level };
  }

  const maxExisting = tiles.reduce((m, t) => Math.max(m, t.level), -1);
  if (level > maxExisting + 1) {
    return { ok: false, reason: 'invalid_level', messageTh: FAIL_TH.invalid_level };
  }

  const cells = cellsForPlacement(number, rotation, x, y);
  if (cells.length === 0) {
    return { ok: false, reason: 'unsupported', messageTh: FAIL_TH.unsupported };
  }

  const sameLevel = levelOccupancy(tiles, level);
  for (const c of cells) {
    if (sameLevel.has(cellKey(c.x, c.y))) {
      return { ok: false, reason: 'overlap', messageTh: FAIL_TH.overlap };
    }
  }

  if (sameLevel.size > 0 && !hasEdgeAdjacency(cells, sameLevel)) {
    return { ok: false, reason: 'need_adjacency', messageTh: FAIL_TH.need_adjacency };
  }

  if (level >= 1) {
    const below = levelOccupancy(tiles, level - 1);
    if (below.size === 0) {
      return { ok: false, reason: 'unsupported', messageTh: FAIL_TH.unsupported };
    }
    const supportIds = new Set<string>();
    for (const c of cells) {
      const id = below.get(cellKey(c.x, c.y));
      if (!id) {
        return { ok: false, reason: 'unsupported', messageTh: FAIL_TH.unsupported };
      }
      supportIds.add(id);
    }
    if (supportIds.size < 2) {
      return { ok: false, reason: 'need_two_tiles', messageTh: FAIL_TH.need_two_tiles };
    }
  }

  return { ok: true };
}

export function scoreNmbr9Tiles(tiles: readonly Nmbr9PlacedTile[]): number {
  return tiles.reduce((sum, t) => sum + t.number * t.level, 0);
}

/** Score broken down by level (level 0 always 0). */
export function scoreByLevel(tiles: readonly Nmbr9PlacedTile[]): Record<number, number> {
  const out: Record<number, number> = {};
  for (const t of tiles) {
    const pts = t.number * t.level;
    out[t.level] = (out[t.level] ?? 0) + pts;
  }
  return out;
}

/**
 * Find a legal level-0 placement for auto-place (timer).
 * Prefers adjacency near existing tiles; otherwise origin.
 */
export function findAutoLevel0Placement(
  tiles: readonly Nmbr9PlacedTile[],
  number: Nmbr9Number,
): { rotation: Nmbr9Rotation; x: number; y: number; level: 0 } | null {
  const rotations: Nmbr9Rotation[] = [0, 90, 180, 270];
  const level0 = tiles.filter((t) => t.level === 0);

  if (level0.length === 0) {
    for (const rotation of rotations) {
      const result = validateNmbr9Placement(tiles, number, rotation, 0, 0, 0);
      if (result.ok) return { rotation, x: 0, y: 0, level: 0 };
    }
    return null;
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const t of level0) {
    for (const c of cellsForPlacement(t.number, t.rotation, t.x, t.y)) {
      minX = Math.min(minX, c.x);
      maxX = Math.max(maxX, c.x);
      minY = Math.min(minY, c.y);
      maxY = Math.max(maxY, c.y);
    }
  }

  const pad = 6;
  for (let ring = 0; ring <= pad + 8; ring += 1) {
    for (const rotation of rotations) {
      for (let y = minY - pad - ring; y <= maxY + pad + ring; y += 1) {
        for (let x = minX - pad - ring; x <= maxX + pad + ring; x += 1) {
          const onRing =
            x === minX - pad - ring ||
            x === maxX + pad + ring ||
            y === minY - pad - ring ||
            y === maxY + pad + ring;
          if (ring > 0 && !onRing) continue;
          const result = validateNmbr9Placement(tiles, number, rotation, x, y, 0);
          if (result.ok) return { rotation, x, y, level: 0 };
        }
      }
    }
  }
  return null;
}
