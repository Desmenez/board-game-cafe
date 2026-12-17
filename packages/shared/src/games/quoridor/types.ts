import type { GameResult } from '../../platform/game.js';

export const QUORIDOR_ID = 'quoridor';

/** Official Quoridor board: 9×9 squares. */
export const QUORIDOR_SIZE = 9;
/** Wall anchors sit on the 8×8 groove intersections. */
export const QUORIDOR_WALL_SIZE = 8;

export const QUORIDOR_COLORS = ['red', 'blue', 'green', 'yellow'] as const;
export type QuoridorColor = (typeof QUORIDOR_COLORS)[number];

/** Clockwise seats: bottom → left → top → right. */
export const QUORIDOR_SEATS = ['bottom', 'left', 'top', 'right'] as const;
export type QuoridorSeat = (typeof QUORIDOR_SEATS)[number];

export type QuoridorWallOrientation = 'H' | 'V';

export type QuoridorPhase = 'playing' | 'game_over';

export interface QuoridorCoord {
  r: number;
  c: number;
}

export interface QuoridorWall {
  /** Anchor row 0..7 */
  r: number;
  /** Anchor col 0..7 */
  c: number;
  orientation: QuoridorWallOrientation;
}

export type QuoridorAction =
  | { type: 'move'; to: QuoridorCoord }
  | { type: 'place-wall'; wall: QuoridorWall };

export type QuoridorLastMove =
  | { kind: 'move'; playerId: string; from: QuoridorCoord; to: QuoridorCoord }
  | { kind: 'wall'; playerId: string; wall: QuoridorWall };

export interface QuoridorPlayer {
  id: string;
  name: string;
  color: QuoridorColor;
  seat: QuoridorSeat;
  wallsLeft: number;
  position: QuoridorCoord;
}

export interface QuoridorState {
  phase: QuoridorPhase;
  players: QuoridorPlayer[];
  walls: QuoridorWall[];
  currentPlayerId: string;
  lastMove: QuoridorLastMove | null;
  result: GameResult | null;
}

export interface QuoridorPlayerView {
  phase: QuoridorPhase;
  players: QuoridorPlayer[];
  walls: QuoridorWall[];
  currentPlayerId: string;
  canAct: boolean;
  myId: string;
  mySeat: QuoridorSeat;
  wallsLeft: number;
  legalMoves: QuoridorCoord[];
  lastMove: QuoridorLastMove | null;
  result: GameResult | null;
}

/** Thai message when lobby has 3 players (2 or 4 only). */
export function quoridorStartPlayerError(playerCount: number): string | null {
  if (playerCount === 3) {
    return 'ควอริดอร์เล่นได้เฉพาะ 2 หรือ 4 คน (ตอนนี้มี 3 คน)';
  }
  return null;
}

export function quoridorWallsPerPlayer(playerCount: number): number {
  return playerCount === 4 ? 5 : 10;
}

export function quoridorInBounds(r: number, c: number): boolean {
  return r >= 0 && r < QUORIDOR_SIZE && c >= 0 && c < QUORIDOR_SIZE;
}

export function quoridorWallInBounds(wall: QuoridorWall): boolean {
  return (
    Number.isInteger(wall.r) &&
    Number.isInteger(wall.c) &&
    wall.r >= 0 &&
    wall.r < QUORIDOR_WALL_SIZE &&
    wall.c >= 0 &&
    wall.c < QUORIDOR_WALL_SIZE &&
    (wall.orientation === 'H' || wall.orientation === 'V')
  );
}

export function quoridorSameCoord(a: QuoridorCoord, b: QuoridorCoord): boolean {
  return a.r === b.r && a.c === b.c;
}

export function quoridorSameWall(a: QuoridorWall, b: QuoridorWall): boolean {
  return a.r === b.r && a.c === b.c && a.orientation === b.orientation;
}

