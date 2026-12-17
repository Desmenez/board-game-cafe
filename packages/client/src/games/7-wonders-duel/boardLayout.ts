export type PercentPos = { left: number; top: number };

/** Absolute conflict positions on the printed board (−9 = capital A / left after a_-90). */
export const SWD_CONFLICT_POSITIONS = [
  -9, -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
] as const;

export type SwdConflictPos = (typeof SWD_CONFLICT_POSITIONS)[number];

/** Military coin-loot positions tracked by the engine (±3 = −2 coins, ±6 = −5). */
export const SWD_LOOT_POSITIONS = [-6, -3, 3, 6] as const;

export type SwdLootPos = (typeof SWD_LOOT_POSITIONS)[number];

/**
 * Percent anchors for the military track, progress wells, and age structure.
 * Tune at /dev/7-wonders-duel-layout.
 * Structure card % values are fallbacks; AgeStructureBoard prefers pixel sizing.
 *
 * Board art is portrait 1072×3796; delivery uses Cloudinary `a_-90` so overlays
 * are calibrated in the horizontal frame (capitals left/right, progress on top).
 */
export interface SevenWondersDuelBoardLayout {
  structureOrigin: PercentPos;
  /** Fallback card width as % of board (pixel layout overrides when measured). */
  structureCardWidth: number;
  structureRowGap: number;
  structureColGap: number;
  /**
   * CSS-stub military bar (used when board art fails to load).
   * Percent of the stub track container, not the printed art.
   */
  militaryTrack: {
    origin: PercentPos;
    length: number;
    tokenSize: number;
  };
  /** Printed board aspect after a_-90 (width / height). */
  boardArtAspect: number;
  /** Conflict oval centers on the printed art (−9…+9). */
  conflictSlots: Record<SwdConflictPos, PercentPos>;
  conflictTokenSize: number;
  /** Five progress wells along the top green strip (art space). */
  progressWells: PercentPos[];
  progressTokenSize: number;
  /**
   * Coin-loot badge anchors (−2 / −5) inside the rectangular frames under the
   * track. Printed green 2/5/10 numerals on the art are end-game VP — do not cover them.
   */
  lootSlots: Record<SwdLootPos, PercentPos>;
  /** Art-mode loot badge min-width (% of board width). */
  lootCoverSize: number;
  /** Legacy stub loot badge size (% of stub track). */
  lootTokenSize: number;
}

function conflictSlotsFromEnds(
  left: number,
  right: number,
  top: number,
): Record<SwdConflictPos, PercentPos> {
  const out = {} as Record<SwdConflictPos, PercentPos>;
  for (let i = 0; i < 19; i++) {
    const pos = (i - 9) as SwdConflictPos;
    out[pos] = {
      left: Math.round((left + ((right - left) * i) / 18) * 10) / 10,
      top,
    };
  }
  return out;
}

/**
 * Defaults: same-row cards sit side-by-side (small gap); rows overlap vertically
 * so the resource strip of the card below stays peeking. Pixel layout overrides %.
 * Board-art % tuned against v1797485796 + a_-90 (1200×339 / 1600×452).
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
  // Original 3796×1072 after a_-90 → width/height
  boardArtAspect: 3796 / 1072,
  conflictSlots: conflictSlotsFromEnds(6.2, 93.8, 58),
  conflictTokenSize: 3.6,
  progressWells: [
    { left: 29.5, top: 19.5 },
    { left: 39.75, top: 19.5 },
    { left: 50, top: 19.5 },
    { left: 60.25, top: 19.5 },
    { left: 70.5, top: 19.5 },
  ],
  progressTokenSize: 8.6,
  // Physical board: 2-coin loot in zone 3–5 ('5' VP frame); 5-coin in zone 6–8 ('10' VP frame).
  // Top sits in the upper frame (just under track ovals) so the VP wreath stays readable.
  lootSlots: {
    [-6]: { left: 19, top: 68.5 },
    [-3]: { left: 31, top: 68.5 },
    [3]: { left: 69, top: 68.5 },
    [6]: { left: 81, top: 68.5 },
  },
  lootCoverSize: 3.6,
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

/** Conflict pawn left% from my-side perspective (−9..9 → 0..100 along CSS stub track). */
export function swdConflictLeft(
  layout: SevenWondersDuelBoardLayout,
  conflictFromMySide: number,
): number {
  const t = (conflictFromMySide + 9) / 18;
  const half = layout.militaryTrack.length / 2;
  return layout.militaryTrack.origin.left - half + t * layout.militaryTrack.length;
}

/** Map art-space left% into the viewer's mirrored frame (P0 sees capital A on their right). */
export function swdArtLeftForViewer(artLeft: number, mirror: boolean): number {
  return mirror ? 100 - artLeft : artLeft;
}

export function swdConflictSlotPos(
  layout: SevenWondersDuelBoardLayout,
  conflictPawn: number,
): PercentPos {
  const clamped = Math.max(-9, Math.min(9, Math.round(conflictPawn))) as SwdConflictPos;
  return layout.conflictSlots[clamped] ?? layout.conflictSlots[0];
}
