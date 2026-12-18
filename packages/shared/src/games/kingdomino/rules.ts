import {
  getKingdominoDomino,
  type KingdominoColor,
  type KingdominoDominoDef,
  type KingdominoTerrain,
} from './deck.js';
import {
  coordKey,
  parseCoordKey,
  type KingdominoCell,
  type KingdominoCoordKey,
  type KingdominoKingdom,
  type KingdominoLegalPlacement,
  type KingdominoOrientation,
  type KingdominoScoreBreakdown,
  type KingdominoTerritoryScore,
} from './types.js';

const ORIENTATIONS: KingdominoOrientation[] = [0, 90, 180, 270];

const NEIGHBORS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** Left half at (x,y); right half offset by orientation (printed left→right at 0°). */
export function dominoCellsAt(
  x: number,
  y: number,
  orientation: KingdominoOrientation,
): [{ x: number; y: number }, { x: number; y: number }] {
  switch (orientation) {
    case 0:
      return [
        { x, y },
        { x: x + 1, y },
      ];
    case 90:
      return [
        { x, y },
        { x, y: y + 1 },
      ];
    case 180:
      return [
        { x, y },
        { x: x - 1, y },
      ];
    case 270:
      return [
        { x, y },
        { x, y: y - 1 },
      ];
  }
}

export function halvesForOrientation(
  def: KingdominoDominoDef,
  orientation: KingdominoOrientation,
): [KingdominoCell, KingdominoCell] {
  // 0: left→right, 90: left→down, 180: left at anchor / right to the left of print,
  // meaning printed right sits at anchor? Keep printed left at anchor always.
  const left: KingdominoCell = {
    kind: def.left.terrain,
    crowns: def.left.crowns,
    dominoNumber: def.number,
    half: 'left',
    orientation,
  };
  const right: KingdominoCell = {
    kind: def.right.terrain,
    crowns: def.right.crowns,
    dominoNumber: def.number,
    half: 'right',
    orientation,
  };
  return [left, right];
}

export function kingdomBounds(cells: Record<string, KingdominoCell>): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  const keys = Object.keys(cells);
  if (keys.length === 0) return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const key of keys) {
    const { x, y } = parseCoordKey(key);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return { minX, maxX, minY, maxY };
}

export function fitsGrid(cells: Record<string, KingdominoCell>, gridSize: number): boolean {
  const { minX, maxX, minY, maxY } = kingdomBounds(cells);
  return maxX - minX + 1 <= gridSize && maxY - minY + 1 <= gridSize;
}

function cellAt(
  cells: Record<string, KingdominoCell>,
  x: number,
  y: number,
): KingdominoCell | undefined {
  return cells[coordKey(x, y)];
}

function matchesNeighbor(half: KingdominoCell, neighbor: KingdominoCell | undefined): boolean {
  if (!neighbor) return false;
  if (neighbor.kind === 'castle') return true;
  return neighbor.kind === half.kind;
}

export function isLegalPlacement(
  kingdom: KingdominoKingdom,
  dominoNumber: number,
  x: number,
  y: number,
  orientation: KingdominoOrientation,
  gridSize: number,
): boolean {
  const def = getKingdominoDomino(dominoNumber);
  const [aPos, bPos] = dominoCellsAt(x, y, orientation);
  const [aCell, bCell] = halvesForOrientation(def, orientation);

  if (cellAt(kingdom.cells, aPos.x, aPos.y) || cellAt(kingdom.cells, bPos.x, bPos.y)) {
    return false;
  }

  const nextCells: Record<string, KingdominoCell> = {
    ...kingdom.cells,
    [coordKey(aPos.x, aPos.y)]: aCell,
    [coordKey(bPos.x, bPos.y)]: bCell,
  };
  if (!fitsGrid(nextCells, gridSize)) return false;

  // Must touch existing kingdom on at least one orthogonal side, and
  // adjacency rule: castle (wild) OR matching terrain on ≥1 side.
  let touches = false;
  let terrainOk = false;
  for (const [pos, half] of [
    [aPos, aCell],
    [bPos, bCell],
  ] as const) {
    for (const [dx, dy] of NEIGHBORS) {
      const n = cellAt(kingdom.cells, pos.x + dx, pos.y + dy);
      if (!n) continue;
      touches = true;
      if (matchesNeighbor(half, n)) terrainOk = true;
    }
  }
  // Domino halves also touch each other — that doesn't count as kingdom touch.
  return touches && terrainOk;
}

export function listLegalPlacements(
  kingdom: KingdominoKingdom,
  dominoNumber: number,
  gridSize: number,
): KingdominoLegalPlacement[] {
  const occupied = Object.keys(kingdom.cells).map(parseCoordKey);
  if (occupied.length === 0) return [];

  const candidates = new Set<string>();
  for (const { x, y } of occupied) {
    for (const [dx, dy] of NEIGHBORS) {
      candidates.add(`${x + dx},${y + dy}`);
      // Also try offsets so the other half can be the neighbor touch point
      candidates.add(`${x + dx - 1},${y + dy}`);
      candidates.add(`${x + dx + 1},${y + dy}`);
      candidates.add(`${x + dx},${y + dy - 1}`);
      candidates.add(`${x + dx},${y + dy + 1}`);
    }
  }

  const out: KingdominoLegalPlacement[] = [];
  for (const key of candidates) {
    const { x, y } = parseCoordKey(key);
    for (const orientation of ORIENTATIONS) {
      if (isLegalPlacement(kingdom, dominoNumber, x, y, orientation, gridSize)) {
        out.push({ x, y, orientation });
      }
    }
  }
  return out;
}

