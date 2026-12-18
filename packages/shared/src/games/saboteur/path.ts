import {
  OPPOSITE_EDGE,
  SABOTEUR_PATH_GEOMETRY,
  rotateGeometry,
  type SaboteurEdge,
  type SaboteurPathGeometry,
  type SaboteurRotation,
} from './catalog.js';
import {
  cellKey,
  parseCellKey,
  type SaboteurBoardTile,
  type SaboteurCoord,
  type SaboteurDoor,
} from './types.js';

const EDGE_DELTA: Record<SaboteurEdge, { dx: number; dy: number }> = {
  N: { dx: 0, dy: -1 },
  S: { dx: 0, dy: 1 },
  E: { dx: 1, dy: 0 },
  W: { dx: -1, dy: 0 },
};

export function geometryForArt(
  artId: string,
  rotation: SaboteurRotation = 0,
): SaboteurPathGeometry | null {
  const base = SABOTEUR_PATH_GEOMETRY[artId];
  if (!base) return null;
  return rotateGeometry(base, rotation);
}

export function tileGeometry(tile: SaboteurBoardTile): SaboteurPathGeometry | null {
  return geometryForArt(tile.artId, tile.rotation);
}

export function edgeOpen(geo: SaboteurPathGeometry, edge: SaboteurEdge): boolean {
  return geo.edges.includes(edge);
}

/** Edges reachable from `from` within the same connection group */
export function connectedEdgesFrom(geo: SaboteurPathGeometry, from: SaboteurEdge): SaboteurEdge[] {
  for (const group of geo.connections) {
    if (group.includes(from)) return [...group];
  }
  return [];
}

export function neighborsOf(x: number, y: number): { edge: SaboteurEdge; x: number; y: number }[] {
  return (Object.keys(EDGE_DELTA) as SaboteurEdge[]).map((edge) => ({
    edge,
    x: x + EDGE_DELTA[edge].dx,
    y: y + EDGE_DELTA[edge].dy,
  }));
}

function faceDownGoalIgnoresEdges(tile: SaboteurBoardTile): boolean {
  return tile.tileKind === 'goal' && !tile.faceUp;
}

/**
 * Adjacent edge match: tunnel-to-tunnel or wall-to-wall.
 * Face-down goals do not constrain.
 * Revealed goals may mismatch other sides (official exception) — only the
 * reaching edge is checked by the caller when revealing; for placement against
 * an already-revealed goal, require match on shared edge only when both define it.
 */
export function edgesMatch(
  a: SaboteurPathGeometry | null,
  aEdge: SaboteurEdge,
  b: SaboteurPathGeometry | null,
  bEdge: SaboteurEdge,
  opts?: { aIsFaceDownGoal?: boolean; bIsFaceDownGoal?: boolean; lenientGoal?: boolean },
): boolean {
  if (opts?.aIsFaceDownGoal || opts?.bIsFaceDownGoal) return true;
  if (!a || !b) return true;
  const aOpen = edgeOpen(a, aEdge);
  const bOpen = edgeOpen(b, bEdge);
  if (opts?.lenientGoal) {
    // When placing next to revealed goal, still require agreement on the shared side
    return aOpen === bOpen;
  }
  return aOpen === bOpen;
}

export function boardAdjacentOk(
  board: Record<string, SaboteurBoardTile>,
  x: number,
  y: number,
  geo: SaboteurPathGeometry,
  opts?: { lenientTowardGoals?: boolean },
): boolean {
  let touched = false;
  for (const { edge, x: nx, y: ny } of neighborsOf(x, y)) {
    const other = board[cellKey(nx, ny)];
    if (!other) continue;
    touched = true;
    const oGeo = tileGeometry(other);
    const oEdge = OPPOSITE_EDGE[edge];
    if (faceDownGoalIgnoresEdges(other)) continue;
    const lenient =
      opts?.lenientTowardGoals && other.tileKind === 'goal' && other.faceUp ? true : false;
    if (!edgesMatch(geo, edge, oGeo, oEdge, { lenientGoal: lenient })) {
      return false;
    }
  }
  return touched;
}

