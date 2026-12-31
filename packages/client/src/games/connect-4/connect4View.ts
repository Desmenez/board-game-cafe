import {
  CONNECT_4_COLS,
  CONNECT_4_ROWS,
  type Connect4Cell,
  type Connect4CellCoord,
  type Connect4Color,
  type Connect4LastMove,
} from 'shared';

export const C4_COLOR_LABEL: Record<Connect4Color, string> = { red: 'แดง', yellow: 'เหลือง' };

/** Each player owns half of the 42 discs. */
export const C4_DISCS_EACH = (CONNECT_4_COLS * CONNECT_4_ROWS) / 2;

/** A disc carried from its owner's seat to the top of the column (kit flight). */
export const C4_FLY_MS = 650;

/** Gravity drop, bounce included. Longer for lower rows; row 0 is the bottom. */
export function c4DropMs(row: number): number {
  return 620 + (CONNECT_4_ROWS - 1 - row) * 90;
}

/** Flight anchor keys. */
export const c4Anchor = {
  /** The spot above a column where a disc is held before it is let go. */
  top: (col: number) => `c4-top:${col}`,
  /** The disc shown at a player's seat. */
  stock: (playerId: string) => `c4-stock:${playerId}`,
};

export function c4MoveKey(move: Connect4LastMove | null): string | null {
  return move ? `${move.col}:${move.row}:${move.playerId}` : null;
}

export function c4CountDiscs(board: Connect4Cell[][], color: Connect4Color): number {
  let n = 0;
  for (const row of board) for (const cell of row) if (cell === color) n += 1;
  return n;
}

export function c4LineLabel(line: Connect4CellCoord[] | null): string | null {
  if (!line || line.length < 2) return null;
  const a = line[0]!;
  const b = line[line.length - 1]!;
  if (a.row === b.row) return 'แนวนอน';
  if (a.col === b.col) return 'แนวตั้ง';
  return 'แนวทแยง';
}

/** A move on its way to the board: carried over the column, then falling. */
export type C4MoveAnim = { move: Connect4LastMove; stage: 'fly' | 'drop' };