export function placeDominoOnKingdom(
  kingdom: KingdominoKingdom,
  dominoNumber: number,
  x: number,
  y: number,
  orientation: KingdominoOrientation,
): KingdominoKingdom {
  const def = getKingdominoDomino(dominoNumber);
  const [aPos, bPos] = dominoCellsAt(x, y, orientation);
  const [aCell, bCell] = halvesForOrientation(def, orientation);
  return {
    ...kingdom,
    cells: {
      ...kingdom.cells,
      [coordKey(aPos.x, aPos.y)]: aCell,
      [coordKey(bPos.x, bPos.y)]: bCell,
    },
  };
}

export function emptyKingdom(): KingdominoKingdom {
  return {
    cells: {
      [coordKey(0, 0)]: { kind: 'castle', crowns: 0 },
    },
    discardedCount: 0,
  };
}

export function scoreTerritories(
  cells: Record<string, KingdominoCell>,
): KingdominoTerritoryScore[] {
  const visited = new Set<string>();
  const territories: KingdominoTerritoryScore[] = [];

  for (const key of Object.keys(cells)) {
    if (visited.has(key)) continue;
    const start = cells[key as KingdominoCoordKey]!;
    if (start.kind === 'castle') {
      visited.add(key);
      continue;
    }
    const terrain = start.kind as KingdominoTerrain;
    let squares = 0;
    let crowns = 0;
    const queue = [key];
    visited.add(key);
    while (queue.length) {
      const cur = queue.pop()!;
      const cell = cells[cur as KingdominoCoordKey]!;
      squares += 1;
      crowns += cell.crowns;
      const { x, y } = parseCoordKey(cur);
      for (const [dx, dy] of NEIGHBORS) {
        const nk = coordKey(x + dx, y + dy);
        if (visited.has(nk)) continue;
        const n = cells[nk];
        if (!n || n.kind !== terrain) continue;
        visited.add(nk);
        queue.push(nk);
      }
    }
    territories.push({
      terrain,
      squares,
      crowns,
      points: crowns === 0 ? 0 : squares * crowns,
    });
  }
  return territories;
}

export function isCastleCentered(cells: Record<string, KingdominoCell>, gridSize: number): boolean {
  const { minX, maxX, minY, maxY } = kingdomBounds(cells);
  // Gaps allowed — center of the bounding box of the kingdom (or of the grid?).
  // Spec: castle at centre; gaps allowed. Use bounding box center.
  const width = maxX - minX + 1;
  const height = maxY - minY + 1;
  if (width !== gridSize || height !== gridSize) {
    // Still allow if castle is at geometric center of current bounds when
    // bounds equal grid, otherwise require castle at midpoint of bounds.
  }
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  return midX === 0 && midY === 0;
}

export function isKingdomComplete(
  cells: Record<string, KingdominoCell>,
  gridSize: number,
): boolean {
  const { minX, maxX, minY, maxY } = kingdomBounds(cells);
  if (maxX - minX + 1 !== gridSize || maxY - minY + 1 !== gridSize) return false;
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (!cells[coordKey(x, y)]) return false;
    }
  }
  return true;
}

export function scoreKingdom(
  playerId: string,
  name: string,
  color: KingdominoColor,
  kingdom: KingdominoKingdom,
  gridSize: number,
  options: { middleKingdom: boolean; harmony: boolean },
): KingdominoScoreBreakdown {
  const territories = scoreTerritories(kingdom.cells);
  const territoryPoints = territories.reduce((s, t) => s + t.points, 0);
  const largestTerritory = territories.reduce((m, t) => Math.max(m, t.squares), 0);
  const totalCrowns = territories.reduce((s, t) => s + t.crowns, 0);

  const middleKingdomBonus =
    options.middleKingdom && isCastleCentered(kingdom.cells, gridSize) ? 10 : 0;
  const harmonyBonus =
    options.harmony && kingdom.discardedCount === 0 && isKingdomComplete(kingdom.cells, gridSize)
      ? 5
      : 0;

  return {
    playerId,
    name,
    color,
    territories,
    territoryPoints,
    middleKingdomBonus,
    harmonyBonus,
    total: territoryPoints + middleKingdomBonus + harmonyBonus,
    largestTerritory,
    totalCrowns,
  };
}

/** V2 tiebreak: score → largest territory → most crowns → shared win. */
export function resolveKingdominoWinners(scores: KingdominoScoreBreakdown[]): {
  winners: string[];
  reason: string;
} {
  if (scores.length === 0) return { winners: [], reason: 'ไม่มีผู้เล่น' };
  const ranked = [...scores].sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    if (b.largestTerritory !== a.largestTerritory) return b.largestTerritory - a.largestTerritory;
    if (b.totalCrowns !== a.totalCrowns) return b.totalCrowns - a.totalCrowns;
    return 0;
  });
  const best = ranked[0]!;
  const winners = ranked
    .filter(
      (s) =>
        s.total === best.total &&
        s.largestTerritory === best.largestTerritory &&
        s.totalCrowns === best.totalCrowns,
    )
    .map((s) => s.playerId);
  const reason =
    winners.length > 1
      ? `เสมอที่ ${best.total} แต้ม (ดินแดนใหญ่สุด ${best.largestTerritory} / มงกุฎ ${best.totalCrowns})`
      : `ชนะด้วย ${best.total} แต้ม`;
  return { winners, reason };
}
