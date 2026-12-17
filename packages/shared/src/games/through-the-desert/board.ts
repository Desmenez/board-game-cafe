/**
 * Through the Desert — printed Allplay 2024 board grids (flat-top offset).
 * Built ONLY from the explicit `grid.boardHexes` cell lists (irregular edges).
 *
 * Standard map: board-day (Mountain). Night data is retained for a future variant.
 *
 * Feature cells (oasis / waterhole / mountain / 2–3p shade) come from
 * `board-features.ts` — swap that file when Assets corrects coordinates.
 */

import {
  TTD_BOARD_DAY_FEATURES,
  TTD_BOARD_NIGHT_FEATURES,
  type TtdBoardFeatures,
  type TtdFeatureCoord,
} from './board-features.js';
import type { TtdBoardSide, TtdHexStatic, TtdTerrain } from './types.js';

export type TtdOffsetParity = 'even' | 'odd';

export interface TtdBoardMetrics {
  imageWidth: number;
  imageHeight: number;
  columnSpacing: number;
  rowSpacing: number;
  latticeOriginX: number;
  latticeOriginY: number;
  /** Columns with this parity are shifted down by half a row. */
  shiftedParity: TtdOffsetParity;
  hexWidth: number;
  hexHeight: number;
}

export interface TtdBoardDef extends TtdBoardMetrics {
  side: TtdBoardSide;
  hexes: readonly TtdHexStatic[];
  /**
   * Hex ids in the 2–3p shaded zone (excluded when `smallMap` is on).
   * Empty until Assets adds the mask to the grid data.
   */
  smallMapExcluded: readonly number[];
}