export type ReachMode = 'any' | 'blue' | 'green' | 'ignore_doors';

function doorBlocks(door: SaboteurDoor | null | undefined, mode: ReachMode): boolean {
  if (!door || mode === 'any' || mode === 'ignore_doors') return false;
  if (mode === 'blue' && door === 'green') return true;
  if (mode === 'green' && door === 'blue') return true;
  return false;
}

interface Node {
  key: string;
  edge: SaboteurEdge | 'ladder';
}

/**
 * BFS through tunnel network from Start (and ladders as portals).
 * `mode` filters doors for team reach checks.
 */
export function reachableGoalKeys(
  board: Record<string, SaboteurBoardTile>,
  mode: ReachMode = 'any',
): { goldKeys: string[]; stoneKeys: string[]; reachableKeys: Set<string> } {
  const tiles = Object.values(board);
  const ladders = tiles.filter((t) => {
    const g = tileGeometry(t);
    return t.tileKind === 'start' || Boolean(g?.hasLadder) || Boolean(t.hasLadder);
  });

  const visited = new Set<string>();
  const reachableKeys = new Set<string>();
  const queue: Node[] = [];

  const enqueueTile = (tile: SaboteurBoardTile, via: SaboteurEdge | 'ladder') => {
    const geo = tileGeometry(tile);
    if (!geo) return;
    if (doorBlocks(tile.door ?? geo.door, mode)) return;

    const key = cellKey(tile.x, tile.y);
    reachableKeys.add(key);

    const edges =
      via === 'ladder'
        ? [...geo.edges]
        : connectedEdgesFrom(geo, via).length > 0
          ? connectedEdgesFrom(geo, via)
          : [...geo.edges];

    // Ladder portal: treat as connected to all its edges
    if (via === 'ladder' || geo.hasLadder || tile.tileKind === 'start') {
      for (const e of geo.edges) {
        const nk = `${key}|${e}`;
        if (!visited.has(nk)) {
          visited.add(nk);
          queue.push({ key, edge: e });
        }
      }
      return;
    }

    for (const e of edges) {
      const nk = `${key}|${e}`;
      if (!visited.has(nk)) {
        visited.add(nk);
        queue.push({ key, edge: e });
      }
    }
  };

  for (const ladder of ladders) {
    enqueueTile(ladder, 'ladder');
  }

  while (queue.length > 0) {
    const node = queue.shift()!;
    const tile = board[node.key];
    if (!tile) continue;
    const geo = tileGeometry(tile);
    if (!geo || node.edge === 'ladder') continue;

    const { dx, dy } = EDGE_DELTA[node.edge];
    const nx = tile.x + dx;
    const ny = tile.y + dy;
    const nKey = cellKey(nx, ny);
    const neighbor = board[nKey];
    if (!neighbor) continue;
    if (faceDownGoalIgnoresEdges(neighbor)) {
      // Can reach face-down goal if our edge is open
      if (edgeOpen(geo, node.edge)) {
        reachableKeys.add(nKey);
      }
      continue;
    }
    const nGeo = tileGeometry(neighbor);
    if (!nGeo) continue;
    const inEdge = OPPOSITE_EDGE[node.edge];
    if (!edgeOpen(nGeo, inEdge)) continue;
    if (doorBlocks(neighbor.door ?? nGeo.door, mode)) continue;

    const outs = connectedEdgesFrom(nGeo, inEdge);
    reachableKeys.add(nKey);
    for (const out of outs) {
      const vk = `${nKey}|${out}`;
      if (!visited.has(vk)) {
        visited.add(vk);
        queue.push({ key: nKey, edge: out });
      }
    }
    // Ladder on neighbor → portal to all ladders / start
    if (nGeo.hasLadder || neighbor.tileKind === 'start') {
      for (const other of ladders) {
        enqueueTile(other, 'ladder');
      }
    }
  }

  const goldKeys: string[] = [];
  const stoneKeys: string[] = [];
  for (const key of reachableKeys) {
    const t = board[key];
    if (!t || t.tileKind !== 'goal') continue;
    if (t.goalType === 'gold') goldKeys.push(key);
    if (t.goalType === 'stone') stoneKeys.push(key);
  }
  return { goldKeys, stoneKeys, reachableKeys };
}

