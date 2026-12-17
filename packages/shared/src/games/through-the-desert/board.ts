/**
 * Through the Desert — mountain-side hex map (pointy-top axial).
 * Digitized recreation sized for digital play: counts match team rules
 * (7 oasis pools, 45 water spots on the full map, small-map divider).
 * Generated layout — visual spacing tuned via /dev/through-the-desert-layout.
 */

import type { TtdHexStatic } from './types.js';

export type TtdAxial = { q: number; r: number };

/** Pointy-top axial neighbor deltas. */
export const TTD_NEIGHBOR_DELTAS: readonly TtdAxial[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
] as const;

export const TTD_HEXES: readonly TtdHexStatic[] = [
  { id: 0, q: 0, r: -7, terrain: 'desert', inSmallMap: true },
  { id: 1, q: 1, r: -7, terrain: 'mountain', inSmallMap: true },
  { id: 2, q: 2, r: -7, terrain: 'desert', inSmallMap: true },
  { id: 3, q: 3, r: -7, terrain: 'desert', inSmallMap: true },
  { id: 4, q: 4, r: -7, terrain: 'desert', inSmallMap: true },
  { id: 5, q: 5, r: -7, terrain: 'water_hole', inSmallMap: true },
  { id: 6, q: 6, r: -7, terrain: 'mountain', inSmallMap: true },
  { id: 7, q: 7, r: -7, terrain: 'desert', inSmallMap: true },
  { id: 8, q: -1, r: -6, terrain: 'water_hole', inSmallMap: true },
  { id: 9, q: 0, r: -6, terrain: 'desert', inSmallMap: true },
  { id: 10, q: 1, r: -6, terrain: 'water_hole', inSmallMap: true },
  { id: 11, q: 2, r: -6, terrain: 'water_hole', inSmallMap: true },
  { id: 12, q: 3, r: -6, terrain: 'water_hole', inSmallMap: true },
  { id: 13, q: 4, r: -6, terrain: 'desert', inSmallMap: true },
  { id: 14, q: 5, r: -6, terrain: 'water_hole', inSmallMap: true },
  { id: 15, q: 6, r: -6, terrain: 'water_hole', inSmallMap: true },
  { id: 16, q: 7, r: -6, terrain: 'water_hole', inSmallMap: true },
  { id: 17, q: -2, r: -5, terrain: 'desert', inSmallMap: true },
  { id: 18, q: -1, r: -5, terrain: 'water_hole', inSmallMap: true },
  { id: 19, q: 0, r: -5, terrain: 'desert', inSmallMap: true },
  { id: 20, q: 1, r: -5, terrain: 'desert', inSmallMap: true },
  { id: 21, q: 2, r: -5, terrain: 'desert', inSmallMap: true },
  { id: 22, q: 3, r: -5, terrain: 'oasis_pool', inSmallMap: true },
  { id: 23, q: 4, r: -5, terrain: 'desert', inSmallMap: true },
  { id: 24, q: 5, r: -5, terrain: 'desert', inSmallMap: true },
  { id: 25, q: 6, r: -5, terrain: 'desert', inSmallMap: true },
  { id: 26, q: 7, r: -5, terrain: 'desert', inSmallMap: true },
  { id: 27, q: -3, r: -4, terrain: 'mountain', inSmallMap: true },
  { id: 28, q: -2, r: -4, terrain: 'desert', inSmallMap: true },
  { id: 29, q: -1, r: -4, terrain: 'oasis_pool', inSmallMap: true },
  { id: 30, q: 0, r: -4, terrain: 'water_hole', inSmallMap: true },
  { id: 31, q: 1, r: -4, terrain: 'water_hole', inSmallMap: true },
  { id: 32, q: 2, r: -4, terrain: 'water_hole', inSmallMap: true },
  { id: 33, q: 3, r: -4, terrain: 'water_hole', inSmallMap: true },
  { id: 34, q: 4, r: -4, terrain: 'water_hole', inSmallMap: true },
  { id: 35, q: 5, r: -4, terrain: 'water_hole', inSmallMap: true },
  { id: 36, q: 6, r: -4, terrain: 'water_hole', inSmallMap: true },
  { id: 37, q: 7, r: -4, terrain: 'mountain', inSmallMap: true },
  { id: 38, q: -4, r: -3, terrain: 'water_hole', inSmallMap: true },
  { id: 39, q: -3, r: -3, terrain: 'water_hole', inSmallMap: true },
  { id: 40, q: -2, r: -3, terrain: 'water_hole', inSmallMap: true },
  { id: 41, q: -1, r: -3, terrain: 'desert', inSmallMap: true },
  { id: 42, q: 0, r: -3, terrain: 'desert', inSmallMap: true },
  { id: 43, q: 1, r: -3, terrain: 'desert', inSmallMap: true },
  { id: 44, q: 2, r: -3, terrain: 'desert', inSmallMap: true },
  { id: 45, q: 3, r: -3, terrain: 'desert', inSmallMap: true },
  { id: 46, q: 4, r: -3, terrain: 'desert', inSmallMap: true },
  { id: 47, q: 5, r: -3, terrain: 'desert', inSmallMap: true },
  { id: 48, q: 6, r: -3, terrain: 'desert', inSmallMap: true },
  { id: 49, q: 7, r: -3, terrain: 'desert', inSmallMap: true },
  { id: 50, q: -5, r: -2, terrain: 'desert', inSmallMap: true },
  { id: 51, q: -4, r: -2, terrain: 'desert', inSmallMap: true },
  { id: 52, q: -3, r: -2, terrain: 'desert', inSmallMap: true },
  { id: 53, q: -2, r: -2, terrain: 'water_hole', inSmallMap: true },
  { id: 54, q: -1, r: -2, terrain: 'water_hole', inSmallMap: true },
  { id: 55, q: 0, r: -2, terrain: 'mountain', inSmallMap: true },
  { id: 56, q: 1, r: -2, terrain: 'mountain', inSmallMap: true },
  { id: 57, q: 2, r: -2, terrain: 'water_hole', inSmallMap: true },
  { id: 58, q: 3, r: -2, terrain: 'water_hole', inSmallMap: true },
  { id: 59, q: 4, r: -2, terrain: 'water_hole', inSmallMap: true },
  { id: 60, q: 5, r: -2, terrain: 'oasis_pool', inSmallMap: true },
  { id: 61, q: 6, r: -2, terrain: 'desert', inSmallMap: true },
  { id: 62, q: 7, r: -2, terrain: 'desert', inSmallMap: true },
  { id: 63, q: -6, r: -1, terrain: 'water_hole', inSmallMap: true },
  { id: 64, q: -5, r: -1, terrain: 'oasis_pool', inSmallMap: true },
  { id: 65, q: -4, r: -1, terrain: 'water_hole', inSmallMap: true },
  { id: 66, q: -3, r: -1, terrain: 'desert', inSmallMap: true },
  { id: 67, q: -2, r: -1, terrain: 'mountain', inSmallMap: true },
  { id: 68, q: -1, r: -1, terrain: 'mountain', inSmallMap: true },
  { id: 69, q: 0, r: -1, terrain: 'mountain', inSmallMap: true },
  { id: 70, q: 1, r: -1, terrain: 'mountain', inSmallMap: true },
  { id: 71, q: 2, r: -1, terrain: 'mountain', inSmallMap: true },
  { id: 72, q: 3, r: -1, terrain: 'desert', inSmallMap: true },
  { id: 73, q: 4, r: -1, terrain: 'desert', inSmallMap: true },
  { id: 74, q: 5, r: -1, terrain: 'desert', inSmallMap: true },
  { id: 75, q: 6, r: -1, terrain: 'desert', inSmallMap: true },
  { id: 76, q: 7, r: -1, terrain: 'desert', inSmallMap: true },
  { id: 77, q: -7, r: 0, terrain: 'desert', inSmallMap: true },
  { id: 78, q: -6, r: 0, terrain: 'water_hole', inSmallMap: true },
  { id: 79, q: -5, r: 0, terrain: 'desert', inSmallMap: true },
  { id: 80, q: -4, r: 0, terrain: 'water_hole', inSmallMap: true },
  { id: 81, q: -3, r: 0, terrain: 'mountain', inSmallMap: true },
  { id: 82, q: -2, r: 0, terrain: 'mountain', inSmallMap: true },
  { id: 83, q: -1, r: 0, terrain: 'mountain', inSmallMap: true },
  { id: 84, q: 0, r: 0, terrain: 'mountain', inSmallMap: true },
  { id: 85, q: 1, r: 0, terrain: 'mountain', inSmallMap: true },
  { id: 86, q: 2, r: 0, terrain: 'mountain', inSmallMap: true },
  { id: 87, q: 3, r: 0, terrain: 'mountain', inSmallMap: true },
  { id: 88, q: 4, r: 0, terrain: 'desert', inSmallMap: true },
  { id: 89, q: 5, r: 0, terrain: 'desert', inSmallMap: true },
  { id: 90, q: 6, r: 0, terrain: 'desert', inSmallMap: true },
  { id: 91, q: 7, r: 0, terrain: 'desert', inSmallMap: false },
  { id: 92, q: -7, r: 1, terrain: 'desert', inSmallMap: true },
  { id: 93, q: -6, r: 1, terrain: 'water_hole', inSmallMap: true },
  { id: 94, q: -5, r: 1, terrain: 'desert', inSmallMap: true },
  { id: 95, q: -4, r: 1, terrain: 'desert', inSmallMap: true },
  { id: 96, q: -3, r: 1, terrain: 'water_hole', inSmallMap: true },
  { id: 97, q: -2, r: 1, terrain: 'mountain', inSmallMap: true },
  { id: 98, q: -1, r: 1, terrain: 'mountain', inSmallMap: true },
  { id: 99, q: 0, r: 1, terrain: 'mountain', inSmallMap: true },
  { id: 100, q: 1, r: 1, terrain: 'mountain', inSmallMap: true },
  { id: 101, q: 2, r: 1, terrain: 'mountain', inSmallMap: true },
  { id: 102, q: 3, r: 1, terrain: 'desert', inSmallMap: true },
  { id: 103, q: 4, r: 1, terrain: 'desert', inSmallMap: true },
  { id: 104, q: 5, r: 1, terrain: 'desert', inSmallMap: false },
  { id: 105, q: 6, r: 1, terrain: 'desert', inSmallMap: false },
  { id: 106, q: -7, r: 2, terrain: 'desert', inSmallMap: true },
  { id: 107, q: -6, r: 2, terrain: 'water_hole', inSmallMap: true },
  { id: 108, q: -5, r: 2, terrain: 'water_hole', inSmallMap: true },
  { id: 109, q: -4, r: 2, terrain: 'oasis_pool', inSmallMap: true },
  { id: 110, q: -3, r: 2, terrain: 'water_hole', inSmallMap: true },
  { id: 111, q: -2, r: 2, terrain: 'desert', inSmallMap: true },
  { id: 112, q: -1, r: 2, terrain: 'mountain', inSmallMap: true },
  { id: 113, q: 0, r: 2, terrain: 'mountain', inSmallMap: true },
  { id: 114, q: 1, r: 2, terrain: 'desert', inSmallMap: true },
  { id: 115, q: 2, r: 2, terrain: 'desert', inSmallMap: true },
  { id: 116, q: 3, r: 2, terrain: 'desert', inSmallMap: false },
  { id: 117, q: 4, r: 2, terrain: 'desert', inSmallMap: false },
  { id: 118, q: 5, r: 2, terrain: 'desert', inSmallMap: false },
  { id: 119, q: -7, r: 3, terrain: 'desert', inSmallMap: true },
  { id: 120, q: -6, r: 3, terrain: 'desert', inSmallMap: true },
  { id: 121, q: -5, r: 3, terrain: 'desert', inSmallMap: true },
  { id: 122, q: -4, r: 3, terrain: 'desert', inSmallMap: true },
  { id: 123, q: -3, r: 3, terrain: 'water_hole', inSmallMap: true },
  { id: 124, q: -2, r: 3, terrain: 'desert', inSmallMap: true },
  { id: 125, q: -1, r: 3, terrain: 'water_hole', inSmallMap: true },
  { id: 126, q: 0, r: 3, terrain: 'desert', inSmallMap: true },
  { id: 127, q: 1, r: 3, terrain: 'desert', inSmallMap: false },
  { id: 128, q: 2, r: 3, terrain: 'oasis_pool', inSmallMap: false },
  { id: 129, q: 3, r: 3, terrain: 'desert', inSmallMap: false },
  { id: 130, q: 4, r: 3, terrain: 'desert', inSmallMap: false },
  { id: 131, q: -7, r: 4, terrain: 'mountain', inSmallMap: true },
  { id: 132, q: -6, r: 4, terrain: 'water_hole', inSmallMap: true },
  { id: 133, q: -5, r: 4, terrain: 'water_hole', inSmallMap: true },
  { id: 134, q: -4, r: 4, terrain: 'desert', inSmallMap: true },
  { id: 135, q: -3, r: 4, terrain: 'oasis_pool', inSmallMap: true },
  { id: 136, q: -2, r: 4, terrain: 'desert', inSmallMap: true },
  { id: 137, q: -1, r: 4, terrain: 'desert', inSmallMap: false },
  { id: 138, q: 0, r: 4, terrain: 'desert', inSmallMap: false },
  { id: 139, q: 1, r: 4, terrain: 'desert', inSmallMap: false },
  { id: 140, q: 2, r: 4, terrain: 'desert', inSmallMap: false },
  { id: 141, q: 3, r: 4, terrain: 'mountain', inSmallMap: false },
  { id: 142, q: -7, r: 5, terrain: 'desert', inSmallMap: true },
  { id: 143, q: -6, r: 5, terrain: 'desert', inSmallMap: true },
  { id: 144, q: -5, r: 5, terrain: 'water_hole', inSmallMap: true },
  { id: 145, q: -4, r: 5, terrain: 'water_hole', inSmallMap: true },
  { id: 146, q: -3, r: 5, terrain: 'water_hole', inSmallMap: false },
  { id: 147, q: -2, r: 5, terrain: 'desert', inSmallMap: false },
  { id: 148, q: -1, r: 5, terrain: 'desert', inSmallMap: false },
  { id: 149, q: 0, r: 5, terrain: 'desert', inSmallMap: false },
  { id: 150, q: 1, r: 5, terrain: 'desert', inSmallMap: false },
  { id: 151, q: 2, r: 5, terrain: 'desert', inSmallMap: false },
  { id: 152, q: -7, r: 6, terrain: 'water_hole', inSmallMap: true },
  { id: 153, q: -6, r: 6, terrain: 'desert', inSmallMap: true },
  { id: 154, q: -5, r: 6, terrain: 'desert', inSmallMap: false },
  { id: 155, q: -4, r: 6, terrain: 'desert', inSmallMap: false },
  { id: 156, q: -3, r: 6, terrain: 'desert', inSmallMap: false },
  { id: 157, q: -2, r: 6, terrain: 'desert', inSmallMap: false },
  { id: 158, q: -1, r: 6, terrain: 'desert', inSmallMap: false },
  { id: 159, q: 0, r: 6, terrain: 'desert', inSmallMap: false },
  { id: 160, q: 1, r: 6, terrain: 'desert', inSmallMap: false },
  { id: 161, q: -7, r: 7, terrain: 'water_hole', inSmallMap: false },
  { id: 162, q: -6, r: 7, terrain: 'mountain', inSmallMap: false },
  { id: 163, q: -5, r: 7, terrain: 'water_hole', inSmallMap: false },
  { id: 164, q: -4, r: 7, terrain: 'desert', inSmallMap: false },
  { id: 165, q: -3, r: 7, terrain: 'desert', inSmallMap: false },
  { id: 166, q: -2, r: 7, terrain: 'desert', inSmallMap: false },
  { id: 167, q: -1, r: 7, terrain: 'mountain', inSmallMap: false },
  { id: 168, q: 0, r: 7, terrain: 'desert', inSmallMap: false },
];

