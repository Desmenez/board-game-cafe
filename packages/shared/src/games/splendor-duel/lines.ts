import type { SdBoardCell, SdTokenColor } from './types.js';

export interface SdCoord {
  row: number;
  col: number;
}

/** Token is takeable via the line action (gem or pearl — never gold, never empty). */
export function sdIsLineToken(cell: SdBoardCell): cell is Exclude<SdTokenColor, 'gold'> {
  return cell != null && cell !== 'gold';
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 5 && col >= 0 && col < 5;
}

/**
 * Returns true when `cells` form an uninterrupted straight line of 1–3 takeable tokens.
 * Empty spaces and Gold interrupt (so selected cells must be adjacent along H/V/diagonal).
 * No wrapping.
 */
export function sdIsValidLineTake(board: SdBoardCell[][], cells: readonly SdCoord[]): boolean {
  if (cells.length < 1 || cells.length > 3) return false;

  const keys = new Set<string>();
  for (const c of cells) {
    const key = `${c.row},${c.col}`;
    if (keys.has(key)) return false;
    keys.add(key);
    if (!inBounds(c.row, c.col)) return false;
    if (!sdIsLineToken(board[c.row]![c.col]!)) return false;
  }

  if (cells.length === 1) return true;

  type Axis = {
    onLine: (a: SdCoord, b: SdCoord) => boolean;
    sortKey: (c: SdCoord) => number;
    step: (a: SdCoord, b: SdCoord) => boolean;
  };

  const axes: Axis[] = [
    {
      // horizontal
      onLine: (a, b) => a.row === b.row,
      sortKey: (c) => c.col,
      step: (a, b) => b.row === a.row && b.col === a.col + 1,
    },
    {
      // vertical
      onLine: (a, b) => a.col === b.col,
      sortKey: (c) => c.row,
      step: (a, b) => b.col === a.col && b.row === a.row + 1,
    },
    {
      // diagonal \
      onLine: (a, b) => a.row - a.col === b.row - b.col,
      sortKey: (c) => c.row,
      step: (a, b) => b.row === a.row + 1 && b.col === a.col + 1,
    },
    {
      // diagonal /
      onLine: (a, b) => a.row + a.col === b.row + b.col,
      sortKey: (c) => c.row,
      step: (a, b) => b.row === a.row + 1 && b.col === a.col - 1,
    },
  ];

  const origin = cells[0]!;
  for (const axis of axes) {
    if (!cells.every((c) => axis.onLine(origin, c))) continue;
    const sorted = [...cells].sort((a, b) => axis.sortKey(a) - axis.sortKey(b));
    let ok = true;
    for (let i = 0; i < sorted.length - 1; i += 1) {
      if (!axis.step(sorted[i]!, sorted[i + 1]!)) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

/** Whether taking these tokens triggers an opponent privilege. */
export function sdLineGivesPrivilege(board: SdBoardCell[][], cells: readonly SdCoord[]): boolean {
  const colors = cells.map((c) => board[c.row]![c.col]!);
  if (colors.length === 3) {
    const first = colors[0]!;
    if (first !== 'pearl' && first !== 'gold' && colors.every((c) => c === first)) {
      return true;
    }
  }
  return colors.filter((c) => c === 'pearl').length >= 2;
}

/** True when at least one gem/pearl remains on the board (a 1-token take is always legal). */
export function sdHasAnyLegalLineTake(board: SdBoardCell[][]): boolean {
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      if (sdIsLineToken(board[r]![c]!)) return true;
    }
  }
  return false;
}

/** Board cells holding gold. */
export function sdGoldCells(board: SdBoardCell[][]): SdCoord[] {
  const out: SdCoord[] = [];
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      if (board[r]![c] === 'gold') out.push({ row: r, col: c });
    }
  }
  return out;
}

/** Board cells matching color (or any gem/pearl when color is null). Never gold. */
export function sdMatchingBoardCells(
  board: SdBoardCell[][],
  color: Exclude<SdTokenColor, 'gold'> | null,
): SdCoord[] {
  const out: SdCoord[] = [];
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      const cell = board[r]![c];
      if (cell == null || cell === 'gold') continue;
      if (color == null || cell === color) out.push({ row: r, col: c });
    }
  }
  return out;
}
