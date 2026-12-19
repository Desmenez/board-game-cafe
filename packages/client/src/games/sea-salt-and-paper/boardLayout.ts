/**
 * Sea Salt & Paper table knobs — tune at /dev/sea-salt-and-paper-layout.
 */
export type SeaSaltAndPaperBoardLayout = {
  cardWidthRem: number;
  eventBannerMaxRem: number;
  tablePadRem: number;
  discardGapRem: number;
  duoStackOffsetRem: number;
};

export const DEFAULT_SSAP_LAYOUT: SeaSaltAndPaperBoardLayout = {
  cardWidthRem: 3.4,
  eventBannerMaxRem: 14,
  tablePadRem: 0.75,
  discardGapRem: 0.75,
  duoStackOffsetRem: 0.55,
};