const byId = new Map(TTD_HEXES.map((h) => [h.id, h] as const));
const byCoord = new Map(TTD_HEXES.map((h) => [`${h.q},${h.r}`, h] as const));

export function ttdHex(id: number): TtdHexStatic | undefined {
  return byId.get(id);
}

export function ttdHexAt(q: number, r: number): TtdHexStatic | undefined {
  return byCoord.get(`${q},${r}`);
}

export function ttdNeighbors(id: number): TtdHexStatic[] {
  const hex = byId.get(id);
  if (!hex) return [];
  const out: TtdHexStatic[] = [];
  for (const d of TTD_NEIGHBOR_DELTAS) {
    const n = byCoord.get(`${hex.q + d.q},${hex.r + d.r}`);
    if (n) out.push(n);
  }
  return out;
}

export function ttdPlayableHexes(smallMap: boolean): TtdHexStatic[] {
  return TTD_HEXES.filter((h) => h.terrain !== 'mountain' && (!smallMap || h.inSmallMap));
}

export function ttdOasisPoolHexes(smallMap: boolean): TtdHexStatic[] {
  return TTD_HEXES.filter((h) => h.terrain === 'oasis_pool' && (!smallMap || h.inSmallMap));
}

export function ttdIsInPlay(hex: TtdHexStatic, smallMap: boolean): boolean {
  if (hex.terrain === 'mountain') return false;
  if (smallMap && !hex.inSmallMap) return false;
  return true;
}
