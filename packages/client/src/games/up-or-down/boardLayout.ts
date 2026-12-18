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
  ringRadiusPct: 40,
  cardWidthRem: 3.35,
  pileGapRem: 0.65,
  ovalRatio: 1.4,
};

/** Compact ring for narrow portrait so 6–7 display cards clear the stacked piles. */
export const MOBILE_UP_OR_DOWN_LAYOUT: UpOrDownBoardLayout = {
  ringRadiusPct: 42,
  cardWidthRem: 2.35,
  pileGapRem: 1.1,
  ovalRatio: 1.35,
};
