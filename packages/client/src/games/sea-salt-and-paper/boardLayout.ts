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
  cardWidthRem: 5.4,
  eventBannerMaxRem: 14,
  tablePadRem: 0.9,
  discardGapRem: 1,
  duoStackOffsetRem: 0.85,
};
