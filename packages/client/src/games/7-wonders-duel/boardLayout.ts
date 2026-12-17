export type PercentPos = { left: number; top: number };

/**
 * Percent anchors for the military track, progress wells, and age structure.
 * Tune at /dev/7-wonders-duel-layout.
 * Structure card % values are fallbacks; AgeStructureBoard prefers pixel sizing.
 */
export interface SevenWondersDuelBoardLayout {
  structureOrigin: PercentPos;
  /** Fallback card width as % of board (pixel layout overrides when measured). */
  structureCardWidth: number;
  structureRowGap: number;
  structureColGap: number;
  militaryTrack: {
    origin: PercentPos;
    length: number;
    tokenSize: number;
  };
  progressWells: PercentPos[];
  lootTokenSize: number;
}

/**
 * Defaults: same-row cards sit side-by-side (small gap); rows overlap vertically
 * so the resource strip of the card below stays peeking. Pixel layout overrides %.
 */
export const DEFAULT_SWD_LAYOUT: SevenWondersDuelBoardLayout = {
  structureOrigin: { left: 50, top: 48 },
  structureCardWidth: 12,
  structureRowGap: 16,
  structureColGap: 12.5,
  militaryTrack: {
    origin: { left: 50, top: 8 },
    length: 72,
    tokenSize: 3.4,
  },
  progressWells: [
    { left: 18, top: 18 },
    { left: 28, top: 18 },
    { left: 38, top: 18 },
    { left: 48, top: 18 },
    { left: 58, top: 18 },
  ],
  lootTokenSize: 2.8,
};

/**
 * Horizontal overlap between adjacent same-row cards (fraction of card width).
 * Negative = gap. Official layout: cards sit side-by-side; only rows overlap.
 */
export const SWD_STRUCTURE_H_OVERLAP = -0.06;
/** Vertical overlap between structure rows (0–1 of card height). */
export const SWD_STRUCTURE_V_OVERLAP = 0.34;

/** Abs-col span of the widest official row (6 cards at absCol 1…11). */
export const SWD_STRUCTURE_ABS_COL_SPAN = 10;

/** Card face aspect (w:h ≈ 2:3). */
export const SWD_CARD_ASPECT = 2 / 3;

/**
 * Pixel card width that fills available board area without overflow.
 * Constrained by both width (widest row) and height (row count).
 */
export function swdStructureCardWidthPx(opts: {
  availableWidth: number;
  availableHeight: number;
  rowCount: number;
  hOverlap?: number;
  vOverlap?: number;
}): number {
  const hOverlap = opts.hOverlap ?? SWD_STRUCTURE_H_OVERLAP;
  const vOverlap = opts.vOverlap ?? SWD_STRUCTURE_V_OVERLAP;
  const adjacentCenters = SWD_STRUCTURE_ABS_COL_SPAN / 2; // 5 gaps between 6 cards
  const widthDenom = adjacentCenters * (1 - hOverlap) + 1;
  const fromWidth = opts.availableWidth / widthDenom;

  const rowCount = Math.max(1, opts.rowCount);
  const heightFactor = (rowCount - 1) * (1 - vOverlap) + 1;
  const fromHeight = opts.availableHeight / (heightFactor / SWD_CARD_ASPECT);

  const raw = Math.min(fromWidth, fromHeight);
  // Keep a usable minimum on phones; cap so backs (~166px) stay crisp at ≤2×.
  return Math.max(52, Math.min(raw, 160));
}

export function swdStructureCenterStepX(
  cardWidthPx: number,
  hOverlap = SWD_STRUCTURE_H_OVERLAP,
): number {
  // Adjacent cards differ by 2 absCol units.
  return (cardWidthPx * (1 - hOverlap)) / 2;
}

export function swdStructureRowStepY(
  cardHeightPx: number,
  vOverlap = SWD_STRUCTURE_V_OVERLAP,
): number {
  return cardHeightPx * (1 - vOverlap);
}

/** Conflict pawn left% from my-side perspective (-9..9 → 0..100 along track). */
export function swdConflictLeft(
  layout: SevenWondersDuelBoardLayout,
  conflictFromMySide: number,
): number {
  const t = (conflictFromMySide + 9) / 18;
  const half = layout.militaryTrack.length / 2;
  return layout.militaryTrack.origin.left - half + t * layout.militaryTrack.length;
}
