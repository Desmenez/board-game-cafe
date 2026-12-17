import type { SwdAge, SwdStructureSlot } from './types.js';

type RowSpec = { count: number; faceUp: boolean };

/**
 * Official age structures (top → bottom).
 * Age I: 2-3-4-5-6 pyramid
 * Age II: 6-5-4-3-2 inverted
 * Age III: 2-3-4-3-2-3-2 (official shape with a gap in the middle row)
 *
 * A card is accessible when every slot in `coveredBy` is empty.
 * Overlay: a card in row R covers the two slots in row R-1 whose absCol
 * is immediately adjacent (absCol ± 1).
 */
/** Face-up rows match the official / BGA layout (alternating; bottom accessible known). */
const AGE_ROWS: Record<SwdAge, RowSpec[]> = {
  1: [
    { count: 2, faceUp: true },
    { count: 3, faceUp: false },
    { count: 4, faceUp: true },
    { count: 5, faceUp: false },
    { count: 6, faceUp: true },
  ],
  2: [
    { count: 6, faceUp: true },
    { count: 5, faceUp: false },
    { count: 4, faceUp: true },
    { count: 3, faceUp: false },
    { count: 2, faceUp: true },
  ],
  3: [
    { count: 2, faceUp: true },
    { count: 3, faceUp: false },
    { count: 4, faceUp: true },
    // Middle row: two cards with a central gap
    { count: 2, faceUp: false },
    { count: 4, faceUp: true },
    { count: 3, faceUp: false },
    { count: 2, faceUp: true },
  ],
};

/** Max half-width so rows stay centered on absCol 5–6. */
function rowAbsCols(age: SwdAge, row: number, count: number): number[] {
  if (age === 3 && row === 3 && count === 2) {
    // Gap in the middle of Age III
    return [4, 8];
  }
  const start = 6 - (count - 1);
  return Array.from({ length: count }, (_, i) => start + i * 2);
}

export function buildSwdStructureSlots(age: SwdAge): SwdStructureSlot[] {
  const rows = AGE_ROWS[age];
  const slots: SwdStructureSlot[] = [];
  let index = 0;

  for (let row = 0; row < rows.length; row += 1) {
    const spec = rows[row]!;
    const absCols = rowAbsCols(age, row, spec.count);
    for (let col = 0; col < spec.count; col += 1) {
      const absCol = absCols[col]!;
      slots.push({
        index,
        row,
        col,
        absCol,
        faceUp: spec.faceUp,
        coveredBy: [],
      });
      index += 1;
    }
  }

  // Slot S is covered by slots in the next lower row whose absCol is adjacent.
  for (const upper of slots) {
    const coverers: number[] = [];
    for (const lower of slots) {
      if (lower.row !== upper.row + 1) continue;
      if (Math.abs(lower.absCol - upper.absCol) === 1) {
        coverers.push(lower.index);
      }
    }
    upper.coveredBy = coverers;
  }

  return slots;
}

export function swdSlotIsAccessible(
  slots: SwdStructureSlot[],
  structure: Array<{ slotIndex: number; removed: boolean }>,
  slotIndex: number,
): boolean {
  const slot = slots[slotIndex];
  if (!slot) return false;
  const entry = structure.find((s) => s.slotIndex === slotIndex);
  if (!entry || entry.removed) return false;
  return slot.coveredBy.every((idx) => {
    const cover = structure.find((s) => s.slotIndex === idx);
    return !cover || cover.removed;
  });
}