/** Seat start square + goal edge. */
export function quoridorSeatSetup(seat: QuoridorSeat): {
  start: QuoridorCoord;
  goal: { kind: 'row' | 'col'; value: number };
} {
  switch (seat) {
    case 'bottom':
      return { start: { r: 8, c: 4 }, goal: { kind: 'row', value: 0 } };
    case 'left':
      return { start: { r: 4, c: 0 }, goal: { kind: 'col', value: 8 } };
    case 'top':
      return { start: { r: 0, c: 4 }, goal: { kind: 'row', value: 8 } };
    case 'right':
      return { start: { r: 4, c: 8 }, goal: { kind: 'col', value: 0 } };
  }
}

/** 2p → bottom+top; 4p → all four clockwise. */
export function quoridorSeatsForPlayerCount(playerCount: number): QuoridorSeat[] {
  if (playerCount === 2) return ['bottom', 'top'];
  if (playerCount === 4) return ['bottom', 'left', 'top', 'right'];
  return [];
}

export function quoridorHasReachedGoal(seat: QuoridorSeat, pos: QuoridorCoord): boolean {
  const { goal } = quoridorSeatSetup(seat);
  return goal.kind === 'row' ? pos.r === goal.value : pos.c === goal.value;
}

/**
 * H(r,c) conflicts with H(r,c), V(r,c), H(r,c-1), H(r,c+1).
 * V(r,c) conflicts with V(r,c), H(r,c), V(r-1,c), V(r+1,c).
 */
export function quoridorWallsConflict(a: QuoridorWall, b: QuoridorWall): boolean {
  if (a.orientation === 'H') {
    if (b.orientation === 'H' && b.r === a.r && Math.abs(b.c - a.c) <= 1) return true;
    if (b.orientation === 'V' && b.r === a.r && b.c === a.c) return true;
    return false;
  }
  if (b.orientation === 'V' && b.c === a.c && Math.abs(b.r - a.r) <= 1) return true;
  if (b.orientation === 'H' && b.r === a.r && b.c === a.c) return true;
  return false;
}

export function quoridorWallConflictsWithAny(
  wall: QuoridorWall,
  existing: readonly QuoridorWall[],
): boolean {
  return existing.some((other) => quoridorWallsConflict(wall, other));
}

/** H(wr,·) covers the horizontal groove between rows wr and wr+1 for cols wc & wc+1. */
function hasHCovering(walls: readonly QuoridorWall[], wr: number, col: number): boolean {
  return walls.some((w) => w.orientation === 'H' && w.r === wr && (w.c === col || w.c === col - 1));
}

/** V(·,wc) covers the vertical groove between cols wc and wc+1 for rows wr & wr+1. */
function hasVCovering(walls: readonly QuoridorWall[], wc: number, row: number): boolean {
  return walls.some((w) => w.orientation === 'V' && w.c === wc && (w.r === row || w.r === row - 1));
}

/** True if a wall blocks the orthogonal step from `from` to adjacent `to`. */
export function quoridorIsEdgeBlocked(
  walls: readonly QuoridorWall[],
  from: QuoridorCoord,
  to: QuoridorCoord,
): boolean {
  const dr = to.r - from.r;
  const dc = to.c - from.c;
  if (Math.abs(dr) + Math.abs(dc) !== 1) return true;
  if (dr === -1) return hasHCovering(walls, from.r - 1, from.c);
  if (dr === 1) return hasHCovering(walls, from.r, from.c);
  if (dc === -1) return hasVCovering(walls, from.c - 1, from.r);
  return hasVCovering(walls, from.c, from.r);
}

const ORTHO: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

function pawnAt(
  players: readonly Pick<QuoridorPlayer, 'position'>[],
  r: number,
  c: number,
): boolean {
  return players.some((p) => p.position.r === r && p.position.c === c);
}

/**
 * Path to goal ignoring pawns (walls only). Used to validate wall placements.
 */
