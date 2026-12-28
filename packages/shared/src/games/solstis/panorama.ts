/**
 * Solstis panorama geometry, land tile ids, and Fire icon data.
 * Fire positions follow the user's actual tile artwork (not the printed rulebook diagram).
 */

export type SolstisRow = 1 | 2 | 3 | 4 | 5 | 6;
export type SolstisColumn = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type SolstisRowColor = 'purple' | 'pink' | 'blue' | 'green' | 'orange' | 'red';

export type SolstisLandTileId = `land-${SolstisRow}-${SolstisColumn}`;

export interface SolstisPosition {
  row: SolstisRow;
  column: SolstisColumn;
}

/** Columns present in each row (mountain silhouette). */
export const SOLSTIS_ROW_COLUMNS: Readonly<Record<SolstisRow, readonly SolstisColumn[]>> = {
  1: [4, 5, 6, 7],
  2: [3, 4, 5, 6, 7, 8],
  3: [2, 3, 4, 5, 6, 7, 8, 9],
  4: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  5: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  6: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
};

export const SOLSTIS_ROW_COLOR: Readonly<Record<SolstisRow, SolstisRowColor>> = {
  1: 'purple',
  2: 'pink',
  3: 'blue',
  4: 'green',
  5: 'orange',
  6: 'red',
};

export const SOLSTIS_ROW_COLOR_LABEL_TH: Readonly<Record<SolstisRowColor, string>> = {
  purple: 'ม่วง',
  pink: 'ชมพู',
  blue: 'น้ำเงิน',
  green: 'เขียว',
  orange: 'ส้ม',
  red: 'แดง (หุบเขา)',
};

export const SOLSTIS_LAND_TILE_IDS: readonly SolstisLandTileId[] = (
  [1, 2, 3, 4, 5, 6] as const
).flatMap((row) =>
  SOLSTIS_ROW_COLUMNS[row].map((column) => `land-${row}-${column}` as SolstisLandTileId),
);

export function parseLandTileId(id: string): SolstisPosition | null {
  const m = /^land-([1-6])-(\d{1,2})$/.exec(id);
  if (!m) return null;
  const row = Number(m[1]) as SolstisRow;
  const column = Number(m[2]) as SolstisColumn;
  if (!SOLSTIS_ROW_COLUMNS[row].includes(column)) return null;
  return { row, column };
}

export function landTileId(row: SolstisRow, column: SolstisColumn): SolstisLandTileId {
  return `land-${row}-${column}`;
}

export function isValidPanoramaPosition(row: number, column: number): boolean {
  if (row < 1 || row > 6 || column < 1 || column > 10) return false;
  return SOLSTIS_ROW_COLUMNS[row as SolstisRow].includes(column as SolstisColumn);
}

export function positionKey(row: number, column: number): string {
  return `${row}-${column}`;
}

export function squareKey(topRow: number, leftCol: number): string {
  return `sq-${topRow}-${leftCol}`;
}

export function parseSquareKey(key: string): { topRow: SolstisRow; leftCol: SolstisColumn } | null {
  const m = /^sq-([1-5])-(\d{1,2})$/.exec(key);
  if (!m) return null;
  return { topRow: Number(m[1]) as SolstisRow, leftCol: Number(m[2]) as SolstisColumn };
}

const ORTHO: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export function orthogonalNeighbors(row: number, column: number): SolstisPosition[] {
  const out: SolstisPosition[] = [];
  for (const [dr, dc] of ORTHO) {
    const r = row + dr;
    const c = column + dc;
    if (isValidPanoramaPosition(r, c)) {
      out.push({ row: r as SolstisRow, column: c as SolstisColumn });
    }
  }
  return out;
}

/**
 * Fire icons from the user's tile artwork:
 * - Full fires: purple 4–7, pink 3 & 7, blue 2
 * - One split fire between purple 5 (right half) and purple 6 (left half)
 * No other Fire icons.
 */
export type SolstisFireIcon =
  | { id: string; kind: 'full'; tileId: SolstisLandTileId }
  | {
      id: string;
      kind: 'split';
      /** Purple 5 — artwork shows the right half of the shared Fire. */
      rightHalfTileId: SolstisLandTileId;
      /** Purple 6 — artwork shows the left half of the shared Fire. */
      leftHalfTileId: SolstisLandTileId;
    };

export const SOLSTIS_FIRE_ICONS: readonly SolstisFireIcon[] = [
  { id: 'fire-full-1-4', kind: 'full', tileId: 'land-1-4' },
  { id: 'fire-full-1-5', kind: 'full', tileId: 'land-1-5' },
  { id: 'fire-full-1-6', kind: 'full', tileId: 'land-1-6' },
  { id: 'fire-full-1-7', kind: 'full', tileId: 'land-1-7' },
  { id: 'fire-full-2-3', kind: 'full', tileId: 'land-2-3' },
  { id: 'fire-full-2-7', kind: 'full', tileId: 'land-2-7' },
  { id: 'fire-full-3-2', kind: 'full', tileId: 'land-3-2' },
  {
    id: 'fire-split-1-5-1-6',
    kind: 'split',
    // Split sits on the shared edge: purple 5 right half + purple 6 left half.
    rightHalfTileId: 'land-1-5',
    leftHalfTileId: 'land-1-6',
  },
];

/** All valid 2×2 squares whose four cells exist in the mountain silhouette. */
export function allValidSquares(): { key: string; cells: SolstisPosition[] }[] {
  const out: { key: string; cells: SolstisPosition[] }[] = [];
  for (let topRow = 1; topRow <= 5; topRow++) {
    for (let leftCol = 1; leftCol <= 9; leftCol++) {
      const cells: SolstisPosition[] = [
        { row: topRow as SolstisRow, column: leftCol as SolstisColumn },
        { row: topRow as SolstisRow, column: (leftCol + 1) as SolstisColumn },
        { row: (topRow + 1) as SolstisRow, column: leftCol as SolstisColumn },
        { row: (topRow + 1) as SolstisRow, column: (leftCol + 1) as SolstisColumn },
      ];
      if (cells.every((c) => isValidPanoramaPosition(c.row, c.column))) {
        out.push({ key: squareKey(topRow, leftCol), cells });
      }
    }
  }
  return out;
}

export const SOLSTIS_VALID_SQUARES = allValidSquares();

export function landMatchesDisplay(played: SolstisLandTileId, faceUp: SolstisLandTileId): boolean {
  const a = parseLandTileId(played);
  const b = parseLandTileId(faceUp);
  if (!a || !b) return false;
  return a.column === b.column || a.row === b.row;
}
