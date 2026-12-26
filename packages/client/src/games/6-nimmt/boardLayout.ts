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
  /** Max card width; the table scales down from this to fit the viewport. */
  cardWidthRem: 6.2,
  rowGapRem: 0.6,
  slotGapRem: 0.32,
  tablePadRem: 0.9,
};

export const MOBILE_SIX_NIMMT_LAYOUT: SixNimmtBoardLayout = {
  cardWidthRem: 4.4,
  rowGapRem: 0.4,
  slotGapRem: 0.2,
  tablePadRem: 0.6,
};