/**
 * Path placement must connect to Start (or a ladder network) via at least one
 * open edge group. Ladder cards themselves only need edge match + adjacency
 * (not tunnel connectivity) and cannot touch a Goal orthogonally.
 */
export function pathConnectsToStart(
  board: Record<string, SaboteurBoardTile>,
  x: number,
  y: number,
  geo: SaboteurPathGeometry,
): boolean {
  if (geo.hasLadder) return true;

  // Temporarily insert ghost tile for BFS
  const ghost: SaboteurBoardTile = {
    cardId: '__ghost__',
    artId: '__ghost__',
    x,
    y,
    rotation: 0,
    tileKind: 'path',
    faceUp: true,
    door: geo.door,
    hasLadder: geo.hasLadder,
    hasCrystal: geo.hasCrystal,
  };
  // Attach geometry via a side channel: mutate a copy of PATH_GEOMETRY lookup
  // by using artId that we inject — instead, run local BFS from ghost edges.

  const startKeys = new Set(
    Object.values(board)
      .filter((t) => {
        const g = tileGeometry(t);
        return t.tileKind === 'start' || Boolean(g?.hasLadder);
      })
      .map((t) => cellKey(t.x, t.y)),
  );
  if (startKeys.size === 0) return false;

  // Check if any open edge of ghost touches a reachable neighbor edge that
  // itself reaches start — use BFS on existing board, then see if ghost links.
  const { reachableKeys } = reachableGoalKeys(board, 'ignore_doors');

  // Also allow connecting through a neighbor that is reachable
  for (const { edge, x: nx, y: ny } of neighborsOf(x, y)) {
    if (!edgeOpen(geo, edge)) continue;
    const nKey = cellKey(nx, ny);
    const neighbor = board[nKey];
    if (!neighbor) continue;
    if (faceDownGoalIgnoresEdges(neighbor)) {
      // touching face-down goal is OK for connectivity if neighbor cell is
      // adjacent to network via this placement — require the neighbor cell's
      // card to already be on a connected approach from the other sides.
      // For goals, connectivity is: we reach the goal cell if our path is
      // connected; the goal itself doesn't need to be reachable beforehand.
      // Require that THIS card's other connection group links to start.
      continue;
    }
    const nGeo = tileGeometry(neighbor);
    if (!nGeo) continue;
    const inEdge = OPPOSITE_EDGE[edge];
    if (!edgeOpen(nGeo, inEdge)) continue;
    // Neighbor must be reachable from start OR be start/ladder
    if (reachableKeys.has(nKey) || neighbor.tileKind === 'start' || nGeo.hasLadder) {
      // And ghost's connection group for `edge` is enough
      if (connectedEdgesFrom(geo, edge).includes(edge)) return true;
    }
  }

  // Bridge / double-bend: at least one path group must connect
  for (const group of geo.connections) {
    if (group.length === 0) continue;
    for (const edge of group) {
      const { dx, dy } = EDGE_DELTA[edge];
      const nKey = cellKey(x + dx, y + dy);
      const neighbor = board[nKey];
      if (!neighbor || faceDownGoalIgnoresEdges(neighbor)) continue;
      const nGeo = tileGeometry(neighbor);
      if (!nGeo) continue;
      const inEdge = OPPOSITE_EDGE[edge];
      if (!edgeOpen(nGeo, inEdge)) continue;
      if (reachableKeys.has(nKey) || neighbor.tileKind === 'start' || nGeo.hasLadder) {
        return true;
      }
    }
  }

  void ghost;
  return false;
}

export function ladderTouchesGoal(
  board: Record<string, SaboteurBoardTile>,
  x: number,
  y: number,
): boolean {
  for (const { x: nx, y: ny } of neighborsOf(x, y)) {
    const t = board[cellKey(nx, ny)];
    if (t?.tileKind === 'goal') return true;
  }
  return false;
}

