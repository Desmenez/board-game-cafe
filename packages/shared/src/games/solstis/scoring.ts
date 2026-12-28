import {
  SOLSTIS_FIRE_ICONS,
  SOLSTIS_ROW_COLUMNS,
  landTileId,
  orthogonalNeighbors,
  parseLandTileId,
  type SolstisFireIcon,
  type SolstisLandTileId,
  type SolstisPosition,
} from './panorama.js';
import {
  SOLSTIS_SPIRIT_DEFS,
  isBlueSpirit,
  isBrownSpirit,
  type SolstisSpiritId,
} from './spirits.js';

/** Occupant at a panorama cell. */
export type SolstisCellOccupant = { kind: 'land'; tileId: SolstisLandTileId } | { kind: 'rainbow' };

export type SolstisPanoramaGrid = Record<string, SolstisCellOccupant | undefined>;

export interface SolstisPlacedSpirit {
  spiritId: SolstisSpiritId;
  squareKey: string;
}

export interface SolstisFireStatus {
  fireId: string;
  complete: boolean;
  lit: boolean;
  kind: SolstisFireIcon['kind'];
}

export interface SolstisScoreBreakdown {
  playerId: string;
  name: string;
  exploration: number;
  litFires: number;
  spiritBase: number;
  spiritBonuses: { spiritId: SolstisSpiritId; nameTh: string; points: number }[];
  total: number;
  evilCoveredSpiritId: SolstisSpiritId | null;
  fires: SolstisFireStatus[];
  biggestGroupLandCount: number;
  landGroupCount: number;
  rainbowCount: number;
}

function cellKey(row: number, column: number): string {
  return `${row}-${column}`;
}

function occupiedPositions(grid: SolstisPanoramaGrid): SolstisPosition[] {
  const out: SolstisPosition[] = [];
  for (const [key, cell] of Object.entries(grid)) {
    if (!cell) continue;
    const [r, c] = key.split('-').map(Number);
    if (r && c)
      out.push({ row: r as SolstisPosition['row'], column: c as SolstisPosition['column'] });
  }
  return out;
}

/** Connected components over land+rainbow (orthogonal). */
export function connectedComponents(grid: SolstisPanoramaGrid): SolstisPosition[][] {
  const seen = new Set<string>();
  const groups: SolstisPosition[][] = [];
  for (const start of occupiedPositions(grid)) {
    const sk = cellKey(start.row, start.column);
    if (seen.has(sk)) continue;
    const group: SolstisPosition[] = [];
    const stack = [start];
    seen.add(sk);
    while (stack.length) {
      const cur = stack.pop()!;
      group.push(cur);
      for (const n of orthogonalNeighbors(cur.row, cur.column)) {
        const nk = cellKey(n.row, n.column);
        if (seen.has(nk)) continue;
        if (!grid[nk]) continue;
        seen.add(nk);
        stack.push(n);
      }
    }
    groups.push(group);
  }
  return groups;
}

/**
 * Biggest exploration group = connected group with the most Land tiles.
 * Rainbows connect but do not score. Implementation choice: ties pick any max.
 */
export function biggestExplorationLandCount(grid: SolstisPanoramaGrid): number {
  let best = 0;
  for (const group of connectedComponents(grid)) {
    let lands = 0;
    for (const p of group) {
      const cell = grid[cellKey(p.row, p.column)];
      if (cell?.kind === 'land') lands += 1;
    }
    if (lands > best) best = lands;
  }
  return best;
}

/**
 * Wolf: +1 per separate group of Land tiles (rainbow-only groups do not count).
 * Implementation choice documented in rules.ts as well.
 */
export function landGroupCountForWolf(grid: SolstisPanoramaGrid): number {
  let count = 0;
  for (const group of connectedComponents(grid)) {
    const hasLand = group.some((p) => grid[cellKey(p.row, p.column)]?.kind === 'land');
    if (hasLand) count += 1;
  }
  return count;
}

function positionsReachableFromValley(grid: SolstisPanoramaGrid): Set<string> {
  const reachable = new Set<string>();
  const stack: SolstisPosition[] = [];
  for (const column of SOLSTIS_ROW_COLUMNS[6]) {
    const key = cellKey(6, column);
    if (grid[key]) {
      stack.push({ row: 6, column });
      reachable.add(key);
    }
  }
  while (stack.length) {
    const cur = stack.pop()!;
    for (const n of orthogonalNeighbors(cur.row, cur.column)) {
      const nk = cellKey(n.row, n.column);
      if (reachable.has(nk)) continue;
      if (!grid[nk]) continue;
      reachable.add(nk);
      stack.push(n);
    }
  }
  return reachable;
}

function fireIsComplete(grid: SolstisPanoramaGrid, fire: SolstisFireIcon): boolean {
  if (fire.kind === 'full') {
    return grid[cellKey(...tilePos(fire.tileId))]?.kind === 'land';
  }
  const left = grid[cellKey(...tilePos(fire.leftHalfTileId))];
  const right = grid[cellKey(...tilePos(fire.rightHalfTileId))];
  // Both halves must be Land tiles (not rainbows) — incomplete halves score nothing for Ladybug too.
  return left?.kind === 'land' && right?.kind === 'land';
}

