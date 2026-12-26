import {
  DFD_DIAGONAL_DIRS,
  DFD_ORTHOGONAL_DIRS,
  DFD_SPECIES_DEFS,
  dfdPieceKey,
  type DfdPaleoFace,
  type DfdSpecies,
} from './catalog.js';
import type {
  DfdCoord,
  DfdFossilTile,
  DfdPaleontologist,
  DfdSkeleton,
  DiggingForDinosState,
} from './types.js';

export function dfdInBounds(boardSize: number, row: number, col: number): boolean {
  return row >= 0 && col >= 0 && row < boardSize && col < boardSize;
}

export function dfdDirsForFace(face: DfdPaleoFace): readonly [number, number][] {
  return face === 'orthogonal' ? DFD_ORTHOGONAL_DIRS : DFD_DIAGONAL_DIRS;
}

export function dfdOccupiedMap(paleontologists: readonly DfdPaleontologist[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const p of paleontologists) {
    if (p.row == null || p.col == null) continue;
    map.set(dfdPieceKey(p.row, p.col), p.id);
  }
  return map;
}

export function dfdOpenCells(state: DiggingForDinosState): DfdCoord[] {
  const occupied = dfdOccupiedMap(state.paleontologists);
  const cells: DfdCoord[] = [];
  for (let row = 0; row < state.boardSize; row += 1) {
    for (let col = 0; col < state.boardSize; col += 1) {
      if (!state.board[row]![col]) continue;
      if (occupied.has(dfdPieceKey(row, col))) continue;
      cells.push({ row, col });
    }
  }
  return cells;
}

/**
 * Step & jump: along each face-up direction, land on the first open tile
 * (tile present, no pawn). Jump over consecutive occupied cells. Cannot
 * jump past an open tile, wrap, or cross empty/edge.
 */
export function dfdLegalDestinationsForPaleo(
  state: DiggingForDinosState,
  paleo: DfdPaleontologist,
): DfdCoord[] {
  if (paleo.row == null || paleo.col == null) return [];
  const occupied = dfdOccupiedMap(state.paleontologists);
  const dests: DfdCoord[] = [];
  const seen = new Set<string>();

  for (const [dr, dc] of dfdDirsForFace(paleo.face)) {
    let row = paleo.row + dr;
    let col = paleo.col + dc;
    while (dfdInBounds(state.boardSize, row, col)) {
      const tile = state.board[row]![col];
      if (!tile) break;
      const key = dfdPieceKey(row, col);
      if (!occupied.has(key)) {
        if (!seen.has(key)) {
          seen.add(key);
          dests.push({ row, col });
        }
        break;
      }
      row += dr;
      col += dc;
    }
  }
  return dests;
}

export function dfdLegalMovesForPlayer(
  state: DiggingForDinosState,
  playerId: string,
): Record<string, DfdCoord[]> {
  const moves: Record<string, DfdCoord[]> = {};
  for (const paleo of state.paleontologists) {
    if (paleo.playerId !== playerId) continue;
    const dests = dfdLegalDestinationsForPaleo(state, paleo);
    if (dests.length > 0) moves[paleo.id] = dests;
  }
  return moves;
}

export function dfdPlayerHasDirectionalMove(
  state: DiggingForDinosState,
  playerId: string,
): boolean {
  return Object.keys(dfdLegalMovesForPlayer(state, playerId)).length > 0;
}

/**
 * When neither paleontologist has a directional move, either may go to any
 * open tile on the board.
 */
export function dfdStuckFallbackMoves(
  state: DiggingForDinosState,
  playerId: string,
): Record<string, DfdCoord[]> {
  const open = dfdOpenCells(state);
  const moves: Record<string, DfdCoord[]> = {};
  for (const paleo of state.paleontologists) {
    if (paleo.playerId !== playerId) continue;
    if (paleo.row == null || paleo.col == null) continue;
    moves[paleo.id] = open.map((c) => ({ ...c }));
  }
  return moves;
}

export function dfdEffectiveLegalMoves(
  state: DiggingForDinosState,
  playerId: string,
): { moves: Record<string, DfdCoord[]>; stuckFallback: boolean } {
  const directional = dfdLegalMovesForPlayer(state, playerId);
  if (Object.keys(directional).length > 0) {
    return { moves: directional, stuckFallback: false };
  }
  return { moves: dfdStuckFallbackMoves(state, playerId), stuckFallback: true };
}

export function dfdFlipFace(face: DfdPaleoFace): DfdPaleoFace {
  return face === 'orthogonal' ? 'diagonal' : 'orthogonal';
}

/** Place a collected tile into the museum (start new skeleton if needed). */
export function dfdAddTileToMuseum(
  museum: DfdSkeleton[],
  tile: DfdFossilTile,
  nextSkeletonId: () => string,
): { museum: DfdSkeleton[]; completedSkeleton: DfdSkeleton | null } {
  const target =
    museum.find(
      (s) =>
        s.species === tile.species &&
        !s.completed &&
        !s.pieces.some((p) => p.pieceRow === tile.pieceRow && p.pieceCol === tile.pieceCol),
    ) ?? null;

  let skeleton: DfdSkeleton;
  if (target) {
    skeleton = target;
    skeleton.pieces = [...skeleton.pieces, tile];
  } else {
    skeleton = {
      id: nextSkeletonId(),
      species: tile.species,
      pieces: [tile],
      completed: false,
    };
    museum.push(skeleton);
  }

  const needed = DFD_SPECIES_DEFS[tile.species as DfdSpecies].pieces.length;
  let completedSkeleton: DfdSkeleton | null = null;
  if (skeleton.pieces.length >= needed) {
    skeleton.completed = true;
    completedSkeleton = skeleton;
  }
  return { museum, completedSkeleton };
}

export function dfdIsCellOpen(state: DiggingForDinosState, row: number, col: number): boolean {
  if (!dfdInBounds(state.boardSize, row, col)) return false;
  if (!state.board[row]![col]) return false;
  const occupied = dfdOccupiedMap(state.paleontologists);
  return !occupied.has(dfdPieceKey(row, col));
}