export function quoridorHasPathToGoal(
  walls: readonly QuoridorWall[],
  seat: QuoridorSeat,
  start: QuoridorCoord,
): boolean {
  const { goal } = quoridorSeatSetup(seat);
  const visited = new Uint8Array(QUORIDOR_SIZE * QUORIDOR_SIZE);
  const queue: QuoridorCoord[] = [start];
  visited[start.r * QUORIDOR_SIZE + start.c] = 1;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (goal.kind === 'row' ? cur.r === goal.value : cur.c === goal.value) return true;
    for (const [dr, dc] of ORTHO) {
      const nr = cur.r + dr;
      const nc = cur.c + dc;
      if (!quoridorInBounds(nr, nc)) continue;
      const idx = nr * QUORIDOR_SIZE + nc;
      if (visited[idx]) continue;
      if (quoridorIsEdgeBlocked(walls, cur, { r: nr, c: nc })) continue;
      visited[idx] = 1;
      queue.push({ r: nr, c: nc });
    }
  }
  return false;
}

export function quoridorWallKeepsAllPaths(
  walls: readonly QuoridorWall[],
  players: readonly Pick<QuoridorPlayer, 'seat' | 'position'>[],
): boolean {
  return players.every((p) => quoridorHasPathToGoal(walls, p.seat, p.position));
}

export function quoridorIsLegalWallPlacement(
  walls: readonly QuoridorWall[],
  players: readonly Pick<QuoridorPlayer, 'seat' | 'position'>[],
  wall: QuoridorWall,
): boolean {
  if (!quoridorWallInBounds(wall)) return false;
  if (quoridorWallConflictsWithAny(wall, walls)) return false;
  const next = [...walls, wall];
  return quoridorWallKeepsAllPaths(next, players);
}

/**
 * Legal pawn destinations (orthogonals + jumps / diagonal side-steps).
 * Never lands on an occupied square; never jumps over two pawns.
 */
export function quoridorLegalMoves(
  walls: readonly QuoridorWall[],
  players: readonly Pick<QuoridorPlayer, 'position'>[],
  from: QuoridorCoord,
): QuoridorCoord[] {
  const result: QuoridorCoord[] = [];
  const seen = new Set<string>();
  const add = (r: number, c: number) => {
    if (!quoridorInBounds(r, c)) return;
    if (pawnAt(players, r, c)) return;
    const key = `${r},${c}`;
    if (seen.has(key)) return;
    seen.add(key);
    result.push({ r, c });
  };

  for (const [dr, dc] of ORTHO) {
    const mid: QuoridorCoord = { r: from.r + dr, c: from.c + dc };
    if (!quoridorInBounds(mid.r, mid.c)) continue;
    if (quoridorIsEdgeBlocked(walls, from, mid)) continue;

    if (!pawnAt(players, mid.r, mid.c)) {
      add(mid.r, mid.c);
      continue;
    }

    // Jump over the adjacent pawn.
    const land: QuoridorCoord = { r: mid.r + dr, c: mid.c + dc };
    const straightOpen =
      quoridorInBounds(land.r, land.c) &&
      !pawnAt(players, land.r, land.c) &&
      !quoridorIsEdgeBlocked(walls, mid, land);

    if (straightOpen) {
      add(land.r, land.c);
      continue;
    }

    // Straight jump blocked (wall, edge, or 3rd pawn) → diagonal side-steps.
    const sideA: QuoridorCoord = { r: mid.r + dc, c: mid.c + dr };
    const sideB: QuoridorCoord = { r: mid.r - dc, c: mid.c - dr };
    for (const side of [sideA, sideB]) {
      if (!quoridorInBounds(side.r, side.c)) continue;
      if (pawnAt(players, side.r, side.c)) continue;
      if (quoridorIsEdgeBlocked(walls, mid, side)) continue;
      add(side.r, side.c);
    }
  }

  return result;
}

export function quoridorIsLegalMove(
  walls: readonly QuoridorWall[],
  players: readonly Pick<QuoridorPlayer, 'position'>[],
  from: QuoridorCoord,
  to: QuoridorCoord,
): boolean {
  return quoridorLegalMoves(walls, players, from).some((m) => quoridorSameCoord(m, to));
}
