/**
 * 6 nimmt! table knobs — tune at /dev/6-nimmt-layout.
 */
export type SixNimmtBoardLayout = {
  cardWidthRem: number;
  rowGapRem: number;
  slotGapRem: number;
  tablePadRem: number;
};

export const DEFAULT_SIX_NIMMT_LAYOUT: SixNimmtBoardLayout = {
  cardWidthRem: 3.4,
  rowGapRem: 0.55,
  slotGapRem: 0.28,
  tablePadRem: 0.85,
};

export const MOBILE_SIX_NIMMT_LAYOUT: SixNimmtBoardLayout = {
  cardWidthRem: 2.55,
  rowGapRem: 0.4,
  slotGapRem: 0.18,
  tablePadRem: 0.55,
};