/** even-q flat-top neighbor deltas: [evenCol | oddCol][dir] = [dCol, dRow] */
const EVEN_Q_DIRS: readonly (readonly (readonly [number, number])[])[] = [
  [
    [1, 0],
    [1, -1],
    [0, -1],
    [-1, -1],
    [-1, 0],
    [0, 1],
  ],
  [
    [1, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
    [-1, 1],
    [0, 1],
  ],
];

/** odd-q flat-top neighbor deltas */
const ODD_Q_DIRS: readonly (readonly (readonly [number, number])[])[] = [
  [
    [1, 0],
    [0, -1],
    [-1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
  ],
  [
    [1, -1],
    [0, -1],
    [-1, -1],
    [-1, 0],
    [0, 1],
    [1, 0],
  ],
];

const DAY_HEXES: readonly TtdHexStatic[] = [
  { id: 0, col: 0, row: 3, q: 0, r: 3, terrain: 'desert' },
  { id: 1, col: 0, row: 4, q: 0, r: 4, terrain: 'desert' },
  { id: 2, col: 0, row: 5, q: 0, r: 5, terrain: 'desert' },
  { id: 3, col: 0, row: 6, q: 0, r: 6, terrain: 'water_hole' },
  { id: 4, col: 0, row: 7, q: 0, r: 7, terrain: 'desert' },
  { id: 5, col: 0, row: 8, q: 0, r: 8, terrain: 'desert' },
  { id: 6, col: 0, row: 9, q: 0, r: 9, terrain: 'desert' },
  { id: 7, col: 1, row: 2, q: 1, r: 1, terrain: 'desert' },
  { id: 8, col: 1, row: 3, q: 1, r: 2, terrain: 'desert' },
  { id: 9, col: 1, row: 4, q: 1, r: 3, terrain: 'water_hole' },
  { id: 10, col: 1, row: 5, q: 1, r: 4, terrain: 'desert' },
  { id: 11, col: 1, row: 6, q: 1, r: 5, terrain: 'desert' },
  { id: 12, col: 1, row: 7, q: 1, r: 6, terrain: 'desert' },
  { id: 13, col: 1, row: 8, q: 1, r: 7, terrain: 'oasis_pool' },
  { id: 14, col: 1, row: 9, q: 1, r: 8, terrain: 'desert' },
  { id: 15, col: 1, row: 10, q: 1, r: 9, terrain: 'water_hole' },
  { id: 16, col: 1, row: 11, q: 1, r: 10, terrain: 'desert' },
  { id: 17, col: 2, row: 1, q: 2, r: 0, terrain: 'desert' },
  { id: 18, col: 2, row: 2, q: 2, r: 1, terrain: 'desert' },
  { id: 19, col: 2, row: 3, q: 2, r: 2, terrain: 'desert' },
  { id: 20, col: 2, row: 4, q: 2, r: 3, terrain: 'desert' },
  { id: 21, col: 2, row: 5, q: 2, r: 4, terrain: 'water_hole' },
  { id: 22, col: 2, row: 6, q: 2, r: 5, terrain: 'desert' },
  { id: 23, col: 2, row: 7, q: 2, r: 6, terrain: 'desert' },
  { id: 24, col: 2, row: 8, q: 2, r: 7, terrain: 'desert' },
  { id: 25, col: 2, row: 9, q: 2, r: 8, terrain: 'desert' },
  { id: 26, col: 2, row: 10, q: 2, r: 9, terrain: 'desert' },
  { id: 27, col: 2, row: 11, q: 2, r: 10, terrain: 'desert' },
  { id: 28, col: 3, row: 1, q: 3, r: -1, terrain: 'water_hole' },
  { id: 29, col: 3, row: 2, q: 3, r: 0, terrain: 'desert' },
  { id: 30, col: 3, row: 3, q: 3, r: 1, terrain: 'oasis_pool' },
  { id: 31, col: 3, row: 4, q: 3, r: 2, terrain: 'desert' },
  { id: 32, col: 3, row: 5, q: 3, r: 3, terrain: 'desert' },
  { id: 33, col: 3, row: 6, q: 3, r: 4, terrain: 'desert' },
  { id: 34, col: 3, row: 7, q: 3, r: 5, terrain: 'desert' },
  { id: 35, col: 3, row: 8, q: 3, r: 6, terrain: 'desert' },
  { id: 36, col: 3, row: 9, q: 3, r: 7, terrain: 'water_hole' },
  { id: 37, col: 3, row: 10, q: 3, r: 8, terrain: 'desert' },
  { id: 38, col: 3, row: 11, q: 3, r: 9, terrain: 'desert' },
  { id: 39, col: 3, row: 12, q: 3, r: 10, terrain: 'desert' },
  { id: 40, col: 4, row: 1, q: 4, r: -1, terrain: 'desert' },
  { id: 41, col: 4, row: 2, q: 4, r: 0, terrain: 'desert' },
  { id: 42, col: 4, row: 3, q: 4, r: 1, terrain: 'desert' },
  { id: 43, col: 4, row: 4, q: 4, r: 2, terrain: 'desert' },
  { id: 44, col: 4, row: 5, q: 4, r: 3, terrain: 'desert' },
  { id: 45, col: 4, row: 6, q: 4, r: 4, terrain: 'water_hole' },
  { id: 46, col: 4, row: 7, q: 4, r: 5, terrain: 'desert' },
  { id: 47, col: 4, row: 8, q: 4, r: 6, terrain: 'desert' },
  { id: 48, col: 4, row: 9, q: 4, r: 7, terrain: 'desert' },
  { id: 49, col: 4, row: 10, q: 4, r: 8, terrain: 'water_hole' },
  { id: 50, col: 4, row: 11, q: 4, r: 9, terrain: 'desert' },
  { id: 51, col: 4, row: 12, q: 4, r: 10, terrain: 'water_hole' },
  { id: 52, col: 5, row: 1, q: 5, r: -2, terrain: 'desert' },
  { id: 53, col: 5, row: 2, q: 5, r: -1, terrain: 'desert' },
  { id: 54, col: 5, row: 3, q: 5, r: 0, terrain: 'water_hole' },
  { id: 55, col: 5, row: 4, q: 5, r: 1, terrain: 'desert' },
  { id: 56, col: 5, row: 5, q: 5, r: 2, terrain: 'water_hole' },
  { id: 57, col: 5, row: 6, q: 5, r: 3, terrain: 'desert' },
  { id: 58, col: 5, row: 7, q: 5, r: 4, terrain: 'mountain' },
  { id: 59, col: 5, row: 8, q: 5, r: 5, terrain: 'desert' },
  { id: 60, col: 5, row: 9, q: 5, r: 6, terrain: 'desert' },
  { id: 61, col: 5, row: 10, q: 5, r: 7, terrain: 'desert' },
  { id: 62, col: 5, row: 11, q: 5, r: 8, terrain: 'desert' },
  { id: 63, col: 5, row: 12, q: 5, r: 9, terrain: 'desert' },
  { id: 64, col: 5, row: 13, q: 5, r: 10, terrain: 'desert' },
  { id: 65, col: 6, row: 1, q: 6, r: -2, terrain: 'desert' },
  { id: 66, col: 6, row: 2, q: 6, r: -1, terrain: 'desert' },
  { id: 67, col: 6, row: 3, q: 6, r: 0, terrain: 'desert' },
  { id: 68, col: 6, row: 4, q: 6, r: 1, terrain: 'desert' },
  { id: 69, col: 6, row: 5, q: 6, r: 2, terrain: 'desert' },
  { id: 70, col: 6, row: 6, q: 6, r: 3, terrain: 'desert' },
  { id: 71, col: 6, row: 7, q: 6, r: 4, terrain: 'mountain' },
  { id: 72, col: 6, row: 8, q: 6, r: 5, terrain: 'mountain' },
  { id: 73, col: 6, row: 9, q: 6, r: 6, terrain: 'water_hole' },
  { id: 74, col: 6, row: 10, q: 6, r: 7, terrain: 'desert' },
  { id: 75, col: 6, row: 11, q: 6, r: 8, terrain: 'desert' },
  { id: 76, col: 6, row: 12, q: 6, r: 9, terrain: 'water_hole' },
  { id: 77, col: 6, row: 13, q: 6, r: 10, terrain: 'desert' },
  { id: 78, col: 7, row: 1, q: 7, r: -3, terrain: 'desert' },
  { id: 79, col: 7, row: 2, q: 7, r: -2, terrain: 'water_hole' },
  { id: 80, col: 7, row: 3, q: 7, r: -1, terrain: 'desert' },
  { id: 81, col: 7, row: 4, q: 7, r: 0, terrain: 'water_hole' },
  { id: 82, col: 7, row: 5, q: 7, r: 1, terrain: 'desert' },
  { id: 83, col: 7, row: 6, q: 7, r: 2, terrain: 'desert' },
  { id: 84, col: 7, row: 7, q: 7, r: 3, terrain: 'desert' },
  { id: 85, col: 7, row: 8, q: 7, r: 4, terrain: 'mountain' },
  { id: 86, col: 7, row: 9, q: 7, r: 5, terrain: 'desert' },
  { id: 87, col: 7, row: 10, q: 7, r: 6, terrain: 'desert' },
  { id: 88, col: 7, row: 11, q: 7, r: 7, terrain: 'oasis_pool' },
  { id: 89, col: 7, row: 12, q: 7, r: 8, terrain: 'desert' },
  { id: 90, col: 7, row: 13, q: 7, r: 9, terrain: 'desert' },
  { id: 91, col: 8, row: 1, q: 8, r: -3, terrain: 'desert' },
  { id: 92, col: 8, row: 2, q: 8, r: -2, terrain: 'desert' },
  { id: 93, col: 8, row: 3, q: 8, r: -1, terrain: 'desert' },
  { id: 94, col: 8, row: 4, q: 8, r: 0, terrain: 'desert' },
  { id: 95, col: 8, row: 5, q: 8, r: 1, terrain: 'water_hole' },
  { id: 96, col: 8, row: 6, q: 8, r: 2, terrain: 'desert' },
  { id: 97, col: 8, row: 7, q: 8, r: 3, terrain: 'desert' },
  { id: 98, col: 8, row: 8, q: 8, r: 4, terrain: 'mountain' },
  { id: 99, col: 8, row: 9, q: 8, r: 5, terrain: 'desert' },
  { id: 100, col: 8, row: 10, q: 8, r: 6, terrain: 'desert' },
  { id: 101, col: 8, row: 11, q: 8, r: 7, terrain: 'desert' },
  { id: 102, col: 8, row: 12, q: 8, r: 8, terrain: 'desert' },
  { id: 103, col: 8, row: 13, q: 8, r: 9, terrain: 'desert' },
  { id: 104, col: 9, row: 2, q: 9, r: -3, terrain: 'desert' },
  { id: 105, col: 9, row: 3, q: 9, r: -2, terrain: 'oasis_pool' },
  { id: 106, col: 9, row: 4, q: 9, r: -1, terrain: 'desert' },
  { id: 107, col: 9, row: 5, q: 9, r: 0, terrain: 'desert' },
  { id: 108, col: 9, row: 6, q: 9, r: 1, terrain: 'desert' },
  { id: 109, col: 9, row: 7, q: 9, r: 2, terrain: 'desert' },
  { id: 110, col: 9, row: 8, q: 9, r: 3, terrain: 'mountain' },
  { id: 111, col: 9, row: 9, q: 9, r: 4, terrain: 'water_hole' },
  { id: 112, col: 9, row: 10, q: 9, r: 5, terrain: 'desert' },
  { id: 113, col: 9, row: 11, q: 9, r: 6, terrain: 'water_hole' },
  { id: 114, col: 9, row: 12, q: 9, r: 7, terrain: 'desert' },
  { id: 115, col: 9, row: 13, q: 9, r: 8, terrain: 'desert' },
  { id: 116, col: 10, row: 2, q: 10, r: -3, terrain: 'desert' },
  { id: 117, col: 10, row: 3, q: 10, r: -2, terrain: 'desert' },
  { id: 118, col: 10, row: 4, q: 10, r: -1, terrain: 'desert' },
  { id: 119, col: 10, row: 5, q: 10, r: 0, terrain: 'desert' },
  { id: 120, col: 10, row: 6, q: 10, r: 1, terrain: 'desert' },
  { id: 121, col: 10, row: 7, q: 10, r: 2, terrain: 'desert' },
  { id: 122, col: 10, row: 8, q: 10, r: 3, terrain: 'desert' },
  { id: 123, col: 10, row: 9, q: 10, r: 4, terrain: 'desert' },
  { id: 124, col: 10, row: 10, q: 10, r: 5, terrain: 'desert' },
  { id: 125, col: 10, row: 11, q: 10, r: 6, terrain: 'desert' },
  { id: 126, col: 10, row: 12, q: 10, r: 7, terrain: 'water_hole' },
  { id: 127, col: 11, row: 2, q: 11, r: -4, terrain: 'water_hole' },
  { id: 128, col: 11, row: 3, q: 11, r: -3, terrain: 'desert' },
  { id: 129, col: 11, row: 4, q: 11, r: -2, terrain: 'water_hole' },
  { id: 130, col: 11, row: 5, q: 11, r: -1, terrain: 'desert' },
  { id: 131, col: 11, row: 6, q: 11, r: 0, terrain: 'water_hole' },
  { id: 132, col: 11, row: 7, q: 11, r: 1, terrain: 'desert' },
  { id: 133, col: 11, row: 8, q: 11, r: 2, terrain: 'desert' },
  { id: 134, col: 11, row: 9, q: 11, r: 3, terrain: 'water_hole' },
  { id: 135, col: 11, row: 10, q: 11, r: 4, terrain: 'desert' },
  { id: 136, col: 11, row: 11, q: 11, r: 5, terrain: 'desert' },
  { id: 137, col: 11, row: 12, q: 11, r: 6, terrain: 'desert' },
  { id: 138, col: 12, row: 1, q: 12, r: -5, terrain: 'desert' },
  { id: 139, col: 12, row: 2, q: 12, r: -4, terrain: 'desert' },
  { id: 140, col: 12, row: 3, q: 12, r: -3, terrain: 'desert' },
  { id: 141, col: 12, row: 4, q: 12, r: -2, terrain: 'desert' },
  { id: 142, col: 12, row: 5, q: 12, r: -1, terrain: 'desert' },
  { id: 143, col: 12, row: 6, q: 12, r: 0, terrain: 'desert' },
  { id: 144, col: 12, row: 7, q: 12, r: 1, terrain: 'oasis_pool' },
  { id: 145, col: 12, row: 8, q: 12, r: 2, terrain: 'desert' },
  { id: 146, col: 12, row: 9, q: 12, r: 3, terrain: 'desert' },
  { id: 147, col: 12, row: 10, q: 12, r: 4, terrain: 'water_hole' },
  { id: 148, col: 12, row: 11, q: 12, r: 5, terrain: 'desert' },
  { id: 149, col: 12, row: 12, q: 12, r: 6, terrain: 'desert' },
  { id: 150, col: 13, row: 1, q: 13, r: -6, terrain: 'desert' },
  { id: 151, col: 13, row: 2, q: 13, r: -5, terrain: 'desert' },
  { id: 152, col: 13, row: 3, q: 13, r: -4, terrain: 'desert' },
  { id: 153, col: 13, row: 4, q: 13, r: -3, terrain: 'desert' },
  { id: 154, col: 13, row: 5, q: 13, r: -2, terrain: 'water_hole' },
  { id: 155, col: 13, row: 6, q: 13, r: -1, terrain: 'desert' },
  { id: 156, col: 13, row: 7, q: 13, r: 0, terrain: 'desert' },
  { id: 157, col: 13, row: 8, q: 13, r: 1, terrain: 'desert' },
  { id: 158, col: 13, row: 9, q: 13, r: 2, terrain: 'desert' },
  { id: 159, col: 13, row: 10, q: 13, r: 3, terrain: 'desert' },
  { id: 160, col: 13, row: 11, q: 13, r: 4, terrain: 'desert' },
  { id: 161, col: 13, row: 12, q: 13, r: 5, terrain: 'desert' },
  { id: 162, col: 13, row: 13, q: 13, r: 6, terrain: 'desert' },
  { id: 163, col: 14, row: 0, q: 14, r: -7, terrain: 'desert' },
  { id: 164, col: 14, row: 1, q: 14, r: -6, terrain: 'desert' },
  { id: 165, col: 14, row: 2, q: 14, r: -5, terrain: 'water_hole' },
  { id: 166, col: 14, row: 3, q: 14, r: -4, terrain: 'desert' },
  { id: 167, col: 14, row: 4, q: 14, r: -3, terrain: 'desert' },
  { id: 168, col: 14, row: 5, q: 14, r: -2, terrain: 'desert' },
  { id: 169, col: 14, row: 6, q: 14, r: -1, terrain: 'desert' },
  { id: 170, col: 14, row: 7, q: 14, r: 0, terrain: 'water_hole' },
  { id: 171, col: 14, row: 8, q: 14, r: 1, terrain: 'desert' },
  { id: 172, col: 14, row: 9, q: 14, r: 2, terrain: 'water_hole' },
  { id: 173, col: 14, row: 10, q: 14, r: 3, terrain: 'desert' },
  { id: 174, col: 14, row: 11, q: 14, r: 4, terrain: 'desert' },
  { id: 175, col: 14, row: 12, q: 14, r: 5, terrain: 'water_hole' },
  { id: 176, col: 14, row: 13, q: 14, r: 6, terrain: 'desert' },
  { id: 177, col: 15, row: 1, q: 15, r: -7, terrain: 'desert' },
  { id: 178, col: 15, row: 2, q: 15, r: -6, terrain: 'desert' },
  { id: 179, col: 15, row: 3, q: 15, r: -5, terrain: 'desert' },
  { id: 180, col: 15, row: 4, q: 15, r: -4, terrain: 'desert' },
  { id: 181, col: 15, row: 5, q: 15, r: -3, terrain: 'water_hole' },
  { id: 182, col: 15, row: 6, q: 15, r: -2, terrain: 'desert' },
  { id: 183, col: 15, row: 7, q: 15, r: -1, terrain: 'desert' },
  { id: 184, col: 15, row: 8, q: 15, r: 0, terrain: 'desert' },
  { id: 185, col: 15, row: 9, q: 15, r: 1, terrain: 'desert' },
  { id: 186, col: 15, row: 10, q: 15, r: 2, terrain: 'desert' },
  { id: 187, col: 15, row: 11, q: 15, r: 3, terrain: 'water_hole' },
  { id: 188, col: 15, row: 12, q: 15, r: 4, terrain: 'desert' },
  { id: 189, col: 15, row: 13, q: 15, r: 5, terrain: 'desert' },
  { id: 190, col: 16, row: 1, q: 16, r: -7, terrain: 'water_hole' },
  { id: 191, col: 16, row: 2, q: 16, r: -6, terrain: 'desert' },
  { id: 192, col: 16, row: 3, q: 16, r: -5, terrain: 'oasis_pool' },
  { id: 193, col: 16, row: 4, q: 16, r: -4, terrain: 'desert' },
  { id: 194, col: 16, row: 5, q: 16, r: -3, terrain: 'desert' },
  { id: 195, col: 16, row: 6, q: 16, r: -2, terrain: 'desert' },
  { id: 196, col: 16, row: 7, q: 16, r: -1, terrain: 'water_hole' },
  { id: 197, col: 16, row: 8, q: 16, r: 0, terrain: 'desert' },
  { id: 198, col: 16, row: 9, q: 16, r: 1, terrain: 'desert' },
  { id: 199, col: 16, row: 10, q: 16, r: 2, terrain: 'desert' },
  { id: 200, col: 16, row: 11, q: 16, r: 3, terrain: 'desert' },
  { id: 201, col: 16, row: 12, q: 16, r: 4, terrain: 'desert' },
  { id: 202, col: 16, row: 13, q: 16, r: 5, terrain: 'desert' },
  { id: 203, col: 17, row: 1, q: 17, r: -8, terrain: 'desert' },
  { id: 204, col: 17, row: 2, q: 17, r: -7, terrain: 'desert' },
  { id: 205, col: 17, row: 3, q: 17, r: -6, terrain: 'desert' },
  { id: 206, col: 17, row: 4, q: 17, r: -5, terrain: 'desert' },
  { id: 207, col: 17, row: 5, q: 17, r: -4, terrain: 'desert' },
  { id: 208, col: 17, row: 6, q: 17, r: -3, terrain: 'water_hole' },
  { id: 209, col: 17, row: 7, q: 17, r: -2, terrain: 'desert' },
  { id: 210, col: 17, row: 8, q: 17, r: -1, terrain: 'desert' },
  { id: 211, col: 17, row: 9, q: 17, r: 0, terrain: 'water_hole' },
  { id: 212, col: 17, row: 10, q: 17, r: 1, terrain: 'desert' },
  { id: 213, col: 17, row: 11, q: 17, r: 2, terrain: 'oasis_pool' },
  { id: 214, col: 17, row: 12, q: 17, r: 3, terrain: 'desert' },
  { id: 215, col: 17, row: 13, q: 17, r: 4, terrain: 'water_hole' },
  { id: 216, col: 18, row: 1, q: 18, r: -8, terrain: 'water_hole' },
  { id: 217, col: 18, row: 2, q: 18, r: -7, terrain: 'desert' },
  { id: 218, col: 18, row: 3, q: 18, r: -6, terrain: 'desert' },
  { id: 219, col: 18, row: 4, q: 18, r: -5, terrain: 'water_hole' },
  { id: 220, col: 18, row: 5, q: 18, r: -4, terrain: 'desert' },
  { id: 221, col: 18, row: 6, q: 18, r: -3, terrain: 'desert' },
  { id: 222, col: 18, row: 7, q: 18, r: -2, terrain: 'desert' },
  { id: 223, col: 18, row: 8, q: 18, r: -1, terrain: 'desert' },
  { id: 224, col: 18, row: 9, q: 18, r: 0, terrain: 'desert' },
  { id: 225, col: 18, row: 10, q: 18, r: 1, terrain: 'desert' },
  { id: 226, col: 18, row: 11, q: 18, r: 2, terrain: 'desert' },
  { id: 227, col: 18, row: 12, q: 18, r: 3, terrain: 'desert' },
  { id: 228, col: 18, row: 13, q: 18, r: 4, terrain: 'desert' },
  { id: 229, col: 19, row: 2, q: 19, r: -8, terrain: 'desert' },
  { id: 230, col: 19, row: 3, q: 19, r: -7, terrain: 'desert' },
  { id: 231, col: 19, row: 4, q: 19, r: -6, terrain: 'desert' },
  { id: 232, col: 19, row: 5, q: 19, r: -5, terrain: 'desert' },
  { id: 233, col: 19, row: 6, q: 19, r: -4, terrain: 'desert' },
  { id: 234, col: 19, row: 7, q: 19, r: -3, terrain: 'water_hole' },
  { id: 235, col: 19, row: 8, q: 19, r: -2, terrain: 'desert' },
  { id: 236, col: 19, row: 9, q: 19, r: -1, terrain: 'water_hole' },
  { id: 237, col: 19, row: 10, q: 19, r: 0, terrain: 'desert' },
  { id: 238, col: 19, row: 11, q: 19, r: 1, terrain: 'desert' },
  { id: 239, col: 19, row: 12, q: 19, r: 2, terrain: 'desert' },
  { id: 240, col: 19, row: 13, q: 19, r: 3, terrain: 'water_hole' },
  { id: 241, col: 20, row: 2, q: 20, r: -8, terrain: 'desert' },
  { id: 242, col: 20, row: 3, q: 20, r: -7, terrain: 'water_hole' },
  { id: 243, col: 20, row: 4, q: 20, r: -6, terrain: 'desert' },
  { id: 244, col: 20, row: 5, q: 20, r: -5, terrain: 'desert' },
  { id: 245, col: 20, row: 6, q: 20, r: -4, terrain: 'desert' },
  { id: 246, col: 20, row: 7, q: 20, r: -3, terrain: 'desert' },
  { id: 247, col: 20, row: 8, q: 20, r: -2, terrain: 'desert' },
  { id: 248, col: 20, row: 9, q: 20, r: -1, terrain: 'desert' },
  { id: 249, col: 20, row: 10, q: 20, r: 0, terrain: 'water_hole' },
  { id: 250, col: 20, row: 11, q: 20, r: 1, terrain: 'desert' },
  { id: 251, col: 20, row: 12, q: 20, r: 2, terrain: 'desert' },
];

const NIGHT_HEXES: readonly TtdHexStatic[] = [
  { id: 0, col: 0, row: 1, q: 0, r: 1, terrain: 'desert' },
  { id: 1, col: 0, row: 2, q: 0, r: 2, terrain: 'desert' },
  { id: 2, col: 0, row: 3, q: 0, r: 3, terrain: 'desert' },
  { id: 3, col: 0, row: 4, q: 0, r: 4, terrain: 'desert' },
  { id: 4, col: 0, row: 5, q: 0, r: 5, terrain: 'desert' },
  { id: 5, col: 0, row: 6, q: 0, r: 6, terrain: 'desert' },
  { id: 6, col: 0, row: 7, q: 0, r: 7, terrain: 'desert' },
  { id: 7, col: 0, row: 8, q: 0, r: 8, terrain: 'desert' },
  { id: 8, col: 0, row: 9, q: 0, r: 9, terrain: 'desert' },
  { id: 9, col: 0, row: 10, q: 0, r: 10, terrain: 'desert' },
  { id: 10, col: 0, row: 11, q: 0, r: 11, terrain: 'desert' },
  { id: 11, col: 1, row: 0, q: 1, r: 0, terrain: 'desert' },
  { id: 12, col: 1, row: 1, q: 1, r: 1, terrain: 'water_hole' },
  { id: 13, col: 1, row: 2, q: 1, r: 2, terrain: 'desert' },
  { id: 14, col: 1, row: 3, q: 1, r: 3, terrain: 'water_hole' },
  { id: 15, col: 1, row: 4, q: 1, r: 4, terrain: 'desert' },
  { id: 16, col: 1, row: 5, q: 1, r: 5, terrain: 'water_hole' },
  { id: 17, col: 1, row: 6, q: 1, r: 6, terrain: 'desert' },
  { id: 18, col: 1, row: 7, q: 1, r: 7, terrain: 'oasis_pool' },
  { id: 19, col: 1, row: 8, q: 1, r: 8, terrain: 'desert' },
  { id: 20, col: 1, row: 9, q: 1, r: 9, terrain: 'desert' },
  { id: 21, col: 1, row: 10, q: 1, r: 10, terrain: 'water_hole' },
  { id: 22, col: 1, row: 11, q: 1, r: 11, terrain: 'desert' },
  { id: 23, col: 2, row: 0, q: 2, r: -1, terrain: 'desert' },
  { id: 24, col: 2, row: 1, q: 2, r: 0, terrain: 'desert' },
  { id: 25, col: 2, row: 2, q: 2, r: 1, terrain: 'desert' },
  { id: 26, col: 2, row: 3, q: 2, r: 2, terrain: 'desert' },
  { id: 27, col: 2, row: 4, q: 2, r: 3, terrain: 'desert' },
  { id: 28, col: 2, row: 5, q: 2, r: 4, terrain: 'desert' },
  { id: 29, col: 2, row: 6, q: 2, r: 5, terrain: 'desert' },
  { id: 30, col: 2, row: 7, q: 2, r: 6, terrain: 'desert' },
  { id: 31, col: 2, row: 8, q: 2, r: 7, terrain: 'desert' },
  { id: 32, col: 2, row: 9, q: 2, r: 8, terrain: 'water_hole' },
  { id: 33, col: 2, row: 10, q: 2, r: 9, terrain: 'desert' },
  { id: 34, col: 2, row: 11, q: 2, r: 10, terrain: 'desert' },
  { id: 35, col: 2, row: 12, q: 2, r: 11, terrain: 'desert' },
  { id: 36, col: 3, row: 0, q: 3, r: -1, terrain: 'water_hole' },
  { id: 37, col: 3, row: 1, q: 3, r: 0, terrain: 'desert' },
  { id: 38, col: 3, row: 2, q: 3, r: 1, terrain: 'oasis_pool' },
  { id: 39, col: 3, row: 3, q: 3, r: 2, terrain: 'desert' },
  { id: 40, col: 3, row: 4, q: 3, r: 3, terrain: 'desert' },
  { id: 41, col: 3, row: 5, q: 3, r: 4, terrain: 'desert' },
  { id: 42, col: 3, row: 6, q: 3, r: 5, terrain: 'water_hole' },
  { id: 43, col: 3, row: 7, q: 3, r: 6, terrain: 'desert' },
  { id: 44, col: 3, row: 8, q: 3, r: 7, terrain: 'desert' },
  { id: 45, col: 3, row: 9, q: 3, r: 8, terrain: 'desert' },
  { id: 46, col: 3, row: 10, q: 3, r: 9, terrain: 'desert' },
  { id: 47, col: 3, row: 11, q: 3, r: 10, terrain: 'desert' },
  { id: 48, col: 3, row: 12, q: 3, r: 11, terrain: 'desert' },
  { id: 49, col: 4, row: 0, q: 4, r: -2, terrain: 'desert' },
  { id: 50, col: 4, row: 1, q: 4, r: -1, terrain: 'desert' },
  { id: 51, col: 4, row: 2, q: 4, r: 0, terrain: 'desert' },
  { id: 52, col: 4, row: 3, q: 4, r: 1, terrain: 'desert' },
  { id: 53, col: 4, row: 4, q: 4, r: 2, terrain: 'desert' },
  { id: 54, col: 4, row: 5, q: 4, r: 3, terrain: 'water_hole' },
  { id: 55, col: 4, row: 6, q: 4, r: 4, terrain: 'desert' },
  { id: 56, col: 4, row: 7, q: 4, r: 5, terrain: 'desert' },
  { id: 57, col: 4, row: 8, q: 4, r: 6, terrain: 'water_hole' },
  { id: 58, col: 4, row: 9, q: 4, r: 7, terrain: 'desert' },
  { id: 59, col: 4, row: 10, q: 4, r: 8, terrain: 'water_hole' },
  { id: 60, col: 4, row: 11, q: 4, r: 9, terrain: 'desert' },
  { id: 61, col: 4, row: 12, q: 4, r: 10, terrain: 'water_hole' },
  { id: 62, col: 5, row: 0, q: 5, r: -2, terrain: 'desert' },
  { id: 63, col: 5, row: 1, q: 5, r: -1, terrain: 'water_hole' },
  { id: 64, col: 5, row: 2, q: 5, r: 0, terrain: 'desert' },
  { id: 65, col: 5, row: 3, q: 5, r: 1, terrain: 'desert' },
  { id: 66, col: 5, row: 4, q: 5, r: 2, terrain: 'desert' },
  { id: 67, col: 5, row: 5, q: 5, r: 3, terrain: 'desert' },
  { id: 68, col: 5, row: 6, q: 5, r: 4, terrain: 'water_hole' },
  { id: 69, col: 5, row: 7, q: 5, r: 5, terrain: 'desert' },
  { id: 70, col: 5, row: 8, q: 5, r: 6, terrain: 'desert' },
  { id: 71, col: 5, row: 9, q: 5, r: 7, terrain: 'desert' },
  { id: 72, col: 5, row: 10, q: 5, r: 8, terrain: 'desert' },
  { id: 73, col: 5, row: 11, q: 5, r: 9, terrain: 'desert' },
  { id: 74, col: 5, row: 12, q: 5, r: 10, terrain: 'desert' },
  { id: 75, col: 6, row: 1, q: 6, r: -2, terrain: 'desert' },
  { id: 76, col: 6, row: 2, q: 6, r: -1, terrain: 'desert' },
  { id: 77, col: 6, row: 3, q: 6, r: 0, terrain: 'water_hole' },
  { id: 78, col: 6, row: 4, q: 6, r: 1, terrain: 'desert' },
  { id: 79, col: 6, row: 5, q: 6, r: 2, terrain: 'water_hole' },
  { id: 80, col: 6, row: 6, q: 6, r: 3, terrain: 'desert' },
  { id: 81, col: 6, row: 7, q: 6, r: 4, terrain: 'water_hole' },
  { id: 82, col: 6, row: 8, q: 6, r: 5, terrain: 'desert' },
  { id: 83, col: 6, row: 9, q: 6, r: 6, terrain: 'desert' },
  { id: 84, col: 6, row: 10, q: 6, r: 7, terrain: 'desert' },
  { id: 85, col: 6, row: 11, q: 6, r: 8, terrain: 'oasis_pool' },
  { id: 86, col: 6, row: 12, q: 6, r: 9, terrain: 'desert' },
  { id: 87, col: 7, row: 1, q: 7, r: -2, terrain: 'desert' },
  { id: 88, col: 7, row: 2, q: 7, r: -1, terrain: 'desert' },
  { id: 89, col: 7, row: 3, q: 7, r: 0, terrain: 'desert' },
  { id: 90, col: 7, row: 4, q: 7, r: 1, terrain: 'desert' },
  { id: 91, col: 7, row: 5, q: 7, r: 2, terrain: 'desert' },
  { id: 92, col: 7, row: 6, q: 7, r: 3, terrain: 'desert' },
  { id: 93, col: 7, row: 7, q: 7, r: 4, terrain: 'desert' },
  { id: 94, col: 7, row: 8, q: 7, r: 5, terrain: 'desert' },
  { id: 95, col: 7, row: 9, q: 7, r: 6, terrain: 'desert' },
  { id: 96, col: 7, row: 10, q: 7, r: 7, terrain: 'desert' },
  { id: 97, col: 7, row: 11, q: 7, r: 8, terrain: 'desert' },
  { id: 98, col: 7, row: 12, q: 7, r: 9, terrain: 'desert' },
  { id: 99, col: 8, row: 3, q: 8, r: -1, terrain: 'desert' },
  { id: 100, col: 8, row: 4, q: 8, r: 0, terrain: 'water_hole' },
  { id: 101, col: 8, row: 5, q: 8, r: 1, terrain: 'desert' },
  { id: 102, col: 8, row: 6, q: 8, r: 2, terrain: 'desert' },
  { id: 103, col: 8, row: 7, q: 8, r: 3, terrain: 'desert' },
  { id: 104, col: 8, row: 8, q: 8, r: 4, terrain: 'water_hole' },
  { id: 105, col: 8, row: 9, q: 8, r: 5, terrain: 'desert' },
  { id: 106, col: 8, row: 10, q: 8, r: 6, terrain: 'desert' },
  { id: 107, col: 8, row: 11, q: 8, r: 7, terrain: 'desert' },
  { id: 108, col: 8, row: 12, q: 8, r: 8, terrain: 'water_hole' },
  { id: 109, col: 9, row: 3, q: 9, r: -1, terrain: 'desert' },
  { id: 110, col: 9, row: 4, q: 9, r: 0, terrain: 'desert' },
  { id: 111, col: 9, row: 5, q: 9, r: 1, terrain: 'oasis_pool' },
  { id: 112, col: 9, row: 6, q: 9, r: 2, terrain: 'desert' },
  { id: 113, col: 9, row: 7, q: 9, r: 3, terrain: 'desert' },
  { id: 114, col: 9, row: 8, q: 9, r: 4, terrain: 'desert' },
  { id: 115, col: 9, row: 9, q: 9, r: 5, terrain: 'water_hole' },
  { id: 116, col: 9, row: 10, q: 9, r: 6, terrain: 'desert' },
  { id: 117, col: 9, row: 11, q: 9, r: 7, terrain: 'desert' },
  { id: 118, col: 9, row: 12, q: 9, r: 8, terrain: 'desert' },
  { id: 119, col: 10, row: 4, q: 10, r: -1, terrain: 'desert' },
  { id: 120, col: 10, row: 5, q: 10, r: 0, terrain: 'desert' },
  { id: 121, col: 10, row: 6, q: 10, r: 1, terrain: 'desert' },
  { id: 122, col: 10, row: 7, q: 10, r: 2, terrain: 'desert' },
  { id: 123, col: 10, row: 8, q: 10, r: 3, terrain: 'desert' },
  { id: 124, col: 10, row: 9, q: 10, r: 4, terrain: 'desert' },
  { id: 125, col: 10, row: 10, q: 10, r: 5, terrain: 'desert' },
  { id: 126, col: 10, row: 11, q: 10, r: 6, terrain: 'desert' },
  { id: 127, col: 10, row: 12, q: 10, r: 7, terrain: 'desert' },
  { id: 128, col: 11, row: 3, q: 11, r: -2, terrain: 'desert' },
  { id: 129, col: 11, row: 4, q: 11, r: -1, terrain: 'water_hole' },
  { id: 130, col: 11, row: 5, q: 11, r: 0, terrain: 'desert' },
  { id: 131, col: 11, row: 6, q: 11, r: 1, terrain: 'water_hole' },
  { id: 132, col: 11, row: 7, q: 11, r: 2, terrain: 'desert' },
  { id: 133, col: 11, row: 8, q: 11, r: 3, terrain: 'water_hole' },
  { id: 134, col: 11, row: 9, q: 11, r: 4, terrain: 'desert' },
  { id: 135, col: 11, row: 10, q: 11, r: 5, terrain: 'desert' },
  { id: 136, col: 11, row: 11, q: 11, r: 6, terrain: 'desert' },
  { id: 137, col: 11, row: 12, q: 11, r: 7, terrain: 'desert' },
  { id: 138, col: 12, row: 3, q: 12, r: -3, terrain: 'desert' },
  { id: 139, col: 12, row: 4, q: 12, r: -2, terrain: 'desert' },
  { id: 140, col: 12, row: 5, q: 12, r: -1, terrain: 'desert' },
  { id: 141, col: 12, row: 6, q: 12, r: 0, terrain: 'desert' },
  { id: 142, col: 12, row: 7, q: 12, r: 1, terrain: 'desert' },
  { id: 143, col: 12, row: 8, q: 12, r: 2, terrain: 'desert' },
  { id: 144, col: 12, row: 9, q: 12, r: 3, terrain: 'desert' },
  { id: 145, col: 12, row: 10, q: 12, r: 4, terrain: 'oasis_pool' },
  { id: 146, col: 12, row: 11, q: 12, r: 5, terrain: 'desert' },
  { id: 147, col: 12, row: 12, q: 12, r: 6, terrain: 'desert' },
  { id: 148, col: 13, row: 1, q: 13, r: -5, terrain: 'desert' },
  { id: 149, col: 13, row: 2, q: 13, r: -4, terrain: 'desert' },
  { id: 150, col: 13, row: 3, q: 13, r: -3, terrain: 'desert' },
  { id: 151, col: 13, row: 4, q: 13, r: -2, terrain: 'desert' },
  { id: 152, col: 13, row: 5, q: 13, r: -1, terrain: 'water_hole' },
  { id: 153, col: 13, row: 6, q: 13, r: 0, terrain: 'desert' },
  { id: 154, col: 13, row: 7, q: 13, r: 1, terrain: 'desert' },
  { id: 155, col: 13, row: 8, q: 13, r: 2, terrain: 'desert' },
  { id: 156, col: 13, row: 9, q: 13, r: 3, terrain: 'desert' },
  { id: 157, col: 13, row: 10, q: 13, r: 4, terrain: 'desert' },
  { id: 158, col: 13, row: 11, q: 13, r: 5, terrain: 'water_hole' },
  { id: 159, col: 13, row: 12, q: 13, r: 6, terrain: 'desert' },
  { id: 160, col: 14, row: 1, q: 14, r: -6, terrain: 'desert' },
  { id: 161, col: 14, row: 2, q: 14, r: -5, terrain: 'desert' },
  { id: 162, col: 14, row: 3, q: 14, r: -4, terrain: 'desert' },
  { id: 163, col: 14, row: 4, q: 14, r: -3, terrain: 'desert' },
  { id: 164, col: 14, row: 5, q: 14, r: -2, terrain: 'desert' },
  { id: 165, col: 14, row: 6, q: 14, r: -1, terrain: 'desert' },
  { id: 166, col: 14, row: 7, q: 14, r: 0, terrain: 'desert' },
  { id: 167, col: 14, row: 8, q: 14, r: 1, terrain: 'water_hole' },
  { id: 168, col: 14, row: 9, q: 14, r: 2, terrain: 'desert' },
  { id: 169, col: 14, row: 10, q: 14, r: 3, terrain: 'desert' },
  { id: 170, col: 14, row: 11, q: 14, r: 4, terrain: 'desert' },
  { id: 171, col: 14, row: 12, q: 14, r: 5, terrain: 'desert' },
  { id: 172, col: 15, row: 0, q: 15, r: -7, terrain: 'desert' },
  { id: 173, col: 15, row: 1, q: 15, r: -6, terrain: 'water_hole' },
  { id: 174, col: 15, row: 2, q: 15, r: -5, terrain: 'desert' },
  { id: 175, col: 15, row: 3, q: 15, r: -4, terrain: 'oasis_pool' },
  { id: 176, col: 15, row: 4, q: 15, r: -3, terrain: 'desert' },
  { id: 177, col: 15, row: 5, q: 15, r: -2, terrain: 'water_hole' },
  { id: 178, col: 15, row: 6, q: 15, r: -1, terrain: 'desert' },
  { id: 179, col: 15, row: 7, q: 15, r: 0, terrain: 'desert' },
  { id: 180, col: 15, row: 8, q: 15, r: 1, terrain: 'desert' },
  { id: 181, col: 15, row: 9, q: 15, r: 2, terrain: 'desert' },
  { id: 182, col: 15, row: 10, q: 15, r: 3, terrain: 'desert' },
  { id: 183, col: 15, row: 11, q: 15, r: 4, terrain: 'desert' },
  { id: 184, col: 15, row: 12, q: 15, r: 5, terrain: 'desert' },
  { id: 185, col: 16, row: 0, q: 16, r: -8, terrain: 'desert' },
  { id: 186, col: 16, row: 1, q: 16, r: -7, terrain: 'desert' },
  { id: 187, col: 16, row: 2, q: 16, r: -6, terrain: 'desert' },
  { id: 188, col: 16, row: 3, q: 16, r: -5, terrain: 'desert' },
  { id: 189, col: 16, row: 4, q: 16, r: -4, terrain: 'desert' },
  { id: 190, col: 16, row: 5, q: 16, r: -3, terrain: 'desert' },
  { id: 191, col: 16, row: 6, q: 16, r: -2, terrain: 'desert' },
  { id: 192, col: 16, row: 7, q: 16, r: -1, terrain: 'desert' },
  { id: 193, col: 16, row: 8, q: 16, r: 0, terrain: 'desert' },
  { id: 194, col: 16, row: 9, q: 16, r: 1, terrain: 'desert' },
  { id: 195, col: 16, row: 10, q: 16, r: 2, terrain: 'desert' },
  { id: 196, col: 16, row: 11, q: 16, r: 3, terrain: 'desert' },
  { id: 197, col: 16, row: 12, q: 16, r: 4, terrain: 'water_hole' },
  { id: 198, col: 17, row: 0, q: 17, r: -8, terrain: 'water_hole' },
  { id: 199, col: 17, row: 1, q: 17, r: -7, terrain: 'desert' },
  { id: 200, col: 17, row: 2, q: 17, r: -6, terrain: 'desert' },
  { id: 201, col: 17, row: 3, q: 17, r: -5, terrain: 'desert' },
  { id: 202, col: 17, row: 4, q: 17, r: -4, terrain: 'desert' },
  { id: 203, col: 17, row: 5, q: 17, r: -3, terrain: 'desert' },
  { id: 204, col: 17, row: 6, q: 17, r: -2, terrain: 'water_hole' },
  { id: 205, col: 17, row: 7, q: 17, r: -1, terrain: 'desert' },
  { id: 206, col: 17, row: 8, q: 17, r: 0, terrain: 'desert' },
  { id: 207, col: 17, row: 9, q: 17, r: 1, terrain: 'desert' },
  { id: 208, col: 17, row: 10, q: 17, r: 2, terrain: 'desert' },
  { id: 209, col: 17, row: 11, q: 17, r: 3, terrain: 'desert' },
  { id: 210, col: 17, row: 12, q: 17, r: 4, terrain: 'desert' },
  { id: 211, col: 18, row: 0, q: 18, r: -9, terrain: 'desert' },
  { id: 212, col: 18, row: 1, q: 18, r: -8, terrain: 'desert' },
  { id: 213, col: 18, row: 2, q: 18, r: -7, terrain: 'desert' },
  { id: 214, col: 18, row: 3, q: 18, r: -6, terrain: 'desert' },
  { id: 215, col: 18, row: 4, q: 18, r: -5, terrain: 'desert' },
  { id: 216, col: 18, row: 5, q: 18, r: -4, terrain: 'desert' },
  { id: 217, col: 18, row: 6, q: 18, r: -3, terrain: 'desert' },
  { id: 218, col: 18, row: 7, q: 18, r: -2, terrain: 'desert' },
  { id: 219, col: 18, row: 8, q: 18, r: -1, terrain: 'oasis_pool' },
  { id: 220, col: 18, row: 9, q: 18, r: 0, terrain: 'desert' },
  { id: 221, col: 18, row: 10, q: 18, r: 1, terrain: 'desert' },
  { id: 222, col: 18, row: 11, q: 18, r: 2, terrain: 'desert' },
  { id: 223, col: 18, row: 12, q: 18, r: 3, terrain: 'desert' },
  { id: 224, col: 19, row: 0, q: 19, r: -9, terrain: 'desert' },
  { id: 225, col: 19, row: 1, q: 19, r: -8, terrain: 'water_hole' },
  { id: 226, col: 19, row: 2, q: 19, r: -7, terrain: 'desert' },
  { id: 227, col: 19, row: 3, q: 19, r: -6, terrain: 'water_hole' },
  { id: 228, col: 19, row: 4, q: 19, r: -5, terrain: 'desert' },
  { id: 229, col: 19, row: 5, q: 19, r: -4, terrain: 'desert' },
  { id: 230, col: 19, row: 6, q: 19, r: -3, terrain: 'desert' },
  { id: 231, col: 19, row: 7, q: 19, r: -2, terrain: 'desert' },
  { id: 232, col: 19, row: 8, q: 19, r: -1, terrain: 'desert' },
  { id: 233, col: 19, row: 9, q: 19, r: 0, terrain: 'desert' },
  { id: 234, col: 19, row: 10, q: 19, r: 1, terrain: 'desert' },
  { id: 235, col: 19, row: 11, q: 19, r: 2, terrain: 'desert' },
  { id: 236, col: 20, row: 1, q: 20, r: -9, terrain: 'desert' },
  { id: 237, col: 20, row: 2, q: 20, r: -8, terrain: 'desert' },
  { id: 238, col: 20, row: 3, q: 20, r: -7, terrain: 'desert' },
  { id: 239, col: 20, row: 4, q: 20, r: -6, terrain: 'desert' },
  { id: 240, col: 20, row: 5, q: 20, r: -5, terrain: 'desert' },
  { id: 241, col: 20, row: 6, q: 20, r: -4, terrain: 'water_hole' },
  { id: 242, col: 20, row: 7, q: 20, r: -3, terrain: 'desert' },
  { id: 243, col: 20, row: 8, q: 20, r: -2, terrain: 'water_hole' },
  { id: 244, col: 20, row: 9, q: 20, r: -1, terrain: 'desert' },
  { id: 245, col: 20, row: 10, q: 20, r: 0, terrain: 'desert' },
  { id: 246, col: 20, row: 11, q: 20, r: 1, terrain: 'desert' },
];

function featureKey(col: number, row: number): string {
  return `${col},${row}`;
}

function terrainByCoord(features: TtdBoardFeatures): Map<string, TtdTerrain> {
  const map = new Map<string, TtdTerrain>();
  for (const [col, row] of features.mountains) map.set(featureKey(col, row), 'mountain');
  for (const [col, row] of features.oasisPools) map.set(featureKey(col, row), 'oasis_pool');
  for (const [col, row] of features.waterholes) map.set(featureKey(col, row), 'water_hole');
  return map;
}

/** Apply feature-module terrain over grid geometry (desert default). */
function withFeatures(hexes: readonly TtdHexStatic[], features: TtdBoardFeatures): TtdHexStatic[] {
  const terrain = terrainByCoord(features);
  return hexes.map((h) => ({
    ...h,
    terrain: terrain.get(featureKey(h.col, h.row)) ?? 'desert',
  }));
}

function resolveExcludedIds(
  hexes: readonly TtdHexStatic[],
  coords: readonly TtdFeatureCoord[],
): number[] {
  const byCoord = new Map(hexes.map((h) => [featureKey(h.col, h.row), h.id] as const));
  const ids: number[] = [];
  for (const [col, row] of coords) {
    const id = byCoord.get(featureKey(col, row));
    if (id != null) ids.push(id);
  }
  return ids;
}

const DAY_HEXES_WITH_FEATURES = withFeatures(DAY_HEXES, TTD_BOARD_DAY_FEATURES);
const NIGHT_HEXES_WITH_FEATURES = withFeatures(NIGHT_HEXES, TTD_BOARD_NIGHT_FEATURES);

export const TTD_BOARD_DAY: TtdBoardDef = {
  side: 'day',
  imageWidth: 1900,
  imageHeight: 1390,
  columnSpacing: 79.779,
  rowSpacing: 93.375,
  latticeOriginX: 151.74,
  latticeOriginY: 62.94,
  // Lattice offset parity as currently calibrated — do not flip until Assets confirms.
  shiftedParity: 'even',
  hexWidth: 106.37,
  hexHeight: 93.38,
  hexes: DAY_HEXES_WITH_FEATURES,
  smallMapExcluded: resolveExcludedIds(
    DAY_HEXES_WITH_FEATURES,
    TTD_BOARD_DAY_FEATURES.smallMapExcluded,
  ),
};

export const TTD_BOARD_NIGHT: TtdBoardDef = {
  side: 'night',
  imageWidth: 1900,
  imageHeight: 1390,
  columnSpacing: 79.416,
  rowSpacing: 92.931,
  latticeOriginX: 152.55,
  latticeOriginY: 92.35,
  shiftedParity: 'odd',
  hexWidth: 105.89,
  hexHeight: 92.93,
  hexes: NIGHT_HEXES_WITH_FEATURES,
  smallMapExcluded: resolveExcludedIds(
    NIGHT_HEXES_WITH_FEATURES,
    TTD_BOARD_NIGHT_FEATURES.smallMapExcluded,
  ),
};

export const TTD_BOARDS: Record<TtdBoardSide, TtdBoardDef> = {
  day: TTD_BOARD_DAY,
  night: TTD_BOARD_NIGHT,
};

/** Default / mountain-side printed board (board-day). */
export const TTD_HEXES: readonly TtdHexStatic[] = TTD_BOARD_DAY.hexes;

export function ttdBoard(side: TtdBoardSide): TtdBoardDef {
  return TTD_BOARDS[side];
}

export function ttdHexesForSide(side: TtdBoardSide): readonly TtdHexStatic[] {
  return TTD_BOARDS[side].hexes;
}

function indexBoard(side: TtdBoardSide) {
  const hexes = TTD_BOARDS[side].hexes;
  const byId = new Map(hexes.map((h) => [h.id, h] as const));
  const byCoord = new Map(hexes.map((h) => [`${h.col},${h.row}`, h] as const));
  return { hexes, byId, byCoord, metrics: TTD_BOARDS[side] };
}

const INDEX = {
  day: indexBoard('day'),
  night: indexBoard('night'),
} as const;

export function ttdHex(side: TtdBoardSide, id: number): TtdHexStatic | undefined {
  return INDEX[side].byId.get(id);
}

export function ttdHexAt(side: TtdBoardSide, col: number, row: number): TtdHexStatic | undefined {
  return INDEX[side].byCoord.get(`${col},${row}`);
}

export function ttdNeighbors(side: TtdBoardSide, id: number): TtdHexStatic[] {
  const { byId, byCoord, metrics } = INDEX[side];
  const hex = byId.get(id);
  if (!hex) return [];
  const dirs = metrics.shiftedParity === 'even' ? EVEN_Q_DIRS : ODD_Q_DIRS;
  const table = dirs[hex.col & 1]!;
  const out: TtdHexStatic[] = [];
  for (const [dc, dr] of table) {
    const n = byCoord.get(`${hex.col + dc},${hex.row + dr}`);
    if (n) out.push(n);
  }
  return out;
}

export function ttdSmallMapExcludedIds(side: TtdBoardSide): readonly number[] {
  return TTD_BOARDS[side].smallMapExcluded;
}

/** True when 2–3p should use the small zone (mask data present). */
export function ttdSmallMapAvailable(side: TtdBoardSide = 'day'): boolean {
  return ttdSmallMapExcludedIds(side).length > 0;
}

export type TtdInPlayOpts = {
  /** When true, exclude `smallMapExcluded` hex ids. */
  smallMap?: boolean;
  side?: TtdBoardSide;
};

/**
 * Playable hex: not a mountain, and (if smallMap) not in the shaded excluded zone.
 * Mountains are impassable and count as enclosure borders.
 */
export function ttdIsInPlay(hex: TtdHexStatic, opts: TtdInPlayOpts = {}): boolean {
  if (hex.terrain === 'mountain') return false;
  if (opts.smallMap) {
    const side = opts.side ?? 'day';
    if (ttdSmallMapExcludedIds(side).includes(hex.id)) return false;
  }
  return true;
}

export function ttdPlayableHexes(side: TtdBoardSide, smallMap = false): TtdHexStatic[] {
  return TTD_BOARDS[side].hexes.filter((h) => ttdIsInPlay(h, { smallMap, side }));
}

export function ttdOasisPoolHexes(side: TtdBoardSide, smallMap = false): TtdHexStatic[] {
  return TTD_BOARDS[side].hexes.filter(
    (h) => h.terrain === 'oasis_pool' && ttdIsInPlay(h, { smallMap, side }),
  );
}

export function ttdWaterholeHexes(side: TtdBoardSide, smallMap = false): TtdHexStatic[] {
  return TTD_BOARDS[side].hexes.filter(
    (h) => h.terrain === 'water_hole' && ttdIsInPlay(h, { smallMap, side }),
  );
}

/**
 * Pixel centre of a hex on the printed board image.
 *
 * `latticeOrigin` is the centre of lattice cell (col=0,row=0). Column 0 is even, so when
 * `shiftedParity === 'even'` the origin already sits on the shifted track — other even
 * columns share that baseline and odd columns sit half a row up. When `shiftedParity ===
 * 'odd'`, the origin is unshifted and odd columns add +halfRow (matches measured topLeftHex).
 */
export function ttdHexCentrePx(
  metrics: TtdBoardMetrics,
  col: number,
  row: number,
): { x: number; y: number } {
  const colIsShifted = metrics.shiftedParity === 'even' ? (col & 1) === 0 : (col & 1) === 1;
  const originIsShifted = metrics.shiftedParity === 'even';
  const x = metrics.latticeOriginX + col * metrics.columnSpacing;
  const y =
    metrics.latticeOriginY +
    row * metrics.rowSpacing +
    (colIsShifted ? metrics.rowSpacing / 2 : 0) -
    (originIsShifted ? metrics.rowSpacing / 2 : 0);
  return { x, y };
}

/** Centre as % of the board image box (for CSS absolute positioning). */
export function ttdHexCentrePct(
  metrics: TtdBoardMetrics,
  col: number,
  row: number,
): { left: number; top: number } {
  const { x, y } = ttdHexCentrePx(metrics, col, row);
  return {
    left: (x / metrics.imageWidth) * 100,
    top: (y / metrics.imageHeight) * 100,
  };
}
