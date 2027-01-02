/** Tile masks for NMBR 9 — upright, numbered side up. `#` = occupied, `.` = empty. */

export const NMBR9_ID = 'nmbr-9' as const;
export const NMBR9_TITLE = 'NMBR 9';
export const NMBR9_MIN_PLAYERS = 1;
export const NMBR9_MAX_PLAYERS = 6;
export const NMBR9_TOTAL_ROUNDS = 20;
export const NMBR9_TIMER_SEC = 60;
export const NMBR9_CARD_ASPECT = '467 / 771';
export const NMBR9_CELL_PX = 128;

export type Nmbr9Number = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type Nmbr9Rotation = 0 | 90 | 180 | 270;

/** Upright masks (top→bottom rows). From tiles.json / verified tile PNGs. */
export const NMBR9_TILE_MASKS: Readonly<Record<Nmbr9Number, readonly string[]>> = {
  0: ['###', '#.#', '#.#', '###'],
  1: ['##', '.#', '.#', '.#'],
  2: ['.##', '.##', '##.', '###'],
  3: ['###', '..#', '.##', '###'],
  4: ['.##', '.#.', '###', '.##'],
  5: ['###', '###', '..#', '###'],
  6: ['##.', '#..', '###', '###'],
  7: ['###', '.#.', '##.', '#..'],
  8: ['.##', '.##', '##.', '##.'],
  9: ['###', '###', '##.', '##.'],
};

export const NMBR9_TILE_SQUARES: Readonly<Record<Nmbr9Number, number>> = {
  0: 10,
  1: 5,
  2: 9,
  3: 9,
  4: 8,
  5: 10,
  6: 9,
  7: 7,
  8: 8,
  9: 10,
};

export function isNmbr9Number(n: number): n is Nmbr9Number {
  return Number.isInteger(n) && n >= 0 && n <= 9;
}

export function isNmbr9Rotation(n: number): n is Nmbr9Rotation {
  return n === 0 || n === 90 || n === 180 || n === 270;
}

/** Rotate a mask 90° clockwise. */
export function rotateMaskClockwise(mask: readonly string[]): string[] {
  const rows = mask.length;
  const cols = mask[0]?.length ?? 0;
  const next: string[] = [];
  for (let c = 0; c < cols; c += 1) {
    let row = '';
    for (let r = rows - 1; r >= 0; r -= 1) {
      row += mask[r]![c] ?? '.';
    }
    next.push(row);
  }
  return next;
}

export function maskForRotation(number: Nmbr9Number, rotation: Nmbr9Rotation): string[] {
  let mask = [...NMBR9_TILE_MASKS[number]];
  const turns = (rotation / 90) % 4;
  for (let i = 0; i < turns; i += 1) {
    mask = rotateMaskClockwise(mask);
  }
  return mask;
}

export interface Nmbr9Cell {
  x: number;
  y: number;
}

/** Occupied cells for a placement. `(x,y)` is the top-left of the rotated mask bounding box. */
export function cellsForPlacement(
  number: Nmbr9Number,
  rotation: Nmbr9Rotation,
  x: number,
  y: number,
): Nmbr9Cell[] {
  const mask = maskForRotation(number, rotation);
  const cells: Nmbr9Cell[] = [];
  for (let row = 0; row < mask.length; row += 1) {
    const line = mask[row]!;
    for (let col = 0; col < line.length; col += 1) {
      if (line[col] === '#') {
        cells.push({ x: x + col, y: y + row });
      }
    }
  }
  return cells;
}

export function maskBounds(
  number: Nmbr9Number,
  rotation: Nmbr9Rotation,
): {
  cols: number;
  rows: number;
} {
  const mask = maskForRotation(number, rotation);
  return { rows: mask.length, cols: mask[0]?.length ?? 0 };
}

export function buildNmbr9Deck(): Nmbr9Number[] {
  const deck: Nmbr9Number[] = [];
  for (let n = 0; n <= 9; n += 1) {
    deck.push(n as Nmbr9Number, n as Nmbr9Number);
  }
  return deck;
}

export function shuffleNmbr9Deck<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}