function tilePos(tileId: SolstisLandTileId): [number, number] {
  const p = parseLandTileId(tileId)!;
  return [p.row, p.column];
}

function fireIsLit(
  grid: SolstisPanoramaGrid,
  fire: SolstisFireIcon,
  reachable: Set<string>,
): boolean {
  if (!fireIsComplete(grid, fire)) return false;
  if (fire.kind === 'full') {
    const [r, c] = tilePos(fire.tileId);
    return reachable.has(cellKey(r, c));
  }
  // Split: lit if either half's land tile is path-connected to the valley.
  const [r1, c1] = tilePos(fire.rightHalfTileId);
  const [r2, c2] = tilePos(fire.leftHalfTileId);
  return reachable.has(cellKey(r1, c1)) || reachable.has(cellKey(r2, c2));
}

export function evaluateFires(grid: SolstisPanoramaGrid): SolstisFireStatus[] {
  const reachable = positionsReachableFromValley(grid);
  return SOLSTIS_FIRE_ICONS.map((fire) => {
    const complete = fireIsComplete(grid, fire);
    const lit = fireIsLit(grid, fire, reachable);
    return { fireId: fire.id, complete, lit, kind: fire.kind };
  });
}

export function countRainbows(grid: SolstisPanoramaGrid): number {
  let n = 0;
  for (const cell of Object.values(grid)) {
    if (cell?.kind === 'rainbow') n += 1;
  }
  return n;
}

export function scoringSpirits(
  placed: readonly SolstisPlacedSpirit[],
  evilCoveredSpiritId: SolstisSpiritId | null,
): SolstisSpiritId[] {
  return placed.map((p) => p.spiritId).filter((id) => id !== 'evil' && id !== evilCoveredSpiritId);
}

export function scoreSolstisPlayer(args: {
  playerId: string;
  name: string;
  grid: SolstisPanoramaGrid;
  placedSpirits: readonly SolstisPlacedSpirit[];
  evilCoveredSpiritId: SolstisSpiritId | null;
}): SolstisScoreBreakdown {
  const { playerId, name, grid, placedSpirits, evilCoveredSpiritId } = args;
  const fires = evaluateFires(grid);
  const exploration = biggestExplorationLandCount(grid);
  const litFires = fires.filter((f) => f.lit).length;
  const unlitComplete = fires.filter((f) => f.complete && !f.lit).length;
  const spirits = scoringSpirits(placedSpirits, evilCoveredSpiritId);
  const spiritBase = spirits.length;
  const spiritBonuses: SolstisScoreBreakdown['spiritBonuses'] = [];

  for (const id of spirits) {
    if (!isBlueSpirit(id)) continue;
    const def = SOLSTIS_SPIRIT_DEFS[id];
    let points = 0;
    switch (id) {
      case 'wolf':
        points = landGroupCountForWolf(grid);
        break;
      case 'bumblebee':
        points = spirits.filter((s) => isBrownSpirit(s)).length;
        break;
      case 'sparrow':
        points = spirits.filter((s) => isBlueSpirit(s) && s !== 'sparrow').length;
        break;
      case 'ladybug':
        // Ladybug: complete unlit Fire icons only (incomplete halves = nothing).
        points = unlitComplete;
        break;
      case 'butterfly':
        points = litFires;
        break;
      case 'salamander':
        points = countRainbows(grid);
        break;
      case 'squirrel':
        points = 0;
        break;
    }
    if (points > 0) {
      spiritBonuses.push({ spiritId: id, nameTh: def.nameTh, points });
    }
  }

  const bonusTotal = spiritBonuses.reduce((s, b) => s + b.points, 0);
  const total = exploration + litFires + spiritBase + bonusTotal;

  return {
    playerId,
    name,
    exploration,
    litFires,
    spiritBase,
    spiritBonuses,
    total,
    evilCoveredSpiritId,
    fires,
    biggestGroupLandCount: exploration,
    landGroupCount: landGroupCountForWolf(grid),
    rainbowCount: countRainbows(grid),
  };
}

/** Official example: 9 tiles incl. 1 rainbow → 8; 1 lit fire; Butterfly 1+1; Marmot 1 → 12. */
export function buildOfficialScoringExampleGrid(): {
  grid: SolstisPanoramaGrid;
  placedSpirits: SolstisPlacedSpirit[];
} {
  const grid: SolstisPanoramaGrid = {};
  // Connected group of 8 lands + 1 rainbow along the valley and up.
  const lands: SolstisLandTileId[] = [
    landTileId(6, 1),
    landTileId(6, 2),
    landTileId(6, 3),
    landTileId(5, 1),
    landTileId(5, 2),
    landTileId(4, 1),
    landTileId(4, 2),
    landTileId(3, 2), // blue 2 — full fire, path to valley
  ];
  for (const id of lands) {
    const p = parseLandTileId(id)!;
    grid[cellKey(p.row, p.column)] = { kind: 'land', tileId: id };
  }
  grid[cellKey(5, 3)] = { kind: 'rainbow' };

  const placedSpirits: SolstisPlacedSpirit[] = [
    { spiritId: 'butterfly', squareKey: 'sq-5-1' },
    { spiritId: 'marmot', squareKey: 'sq-4-1' },
  ];
  return { grid, placedSpirits };
}