export function canPlacePath(
  board: Record<string, SaboteurBoardTile>,
  x: number,
  y: number,
  artId: string,
  rotation: SaboteurRotation,
): { ok: true } | { ok: false; reason: string } {
  if (board[cellKey(x, y)]) return { ok: false, reason: 'ช่องนี้มีไพ่แล้ว' };
  const geo = geometryForArt(artId, rotation);
  if (!geo) return { ok: false, reason: 'ไม่พบรูปทาง' };

  if (geo.hasLadder && ladderTouchesGoal(board, x, y)) {
    return { ok: false, reason: 'ไพ่บันไดวางติดโกลไม่ได้' };
  }

  if (!boardAdjacentOk(board, x, y, geo)) {
    return { ok: false, reason: 'ขอบทางไม่ตรงกับไพ่ข้างเคียง' };
  }

  if (!pathConnectsToStart(board, x, y, geo)) {
    return { ok: false, reason: 'ต้องเชื่อมต่อกับจุดเริ่มหรือบันได' };
  }

  return { ok: true };
}

export function legalPathPlacements(
  board: Record<string, SaboteurBoardTile>,
  artId: string,
  rotation: SaboteurRotation,
): SaboteurCoord[] {
  const occupied = new Set(Object.keys(board));
  const candidates = new Set<string>();
  for (const tile of Object.values(board)) {
    for (const { x, y } of neighborsOf(tile.x, tile.y)) {
      const k = cellKey(x, y);
      if (!occupied.has(k)) candidates.add(k);
    }
  }
  const out: { x: number; y: number }[] = [];
  for (const k of candidates) {
    const { x, y } = parseCellKey(k);
    if (canPlacePath(board, x, y, artId, rotation).ok) out.push({ x, y });
  }
  return out;
}

export function countVisibleCrystals(board: Record<string, SaboteurBoardTile>): number {
  let n = 0;
  for (const t of Object.values(board)) {
    if (t.tileKind !== 'path') continue;
    const geo = tileGeometry(t);
    if (geo?.hasCrystal || t.hasCrystal) n += 1;
  }
  return n;
}

export function canBlueReachGold(board: Record<string, SaboteurBoardTile>): boolean {
  return reachableGoalKeys(board, 'blue').goldKeys.length > 0;
}

export function canGreenReachGold(board: Record<string, SaboteurBoardTile>): boolean {
  return reachableGoalKeys(board, 'green').goldKeys.length > 0;
}

export function goldReached(board: Record<string, SaboteurBoardTile>): boolean {
  return reachableGoalKeys(board, 'ignore_doors').goldKeys.some((k) => {
    const t = board[k];
    return Boolean(t?.faceUp && t.goalType === 'gold');
  });
}

/** After placing, if an open edge touches a face-down goal, reveal it. */
export function findNewlyReachedGoals(
  board: Record<string, SaboteurBoardTile>,
  fromX: number,
  fromY: number,
  geo: SaboteurPathGeometry,
): { x: number; y: number }[] {
  const hits: { x: number; y: number }[] = [];
  for (const edge of geo.edges) {
    // Only edges that participate in a connection group that links to start network
    // Simplification: any open edge toward a face-down goal adjacent to this tile
    const { dx, dy } = EDGE_DELTA[edge];
    const nKey = cellKey(fromX + dx, fromY + dy);
    const t = board[nKey];
    if (t?.tileKind === 'goal' && !t.faceUp && edgeOpen(geo, edge)) {
      hits.push({ x: t.x, y: t.y });
    }
  }
  return hits;
}

/** Rotate stone goal so the reaching edge connects (official exception). */
export function rotateStoneToConnect(
  artId: string,
  fromEdgeIntoGoal: SaboteurEdge,
): SaboteurRotation {
  for (const rot of [0, 180] as SaboteurRotation[]) {
    const geo = geometryForArt(artId, rot);
    if (geo && edgeOpen(geo, fromEdgeIntoGoal)) return rot;
  }
  return 0;
}
