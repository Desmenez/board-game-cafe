/** Tunable knobs for the Up or Down? display ring (layout lab). */
export type UpOrDownBoardLayout = {
  /** Oval radius as % of container min(width, height). */
  ringRadiusPct: number;
  /** Card width in rem. */
  cardWidthRem: number;
  /** Gap between center draw piles (rem). */
  pileGapRem: number;
  /** Oval width/height ratio (>1 = wider). */
  ovalRatio: number;
};

export const DEFAULT_UP_OR_DOWN_LAYOUT: UpOrDownBoardLayout = {
  ringRadiusPct: 38,
  cardWidthRem: 3.4,
  pileGapRem: 0.55,
  ovalRatio: 1.35,
};
